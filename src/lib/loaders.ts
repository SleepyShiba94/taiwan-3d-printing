// Combines hand-written YAML with generated data files, so pages see one list of brands, reviews and shops.
import { readFile } from 'node:fs/promises';
import YAML from 'yaml';

const yaml = async (f: string) => YAML.parse(await readFile(`src/data/${f}.yaml`, 'utf8'));
const json = async (f: string) => JSON.parse(await readFile(`src/data/generated/${f}.json`, 'utf8'));
const unknown = { value: null, evidence: 'unknown', sources: [] };

interface Line { name: string; material: string; colors?: number | null }
/** Brands we checked ourselves come first; the rest are listed from the Open Filament Database and marked basic. */
export async function loadBrands() {
  const own = (await yaml('brands')) as { id: string }[]; const db = await json('filament-db'); const seen = new Set(own.map((b) => b.id));
  const extra = (await yaml('brands-basic')) as { id: string; name: string; website: string; origin: string | null }[];
  const lines = (id: string): Line[] => db.lines[id] ?? [];
  const basic = [...db.brands, ...extra].filter((b: { id: string }) => !seen.has(b.id)).map((b: { id: string; name: string; website: string; origin: string | null }) => {
    const l = lines(b.id); const materials = [...new Set(l.map((x) => x.material))].sort(); const colors = l.reduce((n, x) => n + (x.colors ?? 0), 0); const source = { ...db.source, url: b.website, title: `${b.name} 官方網站`, publisher: undefined };
    return {
      id: b.id, name: b.name, website: b.website, segment: 'international', depth: 'basic', lines: l, last_verified: db.updated, tw_channels: [],
      summary: !l.length ? '目前只整理了買家評價；公司、產地、產品線與台灣通路尚未確認。' : `收錄 ${l.length} 條產品線${colors ? `、${colors} 種顏色` : ''}，材質包含 ${materials.slice(0, 5).join('、') || '尚未確認'}${materials.length > 5 ? ' 等' : ''}。公司、產地與台灣通路尚未確認。`,
      company: unknown, parent: unknown, manufacturing: unknown,
      hq_country: b.origin ? { value: b.origin, evidence: 'community', sources: [db.source], note: '開放線材資料庫標示的品牌所在地，本站尚未另外查證。' } : unknown,
      materials: materials.length ? { value: materials, evidence: 'community', sources: [db.source, source], note: '開放線材資料庫整理。' } : unknown,
    };
  });
  return [...own.map((b) => ({ ...b, lines: lines(b.id) })), ...basic];
}

interface StoreReview { id: string; brand_id: string; product: string; material: string | null; url: string; source_id: string; rating: number; posted?: string; sentiment: string; aspects: string[]; conditions?: string; summary: string; written?: boolean; thin?: boolean; p?: string; quote: string; accessed: string }
export async function loadReviews() {
  const labels = new Map(((await yaml('review-sources')) as { id: string; label: string; site: string }[]).map((s) => [s.id, s]));
  const auto = ((await json('store-reviews')).reviews as StoreReview[]).filter((r) => !r.thin).map(({ source_id, written, thin: _thin, p: _p, material, ...r }) => ({
    ...r, material: material ?? undefined, title: `${labels.get(source_id)!.site} 商品評價`, platform: 'store', source_type: 'customer', source_label: labels.get(source_id)!.label, author_type: 'individual', auto: !written,
  }));
  return [...((await yaml('reviews')) as { id: string }[]), ...auto];
}

/** Store reviews that are counted per brand but not listed: one general word of praise, or waiting for a person to read them. */
export async function shortReviewCounts() {
  const m = new Map<string, number>(); for (const r of (await json('store-reviews')).reviews as StoreReview[]) if (r.thin) m.set(r.brand_id, (m.get(r.brand_id) ?? 0) + 1); return m;
}

export interface UpdateRun { date: string; mode: string; steps: { label: string; ok: boolean }[]; changes: { label: string; total: number; added: number; removed: number; examples: string[] }[] }
export async function loadHistory(): Promise<UpdateRun[]> { return json('history').catch(() => []); }

export async function loadStores() { return (await json('stores')).stores as { id: string }[]; }
