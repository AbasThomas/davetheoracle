import * as THREE from 'three';
import { tracks, type Track } from '../content/catalogue';
import { curtain, songNotes, yearNotes, nextNote } from '../content/site';
import { ironwork } from './ironwork';
import { Bricks, light, lightGLSL, paintMaterial } from './paint';
import { damp, rand } from '../lib/math';

export interface Floor { year: number; songs: Track[]; head: string; text: string; next?: boolean }

/** Stack the catalogue into floors, oldest at the bottom. 2023 keeps its floor, with nobody home. */
export function planFloors(cols: number): Floor[] {
  const floors: Floor[] = [];
  for (let y = 2021; y <= 2026; y++) {
    const list = tracks.filter((t) => +t.date.slice(0, 4) === y);
    const used = new Set<string>();
    for (let i = 0; i < Math.max(1, list.length); i += cols) {
      const songs = list.slice(i, i + cols);
      let note = yearNotes[y] as { head: string; text: string } | undefined;
      if (!note) {
        const n = songNotes.find((n) => !used.has(n.slug) && songs.some((s) => s.slug === n.slug));
        if (n) used.add(n.slug);
        note = n ?? { head: String(y), text: '' };
      } else if (i > 0) note = { head: note.head, text: '' };
      floors.push({ year: y, songs, ...note });
    }
  }
  const top = floors[floors.length - 1];
  if (top.songs.length < cols) top.next = true;
  else floors.push({ year: 2027, songs: [], head: 'Next', text: nextNote, next: true });
  return floors;
}

const CELL = 256, GRID = 8;
export const FW = 2.75, FH = 3.2;

export class Block {
  readonly group = new THREE.Group();
  readonly floors: Floor[];
  readonly width: number; readonly height: number;
  hover = -1; playing = -1; level = 0;
  private lit: Float32Array; private aLit: THREE.InstancedBufferAttribute;
  private where = new Map<number, { col: number; floor: number }>();
  private paneU = { ...light, uTime: { value: 0 }, uLevel: { value: 0 } };

