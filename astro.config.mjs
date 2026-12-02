import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://sleepyshiba94.github.io',
  base: '/taiwan-3d-printing',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      namespaces: { news: false, xhtml: false, image: false, video: false },
    }),
  ],
});
