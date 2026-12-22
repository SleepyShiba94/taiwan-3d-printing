import { PRINT_MATERIALS, REPORT_REASONS } from '../src/lib/model-options.ts';
import { sha256 } from './auth.ts';
import { imageResponse, readable, readImage } from './models.ts';
import { assertStorage, brandId, type Ctx, dailyLimit, type Env, HttpError, isAdmin, json, oneOf, readJson, requireUser, text, type User } from './util.ts';

export interface Profile { handle: string; name: string; bio: string }
export async function ensureProfile(env: Env, user: User): Promise<Profile> {
  const find = () => env.DB.prepare('SELECT handle, name, bio FROM creator_profiles WHERE user_id = ?').bind(user.userId).first<Profile>();
  const existing = await find();
  if (existing) return existing;
  const handle = `maker_${(await sha256(user.userId)).replace(/[^a-z0-9]/gi, '').toLowerCase().slice(0, 12)}`;
  await env.DB.prepare("INSERT INTO creator_profiles (user_id, handle, name, bio, created_at, updated_at) VALUES (?, ?, ?, '', ?, ?) ON CONFLICT DO NOTHING")
    .bind(user.userId, handle, user.displayName.includes('@') ? handle : user.displayName.slice(0, 48), Date.now(), Date.now()).run();
  return (await find())!;
}

export async function updateMe(ctx: Ctx): Promise<Response> {
  const user = requireUser(ctx); const body = await readJson(ctx.request);
  const handle = String(body.handle ?? '').trim().toLowerCase();
  if (!/^[a-z][a-z0-9_-]{2,23}$/.test(handle)) throw new HttpError(400, '網址代稱需為 3–24 個小寫英文、數字、底線或減號，並以英文字母開頭。');
  if (/^(admin|support|modelcommons|official|moderator|stlformosa)$/.test(handle)) throw new HttpError(400, '這個網址代稱是保留字，請換一個。');
  const name = text(body.name, '顯示名稱', 1, 48); const bio = text(body.bio, '自我介紹', 0, 500);
  await ensureProfile(ctx.env, user);
  if (await ctx.env.DB.prepare('SELECT 1 FROM creator_profiles WHERE handle = ? AND user_id != ?').bind(handle, user.userId).first()) throw new HttpError(409, '這個網址代稱已經有人使用。');
  await ctx.env.DB.batch([
    ctx.env.DB.prepare('UPDATE creator_profiles SET handle = ?, name = ?, bio = ?, updated_at = ? WHERE user_id = ?').bind(handle, name, bio, Date.now(), user.userId),
    ctx.env.DB.prepare('UPDATE models SET creator_name = ? WHERE owner_id = ?').bind(handle, user.userId),
  ]);
  return json({ handle, name, bio });
}

const OWN_TABLES = { favorites: 'model_favorites', comments: 'model_comments', ratings: 'model_ratings', makes: 'model_makes', filament_reviews: 'filament_reviews', reports: 'model_reports' } as const;
export async function exportMe(ctx: Ctx): Promise<Response> {
  const user = requireUser(ctx); const db = ctx.env.DB;
  const [member, profile, models, ...rest] = await db.batch([
    db.prepare('SELECT id, email, name, created_at FROM members WHERE id = ?').bind(user.userId),
    db.prepare('SELECT handle, name, bio, created_at FROM creator_profiles WHERE user_id = ?').bind(user.userId),
    db.prepare('SELECT m.id, m.title, m.description, m.category, m.license, m.filename, m.status, m.created_at, d.* FROM models m LEFT JOIN model_details d ON d.model_id = m.id WHERE m.owner_id = ?').bind(user.userId),
    ...Object.values(OWN_TABLES).map((t) => db.prepare(`SELECT * FROM ${t} WHERE user_id = ?`).bind(user.userId)),
  ]);
  const data = { exported_at: new Date().toISOString(), member: member.results, profile: profile.results, models: models.results, ...Object.fromEntries(Object.keys(OWN_TABLES).map((k, i) => [k, rest[i].results])) };
  const res = json(data); res.headers.set('Content-Disposition', 'attachment; filename="my-data.json"'); return res;
}

