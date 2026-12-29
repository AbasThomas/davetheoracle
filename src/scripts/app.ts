import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger'; import { SplitText } from 'gsap/SplitText'; import { Flip } from 'gsap/Flip'; import { CustomEase } from 'gsap/CustomEase';
import Lenis from 'lenis';
import { player, stock } from './player';
import * as film from './film';

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, CustomEase); CustomEase.create('soft', '.22,.8,.2,1'); gsap.defaults({ ease: 'soft', duration: 1 }); ScrollTrigger.config({ ignoreMobileResize: true });
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T, $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover: hover) and (pointer: fine)').matches, root = document.documentElement;
let lenis: Lenis | undefined, ctx: gsap.Context | undefined, bin: (() => void)[] = [], covered = false, first = true; const mouse = { x: innerWidth * 0.2, y: innerHeight * 0.3, moved: false };
const listen = <K extends string>(t: EventTarget, e: K, f: (ev: never) => void, o?: AddEventListenerOptions) => { t.addEventListener(e, f as unknown as EventListener, o); bin.push(() => t.removeEventListener(e, f as unknown as EventListener, o)); };

if (!calm) { lenis = new Lenis({ lerp: 0.115, anchors: true }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; if (e.pointerType !== 'touch') mouse.moved = true; }, { passive: true });

/* ---------- moving between pages: the camera turns to the next location ---------- */
/** Going back returns to the same frame of the film, once the page is tall enough to hold it. */
let back = 0; const settle = () => { if (location.hash && !back) return; if (lenis) { lenis.resize(); lenis.scrollTo(back, { immediate: true, force: true }); } else scrollTo(0, back); };
let morph: HTMLElement | null = null; film.boot(calm); if (calm) root.classList.add('calm');
document.addEventListener('click', (e) => { const a = (e.target as Element).closest<HTMLElement>('a[data-morph]'); morph = a && !e.metaKey && !e.ctrlKey ? a.querySelector('.sleeve') : null; }, true);
document.addEventListener('astro:before-preparation', (e) => {
  const ev = e as Event & { loader: () => Promise<void>; to: URL }, load = ev.loader; closeMenu();
  if (calm) return; if (morph && 'startViewTransition' in document) { $$('.sleeve').forEach((s) => (s.style.viewTransitionName = '')); morph.style.setProperty('view-transition-name', 'sleeve'); morph = null; return; }
  $$('.sleeve').forEach((s) => (s.style.viewTransitionName = 'none')); covered = true; lenis?.stop(); ev.loader = async () => { await Promise.all([load(), film.leave()]); };
});
document.addEventListener('astro:before-swap', (e) => { if (root.classList.contains('lite')) (e as unknown as { newDocument: Document }).newDocument.documentElement.classList.add('lite'); film.clear(); ctx?.revert(); bin.forEach((f) => f()); bin = []; });
document.addEventListener('astro:after-swap', () => { root.classList.toggle('calm', calm); root.classList.add('seen', 'awake'); back = Number((history.state as { scrollY?: number } | null)?.scrollY ?? 0); settle(); });
document.addEventListener('astro:page-load', () => { void document.fonts.ready.then(start); });

function start() {
  if (!calm) root.classList.add('js'); ctx = gsap.context(() => {}); lenis?.start(); lenis?.resize(); player.bind(); const enter = covered ? 0.12 : 0; covered = false;
  ctx.add(() => { header(); tones(); type(enter); exposures(enter); rows(); filters(); drift(); film.scenes({ calm, fine, listen: listen as never, bin, scrollTo: (y) => (lenis ? lenis.scrollTo(y) : scrollTo(0, y)) }, enter); });
  chip(); magnets(); find(); film.pictures(); video(); calendar(); years(); tabs(); enquiry(); copies(); first = false;
  requestAnimationFrame(() => { ScrollTrigger.refresh(); if (back) { settle(); back = 0; } }); (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1500)))(() => void player.warm());
}

