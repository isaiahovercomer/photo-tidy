import { Context, getSession, isOwnerAccount, jsonResponse } from '../_lib/auth';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env); if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!await isOwnerAccount(env, session)) return jsonResponse({ ok: false, error: 'forbidden' }, 403);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  const base = (extra: string) => 'SELECT u.id, u.provider, u.provider_user_id, u.email, u.display_name, u.avatar_url, u.created_at, u.last_active_at, ' + extra + 'COUNT(s.id) AS op_count, COUNT(s.id) AS session_count FROM users u LEFT JOIN operation_sessions s ON s.user_id = u.id GROUP BY u.id ORDER BY u.last_active_at DESC';
  let result: D1Result<Record<string, any>>;
  try { result = await env.DB.prepare(base('u.is_revoked, u.revoked_at, u.revoked_reason, ')).bind().all<Record<string, any>>(); }
  catch (error) {
    if (!/no such column/i.test(String(error))) throw error;
    result = await env.DB.prepare(base('')).bind().all<Record<string, any>>();
  }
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
    return { ...row, is_revoked: Number(row.is_revoked) === 1 ? 1 : 0, revoked_at: row.revoked_at ?? null, revoked_reason: row.revoked_reason ?? null, providers };
  });
  return jsonResponse({ ok: true, users });
}
