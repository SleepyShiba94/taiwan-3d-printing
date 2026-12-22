import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { houseNumber, mapPlace, registryAddress, registryShop } from '../../scripts/lib/open-places.mjs';
import { dedupe } from '../../scripts/lib/stores.mjs';
import { shopCard } from '../../src/lib/store-card';
import { addsPraise } from '../../scripts/lib/review-extract.mjs';
import { logoHtml } from '../../src/lib/logo-html';

const json = (f) => JSON.parse(readFileSync(`src/data/generated/${f}.json`, 'utf8'));
const reg = (name, codes, address = '臺中市東區振興里００８鄰信義街１１１號') => registryShop({ name, codes, address, tax: '12345678' });

describe('open data sets', () => {
  it('cleans registered addresses', () => {
    expect(registryAddress('臺中市東　區振興里００８鄰信義街１１１號（１樓）')).toMatchObject({ city: '臺中市', district: '東區', address: '臺中市東區信義街111號1樓' });
    expect(registryAddress('澎湖縣馬公市西衛里012鄰317號').address).toBe('澎湖縣馬公市西衛里317號');
    expect(houseNumber('信義街１１１之２號')).toBe('111-2');
  });
  it('lists a business only when its name and trade both point to a shop', () => {
    expect(reg('大發五金行', ['474111'])).toMatchObject({ type: 'hardware', district: '東區' });
    expect(reg('大發五金工廠', ['259400'])).toBeNull(); expect(reg('小美早餐店', ['561113'])).toBeNull();
    expect(reg('大發五金行', ['474111'], '臺中市東區信義街111號5樓')).toBeNull(); // not a shop front
  });
  it('rejects map places of another kind and doubtful ones', () => {
    const place = (o) => mapPlace({ conf: 0.9, city: '臺中市', district: '東區', locality: '台中市', address: '信義街111號', phone: '+886422110000', lat: 24.1, lon: 120.7, cat: 'hardware_store', ...o });
    expect(place({ name: '大發五金行' })).toMatchObject({ type: 'hardware', city: '臺中市' });
    expect(place({ name: '小螺絲美學', cat: 'beauty_salon' })).toBeNull(); expect(place({ name: '大發五金行', conf: 0.2 })).toBeNull();
  });
  it('merges the same shop from several sources', () => {
    const base = { type: 'hardware', city: '臺中市', district: '東區', address: '臺中市東區信義街111號' };
    expect(dedupe([{ ...base, name: '大發五金行', origin: 'osm' }, { ...base, name: '大發五金', origin: 'registry' }]).rows).toHaveLength(1);
  });
});

const types = Object.fromEntries([...new Set(json('stores').stores.map((s) => s.type))].map((t) => [t, { label: t, usual: '' }])); const ctx = { types, trades: {}, base: '/' };
describe('shop cards', () => {
  const { stores } = json('stores');
  it('says when only a registration is known', () => {
    const only = stores.filter((s) => s.origin === 'registry'); expect(only.length).toBeGreaterThan(1000);
    for (const s of only.slice(0, 50)) expect(shopCard(s, ctx), s.id).toMatch(/登記/);
  });
  it('escapes text that comes from open data', () => {
    const html = shopCard({ ...stores[0], name: '<img src=x onerror=alert(1)>', phone: '"><script>' }, ctx); expect(html).not.toMatch(/<img src=x|<script/);
    expect(logoHtml(null, '<b>x', '/')).not.toContain('<b>');
  });
});

describe('logos', () => {
  const logos = json('logos');
  it('has a file, a source page and a date for every logo, and no unused file', () => {
    const used = new Set(); for (const [h, i] of Object.entries(logos.items)) { expect(existsSync(`public/logos/${i.file}`), h).toBe(true); expect(i.source, h).toMatch(/^https?:/); expect(i.page, h).toMatch(/^https?:/); expect(i.accessed, h).toMatch(/^20\d\d-\d\d-\d\d$/); used.add(i.file); }
    expect(readdirSync('public/logos').filter((f) => !used.has(f))).toEqual([]);
    for (const [id, h] of Object.entries(logos.ids)) expect(logos.items[h], id).toBeTruthy();
  });
  it('keeps pictures small and vector files harmless', () => {
    for (const f of readdirSync('public/logos')) { expect(statSync(`public/logos/${f}`).size, f).toBeLessThan(40_000); if (f.endsWith('.svg')) expect(readFileSync(`public/logos/${f}`, 'utf8'), f).not.toMatch(/<script|<foreignObject|\son\w+=|javascript:/i); }
  });
});

describe('a "but" in a five-star review', () => {
  it('is harmless only when it adds praise', () => {
    expect(addsPraise('Prints like PLA but is strong')).toBe(true);
    for (const t of ['Prints great but it warps', 'It took a while but it is great', 'Colour is not right but it prints great', 'Great price but good luck with the spool issues', 'Smells bad but prints well']) expect(addsPraise(t), t).toBe(false);
  });
});
