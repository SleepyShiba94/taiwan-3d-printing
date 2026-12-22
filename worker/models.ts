import { LICENSES, MAX_FILE_BYTES, MAX_FILES, MAX_IMAGE_BYTES, MAX_IMAGES, MODEL_CATEGORIES, PRINT_MATERIALS, SUPPORT_OPTIONS } from '../src/lib/model-options.ts';
import { inspectFile, MODEL_FILE, sniffImage } from './archive.ts';
import { ensureProfile } from './community.ts';
import { assertStorage, brandId, type Ctx, dailyLimit, type Env, HttpError, isAdmin, json, oneOf, optionalInt, readJson, requireUser, safeFilename, text } from './util.ts';

const PAGE = 24;
const PUBLIC = "m.status = 'ready' AND p.requested_public = 1 AND p.status = 'approved'";
const SELECT = `SELECT m.id, m.owner_id, m.title, m.description, m.category, m.license, m.test_printed, m.filename, m.declared_size, m.storage_key,
  m.status AS state, m.created_at, m.updated_at, p.requested_public, p.status AS moderation, p.note, c.handle, c.name AS creator_name,
  d.tags, d.material, d.brand_id, d.layer_height, d.nozzle, d.supports, d.print_minutes, d.filament_g, d.print_notes, d.remix_of, d.size_x, d.size_y, d.size_z,
  coalesce(s.downloads, 0) AS downloads,
  (SELECT count(*) FROM model_favorites f WHERE f.model_id = m.id) AS likes,
  (SELECT count(*) FROM model_ratings r WHERE r.model_id = m.id) AS rating_count,
  (SELECT avg(score) FROM model_ratings r WHERE r.model_id = m.id) AS rating,
  (SELECT count(*) FROM model_makes k WHERE k.model_id = m.id AND k.status = 'approved') AS makes,
  (SELECT i.id FROM model_images i WHERE i.model_id = m.id ORDER BY i.position, i.created_at LIMIT 1) AS cover
  FROM models m LEFT JOIN model_publications p ON p.model_id = m.id LEFT JOIN creator_profiles c ON c.user_id = m.owner_id
  LEFT JOIN model_details d ON d.model_id = m.id LEFT JOIN model_stats s ON s.model_id = m.id`;

export interface Row {
  id: string; owner_id: string; title: string; description: string; category: string; license: string; test_printed: number; filename: string;
  declared_size: number; storage_key: string; state: string; created_at: number; updated_at: number; requested_public: number | null;
  moderation: string | null; note: string | null; handle: string | null; creator_name: string | null; tags: string | null; material: string | null;
  brand_id: string | null; layer_height: string | null; nozzle: string | null; supports: string | null; print_minutes: number | null; filament_g: number | null;
  print_notes: string | null; remix_of: string | null; size_x: number | null; size_y: number | null; size_z: number | null;
  downloads: number; likes: number; rating_count: number; rating: number | null; makes: number; cover: string | null;
}

export const visibility = (r: Row) => (r.state !== 'ready' ? 'draft' : !r.requested_public ? 'private' : r.moderation === 'approved' ? 'public' : r.moderation === 'rejected' ? 'rejected' : 'pending');

export function toCard(r: Row) {
  return {
    id: r.id, title: r.title, category: r.category, license: r.license, testPrinted: !!r.test_printed, createdAt: r.created_at,
    creator: { handle: r.handle ?? '', name: r.creator_name ?? '創作者' }, downloads: r.downloads, likes: r.likes, makes: r.makes,
    rating: r.rating ? Math.round(r.rating * 10) / 10 : null, ratingCount: r.rating_count,
    cover: r.cover ? `/api/models/${r.id}/images/${r.cover}` : null, material: r.material ?? '', visibility: visibility(r),
  };
}

export function canRead(r: Row, ctx: Ctx): boolean {
  if (r.state === 'deleted') return false;
  if (ctx.user && ctx.user.userId === r.owner_id) return true;
  if (r.state !== 'ready' || !r.requested_public) return false;
  return r.moderation === 'approved' || isAdmin(ctx.env, ctx.user);
}

