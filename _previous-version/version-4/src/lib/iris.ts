/**
 * Artwork drawn from the songs. Each recording is measured in 48 steps of loudness,
 * then drawn in one of three forms:
 *   iris     48 blades around an opening. Bass sets the opening, tempo the lean.
 *   shutter  48 upright slats, as tall as the moment is loud.
 *   ripple   rings spreading out, thicker where the song is louder.
 * An EP is always an iris, with one ring for each song.
 */
export type Form = 'iris' | 'shutter' | 'ripple';
export interface Ring { shape: string; low: number; bpm?: number; loud: number }
export interface IrisState { twist: number; open: number; pulse: number }
export const still: IrisState = { twist: 0, open: 0, pulse: 0 };
const f = (n: number) => n.toFixed(2);

export function irisPaths(rings: Ring[], s: IrisState = still, form: Form = 'iris'): string[] {
  if (form === 'shutter') { const r = rings[0], w = 0.62 + r.loud * 2; return [[...r.shape].map((c, i) => { const h = Math.min(96, (5 + 80 * Math.pow(+c / 9, 1.3)) * (1 + s.open * 0.35 + s.pulse * 0.3)), x = 3 + (i / 47) * 94, y = 50 + Math.sin(i * 0.21 + r.low * 6) * 5 + Math.sin(i * 0.16) * s.twist * 14, k = w * (1 + Math.sin(i * 0.4) * s.twist * 0.45); return `M${f(x - k)} ${f(y - h / 2)}H${f(x + k)}V${f(y + h / 2)}H${f(x - k)}Z`; }).join('')]; }
  if (form === 'ripple') { const r = rings[0]; let d = ''; for (let i = 0; i < 24; i++) { const v = (+r.shape[i * 2] + +r.shape[i * 2 + 1]) / 18, R = 4 + i * 2.75, t = (0.25 + 2.3 * Math.pow(v, 1.5)) * (1 + s.pulse * 0.3 + s.open * 0.3), cx = 50 + (i - 8) * s.twist * 1.1, cy = 50 + (i - 8) * (r.low - 0.65) * 1.1; for (const q of [R + t / 2, Math.max(0.1, R - t / 2)]) d += `M${f(cx - q)} ${f(cy)}a${f(q)} ${f(q)} 0 1 0 ${f(2 * q)} 0a${f(q)} ${f(q)} 0 1 0 ${f(-2 * q)} 0Z`; } return [d]; }
  const n = rings.length, first = 13 + rings[0].low * 9 + s.open * 9, last = 49, band = (last - first) / n;
  return rings.map((r, k) => {
    const lean = (((r.bpm ?? 110) - 110) / 60) * 0.5 + 0.24 + s.twist * (k % 2 ? -1 : 1), r0 = first + band * k + (k ? 0.9 : 0), max = band - (k ? 0.9 : 0), turn = k * 0.4, half = (Math.PI / 48) * (0.42 + r.loud * 0.9); let d = '';
    for (let i = 0; i < 48; i++) {
      const v = 0.1 + 0.9 * Math.pow(+r.shape[i] / 9, 1.25), a = (i / 48) * Math.PI * 2 - Math.PI / 2 + turn, r1 = r0 + max * Math.min(1.04, v * (1 + s.pulse * 0.35)), b = a + lean * (r1 - r0) / 36, w = half * r0 / r1 * 1.25;
      d += `M${f(50 + r0 * Math.cos(a - half))} ${f(50 + r0 * Math.sin(a - half))}L${f(50 + r1 * Math.cos(b - w))} ${f(50 + r1 * Math.sin(b - w))}L${f(50 + r1 * Math.cos(b + w))} ${f(50 + r1 * Math.sin(b + w))}L${f(50 + r0 * Math.cos(a + half))} ${f(50 + r0 * Math.sin(a + half))}Z`;
    }
    return d;
  });
}
const tones = [['#a8c5d6', '#0e0f10'], ['#1b1d1f', '#ece8e1'], ['#ece8e1', '#0e0f10'], ['#3a3e42', '#ece8e1'], ['#0a0b0c', '#a8c5d6'], ['#8b8e90', '#0e0f10'], ['#26292c', '#a8c5d6'], ['#d5d1c9', '#26292c']];
const crops = ['0 0 100 100', '-6 -6 112 112', '6 34 72 72', '26 -4 78 78', '-10 -10 120 120', '30 28 80 80', '-4 22 82 82'];
/** Tone and crop follow the release date, so neighbours never match and nothing shifts when a new song is added. */
export function sleeveLook(dateIso: string, rings: number, id: string) {
  let h = 7; for (const c of id + dateIso) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  const [bg, fg] = tones[h % tones.length]; const form: Form = rings > 1 ? 'iris' : (['iris', 'shutter', 'ripple'] as const)[(h >>> 9) % 3];
  return { bg, fg, form, view: form === 'shutter' ? '0 0 100 100' : form === 'ripple' ? ['14 14 72 72', '34 6 66 66', '-2 30 70 70'][(h >>> 4) % 3] : rings > 1 ? crops[(h >>> 4) % 2] : crops[(h >>> 4) % crops.length] };
}
