import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

const PORT = 4589;
const BASE = `http://127.0.0.1:${PORT}`;
const dataDir = mkdtempSync(path.join(tmpdir(), 'zudo-test-'));
let server;
let token;
let track;

const api = async (pathname, { method = 'GET', body, auth = token, raw = false } = {}) => {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (auth) headers.Authorization = `Bearer ${auth}`;
  const response = await fetch(BASE + pathname, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (raw) return response;
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
};

before(async () => {
  server = spawn('node', ['server/dist/index.js'], {
    cwd: process.cwd(),
    env: { ...process.env, PORT: String(PORT), ZUDO_DATA_DIR: dataDir, ZUDO_WEB_DIST: path.join(dataDir, 'missing'), NODE_ENV: 'test' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('server did not start');
});

after(() => {
  server?.kill('SIGTERM');
  rmSync(dataDir, { recursive: true, force: true });
});

test('health endpoint responds', async () => {
  const { status, body } = await api('/api/health', { auth: null });
  assert.equal(status, 200);
  assert.equal(body.ok, true);
});

test('guest session is issued', async () => {
  const { status, body } = await api('/api/auth/guest', { method: 'POST', auth: null });
  assert.equal(status, 200);
  assert.ok(body.token.length > 20);
  assert.equal(body.user.isGuest, true);
  token = body.token;
});

test('home returns a hero and sections', async () => {
  const { status, body } = await api('/api/home');
  assert.equal(status, 200);
  assert.ok(body.hero, 'hero missing');
  assert.ok(body.sections.length >= 2);
  const trending = body.sections.find((section) => section.id === 'trending');
  assert.ok(trending.items.length > 0);
  track = trending.items[0];
});

test('search finds tracks', async () => {
  const { status, body } = await api('/api/search?q=love');
  assert.equal(status, 200);
  assert.ok(body.tracks.length > 0);
});

test('liking a track persists', async () => {
  const like = await api(`/api/library/likes/${track.id}`, { method: 'POST' });
  assert.equal(like.status, 200);
  const likes = await api('/api/library/likes');
  assert.ok(likes.body.likedIds.includes(track.id));
});

test('playlists can be created and filled', async () => {
  const created = await api('/api/library/playlists', { method: 'POST', body: { name: 'Test drive' } });
  assert.equal(created.status, 201);
  const id = created.body.playlist.id;

  const added = await api(`/api/library/playlists/${id}/tracks`, { method: 'POST', body: { trackId: track.id } });
  assert.equal(added.status, 201);

  const fetched = await api(`/api/library/playlists/${id}`);
  assert.equal(fetched.body.tracks.length, 1);
  assert.equal(fetched.body.tracks[0].id, track.id);

  const renamed = await api(`/api/library/playlists/${id}`, { method: 'PATCH', body: { name: 'Renamed' } });
  assert.equal(renamed.body.playlist.name, 'Renamed');
});

test('plays inform recommendations', async () => {
  const play = await api('/api/library/plays', { method: 'POST', body: { trackId: track.id, msPlayed: 30_000 } });
  assert.equal(play.status, 201);
  const recs = await api('/api/library/recommendations?limit=6');
  assert.equal(recs.status, 200);
  assert.ok(recs.body.tracks.length > 0);
});

test('stream proxy serves audio', async () => {
  const response = await api(`/api/stream/${track.id}`, { raw: true });
  assert.ok([200, 206].includes(response.status), `unexpected status ${response.status}`);
  const contentType = response.headers.get('content-type') ?? '';
  assert.ok(contentType.startsWith('audio/') || contentType.includes('octet-stream'), contentType);
  const buffer = await response.arrayBuffer();
  assert.ok(buffer.byteLength > 1000, 'stream body too small');
});

test('guest can upgrade to an account and sign back in', async () => {
  const email = `tester-${Date.now()}@zudo.test`;
  const register = await api('/api/auth/register', { method: 'POST', body: { email, password: 'supersecret', displayName: 'Tester' } });
  assert.equal(register.status, 200);
  assert.equal(register.body.user.isGuest, false);

  const login = await api('/api/auth/login', { method: 'POST', auth: null, body: { email, password: 'supersecret' } });
  assert.equal(login.status, 200);

  const me = await api('/api/auth/me', { auth: login.body.token });
  assert.equal(me.body.user.email, email);
  assert.ok(me.body.stats.likes >= 1);
});

test('library requires authentication', async () => {
  const { status } = await api('/api/library/likes', { auth: null });
  assert.equal(status, 401);
});
