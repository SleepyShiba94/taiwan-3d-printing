#!/usr/bin/env node
// Data health audit: checks every source URL and flags stale entries.
// Usage: node scripts/audit.mjs [--out report.md] [--stale-days 180]
// Always exits 0: it reports problems, it does not fail CI.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import YAML from 'yaml';
import { USER_AGENT } from './lib/http.mjs';
import { taipeiToday } from './lib/courses.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(root, 'src/data');
const args = process.argv.slice(2);
const argValue = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const outPath = argValue('--out', null);
const staleDays = Number(argValue('--stale-days', 180));
// Manual price snapshots (src/data/part-listings.yaml) have no weekly job behind them: re-check them about every four months.
const snapshotStaleDays = Number(argValue('--snapshot-stale-days', 120));

/** Walks any value and collects { url, where } for objects that look like sources or have a url field. */
export function collectUrls(value, where, acc = []) {
  if (Array.isArray(value)) value.forEach((v, i) => collectUrls(v, `${where}[${i}]`, acc));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if ((k === 'url' || k === 'website' || k === 'data_url') && typeof v === 'string' && /^https?:\/\//.test(v)) acc.push({ url: v, where });
      else collectUrls(v, `${where}.${k}`, acc);
    }
  }
  return acc;
}

export function classify(status, error) {
  if (error) return 'failed';
  if (status >= 200 && status < 300) return 'ok';
  if (status >= 300 && status < 400) return 'redirect';
  if (status === 403 || status === 406 || status === 429) return 'blocked';
  return 'client-error';
}

async function check(url) {
  const opts = { headers: { 'user-agent': USER_AGENT }, redirect: 'follow', signal: AbortSignal.timeout(15_000) };
  try {
    let res = await fetch(url, { ...opts, method: 'HEAD' });
    if (!res.ok) {
      res = await fetch(url, { ...opts, method: 'GET', signal: AbortSignal.timeout(15_000) });
    }
    return { status: res.status, kind: classify(res.status), redirected: res.redirected };
  } catch (err) {
    return { status: 0, kind: classify(0, err), error: err.name === 'TimeoutError' ? 'timeout' : err.message };
  }
}

const GCIS = 'https://data.gcis.nat.gov.tw/od/data/api/5F64D864-61CB-4D0D-8AD9-492047CC1EA6';

/** Collects { no, name, where } for Taiwan company registry ids (8-digit 統一編號) in the data. */
export function collectRegistryIds(datasets) {
  const out = [];
  for (const { file, data } of datasets) {
    if (!Array.isArray(data)) continue;
    for (const entry of data) {
      const v = entry?.company?.value;
      if (v?.registry_id && /^\d{8}$/.test(v.registry_id)) out.push({ no: v.registry_id, name: v.legal_name, where: `${file} · ${entry.id}` });
    }
  }
  return out;
}

async function checkRegistry({ no, name }) {
  try {
    const url = `${GCIS}?$format=json&$filter=Business_Accounting_NO%20eq%20${no}&$skip=0&$top=1`;
    const res = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(20_000) });
    const rows = res.ok ? await res.json().catch(() => null) : null;
    if (!Array.isArray(rows) || !rows.length) return { ok: false, detail: '查無登記資料（可能為商號或 API 暫時無法使用）' };
    const r = rows[0];
    const problems = [];
    if (r.Company_Status_Desc !== '核准設立') problems.push(`狀態：${r.Company_Status_Desc}`);
    if (r.Company_Name !== name) problems.push(`登記名稱已變更為「${r.Company_Name}」`);
    return { ok: problems.length === 0, detail: problems.join('；') || '核准設立' };
  } catch (err) {
    return { ok: false, detail: `查詢失敗：${err.message}` };
  }
}

async function pool(items, size, fn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  }));
  return results;
}

async function loadData() {
  const files = [];
  for (const f of await readdir(dataDir)) if (/\.ya?ml$/.test(f)) files.push(path.join(dataDir, f));
  for (const f of await readdir(path.join(dataDir, 'generated'))) if (f.endsWith('.json') && !f.includes('log')) files.push(path.join(dataDir, 'generated', f));
  const out = [];
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    const data = file.endsWith('.json') ? JSON.parse(text) : YAML.parse(text);
    out.push({ file: path.relative(root, file).replaceAll('\\', '/'), data: data ?? [] });
  }
  return out;
}

