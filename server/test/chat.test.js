'use strict';
process.env.JWT_SECRET ||= 'test-secret-'.padEnd(40, 'x');
process.env.LIVEKIT_API_KEY ||= 'testkey';
process.env.LIVEKIT_API_SECRET ||= 'testsecret'.padEnd(32, 's');
const test = require('node:test');
const assert = require('node:assert');
const WebSocket = require('ws');
const { app, migrate, pool, attachRealtime } = require('../server');

let base, server;
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json',
    ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: r.status === 204 ? null : await r.json() };
};
const person = async (email, first) => {
  const r = await call('POST', '/api/auth/register', { email, password: 'Passw0rd!long', firstName: first });
  assert.strictEqual(r.status, 201);
  return r.body.token;
};

test.before(async () => {
  await pool.query('DROP TABLE IF EXISTS message_reactions, messages, chat_members, chats, meeting_invites, meetings, users');
  await migrate();
  server = app.listen(0);
  attachRealtime(server);
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await pool.end(); });

test('one-to-one chat: messages, replies, reactions, read ticks and privacy', async () => {
  const asha = await person('asha@example.com', 'Asha');
  const ravi = await person('ravi@example.com', 'Ravi');
  const mani = await person('mani@example.com', 'Mani');

  const started = await call('POST', '/api/chats', { emails: ['Ravi@Example.com'] }, asha);
  assert.strictEqual(started.status, 201);
  assert.strictEqual(started.body.kind, 'direct');
  assert.strictEqual(started.body.title, 'Ravi');
  const again = await call('POST', '/api/chats', { emails: ['asha@example.com'] }, ravi);
  assert.strictEqual(again.body.id, started.body.id, 'the same pair reuses one chat');
  const id = started.body.id;

  const hi = await call('POST', `/api/chats/${id}/messages`, { body: 'Vanakkam!' }, asha);
  assert.strictEqual(hi.status, 201);
  assert.strictEqual(hi.body.read, false);
  let list = await call('GET', '/api/chats', null, ravi);
  assert.strictEqual(list.body[0].unread, 1);
  assert.strictEqual(list.body[0].lastMessage, 'Vanakkam!');

  const reply = await call('POST', `/api/chats/${id}/messages`, { body: 'Hi Asha', replyTo: hi.body.id }, ravi);
  assert.strictEqual(reply.body.replyTo.body, 'Vanakkam!');
  assert.strictEqual((await call('POST', `/api/chats/${id}/read`, {}, ravi)).status, 204);
  list = await call('GET', '/api/chats', null, ravi);
  assert.strictEqual(list.body[0].unread, 0);

  const msgs = await call('GET', `/api/chats/${id}/messages`, null, asha);
  assert.deepStrictEqual(msgs.body.map((m) => m.body), ['Vanakkam!', 'Hi Asha']);
  assert.strictEqual(msgs.body[0].read, true, 'Ravi read Asha\'s message');

  const liked = await call('POST', `/api/chats/${id}/messages/${hi.body.id}/react`, { emoji: '❤️' }, ravi);
  assert.deepStrictEqual(liked.body.reactions, { '❤️': 1 });
  assert.strictEqual((await call('POST', `/api/chats/${id}/messages/${hi.body.id}/react`, { emoji: 'lol' }, ravi)).status, 400);
  const pinned = await call('POST', `/api/chats/${id}/messages/${hi.body.id}/pin`, {}, asha);
  assert.strictEqual(pinned.body.pinned, true);
  assert.strictEqual((await call('GET', `/api/chats/${id}`, null, ravi)).body.pinned.length, 1);

  // Someone outside the chat can't read or write it.
  assert.strictEqual((await call('GET', `/api/chats/${id}/messages`, null, mani)).status, 403);
  assert.strictEqual((await call('POST', `/api/chats/${id}/messages`, { body: 'x' }, mani)).status, 403);
  assert.strictEqual((await call('GET', `/api/chats/${id}`, null, mani)).status, 403);
  assert.strictEqual((await call('GET', '/api/chats/999999', null, mani)).status, 404);
  assert.strictEqual((await call('GET', '/api/chats', null)).status, 401);
  assert.strictEqual((await call('POST', `/api/chats/${id}/messages`, { body: '   ' }, asha)).status, 400);
  assert.strictEqual((await call('POST', '/api/chats', { emails: ['nobody@example.com'] }, asha)).status, 404);
});

