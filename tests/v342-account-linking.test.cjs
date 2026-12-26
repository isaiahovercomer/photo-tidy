const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { stripTypeScriptTypes } = require('node:module');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* Compile TS functions into a temp directory as ESM .mjs so relative imports work natively. */
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ak-v342-'));
after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

const TS_FILES = [
  'functions/api/_lib/auth.ts',
  'functions/api/_lib/oauth.ts',
  'functions/api/_lib/history.ts',
  'functions/api/_lib/r2.ts',
  'functions/api/auth/me.ts',
  'functions/api/auth/google/callback.ts',
  'functions/api/auth/line/callback.ts',
  'functions/api/admin/users.ts',
  'functions/api/admin/user-history.ts',
  'functions/api/admin/r2-browse.ts',
  'functions/api/admin/r2-file.ts'
];

for (const rel of TS_FILES) {
  let code = stripTypeScriptTypes(read(rel));
  code = code.replace(/(from\s+['"])(\.[^'"]+)(['"])/g, (_, a, spec, c) =>
    `${a}${spec.endsWith('.mjs') ? spec : spec + '.mjs'}${c}`
  );
  if (rel === 'functions/api/_lib/auth.ts') {
    code += '\nexport const Context = null, Session = null, DriveToken = null, OAuthState = null, Provider = null, Env = null, UserIdentity = null, LoginProfile = null, ResolvedLogin = null;\n';
  }
  const out = path.join(tmpDir, rel.replace(/\.ts$/, '.mjs'));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, code, 'utf8');
}

const loadMod = rel => import(pathToFileURL(path.join(tmpDir, rel.replace(/\.ts$/, '.mjs'))).href);

/* Real SQLite-backed D1 mock executing actual migrations 0001, 0002, 0003. */
function createMockD1() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(read('migrations/0001_init.sql'));
  db.exec(read('migrations/0002_terms_and_r2.sql'));
  db.exec(read('migrations/0003_user_identities.sql'));
  return {
    raw: db,
    prepare(sql) {
      const stmt = db.prepare(sql);
      const makeBound = params => ({
        async first() {
          const row = stmt.get(...params);
          return row === undefined ? null : { ...row };
        },
        async all() {
          return { results: stmt.all(...params).map(r => ({ ...r })) };
        },
        async run() {
          const info = stmt.run(...params);
          return { success: true, meta: { changes: info.changes } };
        }
      });
      return {
        bind(...params) { return makeBound(params); },
        first() { return makeBound([]).first(); },
        all() { return makeBound([]).all(); },
        run() { return makeBound([]).run(); }
      };
    }
  };
}

/* In-memory R2Bucket mock supporting list, head, get, put, delete. */
function createMockR2() {
  const store = new Map();
  return {
    store,
    async put(key, body, opts = {}) {
      const data = typeof body === 'string' ? body : String(body);
      store.set(key, {
        key,
        body: data,
        size: Buffer.byteLength(data),
        uploaded: new Date(),
        httpMetadata: opts.httpMetadata || { contentType: 'image/webp' },
        customMetadata: opts.customMetadata || {}
      });
    },
    async head(key) {
      const item = store.get(key);
      return item ? { key: item.key, size: item.size, httpMetadata: item.httpMetadata } : null;
    },
    async get(key) {
      const item = store.get(key);
      return item ? { ...item } : null;
    },
    async delete(key) {
      store.delete(key);
    },
    async list({ prefix = '', delimiter } = {}) {
      const objects = [];
      const prefixes = new Set();
      for (const [key, item] of store.entries()) {
        if (!key.startsWith(prefix)) continue;
        const rest = key.slice(prefix.length);
        if (delimiter && rest.includes(delimiter)) {
          prefixes.add(prefix + rest.slice(0, rest.indexOf(delimiter) + 1));
        } else {
          objects.push({ key, size: item.size, uploaded: item.uploaded, httpMetadata: item.httpMetadata });
        }
      }
      return { objects, delimitedPrefixes: Array.from(prefixes), truncated: false };
    }
  };
}

function insertOpSession(DB, id, userId, createdAt = Date.now()) {
  DB.raw.prepare(
    `INSERT INTO operation_sessions (id, user_id, folder_name, op_type, summary_json, entries_json, item_count, total_bytes, created_at)
     VALUES (?, ?, 'Album', 'dedup', '{}', '[]', 2, 1024, ?)`
  ).run(id, userId, createdAt);
}

