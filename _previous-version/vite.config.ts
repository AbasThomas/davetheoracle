import { defineConfig, type Plugin } from 'vite';
import { tracks } from './src/content/catalogue.ts';
import { appleUrl, credit, fmtDate, latest, links, siteUrl } from './src/content/site.ts';

const SITE = siteUrl.replace(/\/$/, '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** Writes the catalogue into the HTML at build time, so search engines and readers without JavaScript get all of it. */
const content = (): Plugin => ({
  name: 'dto-content',
  transformIndexHtml(html) {
    const years = [...new Set(tracks.map((t) => t.date.slice(0, 4)))].reverse();
    const list = years.map((y) => `<h3>${y}</h3><ol>${tracks.filter((t) => t.date.startsWith(y)).reverse().map((t) =>
      `<li><a href="${appleUrl(t)}" data-song="${t.slug}"><b>${esc(t.title)}</b> <span>${esc(credit(t))}, ${fmtDate(t.date)}</span></a></li>`).join('')}</ol>`).join('');
    const ld = {
      '@context': 'https://schema.org', '@type': 'MusicGroup', name: 'DaveTheOracle', alternateName: ['Dave The Oracle', 'DTO'],
      genre: ['Hip-Hop/Rap', 'Afrobeats'], foundingLocation: { '@type': 'City', name: 'Lagos' }, ...(SITE && { url: SITE }), sameAs: Object.values(links),
      track: tracks.slice(-10).reverse().map((t) => ({ '@type': 'MusicRecording', name: t.title, url: appleUrl(t), datePublished: t.date, duration: `PT${Math.round(t.ms / 1000)}S` })),
    };
    return html.replace('<!--catalogue-->', list).replace('<!--jsonld-->', `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)
      .replaceAll('%SITE%', SITE).replaceAll('%LATEST%', esc(latest.title)).replaceAll('%LATEST_DATE%', fmtDate(latest.date));
  },
});

export default defineConfig({ base: './', plugins: [content()], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 700 } });
