import { LICENSES, MODEL_CATEGORIES, PRINT_MATERIALS, REPORT_REASONS, SUPPORT_OPTIONS } from '../lib/model-options';
import { $, api, done, fmtDay, fmtSize, h, loginPanel, run, session, shrinkImage, visibilityLabels } from './app';

const page = $('#model-page');
const id = location.pathname.match(/models\/([0-9a-f-]{36})/)?.[1];
const brands: [string, string][] = JSON.parse(page.dataset.brands!); const prices: Record<string, number> = JSON.parse(page.dataset.prices!);
const brandName = (b: string) => brands.find(([x]) => x === b)?.[1];
const canPreview = (name: string) => /\.(stl|3mf)$/i.test(name);

const missing = (message: string) => page.replaceChildren(h('div', { class: 'empty-state' }, h('h1', {}, '找不到這個模型'), h('p', {}, message), h('a', { class: 'button', href: '/models/' }, '看其他模型')));

async function start() {
  if (!id) return missing('網址不完整。');
  let m: any; let s;
  try { [m, s] = await Promise.all([api(`/api/models/${id}`), session()]); } catch (e) { return missing((e as Error).message); }
  const signedIn = Boolean(s.user); const licence = LICENSES[m.license as keyof typeof LICENSES];
  const needLogin = (box: Element, reason: string) => { if (!box.querySelector('.login-panel')) box.append(loginPanel(s, reason)); };

  // Left: photos and the 3D view share one stage.
  const stage = h('div', { class: 'model-stage' }); let viewer: { dispose(): void } | null = null;
  const thumbs = h('div', { class: 'thumbs' });
  const select = (b: HTMLElement) => thumbs.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const showImage = (url: string, i: number) => { viewer?.dispose(); viewer = null; stage.replaceChildren(h('img', { src: url, alt: `${m.title}，圖片 ${i + 1}` })); };
  async function show3d(f: any) {
    viewer?.dispose(); viewer = null; stage.replaceChildren(h('p', { class: 'stage-message', role: 'status' }, `正在載入 3D 預覽（${fmtSize(f.size)}）…`));
    try {
      const [{ mountViewer }, res] = await Promise.all([import('./viewer'), fetch(`/api/models/${id}/files/${f.id}?preview=1`)]);
      if (!res.ok) throw new Error('檔案讀取失敗。');
      viewer = await mountViewer(stage, await res.arrayBuffer(), f.filename);
    } catch (e) { stage.replaceChildren(h('p', { class: 'stage-message' }, `這個檔案無法在瀏覽器預覽，仍可下載後用切片軟體開啟。（${(e as Error).message}）`)); }
  }
  m.images.forEach((img: any, i: number) => thumbs.append(h('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': `圖片 ${i + 1}`, onclick: (e: Event) => { select(e.currentTarget as HTMLElement); showImage(img.url, i); } }, h('img', { src: img.url, alt: '' }))));
  const first3d = m.files.find((f: any) => canPreview(f.filename));
  if (first3d) thumbs.append(h('button', { type: 'button', class: 'view-3d', 'aria-pressed': 'false', onclick: (e: Event) => { select(e.currentTarget as HTMLElement); void show3d(first3d); } }, '3D 預覽'));

  const p = m.print; const cost = p.grams && prices[p.material] ? Math.max(1, Math.round((p.grams * prices[p.material]) / 1000)) : null;
  const facts: [string, Node | string | null][] = [
    ['尺寸', m.size ? `${m.size.join(' × ')} mm` : null], ['建議材料', p.material || null],
    ['作者使用的線材', brandName(p.brandId) ? h('a', { href: `/filaments/${p.brandId}/` }, `${brandName(p.brandId)}（看評價與價格）`) : null],
    ['支撐', p.supports ? SUPPORT_OPTIONS[p.supports as keyof typeof SUPPORT_OPTIONS] : null], ['層高', p.layerHeight || null], ['噴頭', p.nozzle || null],
    ['列印時間', p.minutes ? (p.minutes >= 60 ? `約 ${Math.floor(p.minutes / 60)} 小時${p.minutes % 60 ? ` ${p.minutes % 60} 分` : ''}` : `約 ${p.minutes} 分鐘`) : null],
    ['用料', p.grams ? `約 ${p.grams} g${cost ? `（線材約 NT$ ${cost}，依本站 ${p.material} 價格中位數估算）` : ''}` : null],
  ];
  const [main, ...others] = m.files; const dl = (f: any) => `/api/models/${id}/files/${f.id}`;
  const rule = (ok: boolean, yes: string, no: string) => h('li', { class: ok ? 'yes' : 'no' }, ok ? `可以：${yes}` : `不可以：${no}`);

  const likeButton = h('button', { type: 'button', class: 'button secondary', 'aria-pressed': String(m.favorite), onclick: (e: Event) => {
    const b = e.currentTarget as HTMLButtonElement; if (!signedIn) return needLogin(actions, '登入後就能收藏模型');
    void run(b, async () => { const r = await api(`/api/models/${id}/favorite`, m.favorite ? 'DELETE' : 'POST'); m.favorite = r.favorite; b.setAttribute('aria-pressed', String(r.favorite)); b.textContent = label(r.likes); });
  } });
  const label = (n: number) => `${m.favorite ? '已收藏' : '收藏'}${n ? `（${n}）` : ''}`; likeButton.textContent = label(m.likes);
  const share = h('button', { type: 'button', class: 'button secondary', onclick: async () => {
    if (navigator.share) { try { await navigator.share({ title: m.title, url: location.href }); } catch { /* closed by the visitor */ } } else { await navigator.clipboard.writeText(location.href); done(actions, '已複製連結'); }
  } }, '分享');
  const actions = h('div', { class: 'actions' }, h('a', { class: 'button download', href: dl(main), download: main.filename }, `下載 ${main.filename.split('.').pop()!.toUpperCase()}（${fmtSize(main.size)}）`), h('div', { class: 'button-row' }, likeButton, share));

  const info = h('div', { class: 'model-info' },
    m.visibility !== 'public' && h('p', { class: `state state-${m.visibility}` }, visibilityLabels[m.visibility], m.reviewNote ? `：${m.reviewNote}` : ''),
    h('h1', {}, m.title),
    h('p', { class: 'meta' }, '作者 ', m.creator.handle ? h('a', { href: `/creators/${m.creator.handle}/` }, m.creator.name) : m.creator.name, `・${MODEL_CATEGORIES[m.category as keyof typeof MODEL_CATEGORIES] ?? m.category}・${fmtDay(m.createdAt)}・下載 ${m.downloads}`, m.rating ? `・★ ${m.rating}（${m.ratingCount}）` : ''),
    actions,
    others.length ? h('details', { class: 'files', open: others.length < 4 }, h('summary', {}, `所有檔案（${m.files.length}）`), h('ul', {}, m.files.map((f: any) => h('li', {}, h('a', { href: dl(f), download: f.filename }, f.filename), h('small', {}, fmtSize(f.size)), canPreview(f.filename) && h('button', { type: 'button', class: 'link-button', onclick: () => { void show3d(f); stage.scrollIntoView({ block: 'nearest' }); } }, '預覽'))))) : null,
    h('section', { class: 'licence' }, h('h2', {}, '我可以怎麼用？'), h('p', {}, licence ? licence.short : m.license), licence && h('ul', {}, rule(licence.print, '下載自己列印', '列印'), rule(licence.remix, '修改後再分享', '散布修改過的版本'), rule(licence.sell, '販售列印成品', '販售列印成品')), h('p', { class: 'meta' }, `授權：${m.license}`)),
    m.own && h('p', { class: 'button-row' }, h('a', { class: 'button secondary', href: `/models/upload/?edit=${id}` }, '編輯這個模型')));

  const shown = facts.filter(([, v]) => v);
  const body = h('div', { class: 'model-body' },
    h('section', {}, h('h2', {}, '說明'), m.description ? h('p', { class: 'user-text' }, m.description) : h('p', { class: 'meta' }, '作者沒有寫說明，有疑問可以在下方留言。'), m.testPrinted && h('p', { class: 'state state-public' }, '作者表示已實際列印過'),
      m.remixOf && h('p', { class: 'meta' }, '改作自：', m.remixOf.id ? h('a', { href: `/models/${m.remixOf.id}/` }, m.remixOf.title) : m.remixOf.title),
      m.tags.length ? h('ul', { class: 'tag-list' }, m.tags.map((t: string) => h('li', {}, h('a', { class: 'tag', href: `/models/?tag=${encodeURIComponent(t)}` }, `#${t}`)))) : null),
    h('section', {}, h('h2', {}, '列印設定'), shown.length ? h('dl', { class: 'spec-list' }, shown.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))) : h('p', { class: 'meta' }, '作者沒有提供設定；可先用切片軟體的預設值。'), p.notes && h('p', { class: 'user-text' }, p.notes),
      h('p', { class: 'meta' }, '第一次列印？先看', h('a', { href: '/guides/getting-started/' }, '新手入門'), '；印壞了看', h('a', { href: '/troubleshooting/' }, '依症狀找原因'), '。')));

  const makes = h('section', {}, h('h2', {}, '大家印出來的樣子')); const comments = h('section', {}, h('h2', {}, '問題與留言'));
  document.title = `${m.title}｜台灣 3D 列印資訊網`;
  page.replaceChildren(h('p', { class: 'crumbs' }, h('a', { href: '/models/' }, '← 所有模型')), h('div', { class: 'model-top' }, h('div', {}, stage, thumbs), info), body, makes, comments, reportBox());
  const initial = thumbs.querySelector('button'); if (initial) initial.click(); else stage.replaceChildren(h('p', { class: 'stage-message' }, '這個檔案沒有預覽圖，可下載後用切片軟體開啟。'));

  async function loadMakes() {
    const { makes: rows } = await api(`/api/models/${id}/makes`);
    const list = h('div', { class: 'make-grid' }, rows.map((k: any) => h('article', { class: 'card make' }, k.hasImage ? h('img', { src: `/api/makes/${k.id}/image`, alt: `${k.name ?? '使用者'}的列印成果`, loading: 'lazy' }) : null, h('p', { class: 'user-text' }, k.body),
      h('p', { class: 'meta' }, k.name ?? '使用者', brandName(k.brandId) ? h('span', {}, '・', h('a', { href: `/filaments/${k.brandId}/` }, brandName(k.brandId)!)) : '', k.material ? ` ${k.material}` : '', k.printer ? `・${k.printer}` : ''), k.status === 'pending' && h('p', { class: 'state state-pending' }, '審核中，只有你看得到'))));
    const form = h('form', { class: 'card stack', onsubmit: (e: Event) => { e.preventDefault(); const f = e.target as HTMLFormElement; const d = new FormData(f);
      void run(f.querySelector('button')!, async () => {
        const photo = d.get('photo') as File; const jpg = photo?.size ? await shrinkImage(photo) : null;
        const r = await api(`/api/models/${id}/makes`, 'POST', { body: d.get('body'), photo: Boolean(jpg), brandId: d.get('brandId'), material: d.get('material'), printer: d.get('printer') });
        if (jpg) await api(`/api/makes/${r.id}/image`, 'PUT', jpg); await loadMakes(); done(makes, r.status === 'approved' ? '已公開，謝謝分享！' : '已送出。照片由管理者看過後公開，謝謝分享！');
      }); } },
      h('label', { class: 'field' }, '印得如何？（有照片可以不寫）', h('textarea', { name: 'body', maxlength: 1000, rows: 3, placeholder: '例如：用 0.2 mm 層高、免支撐，一次成功' })),
      h('div', { class: 'tool-grid' }, h('label', { class: 'field' }, '照片（選填）', h('input', { type: 'file', name: 'photo', accept: 'image/*' })), h('label', { class: 'field' }, '線材品牌（選填）', h('select', { name: 'brandId' }, h('option', { value: '' }, '不填'), brands.map(([v, n]) => h('option', { value: v }, n)))),
        h('label', { class: 'field' }, '材料（選填）', h('select', { name: 'material' }, h('option', { value: '' }, '不填'), PRINT_MATERIALS.map((x) => h('option', {}, x)))), h('label', { class: 'field' }, '印表機（選填）', h('input', { name: 'printer', maxlength: 60 }))), h('button', { class: 'button' }, '送出列印成果'));
    const opener = h('button', { type: 'button', class: 'button secondary', onclick: () => { if (!signedIn) return needLogin(makes, '登入後就能分享列印成果'); opener.replaceWith(form); form.querySelector('textarea')!.focus(); } }, '我也印了，分享成果');
    makes.replaceChildren(h('h2', {}, `大家印出來的樣子${rows.length ? `（${rows.length}）` : ''}`), rows.length ? list : h('p', { class: 'meta' }, '還沒有人分享成果。'), m.visibility === 'public' ? opener : '', !m.own && m.visibility === 'public' ? ratingBox() : '');
  }
  function ratingBox() {
    const box = h('fieldset', { class: 'rating' }, h('legend', {}, '印過後給個評分'), [1, 2, 3, 4, 5].map((n) => h('label', {}, h('input', { type: 'radio', name: 'score', value: n, checked: m.myScore === n, onchange: async () => { if (!signedIn) return needLogin(box, '登入後就能評分'); try { await api(`/api/models/${id}/rating`, 'POST', { score: n }); m.myScore = n; done(box, '已記錄你的評分'); } catch (e) { box.append(h('p', { class: 'form-message' }, (e as Error).message)); } } }), `${n} 星`)));
    return box;
  }
  async function loadComments() {
    const { comments: rows } = await api(`/api/models/${id}/comments`);
    const form = h('form', { class: 'stack', onsubmit: (e: Event) => { e.preventDefault(); const f = e.target as HTMLFormElement; void run(f.querySelector('button')!, async () => { await api(`/api/models/${id}/comments`, 'POST', { body: new FormData(f).get('body') }); await loadComments(); }); } },
      h('label', { class: 'field' }, '留言或提問', h('textarea', { name: 'body', required: true, maxlength: 1000, rows: 3 })), h('button', { class: 'button' }, '送出留言'));
    comments.replaceChildren(h('h2', {}, `問題與留言${rows.length ? `（${rows.length}）` : ''}`), rows.length ? h('ul', { class: 'comment-list' }, rows.map((c: any) => h('li', {}, h('p', { class: 'meta' }, h('strong', {}, c.name ?? '使用者'), `・${fmtDay(c.createdAt)}`, c.own ? h('button', { type: 'button', class: 'link-button', onclick: async () => { await api(`/api/comments/${c.id}`, 'DELETE'); await loadComments(); } }, '刪除') : ''), h('p', { class: 'user-text' }, c.body), c.status === 'pending' ? h('p', { class: 'state state-pending' }, '含有連結或聯絡方式，管理者看過後公開') : null))) : h('p', { class: 'meta' }, '還沒有留言。'),
      signedIn ? form : h('button', { type: 'button', class: 'button secondary', onclick: () => needLogin(comments, '登入後就能留言') }, '我要留言'));
  }
  function reportBox() {
    if (m.own) return h('span');
    const box = h('details', { class: 'report-box' }, h('summary', {}, '檢舉這個模型'), h('form', { class: 'stack', onsubmit: (e: Event) => { e.preventDefault(); const f = e.target as HTMLFormElement; const d = new FormData(f); if (!signedIn) return needLogin(box, '登入後才能送出檢舉'); void run(f.querySelector('button')!, async () => { await api(`/api/models/${id}/report`, 'POST', { reason: d.get('reason'), detail: d.get('detail') }); f.replaceWith(h('p', { class: 'form-message ok' }, '已收到檢舉，管理者會查看。')); }); } },
      h('label', { class: 'field' }, '原因', h('select', { name: 'reason' }, Object.entries(REPORT_REASONS).map(([v, l]) => h('option', { value: v }, l)))), h('label', { class: 'field' }, '補充說明（選填；若是盜用，附上原作連結會更快處理）', h('textarea', { name: 'detail', maxlength: 3000, rows: 3 })), h('button', { class: 'button secondary' }, '送出檢舉')));
    return box;
  }
  await Promise.all([loadMakes(), loadComments()]);
}
void start();