const SECRET = 'test-session-secret-v342';
const OWNER_EMAIL = 'owner@example.com';

test('migration 0003 backfills existing users into user_identities', () => {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(read('migrations/0001_init.sql'));
  db.exec(read('migrations/0002_terms_and_r2.sql'));
  db.prepare(
    `INSERT INTO users (id, provider, provider_user_id, email, display_name, avatar_url, created_at, last_active_at)
     VALUES ('google:g1', 'google', 'g1', 'a@b.com', 'Alice', NULL, 1000, 2000)`
  ).run();
  db.exec(read('migrations/0003_user_identities.sql'));
  const rows = db.prepare('SELECT * FROM user_identities').all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].provider, 'google');
  assert.equal(rows[0].provider_user_id, 'g1');
  assert.equal(rows[0].user_id, 'google:g1');
  assert.equal(rows[0].email, 'a@b.com');
  assert.equal(rows[0].linked_at, 1000);
  assert.equal(rows[0].last_login_at, 2000);
});

test('Google -> LINE linking: fresh LINE identity and merging existing LINE user with operation_sessions + R2', async () => {
  const auth = await loadMod('functions/api/_lib/auth.ts');
  const DB = createMockD1();
  const BACKUP_BUCKET = createMockR2();
  const env = { DB, BACKUP_BUCKET, SESSION_SECRET: SECRET, OWNER_EMAIL };

  // 1) Fresh LINE identity linked onto Google user
  const g1 = await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'g-fresh', email: 'fresh@example.com', displayName: 'Fresh User', avatarUrl: null
  });
  assert.equal(g1.uid, 'google:g-fresh');

  const linkedFresh = await auth.resolveAndUpsertLogin(env, {
    provider: 'line', sub: 'l-fresh', email: null, displayName: 'Fresh LINE', avatarUrl: null
  }, g1.uid);
  assert.equal(linkedFresh.uid, 'google:g-fresh');
  assert.equal(linkedFresh.mergedFrom, null);
  const freshIds = await auth.listUserIdentities(env, g1.uid);
  assert.deepEqual(freshIds.map(i => i.provider).sort(), ['google', 'line']);

  // 2) Existing LINE user with operation_sessions + R2 merged into Google user
  const g2 = await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'g-main', email: 'main@example.com', displayName: 'Main Google', avatarUrl: null
  });
  const l2 = await auth.resolveAndUpsertLogin(env, {
    provider: 'line', sub: 'l-old', email: null, displayName: 'Old LINE', avatarUrl: null
  });
  insertOpSession(DB, 'op-g1', g2.uid, 1000);
  insertOpSession(DB, 'op-l1', l2.uid, 2000);
  insertOpSession(DB, 'op-l2', l2.uid, 3000);
  await BACKUP_BUCKET.put(`users/${g2.uid}/shared.webp`, 'keep-target');
  await BACKUP_BUCKET.put(`users/${l2.uid}/shared.webp`, 'from-source-should-not-overwrite');
  await BACKUP_BUCKET.put(`users/${l2.uid}/only-line.webp`, 'line-preview');

  const merged = await auth.resolveAndUpsertLogin(env, {
    provider: 'line', sub: 'l-old', email: null, displayName: 'Old LINE', avatarUrl: null
  }, g2.uid);
  assert.equal(merged.uid, 'google:g-main');
  assert.equal(merged.mergedFrom, 'line:l-old');

  // Absorbed user row is deleted
  const oldRow = await DB.prepare('SELECT * FROM users WHERE id = ?').bind('line:l-old').first();
  assert.equal(oldRow, null);

  // All 3 operation_sessions now belong to google:g-main
  const sessions = await DB.prepare('SELECT id FROM operation_sessions WHERE user_id = ?').bind(g2.uid).all();
  assert.equal(sessions.results.length, 3);

  // R2 objects migrated without overwriting existing target key, and source keys deleted
  assert.equal((await BACKUP_BUCKET.get(`users/${g2.uid}/shared.webp`)).body, 'keep-target');
  assert.equal((await BACKUP_BUCKET.get(`users/${g2.uid}/only-line.webp`)).body, 'line-preview');
  assert.equal(await BACKUP_BUCKET.get(`users/${l2.uid}/shared.webp`), null);
  assert.equal(await BACKUP_BUCKET.get(`users/${l2.uid}/only-line.webp`), null);

  // Re-login via LINE resolves to unified google:g-main uid
  const reloginLine = await auth.resolveAndUpsertLogin(env, {
    provider: 'line', sub: 'l-old', email: null, displayName: 'Old LINE', avatarUrl: null
  });
  assert.equal(reloginLine.uid, 'google:g-main');
  const reloginGoogle = await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'g-main', email: 'main@example.com', displayName: 'Main Google', avatarUrl: null
  });
  assert.equal(reloginGoogle.uid, 'google:g-main');
});

