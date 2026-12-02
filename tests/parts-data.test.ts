import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';

const parts = YAML.parse(readFileSync('src/data/parts.yaml', 'utf8')) as { id: string; tips: { sources: unknown[] }[] }[];
const listings = YAML.parse(readFileSync('src/data/part-listings.yaml', 'utf8')) as { id: string; item: string; url: string; price_twd: number; pack_qty: number }[];

describe('parts data', () => {
  it('every listing belongs to a known part and ids/urls are unique', () => {
    const ids = new Set(parts.map((p) => p.id));
    for (const l of listings) expect(ids.has(l.item), l.id).toBe(true);
    expect(new Set(listings.map((l) => l.id)).size).toBe(listings.length);
    expect(new Set(listings.map((l) => l.url)).size).toBe(listings.length);
  });
  it('every tip is sourced', () => {
    for (const p of parts) for (const t of p.tips) expect(t.sources.length, p.id).toBeGreaterThan(0);
  });
  it('unit prices are plausible (NT$0.1–10,000 per unit)', () => {
    for (const l of listings) {
      const unit = l.price_twd / l.pack_qty;
      expect(unit, l.id).toBeGreaterThan(0.1);
      expect(unit, l.id).toBeLessThan(10_000);
    }
  });
});
