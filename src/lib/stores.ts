import type { CollectionEntry } from 'astro:content';
import { citySlugs } from './labels';
import { alsoOnMap, channelKeys } from '../../scripts/lib/stores.mjs';
export { mapsNameUrl, mapsUrl } from '../../scripts/lib/stores.mjs';

export type Store = CollectionEntry<'stores'>['data'];
export const cityOrder = Object.keys(citySlugs);
/** A chain is one channel however many branches it has; shops with the same distinctive name also count once. */
export function countChannels(stores: Store[]) {
  const chained = stores.filter((s) => s.chain); const single = stores.filter((s) => !s.chain);
  return { branches: chained.length, chains: new Set(chained.map((s) => s.chain)).size, shops: single.length, independents: channelKeys(single).size };
}
/** All places to buy: shops on the map plus online channels. A business in both lists counts once. */
export function allChannels(vendors: { name: string; url: string }[], stores: Store[]) { const both = alsoOnMap(vendors, stores).length; return { both, total: channelKeys(stores).size + vendors.length - both }; }
/** Most useful first: opening hours, phone and address known; hand-checked before official before map data. */
export const usefulness = (s: Store) => (s.origin === 'curated' ? 8 : s.origin === 'official' ? 4 : 0) + (s.goods ? 2 : 0) + (s.address ? 2 : 0) + (s.phone ? 1 : 0) + (s.hours ? 1 : 0);
