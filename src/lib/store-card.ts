// The shop card and its compact data format. Used at build time and in the browser, so there is one template and a small download.
import { mapsNameUrl, mapsUrl } from '../../scripts/lib/stores.mjs';
import { esc, logoHtml, type LogoFile } from './logo-html';

export interface ShopType { label: string; usual: string }
export interface Shop {
  id: string; name: string; branch?: string; chain?: string; type: string; city: string; district?: string; address?: string; phone?: string; hours?: string; website?: string; facebook?: string; goods?: string;
  small_qty?: boolean; online?: boolean; registered?: boolean; wholesale?: boolean; maker?: boolean; lat?: number; lon?: number; origin: 'curated' | 'official' | 'osm' | 'overture' | 'registry'; community?: boolean; checked: string; codes?: string[]; tax_id?: string; logo?: LogoFile | null;
}
export interface Pack { types: Record<string, ShopType>; trades: Record<string, string>; logos: LogoFile[]; centres: Record<string, [number, number]>; base: string; rows: unknown[][] }
const ORIGINS = ['curated', 'official', 'osm', 'overture', 'registry'] as const; const FLAGS = ['small_qty', 'online', 'registered', 'wholesale', 'maker'] as const;

export function packShops(shops: Shop[], meta: Omit<Pack, 'rows' | 'logos'>): Pack {
  const logos: LogoFile[] = []; const at = new Map<string, number>();
  const rows = shops.map((s) => {
    const area = `${s.city}${s.district ?? ''}`; let l = -1; if (s.logo) { l = at.get(s.logo.file) ?? -1; if (l < 0) { l = logos.push({ file: s.logo.file, w: s.logo.w, h: s.logo.h, dark: s.logo.dark }) - 1; at.set(s.logo.file, l); } }
    const flags = FLAGS.map((f) => (s[f] === undefined ? '-' : s[f] ? '1' : '0')).join('') + (s.community ? '1' : '0');
    const row: unknown[] = [s.id, s.name, s.type, s.city, s.district, s.address?.startsWith(area) ? s.address.slice(area.length) : s.address && `!${s.address}`, s.phone, flags === '-----0' ? '' : flags, s.lat && Math.round(s.lat * 1e5), s.lon && Math.round(s.lon * 1e5), ORIGINS.indexOf(s.origin), s.checked.replaceAll('-', ''), s.codes?.join(' '), l < 0 ? '' : l, s.tax_id, s.website, s.facebook?.replace(/^https?:\/\/(?:www\.|m\.|zh-tw\.)?facebook\.com\//, ''), s.chain, s.branch, s.hours, s.goods].map((v) => v ?? '');
    while (row.at(-1) === '') row.pop(); return row;
  });
  return { ...meta, logos, rows };
}
export function unpackShops(p: Pack): Shop[] {
  const o = (v: unknown) => (v === '' || v === undefined ? undefined : v as never);
  return p.rows.map((r) => {
    const f = String(r[7] || '-----0'); const flag = (i: number) => (f[i] === '-' ? undefined : f[i] === '1'); const a = o(r[5]) as string | undefined; const d = String(r[11]);
    return { id: r[0] as string, name: r[1] as string, type: r[2] as string, city: r[3] as string, district: o(r[4]), address: a === undefined ? undefined : a[0] === '!' ? a.slice(1) : `${r[3]}${r[4] ?? ''}${a}`, phone: o(r[6]), small_qty: flag(0), online: flag(1), registered: flag(2), wholesale: flag(3), maker: flag(4), community: flag(5), lat: r[8] ? Number(r[8]) / 1e5 : undefined, lon: r[9] ? Number(r[9]) / 1e5 : undefined, origin: ORIGINS[r[10] as number], checked: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`, codes: (o(r[12]) as string | undefined)?.split(' '), logo: r[13] === '' || r[13] === undefined ? null : p.logos[r[13] as number], tax_id: o(r[14]), website: o(r[15]), facebook: r[16] ? `https://www.facebook.com/${r[16]}` : undefined, chain: o(r[17]), branch: o(r[18]), hours: o(r[19]), goods: o(r[20]) };
  });
}

export const shopTitle = (s: Shop) => `${s.name}${s.branch && !s.name.includes(s.branch) ? ` ${s.branch}` : ''}`;
export const originNote: Record<Shop['origin'], string> = { curated: '本站人工查證', official: '官方門市清單', osm: 'OpenStreetMap 地圖', overture: 'Overture 開放地圖', registry: '政府營業登記' };
const source = (s: Shop) => (s.origin === 'curated' && s.community ? '黃頁或經銷名單' : originNote[s.origin]);
const day = (d: string) => d.replaceAll('-', '/').replace(/\/0/g, '/');
/** What the business told the tax office it trades in. Better than a guess from the shop name. */
export const tradesOf = (s: Shop, trades: Pack['trades']) => (s.codes ?? []).map((c) => trades[c]).filter((t) => t && !/^未分類|購物及郵購/.test(t)).slice(0, 3);
export const retail = (s: Shop) => s.small_qty ?? (s.codes?.some((c) => /^4[78]/.test(c)) ? 'registered' : undefined);
const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, '')}`;
const site = (s: Shop) => /shopee|ruten/.test(s.website ?? '') ? '網路賣場' : /facebook/.test(s.website ?? '') ? '粉絲專頁' : '網站';

export function shopCard(s: Shop, ctx: { types: Pack['types']; trades: Pack['trades']; base: string }, distance = '') {
  const t = ctx.types[s.type]; const title = shopTitle(s); const byName = mapsNameUrl(s); const sells = tradesOf(s, ctx.trades); const r = retail(s);
  const missing = [!s.address && '門牌', !s.phone && '電話', !s.hours && '營業時間', r === undefined && '能否零買'].filter(Boolean).join('、');
  const goods = s.goods ?? (sells.length ? `登記販售：${sells.join('、')}` : `這類店通常有：${t.usual}`);
  const kind = s.maker ? '製造廠，零買先問' : s.wholesale && r !== true ? '批發為主，零買先問' : '';
  return `<article class="card store" id="${esc(s.id)}" data-filter-card data-type="${s.type}" data-kind="${s.type}" data-city="${s.city}" data-district="${esc(s.district)}">
<div class="store-head">${logoHtml(s.logo, title, ctx.base, '', s.type)}<div><h3><a href="${ctx.base}stores/shop/?id=${encodeURIComponent(s.id)}&amp;city=${encodeURIComponent(s.city)}">${esc(title)}</a></h3><p class="meta">${t.label}・${s.city}${esc(s.district)}${distance ? `・<strong>${distance}</strong>` : ''}</p></div></div>
<p class="store-where">${s.address ? `${esc(s.address)}${s.registered ? '<span class="meta">（登記地址）</span>' : ''}` : '<span class="meta">看地圖上的位置</span>'}</p>
${s.hours ? `<p>${esc(s.hours)}</p>` : ''}<p class="store-goods">${esc(goods)}</p>
${kind || r === true || s.online ? `<p class="review-tags">${r === true ? '<span class="tag">可少量購買</span>' : ''}${s.online ? '<span class="tag">有網購</span>' : ''}${kind ? `<span class="tag">${kind}</span>` : ''}</p>` : ''}
<p class="store-actions"><a class="button compact" href="${esc(mapsUrl(s))}" rel="noopener noreferrer" target="_blank" aria-label="在 Google Maps 查看 ${esc(title)}">Google Maps</a>${s.phone ? `<a class="button secondary compact" href="${tel(s.phone)}">${esc(s.phone)}</a>` : ''}${s.website ? `<a href="${esc(s.website)}" rel="noopener noreferrer nofollow" target="_blank">${site(s)}</a>` : ''}${s.facebook && site(s) !== '粉絲專頁' ? `<a href="${esc(s.facebook)}" rel="noopener noreferrer nofollow" target="_blank">粉絲專頁</a>` : ''}${byName ? `<a href="${esc(byName)}" rel="noopener noreferrer" target="_blank">用店名查評論</a>` : ''}<button type="button" class="link-button" data-save-shop="${esc(s.id)}" aria-pressed="false">收藏</button></p>
<p class="meta store-note">${s.origin === 'registry' ? '<strong>只有營業登記，不一定有店面。</strong>先看地圖街景再出發。' : ''}${missing ? `尚未確認：${missing}。` : ''}${source(s)} ${day(s.checked)}</p>
</article>`;
}

const variants = (t: string) => (t.includes('臺') ? `${t} ${t.replaceAll('臺', '台')}` : t);
export const shopData = (s: Shop): Record<string, string> => ({ type: s.type, kind: s.type, city: s.city, district: s.district ?? '', has: [s.phone && 'phone', (s.website || s.facebook) && 'web', s.hours && 'hours', s.origin !== 'registry' && 'place', ['curated', 'official'].includes(s.origin) && 'checked', retail(s) !== undefined && s.small_qty !== false && 'retail'].filter(Boolean).join(',') });
export const shopText = (s: Shop, p: Pick<Pack, 'types' | 'trades'>) => variants(`${s.name} ${s.branch ?? ''} ${p.types[s.type].label} ${p.types[s.type].usual} ${s.goods ?? ''} ${s.address ?? `${s.city}${s.district ?? ''}`} ${tradesOf(s, p.trades).join(' ')}`).toLocaleLowerCase('zh-Hant-TW');

/** Favourite shops stay on this device: no account needed. */
let saved: Set<string> | null = null;
export const savedShops = () => { if (!saved) { try { saved = new Set(JSON.parse(localStorage.getItem('saved-shops') ?? '[]') as string[]); } catch { saved = new Set(); } } return saved; };
export function toggleShop(id: string) { const s = savedShops(); if (!s.delete(id)) s.add(id); try { localStorage.setItem('saved-shops', JSON.stringify([...s])); } catch { /* storage is off */ } return s.has(id); }
export function paintSaved(root: ParentNode) { root.querySelectorAll<HTMLElement>('[data-save-shop]').forEach((b) => { const on = savedShops().has(b.dataset.saveShop!); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '★ 已收藏' : '☆ 收藏'; }); }
export function watchSaved(root: HTMLElement, changed?: () => void) { root.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-save-shop]'); if (!b) return; toggleShop(b.dataset.saveShop!); paintSaved(root); changed?.(); }); }

export function shopRows(p: Pack) {
  const list = unpackShops(p);
  return list.map((s) => { const c = s.lat ? [s.lat, s.lon!] : p.centres[`${s.city}${s.district ?? ''}`]; let k: string | undefined; const base = shopData(s); return { get d() { return savedShops().has(s.id) ? { ...base, has: `${base.has},saved` } : base; }, get k() { return (k ??= shopText(s, p)); }, at: c as [number, number] | undefined, rough: !s.lat, h: (distance = '') => shopCard(s, p, distance) }; });
}
