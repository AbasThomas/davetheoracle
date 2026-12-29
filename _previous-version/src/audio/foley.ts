import { audio } from './audio';

/** Every sound that is not his music is made here, from oscillators and noise. No samples. */
let noiseBuf: AudioBuffer | undefined;
const noise = () => {
  const c = audio();
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const n = c.createBufferSource(); n.buffer = noiseBuf; n.loop = true; return n;
};
const env = (peak: number, decay: number, at = 0) => {
  const c = audio(), g = c.createGain(), t = c.currentTime + at;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + decay); g.connect(c.destination); return { g, t };
};
const tone = (type: OscillatorType, f0: number, f1: number, slide: number, peak: number, decay: number) => {
  const c = audio(), { g, t } = env(peak, decay), o = c.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + slide); o.connect(g); o.start(t); o.stop(t + decay + 0.05);
};
const hiss = (type: BiquadFilterType, f: number, q: number, peak: number, decay: number) => {
  const c = audio(), { g, t } = env(peak, decay), n = noise(), b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; n.connect(b).connect(g); n.start(t, Math.random()); n.stop(t + decay + 0.05);
};

export const clack = (v = 0.5) => { hiss('bandpass', 2600 + Math.random() * 900, 5, 0.10 * v, 0.045); tone('triangle', 1900 + Math.random() * 400, 1500, 0.03, 0.03 * v, 0.06); };
export const knock = () => { for (const [f, a] of [[173, 0.5], [311, 0.24], [523, 0.13], [947, 0.07]]) tone('sine', f * (0.98 + Math.random() * 0.04), f * 0.985, 0.2, a, 0.5); hiss('bandpass', 900, 1.2, 0.35, 0.05); };
export const creak = () => { const c = audio(), { g, t } = env(0.05, 1), o = c.createOscillator(), b = c.createBiquadFilter(); o.type = 'sawtooth'; b.type = 'bandpass'; b.frequency.value = 1300; b.Q.value = 9; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(128, t + 0.5); o.frequency.linearRampToValueAtTime(84, t + 0.95); o.connect(b).connect(g); o.start(t); o.stop(t + 1); };
export const powerDown = () => tone('sawtooth', 110, 24, 0.7, 0.09, 0.8);
export const powerUp = () => { hiss('highpass', 5000, 0.5, 0.06, 0.12); tone('square', 50, 100, 0.25, 0.04, 0.5); };
export const drums = {
  kick: () => { tone('sine', 150, 44, 0.11, 0.95, 0.42); hiss('lowpass', 1800, 0.5, 0.22, 0.02); },
  snare: () => { hiss('highpass', 1500, 0.6, 0.42, 0.17); tone('triangle', 240, 165, 0.06, 0.4, 0.12); },
  hat: () => hiss('highpass', 8200, 0.8, 0.24, 0.06),
  tom: () => tone('sine', 215, 96, 0.16, 0.7, 0.36),
  crash: () => { hiss('highpass', 4200, 0.4, 0.26, 1.25); hiss('bandpass', 6900, 3, 0.12, 0.8); },
};

/** Crickets and somebody's generator two houses down. */
let night: { gain: GainNode; stop: () => void } | undefined;
export function setNight(on: boolean) {
  if (!on) { if (night) { const n = night; n.gain.gain.setTargetAtTime(0, audio().currentTime, 0.2); setTimeout(n.stop, 900); night = undefined; } return; }
  if (night) return;
  const c = audio(), out = c.createGain(); out.gain.value = 0; out.connect(c.destination); out.gain.setTargetAtTime(1, c.currentTime, 1.2);
  const gen = c.createOscillator(), gf = c.createBiquadFilter(), gg = c.createGain(); gen.type = 'sawtooth'; gen.frequency.value = 47; gf.type = 'lowpass'; gf.frequency.value = 170; gg.gain.value = 0.03;
  const wob = c.createOscillator(), wg = c.createGain(); wob.frequency.value = 7.3; wg.gain.value = 0.008; wob.connect(wg).connect(gg.gain); gen.connect(gf).connect(gg).connect(out);
  const nodes: AudioScheduledSourceNode[] = [gen, wob];
  for (const [f, r, a] of [[4300, 17, 0.0055], [4720, 21, 0.004], [3900, 13, 0.0035]]) {
    const o = c.createOscillator(), trem = c.createOscillator(), tg = c.createGain(), ag = c.createGain(), slow = c.createOscillator(), sg = c.createGain();
    o.frequency.value = f; trem.type = 'square'; trem.frequency.value = r; tg.gain.value = a; ag.gain.value = a; trem.connect(tg).connect(ag.gain);
    const gate = c.createGain(); gate.gain.value = 0.5; slow.frequency.value = 0.23 + Math.random() * 0.3; sg.gain.value = 0.5; slow.connect(sg).connect(gate.gain);
    o.connect(ag).connect(gate).connect(out); nodes.push(o, trem, slow);
  }
  nodes.forEach((n) => n.start());
  night = { gain: out, stop: () => { nodes.forEach((n) => n.stop()); out.disconnect(); } };
}
