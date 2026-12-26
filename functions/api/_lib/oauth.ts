import { Context, OAuthState, Provider, clearCookieHeader, getSession, parseCookies, redirect, setCookieHeader, signToken, verifyToken } from './auth';
export async function start({ request, env }: Context, provider: Provider): Promise<Response> {
  const id = provider === 'google' ? env.GOOGLE_CLIENT_ID : env.LINE_CHANNEL_ID;
  const secret = provider === 'google' ? env.GOOGLE_CLIENT_SECRET : env.LINE_CHANNEL_SECRET;
  if (!id || !secret) return redirect(request, `auth_error=${provider}_not_configured`);
  if (!env.SESSION_SECRET) return redirect(request, 'auth_error=server_not_configured');
  const params = new URL(request.url).searchParams;
  const drive = provider === 'google' && params.get('drive') === '1';
  const link = params.get('link') === '1';
  let linkUid: string | undefined;
  if (link) {
    const session = await getSession(request, env);
    if (!session) return failure(request, provider);
    linkUid = session.uid;
  }
  const state: OAuthState = { provider, nonce: crypto.randomUUID(), drive, exp: Date.now() + 600000, ...(link ? { link: true, linkUid } : {}) };
  const url = new URL(provider === 'google' ? 'https://accounts.google.com/o/oauth2/v2/auth' : 'https://access.line.me/oauth2/v2.1/authorize');
  url.search = new URLSearchParams({ response_type: 'code', client_id: id, redirect_uri: new URL(`/api/auth/${provider}/callback`, request.url).toString(), state: state.nonce, scope: provider === 'google' ? 'openid email profile https://www.googleapis.com/auth/drive.file' : 'openid profile' }).toString();
  if (provider === 'google') url.searchParams.set('prompt', drive ? 'consent select_account' : 'select_account');
  const headers = new Headers({ Location: url.toString(), 'Cache-Control': 'no-store' });
  headers.append('Set-Cookie', setCookieHeader('ak_oauth_state', await signToken(state, env.SESSION_SECRET), 600, '/api/auth'));
  return new Response(null, { status: 302, headers });
}
export async function checkState({ request, env }: Context, provider: Provider): Promise<OAuthState | null> {
  const state = await verifyToken<OAuthState>(parseCookies(request).ak_oauth_state, env.SESSION_SECRET);
  const supplied = new URL(request.url).searchParams.get('state');
  return state && state.provider === provider && typeof state.nonce === 'string' && supplied === state.nonce ? state : null;
}
export function failure(request: Request, provider: Provider): Response {
  return redirect(request, `auth_error=${provider}_failed`, [clearCookieHeader('ak_oauth_state', '/api/auth')]);
}
