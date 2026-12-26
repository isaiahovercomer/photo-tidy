import { Context, getSession, isOwnerAccount, jsonResponse, listUserIdentities } from '../_lib/auth';
import { historyColumns, parseHistory } from '../_lib/history';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env); if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!await isOwnerAccount(env, session)) return jsonResponse({ ok: false, error: 'forbidden' }, 403);
  const userId = new URL(request.url).searchParams.get('userId');
  if (!userId || userId.length > 512 || !/^(google|line):[^\s:]+$/.test(userId)) return jsonResponse({ ok: false, error: 'invalid_user_id' }, 400);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  const user = await env.DB.prepare('SELECT id, provider, provider_user_id, email, display_name, avatar_url, created_at, last_active_at FROM users WHERE id = ?').bind(userId).first<Record<string, any>>();
  if (!user) return jsonResponse({ ok: false, error: 'user_not_found' }, 404);
  const identities = await listUserIdentities(env, userId);
  const providers = Array.from(new Set(identities.length ? identities.map(i => i.provider) : (user.provider ? [user.provider] : []))).sort();
  const result = await env.DB.prepare(`SELECT ${historyColumns} FROM operation_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`).bind(userId).all();
  return jsonResponse({ ok: true, user: { ...user, providers }, sessions: (result.results as Record<string, any>[]).map(parseHistory) });
}
