import { irisPaths, type Form, type Ring } from '../lib/iris';

export interface Cue { id: number; title: string; by: string; release: string; shape: string; apple: string }
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;

/** Plays Apple's 30-second previews. It lives outside the pages, so music carries on while you move around the site. */
class Player {
  cue?: Cue; state: 'idle' | 'loading' | 'playing' | 'paused' | 'error' = 'idle'; level = 0; onState: () => void = () => {};
  private audio = new Audio(); private urls = new Map<number, string>(); private lookup?: Promise<void>; private ctx?: AudioContext; private an?: AnalyserNode; private bins = new Uint8Array(64); private ticket = 0; private bars: HTMLElement[] = []; private bound = false;
  constructor() {
    this.audio.crossOrigin = 'anonymous'; this.audio.preload = 'none'; const on = (e: string, f: () => void) => this.audio.addEventListener(e, f);
    on('playing', () => this.set('playing')); on('pause', () => { if (this.state === 'playing') this.set('paused'); }); on('ended', () => this.set('paused')); on('error', () => { if (this.cue && this.audio.src) this.set('error'); });
    let last = performance.now(); const loop = (t: number) => { requestAnimationFrame(loop); this.tick(Math.min(0.1, (t - last) / 1000)); last = t; }; requestAnimationFrame(loop);
  }
  /** One request to Apple's public catalogue gives every preview address, so none are stored here to go out of date. */
  warm() {
    return (this.lookup ??= (async () => {
      const u = 'https://itunes.apple.com/lookup?id=1561152745&entity=song&limit=200&country=ng', keep = (j: { results: { trackId?: number; previewUrl?: string }[] }) => j.results.forEach((r) => r.trackId && r.previewUrl && this.urls.set(r.trackId, r.previewUrl));
      try { keep(await (await fetch(u)).json()); } catch { await new Promise<void>((ok) => { const s = document.createElement('script'), end = () => { s.remove(); ok(); }; (window as unknown as Record<string, unknown>).dtoLookup = (j: Parameters<typeof keep>[0]) => { keep(j); end(); }; s.src = `${u}&callback=dtoLookup`; s.onerror = end; document.head.append(s); setTimeout(end, 8000); }); }
      if (!this.urls.size) this.lookup = undefined;
    })());
  }
  async play(c: Cue) {
    this.wire(); if (this.cue?.id === c.id && this.state === 'paused' && this.audio.src) return void this.audio.play().catch(() => this.set('error'));
    const mine = ++this.ticket; this.cue = c; this.audio.pause(); this.set('loading'); if (!this.urls.has(c.id)) await this.warm(); if (mine !== this.ticket) return; const u = this.urls.get(c.id); if (!u) return this.set('error');
    this.audio.src = u; try { await this.audio.play(); } catch { if (mine === this.ticket && this.state === 'loading') this.set(this.audio.error ? 'error' : 'paused'); }
  }
  toggle(c = this.cue) { if (!c) return; if (c.id === this.cue?.id && (this.state === 'playing' || this.state === 'loading')) { this.ticket++; this.audio.pause(); this.set('paused'); } else void this.play(c); }
  close() { this.ticket++; this.audio.pause(); this.state = 'idle'; this.onState(); $('#player').hidden = true; document.body.classList.remove('playing'); this.mark(); }
  get at() { return this.audio.duration ? this.audio.currentTime / this.audio.duration : 0; } seek(p: number) { if (this.audio.duration) this.audio.currentTime = Math.max(0, Math.min(0.99, p)) * this.audio.duration; }
  private wire() { try { this.ctx ??= new AudioContext(); if (this.ctx.state === 'suspended') void this.ctx.resume(); if (!this.an) { this.an = this.ctx.createAnalyser(); this.an.fftSize = 128; this.an.smoothingTimeConstant = 0.6; this.ctx.createMediaElementSource(this.audio).connect(this.an); this.an.connect(this.ctx.destination); } } catch { /* plays without moving the artwork */ } }
  private set(s: Player['state']) {
    this.state = s; this.onState(); const el = $('#player'), c = this.cue; if (!c || s === 'idle') return;
    if (el.dataset.id !== String(c.id)) { el.dataset.id = String(c.id); $('b', el).textContent = c.title; $<HTMLAnchorElement>('.player-title', el).href = `/music/${c.release}`; $<HTMLAnchorElement>('.player-full', el).href = c.apple; $('.wave', el).innerHTML = [...c.shape].map((d) => `<i style="--v:${(+d / 9).toFixed(2)}"></i>`).join(''); this.bars = [...el.querySelectorAll<HTMLElement>('.wave i')]; }
    $('.player-title span', el).textContent = s === 'error' ? 'The preview didn’t load. Try the full song.' : s === 'loading' ? 'Loading preview' : c.by; el.hidden = false; document.body.classList.add('playing'); this.mark();
  }
  /** Keep every play button on the page in step with what is playing. */
  mark() {
    const on = this.state === 'playing' || this.state === 'loading', t = $('#player [data-toggle]'); t?.classList.toggle('is-on', on); t?.setAttribute('aria-label', on ? 'Pause' : 'Play');
    document.querySelectorAll<HTMLElement>('[data-play]').forEach((b) => { const c = JSON.parse(b.dataset.play!) as Cue, me = on && c.id === this.cue?.id; b.classList.toggle('is-on', me); b.setAttribute('aria-label', `${me ? 'Pause' : 'Play'} a preview of ${c.title}`); });
  }
  bind() {
    this.mark(); if (this.state !== 'idle') document.body.classList.add('playing'); if (this.bound) return; this.bound = true; const el = $('#player'), w = $('.wave', el);
    document.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-play]'); if (b) this.toggle(JSON.parse(b.dataset.play!)); });
    el.addEventListener('click', (e) => { const t = e.target as Element; if (t.closest('[data-toggle]')) this.toggle(); if (t.closest('[data-close]')) this.close(); });
    const to = (x: number) => { const r = w.getBoundingClientRect(); this.seek((x - r.left) / r.width); }; w.addEventListener('pointerdown', (e) => { w.setPointerCapture(e.pointerId); to(e.clientX); }); w.addEventListener('pointermove', (e) => { if (e.buttons) to(e.clientX); });
    w.addEventListener('keydown', (e) => { const d = { ArrowRight: 0.05, ArrowLeft: -0.05 }[e.key]; if (d) { e.preventDefault(); this.seek(this.at + d); } });
  }
  private n = -1;
  private tick(dt: number) {
    let v = 0; if (this.state === 'playing' && this.an) { this.an.getByteFrequencyData(this.bins); let s = 0; for (let i = 0; i < 7; i++) s += this.bins[i]; v = Math.pow(s / 7 / 255, 2) * 1.2; }
    this.level += (Math.min(1, v) - this.level) * (1 - Math.exp(-(v > this.level ? 34 : 8) * dt)); const n = Math.floor(this.at * 48); if (n !== this.n) { this.n = n; this.bars.forEach((b, i) => b.classList.toggle('past', i < n)); $('.wave')?.setAttribute('aria-valuenow', String(Math.round(this.at * 100))); }
  }
}
export const player = new Player();

