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
  await pool.query('DROP TABLE IF EXISTS meetings, users');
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
