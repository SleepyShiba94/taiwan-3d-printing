// "What changed" items for /updates/ and the Atom feed, derived only from dated data already on the site.
import { pricePerKg } from './catalog';

export interface UpdateItem {
  id: string;           // stable, used as Atom <id>
  date: Date;
  kind: 'price-change' | 'price-new' | 'ncc' | 'review';
  title: string;
  summary: string;
  path?: string;        // internal path (without base)
  url?: string;         // external URL
}

export const kindLabels: Record<UpdateItem['kind'], string> = {
  'price-change': '價格變動',
  'price-new': '新增價格來源',
  ncc: 'NCC 新審驗型號',
  review: '新增線材評價',
};

interface PriceLike { source_id: string; brand_id: string; product: string; seller: string; price_twd: number; weight_g: number; captured_at: Date; url: string }
interface NccLike { brand_id: string; model: string | null; device: string | null; applicant: string | null; approved: string | null; certificate: string | null }
interface ReviewLike { id: string; brand_id: string; title: string; platform: string; accessed: Date; url: string; source_label?: string }

const day = 86_400_000;

export function buildUpdates(input: {
  prices: PriceLike[];
  ncc: NccLike[];
  reviews: ReviewLike[];
  brandName: (id: string) => string;
  printerBrandName: (id: string) => string;
  today: Date;
  nccWindowDays?: number;
}): UpdateItem[] {
  const items: UpdateItem[] = [];

  // Prices: per source, compare each snapshot with the one before it.
  const bySource = new Map<string, PriceLike[]>();
  // Sources first seen on the same day are reported as one item, so a batch of new sources does not flood the list.
  const newByDay = new Map<string, Array<{ sourceId: string; p: PriceLike; kg: number }>>();
  for (const p of input.prices) bySource.set(p.source_id, [...(bySource.get(p.source_id) ?? []), p]);
  for (const [sourceId, list] of bySource) {
    const sorted = [...list].sort((a, b) => a.captured_at.getTime() - b.captured_at.getTime());
    sorted.forEach((p, i) => {
      const kg = pricePerKg(p.price_twd, p.weight_g);
      const iso = p.captured_at.toISOString().slice(0, 10);
      if (i === 0) {
        newByDay.set(iso, [...(newByDay.get(iso) ?? []), { sourceId, p, kg }]);
        return;
      }
      const prev = sorted[i - 1];
      if (prev.price_twd === p.price_twd && prev.weight_g === p.weight_g) return;
      const diff = kg - pricePerKg(prev.price_twd, prev.weight_g);
      items.push({ id: `price-${sourceId}-${iso}`, date: p.captured_at, kind: 'price-change', title: `${p.product}：每公斤${diff > 0 ? '漲' : '降'} NT$ ${Math.abs(diff).toLocaleString('zh-TW')}`, summary: `${p.seller} 由 NT$ ${prev.price_twd.toLocaleString('zh-TW')} 變為 NT$ ${p.price_twd.toLocaleString('zh-TW')}（${iso} 快照）。`, path: '/prices/', url: p.url });
    });
  }

  for (const [iso, list] of newByDay) {
    const fmt = ({ p, kg }: { p: PriceLike; kg: number }) => `${p.product}（${p.seller} NT$ ${p.price_twd.toLocaleString('zh-TW')}，約 NT$ ${kg.toLocaleString('zh-TW')}/kg）`;
    if (list.length === 1) {
      const [{ sourceId, p }] = list;
      items.push({ id: `price-new-${sourceId}`, date: p.captured_at, kind: 'price-new', title: `${p.product}：開始追蹤價格`, summary: `${fmt(list[0])}，${iso} 快照。`, path: '/prices/', url: p.url });
    } else {
      const sorted = [...list].sort((a, b) => a.p.product.localeCompare(b.p.product, 'zh-TW'));
      items.push({ id: `price-new-${iso}`, date: sorted[0].p.captured_at, kind: 'price-new', title: `新增 ${list.length} 筆線材價格追蹤`, summary: `${sorted.map(({ p, kg }) => `${p.product}（約 NT$ ${kg.toLocaleString('zh-TW')}/kg）`).join('、')}；${iso} 快照，賣家與售價見價格頁。`, path: '/prices/' });
    }
  }

  // NCC approvals within the window (new printer models reaching Taiwan).
  const windowStart = input.today.getTime() - (input.nccWindowDays ?? 180) * day;
  for (const a of input.ncc) {
    if (!a.approved) continue;
    const d = new Date(`${a.approved}T00:00:00Z`);
    if (d.getTime() < windowStart || d.getTime() > input.today.getTime() + day) continue;
    items.push({ id: `ncc-${a.certificate ?? a.model}`, date: d, kind: 'ncc', title: `${input.printerBrandName(a.brand_id)} ${a.device ?? ''} ${a.model ?? ''} 通過 NCC 審驗`.replace(/\s+/g, ' ').trim(), summary: `申請廠商：${a.applicant ?? '未列'}。審驗日期 ${a.approved}。`, path: '/printers/' });
  }

  // Reviews: one item per collection day, so a research batch does not flood the list.
  const reviewsByDay = new Map<string, ReviewLike[]>();
  for (const r of input.reviews) { const iso = r.accessed.toISOString().slice(0, 10); reviewsByDay.set(iso, [...(reviewsByDay.get(iso) ?? []), r]); }
  for (const [iso, list] of reviewsByDay) {
    if (list.length === 1) {
      const [r] = list;
      items.push({ id: `review-${r.id}`, date: r.accessed, kind: 'review', title: `${input.brandName(r.brand_id)}：新增一則使用經驗`, summary: `來源：${r.source_label ?? r.platform}。`, path: `/filaments/${r.brand_id}/` });
    } else {
      const brands = [...new Set(list.map((r) => input.brandName(r.brand_id)))];
      items.push({ id: `reviews-${iso}`, date: list[0].accessed, kind: 'review', title: `新增 ${list.length} 則線材評價`, summary: `涵蓋 ${brands.slice(0, 8).join('、')}${brands.length > 8 ? ` 等 ${brands.length} 個品牌` : ''}。`, path: '/reviews/' });
    }
  }

  return items.sort((a, b) => b.date.getTime() - a.date.getTime() || a.id.localeCompare(b.id));
}

/** Escapes text for XML. */
export const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
