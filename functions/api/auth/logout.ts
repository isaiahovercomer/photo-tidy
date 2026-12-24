import { clearCookieHeader, jsonResponse } from '../_lib/auth';
export function onRequestPost(): Response {
  const headers = new Headers(); headers.append('Set-Cookie', clearCookieHeader('ak_session')); headers.append('Set-Cookie', clearCookieHeader('ak_gdrive'));
  return jsonResponse({ ok: true }, 200, headers);
}