/* ---------- header and menu ---------- */
function closeMenu() { $('#menu')?.classList.remove('open'); $('#menu')?.setAttribute('inert', ''); $('#menu-btn')?.setAttribute('aria-expanded', 'false'); root.classList.remove('menu-open'); lenis?.start(); }
function header() {
  const top = $('#top'), menu = $('#menu'), btn = $('#menu-btn'), nav = $('.nav'), cur = $<HTMLElement>('.nav [aria-current]'); let last = scrollY;
  const line = (a?: HTMLElement | null) => { nav.style.setProperty('--nw', a ? String(a.offsetWidth) : '0'); if (a) nav.style.setProperty('--nx', `${a.offsetLeft}px`); }; line(cur); $$('.nav a').forEach((a) => { listen(a, 'pointerenter', () => line(a)); listen(a, 'focus', () => line(a)); }); listen(nav, 'pointerleave', () => line(cur));
  const scroll = () => { const y = scrollY; if (Math.abs(y - last) > 6) { top.classList.toggle('hide', y > last && y > innerHeight * 0.7 && !menu.classList.contains('open')); last = y; } }; scroll(); listen(window, 'scroll', scroll, { passive: true });
  $$('li', menu).forEach((l, i) => l.style.setProperty('--i', String(i)));
  const pics = $$<HTMLImageElement>('.menu-pics img', menu), home = pics.find((p) => p.classList.contains('on')), face = (k?: string) => pics.forEach((p) => p.classList.toggle('on', k ? p.dataset.pic === k : p === home)); $$('[data-face]', menu).forEach((a) => { listen(a, 'pointerenter', () => face(a.dataset.face)); listen(a, 'focus', () => face(a.dataset.face)); });
  listen(btn, 'click', () => { pics.forEach((p) => { if (!p.src) p.src = p.dataset.src!; }); if (menu.classList.contains('open')) return closeMenu(); menu.classList.add('open'); menu.removeAttribute('inert'); btn.setAttribute('aria-expanded', 'true'); root.classList.add('menu-open'); lenis?.stop(); });
  listen(document, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Escape' && menu.classList.contains('open')) { closeMenu(); btn.focus(); } });
}

/* ---------- the room changes from dark to light as you walk through ---------- */
function tones() { $$('main [data-theme]').forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 52%', end: 'bottom 52%', onToggle: (t) => { if (t.isActive) root.dataset.tone = s.dataset.theme; } })); }

/* ---------- type ---------- */
function type(wait: number) {
  $$('[data-split]').forEach((el) => { el.classList.add('ready'); if (calm) return; const above = el.getBoundingClientRect().top < innerHeight * 0.95; SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'l', autoSplit: true, onSplit: (s) => gsap.from(s.lines, { yPercent: 125, duration: 1.15, stagger: 0.09, delay: above ? wait + 0.1 : 0, scrollTrigger: { trigger: el, start: 'top 88%', once: true } }) }); });
  $$('[data-words]').forEach((el) => { if (calm) return; const s = SplitText.create(el, { type: 'words', wordsClass: 'w' }); gsap.to(s.words, { opacity: 1, ease: 'none', duration: 0.4, stagger: 0.12, scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } }); });
  if (calm) return; const quiet = '.reel li, .prose > p, .lead, .story-cols > p, .label-news li, .coverage li, .plain li, .rows li, .ways li, .sessions li, .files li, .label-people li, .kit .facts div, .release-text > :not([data-split]), .tools, .paths button, .diary-l > :not([data-split]), .bills li, .house-text > :not([data-split]), .gig-text > *, .chapter p';
  gsap.set(quiet, { autoAlpha: 0, y: 22 }); ScrollTrigger.batch(quiet, { start: 'top 94%', once: true, onEnter: (b) => gsap.to(b, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.055, delay: scrollY < 40 ? wait : 0, overwrite: true, clearProps: 'transform' }) });
}