test('LINE -> Google linking: fresh Google identity and merging existing Google user with operation_sessions', async () => {
  const auth = await loadMod('functions/api/_lib/auth.ts');
  const DB = createMockD1();
  const env = { DB, SESSION_SECRET: SECRET, OWNER_EMAIL };

  // 1) Fresh Google identity linked onto LINE user
  const l1 = await auth.resolveAndUpsertLogin(env, {
    provider: 'line', sub: 'l-first', email: null, displayName: 'LINE First', avatarUrl: null
  });
  assert.equal(l1.uid, 'line:l-first');

  const linkedFresh = await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'g-new', email: 'new@example.com', displayName: 'Google New', avatarUrl: null
  }, l1.uid);
  assert.equal(linkedFresh.uid, 'line:l-first');
  assert.equal(linkedFresh.email, 'new@example.com');
  assert.equal(linkedFresh.mergedFrom, null);

  // 2) Existing Google user with operation_sessions merged into LINE user
  const l2 = await auth.resolveAndUpsertLogin(env, {
    provider: 'line', sub: 'l-keep', email: null, displayName: 'LINE Keeper', avatarUrl: null
  });
  const g2 = await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'g-absorb', email: 'absorb@example.com', displayName: 'Google Absorb', avatarUrl: null
  });
  DB.raw.prepare("UPDATE users SET terms_version = 'v1.0', terms_accepted_at = 5555 WHERE id = ?").run(g2.uid);
  insertOpSession(DB, 'op-l', l2.uid, 1000);
  insertOpSession(DB, 'op-g', g2.uid, 2000);

  const merged = await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'g-absorb', email: 'absorb@example.com', displayName: 'Google Absorb', avatarUrl: null
  }, l2.uid);
  assert.equal(merged.uid, 'line:l-keep');
  assert.equal(merged.mergedFrom, 'google:g-absorb');
  assert.equal(merged.email, 'absorb@example.com');

  const absorbedRow = await DB.prepare('SELECT * FROM users WHERE id = ?').bind(g2.uid).first();
  assert.equal(absorbedRow, null);

  const survivingRow = await DB.prepare('SELECT * FROM users WHERE id = ?').bind(l2.uid).first();
  assert.equal(survivingRow.email, 'absorb@example.com');
  assert.equal(survivingRow.terms_version, 'v1.0');
  assert.equal(survivingRow.terms_accepted_at, 5555);

  const sessions = await DB.prepare('SELECT id FROM operation_sessions WHERE user_id = ?').bind(l2.uid).all();
  assert.equal(sessions.results.length, 2);

  // Re-login via Google resolves to unified line:l-keep uid
  const reloginG = await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'g-absorb', email: 'absorb@example.com', displayName: 'Google Absorb', avatarUrl: null
  });
  assert.equal(reloginG.uid, 'line:l-keep');
});

