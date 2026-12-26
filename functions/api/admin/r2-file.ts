import { Context, getSession, isOwnerAccount, jsonResponse } from '../_lib/auth';
import { assertValidAdminR2Key } from '../_lib/r2';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env);
  if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!await isOwnerAccount(env, session)) return jsonResponse({ ok: false, error: 'forbidden' }, 403);
  if (!env.BACKUP_BUCKET) return jsonResponse({ ok: false, error: 'storage_unavailable' }, 503);
  const key = new URL(request.url).searchParams.get('key') || '';
  try { assertValidAdminR2Key(key); } catch { return jsonResponse({ ok: false, error: 'invalid_key' }, 400); }
  const object = await env.BACKUP_BUCKET.get(key);
  if (!object) return jsonResponse({ ok: false, error: 'not_found' }, 404);
  return new Response(object.body, { headers: { 'Content-Type': object.httpMetadata?.contentType || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=300' } });
}
