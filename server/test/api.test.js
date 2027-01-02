'use strict';
process.env.JWT_SECRET ||= 'test-secret-'.padEnd(40, 'x');
process.env.LIVEKIT_API_KEY ||= 'testkey';
process.env.LIVEKIT_API_SECRET ||= 'testsecret'.padEnd(32, 's');
const test = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');
const { app, migrate, pool } = require('../server');

let base, server;
const call = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json',
    ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, body: r.status === 204 ? null : await r.json() };
};

test.before(async () => {
  await pool.query('DROP TABLE IF EXISTS message_reactions, messages, chat_members, chats, meeting_invites, meetings, users');
  await migrate();
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await pool.end(); });

test('sign up, sign in, create, list and join a meeting with a passcode', async () => {
  let r = await call('POST', '/auth/register', { email: 'Host@Example.com', password: 'password123', first_name: 'Ada' });
  assert.equal(r.status, 201);
  const host = r.body.token;
  assert.equal((await call('POST', '/auth/register', { email: 'host@example.com', password: 'password123' })).status, 409);
  assert.equal((await call('POST', '/auth/login', { email: 'host@example.com', password: 'nope-nope' })).status, 401);
  r = await call('POST', '/api/auth/login', { email: 'host@example.com', password: 'password123' });
  assert.equal(r.status, 200);

  assert.equal((await call('GET', '/api/meetings')).status, 401);
  r = await call('POST', '/api/meetings', { title: 'Standup', passcode: '4321' }, host);
  assert.equal(r.status, 201);
  const code = r.body.meetingId;
  assert.match(code, /^\d{10}$/);
  r = await call('GET', '/api/meetings', null, host);
  assert.equal(r.body.length, 1);
  assert.equal(r.body[0].host, 'Ada');

  const guest = (await call('POST', '/auth/register', { email: 'guest@example.com', password: 'password123' })).body.token;
  assert.equal((await call('POST', '/api/meetings/join', { meetingId: code, passcode: 'bad' }, guest)).status, 401);
  r = await call('POST', '/api/meetings/join', { meetingId: code, passcode: '4321' }, guest);
  assert.equal(r.status, 200);
  assert.equal(r.body.url, 'wss://livekit.intelliaadhi.io');
  const grant = jwt.verify(r.body.token, process.env.LIVEKIT_API_SECRET);
  assert.equal(grant.video.room, `kalandurai-${code}`);
  assert.equal(grant.video.roomJoin, true);
  assert.ok(!grant.video.roomAdmin);
  assert.ok(!JSON.stringify(r.body).includes(process.env.LIVEKIT_API_SECRET));

  r = await call('POST', '/api/meetings/join', { meetingId: code }, host);
  assert.equal(r.status, 200);
  assert.equal(jwt.verify(r.body.token, process.env.LIVEKIT_API_SECRET).video.roomAdmin, true);
  assert.equal((await call('GET', '/health')).status, 200);
});

test('the host adds people by email; they see the meeting and join without the passcode', async () => {
  const reg = async (email) => (await call('POST', '/auth/register', { email, password: 'password123', first_name: email.split('@')[0] })).body.token;
  const host = await reg('owner@example.com');
  const bob = await reg('bob@example.com');
  const carol = await reg('carol@example.com');
  const code = (await call('POST', '/api/meetings', { title: 'Design review', passcode: '9999' }, host)).body.meetingId;

  assert.equal((await call('POST', `/api/meetings/${code}/invite`, { emails: ['bob@example.com'] }, carol)).status, 403);
  assert.equal((await call('POST', `/api/meetings/${code}/invite`, { emails: 'not-an-email' }, host)).status, 400);
  let r = await call('POST', `/api/meetings/${code}/invite`, { emails: 'Bob@example.com, new.person@example.com' }, host);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.added.map((a) => a.email), ['bob@example.com']);
  assert.deepEqual(r.body.notOnKalandurai, ['new.person@example.com']);
  assert.ok(r.body.link.endsWith(`/j/${code}`));

  r = await call('GET', '/api/meetings', null, bob);
  assert.equal(r.body.length, 1);
  assert.equal(r.body[0].role, 'invited');
  assert.equal(r.body[0].title, 'Design review');
  assert.equal((await call('POST', '/api/meetings/join', { meetingId: code }, bob)).status, 200);  // no passcode needed
  assert.equal((await call('POST', '/api/meetings/join', { meetingId: code }, carol)).status, 401);  // not invited

  // an invited person can add others too; only the host can remove
  assert.equal((await call('POST', `/api/meetings/${code}/invite`, { emails: ['carol@example.com'] }, bob)).status, 200);
  r = await call('GET', `/api/meetings/${code}/people`, null, carol);
  assert.deepEqual(r.body.invited.map((p) => p.email), ['bob@example.com', 'carol@example.com']);
  assert.equal((await call('DELETE', `/api/meetings/${code}/people/carol@example.com`, null, bob)).status, 403);
  assert.equal((await call('DELETE', `/api/meetings/${code}/people/carol@example.com`, null, host)).status, 204);
  assert.equal((await call('GET', '/api/meetings', null, carol)).body.length, 0);
});

test('a meeting link opens a page that starts the app and never shows the passcode', async () => {
  const host = (await call('POST', '/auth/register', { email: 'linker@example.com', password: 'password123' })).body.token;
  const code = (await call('POST', '/api/meetings', { title: '<b>Team</b>', passcode: '1234' }, host)).body.meetingId;
  const r = await fetch(`${base}/j/${code}`);
  const html = await r.text();
  assert.equal(r.status, 200);
  assert.ok(html.includes(`kalandurai://join?meetingId=${code}`));
  assert.ok(html.includes('&lt;b&gt;Team&lt;/b&gt;') && !html.includes('<b>Team</b>'));
  assert.ok(!html.includes('1234'));
  assert.equal((await fetch(`${base}/j/0000000000`)).status, 404);
});
