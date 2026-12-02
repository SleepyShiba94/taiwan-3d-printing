import { describe, expect, it } from 'vitest';
import {
  appendIfChanged, assertSane, extractJsonLdPrice, extractPatternPrice,
  extractShopifyPrice, extractWooPrice, perKg,
} from '../../scripts/lib/prices.mjs';
import { robotsAllows } from '../../scripts/lib/http.mjs';
import { classify, collectUrls } from '../../scripts/audit.mjs';

const ld = (obj) => `<html><script type="application/ld+json">${JSON.stringify(obj)}</script></html>`;

describe('extractJsonLdPrice', () => {
  it('reads a simple Offer and ignores add-on offers', () => {
    const html = ld({ '@type': 'Product', offers: { '@type': 'Offer', price: 399.0, priceCurrency: 'TWD' }, addOn: [{ '@type': 'Offer', price: 299 }] });
    expect(extractJsonLdPrice(html).price).toBe(399);
  });
  it('reads AggregateOffer with equal low/high', () => {
    const html = ld({ '@type': 'Product', offers: { '@type': 'AggregateOffer', lowPrice: '852', highPrice: '852', priceCurrency: 'TWD' } });
    expect(extractJsonLdPrice(html).price).toBe(852);
  });
  it('rejects ambiguous ranges unless a variant is configured', () => {
    const group = {
      '@type': 'ProductGroup',
      hasVariant: [
        { '@type': 'Product', name: 'X - 一般', offers: { '@type': 'Offer', price: 600 } },
        { '@type': 'Product', name: 'X - 三連發票', offers: { '@type': 'Offer', price: 630 } },
      ],
    };
    expect(() => extractJsonLdPrice(ld(group))).toThrow(/ambiguous/);
    expect(extractJsonLdPrice(ld(group), { variant: '一般' }).price).toBe(600);
  });
  it('finds products inside @graph and skips non-TWD offers', () => {
    const html = ld({ '@graph': [{ '@type': 'WebPage' }, { '@type': 'Product', offers: [{ '@type': 'Offer', price: 10, priceCurrency: 'USD' }, { '@type': 'Offer', price: 450, priceCurrency: 'TWD' }] }] });
    expect(extractJsonLdPrice(html).price).toBe(450);
  });
  it('throws when there is no product', () => {
    expect(() => extractJsonLdPrice('<html></html>')).toThrow(/no JSON-LD Product/);
  });
});

describe('other extractors', () => {
  it('Shopify: single price across variants', () => {
    expect(extractShopifyPrice({ product: { variants: [{ title: '白', price: '600.00' }, { title: '黑', price: '600.00' }] } }).price).toBe(600);
    expect(() => extractShopifyPrice({ product: { variants: [{ title: 'a', price: '1' }, { title: 'b', price: '2' }] } })).toThrow(/different prices/);
  });
  it('WooCommerce: honours minor units', () => {
    expect(extractWooPrice({ prices: { price: '299', currency_code: 'TWD', currency_minor_unit: 0 } }).price).toBe(299);
    expect(extractWooPrice({ prices: { price: '29900', currency_code: 'TWD', currency_minor_unit: 2 } }).price).toBe(299);
  });
  it('pattern extractor', () => {
    expect(extractPatternPrice('<span id="product-for-sale-price" title="售價">1,950</span>', 'id="product-for-sale-price"[^>]*>\\s*([\\d,]+)').price).toBe(1950);
  });
});

describe('sanity and normalisation', () => {
  it('rejects implausible prices', () => {
    expect(() => assertSane(399, 1000)).not.toThrow();
    expect(() => assertSane(5, 1000)).toThrow();
    expect(() => assertSane(99999, 1000)).toThrow();
  });
  it('computes NT$/kg', () => expect(perKg(250, 500)).toBe(500));
});

describe('appendIfChanged', () => {
  const rec = (date, price) => ({ source_id: 's', captured_at: date, price_twd: price });
  it('skips unchanged price within 7 days', () => {
    const h = [rec('2026-12-01', 399)];
    expect(appendIfChanged(h, rec('2026-12-05', 399))).toBe(h);
  });
  it('appends when price changes or record is old', () => {
    expect(appendIfChanged([rec('2026-12-01', 399)], rec('2026-12-02', 349))).toHaveLength(2);
    expect(appendIfChanged([rec('2026-12-01', 399)], rec('2026-12-09', 399))).toHaveLength(2);
  });
  it('replaces a same-day record instead of duplicating', () => {
    const out = appendIfChanged([rec('2026-12-02', 399)], rec('2026-12-02', 349));
    expect(out).toEqual([rec('2026-12-02', 349)]);
  });
});

describe('robotsAllows', () => {
  const robots = 'User-agent: *\nDisallow: /checkout\nDisallow: /*?sort=\nAllow: /checkout/help\n\nUser-agent: BadBot\nDisallow: /';
  it('applies longest match and wildcards', () => {
    expect(robotsAllows(robots, '/products/pla')).toBe(true);
    expect(robotsAllows(robots, '/checkout/pay')).toBe(false);
    expect(robotsAllows(robots, '/checkout/help')).toBe(true);
    expect(robotsAllows(robots, '/collections/all?sort=price')).toBe(false);
  });
  it('uses a group naming our bot when present', () => {
    expect(robotsAllows('User-agent: TW3DPInfoBot\nDisallow: /\n\nUser-agent: *\nAllow: /', '/x')).toBe(false);
  });
  it('allows everything with an empty or missing file', () => {
    expect(robotsAllows('', '/x')).toBe(true);
    expect(robotsAllows('User-agent: *\nDisallow:', '/x')).toBe(true);
  });
});

describe('audit helpers', () => {
  it('collects url/website fields recursively', () => {
    const urls = collectUrls([{ website: 'https://a.tw', company: { sources: [{ url: 'https://b.tw' }] }, note: 'https://not-a-field' }], 'f');
    expect(urls.map((u) => u.url)).toEqual(['https://a.tw', 'https://b.tw']);
  });
  it('classifies statuses', () => {
    expect(classify(200)).toBe('ok');
    expect(classify(403)).toBe('blocked');
    expect(classify(404)).toBe('client-error');
    expect(classify(0, new Error('x'))).toBe('failed');
  });
});
