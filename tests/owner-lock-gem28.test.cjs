// GEM28 owner lock: isaiah.overcomer@gmail.com stays owner regardless of OWNER_EMAIL.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { stripTypeScriptTypes } = require('node:module');

test('owner email is hardcoded and not replaceable by OWNER_EMAIL', async () => {
  const source = stripTypeScriptTypes(fs.readFileSync('functions/api/_lib/auth.ts', 'utf8'));
  const mod = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  const owner = { uid: 'u1', provider: 'google', email: 'Isaiah.Overcomer@gmail.com' };
  assert.equal(mod.isOwnerSession(owner, {}), true, 'owner when OWNER_EMAIL omitted');
  assert.equal(mod.isOwnerSession(owner, { OWNER_EMAIL: 'someone@example.com' }), true, 'owner when OWNER_EMAIL is someone else');
  assert.equal(mod.isOwnerSession({ uid: 'u2', provider: 'google', email: 'someone@example.com' }, { OWNER_EMAIL: 'someone@example.com' }), true, 'OWNER_EMAIL may add');
  assert.equal(mod.isOwnerSession({ uid: 'u3', provider: 'google', email: 'random@example.com' }, {}), false);
  const env = { OWNER_EMAIL: 'someone@example.com', DB: { prepare: () => ({ bind: () => ({ all: async () => ({ results: [{ provider: 'google', email: 'isaiah.overcomer@gmail.com' }] }) }) }) } };
  assert.equal(await mod.isOwnerAccount(env, { uid: 'u4', provider: 'line', email: null }), true, 'LINE-linked owner recognized via Google identity');
});
