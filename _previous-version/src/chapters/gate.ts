import { tracks, type Track } from '../content/catalogue';
import { credit, fmtDate } from '../content/site';
import { creak, knock } from '../audio/foley';
import { ironwork } from '../world/ironwork';
import { $, esc, fit } from '../ui/dom';
import type { Player } from '../audio/player';

/** You knock, it listens, it answers with the song nearest your tempo. */
export function gate(player: Player, open: (t: Track) => void) {
  const sec = $('#gate'), btn = $('#knock'), tape = $('#tape'), room = $('#answer'), say = $('#knock-say'), intro = say.textContent!;
  const leaf = (side: 'l' | 'r') => {
    const pick = [0, 9, 17, 23, 33, 48], cols = 2, rows = 3; let s = '';
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const t = tracks[pick[y * cols + (side === 'l' ? x : cols - 1 - x)]]; s += `<svg x="${x * 50 + 1.5}%" y="${y * 33.33 + 1}%" width="47%" height="31.3%" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${ironwork(t)}" fill="none" stroke="#7a1722" stroke-width="9" vector-effect="non-scaling-stroke"/><path d="${ironwork(t)}" fill="none" stroke="#ef5a4c" stroke-width="3" transform="translate(-.5 -.5)" vector-effect="non-scaling-stroke"/></svg>`; }
    return `<svg aria-hidden="true">${s}</svg><span class="word" aria-hidden="true">Knock</span>`;
  };
  $('.leaf.l', btn).innerHTML = leaf('l'); $('.leaf.r', btn).innerHTML = leaf('r');

  let hits: number[] = [], timer = 0, last: Track | undefined, answer: Track | undefined;
  const reset = () => { hits = []; tape.innerHTML = ''; say.textContent = intro; };
  const respond = () => {
    if (hits.length < 3) { say.textContent = hits.length ? 'One more time, a few more knocks. It needs at least three.' : intro; hits = []; tape.innerHTML = ''; return; }
    const gaps = hits.slice(1).map((h, i) => h - hits[i]).sort((a, b) => a - b), raw = 60000 / gaps[gaps.length >> 1];
    let bpm = raw; while (bpm < 80) bpm *= 2; while (bpm > 145) bpm /= 2; bpm = Math.round(bpm);
    const near = tracks.filter((t) => t !== last).sort((a, b) => Math.abs(a.bpm - bpm) - Math.abs(b.bpm - bpm)), best = Math.abs(near[0].bpm - bpm);
    const pool = near.filter((t) => Math.abs(t.bpm - bpm) <= best + 1), t = (last = answer = pool[Math.floor(Math.random() * pool.length)]);
    const how = Math.abs(raw - bpm) > 2 ? `You knocked at ${Math.round(raw)}. Count it ${raw < bpm ? 'double' : 'half'} and that’s ${bpm}.` : `You knocked at ${bpm}.`;
    room.innerHTML = `<p>${how}</p><h2 data-breathe>${esc(t.title)}</h2><p>${t.bpm === bpm ? 'Exactly where this one sits' : `The closest song sits at about ${t.bpm}`}. ${esc(credit(t))}, ${fmtDate(t.date)}.</p><div class="acts"><button class="slat-btn ink" data-a="open">Open this song</button><button class="slat-btn" style="background:var(--red);color:var(--cream)" data-a="again">Knock again</button></div>`;
    sec.classList.add('open'); size(); creak(); void player.play(t); btn.tabIndex = -1;
  };
  const size = () => { const h = room.querySelector('h2'); if (h) fit(h, room.clientWidth - parseFloat(getComputedStyle(room).paddingLeft) * 2, innerHeight * 0.34); };
  addEventListener('resize', size);
  const hit = (x?: number, y?: number) => {
    if (sec.classList.contains('open')) return; const now = performance.now(); if (hits.length && now - hits[hits.length - 1] < 90) return;
    if (!hits.length) tape.innerHTML = ''; hits.push(now); knock(); clearTimeout(timer);
    const el = document.createElement('i'); el.style.left = `${Math.min(99, ((now - hits[0]) / 5000) * 100)}%`; tape.append(el); say.textContent = hits.length < 3 ? 'Keep going.' : 'Now wait.';
    sec.classList.remove('hit'); void sec.offsetWidth; sec.classList.add('hit');
    if (x !== undefined && y !== undefined) { const r = sec.getBoundingClientRect(), o = document.createElement('span'); o.className = 'ring'; o.style.left = `${x - r.left}px`; o.style.top = `${y - r.top}px`; btn.append(o); setTimeout(() => o.remove(), 520); }
    const gap = hits.length > 1 ? hits[hits.length - 1] - hits[hits.length - 2] : 700; timer = window.setTimeout(respond, Math.max(950, Math.min(2200, gap * 2.1)));
  };
  btn.addEventListener('pointerdown', (e) => { if (e.button === 0) hit(e.clientX, e.clientY); });
  btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(); } });
  room.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLElement>('[data-a]')?.dataset.a; if (a === 'open' && answer) open(answer);
    if (a === 'again') { sec.classList.remove('open'); creak(); reset(); btn.tabIndex = 0; btn.focus({ preventScroll: true }); }
  });
}
