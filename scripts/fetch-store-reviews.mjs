#!/usr/bin/env node
// Reads customer reviews that filament stores publish on their own pages. No login, no blocked paths, one request at a time per host.
// Full texts and hashed reviewer keys go to .cache/reviews/<source>.jsonl (never committed). scripts/build-reviews.mjs turns them into short Chinese entries.
// Usage: node scripts/fetch-store-reviews.mjs [--only id,id] [--minutes 20] [--gap 1000]
import { createHash } from 'node:crypto';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import YAML from 'yaml';
import { politeWait, robotsAllows, USER_AGENT } from './lib/http.mjs';

const args = process.argv.slice(2); const opt = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const only = opt('--only', '')?.split(',').filter(Boolean); const until = Date.now() + Number(opt('--minutes', 20)) * 60e3; const gap = Number(opt('--gap', 1000));
const dir = '.cache/reviews'; await mkdir(dir, { recursive: true });
const LINE_CAP = 150; // enough for a balanced picture of one product line; keeps traffic low
const robots = new Map();
export const plain = (s) => String(s ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;|&#8217;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&\w+;/g, ' ').replace(/\s+/g, ' ').trim();
const who = (name, brand) => createHash('sha256').update(`${String(name).trim().toLowerCase()}|${brand}`).digest('hex').slice(0, 16);

async function get(url, json = false) {
  const u = new URL(url);
  if (!robots.has(u.origin)) robots.set(u.origin, await fetch(`${u.origin}/robots.txt`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.text() : '')).catch(() => ''));
  if (!robotsAllows(robots.get(u.origin), u.pathname + u.search)) throw new Error(`robots disallow ${u.pathname}`);
  for (let i = 0; ; i += 1) {
    await politeWait(u.host, gap);
    const res = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(30000) }).catch((e) => ({ ok: false, status: e.message }));
    if (res.ok) return json ? { data: await res.json(), headers: res.headers } : res.text();
    if (res.status === 404) return null;
    if (![429, 503].includes(res.status) && typeof res.status === 'number' || i >= 2) throw new Error(`HTTP ${res.status}`);
    await new Promise((r) => setTimeout(r, 15000 * (i + 1)));
  }
}
const isFilament = (t) => /filament|\b[eh]?PLA(?![a-z])|PETG|PCTG|\b[eh]?ABS(?![a-z])|\bASA(?![a-z])|\bTPU|\bTPE|nylon|\bPA\d|\bHIPS|\bPVA|\bPVB|線材|耗材/i.test(t) && !/dryer|storage|spool holder|nozzle|hotend|sample ?box|gift|mystery|3D Printer$|resin|subscription|樹脂|烘乾/i.test(t);
/** "Polymaker PolyTerra PLA Charcoal Black" -> "PolyTerra PLA": keeps everything up to the material and its grade, drops the colour. */
export function productLine(title, brand = '') {
  let t = plain(title).replace(/[®™]/g, '').replace(/,.*$/, '').replace(/\b(1\.75|2\.85)\s*mm\b.*$/i, '').trim();
  if (brand && t.toLowerCase().startsWith(brand.toLowerCase())) t = t.slice(brand.length).trim();
  const m = t.match(/^(.*?\b(?:PLA|PETG|PCTG|PET|ABS|ASA|TPU|TPE|TPC|PC|PA\d*|Nylon|HIPS|PVA|PVB|PP|PEBA|PHA|Wood|Filament|ngen)\b(?:\s*[+\-]\s*(?:CF|GF|S|HF|Plus|Pro|\d*D?)?)?\+?(?:\s*(?:Pro|Plus|Basic|Matte?|Silk\+?|HS|HF|High[- ]Speed|Rapid|Galaxy|Glow|Marble|Wood|Tough\+?|Premium|Ecoline|Easy|Speed|Translucent|CF|GF|CF\d+|GF\d+|\d{2}[AD]|\d\.\d|V\d|Lite|Max|Refill|Recycled|LW|Meta|Metal|Sparkle|Rainbow|Dual|Tri))*)/i);
  return (m ? m[1] : t).replace(/\s+/g, ' ').replace(/[-–\s]+$/, '').slice(0, 60).trim();
}
export const materialOf = (t) => (/PCTG/i.test(t) ? 'PCTG' : /PETG/i.test(t) ? (/GF|glass/i.test(t) ? 'PETG-GF' : /CF|carbon/i.test(t) ? 'PETG-CF' : 'PETG') : /\bPLA\b.*(CF|carbon)|\bPLA-CF/i.test(t) ? 'PLA-CF' : /PLA\s?\+|PLA (Pro|Plus|Max|Tough)|Tough PLA/i.test(t) ? 'PLA+' : /PLA/i.test(t) ? 'PLA' : /ASA/i.test(t) ? 'ASA' : /ABS/i.test(t) ? 'ABS' : /TPU|TPE|flex|PEBA/i.test(t) ? 'TPU' : /nylon|\bPA\d*\b/i.test(t) ? 'PA' : /\bPC\b|polycarb/i.test(t) ? 'PC' : /HIPS/i.test(t) ? 'HIPS' : /PV[AB]/i.test(t) ? 'PVA/PVB' : null);