async function main() {
  const today = taipeiToday();
  const datasets = await loadData();
  // Machine-collected lists are re-read by their own jobs; here only the shops' own websites are worth a check.
  const refs = datasets.flatMap(({ file, data }) => {
    if (/store-reviews|filament-db|history|known-pages/.test(file)) return [];
    if (file.endsWith('generated/stores.json')) return data.stores.filter((s) => s.website && !s.chain).map((s) => ({ url: s.website, where: `${file} · ${s.city} ${s.name}` }));
    return collectUrls(data, file);
  });
  const byUrl = new Map();
  for (const r of refs) {
    if (!byUrl.has(r.url)) byUrl.set(r.url, []);
    byUrl.get(r.url).push(r.where);
  }
  const urls = [...byUrl.keys()];
  const results = await pool(urls, 8, async (url) => ({ url, ...(await check(url)) }));

  const registry = collectRegistryIds(datasets);
  const registryResults = await pool(registry, 2, async (r) => ({ ...r, ...(await checkRegistry(r)) }));
  const registryProblems = registryResults.filter((r) => !r.ok);

  const stale = [];
  for (const { file, data } of datasets) {
    if (!Array.isArray(data)) continue;
    for (const entry of data) {
      const manualSnapshot = file.endsWith('part-listings.yaml') && entry?.captured_at;
      const help = file.endsWith('troubleshooting.yaml') ? entry?.steps?.[0]?.source?.accessed : file.endsWith('substitutes.yaml') ? entry?.options?.[0]?.sources?.[0]?.accessed : null;
      const date = entry?.last_verified ?? (manualSnapshot ? entry.captured_at : help);
      if (!date) continue;
      const age = (Date.parse(today) - Date.parse(date)) / 86_400_000;
      const limit = manualSnapshot && !entry.last_verified ? snapshotStaleDays : staleDays;
      if (age > limit) stale.push({ file, id: entry.id ?? `${entry.item ?? ''} ${entry.seller ?? entry.name ?? ''}`.trim(), last_verified: date, age: Math.round(age) });
    }
  }

  const count = (k) => results.filter((r) => r.kind === k).length;
  const problems = results.filter((r) => r.kind === 'client-error' || r.kind === 'failed');
  const blocked = results.filter((r) => r.kind === 'blocked');
  const lines = [
    `# 資料健檢報告（${today}）`,
    '',
    `- 檢查來源網址：${urls.length} 個（共 ${refs.length} 次引用）`,
    `- 正常：${count('ok')}；重新導向：${count('redirect')}；拒絕自動存取（403/406/429，需人工確認）：${count('blocked')}；錯誤：${count('client-error')}；連線失敗：${count('failed')}`,
    `- 待重新查證的資料：${stale.length} 筆（last_verified 超過 ${staleDays} 天，或零件人工查價超過 ${snapshotStaleDays} 天）`,
    `- 台灣公司登記檢查（經濟部商工行政資料開放平臺）：${registry.length} 家，異常 ${registryProblems.length} 家`,
    '',
    '## 需要處理的連結（4xx 或連線失敗）',
    '',
    '這份檢查在國外主機執行，有些台灣網站會擋。2026-12-24 抽查，約一半其實從台灣打得開，移除前請先自己開一次。確認失效的店家網站，把網域加進 `src/data/logo-sites.yaml` 的 `wrong_site`。',
    '',
    ...(problems.length
      ? problems.map((r) => `- [ ] ${r.url} — ${r.error ?? `HTTP ${r.status}`}（${byUrl.get(r.url).slice(0, 3).join('、')}）`)
      : ['無']),
    '',
    '## 拒絕自動存取（請人工開啟確認）',
    '',
    ...(blocked.length ? blocked.map((r) => `- ${r.url} — HTTP ${r.status}`) : ['無']),
    '',
    '## 公司登記異常（停業、解散、更名或查無資料）',
    '',
    ...(registryProblems.length ? registryProblems.map((r) => `- [ ] ${r.name}（${r.no}）— ${r.detail}（${r.where}）`) : ['無']),
    '',
    `## 待重新查證（last_verified 超過 ${staleDays} 天；零件人工查價超過 ${snapshotStaleDays} 天）`,
    '',
    ...(stale.length ? stale.map((s) => `- [ ] ${s.file} · ${s.id} — ${s.last_verified}（${s.age} 天）`) : ['無']),
    '',
  ];
  const report = lines.join('\n');
  console.log(report);
  if (outPath) await writeFile(outPath, report, 'utf8');
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error(`audit failed: ${err.message}`);
    process.exit(1);
  });
}
