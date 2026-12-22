import { getCollection } from 'astro:content';
import { latestPricePerSource, pricePerKg } from './catalog';
import { median } from './tools';

/** Median NT$/kg per material from the site's own dated snapshots. */
export async function materialPrices() {
  const latest = latestPricePerSource(await getCollection('prices')).map((p) => p.data);
  return [...new Set(latest.map((p) => p.material))].sort().map((material) => {
    const rows = latest.filter((p) => p.material === material);
    return { material, median: Math.round(median(rows.map((p) => pricePerKg(p.price_twd, p.weight_g)))!), count: rows.length, newest: new Date(Math.max(...rows.map((p) => p.captured_at.getTime()))) };
  });
}
