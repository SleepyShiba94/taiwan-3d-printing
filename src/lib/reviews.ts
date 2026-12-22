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

interface Rankable { auto?: boolean; aspects: unknown[]; conditions?: string; sentiment: string; source_type: string; posted?: Date }
/** What helps a buyer most comes first: tests and edited entries, then entries with settings, several points or a problem. Newer wins ties. */
export const usefulness = (r: Rankable) => (r.auto ? 0 : 6) + (r.source_type === 'independent-test' ? 2 : 0) + (r.conditions ? 2 : 0) + Math.min(r.aspects.length, 4) + (['negative', 'mixed'].includes(r.sentiment) ? 2 : 0);
export const byUsefulness = (a: Rankable, b: Rankable) => usefulness(b) - usefulness(a) || (b.posted?.getTime() ?? 0) - (a.posted?.getTime() ?? 0);
