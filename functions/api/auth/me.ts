import { AccountRevokedError, Context, DriveToken, getSession, getUserAccountState, isOwnerAccount, jsonResponse, listUserIdentities, parseCookies, verifyToken } from '../_lib/auth';
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  let session;
  try { session = await getSession(request, env); }
  catch (error) { if (error instanceof AccountRevokedError) return jsonResponse({ ok: true, user: null, revoked: true }); throw error; }
  if (!session) return jsonResponse({ ok: true, user: null });
  const [drive, state, identities, isOwner] = await Promise.all([
    verifyToken<DriveToken>(parseCookies(request).ak_gdrive, env.SESSION_SECRET),
    getUserAccountState(env, session.uid),
    listUserIdentities(env, session.uid),
    isOwnerAccount(env, session)
  ]);
  const providers = Array.from(new Set(identities.length ? identities.map(i => i.provider) : [session.provider])).sort();
  return jsonResponse({
    ok: true,
    user: {
      id: session.uid,
      ...state,
      provider: session.provider,
      providers,
      identities: identities.map(i => ({
        provider: i.provider,
        providerUserId: i.provider_user_id,
        email: i.email,
        displayName: i.display_name,
        avatarUrl: i.avatar_url,
        linkedAt: i.linked_at,
        lastLoginAt: i.last_login_at
      })),
      email: session.email,
      displayName: session.displayName,
      avatarUrl: session.avatarUrl,
      isOwner,
      hasDriveToken: !!(drive && drive.uid === session.uid && typeof drive.accessToken === 'string')
    }
  });
}
