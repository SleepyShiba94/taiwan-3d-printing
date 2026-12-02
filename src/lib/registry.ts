import { z } from 'astro/zod';
import raw from '../data/generated/registry.json';

const factory = z.object({
  name: z.string(),
  registration_no: z.string(),
  district: z.string().nullable(),
  industries: z.array(z.string()),
  products: z.array(z.string()),
});

const company = z.object({
  registry_id: z.string().regex(/^\d{8}$/),
  name: z.string().nullable(),
  status: z.string().nullable(),
  setup_date: z.string().nullable(),
  paid_in_capital_twd: z.number().nullable(),
  district: z.string().nullable(),
  issued_shares: z.number().nullable(),
  corporate_directors: z.array(z.object({ position: z.string(), entity: z.string(), shares: z.number().nullable(), share_pct: z.number().nullable() })),
  directors_total: z.number(),
  factories: z.array(factory),
  same_address_factories: z.array(factory),
  prc_investment: z.array(z.object({ approved: z.string().nullable(), investor: z.string(), type: z.string(), industry: z.string() })),
  foreign_investment_approved: z.string().nullable(),
  used_by: z.array(z.string()),
});

const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
// Each list carries its own `accessed`: a list whose host refused the weekly job keeps its last successful date.
const dataset = z.object({ url: z.url(), title: z.string(), publisher: z.string(), accessed: isoDay.optional() }).passthrough();

const registrySchema = z.object({
  accessed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  datasets: z.object({
    gcis: dataset,
    factories: dataset.extend({ version: z.string(), rows: z.number() }),
    prc: dataset.extend({ coverage_until: z.string().nullable(), modified: z.string().nullable() }),
    foreign: dataset.extend({ modified: z.string().nullable() }),
  }),
  companies: z.record(z.string(), company),
});

export type RegistryCompany = z.infer<typeof company>;
export type RegistryFactory = z.infer<typeof factory>;

/** Validated at build time: a malformed generated file fails the build instead of rendering wrong facts. */
export const registry = registrySchema.parse(raw);

export const registryFor = (registryId?: string | null): RegistryCompany | undefined =>
  registryId ? registry.companies[registryId] : undefined;

/** One-line summaries used by the comparison table. */
export function capitalSummary(c: RegistryCompany | undefined) {
  if (!c) return { label: '不適用', tone: 'unknown' as const };
  if (c.prc_investment.length) return { label: '列於陸資名錄', tone: 'prc' as const };
  if (c.foreign_investment_approved) return { label: '有僑外資／陸資核准紀錄', tone: 'foreign' as const };
  return { label: '兩份名錄皆未列', tone: 'none' as const };
}

export function factorySummary(c: RegistryCompany | undefined) {
  if (!c) return { label: '不適用', tone: 'unknown' as const };
  if (c.factories.length) return { label: `名下 ${c.factories.length} 座登記工廠`, tone: 'yes' as const };
  return { label: '名下查無登記工廠', tone: 'none' as const };
}

export const FACTORY_THRESHOLD_SOURCE = {
  url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0030117',
  title: '工廠從事物品製造加工範圍及面積電力容量熱能規模認定標準 第 3 條',
  accessed: new Date('2026-12-02'),
  publisher: '全國法規資料庫',
  quote: '前款工廠以外之工廠，一定面積指廠房面積達一百五十平方公尺以上；一定電力容量、熱能指馬力與電熱合計達七十五千瓦以上。',
};
