import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { loadBrands, loadReviews, loadStores } from './lib/loaders';
import { Evidence, Fact, Source } from './lib/evidence';
import { partGroups, reviewAspectKeys, storeTypes, substituteGroups, troubleGroups, vendorKindKeys } from './lib/labels';

const id = z.string().min(1).regex(/^[a-z0-9][a-z0-9-]*$/);
const date = z.coerce.date();
// Only http(s) links: rejects javascript:, data: and other schemes that could run code from a bad data edit.
const url = z.url({ protocol: /^https?$/ });
const cities = z.enum([
  '基隆市', '臺北市', '新北市', '桃園市', '新竹市', '新竹縣', '苗栗縣',
  '臺中市', '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣', '臺南市',
  '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣',
]);

const keysOf = <T extends object>(o: T) => Object.keys(o) as [Extract<keyof T, string>, ...Extract<keyof T, string>[]];

const channel = z.object({
  name: z.string().min(1),
  url,
  /**
   * official-store: the brand's own store. brand-listed-reseller: listed on the brand's own reseller page.
   * seller-claimed-agent: the seller says it is an agent/authorized, not confirmed by the brand.
   * retailer / platform: simply sells the product.
   */
  kind: z.enum(['official-store', 'brand-listed-reseller', 'seller-claimed-agent', 'retailer', 'platform']),
  note: z.string().min(1).optional(),
  sources: z.array(Source).min(1),
});

const brands = defineCollection({
  loader: loadBrands,
  schema: z.object({
    id,
    name: z.string().min(1),
    name_zh: z.string().min(1).optional(),
    website: url,
    /** tw-company: operated by a Taiwan-registered company (registry or the company's own legal page). */
    segment: z.enum(['tw-company', 'international']),
    summary: z.string().min(1),
    company: Fact(z.object({
      legal_name: z.string().min(1),
      registry_id: z.string().min(1).optional(),
      location: z.string().min(1),
    })),
    parent: Fact(z.string().min(1)),
    manufacturing: Fact(z.array(z.string().length(2).toUpperCase())),
    hq_country: Fact(z.string().length(2).toUpperCase()),
    materials: Fact(z.array(z.string().min(1))),
    tw_channels: z.array(channel),
    notes: z.string().min(1).optional(),
    last_verified: date,
    /** basic: only listed in the Open Filament Database; company, origin and Taiwan channels not checked yet. */
    depth: z.enum(['checked', 'basic']).default('checked'),
    lines: z.array(z.object({ name: z.string().min(1), material: z.string().min(1), colors: z.number().int().nullable().optional(), nozzle: z.string().nullable().optional(), bed: z.string().nullable().optional(), density: z.number().nullable().optional() })).default([]),
  }),
});

const printerBrands = defineCollection({
  loader: file('src/data/printer-brands.yaml'),
  schema: z.object({
    id,
    name: z.string().min(1),
    website: url,
    tw_channels: z.array(channel),
    official_support_url: url.optional(),
    service: Fact(z.string().min(1)),
    warranty: Fact(z.string().min(1)),
    last_verified: date,
    // Exact brand labels as written in the NCC approval list (scripts/fetch-ncc.mjs).
    ncc_brands: z.array(z.string().min(1)).optional(),
  }),
});

const vendors = defineCollection({
  loader: file('src/data/vendors.yaml'),
  schema: z
    .object({
      id,
      name: z.string().min(1),
      url,
      kinds: z.array(z.enum(vendorKindKeys)).min(1),
      /** Where the shop is based or ships from. Omitted means Taiwan. */
      region: z.enum(['tw', 'cross-border']).default('tw'),
      /** What it is useful for in 3D printing, in plain words. */
      good_for: z.string().min(1).max(120).optional(),
      search_terms: z.array(z.string().min(1)).optional(),
      min_order_note: z.string().min(1).optional(),
      city: cities.optional(),
      address: z.string().min(1).optional(),
      repair_claim: z.string().min(1).optional(),
      physical_store: z.boolean(),
      notes: z.string(),
      evidence: Evidence,
      sources: z.array(Source),
      last_verified: date,
    })
    .refine((vendor) => vendor.evidence === 'unknown' || vendor.sources.length >= 1, {
      message: 'Vendor entries with evidence other than unknown require at least one source.',
      path: ['sources'],
    }),
});

const makerspaces = defineCollection({
  loader: file('src/data/makerspaces.yaml'),
  schema: z.object({
    id,
    name: z.string().min(1),
    city: cities,
    address: z.string().min(1),
    /**
     * bookable: public can book/rent machine time; certification: after training/approval;
     * workshops: public classes/events only; restricted: mainly students/teachers; contact: rules not published, ask first.
     */
    access: z.enum(['bookable', 'certification', 'workshops', 'restricted', 'contact']),
    public_use: Fact(z.string().min(1)),
    fees: Fact(z.string().min(1)).optional(),
    url,
    last_verified: date,
  }),
});

