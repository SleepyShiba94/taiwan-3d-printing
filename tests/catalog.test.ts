import { describe, expect, it } from 'vitest';
import { groupByRegion, latestPricePerSource, previousPrice, pricePerKg, regionForCity } from '../src/lib/catalog';

const prices = [
  { id: 'a-old', data: { source_id: 'a', price_twd: 300, weight_g: 750, captured_at: new Date('2026-11-01') } },
  { id: 'a-new', data: { source_id: 'a', price_twd: 330, weight_g: 750, captured_at: new Date('2026-12-01') } },
  { id: 'b-new', data: { source_id: 'b', price_twd: 500, weight_g: 1000, captured_at: new Date('2026-12-01') } },
];

describe('catalog helpers', () => {
  it('normalizes a price to NT$/kg', () => expect(pricePerKg(330, 750)).toBe(440));

  it('keeps the latest record per source and finds its previous record', () => {
    expect(latestPricePerSource(prices).map((item) => item.id)).toEqual(['a-new', 'b-new']);
    expect(previousPrice(prices[1], prices)?.id).toBe('a-old');
  });

  it('groups Taiwan cities into the requested regions', () => {
    expect(regionForCity('臺中市')).toBe('中部');
    const grouped = groupByRegion([{ data: { city: '臺北市' } }, { data: { city: '高雄市' } }]);
    expect(grouped.北部).toHaveLength(1);
    expect(grouped.南部).toHaveLength(1);
  });
});
