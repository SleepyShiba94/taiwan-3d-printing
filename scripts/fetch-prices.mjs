#!/usr/bin/env node
// Fetches current prices for the products listed in src/data/price-sources.yaml.
// Appends to src/data/generated/prices.json (history) and writes a per-run log.
// A failed fetch is logged and never produces or carries forward a price.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import YAML from 'yaml';
import { getText, robotsAllows } from './lib/http.mjs';
import {
  appendIfChanged, assertSane, extractJsonLdPrice, extractPatternPrice,
  extractShopifyPrice, extractWooPrice, sortPrices,
} from './lib/prices.mjs';
import { taipeiToday } from './lib/courses.mjs';
import { readPrevious } from './lib/guards.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES = path.join(root, 'src/data/price-sources.yaml');
const OUT = path.join(root, 'src/data/generated/prices.json');
const LOG = path.join(root, 'src/data/generated/price-fetch-log.json');

const robotsCache = new Map();
async function allowed(url) {
  const u = new URL(url);
  if (!robotsCache.has(u.origin)) {
    try {
      const r = await getText(`${u.origin}/robots.txt`, { accept: 'text/plain' });
      robotsCache.set(u.origin, r.ok ? r.body : '');
    } catch {
      robotsCache.set(u.origin, '');
    }
  }
  return robotsAllows(robotsCache.get(u.origin), u.pathname + u.search);
}

// Politeness: several sources share a shop (e.g. Shopify stores rate-limit bursts with HTTP 429),
// so space requests to the same host by at least HOST_GAP_MS.
const HOST_GAP_MS = Number(process.env.PRICE_HOST_GAP_MS ?? 8000);
const lastHit = new Map();
async function politeWait(url) {
  const host = new URL(url).host;
  const wait = (lastHit.get(host) ?? 0) + HOST_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastHit.set(host, Date.now());
}

async function fetchPrice(src) {
  const target = src.data_url ?? src.url;
  if (!(await allowed(target))) throw new Error('disallowed by robots.txt');
  await politeWait(target);
  const res = await getText(target);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  switch (src.method) {
    case 'json-ld': return extractJsonLdPrice(res.body, { variant: src.variant });
    case 'shopify': return extractShopifyPrice(res.body, { variant: src.variant });
    case 'woocommerce': return extractWooPrice(res.body);
    case 'html-pattern': return extractPatternPrice(res.body, src.pattern);
    default: throw new Error(`unknown method ${src.method}`);
  }
}

async function main() {
  const today = taipeiToday();
  const sources = YAML.parse(await readFile(SOURCES, 'utf8')) ?? [];
  let history = await readPrevious(OUT, []);

  const log = [];
  for (const src of sources) {
    try {
      const { price, note } = await fetchPrice(src);
      assertSane(price, src.weight_g);
      const record = {
        id: `${src.id}-${today.replaceAll('-', '')}`,
        source_id: src.id,
        brand_id: src.brand_id,
        product: src.product,
        material: src.material,
        weight_g: src.weight_g,
        seller: src.seller,
        price_twd: price,
        currency: 'TWD',
        url: src.url,
        captured_at: today,
        method: src.method,
        source: { url: src.url, title: `${src.seller}｜${src.product}`, accessed: today },
      };
      history = appendIfChanged(history, record);
      log.push({ id: src.id, status: 'ok', price_twd: price, detail: note });
      console.log(`ok     ${src.id}: NT$${price}`);
    } catch (err) {
      log.push({ id: src.id, status: 'failed', reason: err.message });
      console.log(`failed ${src.id}: ${err.message}`);
    }
  }
  const failed = log.filter((l) => l.status === 'failed').length;
  console.log(`${log.length - failed}/${log.length} sources ok`);
  // Failed sources never touch history; the log is always written so /prices/ reports this run's real health.
  await writeFile(OUT, `${JSON.stringify(sortPrices(history), null, 2)}\n`, 'utf8');
  await writeFile(LOG, `${JSON.stringify({ run_date: today, results: log }, null, 2)}\n`, 'utf8');
  // Every source failing means the run itself is broken (network, blocking): make the workflow step fail visibly.
  if (log.length && failed === log.length) throw new Error('every price source failed; history unchanged');
}

main().catch((err) => {
  console.error(`fetch-prices failed: ${err.message}`);
  process.exit(1);
});
