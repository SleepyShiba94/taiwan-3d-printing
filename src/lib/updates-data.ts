// Shared loader so /updates/ and /feed.xml list exactly the same items.
import { getCollection } from 'astro:content';
import { ncc } from './ncc';
import { buildUpdates } from './updates';

export async function loadUpdates(today = new Date()) {
  const [prices, reviews, brands, printerBrands] = await Promise.all([
    getCollection('prices'), getCollection('reviews'), getCollection('brands'), getCollection('printer_brands'),
  ]);
  const brandNames = new Map(brands.map((b) => [b.id, b.data.name]));
  const printerNames = new Map(printerBrands.map((b) => [b.id, b.data.name]));
  return buildUpdates({
    prices: prices.map((p) => p.data),
    ncc: ncc.approvals,
    reviews: reviews.map((r) => r.data).filter((r) => !r.auto),
    brandName: (id) => brandNames.get(id) ?? id,
    printerBrandName: (id) => printerNames.get(id) ?? id,
    today,
  });
}
