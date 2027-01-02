'use strict';
// Kalandurai chat: one-to-one chats and group "Circles", live over WebSocket. Hand-written.
// Only members of a chat can read it or write to it. Messages are plain text (up to 4000 characters);
// a chat can start a Kalandurai call that adds every member to the meeting.
const express = require('express');
const jwt = require('jsonwebtoken');
const { WebSocketServer } = require('ws');

const MAX_CIRCLE = 50;
const EMOJI = /^[\p{Extended_Pictographic}\u200d\ufe0f\u{1F3FB}-\u{1F3FF}]{1,8}$/u;

async function migrateChat(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chats (
      id BIGSERIAL PRIMARY KEY,
      kind TEXT NOT NULL CHECK (kind IN ('direct','circle')),
      title TEXT NOT NULL DEFAULT '',
      direct_key TEXT UNIQUE,
      created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      last_message_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS chat_members (
      chat_id BIGINT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member',
      last_read_id BIGINT NOT NULL DEFAULT 0,
      joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (chat_id, user_id));
    CREATE INDEX IF NOT EXISTS chat_members_user ON chat_members(user_id);
    CREATE TABLE IF NOT EXISTS messages (
      id BIGSERIAL PRIMARY KEY,
      chat_id BIGINT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
      sender_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
      kind TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text','call','system')),
      body TEXT NOT NULL DEFAULT '',
      reply_to BIGINT REFERENCES messages(id) ON DELETE SET NULL,
      meeting_code TEXT,
      pinned BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE INDEX IF NOT EXISTS messages_chat ON messages(chat_id, id DESC);
    CREATE TABLE IF NOT EXISTS message_reactions (
      message_id BIGINT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      emoji TEXT NOT NULL,
      PRIMARY KEY (message_id, user_id));`);
}

/**
 * @param ctx {pool, requireUser, wrap, bad, EMAIL, JWT_SECRET, fullName, createMeeting(hostId, title) -> meeting row,
 *             inviteToMeeting(meetingId, userIds, byId), meetingOut(row)}
 */
function createChat(ctx) {
  const { pool, requireUser, wrap, bad, EMAIL, fullName } = ctx;
  const sockets = new Map(); // user id -> Set of open sockets

  function push(userIds, event) {
    const data = JSON.stringify(event);
    for (const id of userIds) {
      for (const ws of sockets.get(Number(id)) || []) {
        if (ws.readyState === 1) ws.send(data);
      }
    }
  }
  async function memberIds(chatId) {
    return (await pool.query('SELECT user_id FROM chat_members WHERE chat_id = $1', [chatId])).rows.map((r) => Number(r.user_id));
  }
  async function membership(chatId, userId) {
    if (!/^\d+$/.test(String(chatId))) return null;
    return (await pool.query(
      `SELECT c.*, m.role FROM chats c JOIN chat_members m ON m.chat_id = c.id
        WHERE c.id = $1 AND m.user_id = $2`, [chatId, userId])).rows[0] || null;
  }
  // Loads the chat for the signed-in member, or answers 404/403 and returns null.
  async function memberChat(req, res) {
    const c = await membership(req.params.id, req.user.id);
    if (c) return c;
    const exists = /^\d+$/.test(String(req.params.id)) &&
      (await pool.query('SELECT 1 FROM chats WHERE id = $1', [req.params.id])).rows[0];
    bad(res, exists ? 403 : 404, exists ? 'You are not in this chat.' : 'Chat not found.');
    return null;
  }
  async function usersByEmail(emails) {
    if (!emails.length) return [];
    return (await pool.query('SELECT id, email, first_name, last_name FROM users WHERE email = ANY($1)', [emails])).rows;
  }
  async function nameOf(userId) {
    const u = (await pool.query('SELECT email, first_name, last_name FROM users WHERE id = $1', [userId])).rows[0];
    return u ? fullName(u) : 'Someone';
  }
  function cleanEmails(list) {
    const raw = Array.isArray(list) ? list : String(list || '').split(/[\s,;]+/);
    return [...new Set(raw.map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
  }

  async function messageOut(rows, viewerId, chatId) {
    if (!rows.length) return [];
    const ids = rows.map((m) => m.id);
    const reacts = (await pool.query(
      'SELECT message_id, user_id, emoji FROM message_reactions WHERE message_id = ANY($1)', [ids])).rows;
    const replyIds = rows.map((m) => m.reply_to).filter(Boolean);
    const replies = replyIds.length ? (await pool.query(
      `SELECT m.id, m.body, m.kind, u.first_name, u.last_name, u.email FROM messages m
         LEFT JOIN users u ON u.id = m.sender_id WHERE m.id = ANY($1)`, [replyIds])).rows : [];
    // Read ticks: the lowest read position among the other members.
    const others = (await pool.query(
      'SELECT MIN(last_read_id) AS r FROM chat_members WHERE chat_id = $1 AND user_id <> $2', [chatId, viewerId])).rows[0];
    const readUpTo = Number(others && others.r != null ? others.r : 0);
    return rows.map((m) => {
      const rp = replies.find((r) => String(r.id) === String(m.reply_to));
      const counts = {};
      let mine = null;
      for (const r of reacts.filter((x) => String(x.message_id) === String(m.id))) {
        counts[r.emoji] = (counts[r.emoji] || 0) + 1;
        if (Number(r.user_id) === viewerId) mine = r.emoji;
      }
      return {
        id: Number(m.id),
        chatId: Number(m.chat_id),
        kind: m.kind,
        body: m.body,
        sender: m.sender_id == null ? null
          : { id: Number(m.sender_id), name: fullName(m), email: m.email },
        mine: Number(m.sender_id) === viewerId,
        replyTo: rp ? { id: Number(rp.id), body: rp.body.slice(0, 140), sender: fullName(rp) } : null,
        meetingId: m.meeting_code || null,
        pinned: m.pinned,
        reactions: counts,
        myReaction: mine,
        read: Number(m.id) <= readUpTo,
        createdAt: new Date(m.created_at).toISOString(),
      };
    });
  }
  async function loadMessages(where, params) {
    return (await pool.query(
      `SELECT m.*, u.first_name, u.last_name, u.email FROM messages m
         LEFT JOIN users u ON u.id = m.sender_id WHERE ${where}`, params)).rows;
  }
  async function post(chat, senderId, { kind = 'text', body = '', replyTo = null, meetingCode = null }) {
    const r = await pool.query(
      `INSERT INTO messages (chat_id, sender_id, kind, body, reply_to, meeting_code)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`, [chat.id, senderId, kind, body, replyTo, meetingCode]);
    const id = r.rows[0].id;
    await pool.query('UPDATE chats SET last_message_at = now() WHERE id = $1', [chat.id]);
    await pool.query('UPDATE chat_members SET last_read_id = $3 WHERE chat_id = $1 AND user_id = $2',
      [chat.id, senderId, id]);
    const members = await memberIds(chat.id);
    const rows = await loadMessages('m.id = $1', [id]);
    for (const uid of members) {
      const [msg] = await messageOut(rows, uid, chat.id);
      push([uid], { type: 'message', chatId: Number(chat.id), message: msg });
    }
    return (await messageOut(rows, senderId, chat.id))[0];
  }

  async function chatSummaries(userId, onlyChatId) {
    const r = await pool.query(
      `SELECT c.*, me.role, me.last_read_id,
              (SELECT COUNT(*) FROM chat_members x WHERE x.chat_id = c.id) AS member_count,
              (SELECT COUNT(*) FROM messages x WHERE x.chat_id = c.id AND x.id > me.last_read_id
                  AND x.sender_id IS DISTINCT FROM $1) AS unread,
              lm.body AS last_body, lm.kind AS last_kind, lm.created_at AS last_at,
              lu.first_name AS last_first, lu.last_name AS last_last, lu.email AS last_email, lm.sender_id AS last_sender,
              ou.id AS other_id, ou.first_name AS other_first, ou.last_name AS other_last, ou.email AS other_email
         FROM chats c
         JOIN chat_members me ON me.chat_id = c.id AND me.user_id = $1
         LEFT JOIN LATERAL (SELECT * FROM messages x WHERE x.chat_id = c.id ORDER BY x.id DESC LIMIT 1) lm ON true
         LEFT JOIN users lu ON lu.id = lm.sender_id
         LEFT JOIN LATERAL (SELECT u.* FROM chat_members o JOIN users u ON u.id = o.user_id
                             WHERE o.chat_id = c.id AND o.user_id <> $1 LIMIT 1) ou ON c.kind = 'direct'
        WHERE ($2::bigint IS NULL OR c.id = $2)
        ORDER BY c.last_message_at DESC LIMIT 200`, [userId, onlyChatId || null]);
    return r.rows.map((c) => {
      const other = c.other_id ? { id: Number(c.other_id), email: c.other_email,
        name: fullName({ first_name: c.other_first, last_name: c.other_last, email: c.other_email }) } : null;
      let preview = '';
      if (c.last_kind === 'call') preview = '📞 Call started';
      else if (c.last_body) preview = c.last_body.slice(0, 120);
      if (preview && c.kind === 'circle' && c.last_sender != null) {
        const who = Number(c.last_sender) === userId ? 'You'
          : fullName({ first_name: c.last_first, last_name: c.last_last, email: c.last_email }).split(' ')[0];
        preview = `${who}: ${preview}`;
      }
      return {
        id: Number(c.id),
        kind: c.kind,
        title: c.kind === 'direct' ? (other ? other.name : 'Just you') : c.title,
        other,
        role: c.role,
        memberCount: Number(c.member_count),
        unread: Number(c.unread),
        lastMessage: preview,
        lastMessageAt: new Date(c.last_at || c.created_at).toISOString(),
      };
    });
  }

  const chats = express.Router();
  chats.use(requireUser);

  chats.get('/', wrap(async (req, res) => res.json(await chatSummaries(req.user.id))));

  // Start a chat. One email and no title: a one-to-one chat (the same one is reused).
  // Otherwise a Circle, which needs a name.
  chats.post('/', wrap(async (req, res) => {
    const emails = cleanEmails(req.body.emails ?? req.body.email).filter((e) => e !== req.user.email);
    if (!emails.length) return bad(res, 400, 'Add at least one person by email.');
    const wrong = emails.find((e) => !EMAIL.test(e));
    if (wrong) return bad(res, 400, `Check this address: ${wrong}`);
    if (emails.length + 1 > MAX_CIRCLE) return bad(res, 400, `A Circle can have up to ${MAX_CIRCLE} people.`);
    const found = await usersByEmail(emails);
    const missing = emails.filter((e) => !found.some((u) => u.email === e));
    if (!found.length) return res.status(404).json({ message: 'Nobody with that email is on Kalandurai yet.', notOnKalandurai: missing });
    const title = String(req.body.title || '').trim().slice(0, 80);
    const me = req.user.id;
    let chatId;
    if (emails.length === 1 && !title) {
      const other = Number(found[0].id);
      const key = [me, other].sort((a, b) => a - b).join(':');
      const r = await pool.query(
        `INSERT INTO chats (kind, direct_key, created_by) VALUES ('direct',$1,$2)
         ON CONFLICT (direct_key) DO UPDATE SET direct_key = EXCLUDED.direct_key RETURNING id`, [key, me]);
      chatId = r.rows[0].id;
      await pool.query(`INSERT INTO chat_members (chat_id, user_id) VALUES ($1,$2),($1,$3) ON CONFLICT DO NOTHING`,
        [chatId, me, other]);
    } else {
      if (!title) return bad(res, 400, 'Give your Circle a name.');
      chatId = (await pool.query(`INSERT INTO chats (kind, title, created_by) VALUES ('circle',$1,$2) RETURNING id`,
        [title, me])).rows[0].id;
      await pool.query(`INSERT INTO chat_members (chat_id, user_id, role) VALUES ($1,$2,'admin')`, [chatId, me]);
      for (const u of found) {
        await pool.query('INSERT INTO chat_members (chat_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [chatId, u.id]);
      }
      const chat = { id: chatId };
      await post(chat, me, { kind: 'system', body: `${await nameOf(req.user.id)} started the Circle "${title}"` });
    }
    const [summary] = await chatSummaries(me, chatId);
    push(await memberIds(chatId), { type: 'chat', chatId: Number(chatId) });
    res.status(201).json({ ...summary, notOnKalandurai: missing });
  }));

  chats.get('/:id', wrap(async (req, res) => {
    const c = await memberChat(req, res);
    if (!c) return;
    const [summary] = await chatSummaries(req.user.id, c.id);
    const members = (await pool.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, m.role FROM chat_members m JOIN users u ON u.id = m.user_id
        WHERE m.chat_id = $1 ORDER BY m.joined_at`, [c.id])).rows
      .map((u) => ({ id: Number(u.id), email: u.email, name: fullName(u), role: u.role }));
    const pinned = await messageOut(await loadMessages('m.chat_id = $1 AND m.pinned ORDER BY m.id DESC LIMIT 20', [c.id]),
      req.user.id, c.id);
    res.json({ ...summary, members, pinned });
  }));

  chats.get('/:id/messages', wrap(async (req, res) => {
    const c = await memberChat(req, res);
    if (!c) return;
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const before = /^\d+$/.test(String(req.query.before || '')) ? Number(req.query.before) : null;
    const rows = await loadMessages(
      `m.chat_id = $1 AND ($2::bigint IS NULL OR m.id < $2) ORDER BY m.id DESC LIMIT ${limit}`, [c.id, before]);
    res.json((await messageOut(rows, req.user.id, c.id)).reverse());
  }));

  chats.post('/:id/messages', wrap(async (req, res) => {
    const c = await memberChat(req, res);
    if (!c) return;
    const body = String(req.body.body ?? req.body.text ?? '').trim();
    if (!body) return bad(res, 400, 'Type a message first.');
    if (body.length > 4000) return bad(res, 400, 'That message is too long (4000 characters at most).');
    let replyTo = null;
    if (req.body.replyTo != null) {
      const rp = (await pool.query('SELECT id FROM messages WHERE id = $1 AND chat_id = $2',
        [Number(req.body.replyTo) || 0, c.id])).rows[0];
      if (!rp) return bad(res, 400, 'The message you replied to is not in this chat.');
      replyTo = rp.id;
    }
    res.status(201).json(await post(c, req.user.id, { body, replyTo }));
  }));

  chats.post('/:id/read', wrap(async (req, res) => {
    const c = await memberChat(req, res);
    if (!c) return;
    const last = (await pool.query('SELECT COALESCE(MAX(id),0) AS id FROM messages WHERE chat_id = $1', [c.id])).rows[0].id;
    const upTo = Math.min(Number(req.body.lastId) || Number(last), Number(last));
    await pool.query(`UPDATE chat_members SET last_read_id = GREATEST(last_read_id, $3)
                       WHERE chat_id = $1 AND user_id = $2`, [c.id, req.user.id, upTo]);
    push(await memberIds(c.id), { type: 'read', chatId: Number(c.id), userId: req.user.id, lastId: upTo });
    res.status(204).end();
  }));

  async function memberMessage(req, res) {
    const c = await memberChat(req, res);
    if (!c) return null;
    const m = (await pool.query('SELECT * FROM messages WHERE id = $1 AND chat_id = $2',
      [Number(req.params.mid) || 0, c.id])).rows[0];
    if (!m) { bad(res, 404, 'Message not found.'); return null; }
    return { c, m };
  }
  // React with one emoji; an empty emoji removes your reaction.
  chats.post('/:id/messages/:mid/react', wrap(async (req, res) => {
    const found = await memberMessage(req, res);
    if (!found) return;
    const emoji = String(req.body.emoji || '').trim();
    if (!emoji) {
      await pool.query('DELETE FROM message_reactions WHERE message_id = $1 AND user_id = $2', [found.m.id, req.user.id]);
    } else {
      if (!EMOJI.test(emoji)) return bad(res, 400, 'Pick an emoji.');
      await pool.query(`INSERT INTO message_reactions (message_id, user_id, emoji) VALUES ($1,$2,$3)
                        ON CONFLICT (message_id, user_id) DO UPDATE SET emoji = EXCLUDED.emoji`, [found.m.id, req.user.id, emoji]);
    }
    const rows = await loadMessages('m.id = $1', [found.m.id]);
    for (const uid of await memberIds(found.c.id)) {
      push([uid], { type: 'update', chatId: Number(found.c.id), message: (await messageOut(rows, uid, found.c.id))[0] });
    }
    res.json((await messageOut(rows, req.user.id, found.c.id))[0]);
  }));

  // "Pin a moment": keep a message at the top of the chat.
  chats.post('/:id/messages/:mid/pin', wrap(async (req, res) => {
    const found = await memberMessage(req, res);
    if (!found) return;
    await pool.query('UPDATE messages SET pinned = $2 WHERE id = $1', [found.m.id, req.body.pinned !== false]);
    const rows = await loadMessages('m.id = $1', [found.m.id]);
    for (const uid of await memberIds(found.c.id)) {
      push([uid], { type: 'update', chatId: Number(found.c.id), message: (await messageOut(rows, uid, found.c.id))[0] });
    }
    res.json((await messageOut(rows, req.user.id, found.c.id))[0]);
  }));

  // Add people to a Circle (its admins only).
  chats.post('/:id/members', wrap(async (req, res) => {
    const c = await memberChat(req, res);
    if (!c) return;
    if (c.kind !== 'circle') return bad(res, 400, 'Start a Circle to chat with more people.');
    if (c.role !== 'admin') return bad(res, 403, 'Only the Circle admin can add people.');
    const emails = cleanEmails(req.body.emails);
    const wrong = emails.find((e) => !EMAIL.test(e));
    if (!emails.length || wrong) return bad(res, 400, wrong ? `Check this address: ${wrong}` : 'Add at least one email.');
    const count = Number((await pool.query('SELECT COUNT(*) AS n FROM chat_members WHERE chat_id = $1', [c.id])).rows[0].n);
    const found = await usersByEmail(emails);
    if (count + found.length > MAX_CIRCLE) return bad(res, 400, `A Circle can have up to ${MAX_CIRCLE} people.`);
    const added = [];
    for (const u of found) {
      const r = await pool.query('INSERT INTO chat_members (chat_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING user_id',
        [c.id, u.id]);
      if (r.rows[0]) added.push(u);
    }
    if (added.length) {
      await post(c, req.user.id, { kind: 'system', body: `Added ${added.map((u) => fullName(u)).join(', ')}` });
      push(added.map((u) => u.id), { type: 'chat', chatId: Number(c.id) });
    }
    res.json({ added: added.map((u) => u.email), notOnKalandurai: emails.filter((e) => !found.some((u) => u.email === e)) });
  }));

  chats.delete('/:id/members/me', wrap(async (req, res) => {
    const c = await memberChat(req, res);
    if (!c) return;
    if (c.kind !== 'circle') return bad(res, 400, 'You can leave Circles only.');
    await post(c, req.user.id, { kind: 'system', body: `${await nameOf(req.user.id)} left` });
    await pool.query('DELETE FROM chat_members WHERE chat_id = $1 AND user_id = $2', [c.id, req.user.id]);
    res.status(204).end();
  }));

  // One tap call: a meeting with every member added, announced in the chat.
  chats.post('/:id/call', wrap(async (req, res) => {
    const c = await memberChat(req, res);
    if (!c) return;
    const [summary] = await chatSummaries(req.user.id, c.id);
    const meeting = await ctx.createMeeting(req.user.id, summary.title || 'Kalandurai call');
    await ctx.inviteToMeeting(meeting.id, (await memberIds(c.id)).filter((id) => id !== req.user.id), req.user.id);
    const message = await post(c, req.user.id, { kind: 'call', body: 'Call started', meetingCode: meeting.code });
    res.status(201).json({ meeting: ctx.meetingOut({ ...meeting, email: req.user.email }), message });
  }));

  // Live updates. The app connects to /ws and sends {"type":"auth","token":"<session token>"} first,
  // so the token never appears in a URL or an access log.
  function attach(server) {
    const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8 * 1024 });
    wss.on('connection', (ws) => {
      let userId = null;
      const timer = setTimeout(() => ws.close(4001, 'auth timeout'), 10000);
      ws.isAlive = true;
      ws.on('pong', () => { ws.isAlive = true; });
      ws.on('message', (raw) => {
        let msg;
        try { msg = JSON.parse(String(raw)); } catch { return; }
        if (userId == null && msg.type === 'auth') {
          try {
            const claims = jwt.verify(String(msg.token || ''), ctx.JWT_SECRET, { issuer: 'kalandurai' });
            userId = Number(claims.sub);
            clearTimeout(timer);
            if (!sockets.has(userId)) sockets.set(userId, new Set());
            sockets.get(userId).add(ws);
            ws.send(JSON.stringify({ type: 'ready' }));
          } catch {
            ws.close(4001, 'sign in again');
          }
        } else if (userId != null && msg.type === 'typing' && /^\d+$/.test(String(msg.chatId))) {
          membership(msg.chatId, userId).then(async (c) => {
            if (c) push((await memberIds(c.id)).filter((id) => id !== userId), { type: 'typing', chatId: Number(c.id), userId });
          }).catch(() => {});
        }
      });
      ws.on('close', () => {
        clearTimeout(timer);
        if (userId != null) sockets.get(userId)?.delete(ws);
      });
    });
    const beat = setInterval(() => {
      for (const ws of wss.clients) {
        if (!ws.isAlive) { ws.terminate(); continue; }
        ws.isAlive = false;
        ws.ping();
      }
    }, 30000);
    beat.unref();
    wss.on('close', () => clearInterval(beat));
    return wss;
  }

  return { router: chats, attach };
}

module.exports = { migrateChat, createChat };
