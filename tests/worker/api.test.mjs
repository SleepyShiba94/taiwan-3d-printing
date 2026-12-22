import { existsSync } from 'node:fs';
import { afterAll, beforeAll, expect, test as base } from 'vitest';
import { client, LEGACY, makeStl, startServer } from './server.mjs';

// The information-only build (GitHub Pages) has no model platform to test.
const enabled = existsSync('dist/models/view/index.html');
const test = base.skipIf(!enabled);
let server; let guest; let maker; let other; let admin;
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(400, 1)]);
const meta = (extra = {}) => ({ title: '桌面收納盒', description: '可堆疊的收納盒，免支撐。', category: 'home', license: 'CC BY-NC 4.0', rightsConfirmed: true, tags: '收納, 桌面', supports: 'none', material: 'PLA', files: [{ name: '盒子.stl', size: makeStl().length }], ...extra });

async function upload(who, extra, bodies = [makeStl()], visibility = 'public') {
  const created = await who.post('/api/models', meta(extra));
  expect(created.status, created.text).toBe(201);
  for (const [i, u] of created.json.uploads.entries()) { const r = await who.put(u.url, bodies[i]); expect(r.status, r.text).toBe(200); }
  const done = await who.post(`/api/models/${created.json.id}/submit`, { visibility });
  expect(done.status, done.text).toBe(200);
  return created.json.id;
}
const approve = (type, id) => admin.post('/api/admin/moderation', { type, id, decision: 'approved' });

beforeAll(async () => {
  if (!enabled) return;
  server = await startServer();
  [guest, maker, other, admin] = await Promise.all([client(server.origin), client(server.origin, 'maker@example.test'), client(server.origin, 'other@example.test'), client(server.origin, 'admin@example.test')]);
}, 60_000);
afterAll(() => server?.stop());

test('legacy Model Commons model and file survive the migration, for the owner only', async () => {
  const mine = await admin.get('/api/models?mine=1');
  expect(mine.json.models.map((m) => m.title)).toEqual(['舊版私人模型']);
  expect((await admin.get(`/api/models/${LEGACY.id}/files/main`)).text).toBe('old-bytes');
  expect((await admin.get('/api/session')).json.user).toMatchObject({ handle: 'sleepyshiba', admin: true });
  for (const who of [guest, maker]) expect((await who.get(`/api/models/${LEGACY.id}`)).status).toBe(404);
});

test('upload → review → public: visible, searchable, downloadable with its original name', async () => {
  const id = await upload(maker, { files: [{ name: '盒子.stl', size: 284 }, { name: '蓋子.stl', size: 284 }] }, [makeStl(), makeStl()]);
  expect((await guest.get(`/api/models/${id}`)).status).toBe(404);
  expect((await guest.get(`/api/models/${id}/files/main`)).status).toBe(404);
  expect((await admin.get('/api/admin/moderation')).json.models.map((m) => m.id)).toContain(id);
  expect((await approve('model', id)).status).toBe(200);
  const shown = await guest.get(`/api/models/${id}`);
  expect(shown.json).toMatchObject({ title: '桌面收納盒', visibility: 'public', own: false, tags: ['收納', '桌面'] });
  expect(shown.json.files.map((f) => f.filename)).toEqual(['盒子.stl', '蓋子.stl']);
  for (const q of ['q=收納', 'q=桌面 堆疊', 'tag=收納', 'category=home', 'nosupport=1', 'material=PLA']) expect((await guest.get(`/api/models?${encodeURI(q)}`)).json.total, q).toBe(1);
  for (const q of ['q=不存在', 'q=%25', 'category=toys', 'sellable=1']) expect((await guest.get(`/api/models?${encodeURI(q)}`)).json.total, q).toBe(0);
  const file = await guest.get(`/api/models/${id}/files/main`);
  expect(file.buffer.equals(makeStl())).toBe(true);
  expect(file.headers.get('content-disposition')).toContain(encodeURIComponent('盒子.stl'));
  await guest.get(`/api/models/${id}/files/main?preview=1`);
  expect((await guest.get(`/api/models/${id}`)).json.downloads).toBe(1);

  const page = await guest.get(`/models/${id}/`);
  expect(page.status).toBe(200);
  expect(page.text).toContain('<title>桌面收納盒｜'); expect(page.text).toContain('"@type":"3DModel"');
  expect((await guest.get('/sitemap-models.xml')).text).toContain(id);

  // Text edits stay public; new files or images go back to review.
  expect((await maker.patch(`/api/models/${id}`, meta({ title: '桌面收納盒 v2' }))).status).toBe(200);
  expect((await guest.get(`/api/models/${id}`)).json.title).toBe('桌面收納盒 v2');
  expect((await maker.post(`/api/models/${id}/images`, new Uint8Array(JPEG))).status).toBe(201);
  expect((await guest.get(`/api/models/${id}`)).status).toBe(404);
  await approve('model', id);
  expect((await maker.del(`/api/models/${id}`)).status).toBe(200);
  expect((await guest.get(`/api/models/${id}`)).status).toBe(404);
});

