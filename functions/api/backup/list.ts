import { Context, getSession, jsonResponse } from '../_lib/auth';
import { sanitizeOptionalPrefix, sanitizeUserId } from '../_lib/r2';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env);
  if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!env.BACKUP_BUCKET) return jsonResponse({ ok: false, error: 'storage_unavailable' }, 503);
  let prefix: string, root: string;
  try { prefix = sanitizeOptionalPrefix(new URL(request.url).searchParams.get('prefix') || ''); root = `users/${sanitizeUserId(session.uid)}/`; }
  catch { return jsonResponse({ ok: false, error: 'invalid_path' }, 400); }
  const base = root + prefix, result = await env.BACKUP_BUCKET.list({ prefix: base, delimiter: '/', limit: 200, include: ['httpMetadata'] });
  const folders = result.delimitedPrefixes.map(p => p.slice(base.length).replace(/\/$/, ''));
  const items = result.objects.map(o => ({ key: o.key, name: o.key.slice(base.length), relativePath: o.key.slice(root.length), size: o.size, uploaded: o.uploaded, contentType: o.httpMetadata?.contentType || 'application/octet-stream' }));
  return jsonResponse({ ok: true, prefix, folders, items, truncated: result.truncated });
}
