// Pure helpers for extracting prices from product pages and maintaining price history.

export const MIN_PRICE = 50;
export const MAX_PRICE = 5000;

/** Returns all parsed JSON-LD blocks in an HTML document (invalid blocks are skipped). */
export function jsonLdBlocks(html) {
  const out = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(String(html)))) {
    try { out.push(JSON.parse(m[1].trim())); } catch { /* skip invalid block */ }
  }
  return out;
}

const types = (node) => [].concat(node?.['@type'] ?? []);
const isProduct = (node) => types(node).some((t) => t === 'Product' || t === 'ProductGroup');
const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};

/** Collect Product/ProductGroup nodes from JSON-LD (handles arrays and @graph). */
function products(block) {
  const found = [];
  const visit = (node) => {
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (!node || typeof node !== 'object') return;
    if (isProduct(node)) found.push(node);
    if (node['@graph']) visit(node['@graph']);
  };
  visit(block);
  return found;
}

/** Price candidates of one product's own offers (ignores add-on / related offers). */
function offerPrices(product) {
  const offers = [].concat(product.offers ?? []);
  const prices = [];
  for (const o of offers) {
    if (!o || typeof o !== 'object') continue;
    const currency = o.priceCurrency ?? o.priceSpecification?.priceCurrency ?? '';
    if (currency && currency !== 'TWD') continue;
    const p = num(o.price) ?? num(o.priceSpecification?.price);
    if (p !== null) prices.push({ price: p, currency: currency || null });
    else if (num(o.lowPrice) !== null) {
      const low = num(o.lowPrice);
      const high = num(o.highPrice) ?? low;
      prices.push({ price: low, high, currency: currency || null });
    }
  }
  return prices;
}

/**
 * Extracts the price of a product from JSON-LD.
 * `variant` (optional) selects a ProductGroup variant whose name contains that text.
 * Returns { price, note } or throws with a reason.
 */
export function extractJsonLdPrice(html, { variant } = {}) {
  const prods = jsonLdBlocks(html).flatMap(products);
  if (!prods.length) throw new Error('no JSON-LD Product found');
  for (const prod of prods) {
    if (types(prod).includes('ProductGroup') || prod.hasVariant) {
      const variants = [].concat(prod.hasVariant ?? []);
      const chosen = variant ? variants.filter((v) => String(v.name ?? '').includes(variant)) : variants;
      const prices = chosen.flatMap(offerPrices);
      if (prices.length) return pick(prices, variant ? `variant「${variant}」` : 'variants');
      if (variant) throw new Error(`variant "${variant}" not found`);
    }
    const prices = offerPrices(prod);
    if (prices.length) return pick(prices, 'offer');
  }
  throw new Error('no TWD offer price in JSON-LD');
}

function pick(prices, label) {
  const lows = prices.map((p) => p.price);
  const highs = prices.map((p) => p.high ?? p.price);
  const low = Math.min(...lows);
  const high = Math.max(...highs);
  if (low !== high) throw new Error(`ambiguous price range ${low}–${high} (${label}); configure a variant`);
  return { price: low, note: label };
}

/** Shopify /products/<handle>.json → price of the first available variant (or the one matching `variant`). */
export function extractShopifyPrice(json, { variant } = {}) {
  const product = typeof json === 'string' ? JSON.parse(json).product : json.product;
  if (!product?.variants?.length) throw new Error('no Shopify variants');
  const vs = variant ? product.variants.filter((v) => String(v.title).includes(variant)) : product.variants;
  if (!vs.length) throw new Error(`variant "${variant}" not found`);
  const prices = [...new Set(vs.map((v) => num(v.price)).filter((p) => p !== null))];
  if (prices.length !== 1) throw new Error(`variants have different prices: ${prices.join(', ')}; configure a variant`);
  return { price: prices[0], note: 'shopify' };
}

/** WooCommerce Store API product JSON → price (minor units handled). */
export function extractWooPrice(json) {
  const product = typeof json === 'string' ? JSON.parse(json) : json;
  const p = product?.prices;
  if (!p) throw new Error('no WooCommerce prices object');
  if (p.currency_code && p.currency_code !== 'TWD') throw new Error(`currency ${p.currency_code}`);
  const minor = Number(p.currency_minor_unit ?? 0);
  const price = num(p.price);
  if (price === null) throw new Error('no WooCommerce price');
  return { price: price / 10 ** minor, note: 'woocommerce' };
}

/** Extracts a price with a configured regular expression (first capture group). */
export function extractPatternPrice(html, pattern) {
  const m = String(html).match(new RegExp(pattern));
  if (!m) throw new Error('price pattern not found');
  const price = num(m[1]);
  if (price === null) throw new Error('price pattern matched but not a number');
  return { price, note: 'html-pattern' };
}

/** Throws if a 1 kg-normalised price is implausible. */
export function assertSane(price, weightG) {
  const perKg = (price / weightG) * 1000;
  if (!(perKg >= MIN_PRICE && perKg <= MAX_PRICE)) throw new Error(`implausible price NT$${price} for ${weightG} g`);
}

export const perKg = (priceTwd, weightG) => Math.round((priceTwd / weightG) * 1000);

/**
 * Decides whether to append a new record: when the price changed or the latest record is >= 7 days old.
 * `history` is the full price list; returns the new list (unchanged if nothing appended).
 */
export function appendIfChanged(history, record, { minDays = 7 } = {}) {
  const latest = history
    .filter((r) => r.source_id === record.source_id)
    .sort((a, b) => String(b.captured_at).localeCompare(String(a.captured_at)))[0];
  if (latest) {
    const ageDays = (Date.parse(record.captured_at) - Date.parse(latest.captured_at)) / 86_400_000;
    if (latest.price_twd === record.price_twd && ageDays < minDays) return history;
    if (latest.captured_at === record.captured_at) {
      return history.map((r) => (r === latest ? record : r));
    }
  }
  return [...history, record];
}

export function sortPrices(list) {
  return [...list].sort((a, b) => a.source_id.localeCompare(b.source_id) || String(a.captured_at).localeCompare(String(b.captured_at)));
}
