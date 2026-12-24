import { Context, DriveToken, getSession, jsonResponse, parseCookies, verifyToken } from '../_lib/auth';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env);
  const drive = await verifyToken<DriveToken>(parseCookies(request).ak_gdrive, env.SESSION_SECRET);
  if (!session || !drive || drive.uid !== session.uid || typeof drive.accessToken !== 'string' || !drive.accessToken) return jsonResponse({ ok: false, error: 'drive_not_connected' }, 401);
  return jsonResponse({ ok: true, accessToken: drive.accessToken, expiresAt: drive.exp });
}
