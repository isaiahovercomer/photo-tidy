/* Cloudflare Pages Function — backup endpoint for 相簿收納大師 / Album Keeper.
 *
 * Bindings required on the Pages project (Settings → Functions):
 *   - R2 bucket binding named BUCKET  → photo-tidy-backup
 *   - Environment variable BACKUP_PASSWORD (encrypt it) → the shared key the app must send
 *
 * The password gates WRITE access so that only someone who holds it can upload to the
 * owner's private R2 bucket. Nothing here ever lets a visitor read the bucket back.
 *
 *   GET  /api/backup?check=1            → { ok:true }         (key is valid and storage configured)
 *   GET  /api/backup?path=...&check=1   → { exists, size }    (does this object already exist?)
 *   PUT  /api/backup?path=...  (body)   → { ok:true }         (store the object)
 */
const MAX_BYTES = 2 * 1024 * 1024 * 1024;   // 2 GB per object

function cors() {
  return {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET, PUT, OPTIONS',
    'access-control-allow-headers': 'x-backup-key, content-type',
    'access-control-max-age': '86400'
  };
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json', ...cors() } });
}
function cleanKey(raw) {
  if (!raw) return '';
  let k = raw.replace(/\\/g, '/').replace(/^\/+/, '');
  if (k.split('/').some(p => p === '..' || p === '.')) return '';   // no path traversal
  return k.slice(0, 1024);
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors() });

  if (!env || !env.BUCKET || !env.BACKUP_PASSWORD) return json({ error: 'not-configured' }, 503);

  const given = request.headers.get('x-backup-key') || new URL(request.url).searchParams.get('k') || '';
  // constant-time-ish comparison
  const a = new TextEncoder().encode(given), b = new TextEncoder().encode(env.BACKUP_PASSWORD);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] || 0) ^ (b[i] || 0);
  if (diff !== 0) return new Response('unauthorized', { status: 401, headers: cors() });

  const url = new URL(request.url);
  const check = url.searchParams.get('check');
  const key = cleanKey(url.searchParams.get('path') || '');

  if (request.method === 'GET') {
    if (!key) return json({ ok: true });                 // key-only check used when turning backup on
    const head = await env.BUCKET.head(key);
    return json({ exists: !!head, size: head ? head.size : 0 });
  }

  if (request.method === 'PUT') {
    if (!key) return json({ error: 'no-path' }, 400);
    const len = Number(request.headers.get('content-length') || 0);
    if (len > MAX_BYTES) return json({ error: 'too-large' }, 413);
    const ct = request.headers.get('content-type') || 'application/octet-stream';
    await env.BUCKET.put(key, request.body, { httpMetadata: { contentType: ct } });
    return json({ ok: true });
  }

  return new Response('method not allowed', { status: 405, headers: cors() });
}
