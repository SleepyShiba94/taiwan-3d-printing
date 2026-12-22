// Browser journeys against a running local server (npm start). Usage: npm run test:e2e [-- http://127.0.0.1:8787]
// Uses the installed Chrome. Creates test members and models in the LOCAL database only.
import { chromium } from 'playwright-core';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const base = process.argv[2] ?? 'http://127.0.0.1:8787';
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(`${base}/`)) throw new Error('Local servers only.');
const tmp = mkdtempSync(path.join(tmpdir(), 'portal-e2e-'));
const run = Date.now().toString(36);
const results = [];
const check = (ok, name, detail = '') => { results.push([Boolean(ok), name]); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ` ${detail}`}`); };

/** A closed 20 mm cube as binary STL. */
function cube() {
  const v = [[0, 0, 0], [20, 0, 0], [20, 20, 0], [0, 20, 0], [0, 0, 20], [20, 0, 20], [20, 20, 20], [0, 20, 20]];
  const f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  const b = Buffer.alloc(84 + f.length * 50); b.writeUInt32LE(f.length, 80);
  f.forEach((t, i) => t.forEach((p, j) => v[p].forEach((c, k) => b.writeFloatLE(c, 84 + i * 50 + 12 + j * 12 + k * 4))));
  return b;
}
const stl = path.join(tmp, '方塊.stl'); writeFileSync(stl, cube());
const bad = path.join(tmp, 'bad.stl'); writeFileSync(bad, 'this is not a model');
const extra = process.env.SAMPLE_3MF;

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
async function person(width = 390) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'zh-TW', acceptDownloads: true, hasTouch: width < 500 });
  const page = await context.newPage(); page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => errors.push(`${page.url()} ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/status of (400|401|403|404|413|415)/.test(m.text()) && errors.push(`${page.url()} ${m.text()}`));
  return page;
}
const login = (page, email) => page.evaluate((e) => fetch('/api/auth/dev', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e }) }).then((r) => r.ok), email);
const step = async (name, fn) => { try { await fn(); } catch (e) { check(false, name, e.message.split('\n')[0]); } };

