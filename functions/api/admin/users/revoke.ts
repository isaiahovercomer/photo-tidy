import { Context, getSession, isOwnerAccount, jsonResponse, listUserIdentities, isOwnerEmail } from '../../_lib/auth';
export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env); if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!await isOwnerAccount(env, session)) return jsonResponse({ ok: false, error: 'forbidden' }, 403);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) return jsonResponse({ ok: false, error: 'bad_origin' }, 403);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  let body: any = null;
  try { body = await request.json(); } catch { /* handled below */ }
  const userId = body && typeof body.userId === 'string' ? body.userId.trim() : '';
  if (!userId) return jsonResponse({ ok: false, error: 'bad_request' }, 400);
  const reason = body && typeof body.reason === 'string' && body.reason.trim() ? body.reason.trim().slice(0, 500) : null;
  const target = await env.DB.prepare('SELECT id, email FROM users WHERE id = ?').bind(userId).first<{ id: string; email: string | null }>();
  if (!target) return jsonResponse({ ok: false, error: 'not_found' }, 404);
  const identities = await listUserIdentities(env, userId);
  if (isOwnerEmail(target.email, env) || identities.some(i => isOwnerEmail(i.email, env))) return jsonResponse({ ok: false, error: 'owner_protected' }, 403);
  try {
    await env.DB.prepare('UPDATE users SET is_revoked = 1, revoked_at = ?, revoked_reason = ?, session_version = COALESCE(session_version, 1) + 1 WHERE id = ?').bind(new Date().toISOString(), reason, userId).run();
  } catch (error) {
    if (/no such column/i.test(String(error))) return jsonResponse({ ok: false, error: 'migration_required' }, 503);
    throw error;
  }
  return jsonResponse({ ok: true, userId });
}
