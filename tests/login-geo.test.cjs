const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { stripTypeScriptTypes } = require('node:module');
const { DatabaseSync } = require('node:sqlite');

const MIGRATION_SQL = fs.readFileSync(
  path.join(__dirname, '..', 'migrations', '0005_login_geo.sql'),
  'utf8'
);

async function loadLoginGeo() {
  const src = stripTypeScriptTypes(
    fs.readFileSync(path.join(__dirname, '..', 'functions', 'api', '_lib', 'loginGeo.ts'), 'utf8')
  );
  return import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
}

/** 以 node:sqlite 模擬 D1 介面 */
function createMockD1() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(MIGRATION_SQL);
  const db = {
    prepare(query) {
      let args = [];
      const stmt = {
        bind(...values) {
          args = values;
          return stmt;
        },
        async run() {
          sql.prepare(query).run(...args);
          return { success: true };
        },
      };
      return stmt;
    },
  };
  return { db, sql };
}

function makeRequest(country) {
  const req = new Request('https://album-keeper.example/api/auth/google/callback');
  if (country !== undefined) {
    Object.defineProperty(req, 'cf', { value: { country }, configurable: true });
  }
  return req;
}

test('有效國家代碼會寫入一筆 login_geo 紀錄', async () => {
  const { recordLoginGeo } = await loadLoginGeo();
  const { db, sql } = createMockD1();
  const before = Date.now();
  await recordLoginGeo(makeRequest('tw'), { DB: db }, 'google');
  const after = Date.now();

  const rows = sql.prepare('SELECT site, provider, country, at FROM login_geo').all();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].site, 'album-keeper');
  assert.equal(rows[0].provider, 'google');
  assert.equal(rows[0].country, 'TW');
  assert.ok(rows[0].at >= before && rows[0].at <= after);
});

test('缺少 cf 或國家代碼為 XX、T1 或非法格式時不寫入', async () => {
  const { recordLoginGeo } = await loadLoginGeo();
  const { db, sql } = createMockD1();
  await recordLoginGeo(makeRequest(undefined), { DB: db }, 'google');
  await recordLoginGeo(makeRequest('XX'), { DB: db }, 'line');
  await recordLoginGeo(makeRequest('T1'), { DB: db }, 'google');
  await recordLoginGeo(makeRequest('TWN'), { DB: db }, 'google');
  await recordLoginGeo(makeRequest('12'), { DB: db }, 'line');

  const rows = sql.prepare('SELECT * FROM login_geo').all();
  assert.equal(rows.length, 0);
});

test('DB 不存在或丟出例外時不會拋出錯誤', async () => {
  const { recordLoginGeo } = await loadLoginGeo();
  await assert.doesNotReject(async () => {
    await recordLoginGeo(makeRequest('US'), {}, 'google');
    await recordLoginGeo(makeRequest('US'), null, 'google');
    const brokenDb = {
      prepare() {
        throw new Error('D1 failure');
      },
    };
    await recordLoginGeo(makeRequest('US'), { DB: brokenDb }, 'line');
  });
});

test('migration 可重複執行不報錯', () => {
  const sql = new DatabaseSync(':memory:');
  assert.doesNotThrow(() => {
    sql.exec(MIGRATION_SQL);
    sql.exec(MIGRATION_SQL);
  });
});
