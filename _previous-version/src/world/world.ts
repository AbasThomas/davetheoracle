import * as THREE from 'three';
import { Block } from './block';
import { buildCity } from './city';
import { Louvre } from './louvre';
import { Sky } from './sky';
import { light } from './paint';
import { calm, clamp, damp, ease, lerp, range } from '../lib/math';
import type { Track } from '../content/catalogue';

export interface Shot { chapter: string; p: number; hour: number; closing: number }

const FOV = 34, T = Math.tan((FOV * Math.PI) / 360), GLASS = 4;

/** One continuous scene: a window, the block across the road, the roofs behind it and the sky. */
export class World {
  block!: Block;
  readonly louvre = new Louvre();
  onPick: (t: Track | undefined, next: boolean) => void = () => {};
  onHover: (t: Track | undefined) => void = () => {};
  onPower: (on: boolean) => void = () => {};
  hit = 0;
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  private sky = new Sky(); private city!: ReturnType<typeof buildCity>;
  private pose = { x: 0, y: 12, z: 40, rx: 0, sh: 0 }; private look = { x: 0, y: 0 };
  private pointer = { x: 0, y: 0, seen: false, inside: false }; private torch = 0;
  private power = true; private powerAt = -10; private born = 0; private glassPointer: number | null = null; private glassHeat = 0;
  private slow = 0; private ratio = Math.min(devicePixelRatio, 1.75);
  private fine = matchMedia('(hover: hover) and (pointer: fine)');

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene.add(this.sky.mesh, this.cam); this.cam.add(this.louvre.group); this.louvre.group.position.z = -GLASS;
    this.resize();
    addEventListener('pointermove', (e) => {
      this.pointer.x = (e.clientX / innerWidth) * 2 - 1; this.pointer.y = 1 - (e.clientY / innerHeight) * 2;
      this.pointer.seen = true; this.pointer.inside = e.target === canvas || !!(e.target as Element).closest?.('[data-through]'); this.glassHeat = 1;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { this.pointer.inside = false; });
  }

  /** Clicks on the wall come from the chapter's own element, because the canvas sits behind the page. */
  clickAt(cx: number, cy: number) {
    const i = this.pickAt((cx / innerWidth) * 2 - 1, 1 - (cy / innerHeight) * 2);
    if (i >= 0) this.onPick(this.block.song(i), this.block.isNext(i));
  }
  private wall(nx: number, ny: number) {
    const o = this.cam.getWorldPosition(new THREE.Vector3()), d = new THREE.Vector3(nx, ny, 0.5).unproject(this.cam).sub(o).normalize();
    return o.addScaledVector(d, -o.z / d.z);
  }
  private pickAt(nx: number, ny: number) { const w = this.wall(nx, ny); return this.block.pick(w.x, w.y); }

  resize() {
    const w = innerWidth, h = innerHeight, cols = w / h < 0.8 ? 4 : w / h < 1.15 ? 5 : 7;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(w, h, false); this.sky.resize(w * this.ratio, h * this.ratio);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    if (!this.block || this.block.cols !== cols) {
      if (this.block) { this.scene.remove(this.block.group, this.city.group); this.block.dispose(); }
      this.block = new Block(cols); this.city = buildCity(this.block.width, this.block.height);
      this.scene.add(this.block.group, this.city.group);
    }
    const vh = 2 * T * GLASS; this.louvre.layout(vh * this.cam.aspect * 1.01, vh * 1.01, h);
    return cols;
  }

  get wide() { return this.cam.aspect > 1.15; }
  floorAt(p: number) { return clamp(p / 0.9) * (this.block.floors.length - 1); }

  private target(s: Shot) {
    const b = this.block, a = this.cam.aspect, H = b.height;
    const visH = this.wide ? Math.max(13.5, (b.width + 1.5) / 0.6 / a) : Math.max(15, (b.width + 0.8) / a), z = visH / 2 / T;
    // sh shifts the lens, not the camera: on phones the panel covers the lower part of the frame
    const x = this.wide ? -visH * a * 0.18 : 0, sh = this.wide ? 0 : 0.2;
    const floorY = (f: number) => Math.max(b.y(f), this.wide ? visH * 0.3 : 4.2);
    const roof = { x: 0, y: H + 7, z: Math.max(30, z * 0.9), rx: -0.02, sh: 0 };
    if (s.chapter === 'window') {
      const k = ease(range(s.p, 0.25, 1)), mid = { x: this.wide ? 1.5 : 0, y: Math.min(H * 0.42, 12.5), z: z * 1.22 };
      return { x: lerp(mid.x, x, k), y: lerp(mid.y, floorY(0), k), z: lerp(mid.z, z, k), rx: 0, sh: sh * range(s.p, 0.72, 1) };
    }
    if (s.chapter === 'block') {
      const up = ease(range(s.p, 0.92, 1)), y = floorY(this.floorAt(s.p));
      return { x: lerp(x, roof.x, up), y: lerp(y, roof.y, up), z: lerp(z, roof.z, up), rx: lerp(0, roof.rx, up), sh: sh * (1 - up) };
    }
    if (s.chapter === 'dawn') return { x: 0, y: H + 4.5 + s.p * 4, z: roof.z * 0.85, rx: -0.085, sh: this.wide || s.closing > 0 ? 0 : -0.15 };
    return roof;
  }

