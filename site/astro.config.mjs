import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jumag.up.railway.app',
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt', 'en'],
    routing: { prefixDefaultLocale: false },
  },
});
