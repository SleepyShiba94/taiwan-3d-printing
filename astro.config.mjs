import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { BASE_PATH, MODELS_ENABLED, SITE_URL } from './site.config.mjs';
import { configuredMethods } from './src/lib/sponsor.mjs';

/** Pages of the model platform exist only in builds that have the Worker API behind them. */
const modelPages = {
  '/models': 'gallery', '/models/upload': 'upload', '/models/view': 'view', '/creators': 'creators', '/creators/view': 'creator', '/account': 'account', '/admin': 'admin', '/policies': 'policies',
};

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH,
  output: 'static',
  trailingSlash: 'always',
  vite: { build: { chunkSizeWarningLimit: 900 } },
  integrations: [
    {
      name: 'model-platform',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          if (configuredMethods().length) injectRoute({ pattern: '/support', entrypoint: './src/optional/support.astro' });
          if (!MODELS_ENABLED) return;
          for (const [pattern, file] of Object.entries(modelPages)) injectRoute({ pattern, entrypoint: `./src/models-app/${file}.astro` });
        },
      },
    },
    sitemap({
      namespaces: { news: false, xhtml: false, image: false, video: false },
      filter: (page) => !/\/(models\/view|creators\/view|account|admin|search|models\/upload)\/$/.test(page),
    }),
  ],
});
