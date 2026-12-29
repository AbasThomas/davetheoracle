import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/** The live address. Share cards, the sitemap and canonical links are built from it, so change it before publishing. */
export const SITE = 'https://davetheoracle.example';

export default defineConfig({ site: SITE, integrations: [sitemap()], prefetch: { prefetchAll: true, defaultStrategy: 'hover' }, build: { assets: 'assets' }, devToolbar: { enabled: false } });
