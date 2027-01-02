'use strict';
// Kalandurai meetings API. Hand-written: the platform-generated server could not run.
// Secrets come only from the environment; nothing secret is ever sent to the app
// except a short-lived LiveKit access token for one room.
const crypto = require('node:crypto');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const { AccessToken } = require('livekit-server-sdk');
const { migrateChat, createChat } = require('./chat');

const env = (k, d) => process.env[k] ?? d;
const JWT_SECRET = env('JWT_SECRET');
const LIVEKIT_URL = env('LIVEKIT_URL', 'wss://livekit.intelliaadhi.io');
const LIVEKIT_API_KEY = env('LIVEKIT_API_KEY');
const LIVEKIT_API_SECRET = env('LIVEKIT_API_SECRET');
// Public address of this server; meeting links point here and open the app.
const PUBLIC_URL = env('PUBLIC_URL', 'https://kalandurai-api.intelliaadhi.io').replace(/\/$/, '');

const pool = new Pool({ connectionString: env('DATABASE_URL'), max: 5 });

async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      first_name TEXT NOT NULL DEFAULT '',
      last_name TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS meetings (
      id BIGSERIAL PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      host_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      passcode_hash TEXT,
      scheduled_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE INDEX IF NOT EXISTS meetings_host ON meetings(host_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS meeting_invites (
      meeting_id BIGINT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
      user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      invited_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (meeting_id, user_id));
    CREATE INDEX IF NOT EXISTS meeting_invites_user ON meeting_invites(user_id, created_at DESC);`);
  await migrateChat(pool);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '32kb' }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = (res, status, message) => res.status(status).json({ message, error: message });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signSession(user) {
  return jwt.sign({ sub: String(user.id), email: user.email }, JWT_SECRET, { expiresIn: '7d', issuer: 'kalandurai' });
}
function publicUser(u) {
  return { id: u.id, email: u.email, firstName: u.first_name, lastName: u.last_name };
}
function requireUser(req, res, next) {
  const h = req.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  try {
    const claims = jwt.verify(token, JWT_SECRET, { issuer: 'kalandurai' });
    req.user = { id: Number(claims.sub), email: claims.email };
    return next();
  } catch {
    return bad(res, 401, 'Please sign in again.');
  }
}
function meetingOut(m) {
  const at = m.scheduled_at ? new Date(m.scheduled_at) : null;
  return {
    id: m.code,
    meetingId: m.code,
    title: m.title,
    host: [m.first_name, m.last_name].filter(Boolean).join(' ') || m.email || '',
    scheduledAt: at ? at.toISOString() : null,
    date: at ? at.toISOString().slice(0, 10) : 'Now',
    time: at ? at.toISOString().slice(11, 16) + ' UTC' : '',
    hasPasscode: Boolean(m.passcode_hash),
    link: `${PUBLIC_URL}/j/${m.code}`,
    role: m.role || 'host',
  };
}
function fullName(u) {
  return [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email;
}
async function meetingByCode(code) {
  return (await pool.query(
    `SELECT m.*, u.first_name, u.last_name, u.email FROM meetings m JOIN users u ON u.id = m.host_id
     WHERE m.code = $1`, [String(code).replace(/\D/g, '')])).rows[0];
}
async function isInvited(meetingId, userId) {
  return Boolean((await pool.query('SELECT 1 FROM meeting_invites WHERE meeting_id = $1 AND user_id = $2',
    [meetingId, userId])).rows[0]);
}
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function newCode() {
  // 10-digit meeting code, easy to read out on a call.
  return String(crypto.randomInt(1e9, 1e10));
}

app.get('/health', wrap(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', livekit: Boolean(LIVEKIT_API_KEY && LIVEKIT_API_SECRET) });
}));

const auth = express.Router();
auth.post(['/register', '/signup'], authLimiter, wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!EMAIL.test(email)) return bad(res, 400, 'Please enter a valid email address.');
  if (password.length < 8) return bad(res, 400, 'Password must be at least 8 characters long.');
  const first = String(req.body.first_name ?? req.body.firstName ?? '').trim().slice(0, 80);
  const last = String(req.body.last_name ?? req.body.lastName ?? '').trim().slice(0, 80);
  const hash = await bcrypt.hash(password, 12);
  const r = await pool.query(
    `INSERT INTO users (email, password_hash, first_name, last_name) VALUES ($1,$2,$3,$4)
     ON CONFLICT (email) DO NOTHING RETURNING *`, [email, hash, first, last]);
  if (!r.rows[0]) return bad(res, 409, 'An account with this email already exists.');
  res.status(201).json({ token: signSession(r.rows[0]), user: publicUser(r.rows[0]) });
}));
auth.post('/login', authLimiter, wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const r = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const u = r.rows[0];
  const ok = await bcrypt.compare(String(req.body.password || ''), u ? u.password_hash : '$2a$12$' + 'x'.repeat(53));
  if (!u || !ok) return bad(res, 401, 'Wrong email or password.');
  res.json({ token: signSession(u), user: publicUser(u) });
}));
auth.post('/logout', (_req, res) => res.status(204).end());
app.use(['/auth', '/api/auth'], auth);

const meetings = express.Router();
meetings.use(requireUser);
meetings.post('/', wrap(async (req, res) => {
  const title = String(req.body.title || '').trim().slice(0, 200);
  if (!title) return bad(res, 400, 'Please give the meeting a title.');
  let at = null;
  if (req.body.scheduledAt) {
    at = new Date(req.body.scheduledAt);
    if (Number.isNaN(at.getTime())) return bad(res, 400, 'The meeting time is not valid.');
  }
  const passcode = String(req.body.passcode || '');
  const hash = passcode ? await bcrypt.hash(passcode, 10) : null;
  for (let i = 0; i < 5; i += 1) {
    const r = await pool.query(
      `INSERT INTO meetings (code, title, host_id, passcode_hash, scheduled_at) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (code) DO NOTHING RETURNING *`, [newCode(), title, req.user.id, hash, at]);
    if (r.rows[0]) return res.status(201).json(meetingOut({ ...r.rows[0], email: req.user.email }));
  }
  return bad(res, 500, 'Could not create the meeting. Please try again.');
}));
meetings.get('/', wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT m.*, u.first_name, u.last_name, u.email,
            CASE WHEN m.host_id = $1 THEN 'host' ELSE 'invited' END AS role
       FROM meetings m JOIN users u ON u.id = m.host_id
      WHERE m.host_id = $1 OR EXISTS (SELECT 1 FROM meeting_invites i WHERE i.meeting_id = m.id AND i.user_id = $1)
      ORDER BY COALESCE(m.scheduled_at, m.created_at) DESC LIMIT 100`, [req.user.id]);
  res.json(r.rows.map(meetingOut));
}));
meetings.post('/join', wrap(async (req, res) => {
  if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) return bad(res, 503, 'Video calls are not configured on the server.');
  const code = String(req.body.meetingId ?? req.body.meeting_id ?? '').replace(/\D/g, '');
  const r = await pool.query('SELECT * FROM meetings WHERE code = $1', [code]);
  const m = r.rows[0];
  if (!m) return bad(res, 401, 'Wrong meeting ID or passcode.');
  const isHost = Number(m.host_id) === req.user.id;
  const invited = !isHost && (await isInvited(m.id, req.user.id));
  if (m.passcode_hash && !isHost && !invited && !(await bcrypt.compare(String(req.body.passcode || ''), m.passcode_hash))) {
    return bad(res, 401, 'Wrong meeting ID or passcode.');
  }
  const u = (await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id])).rows[0];
  if (!u) return bad(res, 401, 'Please sign in again.');
  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: `user-${u.id}`,
    name: [u.first_name, u.last_name].filter(Boolean).join(' ') || u.email,
    ttl: '2h',
  });
  at.addGrant({ roomJoin: true, room: `kalandurai-${m.code}`, canPublish: true, canSubscribe: true,
    canPublishData: true, roomAdmin: isHost });
  res.json({ token: await at.toJwt(), meetingId: m.code, url: LIVEKIT_URL, isHost });
}));
// Add people by email. The host, and anyone already invited, can add others: they then see the
// meeting in their list and join without the passcode. Emails without an account are returned
// so the app can send them the meeting link instead.
meetings.post('/:id/invite', wrap(async (req, res) => {
  const m = await meetingByCode(req.params.id);
  if (!m) return bad(res, 404, 'Meeting not found.');
  const me = req.user.id;
  if (Number(m.host_id) !== me && !(await isInvited(m.id, me))) return bad(res, 403, 'Only people in this meeting can add others.');
  const raw = Array.isArray(req.body.emails) ? req.body.emails : String(req.body.emails || req.body.email || '').split(/[\s,;]+/);
  const emails = [...new Set(raw.map((e) => String(e).trim().toLowerCase()).filter(Boolean))].slice(0, 50);
  if (!emails.length) return bad(res, 400, 'Enter at least one email address.');
  const invalid = emails.filter((e) => !EMAIL.test(e));
  if (invalid.length) return bad(res, 400, `Not a valid email address: ${invalid.join(', ')}`);
  const users = (await pool.query('SELECT id, email, first_name, last_name FROM users WHERE email = ANY($1)', [emails])).rows;
  const added = [];
  for (const u of users) {
    if (Number(u.id) === Number(m.host_id)) continue;
    await pool.query(`INSERT INTO meeting_invites (meeting_id, user_id, invited_by) VALUES ($1,$2,$3)
                      ON CONFLICT DO NOTHING`, [m.id, u.id, me]);
    added.push({ email: u.email, name: fullName(u) });
  }
  const found = new Set(users.map((u) => u.email));
  res.json({ added, notOnKalandurai: emails.filter((e) => !found.has(e)), link: `${PUBLIC_URL}/j/${m.code}` });
}));
meetings.get('/:id/people', wrap(async (req, res) => {
  const m = await meetingByCode(req.params.id);
  if (!m) return bad(res, 404, 'Meeting not found.');
  if (Number(m.host_id) !== req.user.id && !(await isInvited(m.id, req.user.id))) {
    return bad(res, 403, 'Only people in this meeting can see who is invited.');
  }
  const r = await pool.query(
    `SELECT u.email, u.first_name, u.last_name FROM meeting_invites i JOIN users u ON u.id = i.user_id
      WHERE i.meeting_id = $1 ORDER BY i.created_at`, [m.id]);
  res.json({ host: { email: m.email, name: fullName(m) },
    invited: r.rows.map((u) => ({ email: u.email, name: fullName(u) })) });
}));
meetings.delete('/:id/people/:email', wrap(async (req, res) => {
  const m = await meetingByCode(req.params.id);
  if (!m) return bad(res, 404, 'Meeting not found.');
  if (Number(m.host_id) !== req.user.id) return bad(res, 403, 'Only the host can remove people.');
  await pool.query(`DELETE FROM meeting_invites WHERE meeting_id = $1
                    AND user_id = (SELECT id FROM users WHERE email = $2)`, [m.id, String(req.params.email).toLowerCase()]);
  res.status(204).end();
}));
meetings.get('/:id', wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT m.*, u.first_name, u.last_name, u.email FROM meetings m JOIN users u ON u.id = m.host_id
     WHERE m.code = $1`, [String(req.params.id)]);
  if (!r.rows[0]) return bad(res, 404, 'Meeting not found.');
  res.json(meetingOut(r.rows[0]));
}));
app.use('/api/meetings', meetings);

// A meeting link anyone can open: it shows the meeting and opens the Kalandurai app at the join
// screen. It never reveals the passcode or who is in the meeting.
app.get('/j/:code', wrap(async (req, res) => {
  const m = await meetingByCode(req.params.code);
  const code = m ? m.code : '';
  const deep = `kalandurai://join?meetingId=${code}`;
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
  res.status(m ? 200 : 404).type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${m ? esc(m.title) + ' · ' : ''}Kalandurai</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:linear-gradient(160deg,#5B3DF5,#1c1147);color:#fff;
min-height:100vh;display:flex;align-items:center;justify-content:center}.c{max-width:380px;padding:32px;text-align:center}
h1{font-size:24px;margin:0 0 8px}.id{font-size:28px;letter-spacing:3px;font-weight:700;margin:18px 0}
a.b{display:inline-block;background:#FF8A3D;color:#fff;text-decoration:none;padding:14px 26px;border-radius:14px;font-weight:600}
p{opacity:.85;line-height:1.5}</style></head><body><div class="c">
${m ? `<h1>${esc(m.title)}</h1><p>Hosted by ${esc(fullName(m))}</p><div class="id">${code.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3')}</div>
<a class="b" href="${deep}">Join in Kalandurai</a><p>Don't have the app yet? Install Kalandurai, sign in and enter the meeting ID above.${m.passcode_hash ? ' The host will give you the passcode.' : ''}</p>`
    : '<h1>Meeting not found</h1><p>Check the link with the person who sent it.</p>'}</div></body></html>`);
}));

// Chat (chat.js). A call from a chat creates a meeting and adds every member.
async function createMeeting(hostId, title) {
  for (let i = 0; i < 5; i += 1) {
    const r = await pool.query(
      `INSERT INTO meetings (code, title, host_id) VALUES ($1,$2,$3) ON CONFLICT (code) DO NOTHING RETURNING *`,
      [newCode(), String(title).slice(0, 200), hostId]);
    if (r.rows[0]) return r.rows[0];
  }
  throw new Error('Could not create the meeting.');
}
async function inviteToMeeting(meetingId, userIds, byId) {
  for (const uid of userIds) {
    await pool.query(`INSERT INTO meeting_invites (meeting_id, user_id, invited_by) VALUES ($1,$2,$3)
                      ON CONFLICT DO NOTHING`, [meetingId, uid, byId]);
  }
}
const chat = createChat({ pool, requireUser, wrap, bad, EMAIL, JWT_SECRET, fullName, createMeeting, inviteToMeeting, meetingOut });
app.use('/api/chats', chat.router);

app.use((_req, res) => bad(res, 404, 'Not found.'));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(JSON.stringify({ time: new Date().toISOString(), level: 'error', msg: err.message }));
  bad(res, err.status && err.status < 500 ? err.status : 500, err.status && err.status < 500 ? err.message : 'Something went wrong.');
});

module.exports = { app, migrate, pool, attachRealtime: chat.attach };

if (require.main === module) {
  if (!JWT_SECRET || JWT_SECRET.length < 32) {
    console.error('JWT_SECRET must be set (32+ characters).');
    process.exit(1);
  }
  migrate()
    .then(() => {
      const port = Number(env('PORT', 3000));
      const server = app.listen(port, () => console.log(JSON.stringify({ level: 'info', msg: `listening on ${port}` })));
      chat.attach(server);
      const stop = () => server.close(() => pool.end().then(() => process.exit(0)));
      process.on('SIGTERM', stop);
      process.on('SIGINT', stop);
    })
    .catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });
}
