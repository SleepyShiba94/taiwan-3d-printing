// Model and creator pages are one static shell each; title, preview image and text are filled in per request
// so links shared on LINE / Facebook and search engines see the real content.
import { getCreator } from './community.ts';
import { canRead, readable, type Row, visibility } from './models.ts';
import { type Ctx, HttpError } from './util.ts';

interface Meta { title: string; description: string; image?: string; indexable: boolean; jsonLd?: object; body: string }
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

async function shell(ctx: Ctx, path: string, meta: Meta | null): Promise<Response> {
  const page = await ctx.env.ASSETS.fetch(new URL(path, ctx.url.origin));
  const headers = new Headers(page.headers);
  headers.set('Cache-Control', 'private, no-cache'); headers.delete('ETag');
  const base = new Response(page.body, { status: meta ? 200 : 404, headers });
  const canonical = ctx.url.origin + ctx.url.pathname;
  const m = meta ?? { title: '找不到內容', description: '這個頁面不存在或尚未公開。', indexable: false, body: '' };
  const title = `${m.title}｜台灣 3D 列印資訊網`;
  const image = m.image ? ctx.url.origin + m.image : null;
  const content = (value: string) => ({ element: (e: Element) => { e.setAttribute('content', value); } });
  let r = new HTMLRewriter()
    .on('title', { element: (e) => { e.setInnerContent(title); } })
    .on('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', content(m.description))
    .on('meta[property="og:title"], meta[name="twitter:title"]', content(title))
    .on('meta[property="og:url"]', content(canonical))
    .on('link[rel="canonical"]', { element: (e) => { e.setAttribute('href', canonical); } })
    .on('meta[name="robots"]', { element: (e) => { if (m.indexable) e.remove(); } })
    .on('[data-server-content]', { element: (e) => { e.setInnerContent(m.body, { html: true }); } });
  if (image) r = r.on('meta[property="og:image"]', content(image)).on('meta[property^="og:image:"]', { element: (e) => { e.remove(); } });
  if (m.jsonLd) r = r.on('head', { element: (e) => { e.append(`<script type="application/ld+json">${JSON.stringify(m.jsonLd).replace(/</g, '\\u003c')}</script>`, { html: true }); } });
  return r.transform(base);
}

export async function modelPage(ctx: Ctx, id: string): Promise<Response> {
  let row: Row | null = null;
  try { row = await readable(ctx, id); } catch (e) { if (!(e instanceof HttpError)) throw e; }
  if (!row || !canRead(row, ctx)) return shell(ctx, '/models/view/', null);
  const isPublic = visibility(row) === 'public';
  const description = row.description.replace(/\s+/g, ' ').slice(0, 140);
  return shell(ctx, '/models/view/', {
    title: row.title, description, indexable: isPublic, image: isPublic && row.cover ? `/api/models/${id}/images/${row.cover}` : undefined,
    body: `<h1>${escapeHtml(row.title)}</h1><p>${escapeHtml(row.description).replace(/\n/g, '<br>')}</p>`,
    jsonLd: isPublic ? { '@context': 'https://schema.org', '@type': '3DModel', name: row.title, description, license: row.license, creator: { '@type': 'Person', name: row.creator_name ?? row.handle }, datePublished: new Date(row.created_at).toISOString() } : undefined,
  });
}
export async function creatorPage(ctx: Ctx, handle: string): Promise<Response> {
  const c = await getCreator(ctx.env, handle, ctx.user);
  return shell(ctx, '/creators/view/', c && {
    title: `${c.name}（@${c.handle}）的 3D 模型`, description: c.bio || `${c.name} 分享的 ${c.models} 個 3D 列印模型。`, indexable: c.models > 0,
    body: `<h1>${escapeHtml(c.name)}</h1><p>${escapeHtml(c.bio)}</p>`,
  });
}
export async function modelSitemap(ctx: Ctx): Promise<Response> {
  const rows = await ctx.env.DB.prepare("SELECT m.id, m.updated_at FROM models m JOIN model_publications p ON p.model_id = m.id WHERE m.status = 'ready' AND p.requested_public = 1 AND p.status = 'approved' ORDER BY m.created_at DESC LIMIT 5000").all<{ id: string; updated_at: number }>();
  const urls = rows.results.map((r) => `<url><loc>${ctx.url.origin}/models/${r.id}/</loc><lastmod>${new Date(r.updated_at).toISOString()}</lastmod></url>`).join('');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
