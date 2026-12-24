import { Context, DriveToken, getSession, getUserAccountState, isOwnerSession, jsonResponse, parseCookies, verifyToken } from '../_lib/auth';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const session = await getSession(request, env);
  const drive = await verifyToken<DriveToken>(parseCookies(request).ak_gdrive, env.SESSION_SECRET);
  const state = session ? await getUserAccountState(env, session.uid) : null;
  return jsonResponse({ ok: true, user: session ? { id: session.uid, ...state, provider: session.provider, email: session.email, displayName: session.displayName, avatarUrl: session.avatarUrl, isOwner: isOwnerSession(session, env), hasDriveToken: !!(drive && drive.uid === session.uid && typeof drive.accessToken === 'string') } : null });
}