// ---- 1. First-time visitor on a phone: find an answer, a shop and an opinion without help.
async function visitor() {
  const p = await person();
  await step('visitor: home', async () => {
    await p.goto(base); await p.fill('#home-q', '拉絲'); await p.keyboard.press('Enter'); await p.waitForURL('**/search/**');
    await p.waitForFunction(() => /找到/.test(document.querySelector('#search-status').textContent));
    check(await p.locator('.result-pages a[href*="troubleshooting"]').count(), 'search: everyday word 拉絲 finds the troubleshooting page');
  });
  await step('visitor: menu', async () => {
    await p.goto(base); await p.click('.mobile-menu summary'); await p.click('.mobile-nav a:has-text("印壞了怎麼辦")'); await p.waitForURL('**/troubleshooting/');
    await p.fill('[data-filter-search]', '毛毛'); await p.waitForTimeout(100);
    check(await p.locator('.symptom:visible').count() === 1 && await p.locator('#stringing').isVisible(), 'troubleshooting: 毛毛 narrows to stringing');
  });
  await step('visitor: reviews', async () => {
    const loaded = () => p.waitForFunction(() => /共 \d,\d{3} 則/.test(document.querySelector('[data-filter-count]')?.textContent ?? '')); await p.goto(`${base}/reviews/`); await loaded(); await p.click('button[data-filter-button="PETG"]'); await p.selectOption('[data-filter-select=brand]', 'sunlu');
    const cards = p.locator('.review:visible'); const n = await cards.count();
    check(n > 3 && (await cards.allTextContents()).every((t) => t.includes('SUNLU') && t.includes('來源：')), 'reviews: PETG + SUNLU, every card names its source');
    await p.goto(`${base}/reviews/`); await loaded(); const before = await cards.count(); await p.click('[data-filter-more]'); check(await cards.count() > before, 'reviews: show more');
  });
  await step('visitor: shops nearby', async () => {
    await p.goto(`${base}/stores/`); await p.waitForFunction(() => /共 \d{1,2},\d{3} 間/.test(document.querySelector('[data-filter-count]')?.textContent ?? ''));
    check(!await p.locator('[data-filter-select=district]').isVisible(), 'shops: district is hidden until a county is chosen');
    const label = await p.locator('[data-filter-select=type] option').evaluateAll((o) => o.find((x) => x.textContent.includes('螺絲')).textContent); await p.selectOption('[data-filter-select=type]', { label });
    await p.selectOption('[data-filter-select=city]', '臺中市'); await p.waitForTimeout(200); const d = p.locator('[data-filter-select=district]'); check(await d.isVisible(), 'shops: district appears');
    await d.selectOption('西屯區'); await p.waitForTimeout(200); const cards = p.locator('.store:visible'); const n = await cards.count(); const texts = await cards.allTextContents();
    check(n > 0 && texts.every((t) => t.includes('臺中市') && t.includes('西屯區')), `shops: screws in 臺中市西屯區 gives ${n} shops`);
    const maps = await p.locator('.store:visible .store-actions .button:not(.secondary)').evaluateAll((a) => a.map((x) => x.href)); check(maps.length === n && maps.every((h) => h.startsWith('https://www.google.com/maps/search/?api=1&query=')), 'shops: every card opens Google Maps');
    await p.goto(`${base}/stores/taipei/`); check(await p.locator('.store:visible').count() > 10, 'shops: county page lists shops without scripts loading data');
    await p.goto(`${base}/stores/?city=${encodeURIComponent('臺北市')}`); await p.waitForSelector('.store [data-save-shop]'); await p.locator('.store:visible [data-save-shop]').first().click(); await p.reload(); await p.selectOption('[data-filter-select=has]', 'saved'); await p.waitForTimeout(300); check(await p.locator('.store:visible').count() === 1, 'shops: favourite kept on the device and filterable');
    const title = (await p.locator('.store:visible h3').textContent()).trim(); await p.locator('.store:visible h3 a').click(); await p.waitForSelector('#share-shop'); check((await p.textContent('h1')).includes(title.slice(0, 3)), 'shops: detail page opens');
    await p.goto(`${base}/search/?q=${encodeURIComponent('振宇五金')}`); await p.waitForSelector('#shop-names .store'); check(true, 'search: finds shops by name');
  });
  await step('visitor: help by group', async () => {
    await p.goto(`${base}/troubleshooting/`); await p.click('button[data-filter-button=clog]'); const all = p.locator('.symptom:visible'); check(await all.count() > 4, 'troubleshooting: group button narrows the list');
    const last = await p.locator('.symptom').last().getAttribute('id'); await p.goto(`${base}/troubleshooting/`); await p.click('.symptoms summary'); await p.click(`.symptoms a[href="#${last}"]`); await p.waitForTimeout(300); check(await p.locator(`#${last}`).isVisible(), 'troubleshooting: a link from the full list opens an entry beyond the first page');
  });
  await step('visitor: buy', async () => {
    await p.goto(`${base}/buy/?kind=repair`); const shown = await p.locator('[data-filter-card]:visible').count(); const all = await p.locator('[data-filter-card]').count();
    check(shown > 0 && shown < all, 'buy: link opens with the filter set');
  });
  await step('visitor: upload needs login', async () => {
    await p.goto(`${base}/models/upload/`); await p.waitForSelector('.login-panel'); check(true, 'upload: asks to sign in and says why');
  });
}

