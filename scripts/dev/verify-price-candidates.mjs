#!/usr/bin/env node
// Dev helper: re-check candidate price sources (research output) before merging into price-sources.yaml.
// For each entry: fetch with our UA, run the production extractor, compare to extracted_price, and confirm
// weight_quote appears verbatim in the product page text.
import { readFile } from 'node:fs/promises';
import YAML from 'yaml';
import { USER_AGENT } from '../lib/http.mjs';
import { extractJsonLdPrice, extractShopifyPrice, extractWooPrice, extractPatternPrice, assertSane } from '../lib/prices.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const items = YAML.parse(await readFile(process.argv[2], 'utf8'));
const get = async (u) => { const r = await fetch(u, { headers: { 'user-agent': USER_AGENT } }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); };
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/\s+/g, ' ');
for (const s of items) {
  try {
    const html = await get(s.url);
    let result;
    if (s.method === 'json-ld') result = extractJsonLdPrice(html, { variant: s.variant });
    else if (s.method === 'html-pattern') result = extractPatternPrice(html, s.pattern);
    else if (s.method === 'shopify') { await sleep(8000); result = extractShopifyPrice(JSON.parse(await get(s.data_url)), { variant: s.variant }); }
    else if (s.method === 'woocommerce') { await sleep(3000); result = extractWooPrice(JSON.parse(await get(s.data_url))); }
    else throw new Error(`unknown method ${s.method}`);
    const { price } = result;
    assertSane(price, s.weight_g);
    const norm = (x) => x.replace(/\s+/g, ' ').trim();
    const quoteOk = norm(text(html)).includes(norm(s.weight_quote)) || html.includes(s.weight_quote);
    console.log(`${price === s.extracted_price ? 'PRICE-OK ' : 'PRICE-DIFF'} ${quoteOk ? 'QUOTE-OK ' : 'QUOTE-MISS'} ${s.id} ${price} (claimed ${s.extracted_price})`);
  } catch (e) { console.log(`FAIL       ${s.id}: ${e.message}`); }
  await sleep(8000);
}