/** The model, or 404 when it does not exist OR the visitor may not see it (existence is not revealed). */
export async function readable(ctx: Ctx, id: string): Promise<Row> {
  const row = await ctx.env.DB.prepare(`${SELECT} WHERE m.id = ?`).bind(id).first<Row>();
  if (!row || !canRead(row, ctx)) throw new HttpError(404, '找不到這個模型，可能已下架或尚未公開。');
  return row;
}
async function owned(ctx: Ctx, id: string): Promise<Row> {
  const user = requireUser(ctx);
  const row = await readable(ctx, id);
  if (row.owner_id !== user.userId) throw new HttpError(403, '只有作者可以修改這個模型。');
  return row;
}

const like = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

export async function listModels(ctx: Ctx): Promise<Response> {
  const q = ctx.url.searchParams;
  const where: string[] = []; const args: unknown[] = [];
  const mine = q.get('mine') === '1'; const saved = q.get('saved') === '1';
  if (mine) { where.push("m.owner_id = ? AND m.status != 'deleted'"); args.push(requireUser(ctx).userId); } else where.push(PUBLIC);
  if (saved) { where.push('m.id IN (SELECT model_id FROM model_favorites WHERE user_id = ?)'); args.push(requireUser(ctx).userId); }
  for (const term of (q.get('q') ?? '').trim().slice(0, 80).split(/\s+/).filter(Boolean).slice(0, 5)) {
    where.push("(m.title LIKE ? ESCAPE '\\' OR m.description LIKE ? ESCAPE '\\' OR d.tags LIKE ? ESCAPE '\\' OR c.handle LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')");
    args.push(...Array(5).fill(like(term)));
  }
  const category = q.get('category'); if (category && category in MODEL_CATEGORIES) { where.push('m.category = ?'); args.push(category); }
  const material = q.get('material'); if (material) { where.push('d.material = ?'); args.push(material.slice(0, 40)); }
  const brand = brandId(q.get('brand')); if (brand) { where.push('d.brand_id = ?'); args.push(brand); }
  const tag = q.get('tag'); if (tag) { where.push("d.tags LIKE ? ESCAPE '\\'"); args.push(like(`,${tag.toLowerCase().slice(0, 30)},`)); }
  const creator = q.get('creator'); if (creator) { where.push('c.handle = ?'); args.push(creator.toLowerCase()); }
  if (q.get('sellable') === '1') { const ok = Object.entries(LICENSES).filter(([, l]) => l.sell).map(([k]) => k); where.push(`m.license IN (${ok.map(() => '?')})`); args.push(...ok); }
  if (q.get('nosupport') === '1') where.push("d.supports = 'none'");
  const order = { downloads: 'downloads DESC,', likes: 'likes DESC,', rating: 'rating DESC,' }[q.get('sort') ?? ''] ?? '';
  const page = Math.min(200, Math.max(1, Number.parseInt(q.get('page') ?? '1', 10) || 1));
  const from = 'FROM models m LEFT JOIN model_publications p ON p.model_id = m.id LEFT JOIN creator_profiles c ON c.user_id = m.owner_id LEFT JOIN model_details d ON d.model_id = m.id';
  const [rows, total] = await ctx.env.DB.batch([
    ctx.env.DB.prepare(`${SELECT} WHERE ${where.join(' AND ')} ORDER BY ${order} m.created_at DESC LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`).bind(...args),
    ctx.env.DB.prepare(`SELECT count(*) AS n ${from} WHERE ${where.join(' AND ')}`).bind(...args),
  ]);
  const count = (total.results[0] as { n: number }).n;
  return json({ models: (rows.results as unknown as Row[]).map(toCard), total: count, page, pages: Math.max(1, Math.ceil(count / PAGE)) });
}

export async function filesOf(env: Env, r: Row) {
  const extra = await env.DB.prepare('SELECT id, filename, size, uploaded FROM model_files WHERE model_id = ? ORDER BY created_at, filename').bind(r.id).all<{ id: string; filename: string; size: number; uploaded: number }>();
  return [{ id: 'main', filename: r.filename, size: r.declared_size, uploaded: 1 }, ...extra.results];
}