// ---- 2. Creator uploads, admin approves, another member finds, downloads and reacts.
async function creator() {
  const a = await person(); const name = `測試方塊 ${run}`; let id;
  await step('creator: upload', async () => {
    await a.goto(base); check(await login(a, `maker-${run}@example.test`), 'creator signs in');
    await a.goto(`${base}/models/upload/`); await a.waitForSelector('#files', { state: 'attached' });
    await a.setInputFiles('#files', [stl]); await a.waitForSelector('#preview canvas'); check(true, 'upload: 3D preview appears before sending');
    await a.click('#publish'); check(await a.inputValue('#upload-form [name=title]') === '方塊' && /勾選/.test(await a.textContent('#message')), 'upload: name filled in from the file, only the rights confirmation is asked for', await a.textContent('#message'));
    await a.fill('#upload-form [name=title]', name); await a.fill('#upload-form [name=description]', '自動測試用的 20 mm 方塊。'); await a.locator('[name=category]').first().check({ force: true });
    await a.check('[name=rightsConfirmed]'); await a.click('#publish'); await a.waitForURL(/account\/\?saved=pending/, { timeout: 20000 });
    await a.waitForSelector('text=已送出審核'); check(true, 'upload: confirms what happens next'); await a.click(`.model-card h3 a:has-text("${name}")`); await a.waitForURL(/models\/[0-9a-f-]{36}/);
    id = a.url().match(/[0-9a-f-]{36}/)[0]; await a.waitForSelector('h1:has-text("測試方塊")');
    await a.waitForSelector('.state-pending'); check(true, 'upload: page says it is waiting for review');
    const lic = await a.textContent('.licence'); check(/CC BY-NC 4\.0/.test(lic) && /不可以：販售/.test(lic), 'upload: untouched licence questions save exactly what they show (no selling)', lic);
    check(/20 × 20 × 20 mm/.test(await a.textContent('.model-page')), 'model: size measured from the file');
    check(await a.locator('.thumbs img').count(), 'model: cover image generated automatically');
  });
  if (!id) return;
  await step('creator: bad file', async () => {
    await a.goto(`${base}/models/upload/`); await a.setInputFiles('#files', [bad]); await a.waitForTimeout(800);
    await a.fill('#upload-form [name=title]', '壞檔'); await a.fill('#upload-form [name=description]', '測試壞檔的提示訊息'); await a.locator('[name=category]').first().check({ force: true }); await a.click('#keep');
    await a.waitForFunction(() => document.querySelector('#message').textContent.length > 5); check(!/undefined|Error|null/.test(await a.textContent('#message')), 'upload: broken file gives a readable message', await a.textContent('#message'));
  });
  const v = await person(1280);
  await step('visitor cannot see pending', async () => { await v.goto(`${base}/models/${id}/`); await v.waitForSelector('text=找不到這個模型'); check(true, 'pending model is hidden from others'); });
  const m = await person(1280);
  await step('admin: approve', async () => {
    await m.goto(base); await login(m, 'admin@example.test'); await m.goto(`${base}/admin/`); const row = m.locator(`article:has-text("${name}"), li:has-text("${name}")`).first(); await row.waitFor();
    await row.locator('button:has-text("公開"), button:has-text("核准"), button:has-text("通過")').first().click(); await m.waitForTimeout(700);
    await v.goto(`${base}/models/?q=${encodeURIComponent(run)}`); await v.waitForSelector(`.model-card:has-text("${name}")`); check(true, 'approved model is found by search');
  });
  await step('visitor: download', async () => {
    await v.click(`.model-card h3 a`); await v.waitForSelector('.download'); const [d] = await Promise.all([v.waitForEvent('download'), v.click('.download')]);
    check(d.suggestedFilename() === '方塊.stl', 'download works without an account and keeps the Chinese file name', d.suggestedFilename());
    await v.click('button:has-text("收藏")'); check(await v.locator('.actions .login-panel').count(), 'favourite: explains that sign-in is needed');
    await v.click('.view-3d'); await v.waitForSelector('.model-stage canvas'); check(true, 'model: 3D view opens');
  });
  await step('member: react', async () => {
    await login(v, `fan-${run}@example.test`); await v.reload(); await v.click('.actions button:has-text("收藏")'); await v.waitForSelector('button:has-text("已收藏")');
    await v.click('button:has-text("我要留言"), [name=body]'); await v.fill('.model-page [name=body]', '<b>好用</b>，謝謝'); await v.click('button:has-text("送出留言")'); await v.waitForSelector('.comment-list li');
    check((await v.textContent('.comment-list')).includes('<b>好用</b>'), 'comment: posted, HTML shown as plain text');
    await v.click('button:has-text("我也印了")'); await v.fill('form.card [name=body]', '0.2 mm 一次成功'); await v.click('button:has-text("送出列印成果")'); await v.waitForSelector('text=已公開，謝謝分享'); check(true, 'print result: words are public at once');
    await v.goto(`${base}/account/`); await v.waitForSelector(`.model-card:has-text("${name}")`); check(true, 'account: favourite is listed');
  });
  await step('member: filament review', async () => {
    await v.goto(`${base}/filaments/sunlu/`); await v.click('#member-reviews .review-writer button'); await v.click('#member-reviews .star-input label[title="4 顆星"]'); await v.click('#member-reviews button:has-text("送出評價")'); await v.waitForSelector('text=已公開，謝謝你的評價'); check(true, 'filament review: stars alone are published');
    const mine = v.locator('#member-reviews .card.review', { has: v.locator('button:has-text("修改")') }).first(); await mine.locator('button:has-text("修改")').click(); await v.fill('#member-reviews form [name=body]', '好印'); await v.click('button:has-text("儲存修改")'); await v.waitForSelector('#member-reviews .review-text:has-text("好印")'); check(true, 'filament review: own review edited');
    const g = await person(390); await g.goto(`${base}/filaments/sunlu/`); await g.waitForSelector('.rating-big'); await g.locator('.rating-bars button').nth(1).click(); await g.waitForSelector('.filter-chip:has-text("4 星 ×")'); check(await g.locator('#member-reviews .card.review').count() > 0, 'filament review: filter by stars');
    await g.click('#member-reviews .helpful'); check(await g.locator('#member-reviews .login-panel').count(), 'helpful: explains that sign-in is needed');
    await v.reload(); const again = v.locator('#member-reviews .card.review', { has: v.locator('button:has-text("刪除")') }).first(); await again.locator('button:has-text("刪除")').click(); await again.locator('button:has-text("確定刪除")').click(); await v.waitForSelector('text=已刪除你的評價'); check(true, 'filament review: own review deleted');
  });
  await step('creator: edit and delete', async () => {
    await a.goto(`${base}/models/upload/?edit=${id}`); await a.waitForFunction((n) => document.querySelector('#upload-form [name=title]').value === n, name); await a.fill('#upload-form [name=title]', `${name} 改版`); if (extra) await a.setInputFiles('#files', [extra]);
    await a.click('#publish'); await a.waitForURL(/account\/\?saved/, { timeout: 25000 }); await a.goto(`${base}/models/${id}/`); await a.waitForSelector('h1:has-text("改版")'); check(true, 'edit: title changed');
    if (extra) { await a.waitForSelector('.files li'); check(await a.locator('.files li').count() === 2, 'edit: a second file (real 3MF) added'); await a.locator('.files li:has-text("3mf") button').click(); await a.waitForSelector('.model-stage canvas', { timeout: 20000 }); check(true, 'real 3MF previews in the browser'); }
    a.once('dialog', (d) => d.accept()); await a.goto(`${base}/models/upload/?edit=${id}`); await a.waitForSelector('#delete:visible'); await a.click('#delete'); await a.waitForURL(/account/); await v.goto(`${base}/models/${id}/`); await v.waitForSelector('text=找不到這個模型'); check(true, 'delete: gone for everybody');
  });
}

