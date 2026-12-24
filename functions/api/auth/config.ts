import { Context, jsonResponse } from '../_lib/auth';
export function onRequestGet({ request, env }: Context): Response {
  const origin = new URL(request.url).origin;
  return jsonResponse({ ok: true, google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), line: !!(env.LINE_CHANNEL_ID && env.LINE_CHANNEL_SECRET), googleCallbackUrl: origin + '/api/auth/google/callback', lineCallbackUrl: origin + '/api/auth/line/callback' });
}
