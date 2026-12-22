import type { CollectionEntry } from 'astro:content';
import centres from '../data/generated/districts.json';
import generated from '../data/generated/stores.json';
import { citySlugs, storeTypes } from './labels';
import { logoFor } from './logos';
import type { Pack, Shop } from './store-card';
import { href } from './url';
import { alsoOnMap, channelKeys } from '../../scripts/lib/stores.mjs';
export { mapsNameUrl, mapsUrl } from '../../scripts/lib/stores.mjs';

export type Store = CollectionEntry<'stores'>['data'];
/** Everything the shop card needs besides the shop itself. */
export const shopMeta: Omit<Pack, 'rows' | 'logos'> = { types: storeTypes, trades: generated.trades as Record<string, string>, centres: centres as unknown as Record<string, [number, number]>, base: href('/') };
export const toShop = (s: Store): Shop => { const { evidence, source: _source, checked, ...rest } = s; return { ...rest, community: evidence === 'community' || undefined, checked: checked.toISOString().slice(0, 10), logo: logoFor(s.chain ? `chain:${s.chain}` : `shop:${s.id}`) }; };
export const cityOrder = Object.keys(citySlugs);
/** A chain is one channel however many branches it has; shops with the same distinctive name also count once. */
export function countChannels(stores: Store[]) {
  const chained = stores.filter((s) => s.chain); const single = stores.filter((s) => !s.chain);
  return { branches: chained.length, chains: new Set(chained.map((s) => s.chain)).size, shops: single.length, independents: channelKeys(single).size };
}
/** All places to buy: shops on the map plus online channels. A business in both lists counts once. */
export function allChannels(vendors: { name: string; url: string }[], stores: Store[]) { const both = alsoOnMap(vendors, stores).length; return { both, total: channelKeys(stores).size + vendors.length - both }; }
/** Most useful first: opening hours, phone and address known; hand-checked before official before map data. */
export const usefulness = (s: Store) => (s.origin === 'curated' ? 8 : s.origin === 'official' ? 4 : s.origin === 'registry' ? -3 : 0) + (s.goods ? 2 : 0) + (s.address ? 2 : 0) + (s.phone ? 1 : 0) + (s.hours ? 1 : 0) + (s.website ? 1 : 0) + (s.tax_id ? 0.5 : 0) - (s.maker ? 2 : 0);
