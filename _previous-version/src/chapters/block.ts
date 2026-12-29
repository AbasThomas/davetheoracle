import type { Floor } from '../world/block';
import type { Track } from '../content/catalogue';
import { credit, curtain, fmtLen } from '../content/site';
import { $, $$, esc } from '../ui/dom';

/** The words beside the building: which floor you are on, and who lives there. */
export function floorPanel(open: (t: Track) => void, point: (t?: Track) => void) {
  const el = $('#floor'); let songs: Track[] = [], shown = -1;
  el.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-i]'); if (b) open(songs[+b.dataset.i!]); });
  const over = (e: Event) => { const b = (e.target as Element).closest<HTMLElement>('[data-i]'); point(b ? songs[+b.dataset.i!] : undefined); };
  el.addEventListener('pointerover', over); el.addEventListener('focusin', over); el.addEventListener('pointerleave', () => point()); el.addEventListener('focusout', () => point());
  return {
    reset() { shown = -1; },
    show(i: number, f: Floor) {
      if (i === shown) return; shown = i; songs = f.songs; point();
      el.innerHTML = `<p class="floor-year">${f.year === 2027 ? 'Next' : f.year}</p>${f.head && f.head !== String(f.year) && f.head !== 'Next' ? `<h2>${esc(f.head)}</h2>` : ''}${f.text ? `<p class="floor-text">${esc(f.text)}</p>` : ''}${f.songs.length ? `<ul>${f.songs.map((t, k) => {
        const who = credit(t); return `<li><button data-i="${k}" data-slug="${t.slug}" style="--c:${curtain(t)}"><b>${esc(t.title)}</b><span>${fmtLen(t.ms)}</span>${who === 'DaveTheOracle' ? '' : `<small>${esc(who)}</small>`}</button></li>`;
      }).join('')}</ul>` : ''}`;
      el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
    },
    mark(t?: Track) { $$('[data-slug]', el).forEach((b) => b.classList.toggle('hot', b.dataset.slug === t?.slug)); },
  };
}
