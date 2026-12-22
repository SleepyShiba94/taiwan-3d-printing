import type { CollectionEntry } from 'astro:content';
import { citySlugs } from './labels';
export { mapsUrl } from '../../scripts/lib/stores.mjs';

export type Store = CollectionEntry<'stores'>['data'];
export const cityOrder = Object.keys(citySlugs);
/** A chain is one channel however many branches it has. */
export function countChannels(stores: Store[]) {
  const chains = new Set(stores.flatMap((s) => s.chain ?? [])); const independents = stores.filter((s) => !s.chain).length;
  return { branches: stores.length - independents, chains: chains.size, independents, channels: chains.size + independents };
}
/** Most useful first: opening hours, phone and address known; hand-checked before official before map data. */
export const usefulness = (s: Store) => (s.origin === 'curated' ? 8 : s.origin === 'official' ? 4 : 0) + (s.goods ? 2 : 0) + (s.address ? 2 : 0) + (s.phone ? 1 : 0) + (s.hours ? 1 : 0);