test('a file added to a public model cannot slip past review', async () => {
  const id = await upload(maker, meta()); await approve('model', id);
  const added = await maker.post(`/api/models/${id}/files`, { files: [{ name: '新檔.stl', size: 284 }] }); expect(added.status).toBe(201);
  // The admin approves while the file is still being uploaded.
  await approve('model', id);
  expect((await maker.put(added.json.uploads[0].url, makeStl())).status).toBe(200);
  expect((await guest.get(`/api/models/${id}`)).status).toBe(404);
});

test('page text is escaped', async () => {
  const id = await upload(maker, { title: '<script>alert(1)</script>', description: '</script><img src=x onerror=alert(1)>' });
  await approve('model', id);
  const page = await guest.get(`/models/${id}/`);
  // Quoted attribute values are inert, so look at the markup outside them.
  const markup = page.text.replace(/="[^"]*"/g, '=""');
  expect(markup).not.toContain('<script>alert(1)'); expect(markup).not.toContain('<img src=x');
  expect(page.text).toContain('&lt;script&gt;alert(1)');
});

test('private models stay private, and only the author can change a model', async () => {
  const id = await upload(maker, {}, undefined, 'private');
  expect((await maker.get(`/api/models/${id}`)).json.visibility).toBe('private');
  for (const who of [guest, other, admin]) expect((await who.get(`/api/models/${id}`)).status).toBe(404);
  await maker.post(`/api/models/${id}/submit`, { visibility: 'public' }); await approve('model', id);
  expect((await other.patch(`/api/models/${id}`, meta())).status).toBe(403);
  expect((await other.del(`/api/models/${id}`)).status).toBe(403);
  expect((await other.post('/api/admin/moderation', { type: 'model', id, decision: 'approved' })).status).toBe(403);
  expect((await other.get('/api/admin/moderation')).status).toBe(403);
});

test('bad files are refused with a reason, and an unfinished upload cannot be published', async () => {
  const cases = [
    ['壞掉.stl', Buffer.from('not a real stl file at all'), 'STL'], ['假.zip', Buffer.from('hello world, not a zip'), 'ZIP'],
    ['截斷.stl', makeStl().subarray(0, 200), 'STL'], ['假.step', Buffer.from('nothing here'), 'STEP'],
  ];
  for (const [name, bytes, word] of cases) {
    const c = await maker.post('/api/models', meta({ files: [{ name, size: bytes.length }] }));
    const r = await maker.put(c.json.uploads[0].url, new Uint8Array(bytes));
    expect(r.status, name).toBe(422); expect(r.json.error).toContain(word);
    expect((await maker.post(`/api/models/${c.json.id}/submit`, { visibility: 'public' })).status).toBe(409);
  }
  for (const extra of [{ files: [{ name: 'a.exe', size: 5 }] }, { files: [] }, { rightsConfirmed: false }, { title: '' }, { license: 'x' }, { files: [{ name: 'a.stl', size: 60 * 1024 * 1024 }] }]) {
    expect((await maker.post('/api/models', meta(extra))).status).toBeGreaterThanOrEqual(400);
  }
});

