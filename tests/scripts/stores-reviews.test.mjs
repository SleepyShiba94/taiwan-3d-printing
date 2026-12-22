import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import YAML from 'yaml';
import { extract, sentence } from '../../scripts/lib/review-extract.mjs';
import { alsoOnMap, brandKey, channelKeys, mapsNameUrl, mapsUrl, parseAddress } from '../../scripts/lib/stores.mjs';
import { goodsAliases, meaningOf, readShopQuery } from '../../src/lib/goods-search';
import { diff, VIEWS } from '../../scripts/update.mjs';

const json = (f) => JSON.parse(readFileSync(`src/data/generated/${f}.json`, 'utf8'));
const yaml = (f) => YAML.parse(readFileSync(`src/data/${f}.yaml`, 'utf8'));
const review = (rating, text) => extract({ rating, head: '', text });

describe('shops', () => {
  const { stores } = json('stores');
  it('has unique ids and a Google Maps link for every shop', () => {
    expect(new Set(stores.map((s) => s.id)).size).toBe(stores.length);
    for (const s of stores) { const u = new URL(mapsUrl(s)); expect(u.host + u.pathname, s.id).toBe('www.google.com/maps/search/'); expect(u.searchParams.get('query').length, s.id).toBeGreaterThan(3); }
  });
  it('puts every address in the county it is listed under', () => {
    for (const s of stores) if (s.address) expect(s.address.startsWith(s.city), `${s.id} ${s.address}`).toBe(true);
  });
  it('does not list one address twice for the same shop', () => {
    const keys = stores.filter((s) => s.address).map((s) => `${s.name}|${s.branch ?? ''}|${s.address}`); expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });
  it('reads Taiwanese addresses', () => {
    expect(parseAddress('台北市士林區重慶北路四段71號1樓')).toMatchObject({ city: '臺北市', district: '士林區' });
    expect(parseAddress('高雄市前鎮區中華五路1號').district).toBe('前鎮區'); expect(parseAddress('桃園市平鎮區中豐路1號').district).toBe('平鎮區');
  });
  it('opens shops without a written address at their stored point, with the name as a second link', () => {
    const s = { name: '甲五金行', city: '臺中市', district: '北區', lat: 24.15, lon: 120.68 };
    expect(new URL(mapsUrl(s)).searchParams.get('query')).toBe('24.15,120.68'); expect(new URL(mapsNameUrl(s)).searchParams.get('query')).toContain('甲五金行');
    expect(new URL(mapsUrl({ ...s, address: '臺中市北區三民路1號' })).searchParams.get('query')).toContain('三民路'); expect(mapsNameUrl({ ...s, address: 'x' })).toBeNull();
  });
  it('keeps blocked shops out and merged shops single', () => {
    const block = YAML.parse(readFileSync('scripts/stores/blocklist.yaml', 'utf8')); const names = stores.map((s) => s.name);
    expect(names.filter((n) => (block.names ?? []).includes(n))).toEqual([]); expect(names.filter((n) => /雞肉飯/.test(n))).toEqual([]);
    expect(names.filter((n) => /第一化工/.test(n)).length).toBeLessThanOrEqual(1); expect(names.filter((n) => /^南一電子/.test(n)).length).toBeLessThanOrEqual(1);
  });
  it('counts a chain, a same-name group and a shop in both lists once', () => {
    expect(brandKey('旺客隆五金百貨')).toBe(brandKey('旺客隆大賣場')); expect(brandKey('永發五金行')).toBeNull();
    expect(channelKeys([{ id: '1', name: 'A', chain: 'x' }, { id: '2', name: 'B', chain: 'x' }, { id: '3', name: '永發五金行' }]).size).toBe(2);
    expect(alsoOnMap([{ name: '某店', url: 'https://www.a.tw/' }, { name: '別家', url: 'https://b.tw/' }], [{ name: '某店門市', website: 'https://a.tw/x' }]).length).toBe(1);
  });
});

describe('store reviews', () => {
  const { reviews } = json('store-reviews');
  it('counts one person once per product and keeps no names', () => {
    const p = reviews.map((r) => r.p); expect(p.every(Boolean)).toBe(true); expect(new Set(p).size).toBe(p.length);
    for (const r of reviews) expect(Object.keys(r).some((k) => /name|who|author/.test(k)), r.id).toBe(false);
  });
  it('cites a page and a short quote only', () => { for (const r of reviews) { expect(r.url).toMatch(/^https:/); expect(r.quote.length, r.id).toBeLessThanOrEqual(120); } });
  it('knows every brand', () => {
    const ids = new Set([...yaml('brands'), ...yaml('brands-basic'), ...json('filament-db').brands].map((b) => b.id)); for (const r of reviews) expect(ids.has(r.brand_id), r.brand_id).toBe(true);
  });
  it('reads praise, problems and negation', () => {
    expect(sentence(review(2, 'It clogged my nozzle and prints are brittle.'))).toMatch(/偏脆.*堵頭/);
    expect(review(5, 'No stringing at all, prints great.').problems).toEqual([]);
    expect(review(5, 'Thanks!').points).toBe(0);
    expect(sentence(review(5, 'Prints great but I could not stand the smell.'))).not.toMatch(/氣味/);
    expect(sentence(review(5, 'Prints great, but very minor stringing.'))).not.toMatch(/牽絲/);
    expect(sentence(review(1, 'I could not stand the smell.'))).toMatch(/有氣味/);
    expect(review(2, 'Awful, constant jams.').sentiment).toBe('negative');
  });
});

