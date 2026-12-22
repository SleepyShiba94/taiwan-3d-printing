import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { extract, sentence } from '../../scripts/lib/review-extract.mjs';
import { mapsUrl, parseAddress } from '../../scripts/lib/stores.mjs';
import { diff, VIEWS } from '../../scripts/update.mjs';

const json = (f) => JSON.parse(readFileSync(`src/data/generated/${f}.json`, 'utf8'));
const yaml = (f) => YAML.parse(readFileSync(`src/data/${f}.yaml`, 'utf8'));
const review = (rating, text) => extract({ rating, head: '', text });

describe('shops', () => {
  const { stores } = json('stores');
  it('has unique ids and a Google Maps link for every shop', () => {
    expect(new Set(stores.map((s) => s.id)).size).toBe(stores.length);
    for (const s of stores) { const u = new URL(mapsUrl(s)); expect(u.host + u.pathname, s.id).toBe('www.google.com/maps/search/'); expect(u.searchParams.get('query').length, s.id).toBeGreaterThan(3); }
  });
  it('puts every address in the county it is listed under', () => {
    for (const s of stores) if (s.address) expect(s.address.startsWith(s.city), `${s.id} ${s.address}`).toBe(true);
  });
  it('does not list one address twice for the same shop', () => {
    const keys = stores.filter((s) => s.address).map((s) => `${s.name}|${s.branch ?? ''}|${s.address}`); expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });
  it('reads Taiwanese addresses', () => {
    expect(parseAddress('台北市士林區重慶北路四段71號1樓')).toMatchObject({ city: '臺北市', district: '士林區' });
  });
});

describe('store reviews', () => {
  const { reviews } = json('store-reviews');
  it('counts one person once per product and keeps no names', () => {
    const p = reviews.map((r) => r.p); expect(p.every(Boolean)).toBe(true); expect(new Set(p).size).toBe(p.length);
    for (const r of reviews) expect(Object.keys(r).some((k) => /name|who|author/.test(k)), r.id).toBe(false);
  });
  it('cites a page and a short quote only', () => { for (const r of reviews) { expect(r.url).toMatch(/^https:/); expect(r.quote.length, r.id).toBeLessThanOrEqual(120); } });
  it('knows every brand', () => {
    const ids = new Set([...yaml('brands'), ...yaml('brands-basic'), ...json('filament-db').brands].map((b) => b.id)); for (const r of reviews) expect(ids.has(r.brand_id), r.brand_id).toBe(true);
  });
  it('reads praise, problems and negation', () => {
    expect(sentence(review(2, 'It clogged my nozzle and prints are brittle.'))).toMatch(/偏脆.*堵頭/);
    expect(review(5, 'No stringing at all, prints great.').problems).toEqual([]);
    expect(review(5, 'Thanks!').points).toBe(0);
    expect(sentence(review(5, 'Prints great but I could not stand the smell.'))).not.toMatch(/氣味/);
    expect(sentence(review(5, 'Prints great, but very minor stringing.'))).not.toMatch(/牽絲/);
    expect(sentence(review(1, 'I could not stand the smell.'))).toMatch(/有氣味/);
    expect(review(2, 'Awful, constant jams.').sentiment).toBe('negative');
  });
});

describe('troubleshooting and substitutes', () => {
  it('points only to parts that exist', () => {
    const parts = new Set(yaml('parts').map((p) => p.id)); for (const t of yaml('troubleshooting')) for (const p of t.parts ?? []) expect(parts.has(p), `${t.id}: ${p}`).toBe(true);
  });
});

describe('update report', () => {
  it('lists what was added and removed', () => {
    const v = VIEWS.stores; const a = JSON.stringify({ stores: [{ id: '1', city: '臺北市', name: '甲' }, { id: '2', city: '臺北市', name: '乙' }] }); const b = JSON.stringify({ stores: [{ id: '2', city: '臺北市', name: '乙' }, { id: '3', city: '臺南市', name: '丙' }] });
    expect(diff(v, a, b)).toEqual({ before: 2, total: 2, added: ['臺南市 丙'], removed: ['臺北市 甲'] });
  });
});

describe('low ratings are not misrepresented', () => {
  it('does not read a list item after a negation as "no smell"', () => {
    expect(sentence(review(2, 'The colour is nice but i will not buy it again: -It smells a lot. -Tangled spool.'))).not.toContain('幾乎沒有氣味');
  });
  it('never lists a review of three stars or fewer with automatic praise only', () => {
    const good = /^(?:容易列印|顏色好看|表面質感好|平台附著好|每捲品質穩定|價格划算|、)+。$/;
    expect(json('store-reviews').reviews.filter((r) => !r.thin && !r.written && r.rating <= 3 && good.test(r.summary))).toEqual([]);
  });
});
