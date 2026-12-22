import { type Row, toCard } from './models.ts';
import { type Ctx, DAY, type Env, HttpError, isAdmin, json, oneOf, readJson, text } from './util.ts';

export async function moderationQueue(ctx: Ctx): Promise<Response> {
  if (!isAdmin(ctx.env, ctx.user)) throw new HttpError(403, '只有管理者可以使用。');
  const db = ctx.env.DB;
  const [models, makes, reviews, reports, usage, comments, recent] = await db.batch([
    db.prepare(`SELECT m.*, m.status AS state, p.requested_public, p.status AS moderation, p.note, c.handle, c.name AS creator_name, 0 AS downloads, 0 AS likes, 0 AS makes, 0 AS rating_count, NULL AS rating, d.material,
      (SELECT i.id FROM model_images i WHERE i.model_id = m.id ORDER BY i.position LIMIT 1) AS cover FROM models m JOIN model_publications p ON p.model_id = m.id LEFT JOIN creator_profiles c ON c.user_id = m.owner_id
      LEFT JOIN model_details d ON d.model_id = m.id WHERE m.status = 'ready' AND p.requested_public = 1 AND p.status = 'pending' ORDER BY m.updated_at LIMIT 100`),
    db.prepare("SELECT k.id, k.model_id AS modelId, k.body, k.material, k.printer, k.image_key != '' AS hasImage, k.created_at AS createdAt, c.handle FROM model_makes k LEFT JOIN creator_profiles c ON c.user_id = k.user_id WHERE k.status = 'pending' ORDER BY k.created_at LIMIT 100"),
    db.prepare("SELECT f.*, c.handle, (SELECT count(*) FROM filament_review_reports x WHERE x.review_id = f.id) AS reports, (SELECT group_concat(x.reason, '；') FROM filament_review_reports x WHERE x.review_id = f.id AND x.reason != '') AS reasons FROM filament_reviews f LEFT JOIN creator_profiles c ON c.user_id = f.user_id WHERE f.status = 'pending' OR (f.status = 'approved' AND EXISTS (SELECT 1 FROM filament_review_reports x WHERE x.review_id = f.id)) ORDER BY reports DESC, f.created_at LIMIT 100"),
    db.prepare("SELECT r.id, r.model_id AS modelId, r.reason, r.detail, r.created_at AS createdAt, m.title FROM model_reports r LEFT JOIN models m ON m.id = r.model_id WHERE r.status = 'open' ORDER BY r.created_at LIMIT 100"),
    db.prepare("SELECT (SELECT coalesce(sum(declared_size), 0) FROM models) + (SELECT coalesce(sum(size), 0) FROM model_files) + (SELECT coalesce(sum(size), 0) FROM model_images) AS bytes, (SELECT count(*) FROM members) AS members, (SELECT count(*) FROM models WHERE status = 'ready') AS models"),
    db.prepare("SELECT k.id, k.model_id AS modelId, k.body, k.created_at AS createdAt, c.handle FROM model_comments k LEFT JOIN creator_profiles c ON c.user_id = k.user_id WHERE k.status = 'pending' ORDER BY k.created_at LIMIT 100"),
    // Published without waiting: listed here so that the administrator can look through them afterwards.
    db.prepare(`SELECT * FROM (SELECT 'review' AS type, f.id, f.brand_id AS place, f.score || ' 星 ' || f.body AS body, f.created_at AS createdAt, c.handle FROM filament_reviews f LEFT JOIN creator_profiles c ON c.user_id = f.user_id WHERE f.status = 'approved' ORDER BY f.created_at DESC LIMIT 20)
      UNION ALL SELECT * FROM (SELECT 'comment', k.id, k.model_id, k.body, k.created_at, c.handle FROM model_comments k LEFT JOIN creator_profiles c ON c.user_id = k.user_id WHERE k.status = 'visible' ORDER BY k.created_at DESC LIMIT 20)
      UNION ALL SELECT * FROM (SELECT 'make', k.id, k.model_id, k.body, k.created_at, c.handle FROM model_makes k LEFT JOIN creator_profiles c ON c.user_id = k.user_id WHERE k.status = 'approved' AND k.image_key = '' ORDER BY k.created_at DESC LIMIT 20) ORDER BY 5 DESC LIMIT 40`),
  ]);
  return json({
    models: (models.results as unknown as Row[]).map((r) => ({ ...toCard(r), description: r.description, filename: r.filename })),
    makes: makes.results, reviews: reviews.results, comments: comments.results, recent: recent.results, reports: reports.results, usage: { ...(usage.results[0] as object), limit: Number(ctx.env.STORAGE_LIMIT_BYTES || 9e9) },
  });
}