describe('summaries never turn a review around', () => {
  const { reviews } = json('store-reviews'); const shown = (id) => { const r = reviews.find((x) => x.id === id); return r && !r.thin ? r.summary : ''; };
  // Each of these was once summarised as the opposite of what the buyer wrote, or without the drawback.
  it.each([
    ['3djake-15552', /脆/], ['3djake-18528', /強度不如/], ['3djake-45658', /剝開/], ['polymaker-us-44370ff5db7e4d', /黏不住/], ['elegoo-us-50df1b0bb6a544', /不適合新手/],
  ])('%s keeps the drawback', (id, drawback) => { expect(shown(id)).toMatch(drawback); });
  it('american-filament-0456f8bc82fc46: a sealed bag with holes is not "dry on arrival"', () => {
    expect(shown('american-filament-0456f8bc82fc46')).toBe('');
    expect(sentence(review(5, 'Filament is great, the sealed bag had holes in it but once I dried it out it was fine'))).not.toMatch(/乾燥|包裝完整/);
  });
  it('reads the same wording safely', () => {
    expect(sentence(review(4, 'I find it can be a little brittle, particularly between layers.'))).not.toMatch(/不脆|韌性好/);
    expect(sentence(review(4, "Unfortunately its not that strong. It definitely doesn't have improved strength."))).not.toMatch(/強度或韌性好/);
    for (const t of ['I find it can be a little brittle.', 'Works great, less stringing than others but still stringing.', 'First 50 m was fine and then heard popping noise.']) expect(review(5, t).unsure, t).toBe(true);
    expect(sentence(review(5, 'Works well. It is important to dry this if you want a good finish.'))).not.toContain('到貨乾燥');
    expect(sentence(review(5, 'Always well packaged and works perfectly.'))).toMatch(/包裝完整/); expect(sentence(review(5, 'Easy to order with no issues, always prompt with delivery.'))).not.toMatch(/容易列印/);
  });
  it('mentions drying and an enclosure only when they were used', () => {
    const c = (t) => review(5, `Prints great. ${t}`).conditions ?? '';
    expect(c('I print it without an enclosure.')).toContain('無機箱'); expect(c('No enclosure needed.')).not.toContain('有封閉機箱'); expect(c('I use an enclosure.')).toContain('有封閉機箱'); expect(c('You should use an enclosure.')).not.toContain('機箱');
    expect(c('I dried it for 6 hours.')).toContain('有烘乾'); expect(c('I never dried it.')).not.toContain('有烘乾'); expect(c('No drying needed.')).not.toContain('有烘乾');
  });
  it('does not turn "my go-to", a reliable shop or a doubtful nozzle into steady quality', () => {
    expect(sentence(review(5, 'My go-to filament. Prints great.'))).toBe('容易列印、買家的常用線材。'); expect(sentence(review(5, 'Cheaper than my previous go to brand and prints great.'))).not.toMatch(/常用線材/);
    for (const t of ["I don't know for sure if a 0,4 mm nozzle is reliable enough. Prints great.", 'They have always been very prompt and reliable. Prints great.', 'Reel is wound consistently. Prints great.']) expect(sentence(review(5, t))).toBe('容易列印。');
    expect(sentence(review(5, 'Very consistent quality.'))).toBe('品質穩定。'); expect(sentence(review(5, 'Consistency roll after roll.'))).toBe('每捲品質穩定。');
  });
  it('understands negations without an apostrophe', () => {
    const c = (t) => review(5, t).conditions ?? '';
    const said = 'Worked flawlessly. I was so excited to try this out I didnt even put it in the dryer before loading it into my AMS.';
    expect(c(said)).toBe('用 AMS'); expect((reviews.find((r) => r.id === 'american-filament-f6de114bc75d42')?.conditions ?? '')).not.toContain('有烘乾');
    for (const t of ['I havent dried it.', 'It wasnt dried first.', "I did'nt put it in the dryer.", 'I dont put it in the dryer.']) expect(c(`Prints great. ${t}`), t).not.toContain('有烘乾');
    expect(c('Prints great. I dont have an enclosure.')).toContain('無機箱');
    expect(sentence(review(5, 'Prints great and I didnt have any stringing.'))).toMatch(/幾乎不牽絲/); expect(sentence(review(4, 'The parts arent strong.'))).not.toMatch(/強度或韌性好/); expect(sentence(review(4, 'It isnt easy to print.'))).not.toMatch(/容易列印/);
  });
  it('quotes the buyer word for word, missing apostrophes included', () => {
    const t = 'I dont like many brands and I cant say that often, but this one did not disappoint: no stringing at all on my printer.'; expect(t).toContain(review(5, t).quote);
  });
  it('shows automatic summaries only for clearly positive five-star reviews', () => { expect(reviews.filter((r) => !r.thin && !r.written && (r.rating < 5 || r.sentiment !== 'positive')).map((r) => r.id)).toEqual([]); });
  it('keeps PCTG apart from PETG', () => { expect(reviews.filter((r) => /PCTG/i.test(r.product) && r.material !== 'PCTG')).toEqual([]); expect(reviews.some((r) => r.material === 'PCTG')).toBe(true); });
});

