#!/usr/bin/env node
// Finds NEW help pages on the official guides this site already cites, so a person can decide whether to add a troubleshooting entry or a substitute.
// It only reads public sitemaps and keeps the list of known pages in src/data/generated/known-pages.json. Nothing found here is published by itself.
// Usage: node scripts/discover.mjs [--out candidates.md]
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { fetchWithRetry } from './lib/http.mjs';

const file = 'src/data/generated/known-pages.json'; const outAt = process.argv.indexOf('--out');
const GUIDES = [
  ['Prusa 說明中心', 'https://help.prusa3d.com/sitemap.xml', /prusa3d\.com\/article\/[^/]+$/],
  ['Bambu Lab Wiki', 'https://wiki.bambulab.com/sitemap.xml', /\/en\/.*(?:troubleshoot|filament-acc|knowledge-sharing|maintenance)/],
  ['Polymaker Wiki', 'https://wiki.polymaker.com/sitemap.xml', /printing-tips|polymaker-products/],
  ['Anycubic Wiki', 'https://wiki.anycubic.com/sitemap.xml', /\/en\/.*(?:troubleshoot|maintenance)/],
];
async function pages(url, depth = 0) {
  const buf = Buffer.from(await (await fetchWithRetry(url, { timeoutMs: 40_000 })).arrayBuffer()); const xml = buf[0] === 0x1f ? gunzipSync(buf).toString() : buf.toString();
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1].replaceAll('&amp;', '&'));
  if (!/<sitemapindex/i.test(xml) || depth > 1) return locs;
  const all = []; for (const l of locs.filter((x) => !/\/(?:cs|de|es|fr|it|ja|pl|ko|zh|pt)[-/.]/.test(x)).slice(0, 12)) all.push(...await pages(l, depth + 1)); return all;
}
const known = JSON.parse(await readFile(file, 'utf8').catch(() => '{}')); const lines = []; let failed = 0; let found = 0;
for (const [name, url, want] of GUIDES) {
  try {
    const list = [...new Set((await pages(url)).filter((u) => want.test(u)))].sort(); if (list.length < 5) throw new Error(`只讀到 ${list.length} 頁`);
    const before = new Set(known[name] ?? []); const fresh = before.size ? list.filter((u) => !before.has(u)) : [];
    lines.push(`### ${name}：${list.length} 頁${before.size ? `，新增 ${fresh.length} 頁` : '（第一次建立清單）'}`, ...fresh.slice(0, 40).map((u) => `- [ ] ${u}`), ''); found += fresh.length;
    known[name] = list;
  } catch (e) { failed += 1; lines.push(`### ${name}：讀取失敗（${e.message}），沿用上次清單`, ''); }
}
await writeFile(file, `${JSON.stringify(known, null, 0).replaceAll('","', '",\n"')}\n`);
const report = [`## 可以考慮新增的說明頁（${found} 頁，請人工判斷）`, '', ...lines].join('\n');
if (outAt > 0) await writeFile(process.argv[outAt + 1], report); console.log(report.slice(0, 3000)); if (failed === GUIDES.length) process.exit(1);
