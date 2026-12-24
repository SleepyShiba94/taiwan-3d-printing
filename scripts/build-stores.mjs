#!/usr/bin/env node
// Builds src/data/generated/stores.json from: hand-checked shops (src/data/stores.yaml), official branch lists read here, OpenStreetMap (.cache/osm.json, see scripts/stores/osm_extract.py),
// Overture Maps places and the government business register (.cache/overture.json, .cache/registry-shops.json, see scripts/stores/open_places.py). A missing file keeps last run's rows of that source.
// Usage: node scripts/build-stores.mjs [--no-fetch]   A run that loses more than 15% of the stores stops without writing.
import { readFile, writeFile } from 'node:fs/promises';
import YAML from 'yaml';
import { fetchWithRetry } from './lib/http.mjs';
import { mapPlace, registryIndex, registryShop } from './lib/open-places.mjs';
import { CHAINS, channelKeys, classify, coreName, dedupe, hoursZh, normCity, parseAddress, phoneTw } from './lib/stores.mjs';

const today = new Date().toISOString().slice(0, 10); const out = 'src/data/generated/stores.json';
const previous = JSON.parse(await readFile(out, 'utf8').catch(() => '{"stores":[]}')); const log = [];
const strip = (s) => s.replace(/<a [^>]*>店line@<\/a>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#8211;|&ndash;/g, '–').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const src = (url, title) => ({ url, title, accessed: today });
const block = YAML.parse(await readFile('scripts/stores/blocklist.yaml', 'utf8')); const blockedNames = new Set(block.names); const blockedRule = new RegExp(block.patterns.join('|')); const blocked = [];
const rows = [];
for (const s of YAML.parse(await readFile('src/data/stores.yaml', 'utf8'))) { const p = parseAddress(s.address); rows.push({ ...s, city: p.city, district: s.district ?? p.district, address: p.address, evidence: /名單日期/.test(s.goods ?? '') ? 'community' : 'verified', checked: s.checked ?? s.source.accessed, origin: 'curated' }); }

// Shops already described on the buying page, when they have a street address and are not in the list above.
const VENDOR_TYPES = { dachscrew: 'fasteners', cifong: 'fasteners', bearmama: 'craft', inhere3d: 'printing', kiden: 'printing' }; const key4 = (s) => s.replace(/[^A-Za-z0-9\u4e00-\u9fff]/g, '').slice(0, 4);
for (const v of YAML.parse(await readFile('src/data/vendors.yaml', 'utf8')).filter((x) => VENDOR_TYPES[x.id])) for (const full of v.address.split('；')) {
  const p = parseAddress(full); if (rows.some((r) => r.city === p.city && key4(r.name) === key4(v.name))) continue;
  rows.push({ name: v.name, type: VENDOR_TYPES[v.id], city: p.city, district: p.district, address: p.address, website: v.url, online: true, evidence: v.evidence === 'verified' ? 'verified' : 'claim', checked: v.last_verified, origin: 'curated', source: { url: v.sources[0].url, title: v.sources[0].title, accessed: v.sources[0].accessed } });
}

/** Official branch tables. If a page cannot be read, last run's rows for that chain are kept. */
async function official(chain, url, title, parse) {
  try {
    if (process.argv.includes('--no-fetch')) throw new Error('fetch skipped');
    const res = await fetchWithRetry(url); const html = typeof res === 'string' ? res : await res.text(); const list = parse(html); if (list.length < 5) throw new Error(`only ${list.length} rows`);
    const [, name, , type] = CHAINS.find(([id]) => id === chain);
    for (const b of list) rows.push({ name, chain, type, ...b, ...parseAddress(b.address), evidence: 'verified', checked: today, origin: 'official', source: src(url, title) });
    log.push(`${name}: ${list.length} branches`);
  } catch (e) { const old = previous.stores.filter((s) => s.chain === chain && s.origin === 'official'); rows.push(...old); log.push(`${chain}: kept ${old.length} old rows (${e.message})`); }
}
await official('zhenyu', 'https://www.ald.com.tw/information/', '振宇五金 — 門市資訊', (html) => [...html.matchAll(/column-1">([\s\S]*?)<\/td>\s*<td class="column-2">([\s\S]*?)<\/td>\s*<td class="column-3">([\s\S]*?)<\/td>\s*<td class="column-4">[\s\S]*?<\/td>\s*<td class="column-5">([\s\S]*?)<\/td>/g)].map((m) => m.slice(1).map(strip)).filter((r) => /號/.test(r[1])).map(([branch, address, phone, hours]) => ({ branch: `${branch}店`, address, phone: phoneTw(phone), hours: hours.replace('~', '–'), website: 'https://www.ald.com.tw/' })));
await official('coolpc', 'https://www.coolpc.com.tw/tw/maps/', '原價屋 — 門市地圖', (html) => [...strip(html).matchAll(/原價屋([^:：()（）‧·]{2,14}?(?:店|館)) ?(?:\([^)]*\) ?)*[:：] ?((?:台|臺|桃|新|宜|彰|嘉|高)[^‧·(（]{6,40}?號(?:\d+F)?)/g)].map((m) => ({ branch: m[1].trim(), address: m[2].replace(/\s/g, '').replace(/^(台北|台中|台南|桃園|新竹|高雄|嘉義|新北)(?!市|縣)/, '$1市'), website: 'https://www.coolpc.com.tw/' })));

const osm = JSON.parse(await readFile('.cache/osm.json', 'utf8').catch(() => 'null')); const officialChains = new Set(rows.filter((r) => r.origin === 'official').map((r) => r.chain));
if (osm) {
  for (const e of osm) {
    const t = e.tags; const name = (t.name ?? '').replace(/\s+/g, ' ').replaceAll('电', '電').trim(); const c = classify(name, t); if (!c || officialChains.has(c.chain) || name.length < 2) continue;
    if (blockedNames.has(name) || (!c.chain && blockedRule.test(name))) { blocked.push(`${e.city} ${name}`); continue; }
    if (!c.chain && e.ts < '2017') continue; // untouched for ten years: too likely to be gone
    const street = t['addr:street'] && t['addr:housenumber'] ? `${t['addr:street']}${/號/.test(t['addr:housenumber']) ? t['addr:housenumber'] : `${t['addr:housenumber']}號`}` : null;
    const full = parseAddress(t['addr:full'] ?? ''); const address = full.city === e.city && /號/.test(full.address) ? full.address : street ? `${e.city}${e.district ?? ''}${street}` : null;
    // A written address in another district than the map point: one of the two is wrong, so the address is not shown and the link opens the point.
    const at = parseAddress(address).district; const trusted = !at || !e.district || normCity(at) === normCity(e.district) ? address : null; if (address && !trusted) log.push(`address conflict: ${name} ${address} / ${e.city}${e.district}`);
    const chain = CHAINS.find(([id]) => id === c.chain); const branch = chain ? (t.branch ?? name.replace(chain[2], '').replace(/^[\s\-–—|｜（(]+|[）)]+$/g, '').replace(/五金百貨|量販|3C|百貨|DIY|文具|批發廣場|大批發|天堂|[-－]/g, '').trim()).match(/^.{2,14}(?:店|門市|館)$/)?.[0] : undefined;
    const site = t.website ?? t['contact:website'];
    rows.push({ name: chain ? chain[1] : name, chain: c.chain, branch, type: block.types[name] ?? c.type, city: e.city, district: e.district ?? undefined, address: trusted ?? undefined, phone: phoneTw(t.phone ?? t['contact:phone'] ?? t['contact:mobile']), hours: hoursZh(t.opening_hours), website: /^https?:\/\/[^\s]+$/.test(site ?? '') ? site : undefined, lat: e.lat, lon: e.lon, evidence: 'community', checked: e.ts, origin: 'osm', source: { url: `https://www.openstreetmap.org/${e.id}`, title: 'OpenStreetMap', accessed: today } });
  }
} else { rows.push(...previous.stores.filter((s) => s.origin === 'osm')); log.push('osm: no new extract, kept old rows'); }

const load = async (f) => JSON.parse(await readFile(f, 'utf8').catch(() => 'null')); const overture = await load('.cache/overture.json'); const register = await load('.cache/registry-shops.json');
const keepOld = (origin) => { const old = previous.stores.filter((s) => s.origin === origin); rows.push(...old); log.push(`${origin}: no new extract, kept ${old.length} old rows`); };
const isBlocked = (name) => blockedNames.has(name) || blockedRule.test(name);
if (register) {
  const twinOf = registryIndex(register.rows); const taken = new Set();
  // A shop on the map that is registered under the same name in the same district is trading today; its registered address fills a gap.
  for (const r of rows.filter((x) => x.origin === 'osm' && !x.chain)) { const t = twinOf(r.name, r.city, r.district, r.address); if (t) { r.tax_id = t.tax_id; r.codes = t.codes; taken.add(t.tax_id); if (!r.address) { r.address = t.address; r.registered = !t.exact || undefined; } } }
  if (overture) for (const o of overture.rows) {
    const t = CHAINS.some(([, , re]) => re.test(o.name)) ? null : twinOf(o.name, o.city, o.district, o.address); const p = mapPlace(o, t); if (!p || isBlocked(p.name) || officialChains.has(p.chain)) continue; if (t) taken.add(t.tax_id);
    const chain = CHAINS.find(([id]) => id === p.chain); const branch = chain ? p.name.replace(chain[2], '').replace(/^[\s\-–—|｜（(]+|[）)]+$/g, '').match(/[\u4e00-\u9fff\dA-Za-z]{2,12}(?:店|門市|館)$/)?.[0] : undefined;
    rows.push({ ...p, name: chain ? chain[1] : p.name, branch, evidence: 'community', checked: o.updated, origin: 'overture', source: { url: `https://overturemaps.org/#${o.id}`, title: `Overture Maps（${o.dataset}）`, accessed: today } });
  }
  let merged = 0; const day = register.date?.match(/^(\d\d)-([A-Z]{3})-(\d\d)$/); const as = day ? `20${day[3]}-${String('JANFEBMARAPRMAYJUNJULAUGSEPOCTNOVDEC'.indexOf(day[2]) / 3 + 1).padStart(2, '0')}-${day[1]}` : today;
  const cores = new Map(); for (const r of rows) if (!r.chain && r.district && coreName(r.name).length > 1) cores.set(`${normCity(r.city)}${normCity(r.district)}|${r.type}|${coreName(r.name)}`, r);
  for (const r of register.rows) { if (taken.has(r.tax)) continue; const s = registryShop(r); if (!s || isBlocked(s.name)) continue;
    const same = cores.get(`${s.city}${s.district}|${s.type}|${coreName(s.name)}`); if (same) { same.tax_id ??= s.tax_id; same.codes ??= s.codes; if (!same.address) { same.address = s.address; same.registered = true; } merged += 1; continue; }
    rows.push({ ...s, evidence: 'verified', checked: as, origin: 'registry', source: { url: 'https://data.gov.tw/dataset/9400', title: '財政部 全國營業（稅籍）登記資料集', accessed: today } }); }
  log.push(`registry ${as}: ${register.total} businesses, ${merged} merged with a map entry of the same name`);
} else { keepOld('overture'); keepOld('registry'); }

// Two records of one shop under different names (scripts/stores/blocklist.yaml, `same`): the first name is kept and missing facts are filled in.
for (const [keep, drop] of block.same) {
  const all = rows.filter((r) => r.name === keep || r.name === drop); const first = all.find((r) => r.name === keep); if (!first) continue;
  for (const other of all.filter((r) => r !== first && r.city === first.city && (!r.district || !first.district || r.district === first.district))) { for (const k of ['phone', 'hours', 'website', 'address', 'lat', 'lon', 'district']) first[k] ??= other[k]; rows.splice(rows.indexOf(other), 1); }
}
// Websites that no longer belong to the shop: found by scripts/fetch_logos.py (taken over, parked, gone) or by a person (src/data/logo-sites.yaml).
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const gone = new Set([...YAML.parse(await readFile('src/data/logo-sites.yaml', 'utf8')).wrong_site, ...Object.entries((await load('src/data/generated/logos.json'))?.missing ?? {}).filter(([, m]) => /無關網站|網域/.test(m.why)).map(([h]) => h)]);
const CLOSED = /(?:^|\.)(?:myblog\.yahoo\.com|blog\.xuite\.net|class\.ruten\.com\.tw|myweb\.hinet\.net|business\.site)$/; // free hosting that has shut down
let dropped = 0; for (const r of rows) if (r.website && (gone.has(hostOf(r.website)) || CLOSED.test(hostOf(r.website)))) { delete r.website; dropped += 1; } log.push(`websites dropped (gone or taken over): ${dropped}`);
const { rows: unique, removed } = dedupe(rows.filter((r) => r.city && !(!r.chain && ['osm', 'overture', 'registry'].includes(r.origin) && isBlocked(r.name)))); // also rows kept from an earlier run
const known = new Map(previous.stores.filter((s) => s.origin !== 'registry').map((s) => [s.source.url + (s.branch ?? '') + s.name, s.id])); const used = new Set();
const stores = unique.map((s) => {
  let id = known.get(s.source.url + (s.branch ?? '') + s.name) ?? s.id ?? (s.origin === 'overture' ? `ov-${s.source.url.split('#')[1].replaceAll('-', '').slice(0, 14)}` : s.origin === 'registry' ? `tax-${s.tax_id}` : s.origin === 'osm' ? `osm-${s.source.url.split('/').slice(-2).join('-').replace('node', 'n').replace('way', 'w')}` : `${s.chain ?? 'shop'}-${[...`${s.branch ?? s.name}${s.address}`].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36)}`);
  while (used.has(id)) id += 'x'; used.add(id); return Object.fromEntries(Object.entries({ ...s, id }).filter(([, v]) => v !== null && v !== undefined && v !== ''));
}).sort((a, b) => a.city.localeCompare(b.city) || (a.district ?? '').localeCompare(b.district ?? '') || a.id.localeCompare(b.id));
if (previous.stores.length && stores.length < previous.stores.length * 0.85 && !process.argv.includes('--accept-drop')) { console.error(`STOP: ${previous.stores.length} -> ${stores.length} stores. Check the sources, or pass --accept-drop.`); process.exit(1); }
const trades = register ? Object.fromEntries([...new Set(stores.flatMap((s) => s.codes ?? []))].sort().map((c) => [c, register.trades[c]])) : previous.trades ?? {};
const ids = new Set(stores.map((s) => s.id)); const before = new Set(previous.stores.map((s) => s.id));
const changes = { added: stores.filter((s) => !before.has(s.id)).map((s) => `${s.city} ${s.name}${s.branch ? ` ${s.branch}` : ''}`), removed: previous.stores.filter((s) => !ids.has(s.id)).map((s) => `${s.city} ${s.name}${s.branch ? ` ${s.branch}` : ''}`) };
await writeFile(out, `${JSON.stringify({ updated: today, trades, stores }, null, 0).replaceAll('},{"', '},\n{"')}\n`); await writeFile('.cache/stores-changes.json', JSON.stringify(changes, null, 1));
const count = (f) => Object.fromEntries(Object.entries(Object.groupBy(stores, f)).map(([k, v]) => [k, v.length]).sort((a, b) => b[1] - a[1]));
console.log(log.join('\n')); console.log(JSON.stringify({ stores: stores.length, independents: stores.filter((s) => !s.chain).length, channels: channelKeys(stores).size, blocked: blocked.length, chains: new Set(stores.flatMap((s) => s.chain ?? [])).size, duplicates_removed: removed, added: changes.added.length, removed: changes.removed.length, origin: count((s) => s.origin), type: count((s) => s.type), city: count((s) => s.city), address: stores.filter((s) => s.address).length, phone: stores.filter((s) => s.phone).length, hours: stores.filter((s) => s.hours).length, website: stores.filter((s) => s.website).length, registered_business: stores.filter((s) => s.tax_id).length, no_district: stores.filter((s) => !s.district).length }, null, 1));
