import { Context, getSession, jsonResponse } from '../_lib/auth';
export async function onRequestPatch({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env);
  if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  let body: any; try { body = await request.json(); } catch { return jsonResponse({ ok: false, error: 'invalid_request' }, 400); }
  if (!body || typeof body.r2SyncEnabled !== 'boolean') return jsonResponse({ ok: false, error: 'invalid_preference' }, 400);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  await env.DB.prepare('UPDATE users SET r2_sync_enabled = ?, last_active_at = ? WHERE id = ?').bind(body.r2SyncEnabled ? 1 : 0, Date.now(), session.uid).run();
  return jsonResponse({ ok: true, r2SyncEnabled: body.r2SyncEnabled });
}
export const onRequestPost = onRequestPatch;
