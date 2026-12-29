import { fmtDate, freestyleVideo, videos, type Video } from '../content/site';
import type { Player } from '../audio/player';
import { $, $$, esc } from '../ui/dom';

export function four(player: Player) {
  const wall = $('#wall'), all: Video[] = [freestyleVideo, ...videos], colours = ['#ffc629', '#b9ecd8', '#ff5fa2', '#ff8a2b', '#6fb4ff', '#fbf0d9', '#f0584f'];
  wall.innerHTML = all.map((v, i) => `<li class="vid" data-v="${v.id}"><button class="vid-face" style="--c:${colours[i % 7]}" aria-expanded="false"><b>${esc(v.title)}</b><span>${esc(v.kind)}${v.by ? `, ${esc(v.by)}` : ''}<br>${fmtDate(v.date)}</span></button><div class="screen" style="--ratio:${v.ratio === '4/3' ? 1.333 : 1.778}"><div></div></div></li>`).join('');
  const shut = () => $$('.vid.open', wall).forEach((o) => { o.classList.remove('open'); $('.vid-face', o).setAttribute('aria-expanded', 'false'); setTimeout(() => { if (!o.classList.contains('open')) $('.screen > div', o).innerHTML = ''; }, 600); });
  const show = (li: HTMLElement) => {
    const v = all.find((x) => x.id === li.dataset.v)!; shut(); player.pause(); li.classList.add('open'); $('.vid-face', li).setAttribute('aria-expanded', 'true');
    $('.screen > div', li).innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1" title="${esc(v.title)}, ${esc(v.kind)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    setTimeout(() => li.scrollIntoView({ block: 'center', behavior: 'smooth' }), 380);
  };
  wall.addEventListener('click', (e) => { const li = (e.target as Element).closest('.vid-face')?.parentElement; if (li) li.classList.contains('open') ? shut() : show(li); });
  player.on(() => { if (player.state === 'playing') shut(); });
  return { watch(id: string) { const li = $(`[data-v="${CSS.escape(id)}"]`, wall); if (li) show(li); } };
}
