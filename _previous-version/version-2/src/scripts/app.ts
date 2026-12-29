import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger'; import { SplitText } from 'gsap/SplitText'; import { Flip } from 'gsap/Flip'; import { Draggable } from 'gsap/Draggable'; import { InertiaPlugin } from 'gsap/InertiaPlugin'; import { CustomEase } from 'gsap/CustomEase';
import Lenis from 'lenis';
import { player, irises } from './player';
import { Portrait } from './portrait';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, Draggable, InertiaPlugin, CustomEase); CustomEase.create('soft', '.22,.8,.2,1'); gsap.defaults({ ease: 'soft', duration: 1 }); ScrollTrigger.config({ ignoreMobileResize: true });
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T, $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches, root = document.documentElement;
let lenis: Lenis | undefined, ctx: gsap.Context | undefined, bin: (() => void)[] = [], covered = false, first = true; const mouse = { x: innerWidth * 0.2, y: innerHeight * 0.3, moved: false };
const listen = <K extends string>(t: EventTarget, e: K, f: (ev: never) => void, o?: AddEventListenerOptions) => { t.addEventListener(e, f as unknown as EventListener, o); bin.push(() => t.removeEventListener(e, f as unknown as EventListener, o)); };

if (!calm) { lenis = new Lenis({ lerp: 0.115, anchors: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; if (e.pointerType !== 'touch') mouse.moved = true; }, { passive: true });

/* ---------- moving between pages: the lights go down, the name of the next room, the lights come up ---------- */
const names: Record<string, string> = { '/': 'Dave The Oracle', '/music': 'Music', '/shows': 'Shows', '/label': 'Label', '/about': 'About', '/media': 'Media', '/press': 'Press', '/contact': 'Contact' };
let morph: HTMLElement | null = null;
document.addEventListener('click', (e) => { const a = (e.target as Element).closest<HTMLElement>('a[data-morph]'); morph = a && !e.metaKey && !e.ctrlKey ? a.querySelector('.sleeve') : null; }, true);
document.addEventListener('astro:before-preparation', (e) => {
  const ev = e as Event & { loader: () => Promise<void>; to: URL }, load = ev.loader; closeMenu();
  if (calm) return; if (morph && 'startViewTransition' in document) { $$('.sleeve').forEach((s) => (s.style.viewTransitionName = '')); morph.style.setProperty('view-transition-name', 'sleeve'); morph = null; return; }
  $$('.sleeve').forEach((s) => (s.style.viewTransitionName = 'none')); const c = $('#curtain'), p = $('p', c), path = ev.to.pathname.replace(/\/$/, '') || '/'; p.innerHTML = '<span></span>'; p.firstElementChild!.textContent = names[path] ?? (path.startsWith('/music') ? 'Music' : ''); covered = true; lenis?.stop();
  const cover = new Promise<void>((ok) => { gsap.killTweensOf([c, p.firstElementChild]); gsap.timeline({ onComplete: ok }).set(c, { visibility: 'visible' }).fromTo(c, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.62 }).fromTo(p.firstElementChild, { yPercent: 105 }, { yPercent: 0, duration: 0.6 }, 0.16); });
  ev.loader = async () => { await Promise.all([load(), cover]); };
});
document.addEventListener('astro:before-swap', () => { ctx?.revert(); bin.forEach((f) => f()); bin = []; });
document.addEventListener('astro:after-swap', () => { lenis?.scrollTo(scrollY, { immediate: true, force: true }); });
document.addEventListener('astro:page-load', () => { void document.fonts.ready.then(start); });

