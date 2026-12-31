/**
 * The site is an eye. It opens on his, pages change with a blink, films open like a lid,
 * and between those moments three photographs each hold a room of their own.
 */
import gsap from 'gsap'; import { ScrollTrigger } from 'gsap/ScrollTrigger'; import { SplitText } from 'gsap/SplitText';
import { ENDED, PAUSED, PLAYING, tube, type Tube } from './tube';
import { score } from './score'; import { player } from './player'; import { light } from './patch'; import { booth, type Booth } from './booth'; import { air } from './air';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T, $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[], clamp = gsap.utils.clamp(0, 1), small = () => matchMedia('(max-width: 760px)').matches, root = document.documentElement;
type Listen = (t: EventTarget, e: string, f: (ev: never) => void, o?: AddEventListenerOptions) => void;
export interface Kit { calm: boolean; fine: boolean; listen: Listen; bin: (() => void)[]; scrollTo: (y: number) => void }

let opened = false, frame: (() => void)[] = []; const mouse = { x: 0.5, y: 0.5 }, soft = { x: 0.5, y: 0.5 };
/** The only place that knows where the visitor is looking. */
const inView = (el: Element) => { const r = el.getBoundingClientRect(); return r.bottom > -100 && r.top < innerHeight + 100; };

/* ---------- eyelids ---------- */
/** Draw a pair of lids. 0 is shut, 1 is wide open; the middle parts first and the corners follow, as they do. */
export function lids(svg: SVGSVGElement, open: number) {
  const [a, b] = svg.children, corner = 50 * (1 - clamp((open - 0.42) / 0.58) ** 1.4), ctrl = 50.4 - 135 * open; svg.style.visibility = open >= 1 ? 'hidden' : 'visible';
  a.setAttribute('d', `M-1 -1H101V${corner + 0.3}Q50 ${ctrl} -1 ${corner + 0.3}Z`); b.setAttribute('d', `M-1 101H101V${100 - corner - 0.3}Q50 ${100 - ctrl} -1 ${100 - corner - 0.3}Z`);
}
const eye = { v: 1 }, paintEye = () => lids($<SVGSVGElement>('#lids'), eye.v);
export const blink = (v: number, d: number, ease = 'power3.inOut') => gsap.to(eye, { v, duration: d, ease, overwrite: true, onUpdate: paintEye });

/** A machine that cannot keep up gets fewer effects rather than fewer frames. Hidden tabs do not count. */
function governor() { let last = 0, slow = 0; const f = (t: number) => { const d = t - last; last = t; if (d > 26 && d < 250) slow++; else if (d < 20) slow = Math.max(0, slow - 0.6); if (slow > 55) { root.classList.add('lite'); try { sessionStorage.setItem('lite', '1'); } catch { /* private window */ } return; } requestAnimationFrame(f); }; let saved = null; try { saved = sessionStorage.getItem('lite'); } catch { /* private window */ } if (saved) root.classList.add('lite'); else setTimeout(() => requestAnimationFrame(f), 6000); }
/** Set up once. The eyelids and the score outlive every page. */
export function boot(calm: boolean) {
  if (!calm) { eye.v = 0; governor(); } paintEye();
  addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth; mouse.y = e.clientY / innerHeight; }, { passive: true });
  player.onState = () => score.duck(player.state === 'playing' || player.state === 'loading');
  // the visitor has clicked into a film: the score steps aside until they come back
  addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME') { if (player.state === 'playing') player.toggle(); score.duck(true); } }));
  score.onChange = paint; document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-sound]')) score.toggle(); });
  document.addEventListener('pointerover', (e) => { const a = (e.target as Element).closest('a, button'); if (a && !a.contains(e.relatedTarget as Node)) score.tick(); }, { passive: true });
  gsap.ticker.add(() => { soft.x += (mouse.x - soft.x) * 0.06; soft.y += (mouse.y - soft.y) * 0.06; frame.forEach((f) => f()); });
}
function paint() { root.classList.toggle('sounding', score.on); $$('.snd').forEach((b) => b.setAttribute('aria-pressed', String(score.on))); }

/** Leaving a page: the eye closes. It opens again on the next one. */
export async function leave() { score.whoosh(); await blink(0, 0.62, 'power3.in'); }
export function clear() { frame = []; }

