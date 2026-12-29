import type { Track } from '../content/catalogue';
import type { Player } from '../audio/player';
import { clamp } from '../lib/math';

/** A scrubber made of 48 blades. Quiet moments are turned edge-on, loud ones face you. */
export function slats(t: Track, player: Player) {
  const el = document.createElement('div'); el.className = 'slats'; el.tabIndex = 0;
  el.setAttribute('role', 'slider'); el.setAttribute('aria-label', 'Position in the preview'); el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100');
  el.innerHTML = [...t.shape].map((d) => `<i style="--v:${(0.16 + (+d / 9) * 0.84).toFixed(2)}"></i>`).join('');
  const blades = [...el.children]; let last = -1;
  const to = (x: number) => { const r = el.getBoundingClientRect(), p = clamp((x - r.left) / r.width); if (player.track !== t) void player.play(t); else { player.seek(p); if (player.state === 'paused') void player.play(t); } };
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); to(e.clientX); });
  el.addEventListener('pointermove', (e) => { if (e.buttons) to(e.clientX); });
  el.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowLeft' ? -0.05 : 0; if (d) { e.preventDefault(); player.seek(player.progress + d); } });
  return { el, tick() {
    const n = player.track === t ? Math.floor(player.progress * 48) : 0; if (n === last) return; last = n;
    blades.forEach((b, i) => b.classList.toggle('past', i < n)); el.setAttribute('aria-valuenow', String(Math.round((n / 48) * 100)));
  } };
}
