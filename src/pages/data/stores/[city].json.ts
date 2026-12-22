import { getCollection } from 'astro:content';
import { citySlugs } from '../../../lib/labels';
import { packShops } from '../../../lib/store-card';
import { shopMeta, toShop, usefulness } from '../../../lib/stores';
export const getStaticPaths = () => Object.entries(citySlugs).map(([name, city]) => ({ params: { city }, props: { name } }));
export const GET = async ({ props }: { props: { name: string } }) => {
  const list = (await getCollection('stores')).map((s) => s.data).filter((s) => s.city === props.name).sort((a, b) => usefulness(b) - usefulness(a)); const used = new Set(list.flatMap((s) => s.codes ?? []));
  return Response.json(packShops(list.map(toShop), { ...shopMeta, trades: Object.fromEntries(Object.entries(shopMeta.trades).filter(([c]) => used.has(c))), centres: Object.fromEntries(Object.entries(shopMeta.centres).filter(([k]) => k.startsWith(props.name))) }));
};
