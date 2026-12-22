// Member filament reviews. Stars alone are a complete review; text and settings are optional.
import { PRINT_MATERIALS } from '../src/lib/model-options.ts';
import { ensureProfile } from './community.ts';
import { brandId, type Ctx, dailyLimit, HttpError, isAdmin, json, looksLikeAd, oneOf, readJson, requireUser, text } from './util.ts';

const PAGE = 10; const REPORTS_TO_HIDE = 3;
const HAS_TEXT = "trim(f.body || f.pros || f.cons) != ''";
const FIELDS = `f.id, f.brand_id AS brandId, f.product, f.material, f.printer, f.settings, f.nozzle_temp AS temp, f.speed, f.dried, f.score, f.body, f.pros, f.cons, f.status, f.created_at AS createdAt, f.updated_at AS updatedAt, c.handle, c.name,
  (SELECT count(*) FROM filament_review_votes v WHERE v.review_id = f.id) AS helpful, EXISTS (SELECT 1 FROM filament_review_votes v WHERE v.review_id = f.id AND v.user_id = ?1) AS voted, f.user_id = ?1 AS own`;

/** ?brand= &stars=5 &text=with|without &sort=helpful|new &page=1. Counts come as a stars × text table, so every combination of filters has its real number. */
export async function listFilamentReviews(ctx: Ctx): Promise<Response> {
  const q = ctx.url.searchParams; const me = ctx.user?.userId ?? ''; const brand = brandId(q.get('brand')); const stars = /^[1-5]$/.test(q.get('stars') ?? '') ? Number(q.get('stars')) : 0;
  const withText = q.get('text') === 'with' ? 1 : q.get('text') === 'without' ? 0 : -1; const page = Math.min(200, Math.max(1, Number(q.get('page')) || 1));
  const order = q.get('sort') === 'new' ? 'f.created_at DESC' : `helpful DESC, ${HAS_TEXT} DESC, f.created_at DESC`;
  const [table, rows, mine] = await ctx.env.DB.batch([
    ctx.env.DB.prepare(`SELECT f.score, ${HAS_TEXT} AS t, count(*) AS n FROM filament_reviews f WHERE f.status = 'approved' AND (?1 = '' OR f.brand_id = ?1) GROUP BY f.score, t`).bind(brand),
    ctx.env.DB.prepare(`SELECT ${FIELDS} FROM filament_reviews f LEFT JOIN creator_profiles c ON c.user_id = f.user_id WHERE f.status = 'approved' AND (?2 = '' OR f.brand_id = ?2) AND (?3 = 0 OR f.score = ?3) AND (?4 = -1 OR (${HAS_TEXT}) = ?4) ORDER BY ${order} LIMIT ${PAGE} OFFSET ?5`).bind(me, brand, stars, withText, (page - 1) * PAGE),
    ctx.env.DB.prepare(`SELECT ${FIELDS} FROM filament_reviews f LEFT JOIN creator_profiles c ON c.user_id = f.user_id WHERE f.user_id = ?1 AND (?2 = '' OR f.brand_id = ?2) ORDER BY f.created_at DESC LIMIT 50`).bind(me, brand),
  ]);
  const counts: Record<number, [number, number]> = { 1: [0, 0], 2: [0, 0], 3: [0, 0], 4: [0, 0], 5: [0, 0] };
  for (const r of table.results as { score: number; t: number; n: number }[]) counts[r.score][r.t] = r.n;
  const all = Object.entries(counts).map(([s, [a, b]]) => [Number(s), a + b]); const total = all.reduce((n, [, c]) => n + c, 0);
  return json({ counts, total, average: total ? Math.round((all.reduce((n, [s, c]) => n + s * c, 0) / total) * 10) / 10 : null, reviews: rows.results, mine: me ? mine.results : [], pageSize: PAGE });
}

/** Average and count per brand, for the brand lists. */
export async function filamentReviewStats(ctx: Ctx): Promise<Response> {
  const rows = await ctx.env.DB.prepare("SELECT brand_id AS brand, round(avg(score), 1) AS average, count(*) AS total FROM filament_reviews WHERE status = 'approved' GROUP BY brand_id").all<{ brand: string; average: number; total: number }>();
  return json({ brands: Object.fromEntries(rows.results.map((r) => [r.brand, [r.average, r.total]])) });
}

const optional = (v: unknown, label: string, min: number, max: number) => { if (v === undefined || v === null || v === '') return null; const n = Math.round(Number(v)); if (!Number.isFinite(n) || n < min || n > max) throw new HttpError(400, `${label}看起來不對，請填 ${min}–${max}，或留空。`); return n; };
function read(body: Record<string, unknown>) {
  const score = Number(body.score); if (![1, 2, 3, 4, 5].includes(score)) throw new HttpError(400, '請點選 1–5 顆星。');
  return {
    score, body: text(body.body, '心得', 0, 1000), product: text(body.product, '產品名稱', 0, 80), material: body.material ? oneOf(body.material, PRINT_MATERIALS, '材料') : '',
    printer: text(body.printer, '印表機', 0, 60), temp: optional(body.temp, '列印溫度', 150, 450), speed: optional(body.speed, '列印速度', 5, 1000), dried: body.dried ? oneOf(body.dried, ['yes', 'no'], '是否烘乾') : '',
  };
}
/** Reviews appear at once. Only text that looks like advertising waits for the administrator. */
const statusFor = (r: ReturnType<typeof read>) => (looksLikeAd(`${r.body} ${r.product} ${r.printer}`) ? 'pending' : 'approved');