function start() {
  if (!calm) root.classList.add('js'); ctx = gsap.context(() => {}); lenis?.start(); lenis?.resize(); player.bind(); const enter = covered ? 0.35 : 0;
  if (covered) { covered = false; const c = $('#curtain'); gsap.timeline().to($('p span', c), { yPercent: -105, duration: 0.5 }, 0.12).to(c, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.7 }, 0.2).set(c, { visibility: 'hidden', clipPath: 'inset(100% 0% 0% 0%)' }); }
  ctx.add(() => { header(); tones(); type(enter); exposures(enter); portraits(enter); rows(); filters(); strip(); drift(); fits(); }); bin.push(irises(document, calm));
  chip(); magnets(); video(); calendar(); years(); tabs(); enquiry(); copies(); first = false;
  requestAnimationFrame(() => ScrollTrigger.refresh()); (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500)))(() => void player.warm());
}

/* ---------- header and menu ---------- */
function closeMenu() { $('#menu')?.classList.remove('open'); $('#menu')?.setAttribute('inert', ''); $('#menu-btn')?.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open'); lenis?.start(); }
function header() {
  const top = $('#top'), menu = $('#menu'), btn = $('#menu-btn'), nav = $('.nav'), cur = $<HTMLElement>('.nav [aria-current]'); let last = scrollY;
  const line = (a?: HTMLElement | null) => { nav.style.setProperty('--nw', a ? String(a.offsetWidth) : '0'); if (a) nav.style.setProperty('--nx', `${a.offsetLeft}px`); }; line(cur); $$('.nav a').forEach((a) => { listen(a, 'pointerenter', () => line(a)); listen(a, 'focus', () => line(a)); }); listen(nav, 'pointerleave', () => line(cur));
  const scroll = () => { const y = scrollY; top.classList.toggle('solid', y > innerHeight * (document.body.dataset.page === 'home' ? 0.6 : 0.06)); if (Math.abs(y - last) > 6) { top.classList.toggle('hide', y > last && y > innerHeight * 0.7 && !menu.classList.contains('open')); last = y; } }; scroll(); listen(window, 'scroll', scroll, { passive: true });
  $$('li', menu).forEach((l, i) => l.style.setProperty('--i', String(i)));
  listen(btn, 'click', () => { if (menu.classList.contains('open')) return closeMenu(); menu.classList.add('open'); menu.removeAttribute('inert'); btn.setAttribute('aria-expanded', 'true'); root.classList.add('menu-open'); lenis?.stop(); });
  listen(document, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Escape' && menu.classList.contains('open')) { closeMenu(); btn.focus(); } });
}

/* ---------- the room changes from dark to light as you walk through ---------- */
function tones() { $$('main [data-theme]').forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 52%', end: 'bottom 52%', onToggle: (t) => { if (t.isActive) root.dataset.tone = s.dataset.theme; } })); }

/* ---------- type ---------- */
function type(wait: number) {
  $$('[data-split]').forEach((el) => { el.classList.add('ready'); if (calm) return; const above = el.getBoundingClientRect().top < innerHeight * 0.95; SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'l', autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 125, duration: 1.15, stagger: 0.09, delay: above ? wait + 0.1 : 0, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }) }); });
  $$('[data-words]').forEach((el) => { if (calm) return; const s = SplitText.create(el, { type: 'words', wordsClass: 'w' }); gsap.to(s.words, { opacity: 1, ease: 'none', duration: 0.4, stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } }); });
  if (calm) return; const quiet = '.latest-text > :not([data-split]), .live-r > *, .imprint-text > :not([data-split]), .prose > p, .lead, .story-cols > p, .label-news li, .coverage li, .plain li, .rows li, .ways li, .sessions li, .files li, .label-people li, .kit .facts div, .release-text > :not([data-split]), .tools, .label-intro .body, .paths button, .diary-l > :not([data-split]), .bills li';
  gsap.set(quiet, { autoAlpha: 0, y: 22 }); ScrollTrigger.batch(quiet, { start: 'top 94%', once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.055, delay: scrollY < 40 ? wait : 0, overwrite: true, clearProps: 'transform' }) });
}

