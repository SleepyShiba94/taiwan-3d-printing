#!/usr/bin/env node
// Turns the GitHub Pages build into forwarding pages once the full site lives elsewhere, so old links and bookmarks keep working.
//   node scripts/redirects.mjs https://new-site.example [folder]
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const target = new URL(process.argv[2] ?? '').origin;
const dist = path.resolve(process.argv[3] ?? 'dist');
let n = 0;
for (const e of await readdir(dist, { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || !e.name.endsWith('.html')) continue;
  const file = path.join(e.parentPath, e.name);
  const rel = path.relative(dist, file).replaceAll('\\', '/');
  const url = target + '/' + (rel === '404.html' ? '' : rel.replace(/index\.html$/, ''));
  const title = (await readFile(file, 'utf8')).match(/<title>([^<]*)<\/title>/)?.[1] ?? '台灣 3D 列印資訊網';
  await writeFile(file, `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><link rel="canonical" href="${url}"><script>location.replace(${JSON.stringify(url)}+location.search+location.hash)</script><meta http-equiv="refresh" content="1;url=${url}"></head><body><p>網站已搬到新網址：<a href="${url}">${url}</a></p></body></html>\n`);
  n += 1;
}
console.log(`${n} pages now forward to ${target}`);
