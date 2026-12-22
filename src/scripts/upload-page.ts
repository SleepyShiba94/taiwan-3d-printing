import { type License, LICENSES, MAX_FILE_BYTES, MAX_FILES, MAX_IMAGES } from '../lib/model-options';
import { $, api, fmtSize, h, loginPanel, sendFile, session, shrinkImage } from './app';
import type { Viewer } from './viewer';

const form = $<HTMLFormElement>('#upload-form'); const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
const editId = new URLSearchParams(location.search).get('edit');
const files: File[] = []; const photos: { blob: Blob; url: string; auto?: boolean }[] = [];
let existing: { files: any[]; images: any[] } = { files: [], images: [] };
let size: number[] | undefined; let viewer: Viewer | null = null; let previewed: File | null = null;
let createdId: string | null = null; let current: File | null = null; const targets = new Map<File, string>(); const sentFiles = new Set<File>(); const sentPhotos = new Set<object>();
const message = $('#message'); const DRAFT = 'stlformosa-upload-draft';

// ---- licence: two plain questions decide the Creative Commons code
const codes: Record<string, License> = { 'no-yes': 'CC BY-NC 4.0', 'no-same': 'CC BY-NC-SA 4.0', 'no-no': 'CC BY-NC-ND 4.0', 'yes-yes': 'CC BY 4.0', 'yes-same': 'CC BY-SA 4.0', 'yes-no': 'CC BY-ND 4.0' };
const value = (name: string) => (form.elements.namedItem(name) as RadioNodeList).value;
function showLicence() { const code = field('license').value as License; $('#licence-code').textContent = code; $('#licence-text').textContent = `${LICENSES[code].short}。`; }
form.addEventListener('change', (e) => {
  const name = (e.target as HTMLInputElement).name;
  if (name === 'sell' || name === 'remix') field('license').value = codes[`${value('sell')}-${value('remix')}`];
  if (['sell', 'remix', 'license'].includes(name)) showLicence();
});
function setLicence(code: string) { field('license').value = code; const pair = Object.entries(codes).find(([, c]) => c === code)?.[0].split('-'); if (pair) { (form.elements.namedItem('sell') as RadioNodeList).value = pair[0]; (form.elements.namedItem('remix') as RadioNodeList).value = pair[1]; } showLicence(); }