test('favourites, ratings, comments, makes, reports and filament reviews', async () => {
  const id = await upload(maker); await approve('model', id);
  expect((await guest.post(`/api/models/${id}/favorite`)).status).toBe(401);
  expect((await other.post(`/api/models/${id}/favorite`)).json).toEqual({ favorite: true, likes: 1 });
  expect((await other.get('/api/models?saved=1')).json.total).toBe(1);
  expect((await maker.post(`/api/models/${id}/rating`, { score: 5 })).status).toBe(403);
  await other.post(`/api/models/${id}/rating`, { score: 5 });
  expect((await other.post(`/api/models/${id}/rating`, { score: 4 })).json).toEqual({ rating: 4, ratingCount: 1 });
  expect((await other.post(`/api/models/${id}/comments`, { body: '列印很順利' })).status).toBe(201);
  const comment = (await maker.get(`/api/models/${id}/comments`)).json.comments[0];
  expect((await maker.del(`/api/comments/${comment.id}`)).status).toBe(404);
  expect((await other.del(`/api/comments/${comment.id}`)).status).toBe(200);
  const make = (await other.post(`/api/models/${id}/makes`, { body: '用 PETG 印，很牢固', photo: true, brandId: 'esun', material: 'PETG' })).json;
  expect((await other.put(`/api/makes/${make.id}/image`, new Uint8Array(JPEG))).status).toBe(200);
  expect((await guest.get(`/api/models/${id}/makes`)).json.makes).toHaveLength(0);
  expect((await guest.get(`/api/makes/${make.id}/image`)).status).toBe(404);
  await approve('make', make.id);
  expect((await guest.get(`/api/models/${id}/makes`)).json.makes[0]).toMatchObject({ brandId: 'esun', material: 'PETG' });
  expect((await guest.get(`/api/makes/${make.id}/image`)).status).toBe(200);
  expect((await other.post(`/api/models/${id}/report`, { reason: 'copyright', detail: '這是別人的作品，被盜用了' })).status).toBe(201);
  expect((await admin.get('/api/admin/moderation')).json.reports.some((r) => r.modelId === id)).toBe(true);
  expect((await other.post(`/api/models/${id}/makes`, { body: '一次成功' })).json.status).toBe('approved'); // words only: public at once
  expect((await other.post(`/api/models/${id}/makes`, { body: '' })).status).toBe(400);
  expect((await other.post(`/api/models/${id}/comments`, { body: '便宜代印加賴 https://spam.example' })).json.status).toBe('pending');
  expect((await guest.get(`/api/models/${id}/comments`)).json.comments).toHaveLength(0);
  expect((await other.get(`/api/models/${id}/comments`)).json.comments[0].status).toBe('pending');
});