export async function addFilamentReview(ctx: Ctx): Promise<Response> {
  const user = requireUser(ctx); const body = await readJson(ctx.request); const brand = brandId(body.brandId);
  if (!brand || (await ctx.env.ASSETS.fetch(new URL(`/filaments/${brand}/`, ctx.url.origin))).status !== 200) throw new HttpError(400, '請選擇本站收錄的線材品牌。');
  const r = read(body); const db = ctx.env.DB;
  // One person, one review per product: rating the same product again changes the earlier one, so nobody can add up stars.
  const before = await db.prepare('SELECT id FROM filament_reviews WHERE user_id = ? AND brand_id = ? AND lower(product) = lower(?)').bind(user.userId, brand, r.product).first<{ id: string }>();
  if (before) return save(ctx, before.id, r);
  await dailyLimit(ctx.env, 'filament_reviews', user.userId, 30, '今天的評價數已達上限，明天再繼續。');
  await ensureProfile(ctx.env, user); const id = crypto.randomUUID(); const status = statusFor(r);
  await db.prepare('INSERT INTO filament_reviews (id, brand_id, user_id, product, material, printer, score, body, nozzle_temp, speed, dried, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, brand, user.userId, r.product, r.material, r.printer, r.score, r.body, r.temp, r.speed, r.dried, status, Date.now()).run();
  return json({ id, status }, 201);
}
async function save(ctx: Ctx, id: string, r: ReturnType<typeof read>): Promise<Response> {
  const user = requireUser(ctx); const old = await ctx.env.DB.prepare('SELECT status FROM filament_reviews WHERE id = ? AND user_id = ?').bind(id, user.userId).first<{ status: string }>();
  if (!old) throw new HttpError(404, '找不到這則評價，或不是你寫的。');
  // A review that was taken down stays down until the administrator has seen the new text.
  const status = old.status === 'approved' ? statusFor(r) : 'pending';
  await ctx.env.DB.prepare("UPDATE filament_reviews SET product = ?, material = ?, printer = ?, score = ?, body = ?, nozzle_temp = ?, speed = ?, dried = ?, pros = '', cons = '', settings = '', status = ?, updated_at = ? WHERE id = ?")
    .bind(r.product, r.material, r.printer, r.score, r.body, r.temp, r.speed, r.dried, status, Date.now(), id).run();
  return json({ id, status });
}
export async function editFilamentReview(ctx: Ctx, id: string): Promise<Response> {
  const user = requireUser(ctx); const r = read(await readJson(ctx.request));
  const twin = await ctx.env.DB.prepare('SELECT 1 FROM filament_reviews a JOIN filament_reviews b ON b.user_id = a.user_id AND b.brand_id = a.brand_id AND b.id != a.id WHERE a.id = ? AND a.user_id = ? AND lower(b.product) = lower(?)').bind(id, user.userId, r.product).first();
  if (twin) throw new HttpError(409, '你已經評過這個產品，請直接修改那一則。');
  return save(ctx, id, r);
}
export async function deleteFilamentReview(ctx: Ctx, id: string): Promise<Response> {
  const user = requireUser(ctx); const done = await ctx.env.DB.prepare('DELETE FROM filament_reviews WHERE id = ? AND user_id = ?').bind(id, user.userId).run();
  if (!done.meta.changes) throw new HttpError(404, '找不到這則評價，或不是你寫的。');
  await ctx.env.DB.batch(['filament_review_votes', 'filament_review_reports'].map((t) => ctx.env.DB.prepare(`DELETE FROM ${t} WHERE review_id = ?`).bind(id)));
  return json({ ok: true });
}
async function others(ctx: Ctx, id: string) {
  const user = requireUser(ctx); const r = await ctx.env.DB.prepare("SELECT user_id FROM filament_reviews WHERE id = ? AND status = 'approved'").bind(id).first<{ user_id: string }>();
  if (!r) throw new HttpError(404, '找不到這則評價。'); if (r.user_id === user.userId) throw new HttpError(403, '這是你自己的評價。'); return user;
}
export async function voteHelpful(ctx: Ctx, id: string, on: boolean): Promise<Response> {
  const user = await others(ctx, id); const db = ctx.env.DB;
  if (on) await db.prepare('INSERT INTO filament_review_votes (review_id, user_id, created_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(id, user.userId, Date.now()).run();
  else await db.prepare('DELETE FROM filament_review_votes WHERE review_id = ? AND user_id = ?').bind(id, user.userId).run();
  return json({ voted: on, helpful: (await db.prepare('SELECT count(*) AS n FROM filament_review_votes WHERE review_id = ?').bind(id).first<{ n: number }>())?.n ?? 0 });
}
export async function reportFilamentReview(ctx: Ctx, id: string): Promise<Response> {
  const user = await others(ctx, id); const reason = text((await readJson(ctx.request)).reason, '原因', 0, 300); const db = ctx.env.DB;
  await dailyLimit(ctx.env, 'filament_review_reports', user.userId, 20, '今天的檢舉數已達上限。');
  await db.prepare('INSERT INTO filament_review_reports (review_id, user_id, reason, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(id, user.userId, reason, Date.now()).run();
  // Several people object: hide it until the administrator decides.
  await db.prepare("UPDATE filament_reviews SET status = 'pending' WHERE id = ?1 AND (SELECT count(*) FROM filament_review_reports WHERE review_id = ?1) >= ?2").bind(id, isAdmin(ctx.env, user) ? 1 : REPORTS_TO_HIDE).run();
  return json({ ok: true }, 201);
}
