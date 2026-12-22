// Filament reviews written by members, shown on the brand page. Static pages stay useful if the API is unavailable.
import { PRINT_MATERIALS } from '../lib/model-options';
import { api, done, fmtDay, h, loginPanel, run, session } from './app';

interface Row { id: string; product: string; material: string; printer: string; settings: string; score: number; pros: string; cons: string; status: string; createdAt: number; name: string | null }
const box = document.querySelector<HTMLElement>('#member-reviews');

async function load(el: HTMLElement, message = '') {
  const brand = el.dataset.brand!; const title = h('h3', {}, '本站會員評價');
  let rows: Row[]; let s;
  try { [{ reviews: rows }, s] = await Promise.all([api<{ reviews: Row[] }>(`/api/filament-reviews?brand=${brand}`), session()]); } catch { el.hidden = true; return; }
  const form = h('form', { class: 'card stack', onsubmit: (e: Event) => { e.preventDefault(); const f = e.target as HTMLFormElement; const d = Object.fromEntries(new FormData(f));
    void run(f.querySelector('button')!, async () => { await api('/api/filament-reviews', 'POST', { ...d, brandId: brand, score: Number(d.score) }); await load(el, '已送出，審核後公開。謝謝分享！'); }); } },
    h('div', { class: 'tool-grid' }, h('label', { class: 'field' }, '產品名稱', h('input', { name: 'product', required: true, minlength: 2, maxlength: 80, placeholder: '例如：PLA+ 白色' })),
      h('label', { class: 'field' }, '材料', h('select', { name: 'material', required: true }, PRINT_MATERIALS.map((m) => h('option', {}, m)))),
      h('label', { class: 'field' }, '印表機（選填）', h('input', { name: 'printer', maxlength: 60 })), h('label', { class: 'field' }, '列印條件（選填）', h('input', { name: 'settings', maxlength: 200, placeholder: '例如：215°C、烘過 6 小時' }))),
    h('fieldset', { class: 'rating' }, h('legend', {}, '整體滿意度'), [1, 2, 3, 4, 5].map((n) => h('label', {}, h('input', { type: 'radio', name: 'score', value: n, required: true }), `${n} 分`))),
    h('label', { class: 'field' }, '好用的地方', h('textarea', { name: 'pros', rows: 2, maxlength: 500 })), h('label', { class: 'field' }, '遇到的問題', h('textarea', { name: 'cons', rows: 2, maxlength: 500 })),
    h('p', { class: 'meta' }, '請寫自己實際用過的經驗。賣家或收到免費試料，請在內容中說明。'), h('button', { class: 'button' }, '送出評價'));
  const opener = h('button', { type: 'button', class: 'button secondary', onclick: () => {
    if (!s.user) { if (!el.querySelector('.login-panel')) el.append(loginPanel(s, '登入後就能寫評價')); return; }
    opener.replaceWith(form); form.querySelector('input')!.focus();
  } }, `我用過 ${el.dataset.name}，寫評價`);
  el.replaceChildren(title, rows.length ? h('div', { class: 'card-grid' }, rows.map((r) => h('article', { class: 'card review' },
    h('p', { class: 'review-top' }, h('span', { class: `mood mood-${r.score > 3 ? 'positive' : r.score === 3 ? 'mixed' : 'negative'}` }, `${r.score} 分`), h('strong', {}, `${r.product}（${r.material}）`)),
    r.pros && h('p', { class: 'user-text' }, `好用：${r.pros}`), r.cons && h('p', { class: 'user-text' }, `問題：${r.cons}`), (r.printer || r.settings) && h('p', { class: 'meta' }, `條件：${[r.printer, r.settings].filter(Boolean).join('；')}`),
    h('p', { class: 'meta' }, `來源：本站會員 ${r.name ?? ''}・${fmtDay(r.createdAt)}`), r.status === 'pending' && h('p', { class: 'state state-pending' }, '審核中，只有你看得到')))) : h('p', { class: 'meta' }, '還沒有會員評價。'), opener);
  if (message) done(el, message);
}
if (box) void load(box);
