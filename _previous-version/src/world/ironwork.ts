import type { Track } from '../content/catalogue';

/**
 * Burglar-proof ironwork, the kind welded over windows all across Nigeria.
 * Each song gets its own: tempo sets how many times the motif repeats,
 * loudness sets how many upright bars, and the song id picks the motif.
 * Returned as one SVG path in a 100 x 100 box, so the same drawing works
 * in the 3D building, on the gate and in the song view.
 */
export function ironwork(t: Pick<Track, 'id' | 'bpm' | 'loud' | 'air'>): string {
  let s = (t.id * 2654435761) >>> 0;
  const rnd = () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 4294967296);
  const p: string[] = [];
  const f = (n: number) => +n.toFixed(2);
  const L = (a: number, b: number, c: number, d: number) => p.push(`M${f(a)} ${f(b)}L${f(c)} ${f(d)}`);
  const C = (x: number, y: number, r: number) => p.push(`M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`);
  const D = (x: number, y: number, rx: number, ry = rx) => p.push(`M${f(x)} ${f(y - ry)}L${f(x + rx)} ${f(y)}L${f(x)} ${f(y + ry)}L${f(x - rx)} ${f(y)}Z`);
  const Arc = (x: number, y: number, r: number, a0: number, a1: number) => {
    const P = (a: number) => [f(x + r * Math.cos(a)), f(y + r * Math.sin(a))];
    const [x0, y0] = P(a0), [x1, y1] = P(a1);
    p.push(`M${x0} ${y0}A${f(r)} ${f(r)} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x1} ${y1}`);
  };
  const k = Math.max(2, Math.min(5, Math.round((t.bpm - 66) / 18)));
  const bars = t.loud > 0.26 ? 4 : t.loud > 0.18 ? 2 : 0;

  p.push('M3 3H97V97H3Z');
  const kind = Math.floor(rnd() * 9);
  switch (kind) {
    case 0: { // diamond lattice
      const n = k;
      for (let i = 0; i <= n * 2; i++) {
        const q = (i / n) * 94 - 47;
        const a = 3 + q + 47;
        if (a - 94 < 97 && a > 3) {
          L(Math.min(a, 97), 3 + Math.max(0, a - 97), Math.max(3, a - 94), 3 + Math.min(94, a - 3));
          L(100 - Math.min(a, 97), 3 + Math.max(0, a - 97), 100 - Math.max(3, a - 94), 3 + Math.min(94, a - 3));
        }
      }
      break;
    }
    case 1: { // sunrise
      const rays = k * 2 + 3;
      for (let i = 0; i <= rays; i++) {
        const a = Math.PI + (i / rays) * Math.PI, c = Math.cos(a), q = Math.sin(a);
        const m = Math.min(47 / Math.max(1e-3, Math.abs(c)), 94 / Math.max(1e-3, Math.abs(q)));
        L(50 + 20 * c, 97 + 20 * q, 50 + m * c, 97 + m * q);
      }
      Arc(50, 97, 20, Math.PI, 2 * Math.PI);
      Arc(50, 97, 44, Math.PI, 2 * Math.PI);
      break;
    }
    case 2: { // rings
      const n = Math.min(4, k), r = 47 / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) C(3 + r * (2 * i + 1), 3 + r * (2 * j + 1), r);
      if (n < 4) for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) D(3 + 2 * r * i, 3 + 2 * r * j, r * 0.42);
      break;
    }
    case 3: { // nested diamonds
      for (let i = k + 1; i > 0; i--) D(50, 50, (47 * i) / (k + 1));
      L(3, 3, 26.5, 26.5); L(97, 3, 73.5, 26.5); L(3, 97, 26.5, 73.5); L(97, 97, 73.5, 73.5);
      break;
    }
    case 4: { // scrolls
      const n = Math.min(3, k), h = 94 / n;
      L(50, 3, 50, 97);
      for (let i = 0; i < n; i++) {
        const y = 3 + h * (i + 0.5), r = Math.min(20, h * 0.36);
        for (const d of [-1, 1]) {
          Arc(50 + d * (r + 3), y, r, d > 0 ? Math.PI : 0, d > 0 ? Math.PI * 2.6 : -Math.PI * 1.6);
          Arc(50 + d * (r + 3), y, r * 0.5, d > 0 ? Math.PI : 0, d > 0 ? Math.PI * 2.4 : -Math.PI * 1.4);
          L(50 + d * (2 * r + 3), y, d > 0 ? 97 : 3, y);
        }
        if (i) L(3, 3 + h * i, 97, 3 + h * i);
      }
      break;
    }
    case 5: { // church arches
      const n = Math.min(4, k), w = 94 / n;
      for (let i = 0; i < n; i++) {
        const x = 3 + w * (i + 0.5);
        for (const m of [0.5, 0.28]) { L(x - w * m, 97, x - w * m, 45); L(x + w * m, 97, x + w * m, 45); Arc(x, 45, w * m, Math.PI, 2 * Math.PI); }
        L(x, 3, x, 45 - w * 0.5);
      }
      L(3, 70, 97, 70);
      break;
    }
    case 6: { // chevrons
      for (let i = 0; i <= k + 1; i++) {
        const y = 3 + (94 * i) / (k + 1);
        p.push(`M3 ${f(y)}L26.5 ${f(Math.max(3, y - 16))}L50 ${f(y)}L73.5 ${f(Math.max(3, y - 16))}L97 ${f(y)}`);
      }
      L(26.5, 3, 26.5, 97); L(73.5, 3, 73.5, 97);
      break;
    }
    case 7: { // star
      C(50, 50, 47); C(50, 50, 15);
      const n = k * 2 + 2;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI, b = ((i + 0.5) / n) * 2 * Math.PI, c = ((i + 1) / n) * 2 * Math.PI;
        p.push(`M${f(50 + 15 * Math.cos(a))} ${f(50 + 15 * Math.sin(a))}L${f(50 + 47 * Math.cos(b))} ${f(50 + 47 * Math.sin(b))}L${f(50 + 15 * Math.cos(c))} ${f(50 + 15 * Math.sin(c))}`);
      }
      break;
    }
    default: { // fish scales
      const n = Math.min(4, k), w = 94 / n;
      for (let j = 0; j < n * 2; j++) for (let i = j % 2 ? 0 : -0.5; i < n; i++) {
        const x = 3 + w * (i + 0.5), y = 3 + (w / 2) * j;
        const a0 = x - w / 2 < 3 ? Math.PI / 2 : Math.PI, a1 = x + w / 2 > 97.01 ? Math.PI / 2 : 0;
        Arc(x, y, w / 2, a0, a1);
      }
    }
  }
  if (kind !== 5 && kind !== 1) for (let i = 1; i <= bars; i++) { const x = 3 + (94 * i) / (bars + 1); L(x, 3, x, 97); }
  return p.join('');
}