const courses = defineCollection({
  loader: file('src/data/courses.yaml'),
  schema: z.object({
    id,
    name: z.string().min(1),
    provider: z.string().min(1),
    kind: z.enum(['government', 'university', 'community-college', 'private', 'online']),
    city: z.union([cities, z.literal('online')]).optional(),
    start: date.optional(),
    end: date.optional(),
    hours: z.number().positive().optional(),
    fee_twd: z.number().nonnegative().optional(),
    /** registering: sign-up open; available: self-paced online; status is as of last_verified. */
    status: z.enum(['registering', 'upcoming', 'in-progress', 'ended', 'cancelled', 'available', 'unknown']).default('unknown'),
    notes: z.string().min(1).optional(),
    url,
    sources: z.array(Source).min(1),
    last_verified: date,
  }),
});

const events = defineCollection({
  loader: file('src/data/events.yaml'),
  schema: z.object({
    id,
    name: z.string().min(1),
    organizer: z.string().min(1),
    start: date.optional(),
    end: date.optional(),
    typical_month: z.number().int().min(1).max(12).optional(),
    venue: z.string().min(1),
    city: cities,
    relevance: z.enum(['core', 'related']),
    notes: z.string().min(1).optional(),
    url,
    sources: z.array(Source).min(1),
    last_verified: date,
  }),
});

const communities = defineCollection({
  loader: file('src/data/communities.yaml'),
  schema: z.object({
    id,
    name: z.string().min(1),
    platform: z.string().min(1),
    url,
    focus: z.string().min(1),
    /** vendor-run channels are 'claim'. */
    evidence: z.enum(['community', 'claim']),
    sources: z.array(Source).min(1),
    last_verified: date,
  }),
});

const guides = defineCollection({
  loader: glob({ base: './src/content/guides', pattern: '**/*.{md,mdx}' }),
  schema: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
    updated: date,
    sources: z.array(Source).min(1),
  }),
});

const priceSources = defineCollection({
  loader: file('src/data/price-sources.yaml'),
  schema: z.object({
    id,
    brand_id: id,
    product: z.string().min(1),
    material: z.string().min(1),
    weight_g: z.number().positive(),
    seller: z.string().min(1),
    url,
    method: z.enum(['json-ld', 'shopify', 'woocommerce', 'html-pattern']),
    data_url: url.optional(),
    variant: z.string().min(1).optional(),
    pattern: z.string().min(1).optional(),
  }),
});

const generatedCourses = defineCollection({
  loader: file('src/data/generated/courses.json'),
  schema: z.object({
    id,
    name: z.string().min(1),
    provider: z.string().min(1),
    program: z.enum(['產業人才投資方案', '分署自辦在職訓練']),
    city: z.union([cities, z.literal('線上'), z.literal('其他')]),
    course_code: z.string().min(1),
    hours: z.number().nonnegative(),
    /** Full training fee per person (before subsidy). */
    fee_twd: z.number().nonnegative(),
    /** Amount the student pays (branch-run courses publish this split). */
    student_fee_twd: z.number().nonnegative().optional(),
    start: date,
    end: date,
    topic: z.enum(['printing', 'modeling', 'scanning']),
    url,
    source: Source,
  }),
});

const prices = defineCollection({
  loader: file('src/data/generated/prices.json'),
  schema: z.object({
    id,
    brand_id: id,
    product: z.string().min(1),
    material: z.string().min(1),
    weight_g: z.number().positive(),
    seller: z.string().min(1),
    source_id: id,
    price_twd: z.number().nonnegative(),
    currency: z.literal('TWD'),
    url,
    captured_at: date,
    method: z.enum(['json-ld', 'shopify', 'woocommerce', 'html-pattern', 'manual']),
    source: Source,
  }),
});

// Common hardware/consumables: what to look for (each tip sourced) — listings live in part-listings.yaml.
const parts = defineCollection({
  loader: file('src/data/parts.yaml'),
  schema: z.object({
    id,
    name: z.string().min(1),
    group: z.enum(keysOf(partGroups)),
    use: z.string().min(1),
    tips: z.array(z.object({ text: z.string().min(1), sources: z.array(Source).min(1) })),
    order: z.number().int(),
  }),
});

// Dated price snapshots of specific Taiwan listings. Origin only when the page states it (廠商宣稱).
const partListings = defineCollection({
  loader: file('src/data/part-listings.yaml'),
  schema: z.object({
    id,
    item: id,
    seller: z.string().min(1),
    url,
    title: z.string().min(1),
    spec: z.string().min(1),
    pack_qty: z.number().positive(),
    pack_unit: z.enum(['pcs', 'm', 'g', 'ml', 'set']),
    price_twd: z.number().positive(),
    brand: z.string().min(1).nullable(),
    origin_quote: z.string().min(1).nullable(),
    captured_at: date,
  }),
});

