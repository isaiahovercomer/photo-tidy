export interface Env {
  DB?: D1Database;
  BACKUP_BUCKET?: R2Bucket;
  SESSION_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  LINE_CHANNEL_ID?: string;
  LINE_CHANNEL_SECRET?: string;
  OWNER_EMAIL?: string;
}
export type Provider = 'google' | 'line';
export interface Session { uid: string; provider: Provider; email: string | null; displayName: string; avatarUrl: string | null; exp: number }
export interface DriveToken { uid: string; accessToken: string; exp: number }
export interface OAuthState { provider: Provider; nonce: string; drive: boolean; exp: number }
export type Context = { request: Request; env: Env };
const encoder = new TextEncoder();
function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decode(value: string): Uint8Array {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function key(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
export async function signToken(payload: object, secret: string): Promise<string> {
  if (!secret) throw new Error('SESSION_SECRET is not configured');
  const body = base64url(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign('HMAC', await key(secret), encoder.encode(body));
  return `${body}.${base64url(new Uint8Array(signature))}`;
}
export async function verifyToken<T extends { exp: number }>(token: string | undefined, secret: string | undefined): Promise<T | null> {
  if (!token || !secret) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]+$/.test(parts[1])) return null;
    const expected = new Uint8Array(await crypto.subtle.sign('HMAC', await key(secret), encoder.encode(parts[0])));
    const supplied = decode(parts[1]);
    let difference = expected.length ^ supplied.length;
    for (let i = 0; i < expected.length; i++) difference |= expected[i] ^ (supplied[i] ?? 0);
    if (difference !== 0) return null;
    const payload = JSON.parse(new TextDecoder().decode(decode(parts[0])));
    return payload && typeof payload.exp === 'number' && Number.isFinite(payload.exp) && payload.exp > Date.now() ? payload as T : null;
  } catch { return null; }
}
export function parseCookies(request: Request): Record<string, string> {
  const cookies: Record<string, string> = Object.create(null);
  for (const item of (request.headers.get('Cookie') || '').split(';')) {
    const index = item.indexOf('=');
    if (index > 0) { const name = item.slice(0, index).trim(); if (!(name in cookies)) cookies[name] = item.slice(index + 1).trim(); }
  }
  return cookies;
}
export function setCookieHeader(name: string, value: string, maxAge: number, path = '/'): string {
  return `${name}=${value}; Max-Age=${Math.max(0, Math.floor(maxAge))}; Path=${path}; HttpOnly; Secure; SameSite=Lax`;
}
export function clearCookieHeader(name: string, path = '/'): string { return setCookieHeader(name, '', 0, path); }
export async function getSession(request: Request, env: Env): Promise<Session | null> {
  const session = await verifyToken<Session>(parseCookies(request).ak_session, env.SESSION_SECRET);
  return session && typeof session.uid === 'string' && (session.provider === 'google' || session.provider === 'line') ? session : null;
}
export function isOwnerSession(session: Session | null, env: Env): boolean {
  return !!session && session.provider === 'google' && (session.email || '').toLowerCase() === (env.OWNER_EMAIL || 'isaiah.overcomer@gmail.com').toLowerCase();
}
export function jsonResponse(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders); headers.set('Content-Type', 'application/json; charset=utf-8'); headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers });
}
export function redirect(request: Request, fragment: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: new URL('/#' + fragment, request.url).toString(), 'Cache-Control': 'no-store' });
  for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  return new Response(null, { status: 302, headers });
}
export async function upsertUser(env: Env, session: Session, sub: string): Promise<void> {
  if (!env.DB) return;
  const now = Date.now();
  await env.DB.prepare(`INSERT INTO users (id, provider, provider_user_id, email, display_name, avatar_url, created_at, last_active_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(provider, provider_user_id) DO UPDATE SET email = excluded.email, display_name = excluded.display_name, avatar_url = excluded.avatar_url, last_active_at = excluded.last_active_at`)
    .bind(session.uid, session.provider, sub, session.email, session.displayName, session.avatarUrl, now, now).run();
}

export const CURRENT_TERMS_VERSION = 'v1.0';
export async function getUserAccountState(env: Env, uid: string): Promise<{ termsVersion: string | null; termsAcceptedAt: number | null; r2SyncEnabled: boolean }> {
  const defaults = { termsVersion: null, termsAcceptedAt: null, r2SyncEnabled: true };
  if (!env.DB) return defaults;
  try {
    const row = await env.DB.prepare('SELECT terms_version, terms_accepted_at, r2_sync_enabled FROM users WHERE id = ?').bind(uid).first<{ terms_version: string | null; terms_accepted_at: number | null; r2_sync_enabled: number | null }>();
    return { termsVersion: row?.terms_version ?? null, termsAcceptedAt: row?.terms_accepted_at ?? null, r2SyncEnabled: row?.r2_sync_enabled == null ? true : Boolean(row.r2_sync_enabled) };
  } catch (error) {
    if (/no such column/i.test(String(error))) return defaults;
    throw error;
  }
}
