import { APPLE_ARTIST_ID, tracks, type Track } from '../content/catalogue';
import { clamp, damp } from '../lib/math';
import { audio } from './audio';

type State = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

/**
 * Plays Apple's official 30-second previews. Preview addresses are looked up
 * once from Apple's public catalogue, so they never go stale in this code.
 */
export class Player {
  track?: Track; state: State = 'idle'; level = 0;
  private el = new Audio(); private urls = new Map<number, string>(); private lookup?: Promise<void>;
  private analyser?: AnalyserNode; private bins = new Uint8Array(128); private subs = new Set<() => void>(); private ticket = 0;

  constructor() {
    this.el.crossOrigin = 'anonymous'; this.el.preload = 'none';
    this.el.addEventListener('playing', () => this.set('playing'));
    this.el.addEventListener('pause', () => { if (this.state === 'playing') this.set('paused'); });
    this.el.addEventListener('ended', () => this.next());
    this.el.addEventListener('error', () => { if (this.track && this.el.src) this.set('error'); });
  }
  on(fn: () => void) { this.subs.add(fn); }
  private set(s: State) { this.state = s; this.subs.forEach((f) => f()); }

  /** Safe to call early, so the first click can play straight away. */
  warm() {
    return (this.lookup ??= (async () => {
      const q = `https://itunes.apple.com/lookup?id=${APPLE_ARTIST_ID}&entity=song&limit=200&country=ng`;
      const save = (j: { results: { trackId?: number; previewUrl?: string }[] }) => j.results.forEach((r) => { if (r.trackId && r.previewUrl) this.urls.set(r.trackId, r.previewUrl); });
      try { save(await (await fetch(q)).json()); }
      catch {
        await new Promise<void>((done) => { // some networks only allow the script form of this endpoint
          const s = document.createElement('script'), cb = 'dto_lookup';
          const end = () => { s.remove(); done(); };
          (window as unknown as Record<string, unknown>)[cb] = (j: Parameters<typeof save>[0]) => { save(j); end(); };
          s.src = `${q}&callback=${cb}`; s.onerror = end; document.head.append(s); setTimeout(end, 8000);
        });
      }
      if (!this.urls.size) this.lookup = undefined;
    })());
  }

  async play(t: Track) {
    if (this.track === t && this.state === 'paused') { audio(); return void this.el.play().catch(() => this.set('error')); }
    const mine = ++this.ticket; this.track = t; this.level = 0; this.el.pause(); this.set('loading'); this.wire();
    if (!this.urls.has(t.id)) await this.warm();
    if (mine !== this.ticket) return;
    const u = this.urls.get(t.id); if (!u) return this.set('error');
    this.el.src = u;
    try { await this.el.play(); } catch { if (mine === this.ticket && this.state === 'loading') this.set(this.el.error ? 'error' : 'paused'); }
  }
  pause() { this.el.pause(); }
  toggle(t = this.track) { if (!t) return; if (t === this.track && (this.state === 'playing' || this.state === 'loading')) this.pause(); else void this.play(t); }
  next(d = 1) { if (this.track) void this.play(tracks[(tracks.indexOf(this.track) + d + tracks.length) % tracks.length]); }
  get progress() { return this.el.duration ? this.el.currentTime / this.el.duration : 0; }
  seek(p: number) { if (this.el.duration) this.el.currentTime = clamp(p, 0, 0.99) * this.el.duration; }

  private wire() {
    const c = audio(); if (this.analyser) return;
    try { this.analyser = c.createAnalyser(); this.analyser.fftSize = 256; this.analyser.smoothingTimeConstant = 0.55; c.createMediaElementSource(this.el).connect(this.analyser); this.analyser.connect(c.destination); } catch { /* the song still plays, it just will not move the lights */ }
  }
  tick(dt: number) {
    let v = 0;
    if (this.state === 'playing' && this.analyser) { this.analyser.getByteFrequencyData(this.bins); let s = 0; for (let i = 0; i < 12; i++) s += this.bins[i]; v = Math.pow(s / 12 / 255, 2.2) * 1.5; }
    this.level = damp(this.level, clamp(v), v > this.level ? 40 : 9, dt);
  }
}