// Individual usage reports and tests. One item per person/test and product; summaries are our own words.
// Pages show source_label; url, quote and accessed stay in the data so every item can be re-checked (npm run data:quotes).
const reviews = defineCollection({
  loader: loadReviews,
  schema: z.object({
    id,
    brand_id: id,
    product: z.string().min(1).nullable().optional(),
    material: z.string().min(1).optional(),
    url,
    title: z.string().min(1),
    platform: z.string().min(1),
    /** customer: someone who used it; independent-test: measured or side-by-side test; editorial: media hands-on; manufacturer: maker or seller. */
    source_type: z.enum(['customer', 'independent-test', 'editorial', 'manufacturer']),
    /** Shown as 「來源：…」. */
    source_label: z.string().min(2),
    posted: date.optional(),
    author_type: z.enum(['individual', 'vendor', 'sponsored', 'unknown']),
    sentiment: z.enum(['positive', 'mixed', 'negative', 'question']),
    aspects: z.array(z.enum(reviewAspectKeys)),
    conditions: z.string().min(1).max(100).optional(),
    summary: z.string().min(1).max(120),
    /** Short verbatim excerpt for verification only; never displayed. */
    quote: z.string().min(4).max(300).optional(),
    accessed: date,
    /** Organised by fixed rules from a shop's public buyer reviews (scripts/build-reviews.mjs), not written by an editor. */
    auto: z.boolean().default(false),
    rating: z.number().min(1).max(5).optional(),
  }),
});

const QuotedSource = z.object({ url, title: z.string().min(1), publisher: z.string().min(1).optional(), accessed: date, quote: z.string().min(4).max(400) });

// Symptom-first help. Every step carries its own source and quote.
const troubleshooting = defineCollection({
  loader: file('src/data/troubleshooting.yaml'),
  schema: z.object({
    id,
    title: z.string().min(1),
    short: z.string().min(1),
    group: z.enum(keysOf(troubleGroups)),
    order: z.number().int(),
    keywords: z.array(z.string().min(1)).min(1),
    cause: z.string().min(1),
    steps: z.array(z.object({ text: z.string().min(1), source: QuotedSource })).min(2),
    parts: z.array(id),
    /** ids in shopping.yaml for things without a price table */
    goods: z.array(id).default([]),
    /** true: every step is a setting, a check or a clean with what people already have */
    no_purchase: z.boolean().default(false),
    caution: z.string().min(1).nullable(),
  }),
});

// What to use when the usual product is unavailable or too expensive.
const substitutes = defineCollection({
  loader: file('src/data/substitutes.yaml'),
  schema: z.object({
    id,
    item: z.string().min(1),
    group: z.enum(keysOf(substituteGroups)),
    options: z.array(z.object({ name: z.string().min(1), fit: z.string().min(1), limits: z.string().min(1), where: z.string().min(1).optional(), sources: z.array(QuotedSource).min(1) })).min(1),
  }),
});

// Physical shops: hand-checked, official branch lists and OpenStreetMap (scripts/build-stores.mjs). Missing fields are shown as 尚未確認.
const stores = defineCollection({
  loader: loadStores,
  schema: z.object({
    id: z.string().min(1), name: z.string().min(1), chain: z.string().optional(), branch: z.string().optional(), type: z.enum(keysOf(storeTypes)),
    city: cities, district: z.string().optional(), address: z.string().optional(), phone: z.string().optional(), hours: z.string().optional(), website: url.optional(),
    goods: z.string().optional(), small_qty: z.boolean().optional(), online: z.boolean().optional(), lat: z.number().optional(), lon: z.number().optional(),
    evidence: z.enum(['verified', 'claim', 'community']), checked: date, facebook: url.optional(), tax_id: z.string().regex(/^\d{8}$/).optional(), codes: z.array(z.string()).optional(), registered: z.boolean().optional(), wholesale: z.boolean().optional(), maker: z.boolean().optional(), origin: z.enum(['curated', 'official', 'osm', 'overture', 'registry']), source: Source,
  }),
});

const shopping = defineCollection({
  loader: file('src/data/shopping.yaml'),
  schema: z.object({ id, name: z.string().min(1), words: z.string(), types: z.array(z.enum(keysOf(storeTypes))).min(1), ask: z.string().min(1), part: id.optional(), /** other parts bought at the same shops */ also: z.array(id).optional() }),
});

export const collections = {
  stores,
  shopping,
  brands,
  parts,
  part_listings: partListings,
  reviews,
  troubleshooting,
  substitutes,
  printer_brands: printerBrands,
  vendors,
  makerspaces,
  courses,
  events,
  communities,
  guides,
  price_sources: priceSources,
  generated_courses: generatedCourses,
  prices,
};