  constructor(readonly cols: number) {
    this.floors = planFloors(cols);
    const F = this.floors.length, N = cols * F;
    this.width = cols * FW; this.height = F * FH;
    const wall = '#58b8ae', dado = '#a8323c', trim = '#f6e9cd', dark = '#2a2350';
    const b = new Bricks(), W = this.width, H = this.height;

    // the wall is built round the openings, so windows sit in real recesses
    for (let f = 0; f < F; f++) {
      const y = f * FH;
      b.box(0, y + 0.42, -0.2, W + 1.2, 0.84, 0.4, f === 0 ? dado : wall);
      b.box(0, y + FH - 0.32, -0.2, W + 1.2, 0.64, 0.4, wall);
      for (let c = 0; c <= cols; c++) {
        const x = -W / 2 + c * FW, edge = c === 0 || c === cols;
        b.box(x + (c === 0 ? -0.08 : c === cols ? 0.08 : 0), y + 1.7, -0.2, edge ? 1.36 : 1.05, 1.74, 0.4, wall);
      }
      b.box(0, y + FH, 0.1, W + 1.5, 0.2, 0.5, trim);
    }
    b.box(0, H / 2, -3, W + 1.2, H, 5, wall);
    for (let f = 0; f < F; f++) for (let c = 0; c < cols; c++) {
      const x = this.x(c), y = this.y(f), s = f * 31 + c * 7;
      b.box(x, y - 0.97, 0.14, 2.0, 0.13, 0.5, trim);
      b.box(x, y + 1.0, 0.16, 2.1, 0.12, 0.6, trim);
      const r = rand(s);
      if (r > 0.8) { b.box(x + 0.35, y - 1.35, 0.3, 0.95, 0.55, 0.55, '#e9e4d8'); b.cyl(x + 0.5, y - 1.35, 0.59, 0.2, 0.04, dark, 16, Math.PI / 2); }
      else if (r < 0.1 && f > 0) { b.cyl(x + 0.75, y - 1.2, 0.55, 0.38, 0.05, '#dcd8ce', 18, Math.PI / 2 - 0.5, 0.4); b.box(x + 0.75, y - 1.2, 0.25, 0.05, 0.05, 0.5, dark); }
      else if (r > 0.55 && r < 0.66 && f > 0) { // washing
        const cl = ['#ff5fa2', '#ffc629', '#f4efe4', '#3f6bff', '#f0483e'];
        for (let i = 0; i < 4; i++) b.box(x - 0.75 + i * 0.5, y - 1.32 - rand(s + i) * 0.14, 0.62, 0.36, 0.5 + rand(s + i) * 0.28, 0.03, cl[Math.floor(rand(s * 3 + i) * 5)]);
        b.box(x, y - 1.04, 0.62, 2.3, 0.02, 0.02, dark);
      }
    }
    // drain pipes, parapet, water tanks, aerials
    for (const px of [-W / 2 + FW, W / 2 - FW]) b.cyl(px, H / 2, 0.12, 0.07, H, '#d9cfb8', 8);
    b.box(0, H + 0.6, -0.1, W + 1.5, 1.1, 0.35, wall); b.box(0, H + 1.2, -0.1, W + 1.7, 0.16, 0.55, trim);
    const tank = (x: number, z: number, r: number, col: string) => {
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x + dx * r * 0.75, H + 1.5, z + dz * r * 0.75, 0.12, 2.4, 0.12, dark);
      b.box(x, H + 2.7, z, r * 2.1, 0.14, r * 2.1, dark); b.cyl(x, H + 3.75, z, r, 1.9, col, 22);
      for (let i = 0; i < 4; i++) b.cyl(x, H + 3.0 + i * 0.5, z, r * 1.03, 0.09, col, 22);
      b.add(new THREE.ConeGeometry(r * 1.02, 0.45, 22).translate(x, H + 4.92, z), col); b.cyl(x, H + 5.2, z, 0.26, 0.16, dark, 12);
    };
    tank(-W * 0.3, -2, 1.15, '#2d2f7a'); tank(-W * 0.3 + 2.9, -2.4, 0.95, '#26263e');
    b.box(W * 0.33, H + 3.6, -2, 0.07, 5, 0.07, dark);
    for (let i = 0; i < 5; i++) b.box(W * 0.33, H + 4.4 + i * 0.36, -2, 1.5 - i * 0.2, 0.04, 0.04, dark);
    // street: ground, kerb, lamp
    b.box(0, -0.3, 9, 120, 0.4, 22, '#6b5a6e'); b.box(0, -0.02, 1.6, W + 5, 0.24, 1.4, '#b7a58c');
    b.box(0, 0.45, 3.1, W + 3, 1.1, 0.22, '#f0dfbf'); b.box(0, 1.03, 3.1, W + 3.1, 0.12, 0.34, dado);
    const [lx, ly, lz] = light.uLamp.value.set(-W / 2 - 2.6, 8, 5.5).toArray();
    b.cyl(lx - 0.9, ly / 2, lz, 0.1, ly, '#4a4468', 10); b.box(lx - 0.45, ly + 0.1, lz, 1.1, 0.1, 0.1, '#4a4468'); b.box(lx, ly, lz, 0.6, 0.14, 0.28, '#ffd9a0');
    this.group.add(b.build(paintMaterial()));

