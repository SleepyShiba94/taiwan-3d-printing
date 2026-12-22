export interface Env {
  ASSETS: Fetcher; DB: D1Database; BUCKET: R2Bucket;
  PUBLIC_ORIGIN?: string; ADMIN_EMAIL?: string; AUTH_SIGNUP_ENABLED?: string; STORAGE_LIMIT_BYTES?: string;
  GOOGLE_CLIENT_ID?: string; GOOGLE_CLIENT_SECRET?: string; GITHUB_CLIENT_ID?: string; GITHUB_CLIENT_SECRET?: string;
  ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string;
  /** Local development only; also requires a localhost hostname. */
  DEV_LOGIN?: string;
}
export interface User { userId: string; email: string; displayName: string }
export interface Ctx { request: Request; env: Env; url: URL; user: User | null }

/** Error with a message that is safe to show to the visitor (zh-TW). */
export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const DAY = 86_400_000;
export const json = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
});

export function requireUser(ctx: Ctx): User {
  if (!ctx.user) throw new HttpError(401, '請先登入再繼續。');
  return ctx.user;
}
export const isAdmin = (env: Env, user: User | null) =>
  Boolean(user?.email && env.ADMIN_EMAIL && user.email === env.ADMIN_EMAIL.trim().toLowerCase());

/** Unsafe requests must come from our own pages (CSRF protection on top of SameSite cookies). */
export function crossOrigin(request: Request): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return true;
  const from = request.headers.get('origin') || request.headers.get('referer');
  if (!from) return true;
  try { return new URL(from).origin !== new URL(request.url).origin; } catch { return true; }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  if (!(request.headers.get('content-type') || '').includes('application/json')) throw new HttpError(415, '請求格式不正確。');
  if (Number(request.headers.get('content-length') || 0) > 64_000) throw new HttpError(413, '內容過長。');
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError(400, '請求格式不正確。');
  return body as Record<string, unknown>;
}

/** Trimmed text with control characters removed; throws a readable error outside the length range. */
export function text(value: unknown, label: string, min: number, max: number): string {
  const s = typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim() : '';
  if (s.length < min) throw new HttpError(400, min <= 1 ? `請填寫${label}。` : `${label}至少需要 ${min} 個字。`);
  if (s.length > max) throw new HttpError(400, `${label}最多 ${max} 個字。`);
  return s;
}
export function oneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (!allowed.includes(value as T)) throw new HttpError(400, `${label}選項不正確。`);
  return value as T;
}
export function optionalInt(value: unknown, label: string, max: number): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) throw new HttpError(400, `${label}需為 1–${max} 的整數。`);
  return n;
}
/** Links, phone numbers and contact handles: the usual shape of advertising. Such text waits for the administrator; everything else is published at once. */
export const looksLikeAd = (s: string) => /https?:|www\.|\b[\w-]+\.(?:com|net|tw|cc|shop|io|me|xyz|top)\b|line\s*(?:id|@|:|：)|加\s*(?:賴|line)|09\d{2}[-\s]?\d{3}[-\s]?\d{3}|t\.me|telegram|(?:折扣|優惠|推薦)碼|(.)\1{9,}/i.test(s);
export const brandId = (value: unknown) => (typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,40}$/.test(value) ? value : '');
export const safeFilename = (v: string) => v.replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g, '_').trim().slice(-150);

export async function dailyLimit(env: Env, table: 'models' | 'model_comments' | 'model_reports' | 'model_makes' | 'filament_reviews' | 'filament_review_reports', userId: string, max: number, message: string) {
  const column = table === 'models' ? 'owner_id' : 'user_id';
  const row = await env.DB.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${column} = ? AND created_at >= ?`).bind(userId, Date.now() - DAY).first<{ n: number }>();
  if ((row?.n ?? 0) >= max) throw new HttpError(429, message);
}

/** Refuses new files before the free R2 allowance is used up, so storage can never start costing money. */
export async function assertStorage(env: Env, incoming: number) {
  const limit = Number(env.STORAGE_LIMIT_BYTES || 9_000_000_000);
  const row = await env.DB.prepare(`SELECT
    (SELECT coalesce(sum(declared_size), 0) FROM models) + (SELECT coalesce(sum(size), 0) FROM model_files) +
    (SELECT coalesce(sum(size), 0) FROM model_images) + (SELECT coalesce(sum(image_size), 0) FROM model_makes) AS used`).first<{ used: number }>();
  if ((row?.used ?? 0) + incoming > limit) throw new HttpError(507, '網站儲存空間已達上限，暫時無法上傳。請稍後再試或聯絡站長。');
}
