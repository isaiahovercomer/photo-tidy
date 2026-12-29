// GEM36: revoke / restore accounts
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { stripTypeScriptTypes } = require('node:module');

const root = path.join(__dirname, '..', 'functions', 'api');
// Load every needed TS module as a data: URL, rewriting relative imports to the loaded auth module.
async function load(file, authUrl) {
  let src = stripTypeScriptTypes(fs.readFileSync(path.join(root, file), 'utf8'));
  if (authUrl) {
    const exported = new Set(Object.keys(await import(authUrl)));
    src = src.replace(/import \{([^}]*)\} from '(?:(?:\.\.\/)+|\.\/)_lib\/auth';/g, (_, names) =>
      `import { ${names.split(',').map(n => n.trim()).filter(n => exported.has(n)).join(', ')} } from '${authUrl}';`);
  }
  return import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
}
async function setup() {
  const authSrc = stripTypeScriptTypes(fs.readFileSync(path.join(root, '_lib/auth.ts'), 'utf8'));
  const authUrl = 'data:text/javascript;base64,' + Buffer.from(authSrc).toString('base64');
  const auth = await import(authUrl);
  return {
    auth,
    revoke: await load('admin/users/revoke.ts', authUrl),
    restore: await load('admin/users/restore.ts', authUrl),
    me: await load('auth/me.ts', authUrl),
    mw: await load('_middleware.ts', authUrl),
    list: await load('auth/preferences.ts', authUrl)
  };
}
const SECRET = 'test-secret';
const OWNER = 'isaiah.overcomer@gmail.com';
function fakeDb(users, opts = {}) {
  const calls = { select: 0 };
  return {
    calls, users,
    prepare(sql) {
      return { bind: (...a) => ({
        first: async () => {
          if (/no_columns/.test(opts.mode || '') && /is_revoked|session_version/.test(sql)) throw new Error('D1_ERROR: no such column: is_revoked');
          if (/FROM users WHERE id/.test(sql)) { calls.select++; const u = users.find(x => x.id === a[0]); return u ? { ...u } : null; }
          return null;
        },
        all: async () => {
          if (/FROM user_identities/.test(sql)) return { results: users.filter(u => u.id === a[0] && u.identityEmail).map(u => ({ provider: 'google', provider_user_id: 'g', user_id: u.id, email: u.identityEmail })) };
          return { results: [] };
        },
        run: async () => {
          if (/SET is_revoked = 1/.test(sql)) { const u = users.find(x => x.id === a[2]); u.is_revoked = 1; u.revoked_at = a[0]; u.revoked_reason = a[1]; u.session_version = (u.session_version || 1) + 1; }
          else if (/SET is_revoked = 0/.test(sql)) { const u = users.find(x => x.id === a[0]); u.is_revoked = 0; u.revoked_at = null; u.revoked_reason = null; }
          return { success: true };
        }
      }) };
    }
  };
}
async function cookieFor(auth, session) {
  return 'ak_session=' + await auth.signToken({ exp: Date.now() + 100000, provider: 'google', displayName: 'x', avatarUrl: null, ...session }, SECRET);
}
const req = (url, cookie, body) => new Request('https://x.test' + url, { method: body ? 'POST' : 'GET', headers: { Cookie: cookie || '' }, body: body ? JSON.stringify(body) : undefined });
const mkUsers = () => [
  { id: 'owner', email: OWNER, is_revoked: 0, session_version: 1 },
  { id: 'alice', email: 'alice@example.com', is_revoked: 0, session_version: 1 },
  { id: 'bob', email: 'bob@example.com', is_revoked: 0, session_version: 1 }
];

test('migration only adds columns', () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'migrations/0004_user_revoke.sql'), 'utf8');
  const lines = sql.split('\n').map(l => l.trim()).filter(Boolean);
  assert.equal(lines.length, 4);
  for (const l of lines) assert.match(l, /^ALTER TABLE users ADD COLUMN /);
});

