import { getCollection } from 'astro:content';
import ReviewCard from '../../components/ReviewCard.astro';
import { cardJson } from '../../lib/card-json';
import { printersOf } from '../../lib/labels';
import { byUsefulness } from '../../lib/reviews';

export const GET = async () => {
  const names = new Map((await getCollection('brands')).map((b) => [b.id, b.data.name]));
  const reviews = (await getCollection('reviews')).map((r) => r.data).sort(byUsefulness);
  return cardJson(ReviewCard, reviews, (r) => ({ props: { review: r, brandName: names.get(r.brand_id) }, d: { brand: r.brand_id, material: r.material ?? '', printer: printersOf(r.conditions).join(','), sentiment: r.sentiment, type: r.source_type, aspect: r.aspects.join(','), stars: r.rating ? String(Math.round(r.rating)) : '', date: r.posted?.toISOString().slice(0, 10) ?? '', by: r.auto ? 'auto' : 'editor' } }));
};
