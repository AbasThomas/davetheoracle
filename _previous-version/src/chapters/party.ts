import type { Track } from '../content/catalogue';
import { guests, press } from '../content/site';
import { photos } from '../content/photos';
import { $, esc } from '../ui/dom';

export function party(open: (t: Track) => void) {
  const ul = $('#guests'), max = guests[0].songs.length;
  ul.innerHTML = guests.map((g, i) => { const k = (g.songs.length - 1) / (max - 1); return `<li><button${k ? '' : ' class="once"'} data-g="${i}" aria-expanded="false" style="--s:clamp(min(${(1.35 + k * 1.75).toFixed(2)}rem, 8.4vw), ${(2.2 + k * 8.2).toFixed(2)}vw, ${(2.5 + k * 8.6).toFixed(2)}rem)">${esc(g.name)}</button></li>`; }).join('');
  ul.addEventListener('click', (e) => {
    const s = (e.target as Element).closest<HTMLElement>('[data-s]'), b = (e.target as Element).closest<HTMLElement>('[data-g]');
    if (s) { const [g, k] = s.dataset.s!.split('.').map(Number); return open(guests[g].songs[k]); }
    if (!b) return; const li = b.parentElement!, was = li.classList.contains('open');
    ul.querySelectorAll('li.open').forEach((x) => { x.classList.remove('open'); x.querySelector('.with')?.remove(); x.firstElementChild!.setAttribute('aria-expanded', 'false'); });
    if (was) return; const gi = +b.dataset.g!; li.classList.add('open'); b.setAttribute('aria-expanded', 'true');
    li.insertAdjacentHTML('beforeend', `<div class="with">${guests[gi].songs.map((t, k) => `<button class="chip" data-s="${gi}.${k}">${esc(t.title)}</button>`).join('')}</div>`);
  });
  const paper = ['#fbf0d9', '#ffc629', '#b9ecd8', '#ff9ec4'];
  $('#press').innerHTML = press.map((p, i) => `<li><a href="${p.url}" target="_blank" rel="noopener" style="--p:${paper[i]};--r:${[-2.4, 1.6, -1, 2.6][i]}deg"><b>${p.who}</b>${p.what}<span>Read it</span></a></li>`).join('');
  if (photos.length) {
    const box = $('#prints'); box.hidden = false;
    box.innerHTML = photos.map((p) => `<figure class="print"><div class="print-glass" role="img" aria-label="${esc(p.alt)}" style="--src:url('${new URL(p.src, document.baseURI).href}');--ar:${p.ratio ?? '4/5'}">${Array.from({ length: 9 }, (_, k) => `<i style="--k:${k}"></i>`).join('')}</div>${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`).join('');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: 0.25 });
    box.querySelectorAll('.print').forEach((f) => io.observe(f));
  }
  const twin = guests.find((g) => g.name === 'DaniTheeGreatt')!;
  $('#twins').innerHTML = twin.songs.map((t, i) => `<li><button class="chip" data-t="${i}">${esc(t.title)}</button></li>`).join('');
  $('#twins').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-t]'); if (b) open(twin.songs[+b.dataset.t!]); });
}
