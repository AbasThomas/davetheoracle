import type { Player } from '../audio/player';
import { tracks, type Track } from '../content/catalogue';
import { appleUrl, credit, curtain, fmtDate, fmtLen, links, spotifyTracks, videos, freestyleVideo } from '../content/site';
import { ironwork } from '../world/ironwork';
import { $, esc, fit, icon } from './dom';
import { slats } from './slats';
import { wipe } from './wipe';

/** A song's own room: its curtain colour, its ironwork, its real shape. */
export function songRoom(player: Player, watch: (id: string) => void) {
  const dlg = $<HTMLDialogElement>('#song'); let cur: Track | undefined, bar: ReturnType<typeof slats> | undefined, back: Element | null = null;
  const status = () => {
    if (!cur) return; const mine = player.track === cur, on = mine && (player.state === 'playing' || player.state === 'loading');
    const b = $('.pp', dlg); b.innerHTML = on ? icon.pause : icon.play; b.setAttribute('aria-label', on ? 'Pause' : 'Play the preview');
    $('.song-say', dlg).textContent = !mine ? '' : player.state === 'loading' ? 'Finding the preview…' : player.state === 'error' ? 'The preview didn’t load. The full song is on Apple Music, below.' : '';
  };
  const size = () => { if (cur && dlg.open) { const h = $('h2', dlg); fit(h, dlg.clientWidth - parseFloat(getComputedStyle($('.song-in', dlg)).paddingLeft) * 2, innerHeight * 0.36); } };
  const draw = (t: Track) => {
    cur = t; const v = [freestyleVideo, ...videos].find((x) => x.song === t.slug); bar = slats(t, player);
    dlg.style.setProperty('--c', curtain(t)); dlg.setAttribute('aria-label', t.title);
    const part = t.kind === 'Single' && t.release.replace(/ !$/, '') === t.title ? 'A single' : `From ${t.release}`;
    dlg.innerHTML = `<svg class="song-iron" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${ironwork(t)}" fill="none" stroke="#1f1558" stroke-width=".9"/></svg>
      <div class="song-in"><div class="song-top"><p class="song-by">${esc(credit(t))}</p><button data-x>Back outside</button></div>
      <h2 data-breathe>${esc(t.title)}</h2>
      <div><p class="song-facts">${esc(part)}, out ${fmtDate(t.date)}. ${fmtLen(t.ms)} long, about ${t.bpm} beats a minute${t.explicit ? ', explicit' : ''}.</p><p class="song-say" role="status"></p><div data-bar></div></div>
      <div class="song-row"><button class="pp"></button><a class="slat-btn" href="${appleUrl(t)}" target="_blank" rel="noopener">Full song on Apple Music</a>
      <a class="slat-btn" href="${spotifyTracks[t.slug] ?? links.spotify}" target="_blank" rel="noopener">${spotifyTracks[t.slug] ? 'Full song on Spotify' : 'Dave on Spotify'}</a>${v ? `<button class="slat-btn" data-v="${v.id}">Watch the video</button>` : ''}
      <button class="slat-btn" data-d="-1">Previous</button><button class="slat-btn" data-d="1">Next</button></div></div>`;
    $('[data-bar]', dlg).append(bar.el); status(); size();
  };
  const url = (t?: Track) => history.replaceState(null, '', t ? `#/song/${t.slug}` : location.pathname + location.search);
  const close = () => wipe(() => { dlg.close(); });
  dlg.addEventListener('close', () => { cur = undefined; url(); (back as HTMLElement | null)?.focus?.({ preventScroll: true }); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button'); if (!b || !cur) return;
    if ('x' in b.dataset) close();
    else if (b.classList.contains('pp')) player.toggle(cur);
    else if (b.dataset.d) { const t = tracks[(tracks.indexOf(cur) + +b.dataset.d + tracks.length) % tracks.length]; void player.play(t); wipe(() => { draw(t); url(t); }); }
    else if (b.dataset.v) { const id = b.dataset.v; dlg.close(); watch(id); }
  });
  player.on(status); addEventListener('resize', size);
  return { open(t: Track, play = true) { if (play) void player.play(t); back = document.activeElement; wipe(() => { draw(t); if (!dlg.open) dlg.showModal(); size(); url(t); dlg.scrollTop = 0; }); }, tick() { bar?.tick(); }, get isOpen() { return dlg.open; } };
}
