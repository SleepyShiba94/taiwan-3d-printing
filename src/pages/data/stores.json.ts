import { getCollection } from 'astro:content';
import { packShops } from '../../lib/store-card';
import { shopMeta, toShop, usefulness } from '../../lib/stores';
export const GET = async () => { const all = (await getCollection('stores')).map((s) => s.data).sort((a, b) => usefulness(b) - usefulness(a)); return Response.json(packShops(all.map(toShop), shopMeta)); };