/* ---------- pictures develop: from dark to exposed ---------- */
function exposures(wait: number) { $$('[data-expose]').forEach((el) => { el.classList.add('ready'); if (calm) return; const above = el.getBoundingClientRect().top < innerHeight; if (getComputedStyle(el.querySelector('.sleeve') ?? el).viewTransitionName === 'sleeve' && !wait && !first) return; const inner = el.firstElementChild!; gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.25, delay: above ? wait : 0, scrollTrigger: { trigger: el, start: 'top 86%', once: true }, clearProps: 'clipPath' }); gsap.fromTo(inner, { scale: 1.16, filter: 'brightness(.35)' }, { scale: 1, filter: 'brightness(1)', duration: 1.7, delay: above ? wait : 0, scrollTrigger: { trigger: el, start: 'top 86%', once: true }, clearProps: 'filter,transform' }); }); }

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
function drift() {
  if (calm) return; $$('[data-drift]').forEach((e) => gsap.fromTo(e, { xPercent: -14 }, { xPercent: 4, ease: 'none', scrollTrigger: { trigger: e, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('[data-slide]').forEach((e) => { const d = +e.dataset.slide!; gsap.fromTo(e, { xPercent: d < 0 ? 4 : -34 }, { xPercent: d < 0 ? -34 : 4, ease: 'none', scrollTrigger: { trigger: e, start: 'top bottom', end: 'bottom top', scrub: 0.4 } }); });
  const fm = $('.foot-mark'); if (fm) { const s = SplitText.create(fm, { type: 'words,chars', mask: 'words', wordsClass: 'wd' }); gsap.from(s.chars, { yPercent: 100, duration: 1.1, stagger: 0.022, scrollTrigger: { trigger: fm, start: 'top 97%', once: true } }); }
  const bars = $$('.years-bar i'); if (bars.length) gsap.from(bars, { scaleY: 0, duration: 1.2, stagger: 0.07, scrollTrigger: { trigger: '.years-bar', start: 'top 80%', once: true } });
}

/* ---------- pointer ---------- */
function chip() { if (!fine) return; const c = $('#chip'), t = $('span', c); gsap.set(c, { autoAlpha: 1 }); const x = gsap.quickTo(c, 'x', { duration: 0.35, ease: 'power3' }), y = gsap.quickTo(c, 'y', { duration: 0.35, ease: 'power3' }); c.classList.remove('on'); listen(document, 'pointermove', (e: PointerEvent) => { x(e.clientX + 16); y(e.clientY + 18); const h = (e.target as Element).closest?.<HTMLElement>('[data-cursor]'); if (h) t.textContent = h.dataset.cursor!; c.classList.toggle('on', !!h && !document.querySelector('dialog[open]')); }, { passive: true }); }
function magnets() { if (!fine || calm) return; $$('[data-magnet]').forEach((b) => { listen(b, 'pointermove', (e: PointerEvent) => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.16, y: (e.clientY - r.top - r.height / 2) * 0.26, duration: 0.5 }); }); listen(b, 'pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,.5)', clearProps: 'transform' })); }); }

/* ---------- find anything ---------- */
function find() {
  const d = $<HTMLDialogElement>('#find'), box = $<HTMLInputElement>('input', d), ul = $('.find-list', d), none = $('.find-none', d), count = $('[data-find-count]', d), S = stock(), esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, '');
  const all = [...S.releases.map((r) => ({ key: plain(`${r.title} ${r.by} ${r.year} ${r.type} ${r.also}`), title: r.title, html: `<li><button class="play" data-play="${esc(JSON.stringify(r.cue))}" aria-label="Play a preview of ${esc(r.cue.title)}"><i class="pp"></i></button><a href="/music/${r.id}"><span class="find-art">${r.art ? `<img src="${r.art}" alt="" onerror="this.remove()">` : ''}</span><b>${esc(r.title)}</b><span>${esc(r.by)}</span><em>${r.type}, ${r.year}</em></a></li>` })), ...S.films.map((f) => ({ key: plain(`${f.title} ${f.kind} ${f.year} film video`), title: f.title, html: `<li><button class="find-row" data-video="${f.id}" data-ratio="${f.ratio}" data-title="${esc(f.title)}"><b>${esc(f.title)}</b><span>Watch</span><em>${f.kind}, ${f.year}</em></button></li>` })), ...S.pages.map(([n, u]) => ({ key: plain(`${n} page`), title: n, html: `<li><a class="find-row" href="${u}"><b>${n}</b><span>Go to page</span><em>Page</em></a></li>` }))];
  const draw = () => { const w = plain(box.value).split(' ').filter(Boolean), hit = w.length ? all.filter((x) => w.every((k) => x.key.includes(k))).sort((p, q) => Number(plain(q.title).startsWith(w[0])) - Number(plain(p.title).startsWith(w[0]))) : all.slice(0, 8); ul.innerHTML = hit.map((x) => x.html).join(''); none.hidden = hit.length > 0; count.textContent = w.length ? `${hit.length} found` : 'Latest releases'; player.mark(); if (!calm) gsap.from($$('li', ul).slice(0, 12), { autoAlpha: 0, y: 14, duration: 0.4, stagger: 0.025, clearProps: 'all' }); };
  const open = () => { if (d.open) return; closeMenu(); box.value = ''; draw(); d.showModal(); box.focus(); lenis?.stop(); }, shut = () => { if (d.open) d.close(); };
  $$('[data-find]').forEach((b) => listen(b, 'click', open)); listen($('[data-find-shut]', d), 'click', shut); listen(box, 'input', draw); listen(d, 'close', () => lenis?.start()); listen(d, 'click', (e: MouseEvent) => { const t = e.target as Element; if (t === d || t.closest('a') || t.closest('[data-video]')) shut(); }, { capture: true });
  listen(d, 'keydown', (e: KeyboardEvent) => { const f = [box, ...$$('.find-list a, .find-list .find-row', d)], i = f.indexOf(document.activeElement as HTMLInputElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); f[(i + (e.key === 'ArrowDown' ? 1 : -1) + f.length) % f.length].focus(); } if (e.key === 'Enter' && document.activeElement === box) f[1]?.click(); });
  listen(document, 'keydown', (e: KeyboardEvent) => { const typing = /INPUT|TEXTAREA/.test((e.target as Element).tagName); if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); open(); } });
}

