import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { MIN_FOR_SUMMARY, summarizeReviews } from '../src/lib/reviews';
import { alternatives } from '../src/lib/synonyms';

const load = (f: string) => YAML.parse(readFileSync(`src/data/${f}.yaml`, 'utf8'));
const reviews = load('reviews') as { id: string; brand_id: string; url: string; product?: string | null; summary: string; quote?: string; source_type: string; source_label: string; author_type: string; sentiment: string; aspects: never[] }[];

describe('review data', () => {
  it('has unique ids, known brands and no duplicated feedback', () => {
    const brands = new Set((load('brands') as { id: string }[]).map((b) => b.id));
    for (const r of reviews) expect(brands.has(r.brand_id), r.id).toBe(true);
    expect(new Set(reviews.map((r) => r.id)).size).toBe(reviews.length);
    const keys = reviews.map((r) => `${r.brand_id}|${r.url}|${r.product ?? ''}`);
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
    expect(new Set(reviews.map((r) => r.summary)).size).toBe(reviews.length);
  });
  it('never presents sellers or makers as customers, and names every source', () => {
    for (const r of reviews) {
      if (r.author_type === 'vendor') expect(r.source_type, r.id).toBe('manufacturer');
      expect(r.source_label.length, r.id).toBeGreaterThan(3);
    }
  });
  it('writes summaries in its own words: no summary contains its source quote', () => {
    for (const r of reviews) if (r.quote && r.quote.length > 12) expect(r.summary.includes(r.quote), r.id).toBe(false);
  });
});

describe('review summary', () => {
  const r = (sentiment: string, aspects: string[], source_type = 'customer') => ({ brand_id: 'a', sentiment, aspects: aspects as never[], source_type });
  it('does not summarise thin data and ignores maker statements', () => {
    const s = summarizeReviews([r('positive', ['value']), r('positive', ['value']), r('positive', ['value'], 'manufacturer')]);
    expect(s.total).toBe(2); expect(s.enough).toBe(false); expect(MIN_FOR_SUMMARY).toBe(3);
  });
  it('separates praise from problems and drops one-off mentions', () => {
    const s = summarizeReviews([r('positive', ['value', 'spool']), r('positive', ['value']), r('negative', ['strength']), r('mixed', ['strength'])]);
    expect(s.praised).toEqual([['value', 2]]); expect(s.problems).toEqual([['strength', 2]]);
  });
});

describe('help data', () => {
  it('troubleshooting only links to parts that exist', () => {
    const parts = new Set((load('parts') as { id: string }[]).map((p) => p.id));
    for (const t of load('troubleshooting') as { id: string; parts: string[] }[]) for (const p of t.parts) expect(parts.has(p), `${t.id} ${p}`).toBe(true);
  });
  it('search synonyms turn everyday words into site words', () => {
    expect(alternatives('銅螺母')).toEqual(['熱熔螺母']); expect(alternatives('拉絲')).toEqual(['牽絲']); expect(alternatives('PLA')).toEqual([]);
  });
});
