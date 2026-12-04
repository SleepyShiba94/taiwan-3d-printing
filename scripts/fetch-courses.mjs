#!/usr/bin/env node
// Fetches Ministry of Labor open-data training courses and keeps 3D printing / modeling / scanning ones.
// Writes src/data/generated/courses.json. On any fetch failure: exits non-zero and leaves the file untouched.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { parseCsv, sortCourses, taipeiToday, toCourse } from './lib/courses.mjs';
import { fetchWithRetry } from './lib/http.mjs';
import { assertPlausibleCount, readPrevious } from './lib/guards.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'src/data/generated/courses.json');

const DATASETS = [
  {
    kind: 'industry',
    url: 'https://apiservice.mol.gov.tw/OdService/download/A17000000J-030190-RVq',
    format: 'csv',
    source: {
      url: 'https://data.gov.tw/dataset/59296',
      title: '產業人才投資方案課程（勞動部勞動力發展署開放資料）',
      publisher: '勞動部勞動力發展署',
    },
    // Course detail pages use per-session hashed URLs, so we link to the official search page.
    courseUrl: 'https://ojt.wda.gov.tw/ClassSearch',
  },
  {
    kind: 'branch',
    url: 'https://apiservice.mol.gov.tw/OdService/download/A17000000J-020009-ZAc',
    format: 'json',
    source: {
      url: 'https://data.gov.tw/dataset/6614',
      title: '勞動部勞動力發展署所屬分署自辦在職訓練課程資訊（開放資料）',
      publisher: '勞動部勞動力發展署',
    },
    courseUrl: 'https://course.taiwanjobs.gov.tw/course/search-map',
  },
];

async function download(url) {
  return (await fetchWithRetry(url)).text();
}

async function main() {
  const today = taipeiToday();
  const all = [];
  for (const ds of DATASETS) {
    const text = await download(ds.url);
    const rows = ds.format === 'csv' ? parseCsv(text) : JSON.parse(text.replace(/^﻿/, ''));
    if (!Array.isArray(rows) || rows.length === 0) throw new Error(`Dataset ${ds.url} returned no rows`);
    const source = { ...ds.source, accessed: today };
    const kept = rows.map((r) => toCourse(r, ds.kind, { today, source, url: ds.courseUrl })).filter(Boolean);
    console.log(`${ds.source.url}: ${rows.length} rows, ${kept.length} relevant`);
    all.push(...kept);
  }
  const unique = [...new Map(all.map((c) => [c.id, c])).values()];
  const next = sortCourses(unique);

  // Keep the previous accessed date when nothing else changed, so unchanged data yields no git diff.
  const prev = await readPrevious(OUT, []);
  // Zero relevant courses while some previous course is still running or upcoming almost always means the upstream
  // columns or wording changed. Zero after every previous course has ended can be a genuinely quiet season.
  const stillCurrent = prev.filter((c) => c.end >= today).length;
  assertPlausibleCount('courses', stillCurrent, next.length);
  const strip = (list) => JSON.stringify(list.map(({ source, ...rest }) => rest));
  if (prev.length && strip(prev) === strip(next)) {
    console.log(`No course changes (${next.length} courses).`);
    return;
  }
  await writeFile(OUT, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
  const byTopic = next.reduce((acc, c) => ({ ...acc, [c.topic]: (acc[c.topic] ?? 0) + 1 }), {});
  console.log(`Wrote ${next.length} courses`, byTopic);
}

main().catch((err) => {
  console.error(`fetch-courses failed: ${err.message}`);
  process.exit(1);
});