    // window panes
    const pane = new THREE.InstancedBufferGeometry(); const pg = new THREE.PlaneGeometry(1.72, 1.76);
    pane.index = pg.index; pane.setAttribute('position', pg.attributes.position); pane.setAttribute('uv', pg.attributes.uv);
    const off = new Float32Array(N * 2), col = new Float32Array(N * 3), seed = new Float32Array(N), play = new Float32Array(N), cell = new Float32Array(N * 2);
    this.lit = new Float32Array(N); this.aLit = new THREE.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage);
    const atlas = document.createElement('canvas'); atlas.width = atlas.height = CELL * GRID;
    const g = atlas.getContext('2d')!; g.strokeStyle = '#fff'; g.lineWidth = 3.1; g.lineCap = 'round'; g.lineJoin = 'round';
    const tmp = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const c = i % cols, f = Math.floor(i / cols), t = this.floors[f].songs[c];
      const isNext = !!this.floors[f].next && c === this.floors[f].songs.length;
      off[i * 2] = this.x(c); off[i * 2 + 1] = this.y(f); seed[i] = rand(i + 5);
      tmp.set(t ? curtain(t) : isNext ? '#7fe0c0' : '#5a4a9a').toArray(col, i * 3);
      play[i] = t ? 1 : isNext ? 0.5 : 0;
      if (t) this.where.set(t.id, { col: c, floor: f });
      const slot = t ? tracks.indexOf(t) : 49 + Math.floor(rand(i) * 6);
      cell[i * 2] = slot % GRID; cell[i * 2 + 1] = Math.floor(slot / GRID);
    }
    for (let s = 0; s < 55; s++) {
      const t = tracks[s] ?? { id: s * 7717, bpm: 90 + s, loud: 0.2, air: 0.1 };
      g.save(); g.translate((s % GRID) * CELL + 8, Math.floor(s / GRID) * CELL + 8); g.scale((CELL - 16) / 100, (CELL - 16) / 100);
      g.stroke(new Path2D(ironwork(t))); g.restore();
    }
    const tex = new THREE.CanvasTexture(atlas); tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
    const set = (geo: THREE.InstancedBufferGeometry) => {
      geo.instanceCount = N;
      geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 2)); geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3));
      geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1)); geo.setAttribute('aPlay', new THREE.InstancedBufferAttribute(play, 1));
      geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2)); geo.setAttribute('aLit', this.aLit);
    };
    set(pane);
    const panes = new THREE.Mesh(pane, new THREE.ShaderMaterial({
      uniforms: this.paneU,
      vertexShader: `attribute vec2 aOff; attribute vec3 aCol; attribute float aSeed,aPlay,aLit; varying vec2 vUv; varying vec3 vC,vW; varying float vS,vL,vP;
        void main(){ vUv=uv; vC=aCol; vS=aSeed; vL=aLit; vP=aPlay; vec3 p=position+vec3(aOff,-.3); vW=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vC,vW; varying float vS,vL,vP; uniform float uTime,uLevel; ${lightGLSL}
        void main(){
          float sway=sin(uTime*.6+vS*40.)*.012;
          float gap=.10+.22*vS*vP; float x=vUv.x+sway*(1.-vUv.y); float side=abs(x-.5)*2.;
          float cur=smoothstep(gap,gap+.03,side)*step(.01,vP);
          float fold=.80+.20*sin(x*(46.+vS*22.)+sin(vUv.y*3.+vS*9.)*.6);
          vec3 room=mix(vec3(1.,.80,.46),vC,.25)*(1.12-.55*vUv.y*vUv.y);
          float bulb=smoothstep(.5,.0,length((vUv-vec2(.5,.80))*vec2(1.,1.1)));
          vec3 on=mix(room,vC*fold*(.86+.5*bulb),cur)+bulb*vec3(.22,.16,.06);
          vec3 off=mix(vec3(.045,.03,.16),vec3(.11,.085,.29),smoothstep(.2,1.,vUv.y+vUv.x*.35));
          off=mix(off,off+vC*fold*.10,cur);
          off+=lit(vec3(0.,0.,1.),vW)*mix(vec3(.05,.06,.08),vec3(.42,.55,.62),uDay)*.9;
          off*=mix(.34,1.,max(uPower,uDay));
          vec3 c=mix(off,on,clamp(vL,0.,1.)); c+=max(vL-1.,0.)*vC*.6;
          float sh=smoothstep(0.,.10,vUv.y)*smoothstep(0.,.07,1.-vUv.y)*smoothstep(0.,.05,vUv.x)*smoothstep(0.,.05,1.-vUv.x);
          gl_FragColor=vec4(c*mix(.45,1.,sh),1.);
          #include <colorspace_fragment>
        }`,
    }));
    panes.frustumCulled = false; this.group.add(panes);

    // ironwork in front of the glass
    const iron = new THREE.InstancedBufferGeometry(); const ig = new THREE.PlaneGeometry(1.86, 1.86);
    iron.index = ig.index; iron.setAttribute('position', ig.attributes.position); iron.setAttribute('uv', ig.attributes.uv); set(iron);
    const irons = new THREE.Mesh(iron, new THREE.ShaderMaterial({
      uniforms: { ...light, uTex: { value: tex } }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec2 aOff,aCell; attribute float aLit; varying vec2 vUv; varying vec3 vW; varying float vL;
        void main(){ vUv=vec2((aCell.x+uv.x)/${GRID}.,1.-(aCell.y+1.-uv.y)/${GRID}.); vL=aLit; vec3 p=position+vec3(aOff,.10); vW=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vW; varying float vL; uniform sampler2D uTex; ${lightGLSL}
        void main(){ float a=texture2D(uTex,vUv).a; if(a<.02) discard;
          vec3 c=vec3(.80,.76,.80)*lit(vec3(0.,0.,1.),vW); c=mix(c,vec3(.085,.055,.25),clamp(vL,0.,1.)*.93);
          gl_FragColor=vec4(c,a);
          #include <colorspace_fragment>
        }`,
    }));
    irons.frustumCulled = false; irons.renderOrder = 2; this.group.add(irons);

    // painted signs
    this.sign('BLOCK 19', 0, H + 0.62, 0.09, Math.min(W * 0.62, 11), 0.95, '#ffcf45', 0.75);
    this.sign('THIS HOUSE IS NOT FOR SALE', 0, 0.45, 3.22, Math.min(W * 0.86, 15), 0.62, '#a8323c', 0);
  }

  private sign(text: string, x: number, y: number, z: number, w: number, h: number, color: string, glow: number) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * h) / w);
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let s = c.height * 1.25; g.font = `${s}px Danfo`; s = Math.min(s, (s * c.width * 0.98) / g.measureText(text).width); g.font = `${s}px Danfo`;
    g.fillText(text, c.width / 2, c.height * 0.56);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(x, y, z), new THREE.ShaderMaterial({
      uniforms: { ...light, uTex: { value: t }, uC: { value: new THREE.Color(color) }, uGlow: { value: glow } }, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vW; uniform sampler2D uTex; uniform vec3 uC; uniform float uGlow; ${lightGLSL}
        void main(){ float a=texture2D(uTex,vUv).a; gl_FragColor=vec4(uC*(lit(vec3(0.,0.,1.),vW)*1.1+uGlow*uPower*(1.-uDay)),a*.94);
        #include <colorspace_fragment>
        }`,
    }));
    this.group.add(m);
  }

  x(c: number) { return -this.width / 2 + (c + 0.5) * FW; }
  y(f: number) { return f * FH + 1.7; }
  at(t: Track) { return this.where.get(t.id); }
  /** Which window is at this point on the wall. -1 for none. */
  pick(x: number, y: number) {
    const c = Math.floor((x + this.width / 2) / FW), f = Math.floor(y / FH);
    if (c < 0 || c >= this.cols || f < 0 || f >= this.floors.length) return -1;
    return Math.abs(x - this.x(c)) < 1 && Math.abs(y - this.y(f)) < 1.05 ? f * this.cols + c : -1;
  }
  song(i: number): Track | undefined { return i < 0 ? undefined : this.floors[Math.floor(i / this.cols)]?.songs[i % this.cols]; }
  isNext(i: number) { if (i < 0) return false; const f = this.floors[Math.floor(i / this.cols)]; return !!f?.next && i % this.cols === f.songs.length; }
  index(t?: Track) { const w = t && this.at(t); return w ? w.floor * this.cols + w.col : -1; }

  /** focus: the floor being visited, or -1 to light the whole block evenly. */
  update(dt: number, time: number, focus: number, day: number) {
    this.paneU.uTime.value = time; this.paneU.uLevel.value = this.level;
    const a = this.aLit.array as Float32Array, P = light.uPower.value;
    for (let i = 0; i < a.length; i++) {
      const f = Math.floor(i / this.cols), t = this.song(i);
      let v = 0;
      if (t) {
        // each room flickers to its own song's loudness, slowly
        const e = +t.shape[Math.floor((time * 1.6 + i * 5) % 48)] / 9;
        v = (0.62 + 0.26 * e) * (1 - day * 0.75);
        if (focus >= 0 && Math.abs(f - focus) > 0.6) v *= 0.62;
      } else if (this.isNext(i)) v = 0.34 + 0.1 * Math.sin(time * 1.3);
      if (this.playing >= 0 && i !== this.playing) v *= 0.42;
      if (i === this.hover) v = 1.05;
      if (i === this.playing) v = 0.8 + this.level * 0.75;
      this.lit[i] = damp(this.lit[i], v, i === this.playing ? 22 : 7, dt);
      a[i] = this.lit[i] * (i === this.playing || i === this.hover ? Math.max(P, 0.9) : P);
    }
    this.aLit.needsUpdate = true;
  }
  dispose() { this.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
}
