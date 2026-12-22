// Dev helper: prints the readable text of pages (robots-respecting). Usage: node scripts/dev/page-text.mjs <maxChars> <url...>
import { USER_AGENT, robotsAllows } from '../lib/http.mjs';
const [max, ...urls] = process.argv.slice(2);
await Promise.all(urls.map(async (url) => {
  try {
    const u = new URL(url); const r = await fetch(`${u.origin}/robots.txt`, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(12000) }).catch(() => null);
    if (r?.ok && !robotsAllows(await r.text(), u.pathname + u.search)) return console.log(`\n### ${url}\nROBOTS DISALLOW`);
    const res = await fetch(url, { headers: { 'user-agent': USER_AGENT }, signal: AbortSignal.timeout(20000) }); const html = await res.text();
    const title = html.match(/<title[^>]*>([^<]*)/i)?.[1]?.trim();
    const text = html.replace(/<(script|style|nav|header|footer|svg)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
    console.log(`\n### ${url} [${res.status}] ${title}\n${text.slice(0, Number(max))}`);
  } catch (e) { console.log(`\n### ${url}\nERROR ${e.message}`); }
}));
