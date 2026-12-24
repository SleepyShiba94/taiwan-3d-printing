#!/usr/bin/env node
// Turns fetched store reviews (.cache/reviews/*.jsonl) into short Chinese entries: src/data/generated/store-reviews.json.
// Rules: one entry per person and product line; an entry needs at least one recognised point about the filament itself (not only shipping or price);
// identical texts count once; hand-written summaries in src/data/review-notes.yaml win. Existing entries stay when the cache is empty (scheduled runs).
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import YAML from 'yaml';
import { materialOf, productLine } from './fetch-store-reviews.mjs';
import { extract, sentence, addsPraise, NO_ISSUES } from './lib/review-extract.mjs';

const out = 'src/data/generated/store-reviews.json'; 
const read = async (p, d) => readFile(p, 'utf8').catch(() => d); const today = new Date().toISOString().slice(0, 10);
const sources = new Map(YAML.parse(await read('src/data/review-sources.yaml')).map((s) => [s.id, s])); const notes = YAML.parse(await read('src/data/review-notes.yaml', '')) ?? {};
const brands = [...YAML.parse(await read('src/data/brands.yaml')).map(({ id, name }) => ({ id, name })), ...JSON.parse(await read('src/data/generated/filament-db.json')).brands, ...YAML.parse(await read('src/data/brands-basic.yaml'))];
const checked = new Set(YAML.parse(await read('src/data/review-checked.yaml', '')) ?? []); const queue = [];
const RESERVATION = /\b(?:but|however|although|though|except|unfortunately|sadly|downside|drawback|complaint|gripe|wish|less than (?:desirable|ideal|great|perfect)|not (?:ideal|great)|issues?|problems?|trouble|struggl\w+|(?:once|after|until) (?:i|you|we) (?:\w+ )?(?:figured?|got|get|learn\w*|dial\w*|tun\w+|adjust\w*|chang\w+)|once (?:it's |it is )?(?:dialed|dialled|tuned)|figur\w+ (?:it |this )?out|nuances?|learning curve|trial and error|(?:few|some|several) (?:settings|tweak\w*|tuning|adjust\w*)|a (?:bit|little|tad)|slight\w*|aber|leider|allerdings|jedoch|mais|malheureusement|però|peccato|pero|maar|helaas)\b/i;
// Phrases that look like a reservation and are not one: "no issues", "without any problems", "not only ... but also".
const HARMLESS = /(?:\bno|\bzero|\bwithout|\bnever|\bnot|n['’]t|\bnor)\s+(?:(?:a|any|single|had|have|has|having|real|major|other|one|run|into|experienced|encountered|noticed|seen|print|printing|quality|adhesion|bed|or|and|at|all|been|an|yet|with|feeding|ams)\s+){0,5}(?:issues?|problems?|troubles?|complaints?|downsides?|drawbacks?)|\bnot only\b[^.!?]{0,80}\bbut\b|\bnothing but\b|\bcan.?t wait\b|\bbut also\b|\bi wish i (?:had )?(?:found|bought|known|ordered|tried|could)\b/gi;
const hasReservation = (t) => t.replace(/&#x27;|&#39;|’/g, "'").replace(HARMLESS, ' ').replace(NO_ISSUES, ' ').split(/(?<=[.!?\n])\s+/).some((x) => RESERVATION.test(x) && !addsPraise(x));
const NOT_FILAMENT = /drying box|dry box|\bdryer\b|polybox|polydryer|filament cleaner|cleaning filament|centauri|neptune|\bnozzle\b|build plate|spool holder|magigoo|gift card|sample (?:swatch|card)/i;
const ALIAS = { 'anycubic-3d-printer-and-accessories': 'anycubic', 'creality-3d-printers-spare-parts': 'creality', prusa: 'prusament', 'qidi-tech': 'qidi-tech', raise3d: 'raise3d', panchroma: 'polymaker', polyterra: 'polymaker', polylite: 'polymaker', polymax: 'polymaker', polyflex: 'polymaker', fiberon: 'polymaker', proto: 'protopasta', 'proto-pasta': 'protopasta', '3d fuel': '3d-fuel', 'esun 3d': 'esun', west3d: 'ambrosia', bambu: 'bambu-lab', 'x3d': null };
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ''); const byNorm = new Map(brands.flatMap((b) => [[norm(b.id), b.id], [norm(b.name), b.id]]).filter(([k]) => k.length > 2)); for (const [k, v] of Object.entries(ALIAS)) byNorm.set(norm(k), v);
const names = [...byNorm.keys()].filter((k) => k.length > 3).sort((a, b) => b.length - a.length);
const brandOf = (r, s) => { if (s.brand && !s.multi) return byNorm.get(norm(s.brand)) ?? null; for (const k of [r.slug, r.vendor]) if (norm(k) && byNorm.get(norm(k))) return byNorm.get(norm(k)); const p = norm(r.product); const hit = names.find((n) => p.startsWith(n)); return hit ? byNorm.get(hit) : null; };
const nameOf = new Map(brands.map((b) => [b.id, b.name]));

// These shops list every colour as its own product. One person reviewing two colours of one material still counts once.
const BY_COLOUR = { 'american-filament': /(PCTG|PETG|Silk PLA|PLA\+|PLA|ABS|ASA|TPU)/i, filamentive: /((?:Carbon Fibre |Glass Fibre )?(?:PETG|PLA Tough|PLA Matte|PLA|ABS|ASA|TPU|PA\w*))/i };
const lineOf = (id, title) => BY_COLOUR[id] && !/wood/i.test(title) ? title.match(BY_COLOUR[id])?.[1] ?? productLine(title, nameOf.get(id)) : productLine(title, nameOf.get(id));

const old = JSON.parse(await read(out, '{"reviews":[]}')); const entries = new Map(old.reviews.map((r) => [r.id, r])); const stats = { fetched: 0, no_brand: {}, too_short: 0, no_point: 0, service_only: 0, same_person: 0, same_text: 0 };
const people = new Map(old.reviews.filter((r) => r.p).map((r) => [r.p, r.id])); // from earlier runs, so a lost cache cannot count one person twice
const short = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10); const texts = new Set(); const fresh = [];
for (const file of (await readdir('.cache/reviews').catch(() => [])).filter((f) => f.endsWith('.jsonl')).sort()) {
  const s = sources.get(file.slice(0, -6)); if (!s) continue;
  for (const line of (await read(`.cache/reviews/${file}`)).split('\n')) {
    if (!line) continue; const r = JSON.parse(line); stats.fetched += 1; const id = `${s.id}-${String(r.rid).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14)}`; const note = notes[id];
    if (note === null || note?.skip) { entries.delete(id); texts.add(norm(r.text).slice(0, 160)); continue; } // copies of a left-out review stay out too
    if (NOT_FILAMENT.test(r.product)) { stats.not_filament = (stats.not_filament ?? 0) + 1; continue; }
    const brand_id = brandOf(r, s); if (!brand_id) { const k = r.vendor || r.slug || r.product.split(' ')[0]; stats.no_brand[k] = (stats.no_brand[k] ?? 0) + 1; continue; }
    if (!note && `${r.head} ${r.text}`.trim().length < 25) { stats.too_short += 1; continue; }
    const x = extract(r); if (!note && !x.points) { stats.no_point += 1; entries.delete(id); continue; }
    if (!note && !x.praise.includes('買家的常用線材') && !x.aspects.some((a) => !['support', 'value', 'availability'].includes(a))) { stats.service_only += 1; entries.delete(id); continue; }
    const product = lineOf(brand_id, r.product); const person = short(`${s.id}|${r.who}|${brand_id}|${product.toLowerCase()}`); if (people.has(person) && people.get(person) !== id) { stats.same_person += 1; entries.delete(id); continue; } people.set(person, id);
    const text = norm(r.text).slice(0, 160); if (texts.has(text)) { stats.same_text += 1; entries.delete(id); continue; } texts.add(text);
    // thin: one general point of praise and nothing else. Counted in the product-line table, but not shown as a card of its own.
    // unread: counted, not shown until a person writes a note (review-notes.yaml) or marks the automatic summary as right (review-checked.yaml).
    // Everything below five stars, and any five-star text with a reservation or a drawback the rules cannot read, needs a person.
    const words = `${r.head ?? ''}. ${r.text}`; const unread = !note && !checked.has(id) && (r.rating <= 4 || x.unsure || x.problems.length > 0 || hasReservation(words)); if (unread) { x.aspects = []; queue.push({ id, why: x.unsure ? 'unsure' : x.problems.length ? 'problem' : 'reservation', product: r.product, rating: r.rating, summary: sentence(x), conditions: x.conditions, text: words.replace(/\s+/g, ' ').trim() }); }
    const thin = unread || !note && r.rating >= 4 && x.points < 2 && !x.problems.length && !x.conditions && !x.use.length;
    fresh.push({ e: { thin: thin || undefined, id, p: person, brand_id, product, material: materialOf(`${r.product}`) ?? undefined, url: r.url, source_id: s.id, rating: r.rating, verified_buyer: r.verified || undefined, posted: r.date, sentiment: note?.sentiment ?? x.sentiment, aspects: note?.aspects ?? x.aspects, conditions: (note?.conditions ?? x.conditions) || undefined, // "" in a note: the automatic conditions were wrong
      summary: note?.summary ?? sentence(x), written: note ? true : undefined, quote: x.quote, accessed: r.fetched } });
  }
}
for (const { e } of fresh) entries.set(e.id, e);
const reviews = [...entries.values()].sort((a, b) => a.brand_id.localeCompare(b.brand_id) || a.id.localeCompare(b.id));
if (reviews.length < old.reviews.length * 0.85) { console.error(`STOP: ${old.reviews.length} -> ${reviews.length} reviews`); process.exit(1); }
const tally = (f) => Object.fromEntries(Object.entries(Object.groupBy(reviews, f)).map(([k, v]) => [k, v.length]).sort((a, b) => b[1] - a[1]));
await writeFile(out, `${JSON.stringify({ updated: today, reviews }).replaceAll(/\},\{"(id|thin)"/g, '},\n{"$1"')}\n`);
await writeFile('.cache/reviews-unread.json', JSON.stringify(queue, null, 1)); // for a person: node scripts/build-reviews.mjs
console.log(JSON.stringify({ unread: queue.length, cards: reviews.filter((r) => !r.thin).length, total: reviews.length, before: old.reviews.length, hand_written: reviews.filter((r) => r.written).length, thin: reviews.filter((r) => r.thin).length, brands: tally((r) => r.brand_id), sentiment: tally((r) => r.sentiment), source: tally((r) => r.source_id), dropped: stats }, null, 1));
