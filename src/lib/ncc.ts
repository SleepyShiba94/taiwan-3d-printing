import { z } from 'astro/zod';
import raw from '../data/generated/ncc.json';

const approval = z.object({
  brand_id: z.string(),
  brand_label: z.string().nullable(),
  device: z.string().nullable(),
  model: z.string().nullable(),
  applicant: z.string().nullable(),
  manufacturer: z.string().nullable(),
  approved: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  certificate: z.string().nullable(),
  valid: z.boolean(),
});

const nccSchema = z.object({
  accessed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dataset: z.object({ url: z.url(), title: z.string(), publisher: z.string(), modified: z.string().nullable(), rows: z.number() }),
  approvals: z.array(approval),
});

export type NccApproval = z.infer<typeof approval>;

/** Validated at build time so a malformed generated file fails the build. */
export const ncc = nccSchema.parse(raw);

export const nccFor = (brandId: string) => ncc.approvals.filter((a) => a.brand_id === brandId);

/** Distinct values with counts, most frequent first (for "申請廠商：A（12 筆）、B（3 筆）"). */
export function tally(values: Array<string | null>) {
  const counts = new Map<string, number>();
  for (const v of values) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count }));
}
