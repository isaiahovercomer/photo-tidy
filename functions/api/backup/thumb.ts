import { Context, CURRENT_TERMS_VERSION, getSession, getUserAccountState, jsonResponse } from '../_lib/auth';
import { buildUserBackupKey, detectImageMagic, sanitizeRelativePath } from '../_lib/r2';
export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env);
  if (!session) return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  if (!env.BACKUP_BUCKET) return jsonResponse({ ok: false, error: 'storage_unavailable' }, 503);
  if (!env.DB) return jsonResponse({ ok: false, error: 'database_unavailable' }, 503);
  const state = await getUserAccountState(env, session.uid);
  if (state.termsVersion !== CURRENT_TERMS_VERSION) return jsonResponse({ ok: false, error: 'terms_not_accepted' }, 403);
  if (!state.r2SyncEnabled) return jsonResponse({ ok: false, error: 'r2_sync_disabled' }, 403);
  let form: FormData; try { form = await request.formData(); } catch { return jsonResponse({ ok: false, error: 'invalid_request' }, 400); }
  const file = form.get('file'), folder = form.get('folderName'), target = form.get('targetPath');
  if (!(file instanceof Blob) || typeof folder !== 'string' || typeof target !== 'string') return jsonResponse({ ok: false, error: 'invalid_request' }, 400);
  if (file.size > 6 * 1024 * 1024) return jsonResponse({ ok: false, error: 'file_too_large' }, 413);
  if (!file.size) return jsonResponse({ ok: false, error: 'empty_file' }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer()), mime = detectImageMagic(bytes);
  if (!mime) return jsonResponse({ ok: false, error: 'invalid_image' }, 400);
  let key: string, safeFolder: string, safeTarget: string;
  try { safeFolder = sanitizeRelativePath(folder); safeTarget = sanitizeRelativePath(target); key = buildUserBackupKey(session.uid, safeFolder, safeTarget, mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp'); }
  catch { return jsonResponse({ ok: false, error: 'invalid_path' }, 400); }
  await env.BACKUP_BUCKET.put(key, bytes, { httpMetadata: { contentType: mime }, customMetadata: { uid: session.uid, folderName: safeFolder, targetPath: safeTarget, uploadedAt: String(Date.now()) } });
  return jsonResponse({ ok: true, key, size: bytes.byteLength, contentType: mime });
}
