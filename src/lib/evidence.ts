import { z } from 'astro/zod';

export const Source = z.object({
  url: z.url({ protocol: /^https?$/ }),
  title: z.string().min(1),
  accessed: z.coerce.date(),
  publisher: z.string().min(1).optional(),
  /** Short verbatim excerpt from the source that supports the claim. */
  quote: z.string().min(1).max(300).optional(),
});

export const Evidence = z.enum(['verified', 'claim', 'community', 'unknown']);

export const Fact = <T extends z.ZodType>(valueSchema: T) =>
  z
    .object({
      value: valueSchema.nullable(),
      evidence: Evidence,
      sources: z.array(Source),
      note: z.string().min(1).optional(),
    })
    .refine((fact) => fact.evidence === 'unknown' || fact.sources.length >= 1, {
      message: 'Facts with evidence other than unknown require at least one source.',
      path: ['sources'],
    });

export type SourceValue = z.infer<typeof Source>;
export type EvidenceValue = z.infer<typeof Evidence>;
export type FactValue<T> = {
  value: T | null;
  evidence: EvidenceValue;
  sources: SourceValue[];
  note?: string;
};
