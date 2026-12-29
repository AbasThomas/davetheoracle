import gsap from 'gsap'; import { ScrollTrigger } from 'gsap/ScrollTrigger'; import { SplitText } from 'gsap/SplitText';
import { Camera, type Scene } from './camera'; import { score } from './score'; import { player } from './player';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T, $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[], clamp = gsap.utils.clamp(0, 1), root = document.documentElement;
type Listen = (t: EventTarget, e: string, f: (ev: never) => void, o?: AddEventListenerOptions) => void;
export interface Kit { calm: boolean; fine: boolean; listen: Listen; bin: (() => void)[]; scrollTo: (y: number) => void }

let cam: Camera | undefined, cast: Scene[] = [], opened = false, frame: (() => void)[] = [];
export const camera = () => cam;

/** Set up once. The camera and the score outlive every page. */
export function boot(calm: boolean) {
  cast = JSON.parse($('#cast').textContent!) as Scene[];
  try { cam = new Camera($<HTMLCanvasElement>('#camera'), cast, calm); cam.onShot = (id) => score.place(id); root.classList.add('lens'); dispatchEvent(new Event('resize')); void document.fonts.load('600 100px Host').then(() => cam!.letters('20s')); } catch { $('#camera').hidden = true; }
  addEventListener('pointermove', (e) => { if (cam) cam.mouse = { x: e.clientX / innerWidth, y: e.clientY / innerHeight }; }, { passive: true });
  player.onState = () => score.duck(player.state === 'playing' || player.state === 'loading');
  // the visitor has clicked into a film: the score steps aside until they come back
  addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME') { if (player.state === 'playing') player.toggle(); score.duck(true); } }));
  score.onChange = paint; document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-sound]')) score.toggle(); });
  document.addEventListener('pointerover', (e) => { const a = (e.target as Element).closest('a, button'); if (a && !a.contains(e.relatedTarget as Node)) score.tick(); }, { passive: true });
  gsap.ticker.add(() => { if (cam) cam.level = player.level; frame.forEach((f) => f()); });
}
function paint() { root.classList.toggle('sounding', score.on); $$('.snd').forEach((b) => b.setAttribute('aria-pressed', String(score.on))); $$('[data-sound-label]').forEach((s) => (s.textContent = score.on ? 'Turn off the score' : 'Turn on the score')); }
export const shotFor = (path: string) => { const p = path.replace(/\/$/, '') || '/', has = (id: string) => cast.some((c) => c.id === id); return ({ '/': has('portrait') ? 'portrait' : 'stage', '/music': 'studio', '/shows': 'crowd', '/label': 'danfo', '/about': has('portrait') ? 'portrait' : 'voice', '/media': 'night', '/press': 'dusk', '/contact': 'shore' } as Record<string, string>)[p] ?? 'voice'; };

/** Leaving a page: the page lifts away and the camera whips round to the next location. */
export async function leave(path: string) {
  const v = cam?.view; if (v) gsap.to(v, { win: 0, duration: 0.2 }); if (cam) { cam.running = true; Object.assign(cam.view, { shade: 0, blur: 0, push: 0 }); void cam.to(shotFor(path), Math.random() > 0.5 ? 1 : -1); } score.whoosh(); bars(0.09, 0.45); await gsap.to('#main, .foot, .top', { autoAlpha: 0, duration: 0.42, ease: 'power2.in' });
}
export const bars = (h: number, d = 0.9) => gsap.to('#bars i', { scaleY: h * 2, duration: d, ease: 'power3.inOut', overwrite: true });
export function clear() { frame = []; }