// ---- files and preview
function renderFiles() {
  $('#file-list').replaceChildren(
    ...existing.files.map((f) => h('li', {}, h('span', {}, f.filename), h('small', {}, `${fmtSize(f.size)}・已上傳`), f.id !== 'main' && h('button', { type: 'button', class: 'link-button', onclick: async () => { if (!confirm(`刪除「${f.filename}」？`)) return; try { await api(`/api/models/${editId}/files/${f.id}`, 'DELETE'); existing.files = existing.files.filter((x) => x !== f); renderFiles(); } catch (e) { message.textContent = (e as Error).message; } } }, '刪除'))),
    ...files.map((f) => h('li', {}, h('span', {}, f.name), h('small', {}, fmtSize(f.size)), h('button', { type: 'button', class: 'link-button', 'aria-label': `移除 ${f.name}`, onclick: () => { files.splice(files.indexOf(f), 1); const url = targets.get(f); targets.delete(f); sentFiles.delete(f); if (url?.endsWith('/main')) { void api(`/api/models/${createdId}`, 'DELETE').catch(() => {}); createdId = null; targets.clear(); sentFiles.clear(); sentPhotos.clear(); } else if (url) void api(url, 'DELETE').catch(() => {}); renderFiles(); void preview(); } }, '移除'))));
}
function renderPhotos() {
  $('#photo-list').replaceChildren(
    ...existing.images.map((i) => h('li', {}, h('img', { src: i.url, alt: '已上傳的圖片' }), h('button', { type: 'button', class: 'link-button', onclick: async () => { try { await api(`/api/models/${editId}/images/${i.id}`, 'DELETE'); existing.images = existing.images.filter((x) => x !== i); renderPhotos(); } catch (e) { message.textContent = (e as Error).message; } } }, '刪除'))),
    ...photos.map((p, i) => h('li', {}, h('img', { src: p.url, alt: p.auto ? '自動產生的封面' : `照片 ${i + 1}` }), h('small', {}, p.auto ? '自動封面' : i === 0 && !existing.images.length ? '封面' : ''), h('button', { type: 'button', class: 'link-button', onclick: () => { photos.splice(photos.indexOf(p), 1); renderPhotos(); } }, '移除'))));
}
async function preview() {
  const file = files.find((f) => /\.(stl|3mf)$/i.test(f.name)); const wrap = $('#preview-wrap');
  if (file === previewed) return;
  previewed = file ?? null; viewer?.dispose(); viewer = null; size = undefined;
  const auto = photos.findIndex((p) => p.auto); if (auto >= 0) photos.splice(auto, 1);
  wrap.hidden = !file; renderPhotos(); if (!file) return;
  const info = $('#preview-info'); info.textContent = '正在產生預覽…';
  try {
    const { mountViewer } = await import('./viewer'); viewer = await mountViewer($('#preview'), await file.arrayBuffer(), file.name);
    size = viewer.size; const longest = Math.max(...size);
    info.textContent = `尺寸 ${size.join(' × ')} mm。${longest < 3 ? '模型非常小，匯出時單位可能選成公尺或英吋，請確認。' : longest > 500 ? '模型非常大，請確認匯出單位是公釐（mm）。' : '尺寸看起來正確嗎？可拖曳旋轉檢查。'}`;
    const blob = await viewer.snapshot(); photos.push({ blob, url: URL.createObjectURL(blob), auto: true }); renderPhotos();
  } catch { $('#preview').replaceChildren(h('p', { class: 'stage-message' }, '這個檔案無法在瀏覽器預覽，仍可上傳。建議加一張照片當封面。')); info.textContent = ''; }
}
function addFiles(list: Iterable<File>) {
  const problems: string[] = [];
  for (const f of list) {
    if (/^image\//.test(f.type)) { void addPhotos([f]); continue; }
    if (!/\.(stl|3mf|zip|step|stp)$/i.test(f.name)) problems.push(`「${f.name}」不是支援的格式。`); else if (f.size > MAX_FILE_BYTES) problems.push(`「${f.name}」超過 50 MB。可在建模軟體降低面數後重新匯出。`);
    else if (!f.size) problems.push(`「${f.name}」是空的檔案。`); else if (files.length + existing.files.length >= MAX_FILES) { problems.push(`最多 ${MAX_FILES} 個檔案，零件較多請壓成 ZIP。`); break; } else if (!files.some((x) => x.name === f.name && x.size === f.size)) files.push(f);
  }
  message.textContent = problems.join(' ');
  if (files[0] && !field('title').value) field('title').value = files[0].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 72);
  renderFiles(); void preview();
}
async function addPhotos(list: Iterable<File>) {
  for (const f of list) {
    if (photos.length + existing.images.length >= MAX_IMAGES) { message.textContent = `最多 ${MAX_IMAGES} 張圖片。`; break; }
    try { const blob = await shrinkImage(f); const auto = photos.findIndex((p) => p.auto); photos.splice(auto >= 0 ? auto : photos.length, 0, { blob, url: URL.createObjectURL(blob) }); } catch (e) { message.textContent = (e as Error).message; }
  }
  renderPhotos();
}
const picker = $<HTMLInputElement>('#files'); picker.addEventListener('change', () => { addFiles(picker.files!); picker.value = ''; });
const photoPicker = $<HTMLInputElement>('#photos'); photoPicker.addEventListener('change', () => { void addPhotos([...photoPicker.files!]); photoPicker.value = ''; });
const drop = $('#drop');
['dragover', 'dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.toggle('over', t === 'dragover'); }));
drop.addEventListener('drop', (e) => addFiles(e.dataTransfer!.files)); ['dragover', 'drop'].forEach((t) => addEventListener(t, (e) => e.preventDefault()));

// ---- text draft survives a reload or the trip to the sign-in page (files must be chosen again)
const TEXT = ['title', 'description', 'category', 'tags', 'license', 'material', 'brandId', 'supports', 'layerHeight', 'nozzle', 'minutes', 'grams', 'remixOf', 'printNotes'];
const texts = () => Object.fromEntries(TEXT.map((n) => [n, value(n) ?? field(n).value]));
const fill = (d: Record<string, any>) => { for (const n of TEXT) if (d[n]) { const el = form.elements.namedItem(n); if (n === 'license') setLicence(d[n]); else if (el) (el as RadioNodeList).value = d[n]; } };
if (!editId) form.addEventListener('input', () => { try { localStorage.setItem(DRAFT, JSON.stringify(texts())); } catch { /* storage is off */ } });

const fail = (text: string, at?: HTMLElement | null) => { message.textContent = text; at?.focus(); at?.scrollIntoView({ block: 'center' }); };
form.addEventListener('submit', async (e) => {
  e.preventDefault(); message.textContent = '';
  const visibility = (e.submitter as HTMLButtonElement)?.value || 'public'; const s = await session();
  if (!s.user) { $('#login-slot').scrollIntoView({ block: 'center' }); return fail('請先登入，再送出。你填的文字會保留，但檔案登入後需要重新選擇。'); }
  if (!files.length && !existing.files.length) return fail('請先選擇模型檔。', $('label[for="files"]'));
  if (value('title').trim().length < 2) return fail('請填寫作品名稱。', field('title'));
  if (value('description').trim().length < 5) return fail('請簡單說明這個作品（至少 5 個字）。', field('description'));
  if (!value('category')) return fail('請選擇分類。', form.querySelector<HTMLElement>('[name="category"]'));
  if (!editId && !field('rightsConfirmed').checked) return fail('請勾選，確認你有權分享這個作品。', field('rightsConfirmed'));
  const buttons = form.querySelectorAll<HTMLButtonElement>('.publish button'); buttons.forEach((b) => { b.disabled = true; });
  const bar = $<HTMLProgressElement>('#progress'); bar.hidden = false; bar.value = 0; message.classList.add('ok');
  const total = files.reduce((n, f) => n + f.size, 0) + photos.reduce((n, p) => n + p.blob.size, 0) || 1; let sent = 0;
  try {
    const remixOf = value('remixOf').match(/models\/([0-9a-f-]{36})/)?.[1] ?? value('remixOf');
    const data = { ...texts(), remixOf, size, testPrinted: field('testPrinted').checked, rightsConfirmed: true }; let id: string | null = editId ?? createdId;
    message.textContent = '正在儲存…';
    if (id) await api(`/api/models/${id}`, 'PATCH', data);
    // Files are registered once; after a dropped connection the next attempt continues with the same upload addresses.
    const fresh = files.filter((f) => !targets.has(f));
    if (fresh.length) {
      const wanted = { files: fresh.map((f) => ({ name: f.name, size: f.size })) };
      const r = id ? await api(`/api/models/${id}/files`, 'POST', wanted) : await api('/api/models', 'POST', { ...data, ...wanted });
      id ??= r.id; if (!editId) createdId = id; fresh.forEach((f, i) => targets.set(f, r.uploads[i].url));
    }
    for (const f of files) { if (!sentFiles.has(f)) { current = f; message.textContent = `正在上傳 ${f.name}…`; await sendFile(targets.get(f)!, f, (r) => { bar.value = (sent + f.size * r) / total; }); sentFiles.add(f); } sent += f.size; }
    for (const p of photos) { if (!sentPhotos.has(p)) { message.textContent = '正在上傳圖片…'; await api(`/api/models/${id}/images`, 'POST', p.blob); sentPhotos.add(p); } sent += p.blob.size; bar.value = sent / total; }
    const r = await api(`/api/models/${id}/submit`, 'POST', { visibility });
    try { localStorage.removeItem(DRAFT); } catch { /* storage is off */ }
    location.href = `/account/?saved=${r.visibility}`;
  } catch (err) {
    message.classList.remove('ok'); bar.hidden = true; buttons.forEach((b) => { b.disabled = false; });
    fail((err as Error).message);
    // A file the server refused cannot succeed on retry: take it out so the person can choose another one.
    if ((err as { status?: number }).status === 422 && current && targets.has(current)) {
      const url = targets.get(current)!;
      if (url.endsWith('/main')) { void api(`/api/models/${createdId}`, 'DELETE').catch(() => {}); createdId = null; targets.clear(); sentFiles.clear(); sentPhotos.clear(); } else { void api(url, 'DELETE').catch(() => {}); targets.delete(current); }
      files.splice(files.indexOf(current), 1); renderFiles(); void preview();
    }
  }
});

async function start() {
  // The two questions are the source of truth: the dropdown must start with the licence they describe.
  setLicence(codes[`${value('sell')}-${value('remix')}`]); const s = await session();
  if (!s.user) $('#login-slot').append(loginPanel(s, '你可以先試用預覽；要送出時需要登入'));
  if (!editId) { try { fill(JSON.parse(localStorage.getItem(DRAFT) ?? '{}')); } catch { /* ignore a broken draft */ } return; }
  try {
    const m = await api(`/api/models/${editId}`); if (!m.own) throw new Error('只有作者可以編輯這個模型。');
    existing = { files: m.files, images: m.images }; size = m.size ?? undefined;
    fill({ ...m, ...m.print, tags: m.tags.join(', '), printNotes: m.print.notes, remixOf: m.remixOf?.id ? `/models/${m.remixOf.id}/` : m.remixOf?.title }); field('testPrinted').checked = m.testPrinted;
    $('#page-title').textContent = '編輯模型'; $('#page-lead').textContent = m.reviewNote ? `管理者的說明：${m.reviewNote}` : '只改文字會立即生效；新增檔案或圖片後需要重新審核。';
    $('#publish').textContent = '儲存並公開'; $('#keep').textContent = '儲存，只給自己看'; $('#photo-hint').textContent = '可新增或刪除圖片，第一張是封面。'; $('#rights-row').hidden = true;
    renderFiles(); renderPhotos(); $('#danger').hidden = false;
    $('#delete').addEventListener('click', async () => { if (!confirm(`確定刪除「${m.title}」？`)) return; try { await api(`/api/models/${editId}`, 'DELETE'); location.href = '/account/?saved=deleted'; } catch (e) { message.textContent = (e as Error).message; } });
  } catch (e) { form.replaceChildren(h('div', { class: 'empty-state' }, h('p', {}, (e as Error).message), h('a', { class: 'button', href: '/account/' }, '回到我的模型'))); }
}
void start();
