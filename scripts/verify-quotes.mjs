#!/usr/bin/env node
// Checks that every stored verbatim quote is still on the page it cites. Obeys robots.txt and spaces requests per host.
// Usage: node scripts/verify-quotes.mjs <file.yaml> [--write-ok out.yaml]   (any YAML; every object with url + quote is checked)
import { readFile, writeFile } from 'node:fs/promises';
import YAML from 'yaml';
import { politeWait, robotsAllows, USER_AGENT } from './lib/http.mjs';

const [file, flag, outFile] = process.argv.slice(2);
const data = YAML.parse(await readFile(file, 'utf8'));
const claims = [];
(function walk(node, owner) {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, owner));
  if (!node || typeof node !== 'object') return;
  const id = node.id ?? owner;
  if (node.url && node.quote) claims.push({ id, node });
  Object.values(node).forEach((v) => walk(v, id));
})(data, null);

// Meta descriptions are text the shop publishes too, so they are kept before tags are removed.
export const normalize = (s) => String(s).replace(/<meta\b[^>]*?\bcontent=("[^"]*"|'[^']*')[^>]*>/gi, ' $1 ').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&rsquo;/g, '’').replace(/\\u([0-9a-f]{4})/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/[’‘`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, '').toLowerCase();

/** "…" in a quote marks left-out text: every part must be there, in order. */
export const hasQuote = (page, quote) => { let at = 0; return String(quote).split(/…|\.\.\. /).map(normalize).filter(Boolean).every((part) => { const i = page.indexOf(part, at); at = i + part.length; return i >= 0; }); };

const pages = new Map(); const robots = new Map();
async function load(url) {
  const u = new URL(url);
  if (!robots.has(u.origin)) robots.set(u.origin, await fetch(`${u.origin}/robots.txt`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.text() : '')).catch(() => ''));
  if (!robotsAllows(robots.get(u.origin), u.pathname + u.search)) throw new Error('robots disallow');
  await politeWait(u.host, 1500);
  // Discourse forums: the JSON of the exact post is complete, the HTML page only holds the first posts.
  const post = u.pathname.match(/^\/t\/[^/]+\/(\d+)(?:\/(\d+))?/);
  const target = post && /forum\.(bambulab|creality)\.com/.test(u.host) ? `${u.origin}/t/${post[1]}${post[2] ? `/${post[2]}` : ''}.json` : url;
  const res = await fetch(target, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return normalize(target === url ? await res.text() : (await res.json()).post_stream.posts.map((p) => p.cooked).join(' '));
}
const results = new Map();
const hosts = Map.groupBy(claims, (c) => new URL(c.node.url).host);
await Promise.all([...hosts.values()].map(async (list) => {
  for (const { id, node } of list) {
    if (!pages.has(node.url)) pages.set(node.url, await load(node.url).catch((e) => e));
    const page = pages.get(node.url);
    const problem = page instanceof Error ? page.message : hasQuote(page, node.quote) ? null : 'quote not found';
    if (problem) { results.set(id, [...(results.get(id) ?? []), problem]); console.log(`FAIL ${id}: ${problem} — ${node.url}`); }
  }
}));
console.log(`${claims.length} quotes checked, ${[...results.values()].flat().length} problem(s).`);
if (flag === '--write-ok') { const list = Array.isArray(data) ? data : Object.values(data).flat(); await writeFile(outFile, YAML.stringify(list.filter((x) => !results.has(x.id)))); }
else if (results.size) process.exitCode = 1;