/** Runs on every page. */
export function scenes(kit: Kit, wait: number) {
  paint(); score.duck(player.state === 'playing'); const places = $$('[data-place]'), clearAt = $$('[data-clear]'), top = $('#top'); let now = '';
  const look = () => { let best = 0, el: HTMLElement | undefined; for (const s of places) { const r = s.getBoundingClientRect(), a = Math.min(innerHeight, r.bottom) - Math.max(0, r.top); if (a > best) { best = a; el = s; } } if (el && el.dataset.place !== now) { now = el.dataset.place!; score.place(now); } top.classList.toggle('bare', clearAt.some((s) => { const r = s.getBoundingClientRect(); return r.top < 40 && r.bottom > 60; })); }; frame.push(look); look();
  $$('[data-patch]').forEach((p) => kit.bin.push(light(p, kit.calm, () => player.level)));
  screening(kit); room(kit); orbit(kit); opening(kit, wait); vigil(kit); studio(kit); rail(kit); roof(kit); if (kit.calm) return;
  float(kit); say(); letters(wait); house(); credits(kit); ending(kit); tilt(kit); panels(kit); chapters(); arches();
  $$('[data-late-in]').forEach((e) => gsap.from(e, { autoAlpha: 0, y: 24, duration: 1.1, delay: wait + 0.5 }));
}

/** First his eyes, through a slit. A blink. Then all of him, and the name arrives around him. */
function opening({ calm }: Kit, wait: number) {
  const el = $('[data-look]'), stage = $('[data-stage]'), late = $$('[data-late]'), fresh = !opened; opened = true; root.classList.add('seen'); setTimeout(() => root.classList.add('awake'), fresh ? 4200 : 600);
  if (calm) return; if (!el || scrollY > 40) { void blink(1, fresh ? 1.1 : 0.95, 'power3.out'); if (el) dolly(el, stage); return; }
  const words = $$('.word i', el), tl = gsap.timeline(), skip = () => { tl.timeScale(5); }, on = ['wheel', 'keydown', 'touchmove', 'pointerdown'];
  const meet = () => innerHeight / 2 - stage.offsetHeight * 0.346;
  gsap.set(stage, { transformOrigin: '50% 34.6%' }); gsap.set(words, { yPercent: 118 }); gsap.set(late, { autoAlpha: 0 });
  if (fresh) {
    on.forEach((e) => addEventListener(e, skip, { passive: true, once: true })); gsap.set(eye, { v: 0 }); gsap.set('.top', { autoAlpha: 0 });
    tl.set(stage, { scale: 2.5, y: meet() }).to(eye, { v: 0.2, duration: 1.15, ease: 'power2.inOut', onUpdate: paintEye }, 0.35).to(stage, { scale: 2.36, duration: 2.3, ease: 'none' }, 0.35)
      .to(eye, { v: 0, duration: 0.17, ease: 'power2.in', onUpdate: paintEye }, 2.45).call(() => score.boom(0.4), [], 2.6).set(stage, { scale: 1.42, y: meet() * 0.5 }, 2.66).to(eye, { v: 1, duration: 1.5, ease: 'power3.out', onUpdate: paintEye }, 2.68).to(stage, { scale: 1, y: 0, duration: 2.5, ease: 'expo.out' }, 2.68).to('.top', { autoAlpha: 1, duration: 1 }, 3.7);
  } else tl.set(stage, { scale: 1.3 }).to(eye, { v: 1, duration: 1.15, ease: 'power3.out', onUpdate: paintEye }, wait).to(stage, { scale: 1, duration: 2, ease: 'expo.out' }, wait);
  const at = fresh ? 3.05 : wait + 0.3; tl.to(words, { yPercent: 0, duration: 1.5, stagger: 0.13, ease: 'expo.out' }, at).fromTo(late, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1 }, at + 0.75).call(() => { on.forEach((e) => removeEventListener(e, skip)); dolly(el, stage); });
}
/** Scrolling walks up to him until his eyes fill the frame, and they close. */
function dolly(el: HTMLElement, stage: HTMLElement) {
  const lid = $<SVGSVGElement>('.lid', el), o = { v: 1 }, tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.35, invalidateOnRefresh: true } });
  // the dark room is already waiting underneath, so once the eyes are shut this scene simply steps out of the way
  ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onLeave: () => el.classList.add('shut'), onEnterBack: () => el.classList.remove('shut') }); if (el.getBoundingClientRect().bottom < innerHeight) el.classList.add('shut');
  gsap.set(stage, { transformOrigin: '50% 34.6%' }); tl.fromTo(stage, { scale: 1, y: 0 }, { scale: 2.1, y: () => innerHeight / 2 - stage.offsetHeight * 0.346, duration: 1, ease: 'power1.in', immediateRender: false }, 0).fromTo('[data-w="l"]', { x: 0 }, { x: () => -innerWidth * 0.5, duration: 0.8 }, 0).fromTo('[data-w="r"]', { x: 0 }, { x: () => innerWidth * 0.5, duration: 0.8 }, 0).fromTo('[data-w="b"]', { y: 0 }, { y: () => innerHeight * 0.5, duration: 0.7 }, 0).fromTo('.look-foot', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.2, immediateRender: false }, 0).fromTo(o, { v: 1 }, { v: 0, duration: 0.3, ease: 'power2.inOut', onUpdate: () => lids(lid, o.v) }, 0.66);
}