/* ---------- pictures develop: from dark to exposed ---------- */
function exposures(wait: number) { $$('[data-expose]').forEach((el) => { el.classList.add('ready'); if (calm) return; const above = el.getBoundingClientRect().top < innerHeight; if (el.querySelector('canvas[data-portrait]') || getComputedStyle(el.querySelector('.sleeve') ?? el).viewTransitionName === 'sleeve' && !wait && !first) return; const inner = el.firstElementChild!; gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.25, delay: above ? wait : 0, scrollTrigger: { trigger: el, start: 'top 86%', once: true }, clearProps: 'clipPath' }); gsap.fromTo(inner, { scale: 1.16, filter: 'brightness(.35)' }, { scale: 1, filter: 'brightness(1)', duration: 1.7, delay: above ? wait : 0, scrollTrigger: { trigger: el, start: 'top 86%', once: true }, clearProps: 'filter,transform' }); }); }

/* ---------- the portrait ---------- */
function portraits(wait: number) {
  $$<HTMLCanvasElement>('[data-portrait]').forEach((c) => {
    const hero = !!c.closest('.hero'); let p: Portrait;
    const follow = () => { if (!mouse.moved || calm) { const t = performance.now() / 1000; return calm ? { x: 0.24, y: 0.74 } : { x: 0.5 + Math.cos(t * 0.32 + 2.6) * 0.34, y: 0.7 + Math.sin(t * 0.47) * 0.12 }; } const r = c.getBoundingClientRect(); return { x: (mouse.x - r.left) / r.width, y: 1 - (mouse.y - r.top) / r.height }; };
    try { p = new Portrait(c, follow); } catch { c.remove(); $$('[data-late], [data-name]').forEach((x) => x.classList.add('ready')); return; } bin.push(() => p.destroy());
    const wide = innerWidth / innerHeight > 1, base = hero ? (wide ? 1.03 : 1.02) : Number(c.dataset.zoom ?? 1); p.view.zoom = base; p.view.shift = hero && wide ? -0.13 : 0; c.classList.add('on');
    if (calm) { p.view.expo = 1; void p.load(c.dataset.src); $$('[data-late], [data-name]').forEach((x) => x.classList.add('ready')); return; }
    void p.load(c.dataset.src).then(() => {
      gsap.to(p.view, { expo: 1, duration: 2.4, delay: wait + 0.1, ease: 'power2.inOut' }); gsap.fromTo(p.view, { zoom: base * 1.12 }, { zoom: base, duration: 3, delay: wait });
    });
    if (!hero) return; const name = $('[data-name]'), late = $$('[data-late]'); name.classList.add('ready'); late.forEach((l) => l.classList.add('ready')); const s = SplitText.create(name, { type: 'words,chars', charsClass: 'ch', mask: 'words' });
    gsap.from(s.chars, { yPercent: 104, duration: 1.3, stagger: 0.028, delay: wait + 0.75 }); gsap.from(late, { autoAlpha: 0, y: 16, duration: 1, stagger: 0.09, delay: wait + 1.35 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true } }), m = parseFloat(getComputedStyle(root).getPropertyValue('--m')) || innerWidth * 0.034;
    tl.to('.hero-text', { yPercent: -46, autoAlpha: 0, ease: 'none', duration: 0.5 }, 0).fromTo('.hero-frame', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: () => (innerWidth > 900 ? 'inset(12% 30% 12% 30%)' : 'inset(14% 12% 14% 12%)'), ease: 'none', duration: 1 }, 0).to(p.view, { shift: 0, ease: 'none', duration: 1 }, 0); void m;
  });
}

