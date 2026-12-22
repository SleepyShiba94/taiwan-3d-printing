// Shared browser code of the model platform. All member-written text is inserted as text nodes, never as HTML.
import { LICENSES, MODEL_CATEGORIES } from '../lib/model-options';

type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...children.flat().filter((c): c is Node | string | number => c !== null && c !== undefined && c !== false).map((c) => (typeof c === 'number' ? String(c) : c)));
  return el;
}
export const $ = <T extends HTMLElement = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<T>(selector)!;

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method, credentials: 'same-origin', body: body instanceof Blob ? body : body === undefined ? undefined : JSON.stringify(body), headers: body === undefined || body instanceof Blob ? {} : { 'Content-Type': 'application/json' } });
  } catch { throw new ApiError(0, '連線失敗，請檢查網路後再試一次。'); }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? '系統暫時發生問題，請稍後再試。');
  return data as T;
}
/** Upload with progress (fetch cannot report it). */
export const sendFile = (url: string, file: Blob, onProgress: (ratio: number) => void) => new Promise<void>((resolve, reject) => {
  const x = new XMLHttpRequest();
  x.open('PUT', url);
  x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
  x.onload = () => { if (x.status < 300) resolve(); else { let m = ''; try { m = JSON.parse(x.responseText).error; } catch { /* not JSON */ } reject(new ApiError(x.status, m || '上傳失敗，請再試一次。')); } };
  x.onerror = () => reject(new ApiError(0, '上傳中斷，請檢查網路後再試一次。'));
  x.send(file);
});

export interface Session { user: { handle: string; name: string; bio: string; admin: boolean } | null; providers: { google: boolean; github: boolean }; devLogin: boolean }
let cached: Promise<Session> | undefined;
export const session = (fresh = false) => { if (fresh || !cached) cached = api<Session>('/api/session'); return cached; };

export function loginPanel(s: Session, reason: string): HTMLElement {
  const back = encodeURIComponent(location.pathname + location.search);
  const buttons = [
    s.providers.google && h('a', { class: 'button', href: `/api/auth/start/google?return_to=${back}` }, '用 Google 登入'),
    s.providers.github && h('a', { class: 'button secondary', href: `/api/auth/start/github?return_to=${back}` }, '用 GitHub 登入'),
    s.devLogin && h('form', { class: 'dev-login', onsubmit: async (e: Event) => { e.preventDefault(); await api('/api/auth/dev', 'POST', { email: new FormData(e.target as HTMLFormElement).get('email') }); location.reload(); } },
      h('label', { class: 'field' }, '開發測試登入', h('input', { name: 'email', type: 'email', value: 'maker@example.test' })), h('button', { class: 'button secondary' }, '登入')),
  ].filter(Boolean) as HTMLElement[];
  return h('div', { class: 'notice login-panel' }, h('p', {}, h('strong', {}, reason)), buttons.length
    ? h('div', { class: 'button-row' }, buttons) : h('p', {}, '會員登入尚未開放；目前可以瀏覽、預覽和下載公開模型。'),
  buttons.length ? h('p', { class: 'meta' }, '只用來辨識身分，不會公開你的 Email，也不需要另外設密碼。') : null);
}

export const fmtDay = (t: number) => new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeZone: 'Asia/Taipei' }).format(t);
export const fmtSize = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export const visibilityLabels: Record<string, string> = { public: '已公開', pending: '審核中', private: '只有自己看得到', rejected: '已退回，請修改', draft: '尚未完成上傳' };

export interface Card { id: string; title: string; category: string; license: string; testPrinted: boolean; createdAt: number; creator: { handle: string; name: string }; downloads: number; likes: number; makes: number; rating: number | null; ratingCount: number; cover: string | null; material: string; visibility: string }
export function modelCard(m: Card, showState = false): HTMLElement {
  const sell = LICENSES[m.license as keyof typeof LICENSES]?.sell;
  return h('article', { class: 'model-card' },
    h('a', { class: 'model-thumb', href: `/models/${m.id}/`, tabindex: '-1', 'aria-hidden': 'true' }, m.cover ? h('img', { src: m.cover, alt: '', loading: 'lazy' }) : h('span', { class: 'no-cover' }, '尚無圖片')),
    h('div', { class: 'model-card-body' },
      showState && h('p', { class: `state state-${m.visibility}` }, visibilityLabels[m.visibility]),
      h('h3', {}, h('a', { href: `/models/${m.id}/` }, m.title)),
      h('p', { class: 'meta' }, m.creator.handle ? h('a', { href: `/creators/${m.creator.handle}/` }, m.creator.name) : m.creator.name, `・${MODEL_CATEGORIES[m.category as keyof typeof MODEL_CATEGORIES] ?? m.category}`),
      h('p', { class: 'model-facts' }, `下載 ${m.downloads}`, m.likes ? `・收藏 ${m.likes}` : '', m.rating ? `・★ ${m.rating}` : '', m.testPrinted ? '・作者已試印' : '', sell ? '・可販售列印品' : '')));
}
export function renderCards(target: HTMLElement, models: Card[], empty: Node, showState = false) {
  target.replaceChildren(...(models.length ? models.map((m) => modelCard(m, showState)) : [empty]));
}

/** Runs an action behind a button: disables it meanwhile and shows errors next to it. */
export async function run(button: HTMLButtonElement, action: () => Promise<void>) {
  const box = button.closest('form, .actions, section, article') ?? button.parentElement!;
  let msg = box.querySelector<HTMLElement>(':scope > .form-message');
  if (!msg) { msg = h('p', { class: 'form-message', role: 'alert' }); box.append(msg); }
  msg.textContent = ''; msg.classList.remove('ok'); button.disabled = true;
  try { await action(); } catch (e) { msg.textContent = e instanceof Error ? e.message : '發生錯誤，請再試一次。'; } finally { button.disabled = false; }
}
export function done(near: Element, message: string) {
  let msg = near.querySelector<HTMLElement>(':scope > .form-message');
  if (!msg) { msg = h('p', { class: 'form-message', role: 'status' }); near.append(msg); }
  msg.classList.add('ok'); msg.textContent = message;
}

/** Resizes photos in the browser. Redrawing also removes GPS and other hidden photo data. */
export async function shrinkImage(file: Blob, max = 1600): Promise<Blob> {
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error('無法讀取這張圖片，請改用 JPG、PNG 或 WebP（iPhone 的 HEIC 請先轉成 JPG）。'); }
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const c = canvas.getContext('2d')!; c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('圖片轉換失敗。'))), 'image/jpeg', 0.86));
}