test('revoke bumps session_version, revoked user gets 403 via middleware, restore does not revive old session', async () => {
  const m = await setup();
  const users = mkUsers(); const env = { SESSION_SECRET: SECRET, DB: fakeDb(users) };
  const ownerCookie = await cookieFor(m.auth, { uid: 'owner', email: OWNER, sv: 1 });
  const aliceOld = await cookieFor(m.auth, { uid: 'alice', email: 'alice@example.com' }); // no sv => 1
  assert.equal((await m.auth.getSession(req('/api/x', aliceOld), env)).uid, 'alice');

  const r = await m.revoke.onRequestPost({ request: req('/api/admin/users/revoke', ownerCookie, { userId: 'alice', reason: 'abuse' }), env });
  assert.equal(r.status, 200);
  assert.equal(users[1].is_revoked, 1); assert.equal(users[1].session_version, 2); assert.equal(users[1].revoked_reason, 'abuse'); assert.ok(users[1].revoked_at);

  const blocked = await m.mw.onRequest({ next: () => m.list.onRequestPatch({ request: req('/api/auth/preferences', aliceOld), env }) });
  assert.equal(blocked.status, 403);
  assert.deepEqual(await blocked.json(), { ok: false, error: 'account_revoked' });

  const me = await m.me.onRequestGet({ request: req('/api/auth/me', aliceOld), env });
  assert.equal(me.status, 200);
  const meBody = await me.json(); assert.equal(meBody.user, null); assert.equal(meBody.revoked, true);

  const rr = await m.restore.onRequestPost({ request: req('/api/admin/users/restore', ownerCookie, { userId: 'alice' }), env });
  assert.equal(rr.status, 200);
  assert.equal(users[1].is_revoked, 0); assert.equal(users[1].revoked_at, null); assert.equal(users[1].revoked_reason, null);
  assert.equal(users[1].session_version, 2, 'restore keeps bumped version');
  assert.equal(await m.auth.getSession(req('/api/x', aliceOld), env), null, 'old session stays invalid after restore');
  const fresh = await cookieFor(m.auth, { uid: 'alice', email: 'alice@example.com', sv: 2 });
  assert.equal((await m.auth.getSession(req('/api/x', fresh), env)).uid, 'alice');
});

test('login is rejected for revoked accounts and returns current session_version', async () => {
  const m = await setup();
  const users = mkUsers(); users[1].is_revoked = 1; users[1].session_version = 3;
  const env = { DB: fakeDb(users) };
  await assert.rejects(m.auth.checkLoginAllowed(env, { uid: 'alice', provider: 'google', email: 'alice@example.com' }), /account_revoked/);
  assert.equal(await m.auth.checkLoginAllowed(env, { uid: 'bob', provider: 'google', email: 'bob@example.com' }), 1);
  users[2].session_version = 4;
  assert.equal(await m.auth.checkLoginAllowed(env, { uid: 'bob', provider: 'google', email: 'bob@example.com' }), 4);
});

test('owner cannot be revoked and revoked flag never locks owner out', async () => {
  const m = await setup();
  const users = mkUsers(); users.push({ id: 'linked', email: null, identityEmail: OWNER, is_revoked: 0, session_version: 1 });
  const env = { SESSION_SECRET: SECRET, DB: fakeDb(users) };
  const ownerCookie = await cookieFor(m.auth, { uid: 'owner', email: OWNER });
  for (const id of ['owner', 'linked']) {
    const r = await m.revoke.onRequestPost({ request: req('/api/admin/users/revoke', ownerCookie, { userId: id }), env });
    assert.equal(r.status, 403); assert.equal((await r.json()).error, 'owner_protected');
  }
  users[0].is_revoked = 1;
  assert.equal((await m.auth.getSession(req('/api/x', ownerCookie), env)).uid, 'owner');
  const miss = await m.revoke.onRequestPost({ request: req('/x', ownerCookie, { userId: 'nobody' }), env });
  assert.equal(miss.status, 404);
});

test('non-owner gets 403 and anonymous gets 401 on admin endpoints', async () => {
  const m = await setup();
  const env = { SESSION_SECRET: SECRET, DB: fakeDb(mkUsers()) };
  const bob = await cookieFor(m.auth, { uid: 'bob', email: 'bob@example.com' });
  for (const h of [m.revoke, m.restore]) {
    assert.equal((await h.onRequestPost({ request: req('/x', bob, { userId: 'alice' }), env })).status, 403);
    assert.equal((await h.onRequestPost({ request: req('/x', '', { userId: 'alice' }), env })).status, 401);
  }
});

test('missing columns do not break the site', async () => {
  const m = await setup();
  const env = { SESSION_SECRET: SECRET, DB: fakeDb(mkUsers(), { mode: 'no_columns' }) };
  const c = await cookieFor(m.auth, { uid: 'alice', email: 'alice@example.com', sv: 1 });
  assert.equal((await m.auth.getSession(req('/api/x', c), env)).uid, 'alice');
  assert.equal(await m.auth.checkLoginAllowed(env, { uid: 'alice', provider: 'google', email: 'a@x.com' }), 1);
  const ownerCookie = await cookieFor(m.auth, { uid: 'owner', email: OWNER });
  const r = await m.revoke.onRequestPost({ request: req('/x', ownerCookie, { userId: 'alice' }), env });
  assert.ok(r.status === 200 || r.status === 503);
});

test('getSession queries D1 once per request', async () => {
  const m = await setup();
  const db = fakeDb(mkUsers()); const env = { SESSION_SECRET: SECRET, DB: db };
  const request = req('/api/x', await cookieFor(m.auth, { uid: 'bob', email: 'bob@example.com' }));
  await m.auth.getSession(request, env); await m.auth.getSession(request, env);
  assert.equal(db.calls.select, 1);
});

test('frontend wires revoke/restore', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'cloud.js'), 'utf8');
  assert.match(js, /\/api\/admin\/users\/' \+ \(revoked \? 'restore' : 'revoke'\)/);
});