/** Runs on every page. */
export function scenes(kit: Kit, wait: number) {
  paint(); score.duck(player.state === 'playing'); const shots = $$('[data-shot]'), top = $('#top'), solidAt = $$('.solid'); let current: HTMLElement | undefined; const portal = $('[data-portal]');
  if (!cam) shots.forEach((s) => { const c = cast.find((x) => x.id === s.dataset.shot!.split(',')[0]); if (c) s.style.background = `linear-gradient(rgb(8 9 10 / .5), rgb(8 9 10 / .5)), url("${c.src}") center/cover`; });
  const look = () => {
    const H = innerHeight; let best = 0, el: HTMLElement | undefined, rect!: DOMRect; for (const s of shots) { const r = s.getBoundingClientRect(), a = Math.min(H, r.bottom) - Math.max(0, r.top); if (a > best) { best = a; el = s; rect = r; } }
    const overSolid = solidAt.some((s) => { const r = s.getBoundingClientRect(); return r.top < 40 && r.bottom > 40; }); top.classList.toggle('solid', overSolid); if (!cam) return; cam.running = best > 0; if (!el) return;
    const p = rect.height > H * 1.2 ? clamp(-rect.top / (rect.height - H)) : clamp((H - rect.top) / (rect.height + H)), ids = el.dataset.shot!.split(','), i = Math.min(ids.length - 1, Math.floor(p * ids.length)), v = cam.view; v.push = ids.length > 1 ? p * ids.length - i : p; v.shade = +(el.dataset.shade ?? 0); v.blur = +(el.dataset.blur ?? 0); if (cam.now !== ids[i]) void cam.to(ids[i]);
    if (portal && !kit.calm) { v.win = el === portal && p < 0.62 ? 1.06 * Math.pow(46, Math.pow(p / 0.62, 1.5)) : 0; if (v.win) v.push = 0.3 + p; }
    if (el !== current) { if (current?.hasAttribute('data-bars') || el.hasAttribute('data-bars')) bars(el.hasAttribute('data-bars') && !kit.calm ? 0.075 : 0); current = el; }
  }; frame.push(look); look();
  if (wait || opened) bars(0, 1);
  opening(kit, wait); deck(kit); screening(kit); if (kit.calm) return;
  story(); hall(kit); credits(); tilt(kit);
  $$('[data-late-in]').forEach((e) => gsap.from(e, { autoAlpha: 0, y: 24, duration: 1.1, delay: wait + 0.45 }));
  $$('.open').forEach((o) => gsap.to($$('h1, p', o), { yPercent: -60, autoAlpha: 0, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: o, start: 'top top', end: 'bottom 25%', scrub: true } }));
  if (portal) gsap.from('.portal-text > *', { autoAlpha: 0, y: 40, duration: 1, stagger: 0.1, scrollTrigger: { trigger: portal, start: () => `top+=${(portal.offsetHeight - innerHeight) * 0.68} top`, toggleActions: 'play none none reverse' } });
}

