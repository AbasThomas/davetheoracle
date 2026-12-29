import type { Player } from '../audio/player';
import type { Track } from '../content/catalogue';
import { appleUrl, credit, curtain } from '../content/site';
import { $, esc, icon } from './dom';
import { slats } from './slats';

export function radio(player: Player, open: (t: Track) => void) {
  const el = $('#radio'); let cur: Track | undefined, bar: ReturnType<typeof slats> | undefined;
  const render = () => {
    const t = player.track; if (!t) return;
    if (t !== cur) {
      cur = t; bar = slats(t, player); el.style.setProperty('--c', curtain(t)); el.hidden = false; document.body.classList.add('has-radio');
      el.innerHTML = `<button class="pp"></button><button class="radio-title" aria-label="Open ${esc(t.title)}"><b>${esc(t.title)}</b><span></span></button><a href="${appleUrl(t)}" target="_blank" rel="noopener">Full song</a><button class="x">Close</button>`;
      $('.radio-title', el).after(bar.el); $('.pp', el).onclick = () => player.toggle(); $('.radio-title', el).onclick = () => cur && open(cur);
      $('.x', el).onclick = () => { player.pause(); el.hidden = true; cur = undefined; document.body.classList.remove('has-radio'); };
    }
    const on = player.state === 'playing' || player.state === 'loading', b = $('.pp', el); b.innerHTML = on ? icon.pause : icon.play; b.setAttribute('aria-label', on ? 'Pause' : 'Play');
    $('.radio-title span', el).textContent = player.state === 'error' ? 'Preview didn’t load. Try the full song' : player.state === 'loading' ? 'Loading…' : credit(t);
  };
  player.on(render); return { tick() { bar?.tick(); } };
}