/* ---------- lists that show their artwork ---------- */
function rows() {
  if (!fine || calm) return; $$('.featured').forEach((sec) => {
    const peek = $('.peek', sec), art = new Map($$('.sleeve', peek).map((s) => [s.dataset.sleeve, s])); if (!peek) return; const x = gsap.quickTo(peek, 'x', { duration: 0.7, ease: 'power3' }), y = gsap.quickTo(peek, 'y', { duration: 0.7, ease: 'power3' }), rot = gsap.quickTo(peek, 'rotation', { duration: 0.9, ease: 'power3' }); let px = mouse.x, z = 1, now = '';
    listen($('[data-rows]', sec), 'pointermove', (e: PointerEvent) => { const w = peek.offsetWidth; x(Math.min(innerWidth - w - 20, e.clientX + 34)); y(Math.max(10, Math.min(innerHeight - w - 10, e.clientY - w * 0.5))); rot(gsap.utils.clamp(-7, 7, (e.clientX - px) * 0.55)); px = e.clientX; });
    $$('[data-rows] a', sec).forEach((a) => listen(a, 'pointerenter', () => { const s = art.get(a.dataset.row); if (!s) return void gsap.to(peek, { autoAlpha: 0, duration: 0.3 }); if (now === a.dataset.row) return void gsap.to(peek, { autoAlpha: 1, duration: 0.3 }); now = a.dataset.row!; gsap.to(peek, { autoAlpha: 1, duration: 0.35 }); gsap.fromTo(s, { zIndex: ++z, clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, overwrite: true }); }));
    listen($('[data-rows]', sec), 'pointerleave', () => { now = ''; gsap.to(peek, { autoAlpha: 0, duration: 0.35 }); rot(0); });
  });
}
function filters() {
  const shelf = $('#shelf'), f = $('[data-filter]'), l = $('[data-layout]'); if (!shelf) return; const items = $$('.rel', shelf);
  const run = (change: () => void) => { if (calm) return void (change(), ScrollTrigger.refresh()); const st = Flip.getState(items); change(); Flip.from(st, { duration: 0.8, ease: 'soft', absolute: true, stagger: 0.012, onEnter: (e) => gsap.fromTo(e, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 0.6 }), onLeave: (e) => gsap.to(e, { autoAlpha: 0, scale: 0.94, duration: 0.35 }), onComplete: () => { gsap.set(items, { clearProps: 'opacity,visibility,scale' }); ScrollTrigger.refresh(); } }); };
  const press = (g: Element, b: Element) => $$('button', g).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (f) listen(f, 'click', (e: MouseEvent) => { const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; press(f, b); run(() => items.forEach((i) => i.classList.toggle('off', b.dataset.k !== 'all' && i.dataset.kind !== b.dataset.k))); });
  if (l) listen(l, 'click', (e: MouseEvent) => { const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; press(l, b); run(() => (shelf.dataset.view = b.dataset.k)); });
  if (calm) return; items.forEach((i, n) => gsap.from(i, { autoAlpha: 0, y: 46, duration: 1, delay: (n % 4) * 0.07, scrollTrigger: { trigger: i, start: 'top 98%', once: true }, clearProps: 'all' }));
}
function strip() {
  const s = $('[data-strip]'), inner = s && $('.strip-in', s); if (!s) return; const min = () => Math.min(0, s.clientWidth - inner.scrollWidth); let dragged = false;
  const [d] = Draggable.create(inner, { type: 'x', inertia: true, bounds: { minX: min(), maxX: 0 }, edgeResistance: 0.82, allowNativeTouchScrolling: true, dragClickables: true, onDragStart: () => { dragged = true; }, onDragEnd: () => setTimeout(() => (dragged = false), 60) });
  listen(window, 'resize', () => d.applyBounds({ minX: min(), maxX: 0 })); listen(s, 'click', (e: MouseEvent) => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, { capture: true });
  listen(s, 'focusin', (e: FocusEvent) => { const t = (e.target as HTMLElement).closest<HTMLElement>('.tile'); if (t?.matches(':focus-visible') || t?.querySelector(':focus-visible')) { s.scrollLeft = 0; gsap.to(inner, { x: Math.max(min(), -t.offsetLeft + 40), duration: 0.6, onUpdate: () => void d.update() }); } });
  if (!calm) gsap.from(inner, { x: () => innerWidth * 0.35, duration: 1.6, scrollTrigger: { trigger: s, start: 'top 85%', once: true }, onComplete: () => void d.update() });
}
function drift() {
  if (calm) return; $$('[data-drift]').forEach((e) => gsap.fromTo(e, { xPercent: -14 }, { xPercent: 4, ease: 'none', scrollTrigger: { trigger: e, start: 'top bottom', end: 'bottom top', scrub: true } }));
  const mark = $('[data-mark]'); if (mark) { const s = SplitText.create(mark, { type: 'chars', charsClass: 'ch' }); gsap.from(s.chars, { yPercent: 110, duration: 1.5, stagger: 0.09, delay: 0.15 }); s.chars.forEach((c, i) => gsap.to(c, { yPercent: [-10, -26, -42][i] ?? 0, ease: 'none', scrollTrigger: { trigger: mark, start: 'top top', end: 'bottom top', scrub: true } })); }
  const fm = $('.foot-mark'); if (fm) { const s = SplitText.create(fm, { type: 'words,chars', mask: 'words' }); gsap.from(s.chars, { yPercent: 100, duration: 1.1, stagger: 0.022, scrollTrigger: { trigger: fm, start: 'top 97%', once: true } }); }
  const bars = $$('.years-bar i'); if (bars.length) gsap.from(bars, { scaleY: 0, duration: 1.2, stagger: 0.07, scrollTrigger: { trigger: '.years-bar', start: 'top 80%', once: true } });
}
/** Set a line of type to exactly the width it has. */
function fits() { const run = () => $$('[data-fit]').forEach((e) => { const w = e.parentElement!.clientWidth - parseFloat(getComputedStyle(e.parentElement!).paddingLeft) * 2 - (e.dataset.mark !== undefined ? innerWidth * 0.075 : 0), r = document.createRange(); r.selectNodeContents(e); const cur = parseFloat(getComputedStyle(e).fontSize), now = r.getBoundingClientRect().width; if (now) e.style.fontSize = `${((cur * w) / now) * 0.985}px`; }); run(); listen(window, 'resize', run); }

