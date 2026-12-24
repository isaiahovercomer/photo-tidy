import { Context, getSession, jsonResponse } from '../_lib/auth';
import { historyColumns, parseHistory } from '../_lib/history';
const maxBody = 512 * 1024;
async function readBody(request: Request): Promise<string> {
  if (Number(request.headers.get('Content-Length')) > maxBody) throw new RangeError();
  if (!request.body) return '';
  const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let length = 0;
  try {
    while (true) { const part = await reader.read(); if (part.done) break; length += part.value.length; if (length > maxBody) { await reader.cancel(); throw new RangeError(); } chunks.push(part.value); }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env); if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  const result = await env.DB.prepare(`SELECT ${historyColumns} FROM operation_sessions WHERE user_id = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 50`).bind(session.uid, Date.now() - 90 * 86400000).all();
  return jsonResponse({ ok: true, sessions: (result.results as Record<string, any>[]).map(parseHistory) });
}
export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env); if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  let body: any;
  try { body = JSON.parse(await readBody(request)); } catch (error) { return jsonResponse({ ok: false, error: error instanceof RangeError ? 'body_too_large' : 'invalid_json' }, error instanceof RangeError ? 413 : 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.folderName !== 'string' || body.folderName.length > 200 || !['dedup', 'faces', 'exif', 'restore', 'manual'].includes(body.opType) || !body.summary || typeof body.summary !== 'object' || Array.isArray(body.summary) || new TextEncoder().encode(JSON.stringify(body.summary)).length > 4096 || !Array.isArray(body.entries) || body.entries.length > 5000 || !body.entries.every((e: any) => e && typeof e === 'object' && !Array.isArray(e) && typeof e.fromPath === 'string' && typeof e.toPath === 'string' && typeof e.action === 'string' && (e.size === undefined || (typeof e.size === 'number' && Number.isSafeInteger(e.size) && e.size >= 0)))) return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  const entries = body.entries.map((e: any) => ({ fromPath: e.fromPath, toPath: e.toPath, action: e.action, ...(e.size === undefined ? {} : { size: e.size }) }));
  const totalBytes = entries.reduce((sum: number, e: { size?: number }) => sum + (e.size || 0), 0);
  if (!Number.isSafeInteger(totalBytes)) return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  const id = crypto.randomUUID(), createdAt = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO operation_sessions (id, user_id, folder_name, op_type, summary_json, entries_json, item_count, total_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, session.uid, body.folderName, body.opType, JSON.stringify(body.summary), JSON.stringify(entries), entries.length, totalBytes, createdAt),
    env.DB.prepare('UPDATE users SET last_active_at = ? WHERE id = ?').bind(createdAt, session.uid),
    env.DB.prepare('DELETE FROM operation_sessions WHERE user_id = ? AND created_at < ?').bind(session.uid, createdAt - 90 * 86400000),
    env.DB.prepare('DELETE FROM operation_sessions WHERE user_id = ? AND id NOT IN (SELECT id FROM operation_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50)').bind(session.uid, session.uid)
  ]);
  return jsonResponse({ ok: true, id, createdAt });
}
