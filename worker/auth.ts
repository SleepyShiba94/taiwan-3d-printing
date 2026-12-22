// Sign-in: Google / GitHub OAuth handled on the server, hashed sessions in D1. Ported from Model Commons.
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { type Ctx, type Env, HttpError, type User, json, readJson } from './util.ts';

const SESSION = '__Host-mc_session';
const STATE = '__Host-mc_oauth_state';
const SESSION_SECONDS = 30 * 24 * 3600;
const STATE_MS = 10 * 60_000;
export type Provider = 'google' | 'github';

const base64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const token = () => base64Url(crypto.getRandomValues(new Uint8Array(32)));
export const sha256 = async (value: string) => base64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))));
const cookie = (name: string, value: string, seconds: number) => `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${seconds}`;
export function readCookie(header: string | null, name: string): string {
  for (const part of (header || '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}
/** Only same-site paths survive, so sign-in can never redirect to another website. */
export function returnPath(input: string | null): string {
  if (!input || input.length > 300 || !/^\/(?![\\/])/.test(input) || /[\\\u0000-\u001f]/.test(input)) return '/';
  const parsed = new URL(input, 'https://site.invalid');
  if (parsed.origin !== 'https://site.invalid' || parsed.pathname.startsWith('/api/') || parsed.pathname.startsWith('//')) return '/';
  return parsed.pathname + parsed.search;
}
export function normalizeEmail(email: unknown): string {
  const s = typeof email === 'string' ? email.trim().toLowerCase() : '';
  return s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : '';
}

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
function keys(url: string) {
  let set = keySets.get(url);
  if (!set) { set = createRemoteJWKSet(new URL(url)); keySets.set(url, set); }
  return set;
}

export async function currentUser(request: Request, env: Env): Promise<User | null> {
  const value = readCookie(request.headers.get('cookie'), SESSION);
  if (/^[A-Za-z0-9_-]{43}$/.test(value)) {
    const row = await env.DB.prepare('SELECT m.id, m.email, m.name FROM member_sessions s JOIN members m ON m.id = s.member_id WHERE s.token_hash = ? AND s.expires_at > ?')
      .bind(await sha256(value), Date.now()).first<{ id: string; email: string; name: string }>();
    if (row) return { userId: row.id, email: row.email, displayName: row.name };
  }
  // Migration bridge: while Cloudflare Access is still in front, its signed assertion identifies the owner.
  const team = env.ACCESS_TEAM_DOMAIN?.trim().replace(/\/$/, '');
  const assertion = request.headers.get('cf-access-jwt-assertion');
  if (!team || !env.ACCESS_AUD || !assertion || !/^https:\/\/[a-z0-9.-]+\.cloudflareaccess\.com$/i.test(team)) return null;
  try {
    const { payload } = await jwtVerify(assertion, keys(`${team}/cdn-cgi/access/certs`), { issuer: team, audience: env.ACCESS_AUD });
    const email = normalizeEmail(payload.email);
    return email ? { userId: `cf-access:${email}`, email, displayName: email.split('@')[0] } : null;
  } catch { return null; }
}

export const devLoginAllowed = (ctx: Ctx) => ctx.env.DEV_LOGIN === '1' && ['localhost', '127.0.0.1'].includes(ctx.url.hostname);
export function enabledProviders(env: Env) {
  const open = env.AUTH_SIGNUP_ENABLED === 'true' && Boolean(env.PUBLIC_ORIGIN);
  return {
    google: open && Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
    github: open && Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
  };
}

const redirect = (origin: string, path: string, cookies: string[]) => {
  const headers = new Headers({ Location: new URL(path, origin).href, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  cookies.forEach((c) => headers.append('Set-Cookie', c));
  return new Response(null, { status: 303, headers });
};

async function openSession(env: Env, memberId: string): Promise<string> {
  const value = token();
  await env.DB.prepare('INSERT INTO member_sessions (token_hash, member_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(value), memberId, Date.now() + SESSION_SECONDS * 1000, Date.now()).run();
  return cookie(SESSION, value, SESSION_SECONDS);
}

async function memberFor(env: Env, email: string, name: string): Promise<string> {
  // The owner keeps the id used by Cloudflare Access, so models uploaded before membership existed stay theirs.
  const id = email === normalizeEmail(env.ADMIN_EMAIL) ? `cf-access:${email}` : `member:${crypto.randomUUID()}`;
  await env.DB.prepare('INSERT INTO members (id, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING')
    .bind(id, email, name, Date.now(), Date.now()).run();
  const row = await env.DB.prepare('SELECT id FROM members WHERE email = ?').bind(email).first<{ id: string }>();
  if (!row) throw new Error('member not created');
  return row.id;
}

export async function startOAuth(ctx: Ctx, provider: Provider): Promise<Response> {
  const { env, request, url } = ctx;
  if (!enabledProviders(env)[provider]) throw new HttpError(503, '目前尚未開放登入。');
  const origin = new URL(env.PUBLIC_ORIGIN!).origin;
  const now = Date.now();
  const ipKey = await sha256(`${origin}|${new Date(now).toISOString().slice(0, 10)}|${request.headers.get('cf-connecting-ip') || 'unknown'}`);
  const rate = await env.DB.prepare('SELECT count(*) AS n FROM oauth_states WHERE ip_key = ? AND created_at >= ?').bind(ipKey, now - STATE_MS).first<{ n: number }>();
  if ((rate?.n ?? 0) >= 15) throw new HttpError(429, '登入嘗試次數過多，請十分鐘後再試。');
  const [state, verifier, nonce] = [token(), token(), token()];
  await env.DB.prepare('INSERT INTO oauth_states (state_hash, provider, verifier, nonce, ip_key, return_to, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(await sha256(state), provider, verifier, nonce, ipKey, returnPath(url.searchParams.get('return_to')), now + STATE_MS, now).run();
  const target = new URL(provider === 'google' ? 'https://accounts.google.com/o/oauth2/v2/auth' : 'https://github.com/login/oauth/authorize');
  const params: Record<string, string> = {
    client_id: provider === 'google' ? env.GOOGLE_CLIENT_ID! : env.GITHUB_CLIENT_ID!,
    redirect_uri: `${origin}/api/auth/callback/${provider}`, response_type: 'code', state,
    scope: provider === 'google' ? 'openid email profile' : 'user:email',
    ...(provider === 'google' ? { nonce, code_challenge_method: 'S256', code_challenge: await sha256(verifier) } : {}),
  };
  Object.entries(params).forEach(([k, v]) => target.searchParams.set(k, v));
  return new Response(null, { status: 302, headers: { Location: target.href, 'Cache-Control': 'no-store', 'Set-Cookie': cookie(STATE, state, STATE_MS / 1000) } });
}

async function exchange(url: string, params: Record<string, string>) {
  const res = await fetch(url, {
    method: 'POST', body: new URLSearchParams(params), signal: AbortSignal.timeout(12_000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
  });
  if (!res.ok) throw new Error('token exchange rejected');
  return res.json<Record<string, unknown>>();
}

async function identity(env: Env, origin: string, provider: Provider, code: string, verifier: string, nonce: string) {
  const redirect_uri = `${origin}/api/auth/callback/${provider}`;
  if (provider === 'google') {
    const t = await exchange('https://oauth2.googleapis.com/token', {
      client_id: env.GOOGLE_CLIENT_ID!, client_secret: env.GOOGLE_CLIENT_SECRET!, code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri,
    });
    const { payload } = await jwtVerify(String(t.id_token), keys('https://www.googleapis.com/oauth2/v3/certs'), {
      issuer: ['https://accounts.google.com', 'accounts.google.com'], audience: env.GOOGLE_CLIENT_ID!, algorithms: ['RS256'], maxTokenAge: '10m',
    });
    if (payload.nonce !== nonce || payload.email_verified !== true || !payload.sub) throw new Error('unverified identity');
    return { subject: payload.sub, email: normalizeEmail(payload.email), name: String(payload.name ?? '') };
  }
  const t = await exchange('https://github.com/login/oauth/access_token', { client_id: env.GITHUB_CLIENT_ID!, client_secret: env.GITHUB_CLIENT_SECRET!, code, redirect_uri });
  if (typeof t.access_token !== 'string') throw new Error('no access token');
  const api = async <T>(path: string) => {
    const res = await fetch(`https://api.github.com${path}`, {
      headers: { Authorization: `Bearer ${t.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'tw-3d-printing-portal' }, signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error('github api');
    return res.json<T>();
  };
  const [account, emails] = await Promise.all([
    api<{ id: number; name?: string; login: string }>('/user'), api<{ email: string; primary: boolean; verified: boolean }[]>('/user/emails'),
  ]);
  if (!account.id) throw new Error('github identity');
  return { subject: String(account.id), email: normalizeEmail(emails.find((e) => e.primary && e.verified)?.email), name: account.name || account.login };
}

export async function finishOAuth(ctx: Ctx, provider: Provider): Promise<Response> {
  const { env, url, request } = ctx;
  const origin = new URL(env.PUBLIC_ORIGIN || url.origin).origin;
  const clear = cookie(STATE, '', 0);
  const fail = () => redirect(origin, '/account/?error=login', [clear]);
  const state = url.searchParams.get('state') || '';
  const code = url.searchParams.get('code') || '';
  if (!enabledProviders(env)[provider] || !/^[A-Za-z0-9_-]{43}$/.test(state) || state !== readCookie(request.headers.get('cookie'), STATE) || !code || code.length > 2048) return fail();
  try {
    // Deleting and returning in one statement makes every state usable once.
    const saved = await env.DB.prepare('DELETE FROM oauth_states WHERE state_hash = ? RETURNING provider, verifier, nonce, return_to, expires_at')
      .bind(await sha256(state)).first<{ provider: string; verifier: string; nonce: string; return_to: string; expires_at: number }>();
    if (!saved || saved.provider !== provider || saved.expires_at <= Date.now()) return fail();
    const who = await identity(env, origin, provider, code, saved.verifier, saved.nonce);
    if (!who.email) return fail();
    const linked = await env.DB.prepare('SELECT member_id FROM oauth_identities WHERE provider = ? AND provider_subject = ?').bind(provider, who.subject).first<{ member_id: string }>();
    const memberId = linked?.member_id ?? await memberFor(env, who.email, who.name.slice(0, 48) || '創作者');
    if (!linked) {
      await env.DB.prepare('INSERT INTO oauth_identities (id, member_id, provider, provider_subject, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), memberId, provider, who.subject, Date.now()).run();
    }
    return redirect(origin, returnPath(saved.return_to), [clear, await openSession(env, memberId)]);
  } catch { return fail(); }
}

export async function devLogin(ctx: Ctx): Promise<Response> {
  if (!devLoginAllowed(ctx)) throw new HttpError(404, '找不到這個頁面。');
  const email = normalizeEmail((await readJson(ctx.request)).email);
  if (!email.endsWith('@example.test')) throw new HttpError(400, '開發登入只接受 @example.test。');
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', await openSession(ctx.env, await memberFor(ctx.env, email, email.split('@')[0])));
  return res;
}

export async function logout(ctx: Ctx): Promise<Response> {
  const value = readCookie(ctx.request.headers.get('cookie'), SESSION);
  if (value) await ctx.env.DB.prepare('DELETE FROM member_sessions WHERE token_hash = ?').bind(await sha256(value)).run();
  const res = json({ ok: true });
  res.headers.append('Set-Cookie', cookie(SESSION, '', 0));
  return res;
}
