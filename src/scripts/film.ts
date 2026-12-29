/**
 * The site is an eye. It opens on his, pages change with a blink, films open like a lid,
 * and between those moments three photographs each hold a room of their own.
 */
import gsap from 'gsap'; import { ScrollTrigger } from 'gsap/ScrollTrigger'; import { SplitText } from 'gsap/SplitText';
import { score } from './score'; import { player } from './player'; import { light } from './patch'; import { booth, type Booth } from './booth'; import { air } from './air';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T, $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[], clamp = gsap.utils.clamp(0, 1), root = document.documentElement;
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
  float(kit); say(); letters(wait); house(); credits(); tilt(kit); panels(kit); chapters(); arches();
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
  gsap.set(stage, { transformOrigin: '50% 34.6%' }); tl.fromTo(stage, { scale: 1, y: 0 }, { scale: 2.1, y: () => innerHeight / 2 - stage.offsetHeight * 0.346, duration: 1, ease: 'power1.in', immediateRender: false }, 0).fromTo('[data-w="l"]', { x: 0 }, { x: () => -innerWidth * 0.5, duration: 0.8 }, 0).fromTo('[data-w="r"]', { x: 0 }, { x: () => innerWidth * 0.5, duration: 0.8 }, 0).fromTo('[data-w="b"]', { y: 0 }, { y: () => innerHeight * 0.5, duration: 0.7 }, 0).fromTo('.look-foot', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.2, immediateRender: false }, 0).fromTo(o, { v: 1 }, { v: 0, duration: 0.3, ease: 'power2.inOut', onUpdate: () => lids(lid, o.v) }, 0.66);
}

/** The dark room. A light follows the pointer, wanders by itself on a phone, and swells with the song. */
function vigil({ calm, fine }: Kit) {
  const el = $('[data-vigil]'); if (!el) return; const pic = $('.vigil-pic', el), lid = $<SVGSVGElement>('.lid', el), o = { v: 0 }; let x = 0.44, y = 0.3, r = 0;
  if (calm) { lids(lid, 1); return; } lids(lid, 0);
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 12%', end: 'bottom bottom', scrub: 0.35 } }).to(o, { v: 1, duration: 0.42, ease: 'power1.inOut', onUpdate: () => lids(lid, o.v) }, 0).fromTo($$('img', pic), { scale: 1.16 }, { scale: 1, duration: 1 }, 0).from($$('.vigil-text > *', el), { autoAlpha: 0, y: 44, duration: 0.16, stagger: 0.045 }, 0.36).from('.vigil-cover', { autoAlpha: 0, duration: 0.14 }, 0.62);
  frame.push(() => { if (!inView(el)) return; const t = performance.now() / 1000, b = pic.getBoundingClientRect(), roam = !fine || (mouse.x === 0.5 && mouse.y === 0.5), tx = roam ? 0.44 + Math.sin(t * 0.5) * 0.24 : (mouse.x * innerWidth - b.left) / b.width, ty = roam ? 0.34 + Math.cos(t * 0.7) * 0.2 : (mouse.y * innerHeight - b.top) / b.height; x += (tx - x) * 0.07; y += (ty - y) * 0.07; r += (player.level - r) * 0.2; pic.style.setProperty('--x', `${(x * 100).toFixed(2)}%`); pic.style.setProperty('--y', `${(y * 100).toFixed(2)}%`); pic.style.setProperty('--r', `${(29 + Math.sin(t * 2.1) * 0.7 + Math.sin(t * 5.3) * 0.35 + r * 26).toFixed(2)}vmax`); });
}

/** Sentences are read as you scroll, and the gaps in them open onto a photograph. */
function say() {
  $$('[data-say]').forEach((p) => { const gap = $('.gap', p), img = $('img', gap), s = SplitText.create(p, { type: 'words', wordsClass: 'w', ignore: '.gap' }); gsap.from(s.words, { opacity: 0.13, ease: 'none', duration: 0.4, stagger: 0.12, scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 52%', scrub: 0.4 } });
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: p, start: 'top 78%', end: 'top 26%', scrub: 0.5 } }).fromTo(gap, { '--open': 0 }, { '--open': 1 }, 0).fromTo(img, { scale: 1.7 }, { scale: 1.08 }, 0); });
}