/* ---------- video ---------- */
function video() {
  const d = $<HTMLDialogElement>('#theatre'), scr = $('.theatre-screen', d); let back: HTMLElement | null = null; const shut = () => { if (!d.open) return; gsap.to(d, { autoAlpha: 0, duration: calm ? 0 : 0.35, onComplete: () => { d.close(); gsap.set(d, { clearProps: 'all' }); } }); };
  listen(document, 'click', (e: MouseEvent) => { const c = (e.target as Element).closest<HTMLElement>('[data-embed]'); if (!c) return; back = c; $('b', d).textContent = c.dataset.title ?? ''; d.classList.add('music'); scr.innerHTML = `<iframe src="${c.dataset.embed!.replace('https://music.apple.com', 'https://embed.music.apple.com')}?theme=dark" title="Official cover and player, Apple Music" allow="autoplay *; encrypted-media *; fullscreen *"></iframe>`; d.showModal(); $('[data-shut]', d).focus(); lenis?.stop(); if (!calm) gsap.fromTo($('.theatre-in', d), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.7, clearProps: 'all' }); });
  listen(document, 'click', (e: MouseEvent) => { const p = (e.target as Element).closest<HTMLElement>('[data-photo]'); if (!p) return; back = p; d.classList.remove('music'); d.classList.add('photo'); $('b', d).textContent = p.dataset.title ?? ''; const im = new Image(); im.alt = p.getAttribute('aria-label')!.replace('View photograph: ', ''); im.src = p.dataset.photo!; scr.replaceChildren(im); d.showModal(); $('[data-shut]', d).focus(); lenis?.stop(); if (!calm) gsap.fromTo(scr, { clipPath: 'ellipse(60% 0% at 50% 50%)' }, { clipPath: 'ellipse(75% 75% at 50% 50%)', duration: 1, clearProps: 'clipPath' }); });
  listen(document, 'click', (e: MouseEvent) => { const b = (e.target as Element).closest<HTMLElement>('[data-video]'); if (!b) return; back = b; d.classList.remove('music'); player.close(); d.style.setProperty('--r', b.dataset.ratio ?? '1.778'); $('b', d).textContent = b.dataset.title ?? ''; scr.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.video!)}?autoplay=1&rel=0&playsinline=1" title="${(b.dataset.title ?? 'Video').replace(/"/g, '&quot;')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`; d.showModal(); $('[data-shut]', d).focus(); lenis?.stop(); if (!calm) { gsap.fromTo(d, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }); gsap.fromTo(scr, { clipPath: 'ellipse(60% 0% at 50% 50%)' }, { clipPath: 'ellipse(75% 75% at 50% 50%)', duration: 0.95, clearProps: 'clipPath' }); } });
  listen($('[data-shut]', d), 'click', shut); listen(d, 'cancel', (e: Event) => { e.preventDefault(); shut(); }); listen(d, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); shut(); } }); listen(d, 'click', (e: MouseEvent) => { if (e.target === d || (e.target as Element).classList.contains('theatre-in')) shut(); }); listen(d, 'close', () => { scr.innerHTML = ''; d.classList.remove('photo'); lenis?.start(); back?.focus({ preventScroll: true }); });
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
