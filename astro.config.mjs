// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://talismanseagun.ru',
  // The Talisman 55 showcase is the home page now; keep old links working
  redirects: {
    '/preview': '/',
    '/en/preview': '/en/',
  },
  i18n: {
    locales: ['ru', 'en'],
    defaultLocale: 'ru',
    routing: {
      prefixDefaultLocale: false,
      fallbackType: 'rewrite',
    },
    fallback: {
      en: 'ru',
    },
  },
});