test('filament reviews: stars alone are enough, real counts for every filter, edit, delete, helpful, report', async () => {
  const [a, b, c, d] = await Promise.all(['ra', 'rb', 'rc', 'rd'].map((n) => client(server.origin, `${n}@example.test`))); const url = '/api/filament-reviews'; const get = async (q = '', who = guest) => (await who.get(`${url}?brand=esun${q}`)).json;
  expect((await guest.post(url, { brandId: 'esun', score: 5 })).status).toBe(401);
  for (const bad of [{ brandId: 'no-such-brand', score: 5 }, { brandId: 'esun' }, { brandId: 'esun', score: 6 }, { brandId: 'esun', score: 5, temp: 9999 }, { brandId: 'esun', score: 5, body: 'x'.repeat(1001) }]) expect((await a.post(url, bad)).status, JSON.stringify(bad)).toBe(400);
  const first = await a.post(url, { brandId: 'esun', score: 5 }); expect(first.status, first.text).toBe(201); expect(first.json.status).toBe('approved');
  const second = (await b.post(url, { brandId: 'esun', score: 2, body: '卡', product: 'PLA+', material: 'PLA', temp: '215', speed: '', dried: 'yes' })).json;
  await c.post(url, { brandId: 'esun', score: 5, body: '好印' });
  let r = await get(); expect(r.total).toBe(3); expect(r.average).toBe(4); expect(r.counts).toEqual({ 1: [0, 0], 2: [0, 1], 3: [0, 0], 4: [0, 0], 5: [1, 1] }); // [stars only, with text]
  expect((await get('&stars=5')).reviews).toHaveLength(2); expect((await get('&stars=5&text=without')).reviews.map((x) => x.id)).toEqual([first.json.id]); expect((await get('&text=with')).reviews).toHaveLength(2);
  expect(r.reviews.find((x) => x.id === second.id)).toMatchObject({ temp: 215, speed: null, dried: 'yes', own: 0, body: '卡' }); expect(r.mine).toEqual([]);
  // The same product again changes the earlier review instead of adding stars.
  expect((await a.post(url, { brandId: 'esun', score: 4 })).json.id).toBe(first.json.id); expect((await get()).total).toBe(3);
  expect((await b.post(`${url}/${second.id}/helpful`)).status).toBe(403); expect((await guest.post(`${url}/${second.id}/helpful`)).status).toBe(401);
  await a.post(`${url}/${second.id}/helpful`); expect((await a.post(`${url}/${second.id}/helpful`)).json).toEqual({ voted: true, helpful: 1 });
  expect((await get('&sort=helpful')).reviews[0].id).toBe(second.id); expect((await get('&sort=new')).reviews[0].body).toBe('好印');
  expect((await a.del(`${url}/${second.id}/helpful`)).json).toEqual({ voted: false, helpful: 0 });
  expect((await a.patch(`${url}/${second.id}`, { score: 1 })).status).toBe(404); expect((await b.patch(`${url}/${second.id}`, { score: 3, product: 'PLA+', body: '調過溫度後普通' })).status).toBe(200);
  r = await get('&stars=3', b); expect(r.reviews[0]).toMatchObject({ body: '調過溫度後普通', own: 1 }); expect(r.reviews[0].updatedAt).toBeGreaterThan(0);
  // Advertising waits; three separate reports hide a review; the administrator can bring it back.
  expect((await d.post(url, { brandId: 'esun', score: 5, body: '買一送一 www.shop.example 加賴' })).json.status).toBe('pending'); expect((await get()).total).toBe(3); expect((await get('', d)).mine[0].status).toBe('pending');
  for (const who of [a, c, d]) expect((await who.post(`${url}/${second.id}/report`, {})).status).toBe(201);
  expect((await get()).total).toBe(2); const queue = (await admin.get('/api/admin/moderation')).json; expect(queue.reviews.find((x) => x.id === second.id).reports).toBe(3); expect(queue.recent.some((x) => x.id === first.json.id)).toBe(true);
  await b.patch(`${url}/${second.id}`, { score: 3, product: 'PLA+' }); expect((await get()).total).toBe(2); // editing does not get around the check
  await approve('review', second.id); expect((await get()).total).toBe(3);
  expect((await guest.get(`${url}/stats`)).json.brands.esun).toEqual([4, 3]);
  expect((await a.del(`${url}/${second.id}`)).status).toBe(404); expect((await b.del(`${url}/${second.id}`)).status).toBe(200); expect((await get()).total).toBe(2);
});

test('writes from other websites are blocked and sign-in cannot redirect away', async () => {
  expect((await maker.post('/api/models', meta(), { origin: 'https://evil.example' })).status).toBe(403);
  expect((await maker.post('/api/models', meta(), { 'sec-fetch-site': 'cross-site' })).status).toBe(403);
  expect((await guest.get('/api/auth/start/google')).status).toBe(503);
  const { returnPath } = await import('../../worker/auth.ts');
  for (const bad of ['//evil.example', 'https://evil.example', '/\\evil.example', '/api/auth/logout', '/.//evil.example', null]) expect(returnPath(bad), String(bad)).toBe('/');
  expect(returnPath('/models/upload/?a=1')).toBe('/models/upload/?a=1');
});

test('profile, data export and account deletion', async () => {
  const who = await client(server.origin, 'leaving@example.test');
  expect((await who.put('/api/me', { handle: 'sleepyshiba', name: 'x' })).status).toBe(409);
  expect((await who.put('/api/me', { handle: 'leaving-soon', name: '小明', bio: '' })).status).toBe(200);
  const id = await upload(who); await approve('model', id);
  expect((await guest.get('/api/creators/leaving-soon')).json).toMatchObject({ name: '小明', models: 1 });
  expect((await guest.get('/creators/leaving-soon/')).text).toContain('小明');
  expect((await who.get('/api/me/export')).json).toMatchObject({ member: [{ email: 'leaving@example.test' }] });
  expect((await who.del('/api/me', { confirm: 'no' })).status).toBe(400);
  expect((await who.del('/api/me', { confirm: '刪除我的帳號' })).status).toBe(200);
  expect((await who.get('/api/session')).json.user).toBeNull();
  expect((await guest.get(`/api/models/${id}`)).status).toBe(404);
  expect((await guest.get('/api/creators/leaving-soon')).status).toBe(404);
});