test('isOwnerAccount grants owner access via linked LINE and /api/admin/users returns 1 unified user with combined session_count', async () => {
  const auth = await loadMod('functions/api/_lib/auth.ts');
  const meMod = await loadMod('functions/api/auth/me.ts');
  const adminUsersMod = await loadMod('functions/api/admin/users.ts');
  const adminHistoryMod = await loadMod('functions/api/admin/user-history.ts');
  const adminR2Mod = await loadMod('functions/api/admin/r2-browse.ts');

  const DB = createMockD1();
  const BACKUP_BUCKET = createMockR2();
  const env = { DB, BACKUP_BUCKET, SESSION_SECRET: SECRET, OWNER_EMAIL };

  // Owner initially logs in via LINE, then links Google owner email (merging prior Google sessions)
  const ownerLine = await auth.resolveAndUpsertLogin(env, {
    provider: 'line', sub: 'owner-line-sub', email: null, displayName: 'Owner LINE', avatarUrl: null
  });
  const ownerGoogle = await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'owner-google-sub', email: 'OWNER@EXAMPLE.COM', displayName: 'Owner Google', avatarUrl: null
  });
  insertOpSession(DB, 's1', ownerLine.uid, 1000);
  insertOpSession(DB, 's2', ownerGoogle.uid, 2000);
  insertOpSession(DB, 's3', ownerGoogle.uid, 3000);

  await auth.resolveAndUpsertLogin(env, {
    provider: 'google', sub: 'owner-google-sub', email: 'OWNER@EXAMPLE.COM', displayName: 'Owner Google', avatarUrl: null
  }, ownerLine.uid);

  // Owner logs in via LINE (session.provider === 'line', session.email === null)
  const lineSession = {
    uid: ownerLine.uid,
    provider: 'line',
    email: null,
    displayName: 'Owner LINE',
    avatarUrl: null,
    exp: Date.now() + 60000
  };
  assert.equal(auth.isOwnerSession(lineSession, env), false, 'sync isOwnerSession is false for LINE session');
  assert.equal(await auth.isOwnerAccount(env, lineSession), true, 'async isOwnerAccount grants owner access via linked Google');

  // Non-owner is still denied
  const other = await auth.resolveAndUpsertLogin(env, {
    provider: 'line', sub: 'other-sub', email: null, displayName: 'Other', avatarUrl: null
  });
  const otherSession = { uid: other.uid, provider: 'line', email: null, displayName: 'Other', avatarUrl: null, exp: Date.now() + 60000 };
  assert.equal(await auth.isOwnerAccount(env, otherSession), false);

  const ownerCookie = 'ak_session=' + await auth.signToken(lineSession, SECRET);

  // /api/auth/me returns providers, identities, and isOwner: true
  const meRes = await meMod.onRequestGet({
    request: new Request('https://example.test/api/auth/me', { headers: { Cookie: ownerCookie } }),
    env
  });
  const meBody = await meRes.json();
  assert.equal(meBody.ok, true);
  assert.equal(meBody.user.isOwner, true);
  assert.deepEqual(meBody.user.providers, ['google', 'line']);
  assert.equal(meBody.user.identities.length, 2);

  // /api/admin/users returns unified row with providers ['google', 'line'] and combined session_count = 3
  const usersRes = await adminUsersMod.onRequestGet({
    request: new Request('https://example.test/api/admin/users', { headers: { Cookie: ownerCookie } }),
    env
  });
  assert.equal(usersRes.status, 200);
  const usersBody = await usersRes.json();
  assert.equal(usersBody.ok, true);
  const ownerRow = usersBody.users.find(u => u.id === ownerLine.uid);
  assert.ok(ownerRow, 'unified owner row present');
  assert.equal(usersBody.users.filter(u => (u.email || '').toLowerCase() === OWNER_EMAIL).length, 1, 'exactly 1 unified owner row');
  assert.deepEqual(ownerRow.providers, ['google', 'line']);
  assert.equal(ownerRow.session_count, 3);
  assert.equal(ownerRow.op_count, 3);

  // /api/admin/user-history attaches providers to user
  const histRes = await adminHistoryMod.onRequestGet({
    request: new Request(`https://example.test/api/admin/user-history?userId=${encodeURIComponent(ownerLine.uid)}`, { headers: { Cookie: ownerCookie } }),
    env
  });
  assert.equal(histRes.status, 200);
  const histBody = await histRes.json();
  assert.deepEqual(histBody.user.providers, ['google', 'line']);
  assert.equal(histBody.sessions.length, 3);

  // /api/admin/r2-browse attaches providers to user objects
  const r2Res = await adminR2Mod.onRequestGet({
    request: new Request('https://example.test/api/admin/r2-browse', { headers: { Cookie: ownerCookie } }),
    env
  });
  assert.equal(r2Res.status, 200);
  const r2Body = await r2Res.json();
  const r2Owner = r2Body.users.find(u => u.id === ownerLine.uid);
  assert.deepEqual(r2Owner.providers, ['google', 'line']);
});

