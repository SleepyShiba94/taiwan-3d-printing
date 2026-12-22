// Reviews written by members: on every brand page (one brand) and on /reviews/ (all brands). The static page stays useful if the API is unavailable.
import { PRINT_MATERIALS } from '../lib/model-options';
import { api, done, fmtDay, h, loginPanel, run, session, type Session } from './app';

interface Row { id: string; brandId: string; product: string; material: string; printer: string; settings: string; temp: number | null; speed: number | null; dried: string; score: number; body: string; pros: string; cons: string; status: string; createdAt: number; updatedAt: number | null; name: string | null; handle: string | null; helpful: number; voted: number; own: number }
interface Data { counts: Record<string, [number, number]>; total: number; average: number | null; reviews: Row[]; mine: Row[]; pageSize: number }
const box = document.querySelector<HTMLElement>('#member-reviews');
const WORDS = ['', '很不推薦', '不太好用', '普通', '好用', '非常推薦'];
const stars = (n: number) => h('span', { class: 'stars', role: 'img', 'aria-label': `${n} 顆星` }, '★'.repeat(Math.round(n)), h('i', {}, '★'.repeat(5 - Math.round(n))));

async function mount(el: HTMLElement) {
  const brand = el.dataset.brand ?? ''; const brands: [string, string][] = JSON.parse(el.dataset.brands ?? '[]'); const lines: [string, string][] = JSON.parse(el.dataset.lines ?? '[]'); const nameOf = new Map(brands);
  const DRAFT = `review-draft:${brand || 'any'}`; const keep = (f: HTMLFormElement) => { try { sessionStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(new FormData(f)))); } catch { /* storage is off */ } };
  const state = { stars: 0, text: '', sort: 'helpful', page: 1 }; let rows: Row[] = []; let data: Data; let s: Session;
  const query = () => `/api/filament-reviews?brand=${brand}&stars=${state.stars || ''}&text=${state.text}&sort=${state.sort}&page=${state.page}`;
  try { [data, s] = await Promise.all([api<Data>(query()), session()]); } catch { el.hidden = true; return; }

  const writer = h('div', { class: 'review-writer' }); const summary = h('div', { class: 'rating-summary' }); const filters = h('div', { class: 'review-filters' }); const list = h('div', { class: 'card-grid' }); const count = h('p', { class: 'meta', role: 'status' });
  const more = h('button', { type: 'button', class: 'button secondary', hidden: true, onclick: () => { state.page += 1; void refresh(true); } }, '看更多會員評價');

  /** Stars first: one tap opens the form, and "送出" already works. */
  function form(row?: Partial<Row>, onDone?: () => void): HTMLFormElement {
    const hint = h('span', { class: 'star-word' }, row?.score ? WORDS[row.score] : '點選星星'); const field = (label: string, input: HTMLElement) => h('label', { class: 'field' }, label, input);
    const extra = Boolean(row?.product || row?.material || row?.printer || row?.temp || row?.speed || row?.dried);
    const f = h('form', { class: 'card stack review-form', onsubmit: (e: Event) => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)) as Record<string, string>;
      if (!d.score) { hint.textContent = '請先點選 1–5 顆星'; return; }
      if (!s.user) { keep(f); if (!f.querySelector('.login-panel')) f.append(loginPanel(s, '登入後就能送出，你填的內容會保留')); f.querySelector<HTMLElement>('.login-panel a, .login-panel input')?.focus(); return; }
      void run(f.querySelector<HTMLButtonElement>('button[type=submit]')!, async () => {
        const r = await api<{ status: string }>(row?.id ? `/api/filament-reviews/${row.id}` : '/api/filament-reviews', row?.id ? 'PATCH' : 'POST', { ...d, brandId: brand || row?.brandId || d.brandId });
        try { sessionStorage.removeItem(DRAFT); } catch { /* storage is off */ }
        onDone?.(); state.page = 1; await refresh(); done(writer, r.status === 'approved' ? '已公開，謝謝你的評價！' : '已送出。內容含有連結或聯絡方式，管理者看過後公開。');
      }); } },
      !brand && !row?.id ? field('哪個品牌？', h('select', { name: 'brandId', required: true }, h('option', { value: '' }, '選擇品牌'), brands.map(([v, n]) => h('option', { value: v, selected: row?.brandId === v }, n)))) : null,
      h('fieldset', { class: 'star-input' }, h('legend', { class: 'visually-hidden' }, '整體滿意度'), [5, 4, 3, 2, 1].map((n) => [h('input', { type: 'radio', name: 'score', value: n, id: `st${n}${row?.id ?? ''}`, checked: row?.score === n, 'aria-label': `${n} 顆星，${WORDS[n]}`, onchange: () => { hint.textContent = WORDS[n]; } }), h('label', { for: `st${n}${row?.id ?? ''}`, title: `${n} 顆星`, 'aria-hidden': 'true' }, '★')]).flat()), hint,
      field('心得（可以不寫）', h('textarea', { name: 'body', rows: 3, maxlength: 1000, placeholder: '好印嗎？遇到什麼問題？寫幾個字也可以。' }, row?.body ?? '')),
      h('details', { class: 'optional', open: extra }, h('summary', {}, '補充產品與列印條件（全部選填）'), h('div', { class: 'tool-grid' },
        field('產品', h('input', { name: 'product', maxlength: 80, list: 'line-list', value: row?.product ?? '', placeholder: lines[0]?.[0] ? `例如：${lines[0][0]}` : '例如：PLA+ 白色', onchange: (e: Event) => { const m = lines.find(([n]) => n === (e.target as HTMLInputElement).value)?.[1]; const sel = f.elements.namedItem('material') as HTMLSelectElement; const fit = PRINT_MATERIALS.find((x) => x === m || (m && x.startsWith(m) && x.length < m.length + 5)); if (fit && !sel.value) sel.value = fit; } })),
        field('材料', h('select', { name: 'material' }, h('option', { value: '' }, '不填'), PRINT_MATERIALS.map((m) => h('option', { selected: row?.material === m }, m)))),
        field('印表機', h('input', { name: 'printer', maxlength: 60, value: row?.printer ?? '', placeholder: '例如：P2S' })), field('噴頭溫度（°C）', h('input', { name: 'temp', type: 'number', inputmode: 'numeric', value: row?.temp ?? '' })),
        field('列印速度（mm/s）', h('input', { name: 'speed', type: 'number', inputmode: 'numeric', value: row?.speed ?? '' })), field('有先烘乾嗎？', h('select', { name: 'dried' }, h('option', { value: '' }, '不填'), h('option', { value: 'yes', selected: row?.dried === 'yes' }, '有'), h('option', { value: 'no', selected: row?.dried === 'no' }, '沒有')))),
        lines.length ? h('datalist', { id: 'line-list' }, lines.map(([n]) => h('option', { value: n }))) : null),
      h('div', { class: 'button-row' }, h('button', { type: 'submit', class: 'button' }, row?.id ? '儲存修改' : '送出評價'), row?.id ? h('button', { type: 'button', class: 'button secondary', onclick: () => { onDone?.(); draw(); } }, '取消') : null),
      h('p', { class: 'meta' }, '只給星星也可以。收到免費試用品或本身是賣家，請在心得裡說明。'));
    return f;
  }

  function card(r: Row): HTMLElement {
    const facts = [r.printer, r.temp && `噴頭 ${r.temp}°C`, r.speed && `${r.speed} mm/s`, r.dried === 'yes' ? '有先烘乾' : r.dried === 'no' ? '沒有烘乾' : '', r.settings].filter(Boolean).join('・'); const what = [r.product, r.material && !r.product.toUpperCase().includes(r.material.toUpperCase()) ? r.material : ''].filter(Boolean).join('・');
    const words = [r.body, r.pros && `好用：${r.pros}`, r.cons && `問題：${r.cons}`].filter(Boolean).join('\n');
    const c = h('article', { class: 'card review', id: `r-${r.id}` }, h('p', { class: 'review-top' }, stars(r.score), !brand && nameOf.get(r.brandId) ? h('a', { href: `/filaments/${r.brandId}/` }, nameOf.get(r.brandId)!) : null, what ? h('strong', {}, what) : null),
      words ? h('p', { class: 'user-text review-text' }, words) : h('p', { class: 'meta review-text' }, '只給星等，沒有留言'), facts ? h('p', { class: 'meta' }, facts) : null,
      h('p', { class: 'meta' }, `來源：本站會員 ${r.name ?? ''}・${fmtDay(r.createdAt)}${r.updatedAt ? '（已修改）' : ''}`), r.status !== 'approved' ? h('p', { class: 'state state-pending' }, r.status === 'rejected' ? '已被管理者下架，只有你看得到' : '等管理者看過後公開，目前只有你看得到') : null);
    const actions = h('p', { class: 'review-actions' }); c.append(actions);
    if (r.own) actions.append(h('button', { type: 'button', class: 'link-button', onclick: () => { const f = form(r, () => {}); c.replaceWith(f); f.querySelector<HTMLElement>('textarea')!.focus(); } }, '修改'), h('button', { type: 'button', class: 'link-button', onclick: (e: Event) => { const b = e.currentTarget as HTMLButtonElement; if (b.dataset.sure === undefined) { b.dataset.sure = ''; b.textContent = '確定刪除？'; setTimeout(() => { delete b.dataset.sure; b.textContent = '刪除'; }, 4000); return; } void run(b, async () => { await api(`/api/filament-reviews/${r.id}`, 'DELETE'); state.page = 1; await refresh(); done(writer, '已刪除你的評價。'); }); } }, '刪除'));
    else {
      const label = () => `有幫助${r.helpful ? `（${r.helpful}）` : ''}`; const need = (why: string) => { if (!c.querySelector('.login-panel')) c.append(loginPanel(s, why)); };
      const up = h('button', { type: 'button', class: 'button secondary compact helpful', 'aria-pressed': String(Boolean(r.voted)), onclick: () => { if (!s.user) return need('登入後就能標記'); void run(up, async () => { const v = await api<{ voted: boolean; helpful: number }>(`/api/filament-reviews/${r.id}/helpful`, r.voted ? 'DELETE' : 'POST', r.voted ? undefined : {}); r.voted = Number(v.voted); r.helpful = v.helpful; up.textContent = label(); up.setAttribute('aria-pressed', String(v.voted)); }); } }, label());
      const flag = h('button', { type: 'button', class: 'link-button', onclick: () => { if (!s.user) return need('登入後才能檢舉'); void run(flag, async () => { await api(`/api/filament-reviews/${r.id}/report`, 'POST', {}); flag.replaceWith(h('span', { class: 'meta' }, '已檢舉，管理者會查看')); }); } }, '檢舉');
      actions.append(up, flag);
    }
    return c;
  }

  function drawSummary() {
    const c = data.counts; const at = (n: number) => (state.text === 'with' ? c[n][1] : state.text === 'without' ? c[n][0] : c[n][0] + c[n][1]); const most = Math.max(1, ...[1, 2, 3, 4, 5].map(at));
    summary.hidden = filters.hidden = !data.total; if (!data.total) return;
    const pick = (patch: Partial<typeof state>) => () => { Object.assign(state, patch, { page: 1 }); void refresh(); };
    summary.replaceChildren(h('div', { class: 'rating-big' }, h('strong', {}, data.average!.toFixed(1)), stars(data.average!), h('span', { class: 'meta' }, `${data.total} 則會員評價`)),
      h('div', { class: 'rating-bars' }, [5, 4, 3, 2, 1].map((n) => h('button', { type: 'button', 'aria-pressed': String(state.stars === n), 'aria-label': `${n} 顆星，${at(n)} 則`, onclick: pick({ stars: state.stars === n ? 0 : n }) }, h('span', {}, `${n} 星`), h('i', {}, h('b', { style: `width:${(at(n) / most) * 100}%` })), h('span', {}, String(at(n)))))));
    const sum = (i: 0 | 1) => (state.stars ? c[state.stars][i] : [1, 2, 3, 4, 5].reduce((t, n) => t + c[n][i], 0));
    const chip = (v: string, label: string, n: number) => h('button', { type: 'button', class: `filter-chip${state.text === v ? ' is-active' : ''}`, 'aria-pressed': String(state.text === v), onclick: pick({ text: v }) }, `${label}（${n}）`);
    const sort = h('select', { 'aria-label': '排序', onchange: (e: Event) => pick({ sort: (e.target as HTMLSelectElement).value })() }, h('option', { value: 'helpful', selected: state.sort === 'helpful' }, '最有幫助'), h('option', { value: 'new', selected: state.sort === 'new' }, '最新'));
    filters.replaceChildren(h('div', { class: 'filter-chips' }, chip('', '全部評論', sum(0) + sum(1)), chip('with', '有文字', sum(1)), chip('without', '只有星等', sum(0)), state.stars ? h('button', { type: 'button', class: 'filter-chip is-active', onclick: pick({ stars: 0 }) }, `${state.stars} 星 ×`) : null), sort);
  }
  function draw() {
    drawSummary(); const hidden = data.mine.filter((m) => m.status !== 'approved'); const wanted = state.stars ? data.counts[state.stars] : [1, 2, 3, 4, 5].reduce((t, n) => [t[0] + data.counts[n][0], t[1] + data.counts[n][1]], [0, 0]); const n = state.text === 'with' ? wanted[1] : state.text === 'without' ? wanted[0] : wanted[0] + wanted[1];
    list.replaceChildren(...[...(state.stars || state.text ? [] : hidden), ...rows].map(card)); more.hidden = rows.length >= n;
    count.textContent = !data.total ? '還沒有會員評價，當第一個吧。點幾顆星就可以。' : n ? '' : '沒有符合這個條件的評價。';
    if (writer.querySelector('.review-form')) return;
    const mine = data.mine.length; const open = () => { opener.replaceWith(form({}, () => writer.replaceChildren())); writer.querySelector<HTMLElement>('select, input')?.focus(); };
    const opener = h('button', { type: 'button', class: mine ? 'button secondary' : 'button', onclick: open }, brand ? (mine ? '再評另一個產品' : `我用過 ${el.dataset.name}，給星星`) : '我也來評價');
    writer.replaceChildren(opener);
  }
  async function refresh(append = false) { data = await api<Data>(query()); rows = append ? [...rows, ...data.reviews.filter((r) => !rows.some((x) => x.id === r.id))] : data.reviews; draw(); }

  rows = data.reviews; el.replaceChildren(h('h3', { id: 'member-reviews-title' }, '本站會員評價'), writer, summary, filters, count, list, more); draw();
  let draft: Record<string, string> | null = null; try { draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null'); } catch { /* ignore a broken draft */ }
  if (draft?.score) { writer.replaceChildren(form({ ...draft, id: undefined, score: Number(draft.score), temp: Number(draft.temp) || null, speed: Number(draft.speed) || null } as Partial<Row>, () => writer.replaceChildren())); if (s.user) { done(writer, '已保留你剛才填的內容，按「送出評價」就完成。'); writer.scrollIntoView({ block: 'center' }); } }
}
if (box) void mount(box);

/** ★ 4.5（12） next to brand names in lists. */
const marks = document.querySelectorAll<HTMLElement>('[data-member-rating]');
if (marks.length) api<{ brands: Record<string, [number, number]> }>('/api/filament-reviews/stats').then(({ brands }) => marks.forEach((m) => { const v = brands[m.dataset.memberRating!]; if (v) { m.textContent = `★ ${v[0].toFixed(1)}（會員 ${v[1]}）`; m.hidden = false; } })).catch(() => {});
