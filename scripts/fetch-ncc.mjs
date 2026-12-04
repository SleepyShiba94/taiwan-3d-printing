#!/usr/bin/env node
// Product-level regulatory facts for printer brands: NCC approvals of radio-equipped models (Wi-Fi/Bluetooth/NFC).
// Source: data.gov.tw dataset 5996 (國家通訊傳播委員會「電信設備審驗合格清單」), resolved via the dataset API.
// Brands are matched by the exact NCC brand labels configured in printer-brands.yaml (`ncc_brands`).
// Writes src/data/generated/ncc.json. On download failure the previous file is kept (exit 1 only when none exists).
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import YAML from 'yaml';
import { fetchWithRetry } from './lib/http.mjs';
import { parseCsv, taipeiToday } from './lib/courses.mjs';
import { selectApprovals } from './lib/ncc.mjs';
import { assertPlausibleCount, readPrevious } from './lib/guards.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'src/data/generated/ncc.json');
export const DATASET = { url: 'https://data.gov.tw/dataset/5996', title: '電信設備審驗合格清單', publisher: '國家通訊傳播委員會' };

async function download() {
  const meta = await (await fetchWithRetry('https://data.gov.tw/api/v2/rest/dataset/5996')).json();
  const dist = meta?.result?.distribution?.find((d) => /csv/i.test(d.resourceFormat ?? ''));
  if (!dist?.resourceDownloadUrl) throw new Error('no CSV distribution for dataset 5996');
  const rows = parseCsv(await (await fetchWithRetry(dist.resourceDownloadUrl, { timeoutMs: 300_000 })).text());
  if (rows.length < 50_000) throw new Error(`NCC list suspiciously small (${rows.length})`);
  if (!('廠牌' in rows[0] && '申請廠商' in rows[0])) throw new Error('NCC list columns changed');
  return { rows, modified: meta.result.modifiedDate ?? null };
}

async function main() {
  const today = taipeiToday();
  const brands = YAML.parse(await readFile(path.join(root, 'src/data/printer-brands.yaml'), 'utf8'));
  const labels = new Map(brands.filter((b) => b.ncc_brands?.length).map((b) => [b.id, b.ncc_brands]));
  const previous = await readPrevious(OUT, null);

  let data;
  try {
    data = await download();
  } catch (err) {
    if (!previous) throw err;
    console.log(`::warning::NCC list unavailable (${err.message}); keeping data from ${previous.accessed}.`);
    return;
  }
  const approvals = selectApprovals(data.rows, labels);
  const counts = Object.fromEntries([...labels.keys()].map((id) => [id, approvals.filter((a) => a.brand_id === id).length]));
  console.log(`${data.rows.length} NCC rows; matched ${approvals.length}:`, counts);
  // The NCC list only grows; a sharp drop for the brands still configured means labels or columns changed upstream.
  // Removing a brand from printer-brands.yaml is not a drop. Set NCC_ALLOW_DROP=1 for an intended narrowing of labels.
  const before = (previous?.approvals ?? []).filter((a) => labels.has(a.brand_id)).length;
  if (process.env.NCC_ALLOW_DROP !== '1') assertPlausibleCount('NCC approvals', before, approvals.length, { maxDrop: 0.2 });

  const output = { accessed: today, dataset: { ...DATASET, modified: data.modified, rows: data.rows.length }, approvals };
  // Ignore dates and the total row count: only a change in matched approvals is worth a commit.
  const strip = (o) => JSON.stringify(o, (k, v) => (k === 'accessed' || k === 'modified' || k === 'rows' ? undefined : v));
  if (previous && strip(previous) === strip(output)) {
    console.log('No NCC changes.');
    return;
  }
  await writeFile(OUT, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${path.relative(root, OUT)}.`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`fetch-ncc failed: ${err.message}`);
    process.exit(1);
  });
}