/** Living artwork: the blades turn under the pointer and breathe with the song that is playing. */
export function irises(root: ParentNode, calm: boolean) {
  const items = [...root.querySelectorAll<SVGElement>('[data-iris]')].map((svg) => ({ svg, rings: JSON.parse(svg.dataset.iris!) as Ring[], form: svg.dataset.form as Form, paths: [...svg.querySelectorAll('path')], s: { twist: 0, open: 0, pulse: 0 }, want: { twist: 0, open: 0 }, rel: svg.closest<HTMLElement>('[data-sleeve]')?.dataset.sleeve, seen: false, live: false }));
  if (calm) return () => {}; const io = new IntersectionObserver((es) => es.forEach((e) => { const it = items.find((i) => i.svg === e.target); if (it) it.seen = e.isIntersecting; })), off: (() => void)[] = [];
  for (const it of items) {
    io.observe(it.svg); const host = it.svg.closest<HTMLElement>('a, button, [data-expose]') ?? it.svg.parentElement!;
    const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const r = host.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; it.want = { twist: x * 2.1, open: 0.5 - Math.min(1, Math.hypot(x, y) * 1.6) }; }, out = () => { it.want = { twist: 0, open: 0 }; };
    host.addEventListener('pointermove', move); host.addEventListener('pointerleave', out); off.push(() => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', out); });
  }
  let raf = 0, spin = 0; const loop = () => {
    raf = requestAnimationFrame(loop); const on = player.state === 'playing' ? player.cue?.release : undefined; if (on) spin += 0.006 + player.level * 0.012;
    for (const it of items) { if (!it.seen) continue; const mine = on !== undefined && it.rel === on, tw = it.want.twist + (mine ? Math.sin(spin) * 0.5 : 0), op = it.want.open + (mine ? player.level * 0.5 : 0), pu = mine ? player.level : 0, d = Math.abs(tw - it.s.twist) + Math.abs(op - it.s.open) + Math.abs(pu - it.s.pulse); if (d < 0.002 && !it.live) continue; it.live = d >= 0.002; it.s.twist += (tw - it.s.twist) * 0.09; it.s.open += (op - it.s.open) * 0.09; it.s.pulse += (pu - it.s.pulse) * 0.35; irisPaths(it.rings, it.s, it.form).forEach((p, i) => it.paths[i]?.setAttribute('d', p)); }
  }; raf = requestAnimationFrame(loop); return () => { cancelAnimationFrame(raf); io.disconnect(); off.forEach((f) => f()); };
}