// ---- 3. Every page: no sideways scrolling, no errors, one h1, labelled controls, tappable targets.
async function layout() {
  const paths = ['/', '/reviews/', '/prices/', '/filaments/', '/filaments/compare/', '/filaments/bambu-lab/', '/buy/', '/stores/', '/stores/kaohsiung/', '/filaments/polymaker/', '/filaments/coex/', '/parts/', '/substitutes/', '/printers/', '/troubleshooting/', '/guides/', '/guides/getting-started/', '/learn/', '/makerspaces/', '/events/', '/community/', '/tools/', '/search/?q=PETG', '/updates/', '/about/', '/models/', '/models/upload/', '/creators/', '/account/', '/policies/'];
  const jobs = [360, 768, 1280].flatMap((w) => paths.map((x) => [w, x]));
  await Promise.all([0, 1, 2, 3].map(async () => {
    const p = await person(1280);
    for (let j; (j = jobs.shift());) {
      const [w, x] = j; await p.setViewportSize({ width: w, height: 844 });
      try {
        await p.goto(base + x, { waitUntil: 'load' }); await p.waitForTimeout(250);
        const r = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, h1: [...document.querySelectorAll('h1')].filter((e) => e.offsetParent).length,
          bare: [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter((e) => !e.labels?.length && !e.getAttribute('aria-label')).length,
          noname: [...document.querySelectorAll('button,a[href]')].filter((e) => e.offsetParent && !e.getAttribute('aria-hidden') && !e.textContent.trim() && !e.getAttribute('aria-label')).length,
          small: innerWidth < 500 ? [...document.querySelectorAll('button,select,input[type=search],.button,summary')].filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 24).length : 0 }));
        if (r.over > 0 || r.h1 !== 1 || r.bare || r.noname || r.small) check(false, `layout ${w} ${x}`, JSON.stringify(r)); else results.push([true, `layout ${w} ${x}`]);
      } catch (e) { check(false, `layout ${w} ${x}`, e.message.split('\n')[0]); }
    }
  }));
  console.log('layout: 30 pages at 360, 768 and 1280 px checked');
}
await Promise.all([visitor(), creator(), layout()]);
check(errors.length === 0, 'no browser errors', JSON.stringify([...new Set(errors)].slice(0, 5)));
await browser.close();
const failed = results.filter(([ok]) => !ok).length;
console.log(`${results.length - failed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