test('Circles: name needed, admin adds people, call from the chat adds everyone to the meeting', async () => {
  const kavi = await person('kavi@example.com', 'Kavi');
  const devi = await person('devi@example.com', 'Devi');
  const arun = await person('arun@example.com', 'Arun');
  assert.strictEqual((await call('POST', '/api/chats', { emails: ['devi@example.com', 'arun@example.com'] }, kavi)).status, 400);
  const circle = await call('POST', '/api/chats',
    { title: 'Family', emails: ['devi@example.com', 'ghost@example.com'] }, kavi);
  assert.strictEqual(circle.status, 201);
  assert.strictEqual(circle.body.kind, 'circle');
  assert.deepStrictEqual(circle.body.notOnKalandurai, ['ghost@example.com']);
  const id = circle.body.id;
  assert.strictEqual((await call('POST', `/api/chats/${id}/members`, { emails: ['arun@example.com'] }, devi)).status, 403);
  const added = await call('POST', `/api/chats/${id}/members`, { emails: ['arun@example.com'] }, kavi);
  assert.deepStrictEqual(added.body.added, ['arun@example.com']);
  assert.strictEqual((await call('GET', `/api/chats/${id}`, null, arun)).body.members.length, 3);

  const started = await call('POST', `/api/chats/${id}/call`, {}, devi);
  assert.strictEqual(started.status, 201);
  assert.strictEqual(started.body.message.kind, 'call');
  const code = started.body.meeting.meetingId;
  const arunMeetings = await call('GET', '/api/meetings', null, arun);
  assert.ok(arunMeetings.body.some((m) => m.meetingId === code && m.role === 'invited'));
  const join = await call('POST', '/api/meetings/join', { meetingId: code }, arun);
  assert.strictEqual(join.status, 200);
  assert.ok(join.body.token);

  assert.strictEqual((await call('DELETE', `/api/chats/${id}/members/me`, null, arun)).status, 204);
  assert.strictEqual((await call('GET', `/api/chats/${id}`, null, arun)).status, 403);
});

test('live updates reach members only, after the socket signs in', async () => {
  const a = await person('live-a@example.com', 'A');
  const b = await person('live-b@example.com', 'B');
  const c = await person('live-c@example.com', 'C');
  const chat = (await call('POST', '/api/chats', { emails: ['live-b@example.com'] }, a)).body;
  const open = (token) => new Promise((resolve, reject) => {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws');
    const got = [];
    ws.on('message', (d) => {
      const m = JSON.parse(String(d));
      if (m.type === 'ready') resolve({ ws, got });
      else got.push(m);
    });
    ws.on('open', () => ws.send(JSON.stringify({ type: 'auth', token })));
    ws.on('error', reject);
  });
  const bSock = await open(b);
  const cSock = await open(c);
  await call('POST', `/api/chats/${chat.id}/messages`, { body: 'live hello' }, a);
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(bSock.got.some((m) => m.type === 'message' && m.message.body === 'live hello'));
  assert.ok(!cSock.got.some((m) => m.type === 'message'), 'non-members get nothing');
  const bad = await new Promise((resolve) => {
    const ws = new WebSocket(base.replace('http', 'ws') + '/ws');
    ws.on('open', () => ws.send(JSON.stringify({ type: 'auth', token: 'nope' })));
    ws.on('close', (code) => resolve(code));
  });
  assert.strictEqual(bad, 4001);
  bSock.ws.close();
  cSock.ws.close();
});
