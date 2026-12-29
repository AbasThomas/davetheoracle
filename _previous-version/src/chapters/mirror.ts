import { calm, clamp, damp, ease } from '../lib/math';
import { $ } from '../ui/dom';

/**
 * Two pictures behind one set of blades. On a wide screen the blades stand
 * upright and you move sideways; on a phone they lie flat, like a louvre.
 */
export function mirror() {
  const pin = $('#mirror-pin'), b = $('.side.b', pin); let at = 0.5, want: number | null = null, idle = 0;
  const move = (e: PointerEvent) => { const r = pin.getBoundingClientRect(); want = innerWidth > innerHeight ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height; idle = 0; };
  pin.addEventListener('pointermove', move); pin.addEventListener('pointerdown', move);
  return (dt: number, p: number, visible: boolean) => {
    if (!visible) return; idle += dt; if (idle > 6) want = null;
    const auto = calm.matches ? 0.5 : 0.5 + Math.sin(ease(clamp(p)) * Math.PI * 2) * 0.42; at = damp(at, want ?? auto, 6, dt);
    const flat = innerWidth <= innerHeight, W = pin.clientWidth, H = pin.clientHeight, n = flat ? 22 : 34, band = 0.2; let d = '';
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) / n, k = clamp((c - at) / band + 0.5), full = (1 / n) * 1.002, w0 = ease(k) * full, w = (full - w0) * (flat ? H : W) < 1.5 ? full : w0; if (w * (flat ? H : W) < 1.5) continue; const a = (i + 1) / n - w;
      d += flat ? `M0 ${(a * H).toFixed(1)}H${W}V${((a + w) * H).toFixed(1)}H0Z` : `M${(a * W).toFixed(1)} 0H${((a + w) * W).toFixed(1)}V${H}H${(a * W).toFixed(1)}Z`;
    }
    b.style.clipPath = d ? `path('${d}')` : 'inset(100%)';
  };
}