export async function getModel(ctx: Ctx, id: string): Promise<Response> {
  const r = await readable(ctx, id);
  const me = ctx.user?.userId ?? '';
  const [files, images, mine, remix] = await Promise.all([
    filesOf(ctx.env, r),
    ctx.env.DB.prepare('SELECT id FROM model_images WHERE model_id = ? ORDER BY position, created_at').bind(id).all<{ id: string }>(),
    ctx.env.DB.prepare('SELECT (SELECT 1 FROM model_favorites WHERE model_id = ?1 AND user_id = ?2) AS fav, (SELECT score FROM model_ratings WHERE model_id = ?1 AND user_id = ?2) AS score').bind(id, me).first<{ fav: number | null; score: number | null }>(),
    r.remix_of && /^[0-9a-f-]{36}$/.test(r.remix_of) ? ctx.env.DB.prepare(`SELECT m.id, m.title FROM models m JOIN model_publications p ON p.model_id = m.id WHERE m.id = ? AND ${PUBLIC}`).bind(r.remix_of).first() : null,
  ]);
  const own = r.owner_id === me;
  return json({
    ...toCard(r), description: r.description, own, favorite: Boolean(mine?.fav), myScore: mine?.score ?? null, updatedAt: r.updated_at,
    files: files.filter((f) => own || f.uploaded).map(({ uploaded: _u, ...f }) => f), images: images.results.map((i) => ({ id: i.id, url: `/api/models/${id}/images/${i.id}` })),
    tags: (r.tags ?? '').split(',').filter(Boolean),
    print: { material: r.material ?? '', brandId: r.brand_id ?? '', layerHeight: r.layer_height ?? '', nozzle: r.nozzle ?? '', supports: r.supports ?? '', minutes: r.print_minutes, grams: r.filament_g, notes: r.print_notes ?? '' },
    size: r.size_x ? [r.size_x, r.size_y, r.size_z] : null, remixOf: remix ?? (r.remix_of ? { id: null, title: r.remix_of } : null),
    reviewNote: own ? r.note ?? '' : '',
  });
}

