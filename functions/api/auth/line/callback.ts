import { Context, Session, clearCookieHeader, redirect, setCookieHeader, signToken, upsertUser } from '../../_lib/auth';
import { checkState, failure } from '../../_lib/oauth';
export async function onRequestGet(context: Context): Promise<Response> {
  const { request, env } = context;
  const state = await checkState(context, 'line');
  const code = new URL(request.url).searchParams.get('code');
  if (!state || !code || !env.LINE_CHANNEL_ID || !env.LINE_CHANNEL_SECRET || !env.SESSION_SECRET) return failure(request, 'line');
  try {
    const response = await fetch('https://api.line.me/oauth2/v2.1/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: env.LINE_CHANNEL_ID, client_secret: env.LINE_CHANNEL_SECRET, redirect_uri: new URL('/api/auth/line/callback', request.url).toString(), grant_type: 'authorization_code' }) });
    if (!response.ok) throw new Error('token exchange failed');
    const token: any = await response.json();
    if (typeof token.access_token !== 'string') throw new Error('missing access token');
    const profileResponse = await fetch('https://api.line.me/v2/profile', { headers: { Authorization: `Bearer ${token.access_token}` } });
    if (!profileResponse.ok) throw new Error('profile failed');
    const profile: any = await profileResponse.json();
    if (typeof profile.userId !== 'string' || !profile.userId) throw new Error('missing user id');
    const session: Session = { uid: `line:${profile.userId}`, provider: 'line', email: null, displayName: typeof profile.displayName === 'string' ? profile.displayName : profile.userId, avatarUrl: typeof profile.pictureUrl === 'string' ? profile.pictureUrl : null, exp: Date.now() + 30 * 86400000 };
    await upsertUser(env, session, profile.userId);
    return redirect(request, 'auth_ok=line', [setCookieHeader('ak_session', await signToken(session, env.SESSION_SECRET), 30 * 86400), clearCookieHeader('ak_gdrive'), clearCookieHeader('ak_oauth_state', '/api/auth')]);
  } catch { return failure(request, 'line'); }
}