const ACTIONS = {
  model: { decisions: ['approved', 'rejected'], sql: 'UPDATE model_publications SET status = ?1, note = ?3, reviewed_at = ?4 WHERE model_id = ?2 AND requested_public = 1' },
  make: { decisions: ['approved', 'rejected'], sql: 'UPDATE model_makes SET status = ?1 WHERE id = ?2' },
  review: { decisions: ['approved', 'rejected'], sql: 'UPDATE filament_reviews SET status = ?1 WHERE id = ?2' },
  report: { decisions: ['resolved', 'dismissed'], sql: 'UPDATE model_reports SET status = ?1, resolved_at = ?4 WHERE id = ?2' },
  comment: { decisions: ['visible', 'hidden'], sql: 'UPDATE model_comments SET status = ?1 WHERE id = ?2' },
} as const;

export async function moderate(ctx: Ctx): Promise<Response> {
  if (!isAdmin(ctx.env, ctx.user)) throw new HttpError(403, '只有管理者可以使用。');
  const body = await readJson(ctx.request);
  const type = oneOf(body.type, Object.keys(ACTIONS) as (keyof typeof ACTIONS)[], '類型');
  const decision = oneOf(body.decision, ACTIONS[type].decisions as readonly string[], '決定');
  const id = text(body.id, '編號', 1, 100); const note = text(body.note, '說明', 0, 1000);
  if (type === 'model' && decision === 'rejected' && note.length < 5) throw new HttpError(400, '退回時請寫明原因，讓作者知道如何修正。');
  const sql = ACTIONS[type].sql; const all = [decision, id, note, Date.now()];
  const args = sql.includes('?4') ? all : all.slice(0, 2);
  const [done] = await ctx.env.DB.batch([
    ctx.env.DB.prepare(sql).bind(...args),
    ctx.env.DB.prepare('INSERT INTO moderation_log (id, admin_id, target_type, target_id, decision, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), ctx.user!.userId, type, id, decision, note, Date.now()),
  ]);
  if (type === 'review' && decision === 'approved') await ctx.env.DB.prepare('DELETE FROM filament_review_reports WHERE review_id = ?').bind(id).run(); // judged fine: start counting again
  if (!done.meta.changes) throw new HttpError(404, '找不到這筆資料，可能已經處理過。');
  return json({ ok: true });
}

/** Daily: remove unfinished uploads after 2 days, deleted models after 30 days, and expired sign-in data. */
export async function cleanup(env: Env, now = Date.now()): Promise<number> {
  const stale = await env.DB.prepare("SELECT id, owner_id, storage_key FROM models WHERE (status = 'draft' AND created_at < ?) OR (status = 'deleted' AND updated_at < ?) LIMIT 50")
    .bind(now - 2 * DAY, now - 30 * DAY).all<{ id: string; owner_id: string; storage_key: string }>();
  for (const m of stale.results) {
    const keys = await env.DB.prepare("SELECT storage_key AS k FROM model_files WHERE model_id = ?1 UNION ALL SELECT storage_key FROM model_images WHERE model_id = ?1 UNION ALL SELECT image_key FROM model_makes WHERE model_id = ?1 AND image_key != ''").bind(m.id).all<{ k: string }>();
    await env.BUCKET.delete([m.storage_key, ...keys.results.map((x) => x.k)]);
    await env.DB.batch(['model_details', 'model_files', 'model_images', 'model_makes', 'model_publications', 'model_favorites', 'model_comments', 'model_ratings', 'model_reports', 'model_stats']
      .map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE model_id = ?`).bind(m.id)).concat(env.DB.prepare('DELETE FROM models WHERE id = ?').bind(m.id)));
  }
  await env.DB.batch([env.DB.prepare('DELETE FROM member_sessions WHERE expires_at < ?').bind(now), env.DB.prepare('DELETE FROM oauth_states WHERE expires_at < ?').bind(now)]);
  return stale.results.length;
}
