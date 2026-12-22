import type { reviewAspects } from './labels';

type Aspect = keyof typeof reviewAspects;
interface ReviewLike { brand_id: string; sentiment: string; aspects: Aspect[]; source_type: string; material?: string }

/** Below this many independent items we show the items but refuse to summarise them. */
export const MIN_FOR_SUMMARY = 3;

const top = (items: ReviewLike[], n = 3): [Aspect, number][] => {
  const counts = new Map<Aspect, number>();
  for (const item of items) for (const a of new Set(item.aspects)) counts.set(a, (counts.get(a) ?? 0) + 1);
  return [...counts].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).slice(0, n);
};

/** Counts only: no invented score. Maker/seller statements are never counted as user experience. */
export function summarizeReviews(all: ReviewLike[]) {
  const items = all.filter((r) => r.source_type !== 'manufacturer');
  const of = (s: string) => items.filter((r) => r.sentiment === s);
  return {
    total: items.length, positive: of('positive').length, mixed: of('mixed').length, negative: of('negative').length,
    enough: items.length >= MIN_FOR_SUMMARY,
    praised: top(of('positive')), problems: top([...of('mixed'), ...of('negative')]),
  };
}
