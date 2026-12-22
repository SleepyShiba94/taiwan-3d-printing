import type { APIRoute } from 'astro';
import { modelsEnabled } from '../lib/site';
import { href } from '../lib/url';

export const GET: APIRoute = ({ site }) => new Response([
  'User-agent: *', 'Allow: /', ...(modelsEnabled ? ['Disallow: /api/', 'Disallow: /account/', 'Disallow: /admin/', 'Allow: /api/models/*/images/'] : []), '',
  `Sitemap: ${new URL(href('/sitemap-index.xml'), site)}`, ...(modelsEnabled ? [`Sitemap: ${new URL('/sitemap-models.xml', site)}`] : []), '',
].join('\n'));