/* ---------- pointer ---------- */
function chip() { if (!fine) return; const c = $('#chip'), t = $('span', c); gsap.set(c, { autoAlpha: 1 }); const x = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), y = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' }); c.classList.remove('on'); listen(document, 'pointermove', (e: PointerEvent) => { x(e.clientX + 16); y(e.clientY + 18); const h = (e.target as Element).closest?.<HTMLElement>('[data-cursor]'); if (h) t.textContent = h.dataset.cursor!; c.classList.toggle('on', !!h && !document.querySelector('dialog[open]')); }, { passive: true }); }
function magnets() { if (!fine || calm) return; $$('[data-magnet]').forEach((b) => { listen(b, 'pointermove', (e: PointerEvent) => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.16, y: (e.clientY - r.top - r.height / 2) * 0.26, duration: 0.5 }); }); listen(b, 'pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,.5)', clearProps: 'transform' })); }); }

/* ---------- video ---------- */
function video() {
  const d = $<HTMLDialogElement>('#theatre'), scr = $('.theatre-screen', d); let back: HTMLElement | null = null; const shut = () => { if (!d.open) return; gsap.to(d, { autoAlpha: 0, duration: calm ? 0 : 0.35, onComplete: () => { d.close(); gsap.set(d, { clearProps: 'all' }); } }); };
  listen(document, 'click', (e: MouseEvent) => { const b = (e.target as Element).closest<HTMLElement>('[data-video]'); if (!b) return; back = b; player.close(); d.style.setProperty('--r', b.dataset.ratio ?? '1.778'); $('b', d).textContent = b.dataset.title ?? ''; scr.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.video!)}?autoplay=1&rel=0&playsinline=1" title="${(b.dataset.title ?? 'Video').replace(/"/g, '&quot;')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; d.showModal(); $('[data-shut]', d).focus(); lenis?.stop(); if (!calm) { gsap.fromTo(d, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }); gsap.fromTo(scr, { clipPath: 'inset(46% 0% 46% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, clearProps: 'clipPath' }); } });
  listen($('[data-shut]', d), 'click', shut); listen(d, 'cancel', (e: Event) => { e.preventDefault(); shut(); }); listen(d, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); shut(); } }); listen(d, 'click', (e: MouseEvent) => { if (e.target === d || (e.target as Element).classList.contains('theatre-in')) shut(); }); listen(d, 'close', () => { scr.innerHTML = ''; lenis?.start(); back?.focus({ preventScroll: true }); });
}

