import { drums } from '../audio/foley';
import { $ } from '../ui/dom';

type Hit = keyof typeof drums;
/** The kit from above. The big one is the sun. x, y, w are shares of the kit's box; mx, my, mw are for phones. */
const kit: { hit: Hit; key: string; name: string; x: number; y: number; w: number; mx: number; my: number; mw: number; skin: string; rim: string }[] = [
  { hit: 'crash', key: 'K', name: 'Crash cymbal', x: 84, y: 24, w: 24, mx: 80, my: 14, mw: 38, skin: '#ffc629', rim: '#d99a00' },
  { hit: 'hat', key: 'D', name: 'Hi-hat', x: 15, y: 30, w: 20, mx: 17, my: 17, mw: 32, skin: '#ffd968', rim: '#d99a00' },
  { hit: 'kick', key: 'F', name: 'Kick drum', x: 50, y: 44, w: 38, mx: 50, my: 46, mw: 62, skin: '#fff3d6', rim: '#f0483e' },
  { hit: 'snare', key: 'G', name: 'Snare drum', x: 27, y: 73, w: 25, mx: 20, my: 82, mw: 40, skin: '#b9ecd8', rim: '#1f8f7a' },
  { hit: 'tom', key: 'J', name: 'Tom', x: 73, y: 75, w: 27, mx: 79, my: 81, mw: 42, skin: '#ff9ec4', rim: '#d6226f' },
];
export function dawn(flash: (v: number) => void, active: () => boolean) {
  const el = $('#kit'), els = new Map<string, HTMLElement>();
  const place = () => { const m = innerWidth <= innerHeight; kit.forEach((d) => { const s = els.get(d.hit)!.style; s.setProperty('--x', `${m ? d.mx : d.x}%`); s.setProperty('--y', `${m ? d.my : d.y}%`); s.setProperty('--w', `${m ? d.mw : d.w}%`); }); };
  const strike = (d: (typeof kit)[number]) => { drums[d.hit](); flash(d.hit === 'kick' ? 1 : 0.5); const b = els.get(d.hit)!; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); };
  for (const d of kit) {
    const b = document.createElement('button'); b.className = 'drum'; b.setAttribute('aria-label', `${d.name}, key ${d.key}`); b.style.cssText = `--skin:${d.skin};--rim:${d.rim}`; b.innerHTML = `<i></i><span>${d.key}</span>`;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); strike(d); }); b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); strike(d); } });
    els.set(d.hit, b); el.append(b);
  }
  place(); addEventListener('resize', place);
  addEventListener('keydown', (e) => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !active()) return; const d = kit.find((k) => k.key === e.key.toUpperCase()); if (d) strike(d); });
}