function fields(body: Record<string, unknown>) {
  const tags = [...new Set((Array.isArray(body.tags) ? body.tags : String(body.tags ?? '').split(/[,，、#\s]+/))
    .map((t) => String(t).replace(/[,，#%]/g, '').trim().toLowerCase().slice(0, 20)).filter(Boolean))].slice(0, 10);
  const size = Array.isArray(body.size) && body.size.length === 3 && body.size.every((n) => typeof n === 'number' && n > 0 && n < 100_000) ? body.size.map((n) => Math.round(Number(n) * 10) / 10) : [null, null, null];
  return {
    title: text(body.title, '作品名稱', 1, 72), description: text(body.description, '說明', 0, 5000),
    category: oneOf(body.category || 'other', Object.keys(MODEL_CATEGORIES), '分類'), license: oneOf(body.license, Object.keys(LICENSES), '授權方式'),
    testPrinted: body.testPrinted === true ? 1 : 0,
    details: [
      tags.length ? `,${tags.join(',')},` : '', body.material ? oneOf(body.material, PRINT_MATERIALS, '建議材料') : '', brandId(body.brandId),
      text(body.layerHeight, '層高', 0, 20), text(body.nozzle, '噴頭', 0, 20), body.supports ? oneOf(body.supports, Object.keys(SUPPORT_OPTIONS), '支撐') : '',
      optionalInt(body.minutes, '列印時間（分鐘）', 60_000), optionalInt(body.grams, '用料（公克）', 100_000), text(body.printNotes, '列印建議', 0, 2000), text(body.remixOf, '改作來源', 0, 200), ...size, Date.now(),
    ] as (string | number | null)[],
  };
}
const saveDetails = (env: Env, id: string, d: (string | number | null)[]) => env.DB.prepare(`INSERT OR REPLACE INTO model_details
  (model_id, tags, material, brand_id, layer_height, nozzle, supports, print_minutes, filament_g, print_notes, remix_of, size_x, size_y, size_z, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(id, ...d);

function fileList(value: unknown, max: number) {
  if (!Array.isArray(value) || value.length < 1) throw new HttpError(400, '請先選擇模型檔。');
  if (value.length > max) throw new HttpError(400, `每個模型最多 ${MAX_FILES} 個檔案；零件較多時請壓縮成 ZIP。`);
  return value.map((f: { name?: unknown; size?: unknown }) => {
    const name = safeFilename(String(f?.name ?? '')); const size = Number(f?.size);
    if (!MODEL_FILE.test(name)) throw new HttpError(400, `「${name || '未命名'}」不是支援的格式。請上傳 STL、3MF、STEP 或 ZIP。`);
    if (!Number.isSafeInteger(size) || size < 1) throw new HttpError(400, `「${name}」是空的檔案。`);
    if (size > MAX_FILE_BYTES) throw new HttpError(413, `「${name}」超過單檔 50 MB 上限。`);
    return { id: crypto.randomUUID() as string, name, size };
  });
}

/** Step 1 of an upload: stores the text as a private draft and returns where to send each file. */
export async function createModel(ctx: Ctx): Promise<Response> {
  const user = requireUser(ctx);
  const body = await readJson(ctx.request);
  if (body.rightsConfirmed !== true) throw new HttpError(400, '請確認你有權分享這個作品。');
  const f = fields(body); const files = fileList(body.files, MAX_FILES);
  await dailyLimit(ctx.env, 'models', user.userId, 20, '每天最多上傳 20 個模型，請明天再繼續。');
  await assertStorage(ctx.env, files.reduce((n, x) => n + x.size, 0));
  const profile = await ensureProfile(ctx.env, user);
  const id = crypto.randomUUID(); const now = Date.now(); const [main, ...rest] = files; const db = ctx.env.DB;
  await db.batch([
    db.prepare(`INSERT INTO models (id, owner_id, creator_name, title, description, category, license, test_printed, rights_confirmed_at, filename, declared_size, storage_key, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`).bind(id, user.userId, profile.handle, f.title, f.description, f.category, f.license, f.testPrinted, now, main.name, main.size, `private/${user.userId}/${id}/model`, now, now),
    db.prepare("INSERT INTO model_publications (model_id, requested_public, status, note, created_at) VALUES (?, 0, 'pending', '', ?)").bind(id, now),
    saveDetails(ctx.env, id, f.details),
    ...rest.map((x) => db.prepare('INSERT INTO model_files (id, model_id, filename, size, storage_key, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(x.id, id, x.name, x.size, `private/${user.userId}/${id}/file-${x.id}`, now)),
  ]);
  return json({ id, uploads: files.map((x, i) => ({ name: x.name, url: `/api/models/${id}/files/${i ? x.id : 'main'}` })) }, 201);
}

/** Changing what people download sends a public model back to review; editing its text does not. */
const backToReview = (env: Env, id: string) => env.DB.prepare("UPDATE model_publications SET status = 'pending' WHERE model_id = ? AND status = 'approved'").bind(id);

export async function addFiles(ctx: Ctx, id: string): Promise<Response> {
  const r = await owned(ctx, id);
  const existing = await filesOf(ctx.env, r);
  if (existing.length >= MAX_FILES) throw new HttpError(400, `每個模型最多 ${MAX_FILES} 個檔案。`);
  const files = fileList((await readJson(ctx.request)).files, MAX_FILES - existing.length);
  await assertStorage(ctx.env, files.reduce((n, x) => n + x.size, 0));
  await ctx.env.DB.batch([...files.map((x) => ctx.env.DB.prepare('INSERT INTO model_files (id, model_id, filename, size, storage_key, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(x.id, id, x.name, x.size, `private/${r.owner_id}/${id}/file-${x.id}`, Date.now())), backToReview(ctx.env, id)]);
  return json({ uploads: files.map((x) => ({ name: x.name, url: `/api/models/${id}/files/${x.id}` })) }, 201);
}

async function fileRecord(env: Env, r: Row, fileId: string) {
  if (fileId === 'main') return { filename: r.filename, size: r.declared_size, key: r.storage_key, uploaded: r.state !== 'draft' };
  const f = await env.DB.prepare('SELECT filename, size, storage_key, uploaded FROM model_files WHERE id = ? AND model_id = ?').bind(fileId, r.id).first<{ filename: string; size: number; storage_key: string; uploaded: number }>();
  if (!f) throw new HttpError(404, '找不到這個檔案。');
  return { filename: f.filename, size: f.size, key: f.storage_key, uploaded: !!f.uploaded };
}

/** Step 2: the file is streamed straight to R2, then checked with a few range reads. */
export async function putFile(ctx: Ctx, id: string, fileId: string): Promise<Response> {
  const r = await owned(ctx, id);
  const f = await fileRecord(ctx.env, r, fileId);
  if (f.uploaded) throw new HttpError(409, '這個檔案已經上傳完成。');
  if (!ctx.request.body || Number(ctx.request.headers.get('content-length')) !== f.size) throw new HttpError(400, '檔案大小與選擇時不同，請重新選擇檔案。');
  const { readable: stream, writable } = new FixedLengthStream(f.size);
  const piping = ctx.request.body.pipeTo(writable);
  const [stored] = await Promise.all([ctx.env.BUCKET.put(f.key, stream, { httpMetadata: { contentType: 'application/octet-stream' } }), piping]);
  const problem = stored?.size !== f.size ? '上傳中斷，請再試一次。' : await inspectFile(f.filename, f.size, async (offset, length) => {
    if (!length) return new Uint8Array();
    const part = await ctx.env.BUCKET.get(f.key, { range: { offset, length } });
    return new Uint8Array(await part!.arrayBuffer());
  });
  if (problem) { await ctx.env.BUCKET.delete(f.key); throw new HttpError(422, `${f.filename}：${problem}`); }
  // The reviewer may have approved between "add file" and this upload: new content always goes back to review.
  if (fileId !== 'main') await ctx.env.DB.batch([ctx.env.DB.prepare('UPDATE model_files SET uploaded = 1 WHERE id = ?').bind(fileId), backToReview(ctx.env, id)]);
  return json({ ok: true });
}

export async function getFile(ctx: Ctx, id: string, fileId: string): Promise<Response> {
  const r = await readable(ctx, id);
  const f = await fileRecord(ctx.env, r, fileId);
  const object = await ctx.env.BUCKET.get(f.key);
  if (!object) throw new HttpError(404, '檔案暫時無法取得。');
  const preview = ctx.url.searchParams.get('preview') === '1';
  if (!preview && r.owner_id !== ctx.user?.userId) {
    await ctx.env.DB.prepare('INSERT INTO model_stats (model_id, downloads) VALUES (?, 1) ON CONFLICT (model_id) DO UPDATE SET downloads = downloads + 1').bind(id).run();
  }
  return new Response(object.body, { headers: {
    'Content-Type': 'application/octet-stream', 'Content-Length': String(object.size), 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    ...(preview ? {} : { 'Content-Disposition': `attachment; filename="${f.filename.replace(/[^\x20-\x7e]|["\\]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(f.filename)}` }),
  } });
}

export async function deleteFile(ctx: Ctx, id: string, fileId: string): Promise<Response> {
  const r = await owned(ctx, id);
  if (fileId === 'main') throw new HttpError(400, '主要檔案不能單獨刪除；若要更換，請新增檔案或刪除整個模型。');
  const f = await fileRecord(ctx.env, r, fileId);
  await ctx.env.BUCKET.delete(f.key);
  await ctx.env.DB.prepare('DELETE FROM model_files WHERE id = ?').bind(fileId).run();
  return json({ ok: true });
}

export async function readImage(request: Request): Promise<{ bytes: Uint8Array; type: string }> {
  if (Number(request.headers.get('content-length') || 0) > MAX_IMAGE_BYTES) throw new HttpError(413, '圖片超過 3 MB 上限。');
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_IMAGE_BYTES) throw new HttpError(413, '圖片超過 3 MB 上限。');
  const type = bytes.length > 100 ? sniffImage(bytes) : null;
  if (!type) throw new HttpError(422, '只接受 JPG、PNG 或 WebP 圖片。');
  return { bytes, type };
}
export const imageResponse = (object: R2ObjectBody, type: string, isPublic: boolean) => new Response(object.body, { headers: {
  'Content-Type': type, 'Content-Length': String(object.size), 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox",
  'Cache-Control': isPublic ? 'public, max-age=3600' : 'private, no-store',
} });

export async function addImage(ctx: Ctx, id: string): Promise<Response> {
  const r = await owned(ctx, id);
  const n = await ctx.env.DB.prepare('SELECT count(*) AS n, coalesce(max(position), -1) AS last FROM model_images WHERE model_id = ?').bind(id).first<{ n: number; last: number }>();
  if ((n?.n ?? 0) >= MAX_IMAGES) throw new HttpError(400, `每個模型最多 ${MAX_IMAGES} 張圖片。`);
  const { bytes, type } = await readImage(ctx.request);
  await assertStorage(ctx.env, bytes.length);
  const imageId = crypto.randomUUID(); const key = `private/${r.owner_id}/${id}/image-${imageId}`;
  await ctx.env.BUCKET.put(key, bytes, { httpMetadata: { contentType: type } });
  await ctx.env.DB.batch([
    ctx.env.DB.prepare('INSERT INTO model_images (id, model_id, storage_key, content_type, size, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(imageId, id, key, type, bytes.length, (n?.last ?? -1) + 1, Date.now()),
    backToReview(ctx.env, id),
  ]);
  return json({ id: imageId, url: `/api/models/${id}/images/${imageId}` }, 201);
}
export async function getImage(ctx: Ctx, id: string, imageId: string): Promise<Response> {
  const r = await readable(ctx, id);
  const i = await ctx.env.DB.prepare('SELECT storage_key, content_type FROM model_images WHERE id = ? AND model_id = ?').bind(imageId, id).first<{ storage_key: string; content_type: string }>();
  const object = i && await ctx.env.BUCKET.get(i.storage_key);
  if (!object) throw new HttpError(404, '找不到這張圖片。');
  return imageResponse(object, i.content_type, visibility(r) === 'public');
}
export async function deleteImage(ctx: Ctx, id: string, imageId: string): Promise<Response> {
  await owned(ctx, id);
  const i = await ctx.env.DB.prepare('DELETE FROM model_images WHERE id = ? AND model_id = ? RETURNING storage_key').bind(imageId, id).first<{ storage_key: string }>();
  if (i) await ctx.env.BUCKET.delete(i.storage_key);
  return json({ ok: true });
}

/** Step 3: all files are in place. "public" asks for review; "private" keeps it for the owner. */
export async function submitModel(ctx: Ctx, id: string): Promise<Response> {
  const r = await owned(ctx, id);
  const wantsPublic = oneOf((await readJson(ctx.request)).visibility, ['public', 'private'], '公開設定') === 'public';
  const missing = await ctx.env.DB.prepare('SELECT filename FROM model_files WHERE model_id = ? AND uploaded = 0 LIMIT 1').bind(id).first<{ filename: string }>();
  if (missing) throw new HttpError(409, `「${missing.filename}」還沒上傳完成。`);
  if (r.state === 'draft' && !(await ctx.env.BUCKET.head(r.storage_key))) throw new HttpError(409, `「${r.filename}」還沒上傳完成。`);
  const keep = wantsPublic && r.requested_public && r.moderation === 'approved';
  await ctx.env.DB.batch([
    ctx.env.DB.prepare("UPDATE models SET status = 'ready', updated_at = ? WHERE id = ?").bind(Date.now(), id),
    ctx.env.DB.prepare(`INSERT INTO model_publications (model_id, requested_public, status, note, created_at) VALUES (?1, ?2, 'pending', '', ?3)
      ON CONFLICT (model_id) DO UPDATE SET requested_public = ?2${keep ? '' : ", status = 'pending', note = ''"}`).bind(id, wantsPublic ? 1 : 0, Date.now()),
  ]);
  return json({ id, visibility: !wantsPublic ? 'private' : keep ? 'public' : 'pending' });
}

export async function updateModel(ctx: Ctx, id: string): Promise<Response> {
  const r = await owned(ctx, id);
  const body = await readJson(ctx.request);
  const f = fields({ size: r.size_x ? [r.size_x, r.size_y, r.size_z] : undefined, ...body });
  await ctx.env.DB.batch([
    ctx.env.DB.prepare('UPDATE models SET title = ?, description = ?, category = ?, license = ?, test_printed = ?, updated_at = ? WHERE id = ?').bind(f.title, f.description, f.category, f.license, f.testPrinted, Date.now(), id),
    saveDetails(ctx.env, id, f.details),
  ]);
  return json({ ok: true });
}

/** Hidden immediately; files are purged by the daily job after 30 days so a mistake can be undone. */
export async function deleteModel(ctx: Ctx, id: string): Promise<Response> {
  await owned(ctx, id);
  await ctx.env.DB.prepare("UPDATE models SET status = 'deleted', updated_at = ? WHERE id = ?").bind(Date.now(), id).run();
  return json({ ok: true });
}