/** The dark room. A light follows the pointer, wanders by itself on a phone, and swells with the song. */
function vigil({ calm, fine }: Kit) {
  const el = $('[data-vigil]'); if (!el) return; const pic = $('.vigil-pic', el), lid = $<SVGSVGElement>('.lid', el), o = { v: 0 }; let x = 0.44, y = 0.3, r = 0;
  if (calm) { lids(lid, 1); return; } lids(lid, 0);
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.35 } }).to(o, { v: 1, duration: 0.42, ease: 'power1.inOut', onUpdate: () => lids(lid, o.v) }, 0).fromTo($$('img', pic), { scale: 1.16 }, { scale: 1, duration: 1 }, 0).from($$('.vigil-text > *', el), { autoAlpha: 0, y: 44, duration: 0.16, stagger: 0.045 }, 0.36).from('.vigil-cover', { autoAlpha: 0, duration: 0.14 }, 0.62);
  frame.push(() => { if (!inView(el)) return; const t = performance.now() / 1000, b = pic.getBoundingClientRect(), roam = !fine || (mouse.x === 0.5 && mouse.y === 0.5), tx = roam ? 0.44 + Math.sin(t * 0.5) * 0.24 : (mouse.x * innerWidth - b.left) / b.width, ty = roam ? 0.34 + Math.cos(t * 0.7) * 0.2 : (mouse.y * innerHeight - b.top) / b.height; x += (tx - x) * 0.07; y += (ty - y) * 0.07; r += (player.level - r) * 0.2; pic.style.setProperty('--x', `${(x * 100).toFixed(2)}%`); pic.style.setProperty('--y', `${(y * 100).toFixed(2)}%`); pic.style.setProperty('--r', `${(29 + Math.sin(t * 2.1) * 0.7 + Math.sin(t * 5.3) * 0.35 + r * 26).toFixed(2)}vmax`); });
}

/** Sentences are read as you scroll, and the gaps in them open onto a photograph. */
function say() {
  $$('[data-say]').forEach((p) => { const gap = $('.gap', p), img = $('img', gap), s = SplitText.create(p, { type: 'words', wordsClass: 'w', ignore: '.gap' }); gsap.from(s.words, { opacity: 0.13, ease: 'none', duration: 0.4, stagger: 0.12, scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 52%', scrub: 0.4 } });
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: p, start: 'top 78%', end: 'top 26%', scrub: 0.5 } }).fromTo(gap, { '--open': 0 }, { '--open': 1 }, 0).fromTo(img, { scale: 1.7 }, { scale: 1.08 }, 0); });
}