/** Lights on, one lamp at a time, then the name. */
function opening({ calm }: Kit, wait: number) {
  const el = $('[data-opening]'), v = cam?.view, late = $$('[data-late]'), name = $('[data-name]'); [name, ...late].forEach((e) => e?.classList.add('ready'));
  if (calm || opened || !el || scrollY > 40) { if (v) { v.lit = 9; gsap.to(v, { expo: 1, duration: calm ? 0 : 1.4 }); } if (!el || calm || scrollY > 40) { opened = true; if (!calm) bars(0, 1); return; } }
  const s = SplitText.create(name, { type: 'words,chars', charsClass: 'ch', mask: 'words' }), fresh = !opened; opened = true; const d = fresh ? 1.75 : wait, tl = gsap.timeline(), done = () => { off(); tl.timeScale(4); }, off = () => ['wheel', 'keydown', 'touchmove'].forEach((e) => removeEventListener(e, done));
  if (fresh && v) { gsap.set('#bars i', { scaleY: 1 }); v.lit = 0; v.expo = 0; ['wheel', 'keydown', 'touchmove'].forEach((e) => addEventListener(e, done, { passive: true, once: true })); tl.call(off, [], 4); tl.to('#bars i', { scaleY: 0.2, duration: 1.5, ease: 'power3.inOut' }, 0.15).to(v, { expo: 1, duration: 2.6, ease: 'power2.inOut' }, 0.3).to(v, { lit: 1.6, duration: 2.6, ease: 'none' }, 0.55).to('#bars i', { scaleY: 0, duration: 1.6, ease: 'power3.inOut' }, 2.1).from('.top', { autoAlpha: 0, duration: 1.2 }, 3); v.lit = 0; } else if (fresh) tl.set('#bars i', { scaleY: 0 });
  tl.from(s.chars, { yPercent: 104, duration: 1.4, stagger: { each: 0.035, from: 'center' } }, d).from(name, { letterSpacing: '.02em', duration: 2.2, ease: 'power3.out' }, d).from(late, { autoAlpha: 0, y: 18, duration: 1, stagger: 0.1 }, d + 0.8); if (v && fresh) tl.set(v, { lit: 9 }, 4.5);
  gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: true } }).to('.hero-text', { y: () => -innerHeight * 0.32, scale: 1.14, autoAlpha: 0, transformOrigin: '0% 100%', ease: 'none' });
}
/** Title cards over the moving city, timed to the scroll. */
function story() {
  const el = $('.story'); if (!el) return; const cards = $$('.card', el), n = cards.length, tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
  cards.forEach((c, i) => { const s = SplitText.create(c, { type: 'words', wordsClass: 'cw' }); tl.fromTo(s.words, { autoAlpha: 0, filter: 'blur(14px)', y: 34 }, { autoAlpha: 1, filter: 'blur(0px)', y: 0, duration: 0.22, stagger: 0.3 / s.words.length }, i + 0.08).to(s.words, { autoAlpha: 0, filter: 'blur(12px)', y: -26, duration: 0.14, stagger: 0.08 / s.words.length }, i + 0.8); }); tl.to({}, { duration: 0.001 }, n);
}
/** The corridor of records: scrolling walks you down it. */
function hall(kit: Kit) {
  const el = $('.hall'), box = $('[data-hall]'); if (!el) return; const it = $$('li', box), say = $$('.hall-say p', el), N = it.length; let p = 0, now = -1, look = 0;
  ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => (p = s.progress) });
  kit.listen(box, 'focusin', (e: FocusEvent) => { const i = it.findIndex((l) => l.contains(e.target as Node)); if (i >= 0 && (e.target as Element).matches(':focus-visible')) kit.scrollTo(el.offsetTop + ((el.offsetHeight - innerHeight) * i) / (N - 1)); });
  let at = 0; frame.push(() => { const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; at += (p * (N - 1) - at) * 0.12; look += (((cam?.mouse.x ?? 0.5) - 0.5) * 10 - look) * 0.06; const X = Math.min(innerWidth * 0.3, 470), gap = 640, act = Math.round(gsap.utils.clamp(0, N - 1, at)); box.style.transform = `rotateY(${look.toFixed(2)}deg)`;
    it.forEach((l, i) => { const z = (at - i) * gap, on = z > -3400 && z < 780; l.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; const side = i % 2 ? 1 : -1, near = clamp(1 - Math.abs(z) / 640); l.style.transform = `translate3d(${side * X * (1 - near * 0.32)}px, ${Math.sin(i * 2.4) * 34}px, ${z}px) rotateY(${-side * (34 - near * 24)}deg)`; l.style.opacity = String(clamp((z + 3400) / 1500) * clamp((780 - z) / 420)); l.style.zIndex = String(500 - i); l.classList.toggle('on', i === act); });
    if (act !== now) { now = act; say.forEach((s, i) => s.classList.toggle('on', i === act)); score.tick(); } });
}
/** The turntable. It turns while the song plays, and dragging it moves through the song. */
function deck({ listen, calm }: Kit) {
  const el = $('[data-deck]'), d = $('[data-disc]'); if (!el) return; let a = 0, v = 0, held = false, last = 0, moved = 0; const mine = () => player.cue?.release === el.dataset.deck, ang = (e: PointerEvent) => { const r = d.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI; };
  listen(d, 'pointerdown', (e: PointerEvent) => { held = true; moved = 0; last = ang(e); d.setPointerCapture(e.pointerId); }); listen(d, 'pointermove', (e: PointerEvent) => { if (!held) return; const n = ang(e); let k = n - last; if (k > 180) k -= 360; if (k < -180) k += 360; last = n; a += k; v = k; moved += Math.abs(k); if (mine() && player.state !== 'error') player.seek(player.at + k / 360 / 9); });
  listen(d, 'pointerup', () => { if (held && moved < 4) $('.now [data-play]').click(); held = false; }); listen(d, 'pointercancel', () => (held = false)); listen(d, 'keydown', (e: KeyboardEvent) => { const k = { ArrowRight: 0.05, ArrowLeft: -0.05 }[e.key]; if (k) { e.preventDefault(); player.seek(player.at + k); a += k * 500; } if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); $('.now [data-play]').click(); } });
  frame.push(() => { const on = mine() && player.state === 'playing'; el.classList.toggle('spinning', on || held); if (!held) { const want = on ? 3.3 : 0; v += (want - v) * 0.04; if (!calm || on) a += v; } d.style.setProperty('--a', `${a.toFixed(2)}deg`); if (mine()) d.setAttribute('aria-valuenow', String(Math.round(player.at * 100))); });
  if (!calm) gsap.from(el, { x: -120, rotation: -6, autoAlpha: 0, duration: 1.5, scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
}
/** The screening room. The film is YouTube's own player, muted until the visitor asks for sound. */
function screening({ listen, calm }: Kit) {
  const el = $('[data-screening]'); if (!el) return; const films = JSON.parse(el.dataset.screening!) as { id: string; title: string; ratio: number }[], scr = $('[data-screen]', el), btn = $('[data-screen-sound]', el), label = $('span', btn), picks = $$('[data-film]', el); let cur = 0, loud = false, live = false;
  const say = (f: string) => $<HTMLIFrameElement>('iframe', scr)?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: f, args: '' }), '*');
  const show = (i: number, sound = loud) => { cur = i; live = true; const f = films[i]; loud = sound; scr.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${f.id}?autoplay=1&mute=${sound ? 0 : 1}&loop=1&playlist=${f.id}&rel=0&playsinline=1&enablejsapi=1" title="${f.title.replace(/"/g, '&quot;')}, official video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; picks.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i))); mark(); };
  const mark = () => { label.textContent = loud ? 'Mute the film' : 'Play with sound'; score.duck(loud || player.state === 'playing'); }, stop = () => { live = false; loud = false; scr.innerHTML = `<p>${films[cur].title}</p>`; mark(); };
  listen(btn, 'click', () => { if (!live) return show(cur, true); loud = !loud; if (loud) player.close(); say(loud ? 'unMute' : 'mute'); if (loud) say('playVideo'); mark(); }); picks.forEach((p, i) => listen(p, 'click', () => { player.close(); show(i, true); }));
  const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !live && !calm && !saver) show(cur, false); if (!e.isIntersecting && live) stop(); }, { rootMargin: '10% 0px' }); io.observe(scr); const old = frame; void old; ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onLeave: () => live && stop(), onLeaveBack: () => live && stop() });
  if (!calm) gsap.fromTo(scr, { scale: 0.42, clipPath: 'inset(14% 0% 14% 0%)' }, { scale: 1, clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.screen-track', start: 'top 85%', end: 'top top', scrub: true } });
}
function credits() { const el = $('[data-credits]'); if (el) gsap.fromTo(el, { y: () => innerHeight * 0.25 }, { y: 0, ease: 'none', scrollTrigger: { trigger: '.credits', start: 'top bottom', end: 'bottom bottom', scrub: true } }); }
/** Sleeves lean towards the pointer like something you could pick up. */
function tilt({ fine, listen }: Kit) {
  if (!fine) return; $$('.rel-art, [data-tilt], .deck-sleeve').forEach((h) => { const s = h.querySelector<HTMLElement>('.sleeve')!; gsap.set(s, { transformPerspective: 900 }); const x = gsap.quickTo(s, 'rotationX', { duration: 0.6 }), y = gsap.quickTo(s, 'rotationY', { duration: 0.6 }); listen(h, 'pointermove', (e: PointerEvent) => { const r = h.getBoundingClientRect(); y(((e.clientX - r.left) / r.width - 0.5) * 16); x(-((e.clientY - r.top) / r.height - 0.5) * 16); }); listen(h, 'pointerleave', () => { x(0); y(0); }); });
}
