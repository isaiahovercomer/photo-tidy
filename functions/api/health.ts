import { Context, jsonResponse } from './_lib/auth';
export async function onRequestGet({ env }: Context): Promise<Response> {
  let db = false;
  try { if (env.DB) { await env.DB.prepare('SELECT 1').bind().first(); db = true; } } catch { /* unavailable */ }
  return jsonResponse({ ok: true, version: '3.4.1', db, r2: Boolean(env.BACKUP_BUCKET) });
}
