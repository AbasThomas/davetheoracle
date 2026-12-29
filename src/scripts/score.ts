/**
 * The score. Everything here is synthesised in the browser: a slow four-chord pad, the air of
 * each location, and a few cues for the camera. Off until the visitor turns it on.
 */
type Air = 'room' | 'city' | 'rain' | 'sea' | 'crowd';
const CHORDS = [[45, 52, 59, 60, 64], [41, 48, 57, 60, 67], [38, 50, 57, 60, 65], [40, 47, 55, 59, 66]], AIR: Record<string, Air[]> = { stage: ['room'], dusk: ['city'], night: ['city'], danfo: ['rain', 'city'], shore: ['sea'], crowd: ['crowd'], voice: ['room'], studio: ['room'], portrait: ['room'] };
const LEVEL: Record<Air, number> = { room: 0.05, city: 0.085, rain: 0.05, sea: 0.13, crowd: 0.055 }, hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

class Score {
  on = false; onChange: () => void = () => {};
  private c?: AudioContext; private out!: GainNode; private duckG!: GainNode; private wet!: GainNode; private noise!: AudioBuffer; private airs = new Map<Air, GainNode>(); private where = 'stage'; private step = 0; private timer = 0; private ducked = false;
  toggle(v = !this.on) {
    if (v && !this.c) this.build(); this.on = v; const c = this.c; if (c) { void c.resume(); this.out.gain.cancelScheduledValues(c.currentTime); this.out.gain.setTargetAtTime(v ? 0.9 : 0, c.currentTime, v ? 0.9 : 0.25); clearTimeout(this.timer); if (v) { this.chord(); this.place(this.where); } }
    try { localStorage.setItem('dto-sound', v ? '1' : '0'); } catch { /* private window */ } this.onChange();
  }
  private build() {
    const c = (this.c = new AudioContext()), lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; this.out = c.createGain(); this.out.gain.value = 0; this.duckG = c.createGain(); this.duckG.connect(this.out).connect(lim).connect(c.destination);
    this.noise = c.createBuffer(2, c.sampleRate * 5, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = this.noise.getChannelData(ch); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.35 + b * 3.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[d.length - 4000 + i] * (1 - k); } }
    const ir = c.createBuffer(2, c.sampleRate * 4.5, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); } const v = c.createConvolver(); v.buffer = ir; this.wet = c.createGain(); this.wet.gain.value = 0.5; this.wet.connect(v).connect(this.duckG);
    const bed = (a: Air, type: BiquadFilterType, f: number, q: number, rate: number, depth: number, play = 1) => { const n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), t = c.createGain(); n.buffer = this.noise; n.loop = true; n.playbackRate.value = play; b.type = type; b.frequency.value = f; b.Q.value = q; l.frequency.value = rate; lg.gain.value = depth; l.connect(lg).connect(t.gain); t.gain.value = 1 - depth; let o = this.airs.get(a); if (!o) { o = c.createGain(); o.gain.value = 0; o.connect(this.duckG); this.airs.set(a, o); } n.connect(b).connect(t).connect(g).connect(o); n.start(0, Math.random() * 4); l.start(); };
    bed('room', 'lowpass', 190, 0.6, 0.07, 0.3); bed('city', 'lowpass', 420, 0.7, 0.05, 0.4); bed('city', 'bandpass', 900, 0.8, 0.13, 0.7, 0.8); bed('rain', 'highpass', 2600, 0.4, 0.21, 0.15); bed('rain', 'bandpass', 1100, 0.6, 0.09, 0.25); bed('sea', 'lowpass', 520, 0.5, 0.11, 0.62); bed('sea', 'bandpass', 1700, 0.5, 0.085, 0.8, 0.9); bed('crowd', 'bandpass', 620, 1.1, 0.33, 0.4, 0.7); bed('crowd', 'bandpass', 1350, 1.4, 0.71, 0.5, 0.9);
  }
  private chord() {
    const c = this.c; if (!c || !this.on) return; const t = c.currentTime + 0.05, ch = CHORDS[this.step++ % 4], len = 11;
    ch.forEach((n, i) => { const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); o.type = i ? 'triangle' : 'sine'; o2.type = i ? 'sawtooth' : 'triangle'; o.frequency.value = hz(n); o2.frequency.value = hz(n) * 1.004; f.type = 'lowpass'; f.frequency.setValueAtTime(220, t); f.frequency.linearRampToValueAtTime(760, t + 5); f.frequency.linearRampToValueAtTime(220, t + len); p.pan.value = [0, -0.5, 0.5, -0.25, 0.3][i]; const a = i ? 0.026 : 0.085; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 3.4); g.gain.setValueAtTime(a, t + len - 4); g.gain.linearRampToValueAtTime(0, t + len + 1); const s = c.createGain(); s.gain.value = 0.32; o.connect(f); o2.connect(s).connect(f); f.connect(g).connect(p); p.connect(this.duckG); p.connect(this.wet); [o, o2].forEach((x) => { x.start(t); x.stop(t + len + 1.2); }); });
    const top = ch[3] + 12; [0, 1.6, 5.4].forEach((d, i) => Math.random() > 0.35 && this.bell(hz([top, top + 7, top - 5][i]), t + 2 + d)); this.timer = window.setTimeout(() => this.chord(), (len - 3) * 1000);
  }
  private bell(f: number, t: number, a = 0.018) { const c = this.c!, o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); o.connect(g).connect(this.wet); o.start(t); o.stop(t + 3.5); }
  /** Change the location sound with the shot. */
  place(id: string) { this.where = id; const c = this.c; if (!c) return; const want = AIR[id] ?? ['room']; this.airs.forEach((g, a) => g.gain.setTargetAtTime(want.includes(a) ? LEVEL[a] : 0, c.currentTime, 0.7)); }
  /** Step back while a song or film is playing. */
  duck(v: boolean) { if (v === this.ducked) return; this.ducked = v; if (this.c) this.duckG.gain.setTargetAtTime(v ? 0 : 1, this.c.currentTime, v ? 0.25 : 1.2); }
  private burst(f0: number, f1: number, len: number, a: number, q: number) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + len * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + len); n.connect(b).connect(g); g.connect(this.duckG); g.connect(this.wet); n.start(t, Math.random() * 3); n.stop(t + len); }
  whoosh() { this.burst(180, 1500, 0.95, 0.22, 0.9); this.boom(0.35, 0.35); }
  boom(a = 0.6, at = 0) { const c = this.c; if (!c || !this.on) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(78, t); o.frequency.exponentialRampToValueAtTime(31, t + 0.9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7); o.connect(g); g.connect(this.duckG); g.connect(this.wet); o.start(t); o.stop(t + 1.8); }
  /** A stage lamp being switched on. */
  lamp() { this.boom(0.3); this.burst(2600, 700, 0.09, 0.16, 1.4); }
  tick() { const c = this.c; if (!c || !this.on || this.ducked) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1180; g.gain.setValueAtTime(0.018, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g).connect(this.duckG); o.start(t); o.stop(t + 0.06); }
}
export const score = new Score();