/** The records turn around him. Scroll, drag or use the keyboard; the one in front can be opened. */
function orbit({ listen, calm, bin }: Kit) {
  const el = $('[data-orbit]'); if (!el) return; const ring = $('[data-ring]', el), pin = $('.pin', el), it = $$('[data-rec]', el), says = $$('[data-recsay]', el), him = $('.ring-him', el), N = it.length, step = 360 / N; const discs = $$('.ring-disc', el), count = $('[data-orbit-n]', el), wide = matchMedia('(min-width: 1000px) and (min-aspect-ratio: 23/20)'), tint = () => el.style.setProperty('--record', it[now].dataset.toneTo ?? '#d3d2d6'); let scroll = 0, turn = 0, spin = 0, at = 0, held = false, px = 0, moved = 0, now = 0, nudge: number | undefined;
  const front = (i: number) => { if (i === now) return; now = i; tint(); count.textContent = String(i + 1); says.forEach((s, k) => { s.classList.toggle('on', k === i); s.toggleAttribute('inert', k !== i); }); score.tick(); }; const near = (i: number) => { const want = i * step, cur = scroll + turn; return cur + ((((want - cur) % 360) + 540) % 360) - 180 - scroll; };
  tint(); $$('[data-turn]', el).forEach((b) => listen(b, 'click', () => { const i = (now + +b.dataset.turn! + N) % N; if (calm) front(i); else nudge = near(i); }));
  if (calm) { it.forEach((l, i) => { listen(l, 'pointerenter', () => front(i)); listen(l, 'focusin', () => front(i)); }); return; }
  ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onUpdate: (s) => (scroll = s.progress * 300) });
  listen(pin, 'pointerdown', (e: PointerEvent) => { if (e.button || (e.target as Element).closest('button, .btn, .orbit-foot a')) return; held = true; moved = 0; px = e.clientX; nudge = undefined; }); listen(window, 'pointermove', (e: PointerEvent) => { if (!held) return; const d = e.clientX - px; px = e.clientX; moved += Math.abs(d); turn -= d * 0.2; spin = -d * 0.2; if (moved > 6) pin.classList.add('held'); }); const drop = () => { held = false; setTimeout(() => pin.classList.remove('held')); }; listen(window, 'pointerup', drop); listen(window, 'pointercancel', drop); listen(ring, 'dragstart', (e: Event) => e.preventDefault());
  // the first press on a record behind brings it round; the one in front opens
  listen(ring, 'click', (e: MouseEvent) => { const i = it.findIndex((l) => l.contains(e.target as Node)); if (i < 0) return; if (moved > 6 || (i !== now && e.detail)) { e.preventDefault(); e.stopPropagation(); if (moved <= 6) nudge = near(i); } }, { capture: true }); listen(ring, 'focusin', (e: FocusEvent) => { const i = it.findIndex((l) => l.contains(e.target as Node)); if (i >= 0 && (e.target as Element).matches(':focus-visible')) nudge = near(i); });
  const intro = { v: 0 }; gsap.to(intro, { v: 1, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 45%', toggleActions: 'play none none reverse' } }); gsap.fromTo(him, { yPercent: 14 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: true } });
  frame.push(() => { if (!inView(el)) return; if (nudge !== undefined) { turn += (nudge - turn) * 0.09; if (Math.abs(nudge - turn) < 0.05) nudge = undefined; } else if (!held) { turn += spin; spin *= 0.94; } const big = wide.matches, slot = big ? 56 : 0, want = scroll + turn, rest = Math.round(want / step) * step; at += ((big && !held ? rest + (want - rest) * 0.22 : want) - at) * (big ? 0.085 : 0.12); const W = innerWidth, R = Math.min(W * (W < 760 ? 0.6 : big ? 0.31 : 0.37), innerHeight * (big ? 0.62 : 0.74)) * (0.35 + intro.v * 0.65), lean = (soft.y - 0.5) * 6 - 6, yaw = (soft.x - 0.5) * 8; ring.style.transform = `rotateX(${lean.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`; let best = -2, who = 0;
    it.forEach((l, i) => { const off = i * step - at, a = ((off + slot) * Math.PI) / 180, z = Math.cos(a), x = Math.sin(a), lead = Math.cos((off * Math.PI) / 180); if (lead > best) { best = lead; who = i; }
      if (big) { const d = Math.abs((((off % 360) + 540) % 360) - 180), k = clamp(1 - d / (step * 0.92)), w = k * k * (3 - 2 * k), H = innerHeight; l.style.transform = `translate3d(${(x * R + w * W * 0.012).toFixed(1)}px, ${((1 - w) * (z * 0.17 + 0.05) * H - w * H * 0.185).toFixed(1)}px, ${(z * R * (1 - w) + w * R * 0.62).toFixed(1)}px) rotateY(${((x * 34 - yaw) * (1 - w) - w * yaw).toFixed(1)}deg) rotateX(${-lean}deg) scale(${(0.86 + w * 0.78).toFixed(3)})`; discs[i].style.transform = `translate3d(${(w * w * 40).toFixed(1)}%, 0, -1px) rotate(${(off * 5 + w * 90 + (player.state === 'playing' ? performance.now() * 0.06 : 0)).toFixed(1)}deg)`; discs[i].style.opacity = w > 0.03 ? '1' : '0'; } else { discs[i].style.opacity = '0'; } if (!big) l.style.transform = `translate3d(${(x * R).toFixed(1)}px, ${(Math.sin(i * 2.4) * 9).toFixed(1)}px, ${(z * R).toFixed(1)}px) rotateY(${(x * 38).toFixed(1)}deg) rotateX(${-lean}deg)`; { const clear = big ? Math.max(clamp(1 - (x - 0.12) / 0.26), clamp((-0.3 - z) / 0.25), clamp((lead - 0.88) / 0.1)) : 1; l.style.opacity = String(clamp(intro.v * 2.2 - i / N) * clear); l.style.pointerEvents = clear < 0.3 ? 'none' : ''; } (l.firstElementChild as HTMLElement).style.setProperty('--far', (0.5 - z * 0.5).toFixed(3)); l.classList.toggle('on', i === now); }); front(who); });
  bin.push(() => pin.classList.remove('held'));
}

/** Layers sit at different distances, so they part as the pointer moves. */
function float({ fine }: Kit) { if (!fine) return; const L = $$('[data-float]').map((e) => ({ e, k: +e.dataset.float! })); frame.push(() => L.forEach(({ e, k }) => { if (inView(e)) e.style.translate = `${((0.5 - soft.x) * k * 22).toFixed(2)}px ${((0.5 - soft.y) * k * 12).toFixed(2)}px`; })); }
/** Page names rise from behind him, letter by letter. */
function letters(wait: number) { $$('[data-letters]').forEach((el) => { const s = SplitText.create(el, { type: 'words,chars', mask: 'words', wordsClass: 'wd', charsClass: 'ch' }), above = !!el.closest('[data-open], .wall'); gsap.from(s.chars, { yPercent: 115, duration: 1.4, stagger: 0.045, ease: 'expo.out', delay: above ? wait + 0.15 : 0, scrollTrigger: above ? undefined : { trigger: el, start: 'top 82%', once: true } }); const sec = el.closest('section')!; if (above) gsap.to(el, { yPercent: -34, ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom top', scrub: true } }); }); }
/** The patch turns to face you. */
function house() { const h = $('[data-house]'); if (!h) return; gsap.fromTo('.house-patch', { rotationY: -72, rotationX: 16, scale: 0.72, transformPerspective: 1200 }, { rotationY: 0, rotationX: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: h, start: 'top 85%', end: 'top 8%', scrub: 0.6 } }); }
/** The photographs share a wall, and the one you look at widens. */
function panels({ listen, fine }: Kit) { const w = $('[data-panels]'); if (!w) return; const p = $$('button', w); gsap.from(p, { clipPath: 'inset(50% 0% 50% 0%)', duration: 1.4, stagger: 0.12, ease: 'expo.inOut', delay: 0.25, clearProps: 'clipPath' }); if (fine) p.forEach((b) => listen(b, 'pointerenter', () => p.forEach((x) => x.classList.toggle('on', x === b)))); }
/** The listening room: pick a title and its record comes to the front. */
function room({ listen, fine, calm }: Kit) {
  const el = $('[data-room]'); if (!el) return; const rec = $$('.record', el), pick = $$('[data-pick]', el); let cur = 0, hover = 0, load = 0; const strip = $('.room-list', el), stacked = () => innerWidth <= 900, bring = (i: number) => { const p = pick[i].parentElement!; strip.scrollTo({ left: p.offsetLeft - (strip.clientWidth - p.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); }; const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const open = (r: HTMLElement) => { const s = $('.spot', r); if (s) loadSpot(s); };
  const show = (i: number, now = false) => { clearTimeout(load); if (rec[i].classList.contains('by-player')) load = window.setTimeout(() => open(rec[i]), now ? 0 : saver ? 4000 : 450); if (i === cur) return; const a = rec[cur], b = rec[i], dir = i > cur ? 1 : -1; cur = i; if (stacked()) bring(i); pick.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i))); el.style.setProperty('--tone', b.dataset.toneTo!); a.setAttribute('inert', ''); b.removeAttribute('inert'); b.classList.add('on');
    if (calm) { rec.forEach((r) => r.classList.toggle('on', r === b)); return; } gsap.killTweensOf(rec); rec.forEach((r) => { if (r !== a && r !== b) { r.classList.remove('on'); gsap.set(r, { clearProps: 'all' }); } }); const flat = b.classList.contains('by-player');
    gsap.fromTo(a, { zIndex: 1 }, { autoAlpha: 0, xPercent: stacked() ? -36 * dir : 0, yPercent: stacked() ? 0 : -9 * dir, rotationX: stacked() ? 0 : 14 * dir, scale: 0.92, transformPerspective: 1300, duration: 0.45, ease: 'power2.in', onComplete: () => { a.classList.remove('on'); gsap.set(a, { clearProps: 'all' }); } }); gsap.fromTo(b, { zIndex: 2, autoAlpha: 0, xPercent: stacked() ? 46 * dir : 0, yPercent: stacked() ? 0 : 14 * dir, rotationX: flat || stacked() ? 0 : -20 * dir, scale: 0.94, transformPerspective: 1300 }, { autoAlpha: 1, xPercent: 0, yPercent: 0, rotationX: 0, scale: 1, duration: 0.85, delay: 0.16, clearProps: 'all' });
    const d = $('.record-disc', b); if (d) gsap.fromTo(d, { xPercent: -6, rotation: -140 }, { xPercent: 24, rotation: 0, duration: 1.3, delay: 0.32, clearProps: 'transform' }); score.tick(); };
  const stage = $('.room-stage', el); let sx = 0, sy = 0; listen(stage, 'touchstart', (e: TouchEvent) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true }); listen(stage, 'touchend', (e: TouchEvent) => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) { const n = cur + (dx < 0 ? 1 : -1); if (n >= 0 && n < rec.length) show(n, true); } }, { passive: true });
  pick.forEach((p, i) => { listen(p, 'click', () => { show(i, true); }); listen(p, 'focus', () => { if (p.matches(':focus-visible')) show(i); }); if (fine) { listen(p, 'pointerenter', () => { clearTimeout(hover); hover = window.setTimeout(() => show(i), 110); }); listen(p, 'pointerleave', () => clearTimeout(hover)); } }); el.style.setProperty('--tone', rec[0].dataset.toneTo!);
}
/** The screening room. A picture is always on the screen: it only steps aside once YouTube says the film is moving. */
function screening({ listen, calm, bin }: Kit) {
  const el = $('[data-screening]'); if (!el) return; const films = JSON.parse(el.dataset.screening!) as { id: string; title: string }[], scr = $('[data-screen]', el), box = $('.screen-tube', scr), stills = $$('[data-still]', scr), start = $<HTMLButtonElement>('[data-screen-play]', scr), title = $('[data-screen-title]', scr), note = $('[data-screen-note]', scr), out = $<HTMLAnchorElement>('[data-screen-out]', scr), btn = $('[data-screen-sound]', el), label = $('span', btn), picks = $$('[data-film]', el);
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData, auto = !calm && !saver; let t: Tube | undefined, cur = 0, loud = false, seen = false, moving = false, asked = false, mine = false, held = false, slow = 0;
  const mark = () => { label.textContent = loud ? 'Mute the film' : 'Play with sound'; score.duck(loud && moving); };
  const face = (state: 'still' | 'wait' | 'on' | 'lost') => { if (state === 'lost') { loud = false; mark(); } scr.dataset.state = state; start.toggleAttribute('inert', state === 'on'); note.textContent = state === 'wait' ? 'Loading the film' : state === 'lost' ? 'The film did not load.' : ''; out.hidden = state !== 'lost'; box.toggleAttribute('inert', state !== 'on'); };
  const load = () => (t ??= tube(box, films[cur], { ready: () => { if (auto && !asked) t!.go(); }, error: () => { clearTimeout(slow); if (asked) face('lost'); },
    time: (now, of) => picks[cur].style.setProperty('--p', Math.min(1, now / of).toFixed(4)),
    state: (s) => { moving = s === PLAYING; if (moving) { clearTimeout(slow); mine = held = false; if (seen) face('on'); else { mine = true; t!.pause(); } } // started out of sight: that was only to fill the buffer
      else if (s === PAUSED && !mine) held = true; else if (s === ENDED) { if (loud) show((cur + 1) % films.length, true); else t!.again(); } mark(); } }));
  const show = (i: number, sound: boolean) => { const same = i === cur; if (!same) { picks[cur].style.removeProperty('--p'); cur = i; stills.forEach((x, k) => x.classList.toggle('on', k === i)); picks.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i))); title.textContent = films[i].title; out.href = `https://www.youtube.com/watch?v=${films[i].id}`; }
    loud = sound; asked = true; held = mine = false; if (sound) player.close(); if (scr.dataset.state === 'lost') { t?.end(); t = undefined; } if (!same || !moving) face('wait'); load().play(films[i].id, sound); $('iframe', box).title = `${films[i].title}, official video`; mark(); clearTimeout(slow); if (!same || !moving) slow = window.setTimeout(() => face(t!.ready ? 'on' : 'lost'), 9000); };
  listen(start, 'click', () => show(cur, true)); listen(btn, 'click', () => { if (loud && moving) { loud = false; t!.sound(false); mark(); } else show(cur, true); }); picks.forEach((p, i) => listen(p, 'click', () => show(i, true)));
  // the player is fetched while the records are still on screen, so the film is ready before the visitor gets here
  const ahead = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; ahead.disconnect(); if (auto) (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200)))(() => load(), { timeout: 1500 }); }, { rootMargin: '170% 0px' }); ahead.observe(el);
  const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!t) return; if (seen) { if (t.ready && !held && (auto || asked)) t.go(); } else if (moving) { mine = true; t.pause(); } }, { threshold: 0.3 }); eye.observe(scr);
  frame.push(() => { if (loud && player.state === 'playing') { loud = false; t?.sound(false); mark(); } }); bin.push(() => { clearTimeout(slow); ahead.disconnect(); eye.disconnect(); t?.end(); score.duck(false); });
  if (!calm) gsap.fromTo(scr, { clipPath: 'ellipse(58% 22% at 50% 50%)' }, { clipPath: 'ellipse(75% 75% at 50% 50%)', ease: 'power1.out', scrollTrigger: { trigger: scr, start: 'top 100%', end: 'top 45%', scrub: true } });
}
/** The end credits: the name at the reading line, or the one you point at, deals out its records. */
function credits({ listen, calm, bin }: Kit) {
  const el = $('[data-credits]'); if (!el) return; const who = $$<HTMLElement>('[data-credit]', el), notes = $$('[data-note]', el), cards = new Map($$('[data-card]', el).map((c) => [c.dataset.card!, c])); let now = -1, load = 0;
  const to = (i: number) => {
    if (i === now) return; const quiet = now < 0; now = i; who.forEach((w, k) => w.setAttribute('aria-pressed', String(k === i))); notes.forEach((n, k) => { n.classList.toggle('on', k === i); n.toggleAttribute('inert', k !== i); }); if (!quiet) score.tick();
    const hand = who[i].dataset.credit!.split(' '), n = hand.length; cards.forEach((c, id) => { const k = hand.indexOf(id); c.classList.toggle('on', k >= 0); if (k < 0) return; const m = k - (n - 1) / 2; c.style.setProperty('--x', m.toFixed(2)); c.style.setProperty('--r', `${(m * 7 + (n === 1 ? -3 : 0)).toFixed(1)}deg`); c.style.setProperty('--d', `${k * 55}ms`); c.style.zIndex = String(10 + k); });
    el.style.setProperty('--hand', String(n)); clearTimeout(load); load = window.setTimeout(() => { if (inView(el)) hand.forEach((id) => { const s = $('.spot', cards.get(id)!); if (s) loadSpot(s); }); }, 420);
  };
  bin.push(() => clearTimeout(load)); to(0);
  who.forEach((w, i) => { listen(w, 'click', () => to(i)); listen(w, 'pointerenter', (e: PointerEvent) => { if (e.pointerType === 'mouse') to(i); }); listen(w, 'focus', () => { if (w.matches(':focus-visible')) to(i); }); });
  const line = () => (small() ? 0.7 : 0.5), read = () => { const y = innerHeight * line(); let best = 1e9, at = 0; who.forEach((w, i) => { const r = w.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - y); if (d < best) { best = d; at = i; } }); to(at); };
  ScrollTrigger.create({ trigger: el, start: 'top 60%', end: 'bottom top', onUpdate: read }); if (calm) return;
  gsap.from($$('.cr-group h3, .cr-group li', el).slice(0, 9), { y: 60, autoAlpha: 0, stagger: 0.05, duration: 1, scrollTrigger: { trigger: '.cr-roll', start: 'top 85%', once: true }, clearProps: 'all', onComplete: read });
}
/** The last shot, on every page: an eye opens on the roof again, and he is still looking at you. */
function ending({ calm, listen, scrollTo }: Kit) {
  const el = $('[data-foot]'); if (!el) return; listen($('[data-top]', el), 'click', (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); scrollTo(0); }); if (calm) return;
  const st = { trigger: el, start: 'top 92%', end: small() ? 'top 25%' : 'top 12%', scrub: true };
  gsap.fromTo($('.foot-eye', el), { '--o': 0 }, { '--o': 1, ease: 'none', scrollTrigger: st }); gsap.fromTo($('.foot-him', el), { yPercent: 16 }, { yPercent: 0, ease: 'none', scrollTrigger: { ...st, end: 'bottom bottom' } });
}
/** Sleeves lean towards the pointer like something you could pick up. */
function tilt({ fine, listen }: Kit) {
  if (!fine) return; $$('.rel-art, [data-tilt]').forEach((h) => { const s = h.querySelector<HTMLElement>('.sleeve')!; gsap.set(s, { transformPerspective: 900 }); const x = gsap.quickTo(s, 'rotationX', { duration: 0.6 }), y = gsap.quickTo(s, 'rotationY', { duration: 0.6 }); listen(h, 'pointermove', (e: PointerEvent) => { const r = h.getBoundingClientRect(); y(((e.clientX - r.left) / r.width - 0.5) * 16); x(-((e.clientY - r.top) / r.height - 0.5) * 16); }); listen(h, 'pointerleave', () => { x(0); y(0); }); });
}
/** The profile: as each chapter arrives, the picture blinks and is another one. */
function chapters() {
  const el = $('[data-story]'); if (!el) return; const pic = $('[data-story-pic]', el), im = $$('img', pic), lid = $<SVGSVGElement>('.lid', pic), o = { v: 1 }, paintLid = () => lids(lid, o.v); let now = 0; paintLid();
  const to = (i: number) => { if (i === now) return; now = i; gsap.timeline({ overwrite: true }).to(o, { v: 0, duration: 0.26, ease: 'power2.in', overwrite: true, onUpdate: paintLid }).call(() => im.forEach((m, k) => m.classList.toggle('on', k === now))).to(o, { v: 1, duration: 0.85, ease: 'power3.out', onUpdate: paintLid }).fromTo(im[i], { scale: 1.12 }, { scale: 1, duration: 1.3 }, 0.26); };
  $$('[data-chapter]', el).forEach((c, i) => ScrollTrigger.create({ trigger: c, start: 'top 58%', end: 'bottom 58%', onToggle: (s) => s.isActive && to(i) }));
}
/** The booth: scrolling turns sound into the picture, and pressing it sends a ring across the dots. */
function studio({ calm, bin, listen }: Kit) {
  const el = $('[data-booth]'); if (!el) return; const c = $<HTMLCanvasElement>('canvas', el), b: Booth | undefined = booth(c, calm, () => player.level); if (!b) return; bin.push(b.stop); let was = ''; const beat = () => { const n = `${player.state}${player.cue?.id}`; if (n !== was) { was = n; if (player.state === 'playing') b.ring(undefined, undefined, 1.5); } $$('.session li', el).forEach((l) => l.classList.toggle('on', !!$('.is-on', l))); }; frame.push(beat);
  if (calm) return; const down = (e: PointerEvent) => { if ((e.target as Element).closest('a, button')) return; const r = c.getBoundingClientRect(), k = c.width / r.width; b.ring((e.clientX - r.left) * k, (e.clientY - r.top) * k, 1.6); }; listen(el, 'pointerdown', down as never);
  const o = { v: 0 }; gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 65%', end: 'bottom bottom', scrub: 0.5 } }).to(o, { v: 1, duration: 0.6, onUpdate: () => (b.form = o.v) }, 0.12).from($$('.session li', el), { autoAlpha: 0, x: 70, duration: 0.13, stagger: 0.03 }, 0.5).to({}, { duration: 0.12 }, 0.88);
}
/** City lights behind him, embers in front, and a warm lamp that follows the pointer across his skin. */
function roof({ calm, bin, fine }: Kit) {
  const back = $<HTMLCanvasElement>('[data-air-back]'), key = $('[data-key]'); if (!back || calm) return; const a = air(back, $<HTMLCanvasElement>('[data-air-front]')); bin.push(a.stop);
  frame.push(() => { if (!inView(back)) return; a.x = soft.x; a.y = soft.y; a.level = player.level; const r = key.getBoundingClientRect(), t = performance.now() / 1000, x = fine ? soft.x * innerWidth : innerWidth * (0.5 + Math.sin(t * 0.6) * 0.34), y = fine ? soft.y * innerHeight : innerHeight * (0.4 + Math.cos(t * 0.45) * 0.2); const s = r.width / key.offsetWidth; ($('b', key)).style.transform = `translate3d(${((x - r.left) / s).toFixed(1)}px, ${((y - r.top) / s).toFixed(1)}px, 0)`; key.style.opacity = String(0.85 + player.level * 0.6); });
}
/** The guide at the side marks the scene you are in. */
function rail({ listen, scrollTo }: Kit) { const r = $('[data-rail]'); if (!r) return; const a = $$<HTMLAnchorElement>('a', r), s = a.map((x) => $(x.getAttribute('href')!)); listen(r, 'click', (e: MouseEvent) => { const i = a.findIndex((x) => x.contains(e.target as Node)); if (i < 0) return; e.preventDefault(); e.stopPropagation(); const el = s[i], pinned = /prayer|booth/.test(el.id) ? (el.offsetHeight - innerHeight) * 0.72 : 0; scrollTo(el.getBoundingClientRect().top + scrollY + pinned); });  let now = -1; frame.push(() => { let i = 0; s.forEach((e, k) => { if (e.getBoundingClientRect().top < innerHeight * 0.5) i = k; }); if (i !== now) { now = i; a.forEach((x, k) => (k === i ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'))); } const foot = $('.foot').getBoundingClientRect().top < innerHeight * 0.6; r.classList.toggle('gone', foot || !root.classList.contains('awake')); }); }
/** The next scene rises like a lower lid. */
function arches() { $$('[data-arch]').forEach((e) => gsap.fromTo(e, { '--arch': 1 }, { '--arch': 0, ease: 'none', scrollTrigger: { trigger: e, start: 'top bottom', end: 'top 8%', scrub: true } })); }
/** Outside artwork gets a second and a third try, then steps aside for the record underneath. */
export function pictures() { spots(); $$<HTMLImageElement>('img[data-remote]').forEach((i) => { let n = 0; const ok = () => i.classList.add('in'), bad = () => { if (++n > 2) { i.remove(); return; } setTimeout(() => { const u = i.src.replace(/\/\d+x\d+bb\.jpg.*$/, `/${[600, 500][n - 1]}x${[600, 500][n - 1]}bb.jpg`); i.removeAttribute('srcset'); i.src = `${u}?again=${n}`; }, 700 * n); }; if (i.complete && i.naturalWidth) ok(); else if (i.complete && i.currentSrc) bad(); i.addEventListener('load', ok); i.addEventListener('error', bad); }); }
/** Official covers load as they come near, and each player is enlarged to fill its place. */
function loadSpot(s: HTMLElement) { const f = $<HTMLIFrameElement>('iframe[data-src]', s); if (!f) return; const show = () => { removeEventListener('message', ready); s.classList.add('in'); }, ready = (e: MessageEvent) => { if (e.source === f.contentWindow) setTimeout(show, 350); }; addEventListener('message', ready); f.addEventListener('load', () => setTimeout(show, 5000), { once: true }); f.src = f.dataset.src!; f.removeAttribute('data-src'); }
let fit: ResizeObserver | undefined, near: IntersectionObserver | undefined;
function spots() {
  fit?.disconnect(); near?.disconnect(); fit = new ResizeObserver((e) => e.forEach((x) => (x.target as HTMLElement).style.setProperty('--s', String(x.contentRect.width / 340)))); near = new IntersectionObserver((e) => e.forEach((x) => { if (x.isIntersecting && x.boundingClientRect.width > 120) { loadSpot(x.target as HTMLElement); near!.unobserve(x.target); } }), { rootMargin: '700px 0px' });
  $$('.spot').forEach((s) => { fit!.observe(s); if (s.dataset.spot === 'near') near!.observe(s); });
}