/* ---------- pick a date ---------- */
function calendar() {
  const c = $('#cal'); if (!c) return; const now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), booked = new Set<string>(JSON.parse(c.dataset.booked!)), grid = $('.cal-grid', c), title = $('.cal-top p', c), [back, next] = $$<HTMLButtonElement>('.cal-top button', c); let off = now.getDate() > 24 ? 1 : 0;
  const draw = (dir = 0) => { const m = new Date(Date.UTC(now.getFullYear(), now.getMonth() + off, 1)), y = m.getUTCFullYear(), mo = m.getUTCMonth(), lead = (m.getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate(); title.textContent = m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }); back.disabled = off <= 0; next.disabled = off >= 17;
    grid.innerHTML = '<span aria-hidden="true"></span>'.repeat(lead) + Array.from({ length: n }, (_, i) => { const iso = `${y}-${String(mo + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`, t = Date.UTC(y, mo, i + 1); return booked.has(iso) ? `<span class="taken">${i + 1}</span>` : t <= today ? `<span>${i + 1}</span>` : `<a href="/contact?for=shows&date=${iso}" aria-label="Enquire about ${new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}">${i + 1}<em>Enquire</em></a>`; }).join('') + '<span aria-hidden="true"></span>'.repeat((7 - ((lead + n) % 7)) % 7); if (dir && !calm) gsap.from(grid.children, { autoAlpha: 0, x: 26 * dir, duration: 0.5, stagger: 0.008, clearProps: 'all' }); };
  listen(back, 'click', () => { off--; draw(-1); }); listen(next, 'click', () => { off++; draw(1); }); draw();
}
const arrows = (list: HTMLElement[], pick: (i: number) => void) => (e: KeyboardEvent) => { const i = list.indexOf(document.activeElement as HTMLElement), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (i < 0 || !d) return; e.preventDefault(); const n = (i + d + list.length) % list.length; pick(n); list[n].focus(); };
function years() { const w = $('[data-years]'); if (!w) return; const t = $$('[role=tab]', w), p = $$('[role=tabpanel]', w); let cur = t.length - 1; const pick = (i: number) => { if (i === cur) return; const dir = i > cur ? 1 : -1; cur = i; t.forEach((x, k) => { x.setAttribute('aria-selected', String(k === i)); x.tabIndex = k === i ? 0 : -1; }); p.forEach((x, k) => (x.hidden = k !== i)); if (!calm) gsap.from(p[i].children, { x: 34 * dir, autoAlpha: 0, duration: 0.6, stagger: 0.07 }); }; t.forEach((x, i) => { listen(x, 'click', () => pick(i)); if (fine) listen(x, 'pointerenter', () => pick(i)); }); listen(w, 'keydown', arrows(t, pick)); }
function tabs() { const g = $('[data-tabs]'); if (!g) return; const t = $$('[role=tab]', g), pick = (i: number) => { t.forEach((x, k) => { x.setAttribute('aria-selected', String(k === i)); x.tabIndex = k === i ? 0 : -1; const p = document.getElementById(x.getAttribute('aria-controls')!)!; p.hidden = k !== i; if (k === i && !calm) gsap.from(p.children, { autoAlpha: 0, y: 14, duration: 0.6, stagger: 0.06 }); }); ScrollTrigger.refresh(); }; t.forEach((x, i) => listen(x, 'click', () => pick(i))); listen(g, 'keydown', arrows(t, pick)); }
const said = (b: HTMLElement, ok: boolean) => { const s = $('span', b) ?? b, was = b.dataset.was ?? s.textContent!; b.dataset.was = was; s.textContent = ok ? 'Copied' : 'Press Ctrl and C'; setTimeout(() => (s.textContent = was), 1800); };
const copy = async (b: HTMLElement, t: string) => { try { await navigator.clipboard.writeText(t); said(b, true); } catch { said(b, false); } };
function copies() { const b = $('[data-copy]'); if (b) listen(b, 'click', () => void copy(b, $('.kit-bio [role=tabpanel]:not([hidden])').innerText)); }