/** Removes the account and everything written by it. Model files go with the daily purge. */
export async function deleteMe(ctx: Ctx): Promise<Response> {
  const user = requireUser(ctx);
  if ((await readJson(ctx.request)).confirm !== '刪除我的帳號') throw new HttpError(400, '請輸入「刪除我的帳號」確認。');
  if (isAdmin(ctx.env, user)) throw new HttpError(403, '管理者帳號不能由此刪除。');
  const db = ctx.env.DB;
  const photos = await db.prepare("SELECT image_key FROM model_makes WHERE user_id = ? AND image_key != ''").bind(user.userId).all<{ image_key: string }>();
  if (photos.results.length) await ctx.env.BUCKET.delete(photos.results.map((p) => p.image_key));
  await db.batch([
    db.prepare("UPDATE models SET status = 'deleted', creator_name = '', updated_at = ? WHERE owner_id = ?").bind(Date.now(), user.userId),
    ...Object.values(OWN_TABLES).map((t) => db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(user.userId)),
    db.prepare('DELETE FROM creator_profiles WHERE user_id = ?').bind(user.userId),
    db.prepare('DELETE FROM oauth_identities WHERE member_id = ?').bind(user.userId),
    db.prepare('DELETE FROM member_sessions WHERE member_id = ?').bind(user.userId),
    db.prepare('DELETE FROM members WHERE id = ?').bind(user.userId),
  ]);
  return json({ ok: true });
}

const CREATOR = `SELECT c.handle, c.name, c.bio, count(m.id) AS models, coalesce(sum(s.downloads), 0) AS downloads FROM creator_profiles c
  JOIN models m ON m.owner_id = c.user_id AND m.status = 'ready' JOIN model_publications p ON p.model_id = m.id AND p.requested_public = 1 AND p.status = 'approved'
  LEFT JOIN model_stats s ON s.model_id = m.id`;
export const listCreators = async (ctx: Ctx) => json({ creators: (await ctx.env.DB.prepare(`${CREATOR} GROUP BY c.user_id ORDER BY models DESC, downloads DESC LIMIT 100`).all()).results });
export async function getCreator(env: Env, handle: string, viewer: User | null) {
  const row = await env.DB.prepare(`${CREATOR} WHERE c.handle = ? GROUP BY c.user_id`).bind(handle).first<Profile & { models: number; downloads: number }>();
  if (row) return row;
  // A creator without public models is only visible to themselves.
  const own = viewer && await env.DB.prepare('SELECT handle, name, bio FROM creator_profiles WHERE handle = ? AND user_id = ?').bind(handle, viewer.userId).first<Profile>();
  return own ? { ...own, models: 0, downloads: 0 } : null;
}

