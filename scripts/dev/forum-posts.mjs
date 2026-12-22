// Dev helper: reads public Discourse topics (robots-respecting, 2.5 s apart per host) and saves dated posts for manual review.
// Usage: node scripts/dev/forum-posts.mjs <out.json> <topic url...>
import { writeFile } from 'node:fs/promises';
import { politeWait, robotsAllows, USER_AGENT } from '../lib/http.mjs';
const [out, ...urls] = process.argv.slice(2);
const strip = (h) => h.replace(/<aside class="quote[\s\S]*?<\/aside>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const topics = []; const robots = {};
const byHost = Map.groupBy(urls, (u) => new URL(u).host);
await Promise.all([...byHost].map(async ([host, list]) => {
  robots[host] = await fetch(`https://${host}/robots.txt`, { headers: { 'user-agent': USER_AGENT } }).then((r) => r.text());
  for (const url of list) {
    const path = new URL(url).pathname.replace(/\/$/, '');
    if (!robotsAllows(robots[host], `${path}.json`)) { console.log('robots', url); continue; }
    await politeWait(host, 2500);
    try {
      const r = await fetch(`https://${host}${path}.json`, { headers: { 'user-agent': USER_AGENT, accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) { console.log(r.status, url); continue; }
      const t = await r.json();
      topics.push({ url, title: t.title, posts: t.post_stream.posts.map((p) => ({ n: p.post_number, date: p.created_at.slice(0, 10), text: strip(p.cooked) })) });
    } catch (e) { console.log(e.message, url); }
  }
}));
await writeFile(out, JSON.stringify(topics)); console.log(`${topics.length} topics saved`);
