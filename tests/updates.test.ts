import { describe, expect, it } from 'vitest';
import { buildUpdates, xml } from '../src/lib/updates';

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const price = (date: string, price_twd: number) => ({ source_id: 's1', brand_id: 'b', product: 'P PLA 1kg', seller: 'Shop', price_twd, weight_g: 1000, captured_at: d(date), url: 'https://shop.example/p' });

describe('buildUpdates', () => {
  const base = { ncc: [], reviews: [], brandName: (id: string) => id.toUpperCase(), printerBrandName: (id: string) => id, today: d('2026-12-02') };

  it('reports a new source, then only actual price changes', () => {
    const items = buildUpdates({ ...base, prices: [price('2026-11-01', 500), price('2026-11-08', 500), price('2026-11-15', 450)] });
    expect(items.map((i) => i.kind)).toEqual(['price-change', 'price-new']);
    expect(items[0].title).toContain('降 NT$ 50');
    expect(items[0].date.toISOString().slice(0, 10)).toBe('2026-11-15');
  });

  it('groups sources first seen on the same day into one item', () => {
    const other = { ...price('2026-11-01', 600), source_id: 's2', product: 'Q PETG 1kg' };
    const items = buildUpdates({ ...base, prices: [price('2026-11-01', 500), other] });
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('新增 2 筆線材價格追蹤');
    expect(items[0].id).toBe('price-new-2026-11-01');
    expect(items[0].summary).toContain('P PLA 1kg');
    expect(items[0].summary).toContain('Q PETG 1kg');
  });

  it('keeps only NCC approvals inside the window', () => {
    const items = buildUpdates({ ...base, prices: [], ncc: [
      { brand_id: 'bambu-lab', model: 'PF006-P', device: 'P3C', applicant: '甲', approved: '2026-11-24', certificate: 'C1' },
      { brand_id: 'bambu-lab', model: 'OLD', device: 'X', applicant: '甲', approved: '2023-01-01', certificate: 'C2' },
    ] });
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('bambu-lab P3C PF006-P 通過 NCC 審驗');
  });

  it('escapes XML', () => {
    expect(xml('a<b & "c">')).toBe('a&lt;b &amp; &quot;c&quot;&gt;');
  });
});