export async function setFavorite(ctx: Ctx, id: string, on: boolean): Promise<Response> {
  const user = requireUser(ctx); await readable(ctx, id);
  if (on) await ctx.env.DB.prepare('INSERT INTO model_favorites (id, model_id, user_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(crypto.randomUUID(), id, user.userId, Date.now()).run();
  else await ctx.env.DB.prepare('DELETE FROM model_favorites WHERE model_id = ? AND user_id = ?').bind(id, user.userId).run();
  const n = await ctx.env.DB.prepare('SELECT count(*) AS likes FROM model_favorites WHERE model_id = ?').bind(id).first<{ likes: number }>();
  return json({ favorite: on, likes: n?.likes ?? 0 });
}
export async function rate(ctx: Ctx, id: string): Promise<Response> {
  const user = requireUser(ctx); const model = await readable(ctx, id);
  if (model.owner_id === user.userId) throw new HttpError(403, '不能為自己的作品評分。');
  const score = (await readJson(ctx.request)).score;
  if (![1, 2, 3, 4, 5].includes(score as number)) throw new HttpError(400, '評分需為 1–5。');
  await ctx.env.DB.prepare('INSERT INTO model_ratings (id, model_id, user_id, score, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (model_id, user_id) DO UPDATE SET score = excluded.score, updated_at = excluded.updated_at')
    .bind(crypto.randomUUID(), id, user.userId, score, Date.now()).run();
  return json(await ctx.env.DB.prepare('SELECT round(avg(score), 1) AS rating, count(*) AS ratingCount FROM model_ratings WHERE model_id = ?').bind(id).first());
}

export async function listComments(ctx: Ctx, id: string): Promise<Response> {
  await readable(ctx, id);
  const rows = await ctx.env.DB.prepare("SELECT k.id, k.body, k.created_at AS createdAt, c.handle, c.name, k.user_id = ? AS own FROM model_comments k LEFT JOIN creator_profiles c ON c.user_id = k.user_id WHERE k.model_id = ? AND k.status = 'visible' ORDER BY k.created_at DESC LIMIT 100")
    .bind(ctx.user?.userId ?? '', id).all();
  return json({ comments: rows.results });
}
export async function addComment(ctx: Ctx, id: string): Promise<Response> {
  const user = requireUser(ctx); await readable(ctx, id);
  const body = text((await readJson(ctx.request)).body, '留言', 2, 1000);
  await dailyLimit(ctx.env, 'model_comments', user.userId, 30, '今天的留言數已達上限。');
  await ensureProfile(ctx.env, user);
  await ctx.env.DB.prepare("INSERT INTO model_comments (id, model_id, user_id, body, status, created_at) VALUES (?, ?, ?, ?, 'visible', ?)").bind(crypto.randomUUID(), id, user.userId, body, Date.now()).run();
  return json({ ok: true }, 201);
}
export async function deleteComment(ctx: Ctx, id: string): Promise<Response> {
  const user = requireUser(ctx);
  const done = await ctx.env.DB.prepare('DELETE FROM model_comments WHERE id = ? AND user_id = ?').bind(id, user.userId).run();
  if (!done.meta.changes) throw new HttpError(404, '找不到這則留言。');
  return json({ ok: true });
}

export async function report(ctx: Ctx, id: string): Promise<Response> {
  const user = requireUser(ctx); await readable(ctx, id);
  const body = await readJson(ctx.request);
  const reason = oneOf(body.reason, Object.keys(REPORT_REASONS), '檢舉原因'); const detail = text(body.detail, '檢舉說明', 10, 3000);
  await dailyLimit(ctx.env, 'model_reports', user.userId, 10, '今天的檢舉數已達上限。');
  await ctx.env.DB.prepare("INSERT INTO model_reports (id, model_id, user_id, reason, detail, status, created_at) VALUES (?, ?, ?, ?, ?, 'open', ?) ON CONFLICT (model_id, user_id) DO UPDATE SET reason = excluded.reason, detail = excluded.detail, status = 'open'")
    .bind(crypto.randomUUID(), id, user.userId, reason, detail, Date.now()).run();
  return json({ ok: true }, 201);
}

export async function listMakes(ctx: Ctx, id: string): Promise<Response> {
  await readable(ctx, id);
  const rows = await ctx.env.DB.prepare("SELECT k.id, k.body, k.brand_id AS brandId, k.material, k.printer, k.image_key != '' AS hasImage, k.status, k.created_at AS createdAt, c.handle, c.name FROM model_makes k LEFT JOIN creator_profiles c ON c.user_id = k.user_id WHERE k.model_id = ? AND (k.status = 'approved' OR k.user_id = ?) ORDER BY k.created_at DESC LIMIT 60")
    .bind(id, ctx.user?.userId ?? '').all();
  return json({ makes: rows.results });
}
export async function addMake(ctx: Ctx, id: string): Promise<Response> {
  const user = requireUser(ctx); await readable(ctx, id);
  const body = await readJson(ctx.request);
  const values = [text(body.body, '列印心得', 5, 1000), brandId(body.brandId), body.material ? oneOf(body.material, PRINT_MATERIALS, '材料') : '', text(body.printer, '印表機', 0, 60)];
  await dailyLimit(ctx.env, 'model_makes', user.userId, 10, '今天分享的列印成果已達上限。');
  await ensureProfile(ctx.env, user);
  const makeId = crypto.randomUUID();
  await ctx.env.DB.prepare('INSERT INTO model_makes (id, model_id, user_id, body, brand_id, material, printer, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(makeId, id, user.userId, ...values, Date.now()).run();
  return json({ id: makeId, status: 'pending' }, 201);
}
export async function putMakeImage(ctx: Ctx, makeId: string): Promise<Response> {
  const user = requireUser(ctx);
  const make = await ctx.env.DB.prepare("SELECT model_id FROM model_makes WHERE id = ? AND user_id = ? AND status = 'pending' AND image_key = ''").bind(makeId, user.userId).first();
  if (!make) throw new HttpError(404, '找不到這筆列印成果。');
  const { bytes, type } = await readImage(ctx.request); await assertStorage(ctx.env, bytes.length);
  const key = `makes/${makeId}`;
  await ctx.env.BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
  await ctx.env.DB.prepare('UPDATE model_makes SET image_key = ?, image_type = ?, image_size = ? WHERE id = ?').bind(key, type, bytes.length, makeId).run();
  return json({ ok: true });
}
export async function getMakeImage(ctx: Ctx, makeId: string): Promise<Response> {
  const k = await ctx.env.DB.prepare("SELECT model_id, user_id, status, image_key, image_type FROM model_makes WHERE id = ? AND image_key != ''").bind(makeId).first<{ model_id: string; user_id: string; status: string; image_key: string; image_type: string }>();
  if (!k || (k.status !== 'approved' && k.user_id !== ctx.user?.userId && !isAdmin(ctx.env, ctx.user))) throw new HttpError(404, '找不到這張圖片。');
  await readable(ctx, k.model_id);
  const object = await ctx.env.BUCKET.get(k.image_key);
  if (!object) throw new HttpError(404, '找不到這張圖片。');
  return imageResponse(object, k.image_type, false);
}

export async function listFilamentReviews(ctx: Ctx): Promise<Response> {
  const brand = brandId(ctx.url.searchParams.get('brand'));
  const rows = await ctx.env.DB.prepare(`SELECT f.id, f.brand_id AS brandId, f.product, f.material, f.printer, f.settings, f.score, f.pros, f.cons, f.status, f.created_at AS createdAt, c.handle, c.name
    FROM filament_reviews f LEFT JOIN creator_profiles c ON c.user_id = f.user_id WHERE (f.status = 'approved' OR f.user_id = ?1) AND (?2 = '' OR f.brand_id = ?2) ORDER BY f.created_at DESC LIMIT 60`).bind(ctx.user?.userId ?? '', brand).all();
  return json({ reviews: rows.results });
}
export async function addFilamentReview(ctx: Ctx): Promise<Response> {
  const user = requireUser(ctx); const body = await readJson(ctx.request);
  const brand = brandId(body.brandId);
  if (!brand || (await ctx.env.ASSETS.fetch(new URL(`/filaments/${brand}/`, ctx.url.origin))).status !== 200) throw new HttpError(400, '請選擇本站收錄的線材品牌。');
  const score = Number(body.score); if (![1, 2, 3, 4, 5].includes(score)) throw new HttpError(400, '請選擇 1–5 分。');
  const pros = text(body.pros, '優點', 0, 500); const cons = text(body.cons, '缺點', 0, 500);
  if (pros.length + cons.length < 10) throw new HttpError(400, '請至少寫 10 個字，說明好用或不好用的地方。');
  const values = [text(body.product, '產品名稱', 2, 80), oneOf(body.material, PRINT_MATERIALS, '材料'), text(body.printer, '印表機', 0, 60), text(body.settings, '列印條件', 0, 200), score, pros, cons];
  await dailyLimit(ctx.env, 'filament_reviews', user.userId, 10, '今天的評價數已達上限。');
  await ensureProfile(ctx.env, user);
  const id = crypto.randomUUID();
  await ctx.env.DB.prepare('INSERT INTO filament_reviews (id, brand_id, user_id, product, material, printer, settings, score, pros, cons, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(id, brand, user.userId, ...values, Date.now()).run();
  return json({ id, status: 'pending' }, 201);
}
