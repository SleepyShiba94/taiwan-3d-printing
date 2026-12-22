#!/usr/bin/env node
// One command for all scheduled data maintenance. No AI service and no paid API. GitHub Actions runs it; it also works on any PC.
// Usage: node scripts/update.mjs weekly|monthly [--only step,step]
// Every step is separate: if one fails, or would lose too much data, its files go back to what they were and the others continue.
// Writes: src/data/generated/history.json (what changed, shown on /updates/) and .cache/update-report.md (for the person who maintains the site).
import { execFileSync, spawnSync } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { taipeiToday } from './lib/courses.mjs';
import { fetchWithRetry } from './lib/http.mjs';

const gen = 'src/data/generated'; const read = async (f) => readFile(`${gen}/${f}.json`, 'utf8').catch(() => null);
const node = (...args) => execFileSync(process.execPath, args, { stdio: 'inherit', timeout: 100 * 60e3 });

/** What each data set holds, so that every run can say what was added and removed. */
export const VIEWS = {
  stores: { label: '實體店', list: (d) => d.stores, key: (s) => s.id, name: (s) => `${s.city} ${s.name}${s.branch ? ` ${s.branch}` : ''}` },
  'store-reviews': { label: '買家評價', list: (d) => d.reviews, key: (r) => r.id, name: (r) => `${r.brand_id} ${r.product}（${r.rating} 星）` },
  'filament-db': { label: '線材品牌與產品線', list: (d) => [...d.brands.map((b) => ({ k: b.id, n: b.name })), ...Object.entries(d.lines).flatMap(([b, l]) => l.map((x) => ({ k: `${b}/${x.material}/${x.name}`, n: `${b} ${x.name}` })))], key: (x) => x.k, name: (x) => x.n },
  logos: { label: '官方標誌', list: (d) => Object.entries(d.ids), key: ([id]) => id, name: ([id, h]) => `${id}（${h}）` },
  prices: { label: '價格來源', list: (d) => (Array.isArray(d) ? d : d.items ?? d.prices ?? []), key: (p) => p.source_id ?? p.id ?? p.url, name: (p) => (p.product ? `${p.product}（${p.seller}）` : p.name ?? p.title ?? p.id) },
};
export function diff(view, before, after) {
  const map = (t) => new Map((t ? view.list(JSON.parse(t)) : []).map((x) => [view.key(x), view.name(x)])); const a = map(before); const b = map(after);
  return { before: a.size, total: b.size, added: [...b].filter(([k]) => !a.has(k)).map(([, n]) => n), removed: [...a].filter(([k]) => !b.has(k)).map(([, n]) => n) };
}

