import { Context, getSession, isOwnerAccount, jsonResponse } from '../_lib/auth';
import { analyzeFolderSuggestions, sanitizeOptionalPrefix, sanitizeUserId } from '../_lib/r2';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env);
  if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!await isOwnerAccount(env, session)) return jsonResponse({ ok: false, error: 'forbidden' }, 403);
  const bucket = env.BACKUP_BUCKET;
  if (!bucket) return jsonResponse({ ok: false, error: 'storage_unavailable' }, 503);
  const params = new URL(request.url).searchParams, userId = params.get('userId') || '';
  if (!userId) {
    const ids = new Set<string>();
    let cursor: string | undefined;
    do {
      const page = await bucket.list({ prefix: 'users/', delimiter: '/', limit: 1000, cursor });
      for (const p of page.delimitedPrefixes) { const id = p.slice(6).replace(/\/$/, ''); try { sanitizeUserId(id); ids.add(id); } catch { /* skip invalid keys */ } }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    const backupIds = new Set(ids);
    const rows = env.DB ? (await env.DB.prepare('SELECT id, display_name, email, provider, avatar_url FROM users').bind().all<{ id: string; display_name: string; email: string | null; provider: string; avatar_url: string | null }>()).results : [];
    const byId = new Map(rows.map(row => [row.id, row]));
    for (const row of rows) ids.add(row.id);
    const providersByUser = new Map<string, Set<string>>();
    if (env.DB) {
      try {
        const idRows = await env.DB.prepare('SELECT user_id, provider FROM user_identities').bind().all<{ user_id: string; provider: string }>();
        for (const r of idRows.results || []) {
          let set = providersByUser.get(r.user_id);
          if (!set) { set = new Set(); providersByUser.set(r.user_id, set); }
          set.add(r.provider);
        }
      } catch (error) {
        if (!/no such table/i.test(String(error))) throw error;
      }
    }
    const users = await Promise.all(Array.from(ids, async id => {
      const row = byId.get(id), hasBackup = backupIds.has(id);
      let itemCount = 0;
      if (hasBackup) {
        let next: string | undefined;
        do { const list = await bucket.list({ prefix: `users/${id}/`, limit: 1000, cursor: next }); itemCount += list.objects.length; next = list.truncated ? list.cursor : undefined; } while (next);
      }
      const set = providersByUser.get(id);
      const providers = set && set.size > 0 ? Array.from(set).sort() : (row?.provider ? [row.provider] : []);
      return { id, displayName: row?.display_name ?? id, email: row?.email ?? null, provider: row?.provider ?? null, providers, avatarUrl: row?.avatar_url ?? null, hasBackup, itemCount };
    }));
    return jsonResponse({ ok: true, mode: 'users', users });
  }
  let safeUserId: string, prefix: string;
  try { safeUserId = sanitizeUserId(userId); prefix = sanitizeOptionalPrefix(params.get('prefix') || ''); }
  catch { return jsonResponse({ ok: false, error: 'invalid_path' }, 400); }
  const root = `users/${safeUserId}/`, base = root + prefix;
  const result = await bucket.list({ prefix: base, delimiter: '/', limit: 200, include: ['httpMetadata'] });
  const folders = await Promise.all(result.delimitedPrefixes.slice(0, 30).map(async p => {
    const list = await bucket.list({ prefix: p, limit: 100 });
    return { name: p.slice(base.length).replace(/\/$/, ''), prefix: p.slice(root.length), count: list.objects.length, truncated: list.truncated };
  }));
  const items = result.objects.map(o => ({ key: o.key, name: o.key.slice(base.length), relativePath: o.key.slice(root.length), size: o.size, uploaded: o.uploaded, contentType: o.httpMetadata?.contentType || 'application/octet-stream' }));
  return jsonResponse({ ok: true, mode: 'browse', userId: safeUserId, prefix, folders, items, suggestions: analyzeFolderSuggestions(prefix, folders, items), truncated: result.truncated || result.delimitedPrefixes.length > 30 });
}
