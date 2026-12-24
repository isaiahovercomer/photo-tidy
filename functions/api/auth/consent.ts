import { Context, CURRENT_TERMS_VERSION, getSession, jsonResponse } from '../_lib/auth';
export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env);
  if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  let body: any; try { body = await request.json(); } catch { return jsonResponse({ ok: false, error: 'invalid_request' }, 400); }
  if (!body || body.version !== CURRENT_TERMS_VERSION) return jsonResponse({ ok: false, error: 'invalid_version' }, 400);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  const now = Date.now();
  await env.DB.prepare('UPDATE users SET terms_version = ?, terms_accepted_at = ?, last_active_at = ? WHERE id = ?').bind(CURRENT_TERMS_VERSION, now, now, session.uid).run();
  return jsonResponse({ ok: true, termsVersion: CURRENT_TERMS_VERSION, termsAcceptedAt: now });
}
