// Atom feed of data changes (prices, NCC approvals, community reports). No dependency needed.
import type { APIRoute } from 'astro';
import { loadUpdates } from '../lib/updates-data';
import { kindLabels, xml } from '../lib/updates';
import { href } from '../lib/url';

export const GET: APIRoute = async ({ site }) => {
  const abs = (path: string) => new URL(href(path), site).toString();
  const items = (await loadUpdates()).slice(0, 50);
  const updated = (items[0]?.date ?? new Date()).toISOString();
  const entries = items.map((i) => `  <entry>
    <id>tag:sleepyshiba94.github.io,2026:${xml(i.id)}</id>
    <title>${xml(`［${kindLabels[i.kind]}］${i.title}`)}</title>
    <updated>${i.date.toISOString()}</updated>
    <link href="${xml(i.path ? abs(i.path) : i.url ?? abs('/updates/'))}" />
    <summary>${xml(i.summary)}</summary>
  </entry>`).join('\n');
  const body = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-TW">
  <id>${abs('/updates/')}</id>
  <title>台灣 3D 列印資訊網 — 最近更新</title>
  <subtitle>價格變動、新審驗的印表機型號與新收錄的社群經驗</subtitle>
  <link rel="self" href="${abs('/feed.xml')}" />
  <link href="${abs('/updates/')}" />
  <updated>${updated}</updated>
${entries}
</feed>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
