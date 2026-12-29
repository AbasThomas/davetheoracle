import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import desk from './tools/desk.mjs';

/** The live address. Share cards, the sitemap and canonical links are built from it, so change it before publishing. */
export const SITE = 'https://davetheoracle.example';

export default defineConfig({ site: SITE, integrations: [sitemap(), desk()], prefetch: { prefetchAll: true, defaultStrategy: 'hover' }, build: { assets: 'assets' }, devToolbar: { enabled: false } });
