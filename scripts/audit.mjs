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
  if (status === 403 || status === 429) return 'blocked';
  return 'client-error';
}

async function check(url) {
  const opts = { headers: { 'user-agent': USER_AGENT }, redirect: 'follow', signal: AbortSignal.timeout(15_000) };
  try {
    let res = await fetch(url, { ...opts, method: 'HEAD' });
    if (res.status === 405 || res.status === 404 || res.status === 403 || res.status === 501) {
      res = await fetch(url, { ...opts, method: 'GET', signal: AbortSignal.timeout(15_000) });
    }
    return { status: res.status, kind: classify(res.status), redirected: res.redirected };
  } catch (err) {
    return { status: 0, kind: classify(0, err), error: err.name === 'TimeoutError' ? 'timeout' : err.message };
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
  const refs = datasets.flatMap(({ file, data }) => collectUrls(data, file));
  const byUrl = new Map();
  for (const r of refs) {
    if (!byUrl.has(r.url)) byUrl.set(r.url, []);
    byUrl.get(r.url).push(r.where);
  }
  const urls = [...byUrl.keys()];
  const results = await pool(urls, 4, async (url) => ({ url, ...(await check(url)) }));

  const stale = [];
  for (const { file, data } of datasets) {
    if (!Array.isArray(data)) continue;
    for (const entry of data) {
      if (!entry?.last_verified) continue;
      const age = (Date.parse(today) - Date.parse(entry.last_verified)) / 86_400_000;
      if (age > staleDays) stale.push({ file, id: entry.id ?? entry.name, last_verified: entry.last_verified, age: Math.round(age) });
    }
  }

  const count = (k) => results.filter((r) => r.kind === k).length;
  const problems = results.filter((r) => r.kind === 'client-error' || r.kind === 'failed');
  const blocked = results.filter((r) => r.kind === 'blocked');
  const lines = [
    `# 資料健檢報告（${today}）`,
    '',
    `- 檢查來源網址：${urls.length} 個（共 ${refs.length} 次引用）`,
    `- 正常：${count('ok')}；重新導向：${count('redirect')}；拒絕自動存取（403/429，需人工確認）：${count('blocked')}；錯誤：${count('client-error')}；連線失敗：${count('failed')}`,
    `- 超過 ${staleDays} 天未重新查證的資料：${stale.length} 筆`,
    '',
    '## 需要處理的連結（4xx 或連線失敗）',
    '',
    ...(problems.length
      ? problems.map((r) => `- [ ] ${r.url} — ${r.error ?? `HTTP ${r.status}`}（${byUrl.get(r.url).slice(0, 3).join('、')}）`)
      : ['無']),
    '',
    '## 拒絕自動存取（請人工開啟確認）',
    '',
    ...(blocked.length ? blocked.map((r) => `- ${r.url} — HTTP ${r.status}`) : ['無']),
    '',
    `## 待重新查證（last_verified 超過 ${staleDays} 天）`,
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
    process.exit(0);
  });
}
