import { Context, getSession, isOwnerSession, jsonResponse } from '../_lib/auth';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env); if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!isOwnerSession(session, env)) return jsonResponse({ ok: false, error: 'forbidden' }, 403);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  const result = await env.DB.prepare('SELECT u.id, u.provider, u.provider_user_id, u.email, u.display_name, u.avatar_url, u.created_at, u.last_active_at, COUNT(s.id) AS op_count FROM users u LEFT JOIN operation_sessions s ON s.user_id = u.id GROUP BY u.id ORDER BY u.last_active_at DESC').bind().all();
  return jsonResponse({ ok: true, users: result.results });
}
