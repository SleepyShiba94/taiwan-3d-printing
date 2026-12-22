#!/usr/bin/env node
// Adds reviews that a person has read (Taobao, Tmall, Shopee, JD… cannot be read by this project's tools).
// Usage: node scripts/import-reviews.mjs <file.csv|file.yaml> [--write]     Without --write it only checks.
// Template: scripts/templates/reviews.csv . See docs/CONTENT.md.
import { appendFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const SENTIMENTS = { 正面: 'positive', 有條件: 'mixed', 負面: 'negative', positive: 'positive', mixed: 'mixed', negative: 'negative' };
const ASPECTS = { 列印品質: 'print-quality', 穩定度: 'consistency', 線徑: 'diameter', 受潮: 'moisture', 氣味: 'smell', 線盤: 'spool', 顏色: 'color', 強度: 'strength', 價格: 'value', 售後: 'support', 供貨: 'availability', 附著: 'adhesion', 牽絲: 'stringing', 堵頭: 'clogging', 耐熱: 'heat' };
const LABELS = { 淘寶: '淘寶買家評價', 天貓: '天貓買家評價', 蝦皮: '蝦皮買家評價', 京東: '京東買家評價', Amazon: 'Amazon 買家評價', PTT: 'PTT 使用者心得', Reddit: 'Reddit 使用者心得' };

/** RFC 4180 CSV: quotes, commas and line breaks inside cells. */
export function parseCsv(text) {
  const rows = [[]]; let cell = ''; let quoted = false; const s = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (quoted) { if (c === '"' && s[i + 1] === '"') { cell += '"'; i += 1; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') { rows.at(-1).push(cell.trim()); cell = ''; if (c === '\n') rows.push([]); } else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell.trim());
  const [head, ...body] = rows.filter((r) => r.some(Boolean));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

export function toRecords(rows, { existing, brands, today }) {
  const records = []; const problems = []; const seen = new Set(existing.map((r) => `${r.brand_id}|${r.url}|${r.product ?? ''}`)); const summaries = new Set(existing.map((r) => r.summary));
  rows.forEach((row, i) => {
    const bad = (m) => problems.push(`第 ${i + 1} 筆：${m}`); const start = problems.length;
    const aspects = String(row.aspects ?? '').split(/[、;；,\s]+/).filter(Boolean).map((a) => ASPECTS[a] ?? (Object.values(ASPECTS).includes(a) ? a : bad(`不認識的項目「${a}」`)));
    if (!brands.has(row.brand_id)) bad(`找不到品牌「${row.brand_id}」`);
    if (!row.platform) bad('缺少平台');
    if (!/^https?:\/\/\S+$/.test(row.url ?? '')) bad('需要原始網址（只存在資料檔，不會顯示在網站）');
    if (!SENTIMENTS[row.sentiment]) bad('評價請填 正面／有條件／負面');
    if (!row.summary || row.summary.length > 120) bad('摘要必填，最多 120 字，請用自己的話寫');
    if (row.quote && (row.quote.length < 4 || row.quote.length > 100)) bad('原文摘錄請控制在 4–100 字（只供查證）');
    if (row.quote && row.summary?.includes(row.quote) && row.quote.length > 8) bad('摘要直接複製了原文，請改寫');
    if (row.accessed && !/^\d{4}-\d{2}-\d{2}$/.test(row.accessed)) bad('查閱日期格式是 2026-12-22'); else if ((row.accessed || today) > today) bad('查閱日期在未來');
    if (row.posted && !/^\d{4}-\d{2}-\d{2}$/.test(row.posted)) bad('發表日期格式是 2026-12-22');
    if (/@|\b09\d{8}\b/.test(`${row.summary}${row.conditions}${row.quote}`)) bad('不可包含帳號、Email 或電話');
    const key = `${row.brand_id}|${row.url}|${row.product ?? ''}|${row.buyer_no ?? ''}`; const shortKey = `${row.brand_id}|${row.url}|${row.product ?? ''}`;
    // One listing holds many buyers: buyer_no (1, 2, 3…) tells them apart without storing names.
    if (seen.has(key) || (!row.buyer_no && seen.has(shortKey))) bad('重複：同品牌、網址與產品已收錄（同一賣場的不同買家請填 buyer_no）');
    if (summaries.has(row.summary)) bad('摘要與既有資料重複');
    if (problems.length > start) return;
    seen.add(key); summaries.add(row.summary);
    const r = { id: `${row.brand_id}-${createHash('sha1').update(`${key}|${row.summary}`).digest('hex').slice(0, 10)}`, brand_id: row.brand_id, product: row.product || null };
    if (row.material) r.material = row.material;
    Object.assign(r, { url: row.url, title: row.title || `${row.platform}商品評價`, platform: row.platform, source_type: 'customer', source_label: LABELS[row.platform] ?? `${row.platform}使用者`, ...(row.posted && { posted: row.posted }), author_type: 'individual', sentiment: SENTIMENTS[row.sentiment], aspects });
    if (row.conditions) r.conditions = row.conditions;
    r.summary = row.summary; if (row.quote) r.quote = row.quote; r.accessed = row.accessed || today; records.push(r);
  });
  return { records, problems };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [input, flag] = process.argv.slice(2);
  if (!input) { console.error('用法：npm run reviews:import -- 檔案.csv [--write]'); process.exit(1); }
  const text = await readFile(input, 'utf8'); const target = 'src/data/reviews.yaml';
  const { records, problems } = toRecords(/\.ya?ml$/.test(input) ? YAML.parse(text) : parseCsv(text), {
    existing: YAML.parse(await readFile(target, 'utf8')), brands: new Set(YAML.parse(await readFile('src/data/brands.yaml', 'utf8')).map((b) => b.id)), today: new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) });
  problems.forEach((p) => console.error(p));
  if (problems.length) { console.error('有問題，沒有寫入任何資料。'); process.exit(1); }
  if (flag === '--write') { await appendFile(target, YAML.stringify(records)); console.log(`已加入 ${records.length} 則。接著執行 npm run verify。`); } else console.log(`檢查通過，${records.length} 則可加入。加上 --write 才會寫入。`);
}
