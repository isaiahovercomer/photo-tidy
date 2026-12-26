import { Context, getSession, isOwnerAccount, jsonResponse } from '../_lib/auth';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env); if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!await isOwnerAccount(env, session)) return jsonResponse({ ok: false, error: 'forbidden' }, 403);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  const result = await env.DB.prepare(
    'SELECT u.id, u.provider, u.provider_user_id, u.email, u.display_name, u.avatar_url, u.created_at, u.last_active_at, COUNT(s.id) AS op_count, COUNT(s.id) AS session_count FROM users u LEFT JOIN operation_sessions s ON s.user_id = u.id GROUP BY u.id ORDER BY u.last_active_at DESC'
  ).bind().all<Record<string, any>>();
  const providersByUser = new Map<string, Set<string>>();
  try {
    const idRows = await env.DB.prepare('SELECT user_id, provider FROM user_identities').bind().all<{ user_id: string; provider: string }>();
    for (const row of idRows.results || []) {
      let set = providersByUser.get(row.user_id);
      if (!set) { set = new Set(); providersByUser.set(row.user_id, set); }
      set.add(row.provider);
    }
  } catch (error) {
    if (!/no such table/i.test(String(error))) throw error;
  }
  const users = (result.results || []).map(row => {
    const set = providersByUser.get(row.id);
    const providers = set && set.size > 0 ? Array.from(set).sort() : (row.provider ? [row.provider] : []);
    return { ...row, providers };
  });
  return jsonResponse({ ok: true, users });
}
