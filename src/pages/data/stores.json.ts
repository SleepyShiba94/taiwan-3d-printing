import { getCollection } from 'astro:content';
import StoreCard from '../../components/StoreCard.astro';
import { cardJson } from '../../lib/card-json';
import { storeTypes } from '../../lib/labels';
import { usefulness } from '../../lib/stores';

export const GET = async () => {
  const stores = (await getCollection('stores')).map((s) => s.data).sort((a, b) => usefulness(b) - usefulness(a));
  return cardJson(StoreCard, stores, (s) => ({ props: { store: s }, d: { type: s.type, kind: s.type, city: s.city, district: s.district ?? '', chain: s.chain ? 'chain' : 'single' }, k: `${storeTypes[s.type].usual} ${s.city.replace('臺', '台')}` }));
};