describe('troubleshooting and substitutes', () => {
  it('has a shop filter for every item to buy, and says so when nothing is needed', () => {
    const goods = yaml('shopping'); const known = new Set(goods.map((g) => g.id)); const parts = new Set(goods.flatMap((g) => [g.part, ...(g.also ?? [])]));
    const open = []; for (const t of yaml('troubleshooting')) { for (const g of t.goods ?? []) expect(known.has(g), g).toBe(true); for (const p of t.parts) if (!parts.has(p)) open.push(p); if (t.no_purchase) expect(t.parts.length + (t.goods?.length ?? 0), t.id).toBe(0); }
    expect([...new Set(open)]).toEqual(['ams-spool-adapter']); // printed or ordered from Bambu Lab, no kind of shop sells it
  });
  it('points only to parts that exist', () => {
    const parts = new Set(yaml('parts').map((p) => p.id)); for (const t of yaml('troubleshooting')) for (const p of t.parts ?? []) expect(parts.has(p), `${t.id}: ${p}`).toBe(true);
  });
});

describe('update report', () => {
  it('lists what was added and removed', () => {
    const v = VIEWS.stores; const a = JSON.stringify({ stores: [{ id: '1', city: '臺北市', name: '甲' }, { id: '2', city: '臺北市', name: '乙' }] }); const b = JSON.stringify({ stores: [{ id: '2', city: '臺北市', name: '乙' }, { id: '3', city: '臺南市', name: '丙' }] });
    expect(diff(v, a, b)).toEqual({ before: 2, total: 2, added: ['臺南市 丙'], removed: ['臺北市 甲'] });
  });
});

describe('low ratings are not misrepresented', () => {
  it('does not read a list item after a negation as "no smell"', () => {
    expect(sentence(review(2, 'The colour is nice but i will not buy it again: -It smells a lot. -Tangled spool.'))).not.toContain('幾乎沒有氣味');
  });
  it('never lists a review of three stars or fewer with automatic praise only', () => {
    const good = /^(?:容易列印|顏色好看|表面質感好|平台附著好|每捲品質穩定|品質穩定|買家的常用線材|價格划算|、)+。$/;
    expect(json('store-reviews').reviews.filter((r) => !r.thin && !r.written && r.rating <= 3 && good.test(r.summary))).toEqual([]);
  });
});

describe('typing something to buy', () => {
  const known = yaml('shopping').map((g) => ({ key: 'type', value: g.id, accepts: g.types, names: goodsAliases(g).split(/\s+/) })); const cities = ['臺北市', '新竹市', '新竹縣', '臺中市'];
  it.each([['M3', 'fasteners'], ['m3x10', 'fasteners'], ['螺絲', 'fasteners'], ['PETG', 'printing'], ['磁鐵', 'magnets']])('%s goes to the specialist first', (w, type) => { expect(meaningOf(w, known)[0].accepts[0]).toBe(type); });
  it('防潮箱 is known', () => { expect(meaningOf('防潮箱', known)[0].value).toBe('drybox'); });
  it('reads a county in either spelling', () => {
    for (const q of ['M3 螺絲 台中', 'M3 螺絲 臺中市', '台中螺絲']) expect(readShopQuery(q, known, cities)).toMatchObject({ city: '臺中市', goods: { value: 'screw-m3' } });
    expect(readShopQuery('PETG 牽絲', known, cities)).toBeNull(); expect(readShopQuery('台中', known, cities)).toBeNull();
  });
});

describe('price report', () => {
  it('counts a product page once however many dated prices it has', () => {
    const p = (id, source_id) => ({ id, source_id, product: 'X', seller: 'Y' }); expect(diff(VIEWS.prices, JSON.stringify([p('a-1', 'a')]), JSON.stringify([p('a-1', 'a'), p('a-2', 'a')]))).toMatchObject({ before: 1, total: 1, added: [] });
  });
});
