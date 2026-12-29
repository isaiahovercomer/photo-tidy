import { Context, checkLoginAllowed, Session, clearCookieHeader, getSession, redirect, resolveAndUpsertLogin, setCookieHeader, signToken } from '../../_lib/auth';
import { checkState, failure } from '../../_lib/oauth';
import { recordLoginGeo } from '../../_lib/loginGeo';
export async function onRequestGet(context: Context): Promise<Response> {
  const { request, env } = context;
  const state = await checkState(context, 'google');
  const code = new URL(request.url).searchParams.get('code');
  if (!state || !code || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.SESSION_SECRET) return failure(request, 'google');
  const isLink = Boolean(state.link && state.linkUid);
  if (isLink) {
    const current = await getSession(request, env);
    if (!current || current.uid !== state.linkUid) return failure(request, 'google');
  }
  try {
    const response = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: new URL('/api/auth/google/callback', request.url).toString(), grant_type: 'authorization_code' }) });
    if (!response.ok) throw new Error('token exchange failed');
    const token: any = await response.json();
    if (typeof token.access_token !== 'string') throw new Error('missing access token');
    const infoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${token.access_token}` } });
    if (!infoResponse.ok) throw new Error('userinfo failed');
    const info: any = await infoResponse.json();
    if (typeof info.sub !== 'string' || !info.sub) throw new Error('missing user id');
    const resolved = await resolveAndUpsertLogin(
      env,
      {
        provider: 'google',
        sub: info.sub,
        email: typeof info.email === 'string' && info.email_verified === true ? info.email : null,
        displayName: typeof info.name === 'string' ? info.name : info.sub,
        avatarUrl: typeof info.picture === 'string' ? info.picture : null
      },
      isLink ? state.linkUid : undefined
    );
    const sv = await checkLoginAllowed(env, resolved);
    if (!isLink) await recordLoginGeo(request, env, 'google');
    const session: Session = {
      uid: resolved.uid,
      provider: isLink ? resolved.provider : 'google',
      email: resolved.email,
      displayName: resolved.displayName,
      avatarUrl: resolved.avatarUrl,
      exp: Date.now() + 30 * 86400000,
      sv
    };
    const cookies = [setCookieHeader('ak_session', await signToken(session, env.SESSION_SECRET), 30 * 86400), clearCookieHeader('ak_gdrive'), clearCookieHeader('ak_oauth_state', '/api/auth')];
    if (typeof token.scope === 'string' && token.scope.split(' ').includes('https://www.googleapis.com/auth/drive.file')) {
      const lifetime = Math.min((Number(token.expires_in) || 3600) - 120, 3300);
      if (lifetime > 0) cookies.push(setCookieHeader('ak_gdrive', await signToken({ uid: session.uid, accessToken: token.access_token, exp: Date.now() + lifetime * 1000 }, env.SESSION_SECRET), lifetime));
    }
    return redirect(request, isLink ? 'link_ok=google' : (state.drive ? 'auth_ok=gdrive' : 'auth_ok=google'), cookies);
  } catch { return failure(request, 'google'); }
}