/** The records turn around him. Scroll, drag or use the keyboard; the one in front can be opened. */
function orbit({ listen, calm, bin }: Kit) {
  const el = $('[data-orbit]'); if (!el) return; const ring = $('[data-ring]', el), pin = $('.pin', el), it = $$('[data-rec]', el), says = $$('[data-recsay]', el), him = $('.ring-him', el), N = it.length, step = 360 / N; let scroll = 0, turn = 0, spin = 0, at = 0, held = false, px = 0, moved = 0, now = 0, nudge: number | undefined;
  const front = (i: number) => { if (i === now) return; now = i; says.forEach((s, k) => { s.classList.toggle('on', k === i); s.toggleAttribute('inert', k !== i); }); score.tick(); }; const near = (i: number) => { const want = i * step, cur = scroll + turn; return cur + ((((want - cur) % 360) + 540) % 360) - 180 - scroll; };
  if (calm) { it.forEach((l, i) => { listen(l, 'pointerenter', () => front(i)); listen(l, 'focusin', () => front(i)); }); return; }
  ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onUpdate: (s) => (scroll = s.progress * 300) });
  listen(pin, 'pointerdown', (e: PointerEvent) => { if (e.button || (e.target as Element).closest('.orbit-foot')) return; held = true; moved = 0; px = e.clientX; nudge = undefined; }); listen(window, 'pointermove', (e: PointerEvent) => { if (!held) return; const d = e.clientX - px; px = e.clientX; moved += Math.abs(d); turn -= d * 0.2; spin = -d * 0.2; if (moved > 6) pin.classList.add('held'); }); const drop = () => { held = false; setTimeout(() => pin.classList.remove('held')); }; listen(window, 'pointerup', drop); listen(window, 'pointercancel', drop); listen(ring, 'dragstart', (e: Event) => e.preventDefault());
  // the first press on a record behind brings it round; the one in front opens
  listen(ring, 'click', (e: MouseEvent) => { const i = it.findIndex((l) => l.contains(e.target as Node)); if (i < 0) return; if (moved > 6 || (i !== now && e.detail)) { e.preventDefault(); e.stopPropagation(); if (moved <= 6) nudge = near(i); } }, { capture: true }); listen(ring, 'focusin', (e: FocusEvent) => { const i = it.findIndex((l) => l.contains(e.target as Node)); if (i >= 0 && (e.target as Element).matches(':focus-visible')) nudge = near(i); });
  const intro = { v: 0 }; gsap.to(intro, { v: 1, duration: 2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 45%', toggleActions: 'play none none reverse' } }); gsap.fromTo(him, { yPercent: 14 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: true } });
  frame.push(() => { if (!inView(el)) return; if (nudge !== undefined) { turn += (nudge - turn) * 0.09; if (Math.abs(nudge - turn) < 0.05) nudge = undefined; } else if (!held) { turn += spin; spin *= 0.94; } at += (scroll + turn - at) * 0.12; const W = innerWidth, R = Math.min(W * (W < 760 ? 0.6 : 0.37), innerHeight * 0.74) * (0.35 + intro.v * 0.65), lean = (soft.y - 0.5) * 6 - 6, yaw = (soft.x - 0.5) * 8; ring.style.transform = `rotateX(${lean.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`; let best = -2, who = 0;
    it.forEach((l, i) => { const a = ((i * step - at) * Math.PI) / 180, z = Math.cos(a), x = Math.sin(a); if (z > best) { best = z; who = i; } l.style.transform = `translate3d(${(x * R).toFixed(1)}px, ${(Math.sin(i * 2.4) * 9).toFixed(1)}px, ${(z * R).toFixed(1)}px) rotateY(${(x * 38).toFixed(1)}deg) rotateX(${-lean}deg)`; l.style.opacity = String(clamp(intro.v * 2.2 - i / N)); (l.firstElementChild as HTMLElement).style.setProperty('--far', (0.5 - z * 0.5).toFixed(3)); l.classList.toggle('on', i === now); }); front(who); });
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
  const el = $('[data-room]'); if (!el) return; const rec = $$('.record', el), pick = $$('[data-pick]', el); let cur = 0, hover = 0, load = 0; const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const open = (r: HTMLElement) => { const s = $('.spot', r); if (s) loadSpot(s); };
  const show = (i: number, now = false) => { clearTimeout(load); if (rec[i].classList.contains('by-player')) load = window.setTimeout(() => open(rec[i]), now ? 0 : saver ? 4000 : 450); if (i === cur) return; const a = rec[cur], b = rec[i], dir = i > cur ? 1 : -1; cur = i; pick.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i))); el.style.setProperty('--tone', b.dataset.toneTo!); a.setAttribute('inert', ''); b.removeAttribute('inert'); b.classList.add('on');
    if (calm) { rec.forEach((r) => r.classList.toggle('on', r === b)); return; } gsap.killTweensOf(rec); rec.forEach((r) => { if (r !== a && r !== b) { r.classList.remove('on'); gsap.set(r, { clearProps: 'all' }); } }); const flat = b.classList.contains('by-player');
    gsap.fromTo(a, { zIndex: 1 }, { autoAlpha: 0, yPercent: -9 * dir, rotationX: 14 * dir, scale: 0.92, transformPerspective: 1300, duration: 0.45, ease: 'power2.in', onComplete: () => { a.classList.remove('on'); gsap.set(a, { clearProps: 'all' }); } }); gsap.fromTo(b, { zIndex: 2, autoAlpha: 0, yPercent: 14 * dir, rotationX: flat ? 0 : -20 * dir, scale: 0.94, transformPerspective: 1300 }, { autoAlpha: 1, yPercent: 0, rotationX: 0, scale: 1, duration: 0.85, delay: 0.16, clearProps: 'all' });
    const d = $('.record-disc', b); if (d) gsap.fromTo(d, { xPercent: -6, rotation: -140 }, { xPercent: 24, rotation: 0, duration: 1.3, delay: 0.32, clearProps: 'transform' }); score.tick(); };
  pick.forEach((p, i) => { listen(p, 'click', () => { show(i, true); if (!fine) rec[i].scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }); listen(p, 'focus', () => { if (p.matches(':focus-visible')) show(i); }); if (fine) { listen(p, 'pointerenter', () => { clearTimeout(hover); hover = window.setTimeout(() => show(i), 110); }); listen(p, 'pointerleave', () => clearTimeout(hover)); } }); el.style.setProperty('--tone', rec[0].dataset.toneTo!);
}
/** The screening room. The film is YouTube's own player, muted until the visitor asks for sound. */
function screening({ listen, calm }: Kit) {
  const el = $('[data-screening]'); if (!el) return; const films = JSON.parse(el.dataset.screening!) as { id: string; title: string; ratio: number }[], scr = $('[data-screen]', el), btn = $('[data-screen-sound]', el), label = $('span', btn), picks = $$('[data-film]', el); let cur = 0, loud = false, live = false;
  const say = (f: string) => $<HTMLIFrameElement>('iframe', scr)?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: f, args: '' }), '*');
  const show = (i: number, sound = loud) => { cur = i; live = true; const f = films[i]; loud = sound; scr.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${f.id}?autoplay=1&mute=${sound ? 0 : 1}&loop=1&playlist=${f.id}&rel=0&playsinline=1&enablejsapi=1" title="${f.title.replace(/"/g, '&quot;')}, official video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; picks.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i))); mark(); };
  const mark = () => { label.textContent = loud ? 'Mute the film' : 'Play with sound'; score.duck(loud || player.state === 'playing'); }, stop = () => { live = false; loud = false; scr.innerHTML = `<p>${films[cur].title}</p>`; mark(); };
  listen(btn, 'click', () => { if (!live) return show(cur, true); loud = !loud; if (loud) player.close(); say(loud ? 'unMute' : 'mute'); if (loud) say('playVideo'); mark(); }); picks.forEach((p, i) => listen(p, 'click', () => { player.close(); show(i, true); }));
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !live && !calm && !saver) show(cur, false); if (!e.isIntersecting && live) stop(); }, { rootMargin: '10% 0px' }); io.observe(scr); ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onLeave: () => live && stop(), onLeaveBack: () => live && stop() });
  if (!calm) gsap.fromTo(scr, { clipPath: 'ellipse(26% 3% at 50% 50%)' }, { clipPath: 'ellipse(72% 72% at 50% 50%)', ease: 'power1.in', scrollTrigger: { trigger: '.screen-track', start: 'top 85%', end: 'top top', scrub: true } });
}
function credits() { const el = $('[data-credits]'); if (el) gsap.fromTo(el, { y: () => innerHeight * 0.25 }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.credits', start: 'top bottom', end: 'bottom bottom', scrub: true } }); }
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
function rail({ listen, scrollTo }: Kit) { const r = $('[data-rail]'); if (!r) return; const a = $$<HTMLAnchorElement>('a', r), s = a.map((x) => $(x.getAttribute('href')!)); listen(r, 'click', (e: MouseEvent) => { const i = a.findIndex((x) => x.contains(e.target as Node)); if (i < 0) return; e.preventDefault(); e.stopPropagation(); const el = s[i], pinned = /prayer|booth/.test(el.id) ? (el.offsetHeight - innerHeight) * 0.72 : 0; scrollTo(el.getBoundingClientRect().top + scrollY + pinned); });  let now = -1; frame.push(() => { let i = 0; s.forEach((e, k) => { if (e.getBoundingClientRect().top < innerHeight * 0.5) i = k; }); if (i !== now) { now = i; a.forEach((x, k) => (k === i ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'))); } const foot = $('.credits').getBoundingClientRect().top < innerHeight * 0.6; r.classList.toggle('gone', foot || !root.classList.contains('awake')); }); }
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