test('oauth start(link=1) requires active session and sets link/linkUid in state cookie', async () => {
  const auth = await loadMod('functions/api/_lib/auth.ts');
  const oauth = await loadMod('functions/api/_lib/oauth.ts');
  const env = {
    SESSION_SECRET: SECRET,
    GOOGLE_CLIENT_ID: 'gid',
    GOOGLE_CLIENT_SECRET: 'gsec',
    LINE_CHANNEL_ID: 'lid',
    LINE_CHANNEL_SECRET: 'lsec'
  };

  // Without session -> failure redirect
  const noSess = await oauth.start({ request: new Request('https://example.test/api/auth/line/start?link=1'), env }, 'line');
  assert.equal(noSess.status, 302);
  assert.match(noSess.headers.get('Location'), /#auth_error=line_failed$/);

  // With session -> state cookie carries link: true and linkUid
  const sessToken = await auth.signToken({
    uid: 'google:abc', provider: 'google', email: 'a@b.com', displayName: 'A', avatarUrl: null, exp: Date.now() + 60000
  }, SECRET);
  const okRes = await oauth.start({
    request: new Request('https://example.test/api/auth/line/start?link=1', { headers: { Cookie: `ak_session=${sessToken}` } }),
    env
  }, 'line');
  assert.equal(okRes.status, 302);
  const setCookie = okRes.headers.get('Set-Cookie') || '';
  const m = setCookie.match(/ak_oauth_state=([^;]+)/);
  assert.ok(m, 'ak_oauth_state cookie set');
  const state = await auth.verifyToken(m[1], SECRET);
  assert.equal(state.link, true);
  assert.equal(state.linkUid, 'google:abc');
});

test('cloud.js static & DOM checks: no innerHTML, link buttons, linked badge, admin providers, link_ok toast', async () => {
  const src = read('cloud.js');
  assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML/, 'cloud.js must never use innerHTML');
  assert.match(src, /\/api\/auth\/line\/start\?link=1/);
  assert.match(src, /\/api\/auth\/google\/start\?link=1/);
  assert.match(src, /params\.has\('link_ok'\)/);
  assert.match(src, /linkGoogle:\s*'綁定 Google'/);
  assert.match(src, /linkLine:\s*'綁定 LINE'/);
  assert.match(src, /linkedBoth:\s*'Google \+ LINE 已綁定'/);
  assert.match(src, /linkOk:\s*'帳號已綁定完成'/);

  // Verify DOM rendering in VM for #link_ok=line toast and link buttons
  const els = new Map();
  const mk = (tag = 'div') => ({
    tagName: tag.toUpperCase(),
    children: [],
    attrs: {},
    style: {},
    dataset: {},
    textContent: '',
    hidden: true,
    open: false,
    className: '',
    get firstChild() { return this.children[0] || null; },
    append(...c) { this.children.push(...c); },
    replaceChildren(...c) { this.children = c; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k]; },
    addEventListener() {},
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector() { return null; },
    querySelectorAll() { return []; }
  });
  const terms = mk('dialog'), h3 = mk('h3'), lis = Array.from({ length: 20 }, (_, i) => { const li = mk('li'); li.textContent = 'T' + i; return li; });
  terms.querySelector = s => (s === 'h3' ? h3 : null);
  terms.querySelectorAll = s => (s === 'ol > li' ? lis : []);
  const doc = {
    createElement: mk,
    createElementNS: (_, t) => mk(t),
    createTextNode: t => ({ textContent: t }),
    body: mk('body'),
    getElementById: id => id === 'termsDialog' ? terms : (els.get(id) || (els.set(id, mk()), els.get(id)))
  };
  const fetchMock = async url => {
    if (url === '/api/auth/config') return { ok: true, json: async () => ({ google: true, line: true }) };
    if (url === '/api/auth/me') return {
      ok: true,
      json: async () => ({
        ok: true,
        user: { id: 'google:1', provider: 'google', providers: ['google'], displayName: 'Tester', termsVersion: 'v1.0', r2SyncEnabled: true, isOwner: true }
      })
    };
    throw new Error('unexpected ' + url);
  };
  const ctx = {
    document: doc,
    window: {},
    location: { hash: '#link_ok=line', pathname: '/', search: '', href: 'https://example.test/#link_ok=line' },
    history: { state: null, replaceState() {} },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    fetch: fetchMock,
    URLSearchParams,
    URL,
    setTimeout: () => 0,
    clearTimeout: () => {},
    Promise,
    console,
    alert() {},
    confirm() { return false; }
  };
  vm.runInNewContext(src, ctx);
  await new Promise(r => setImmediate(r));

  // Toast shows linkOk message
  const toast = els.get('toast');
  assert.equal(toast.hidden, false);
  assert.equal(toast.textContent, '帳號已綁定完成');

  // Account bar has Link LINE button (since user only has google)
  const flatten = el => [el, ...(el.children || []).flatMap(flatten)];
  const nodes = flatten(els.get('cloudAccount'));
  assert.ok(nodes.some(n => n.textContent === '綁定 LINE'), 'shows Link LINE button for Google-only user');
  assert.ok(!nodes.some(n => n.textContent === '綁定 Google'), 'does not show Link Google button when Google already linked');
});