/* ---------- enquiries ---------- */
interface Path { id: string; name: string; email: string; subject: string; ask: string[] }
function enquiry() {
  const form = $<HTMLFormElement>('#enquiry'); if (!form) return; const t = $$('.paths [role=tab]'), paths = t.map((x) => JSON.parse(x.dataset.path!) as Path), box = $('.fields', form), note = $('.form-note', form), mail = $<HTMLAnchorElement>('[data-mail]', form), q = new URLSearchParams(location.search), kept: Record<string, string> = { 'Event date': /^\d{4}-\d{2}-\d{2}$/.test(q.get('date') ?? '') ? q.get('date')! : '' }; let cur = 0;
  const field = (n: string) => { const type = /date|deadline/i.test(n) ? 'date' : n === 'Email' ? 'email' : 'text'; return `<label class="field"><span>${n}</span><input name="${n}" type="${type}" value="${(kept[n] ?? '').replace(/"/g, '&quot;')}" ${n === 'Name' ? 'autocomplete="name" required' : n === 'Email' ? 'autocomplete="email" required' : ''}></label>`; };
  const pick = (i: number, quiet = false) => { $$<HTMLInputElement>('input', box).forEach((f) => (kept[f.name] = f.value)); cur = i; const p = paths[i]; t.forEach((x, k) => { x.setAttribute('aria-selected', String(k === i)); x.tabIndex = k === i ? 0 : -1; }); form.setAttribute('aria-labelledby', t[i].id); box.innerHTML = ['Name', 'Email', ...p.ask].map(field).join(''); mail.textContent = p.email; mail.href = `mailto:${p.email}`; note.textContent = ''; if (!quiet) { history.replaceState(history.state, '', `?for=${p.id}`); if (!calm) gsap.from(box.children, { autoAlpha: 0, y: 18, duration: 0.6, stagger: 0.05 }); } };
  t.forEach((x, i) => listen(x, 'click', () => pick(i))); listen($('.paths'), 'keydown', arrows(t, (i) => pick(i))); pick(Math.max(0, paths.findIndex((p) => p.id === q.get('for'))), true);
  listen(form, 'submit', (e: SubmitEvent) => { e.preventDefault(); const f = $$<HTMLInputElement>('input, textarea', form), bad = f.filter((x) => !x.checkValidity()); f.forEach((x) => { const b = bad.includes(x); x.parentElement!.classList.toggle('bad', b); x.setAttribute('aria-invalid', String(b)); }); note.classList.remove('ok'); if (bad.length) { const need = bad.map((b) => b.name === 'Email' ? 'a valid email address' : b.name === 'Name' ? 'your name' : 'a message'); note.textContent = `Add ${need.length > 1 ? `${need.slice(0, -1).join(', ')} and ${need.at(-1)}` : need[0]} to continue.`; bad[0].focus(); return; }
    const p = paths[cur], v = (n: string) => f.find((x) => x.name === n)?.value.trim() ?? '', lead = v(p.ask[0]), body = [v('Message'), '', ...['Name', 'Email', ...p.ask].filter(v).map((n) => `${n}: ${v(n)}`)].join('\r\n'); note.classList.add('ok'); note.textContent = 'Your email app should open with the message ready to send.'; location.href = `mailto:${p.email}?subject=${encodeURIComponent(p.subject + (lead ? `: ${lead}` : ''))}&body=${encodeURIComponent(body)}`; });
  listen(form, 'input', (e: Event) => (e.target as Element).parentElement!.classList.remove('bad')); const cb = $('[data-copy-mail]', form); listen(cb, 'click', () => void copy(cb, paths[cur].email));
}