const providers = {
  async* jake(s, state, seen) {
    const list = (await get(`https://${s.site}/sitemap-p.xml`)).match(/https:\/\/[^<\s]+/g).filter((l) => l.split('/').length === 5 && isFilament(l.split('/').pop().replaceAll('-', ' ')) && !/^(revell|vallejo|silhouette|the-army-painter|bondtech|nice-essentials|e3d)$/.test(l.split('/')[3]));
    const by = Map.groupBy(list, (l) => l.split('/')[3]); const order = []; // round-robin over brands so a partial run is still balanced
    for (let i = 0; order.length < list.length; i += 1) for (const l of by.values()) if (l[i]) order.push(l[i]);
    // Best sellers first (each brand's own listing page is sorted that way): they carry most of the reviews.
    const best = []; const wanted = new Set(list); const pages = [];
    for (const b of by.keys()) { const html = (await get(`https://${s.site}/${b}`).catch(() => null)) ?? ''; pages.push([...new Set([...html.matchAll(/href="(\/[a-z0-9-]+\/[a-z0-9-]+)"/g)].map((m) => `https://${s.site}${m[1]}`))].filter((u) => wanted.has(u))); }
    for (let i = 0; i < 60; i += 1) for (const p of pages) if (p[i]) best.push(p[i]);
    const rank = new Map([...new Set([...best, ...order])].map((u, i) => [u, i]));
    for (const url of [...rank.keys()].sort((a, b) => (state[a] ?? '').localeCompare(state[b] ?? ''))) {
      const [, , , slug, product] = url.split('/'); const base = `https://${s.site}/reviews/${slug}/${product}`; let html = await get(base); state[url] = new Date().toISOString().slice(0, 10);
      if (!html) continue;
      const title = plain(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? product.replaceAll('-', ' ')).replace(/^.*?reviews? (?:written )?(?:for|of)\s*:?\s*/i, '').replace(/\s*(customer )?reviews?$/i, '');
      const langs = [...html.matchAll(/<option value="([a-z]{2})"[^>]*>[^<]*\((\d+) review/g)].map((m) => [m[1], +m[2]]).filter(([l]) => ['en', 'de', 'fr', 'it', 'es', 'nl'].includes(l));
      for (const [lang, n] of langs) for (let p = 1; p <= Math.min(Math.ceil(n / 10), 5); p += 1) {
        const page = await get(`${base}?reviewLang=${lang}&filterByValue=-&orderby=rating-down&rating_page=${p}`); if (!page) break;
        for (const b of page.split('<li id="js-review').slice(1)) {
          const g = (re) => plain(b.match(re)?.[1]); const d = Date.parse(g(/class="dateline">([^<]*)/));
          yield { rid: b.match(/^\d+/)[0], slug, product: title, url, lang, rating: +g(/rating-stars rating="([\d.]+)/), verified: /at__vbuyer/.test(b), date: d ? new Date(d + 43200e3).toISOString().slice(0, 10) : undefined, head: g(/comment-box__title[^>]*>([\s\S]*?)<\/h3>/), text: g(/class="comment">([\s\S]*?)<\/p>/), name: g(/author-name">([\s\S]*?)<\/strong>/) };
        }
        if (seen.full(slug, title)) break;
      }
    }
  },
  async* judgeme(s, state) {
    const products = [];
    for (let p = 1; p < 6; p += 1) { const r = await get(`https://${s.site}/products.json?limit=250&page=${p}`, true); products.push(...r.data.products); if (r.data.products.length < 250) break; }
    for (const p of products.filter((x) => isFilament(x.title)).sort((a, b) => (state[a.id] ?? '').localeCompare(state[b.id] ?? ''))) {
      state[p.id] = new Date().toISOString().slice(0, 10);
      for (let page = 1; page < 9; page += 1) {
        const r = await get(`https://judge.me/reviews/reviews_for_widget?url=${s.shop}&shop_domain=${s.shop}&platform=shopify&page=${page}&per_page=30&product_id=${p.id}&sort_by=rating&sort_dir=asc`, true); const list = r?.data.reviews ?? [];
        for (const v of list) yield { rid: v.uuid ?? v.id, vendor: p.vendor, product: v.product_title || p.title, url: `https://${s.site}/products/${p.handle}`, rating: v.rating, verified: Boolean(v.verified_buyer), date: String(v.created_at ?? '').slice(0, 10) || undefined, head: plain(v.title), text: plain(v.body_html ?? v.body), name: v.reviewer_name };
        if (list.length < 30) break;
      }
    }
  },
  async* yotpo(s) {
    for (let page = 1; page < 40; page += 1) {
      const r = await get(`https://api-cdn.yotpo.com/v1/widget/${s.key}/reviews?per_page=100&page=${page}`, true); const x = r?.data.response; if (!x?.reviews?.length) break;
      const names = { ...x.grouping_data }; for (const q of x.products ?? []) names[q.id] = { product_name: q.name, product_url: q.product_link };
      for (const v of x.reviews) { const q = names[v.product_id] ?? names[v.domain_key] ?? {}; if (q.product_name && isFilament(q.product_name)) yield { rid: v.id, product: q.product_name, url: q.product_url ?? `https://${s.site}/`, rating: v.score, verified: Boolean(v.verified_buyer), date: v.created_at?.slice(0, 10), head: plain(v.title), text: plain(v.content), name: v.user?.display_name }; }
    }
  },
  async* woo(s) {
    for (let page = 1; page < 20; page += 1) {
      const r = await get(`https://${s.site}/wp-json/wc/store/v1/products/reviews?per_page=100&page=${page}`, true); const list = r?.data ?? [];
      for (const v of list) if (isFilament(v.product_name)) yield { rid: v.id, product: plain(v.product_name), url: v.product_permalink, rating: v.rating, verified: Boolean(v.verified), date: v.date_created?.slice(0, 10), head: '', text: plain(v.review), name: v.reviewer };
      if (list.length < 100) break;
    }
  },
};

const isMain = process.argv[1]?.endsWith('fetch-store-reviews.mjs');
if (isMain) {
  const sources = YAML.parse(await readFile('src/data/review-sources.yaml', 'utf8')).filter((s) => !only.length || only.includes(s.id)); const report = {};
  // Judge.me sources share one host, so they run one after another; other hosts run side by side.
  const groups = Object.values(Object.groupBy(sources, (s) => (s.provider === 'judgeme' ? 'judgeme' : s.provider === 'yotpo' ? 'yotpo' : s.id)));
  await Promise.all(groups.map(async (group) => {
    for (const s of group) {
      const file = `${dir}/${s.id}.jsonl`; const stateFile = `${dir}/${s.id}.state.json`;
      const old = (await readFile(file, 'utf8').catch(() => '')).split('\n').filter(Boolean).map((l) => JSON.parse(l)); const ids = new Set(old.map((r) => String(r.rid))); const state = JSON.parse(await readFile(stateFile, 'utf8').catch(() => '{}'));
      const perLine = new Map(); const key = (b, t) => `${b}|${productLine(t).toLowerCase()}`; for (const r of old) perLine.set(key(r.slug ?? '', r.product), (perLine.get(key(r.slug ?? '', r.product)) ?? 0) + 1);
      let added = 0; let error = '';
      try {
        for await (const r of providers[s.provider](s, state, { full: (b, t) => (perLine.get(key(b, t)) ?? 0) >= LINE_CAP })) {
          if (Date.now() > until) { error = 'time limit reached; the next run continues'; break; }
          if (ids.has(String(r.rid)) || !r.rating) continue; ids.add(String(r.rid));
          const { name, ...rest } = r; await appendFile(file, `${JSON.stringify({ ...rest, who: who(name, s.id), fetched: new Date().toISOString().slice(0, 10) })}\n`);
          perLine.set(key(r.slug ?? '', r.product), (perLine.get(key(r.slug ?? '', r.product)) ?? 0) + 1); added += 1;
          if (added % 50 === 0) await writeFile(stateFile, JSON.stringify(state));
        }
      } catch (e) { error = e.message; }
      await writeFile(stateFile, JSON.stringify(state)); report[s.id] = { total: ids.size, added, error }; console.log(s.id, JSON.stringify(report[s.id]));
    }
  }));
  await writeFile(`${dir}/report.json`, JSON.stringify({ date: new Date().toISOString().slice(0, 10), sources: report }, null, 1));
}
