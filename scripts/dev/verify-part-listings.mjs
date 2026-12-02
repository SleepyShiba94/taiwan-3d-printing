#!/usr/bin/env node
// Dev helper: verify parts listings from research before merging into src/data/part-listings.yaml.
// For each listing: fetch with our UA (robots-respecting, no header spoofing), confirm price_quote / qty_quote /
// origin_quote occur verbatim in the page (HTML text or raw source, e.g. JSON-LD), and that price_twd appears
// as a number inside price_quote. Prints one line per listing: OK or the failed checks.
import { readFile } from 'node:fs/promises';
import YAML from 'yaml';
import { USER_AGENT, robotsAllows } from '../lib/http.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const items = YAML.parse(await readFile(process.argv[2], 'utf8'));
const robots = new Map();
const lastHit = new Map();

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const norm = (s) => decode(String(s)).replace(/\s+/g, '').toLowerCase();
const pageText = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');

async function get(url) {
  const u = new URL(url);
  if (!robots.has(u.origin)) {
    const r = await fetch(`${u.origin}/robots.txt`, { headers: { 'user-agent': USER_AGENT } }).catch(() => null);
    robots.set(u.origin, r && r.ok ? await r.text() : '');
  }
  if (!robotsAllows(robots.get(u.origin), u.pathname + u.search)) throw new Error('robots disallow');
  const wait = (lastHit.get(u.host) ?? 0) + 8000 - Date.now();
  if (wait > 0) await sleep(wait);
  lastHit.set(u.host, Date.now());
  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

const results = [];
for (const it of items) {
  const problems = [];
  try {
    const html = await get(it.url);
    const hay = [norm(pageText(html)), norm(html)];
    const has = (q) => hay.some((h) => h.includes(norm(q)));
    if (!it.price_quote || !has(it.price_quote)) problems.push('price_quote');
    const nums = String(it.price_quote ?? '').replace(/,/g, '').match(/\d+(?:\.\d+)?/g) ?? [];
    if (!nums.map(Number).includes(Number(it.price_twd))) problems.push('price≠quote');
    if (!it.qty_quote || !has(it.qty_quote)) problems.push('qty_quote');
    if (it.origin_quote && !has(it.origin_quote)) problems.push('origin_quote');
  } catch (e) { problems.push(`fetch: ${e.message}`); }
  results.push({ id: `${it.item}|${it.url}`, ok: problems.length === 0 });
  console.log(`${problems.length ? `FAIL [${problems.join(', ')}]` : 'OK  '} ${it.item} ${it.seller} NT$${it.price_twd} ${it.url}`);
}
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} listings verified`);
