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
export interface Session { uid: string; provider: Provider; email: string | null; displayName: string; avatarUrl: string | null; exp: number; sv?: number }
export interface DriveToken { uid: string; accessToken: string; exp: number }
export interface OAuthState { provider: Provider; nonce: string; drive: boolean; exp: number; link?: boolean; linkUid?: string }
export interface UserIdentity {
  provider: Provider;
  provider_user_id: string;
  user_id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  linked_at: number;
  last_login_at: number;
}
export interface LoginProfile {
  provider: Provider;
  sub: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
}
export interface ResolvedLogin {
  uid: string;
  provider: Provider;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  mergedFrom?: string | null;
}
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
export class AccountRevokedError extends Error {
  constructor() { super('account_revoked'); this.name = 'AccountRevokedError'; }
}
export function revokedResponse(): Response { return jsonResponse({ ok: false, error: 'account_revoked' }, 403); }
interface UserSecurity { revoked: boolean; sv: number }
// One D1 lookup per request (cached per Request). Missing columns / query failures => not revoked, sv 1.
export async function getUserSecurity(env: Env, uid: string): Promise<UserSecurity> {
  const fallback = { revoked: false, sv: 1 };
  if (!env.DB || !uid) return fallback;
  try {
    const row = await env.DB.prepare('SELECT is_revoked, session_version FROM users WHERE id = ?').bind(uid).first<{ is_revoked: number | null; session_version: number | null }>();
    if (!row) return fallback;
    return { revoked: Number(row.is_revoked) === 1, sv: Number(row.session_version) > 0 ? Number(row.session_version) : 1 };
  } catch { return fallback; }
}
const securityCache = new WeakMap<Request, Promise<Session | null>>();
async function loadSession(request: Request, env: Env): Promise<Session | null> {
  const session = await verifyToken<Session>(parseCookies(request).ak_session, env.SESSION_SECRET);
  if (!session || typeof session.uid !== 'string' || !(session.provider === 'google' || session.provider === 'line')) return null;
  const sec = await getUserSecurity(env, session.uid);
  if (sec.revoked && !await isOwnerAccount(env, session)) throw new AccountRevokedError();
  const tokenSv = typeof session.sv === 'number' && Number.isFinite(session.sv) ? session.sv : 1;
  if (tokenSv < sec.sv) return null;
  return session;
}
// Throws AccountRevokedError for revoked non-owner accounts (api/_middleware maps it to 403).
export function getSession(request: Request, env: Env): Promise<Session | null> {
  let p = securityCache.get(request);
  if (!p) { p = loadSession(request, env); securityCache.set(request, p); }
  return p;
}
// Used by OAuth callbacks: reject revoked accounts, return the session_version to embed in the new token.
export async function checkLoginAllowed(env: Env, login: { uid: string; provider: Provider; email: string | null }): Promise<number> {
  const sec = await getUserSecurity(env, login.uid);
  if (sec.revoked && !await isOwnerAccount(env, { uid: login.uid, provider: login.provider, email: login.email } as Session)) throw new AccountRevokedError();
  return sec.sv;
}
export const OWNER_ADMIN_EMAIL = 'isaiah.overcomer@gmail.com';
// GEM28 owner lock: isaiah.overcomer@gmail.com is always the owner, even if OWNER_EMAIL is set to
// something else or omitted; OWNER_EMAIL may only add, never replace, the owner.
export function isOwnerEmail(email: string | null | undefined, env: Env): boolean {
  const value = (email || '').trim().toLowerCase();
  if (!value) return false;
  if (value === OWNER_ADMIN_EMAIL) return true;
  const extra = (env.OWNER_EMAIL || '').trim().toLowerCase();
  return !!extra && value === extra;
}
export function isOwnerSession(session: Session | null, env: Env): boolean {
  return !!session && session.provider === 'google' && isOwnerEmail(session.email, env);
}
export async function listUserIdentities(env: Env, uid: string): Promise<UserIdentity[]> {
  if (!env.DB || !uid) return [];
  try {
    const result = await env.DB.prepare(
      'SELECT provider, provider_user_id, user_id, email, display_name, avatar_url, linked_at, last_login_at FROM user_identities WHERE user_id = ? ORDER BY linked_at ASC'
    ).bind(uid).all<UserIdentity>();
    if (result.results && result.results.length > 0) return result.results;
  } catch (error) {
    if (!/no such table/i.test(String(error))) throw error;
  }
  const row = await env.DB.prepare(
    'SELECT id, provider, provider_user_id, email, display_name, avatar_url, created_at, last_active_at FROM users WHERE id = ?'
  ).bind(uid).first<{ id: string; provider: Provider; provider_user_id: string; email: string | null; display_name: string | null; avatar_url: string | null; created_at: number; last_active_at: number }>();
  if (!row) return [];
  return [{
    provider: row.provider,
    provider_user_id: row.provider_user_id,
    user_id: row.id,
    email: row.email,
    display_name: row.display_name,
    avatar_url: row.avatar_url,
    linked_at: row.created_at,
    last_login_at: row.last_active_at
  }];
}
export async function isOwnerAccount(env: Env, session: Session | null): Promise<boolean> {
  if (!session) return false;
  if (isOwnerSession(session, env)) return true;
  const identities = await listUserIdentities(env, session.uid);
  return identities.some(id => id.provider === 'google' && isOwnerEmail(id.email, env));
}
export async function mergeUserAccounts(env: Env, intoUid: string, fromUid: string): Promise<boolean> {
  if (!env.DB || !intoUid || !fromUid || intoUid === fromUid) return false;
  const intoRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(intoUid).first<Record<string, any>>();
  const fromRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(fromUid).first<Record<string, any>>();
  if (!intoRow || !fromRow) return false;

  try {
    await env.DB.prepare('UPDATE user_identities SET user_id = ? WHERE user_id = ?').bind(intoUid, fromUid).run();
  } catch (error) {
    if (!/no such table/i.test(String(error))) throw error;
  }
  await env.DB.prepare('UPDATE operation_sessions SET user_id = ? WHERE user_id = ?').bind(intoUid, fromUid).run();

  const mergedEmail = intoRow.email ?? fromRow.email ?? null;
  const mergedTermsVersion = intoRow.terms_version ?? fromRow.terms_version ?? null;
  const mergedTermsAcceptedAt = intoRow.terms_accepted_at ?? fromRow.terms_accepted_at ?? null;
  const mergedCreatedAt = Math.min(Number(intoRow.created_at) || Date.now(), Number(fromRow.created_at) || Date.now());
  const mergedLastActiveAt = Math.max(Number(intoRow.last_active_at) || 0, Number(fromRow.last_active_at) || 0);

  try {
    await env.DB.prepare(
      'UPDATE users SET email = ?, terms_version = ?, terms_accepted_at = ?, created_at = ?, last_active_at = ? WHERE id = ?'
    ).bind(mergedEmail, mergedTermsVersion, mergedTermsAcceptedAt, mergedCreatedAt, mergedLastActiveAt, intoUid).run();
  } catch (error) {
    if (/no such column/i.test(String(error))) {
      await env.DB.prepare(
        'UPDATE users SET email = ?, created_at = ?, last_active_at = ? WHERE id = ?'
      ).bind(mergedEmail, mergedCreatedAt, mergedLastActiveAt, intoUid).run();
    } else {
      throw error;
    }
  }

  await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(fromUid).run();

  if (env.BACKUP_BUCKET) {
    const fromPrefix = `users/${fromUid}/`;
    const toPrefix = `users/${intoUid}/`;
    let cursor: string | undefined;
    do {
      const page = await env.BACKUP_BUCKET.list({ prefix: fromPrefix, limit: 1000, cursor });
      for (const obj of page.objects) {
        const targetKey = toPrefix + obj.key.slice(fromPrefix.length);
        const existing = typeof env.BACKUP_BUCKET.head === 'function'
          ? await env.BACKUP_BUCKET.head(targetKey)
          : await env.BACKUP_BUCKET.get(targetKey);
        if (!existing) {
          const sourceObj = await env.BACKUP_BUCKET.get(obj.key);
          if (sourceObj) {
            await env.BACKUP_BUCKET.put(targetKey, sourceObj.body, {
              httpMetadata: sourceObj.httpMetadata,
              customMetadata: sourceObj.customMetadata
            });
          }
        }
        await env.BACKUP_BUCKET.delete(obj.key);
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  }
  return true;
}
async function upsertIdentityRow(env: Env, uid: string, profile: LoginProfile, now: number): Promise<void> {
  if (!env.DB) return;
  try {
    await env.DB.prepare(
      `INSERT INTO user_identities (provider, provider_user_id, user_id, email, display_name, avatar_url, linked_at, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(provider, provider_user_id) DO UPDATE SET
         user_id = excluded.user_id,
         email = COALESCE(excluded.email, user_identities.email),
         display_name = excluded.display_name,
         avatar_url = excluded.avatar_url,
         last_login_at = excluded.last_login_at`
    ).bind(profile.provider, profile.sub, uid, profile.email, profile.displayName, profile.avatarUrl, now, now).run();
  } catch (error) {
    if (!/no such table/i.test(String(error))) throw error;
  }
}
async function findUserIdByIdentity(env: Env, provider: Provider, sub: string): Promise<string | null> {
  if (!env.DB) return null;
  try {
    const idRow = await env.DB.prepare(
      'SELECT user_id FROM user_identities WHERE provider = ? AND provider_user_id = ?'
    ).bind(provider, sub).first<{ user_id: string }>();
    if (idRow?.user_id) return idRow.user_id;
  } catch (error) {
    if (!/no such table/i.test(String(error))) throw error;
  }
  const userRow = await env.DB.prepare(
    'SELECT id FROM users WHERE provider = ? AND provider_user_id = ?'
  ).bind(provider, sub).first<{ id: string }>();
  return userRow?.id ?? null;
}
export async function resolveAndUpsertLogin(env: Env, profile: LoginProfile, linkUid?: string): Promise<ResolvedLogin> {
  if (!env.DB) {
    return {
      uid: linkUid || `${profile.provider}:${profile.sub}`,
      provider: profile.provider,
      email: profile.email,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl
    };
  }
  const now = Date.now();
  if (linkUid) {
    const targetUser = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(linkUid).first<Record<string, any>>();
    if (!targetUser) throw new Error('link target user not found');
    const existingUid = await findUserIdByIdentity(env, profile.provider, profile.sub);
    let mergedFrom: string | null = null;
    if (existingUid && existingUid !== linkUid) {
      await mergeUserAccounts(env, linkUid, existingUid);
      mergedFrom = existingUid;
    }
    await upsertIdentityRow(env, linkUid, profile, now);
    const googleEmail = profile.provider === 'google' && profile.email ? profile.email : null;
    await env.DB.prepare(
      'UPDATE users SET email = COALESCE(email, ?), last_active_at = ? WHERE id = ?'
    ).bind(googleEmail, now, linkUid).run();
    const surviving = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(linkUid).first<Record<string, any>>();
    return {
      uid: linkUid,
      provider: (surviving?.provider as Provider) || profile.provider,
      email: surviving?.email ?? profile.email ?? null,
      displayName: surviving?.display_name || profile.displayName,
      avatarUrl: surviving?.avatar_url ?? profile.avatarUrl ?? null,
      mergedFrom
    };
  }

  const existingUid = await findUserIdByIdentity(env, profile.provider, profile.sub);
  if (existingUid) {
    await upsertIdentityRow(env, existingUid, profile, now);
    const emailUpdate = profile.provider === 'google' && profile.email ? profile.email : null;
    await env.DB.prepare(
      'UPDATE users SET email = COALESCE(?, email), last_active_at = ? WHERE id = ?'
    ).bind(emailUpdate, now, existingUid).run();
    const userRow = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(existingUid).first<Record<string, any>>();
    return {
      uid: existingUid,
      provider: profile.provider,
      email: userRow?.email ?? profile.email ?? null,
      displayName: userRow?.display_name || profile.displayName,
      avatarUrl: userRow?.avatar_url ?? profile.avatarUrl ?? null
    };
  }

  const uid = `${profile.provider}:${profile.sub}`;
  await env.DB.prepare(
    `INSERT INTO users (id, provider, provider_user_id, email, display_name, avatar_url, created_at, last_active_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(provider, provider_user_id) DO UPDATE SET
       email = COALESCE(excluded.email, users.email),
       display_name = excluded.display_name,
       avatar_url = excluded.avatar_url,
       last_active_at = excluded.last_active_at`
  ).bind(uid, profile.provider, profile.sub, profile.email, profile.displayName, profile.avatarUrl, now, now).run();
  await upsertIdentityRow(env, uid, profile, now);
  return {
    uid,
    provider: profile.provider,
    email: profile.email,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl
  };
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
