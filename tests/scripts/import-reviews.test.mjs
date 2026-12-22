import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCsv, toRecords } from '../../scripts/import-reviews.mjs';

const ctx = { existing: [{ brand_id: 'sunlu', url: 'https://x.test/1', product: 'PLA', summary: '舊的' }], brands: new Set(['sunlu']), today: '2026-12-22' };
const row = { brand_id: 'sunlu', product: 'PLA+', platform: '淘寶', url: 'https://item.taobao.com/1', sentiment: '正面', aspects: '價格、線盤', summary: '便宜而且繞線整齊' };
describe('review import', () => {
  it('reads the template and quoted cells', () => {
    expect(Object.keys(parseCsv(readFileSync('scripts/templates/reviews.csv', 'utf8'))[0])[0]).toBe('brand_id');
    expect(parseCsv('a,b\n"x, ""y""\nz",2')).toEqual([{ a: 'x, "y"\nz', b: '2' }]);
  });
  it('adds the source label shown to visitors', () => {
    const { records, problems } = toRecords([row], ctx);
    expect(problems).toEqual([]); expect(records[0]).toMatchObject({ source_label: '淘寶買家評價', source_type: 'customer', aspects: ['value', 'spool'], accessed: '2026-12-22' });
  });
  it('keeps several buyers of one listing apart but rejects repeats', () => {
    expect(toRecords([{ ...row, buyer_no: '1' }, { ...row, buyer_no: '2', summary: '顏色和圖片不同' }], ctx).records).toHaveLength(2);
    expect(toRecords([row, { ...row, summary: '另一句' }], ctx).problems[0]).toContain('重複');
    expect(toRecords([{ ...row, product: 'PLA', url: 'https://x.test/1' }], ctx).problems[0]).toContain('重複');
  });
  it('rejects copied text, personal data, unknown brands and future dates', () => {
    for (const change of [{ quote: '便宜而且繞線整齊而且很漂亮', summary: '便宜而且繞線整齊而且很漂亮！' }, { summary: '聯絡我 a@b.co' }, { brand_id: 'nobody' }, { accessed: '2027-01-01' }, { url: 'javascript:1' }, { sentiment: '五星' }]) expect(toRecords([{ ...row, ...change }], ctx).problems.length, JSON.stringify(change)).toBeGreaterThan(0);
  });
});