async function osm() { // Geofabrik publishes a free daily extract; the public Overpass servers are not meant for whole-country jobs.
  await mkdir('.cache', { recursive: true }); const pbf = '.cache/taiwan.osm.pbf'; const age = await stat(pbf).then((s) => Date.now() - s.mtimeMs, () => Infinity);
  if (age > 5 * 864e5) { const res = await fetchWithRetry('https://download.geofabrik.de/asia/taiwan-latest.osm.pbf', { timeoutMs: 15 * 60e3 }); await pipeline(res.body, createWriteStream(`${pbf}.part`)); if ((await stat(`${pbf}.part`)).size < 50e6) throw new Error('map file too small'); await rename(`${pbf}.part`, pbf); }
  execFileSync(process.env.PYTHON ?? 'python', ['scripts/stores/osm_extract.py', pbf, '.cache/osm.json'], { stdio: 'inherit', timeout: 20 * 60e3, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
}
const python = (...args) => execFileSync(process.env.PYTHON ?? 'python', args, { stdio: 'inherit', timeout: 40 * 60e3, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' } });
/** New logos are shown at once but listed as pictures in the report, so that a person can spot a wrong one in a minute. */
async function logoReport() {
  const l = JSON.parse(await read('logos')); const day = new Date().toISOString().slice(0, 10); const fresh = Object.entries(l.ids).filter(([, h]) => Math.abs(new Date(day) - new Date(l.items[h].accessed)) <= 864e5);
  if (fresh.length) sections.push(`## 這次新增或更新的標誌（${fresh.length}）\n\n看到不對的，把網站加進 \`src/data/logo-sites.yaml\` 的 \`none\`。\n\n${fresh.slice(0, 120).map(([id, h]) => `- ${id}：[${h.replace(/^image:/, '')}](${l.items[h].page})，圖檔 \`public/logos/${l.items[h].file}\``).join('\n')}\n`);
}
const quotes = (f) => () => { const r = spawnSync(process.execPath, ['scripts/verify-quotes.mjs', `src/data/${f}.yaml`], { encoding: 'utf8', timeout: 40 * 60e3 }); if (r.error) throw r.error; sections.push(`## 引文複查：${f}\n\n${r.stdout.split('\n').filter((l) => /^FAIL|checked/.test(l)).map((l) => `- ${l}`).join('\n')}\n`); };
const sections = [];
const STEPS = {
  courses: { label: '政府課程', when: 'weekly', files: ['courses'], run: () => node('scripts/fetch-courses.mjs') },
  prices: { label: '線材價格', when: 'weekly', files: ['prices', 'price-fetch-log'], run: () => node('scripts/fetch-prices.mjs') },
  registry: { label: '公司登記', when: 'weekly', files: ['registry'], run: () => node('scripts/fetch-registry.mjs') },
  ncc: { label: 'NCC 印表機審驗', when: 'weekly', files: ['ncc'], run: () => node('scripts/fetch-ncc.mjs') },
  reviews: { label: '商店買家評價', when: 'weekly', files: ['store-reviews'], run: (m) => { node('scripts/fetch-store-reviews.mjs', '--minutes', m ? '60' : '20', '--gap', '1500'); node('scripts/build-reviews.mjs'); } },
  brands: { label: '線材品牌與產品線', when: 'monthly', files: ['filament-db'], run: () => node('scripts/fetch-filament-db.mjs') },
  map: { label: '地圖店家', when: 'monthly', files: [], run: osm },
  places: { label: '開放地圖店家（Overture）', when: 'monthly', files: [], run: () => python('scripts/stores/open_places.py', 'overture') },
  register: { label: '營業登記店家（財政部）', when: 'monthly', files: [], run: () => python('scripts/stores/open_places.py', 'registry') },
  stores: { label: '實體店', when: 'weekly', files: ['stores'], run: () => node('scripts/build-stores.mjs') },
  logos: { label: '官方標誌', when: 'monthly', files: ['logos'], run: async () => { python('scripts/fetch_logos.py'); node('scripts/build-stores.mjs', '--no-fetch'); await logoReport(); } }, // the second build drops websites found dead or taken over
  guides: { label: '新的疑難排解說明頁', when: 'monthly', files: ['known-pages'], run: async () => { node('scripts/discover.mjs', '--out', '.cache/candidates.md'); sections.push(await readFile('.cache/candidates.md', 'utf8')); } },
  quotes1: { label: '疑難排解來源複查', when: 'monthly', files: [], run: quotes('troubleshooting') },
  quotes2: { label: '替代方案來源複查', when: 'monthly', files: [], run: quotes('substitutes') },
  audit: { label: '失效連結與過期資料', when: 'monthly', files: [], run: async () => { node('scripts/audit.mjs', '--out', '.cache/audit.md'); sections.push(await readFile('.cache/audit.md', 'utf8')); } },
};

async function main() {
  const mode = process.argv[2]; if (!['weekly', 'monthly'].includes(mode)) { console.error('Usage: node scripts/update.mjs weekly|monthly'); process.exit(2); }
  const onlyAt = process.argv.indexOf('--only'); const only = onlyAt > 0 ? process.argv[onlyAt + 1].split(',') : null; await mkdir('.cache', { recursive: true });
  const names = Object.keys(STEPS).filter((n) => (only ? only.includes(n) : mode === 'monthly' || STEPS[n].when === 'weekly')); const date = taipeiToday(); const results = [];
  for (const n of names) {
    const s = STEPS[n]; const before = Object.fromEntries(await Promise.all(s.files.map(async (f) => [f, await read(f)]))); const start = Date.now(); console.log(`\n=== ${s.label}`);
    try { await s.run(mode === 'monthly'); results.push({ n, label: s.label, ok: true, seconds: Math.round((Date.now() - start) / 1000), changes: (await Promise.all(s.files.filter((f) => VIEWS[f]).map(async (f) => ({ f, label: VIEWS[f].label, ...diff(VIEWS[f], before[f], await read(f)) })))) }); } catch (e) {
      for (const [f, t] of Object.entries(before)) if (t !== null) await writeFile(`${gen}/${f}.json`, t); // back to the last good data
      results.push({ n, label: s.label, ok: false, error: String(e.message).split('\n')[0].slice(0, 200), changes: [] }); console.error(`FAILED ${s.label}: ${e.message}`);
    }
  }
  const history = JSON.parse((await read('history')) ?? '[]');
  history.unshift({ date, mode, steps: results.map(({ label, ok }) => ({ label, ok })), changes: results.flatMap((r) => r.changes).filter((c) => c.added.length || c.removed.length).map((c) => ({ label: c.label, total: c.total, added: c.added.length, removed: c.removed.length, examples: c.added.slice(0, 5) })) });
  await writeFile(`${gen}/history.json`, `${JSON.stringify(history.slice(0, 120), null, 1)}\n`);
  const low = await read('store-reviews'); const hand = low ? JSON.parse(low).reviews.filter((r) => r.rating <= 3 && !r.written && r.accessed === date).slice(0, 40) : [];
  const list = (title, items) => (items.length ? [`<details><summary>${title}（${items.length}）</summary>`, '', ...items.slice(0, 80).map((x) => `- ${x}`), ...(items.length > 80 ? [`- …另有 ${items.length - 80} 筆`] : []), '', '</details>', ''] : []);
  const report = [`# 資料更新報告（${date}，${mode === 'weekly' ? '每週' : '每月'}）`, '', '| 項目 | 結果 | 更新前 | 更新後 | 新增 | 移除 |', '|---|---|---:|---:|---:|---:|',
    ...results.map((r) => { const c = r.changes[0]; return `| ${r.label} | ${r.ok ? '完成' : `失敗，保留舊資料：${r.error}`} | ${c?.before ?? ''} | ${c?.total ?? ''} | ${c?.added.length ?? ''} | ${c?.removed.length ?? ''} |`; }), '',
    ...results.flatMap((r) => r.changes.flatMap((c) => [...list(`${c.label}：新增`, c.added), ...list(`${c.label}：移除（店家可能停業，請抽查）`, c.removed)])),
    ...(hand.length ? ['## 建議人工改寫的新低星評價', '', '摘要由固定規則產生；讀過原文後可在 `src/data/review-notes.yaml` 寫上自己的摘要。', '', ...hand.map((r) => `- [ ] \`${r.id}\` ${r.product}（${r.rating} 星）${r.url}`), ''] : []), ...sections].join('\n');
  await writeFile('.cache/update-report.md', report.slice(0, 60_000)); console.log(`\n${report.slice(0, 2500)}`);
  if (results.some((r) => !r.ok)) process.exitCode = 1; // the workflow still commits the good parts, then ends red
}
if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === (await import('node:path')).resolve(process.argv[1]).toLowerCase()) await main();