  frame(s: Shot, dt: number, time: number, covered: boolean, level: number) {
    if (!this.born) this.born = time;
    const b = this.block, t = this.target(s), k = calm.matches ? 60 : 5.5;
    for (const key of ['x', 'y', 'z', 'rx', 'sh'] as const) this.pose[key] = damp(this.pose[key], t[key], k, dt);
    const m = calm.matches || !this.fine.matches ? 0 : 1;
    this.look.x = damp(this.look.x, this.pointer.x * m, 3, dt); this.look.y = damp(this.look.y, this.pointer.y * m, 3, dt);
    this.cam.position.set(this.pose.x + this.look.x * 0.7, this.pose.y + this.look.y * 0.4, this.pose.z);
    this.cam.rotation.set(this.pose.rx, -this.look.x * 0.012, 0);
    if (Math.abs(this.pose.sh) > 0.0005) this.cam.setViewOffset(1000, 1000, 0, this.pose.sh * 1000, 1000, 1000); else if (this.cam.view?.enabled) this.cam.clearViewOffset();

    // 2023: the light goes. It comes back the way it does, with a stutter.
    const inBlock = s.chapter === 'block', f = this.floorAt(s.p), dark = inBlock && s.p < 0.9 && b.floors[Math.round(f)]?.year === 2023;
    if (dark === this.power) { this.power = !dark; this.powerAt = time; this.onPower(this.power); }
    const since = time - this.powerAt;
    let pw = this.power ? 1 : 0;
    if (since < 0.9) pw = this.power ? (calm.matches ? since / 0.9 : [0, 0.7, 0, 0, 0, 0.8, 1, 1, 1][Math.floor(since * 10)]) : since < 0.12 ? 0.3 : 0;
    light.uPower.value = pw;

    this.sky.update(s.hour, time, clamp(0.5 - Math.tan(this.pose.rx) / (2 * T) + this.pose.sh, -1, 1), this.hit);
    this.hit = damp(this.hit, 0, 7, dt);
    light.uAmbient.value.copy(this.sky.ambient).multiplyScalar(this.power ? 1 : 0.5); light.uDay.value = this.sky.day;

    const useTorch = inBlock && s.p < 0.95; this.cam.updateMatrixWorld();
    if (this.fine.matches && this.pointer.seen) light.uTorch.value.copy(this.wall(this.pointer.x, this.pointer.y));
    else light.uTorch.value.set(Math.sin(time * 0.9) * b.width * 0.32, b.y(f) + Math.sin(time * 1.7) * 0.6, 0);
    this.torch = damp(this.torch, useTorch ? (this.power ? 0.5 : 1.5) : 0, 6, dt);
    light.uTorchI.value = this.torch; light.uTorchR.value = this.power ? 4.4 : 6;

    // the glass
    const age = time - this.born;
    let open = 0, stagger = 0.5;
    if (s.chapter === 'window') {
      open = Math.max(1 - range(age, 0.7, 2.1), ease(range(s.p, 0.02, 0.5)));
      stagger = 1.1;
    } else if (s.closing > 0) open = 1 - ease(range(s.closing, 0.05, 0.85));
    const thru = s.chapter === 'window' ? range(s.p, 0.42, 0.74) : 0;
    const near = s.chapter === 'window' || s.closing > 0.9;
    if (near && this.pointer.seen && this.fine.matches && age > 2.4) { this.glassHeat = damp(this.glassHeat, 0, 0.25, dt); this.glassPointer = this.glassHeat > 0.25 ? this.pointer.y * T * GLASS : null; } else this.glassPointer = null;
    this.louvre.group.position.z = -GLASS + ease(thru) * (GLASS - 0.55);
    const alpha = s.chapter === 'window' ? 1 - range(thru, 0.7, 1) : s.closing > 0 ? 1 : 0;
    if (calm.matches) this.louvre.set(open > 0.5 ? 1.5 : 0.02);
    this.louvre.update(dt, open, stagger, this.glassPointer, alpha, this.sky.day);

    // what is under the pointer
    let hover = -1;
    if (inBlock && s.p < 0.94 && this.pointer.inside && this.fine.matches) hover = this.pickAt(this.pointer.x, this.pointer.y);
    if (hover >= 0 && !b.song(hover) && !b.isNext(hover)) hover = -1;
    if (hover !== this.lastHover) { this.lastHover = hover; this.onHover(b.song(hover)); }
    b.hover = hover >= 0 ? hover : this.forced; b.level = level;
    if (covered) return;
    b.update(dt, time, inBlock ? Math.round(f) : -1, this.sky.day);
    this.city.update(time, innerHeight * this.ratio);
    this.renderer.render(this.scene, this.cam);

    // step the resolution down if this machine is struggling
    this.slow = dt > 0.03 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 50 && this.ratio > 0.8) { this.ratio = Math.max(0.8, this.ratio * 0.8); this.slow = 0; this.resize(); }
  }
  private lastHover = -1; private forced = -1;
  /** Light a window from the list beside it. */
  point(t?: Track) { this.forced = this.block.index(t); }
  setPlaying(t?: Track) { this.block.playing = this.block.index(t); }
  get overWindow() { return this.lastHover >= 0; }
}
