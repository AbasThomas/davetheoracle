import * as THREE from 'three';
import { clamp, lerp } from '../lib/math';

const MINT = '#b9ecd8', INK = '#1f1558';

/**
 * The window you climb out of. A stack of glass blades fixed in front of the
 * camera, with the name painted across them. Each blade is on its own spring.
 */
export class Louvre {
  readonly group = new THREE.Group();
  n = 13;
  private blades: { mesh: THREE.Mesh; a: number; v: number }[] = [];
  private mat: THREE.ShaderMaterial; private canvas = document.createElement('canvas'); private tex: THREE.CanvasTexture;
  private w = 1; private h = 1; private px = 0; private frame: THREE.Mesh[] = [];
  onClack: (strength: number) => void = () => {};

  constructor() {
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.anisotropy = 8; this.tex.colorSpace = THREE.NoColorSpace;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: this.tex }, uMint: { value: new THREE.Color(MINT) }, uInk: { value: new THREE.Color(INK) }, uAmber: { value: new THREE.Color('#ff9a3d') }, uAlpha: { value: 1 }, uDay: { value: 0 } },
      transparent: true,
      vertexShader: `attribute vec2 aUv; attribute float aFace; varying vec2 vUv,vL; varying float vF; varying vec3 vN; void main(){ vUv=aUv; vL=uv; vF=aFace; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform sampler2D uTex; uniform vec3 uMint,uInk,uAmber; uniform float uAlpha,uDay; varying vec2 vUv,vL; varying float vF; varying vec3 vN;
        void main(){
          float face=clamp(vN.z,0.,1.), tilt=1.-face;
          float ink=vF>.5?texture2D(uTex,vUv).r:0.;
          vec3 g=mix(uMint,uMint*vec3(.62,.80,.98),smoothstep(0.,.5,tilt));
          g*=.90+.12*vL.y;                                    // each blade is a touch darker where the next one overlaps it
          g=mix(g,uAmber,smoothstep(.18,.95,tilt)*.55*(1.-uDay)); // street light catches it as it opens
          vec3 c=mix(g,uInk,ink);
          c+=smoothstep(.975,1.,vL.y)*.22*(1.-ink);
          if(vF<.5) c=mix(vec3(.20,.62,.52),uAmber,.25);       // cut edge of glass is always green
          gl_FragColor=vec4(c,uAlpha);
          #include <colorspace_fragment>
        }`,
    });
  }

  /** Paint the name so it fills the window whatever shape the window is. */
  private paint(aspect: number, px: number) {
    const W = 2048, H = Math.round(W / aspect), c = this.canvas; c.width = W; c.height = Math.min(4096, H);
    const g = c.getContext('2d')!, S = c.height / H; g.fillStyle = '#000'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.scale(1, S);
    const lines = aspect > 1.05 ? ['DAVE THE', 'ORACLE'] : ['DAVE', 'THE', 'ORACLE'];
    const pad = W * (aspect > 1.05 ? 0.035 : 0.05), top = H * Math.max(aspect > 1.05 ? 0.1 : 0.115, 72 / px), bottom = H * (aspect > 1.05 ? (px < 480 ? 0.78 : 0.8) : 0.715), gap = H * 0.022;
    const lh = (bottom - top - gap * (lines.length - 1)) / lines.length;
    lines.forEach((t, i) => {
      g.font = '1000px Danfo'; const m = g.measureText(t), cap = g.measureText('H').actualBoundingBoxAscent;
      g.save(); g.translate(pad, top + lh * (i + 1) + gap * i); g.scale((W - pad * 2) / (m.actualBoundingBoxRight + m.actualBoundingBoxLeft), lh / cap); g.fillText(t, m.actualBoundingBoxLeft, 0); g.restore();
    });
    g.setTransform(1, 0, 0, 1, 0, 0); this.tex.dispose(); this.tex.needsUpdate = true;
  }

  layout(w: number, h: number, px: number) {
    if (Math.abs(w / h - this.w / this.h) < 0.004 && this.px === px && this.blades.length) return;
    this.px = px; this.w = w; this.h = h; const aspect = w / h; this.n = aspect > 1.05 ? 13 : 16;
    this.paint(aspect, px);
    const old = this.blades.map((b) => b.a); this.blades.forEach((b) => b.mesh.geometry.dispose()); this.group.clear();
    const bh = h / this.n;
    this.blades = Array.from({ length: this.n }, (_, i) => {
      const geo = new THREE.BoxGeometry(w * 1.02, bh * 1.03, bh * 0.045).toNonIndexed(), P = geo.attributes.position, N = geo.attributes.normal;
      const uv = new Float32Array(P.count * 2), f = new Float32Array(P.count);
      for (let k = 0; k < P.count; k++) {
        const y = h / 2 - (i + 0.5) * bh + P.getY(k); uv[k * 2] = P.getX(k) / w + 0.5; uv[k * 2 + 1] = y / h + 0.5; f[k] = Math.abs(N.getZ(k)) > 0.5 ? 1 : 0;
      }
      geo.setAttribute('aUv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('aFace', new THREE.BufferAttribute(f, 1));
      const mesh = new THREE.Mesh(geo, this.mat); mesh.position.y = h / 2 - (i + 0.5) * bh; mesh.frustumCulled = false; mesh.renderOrder = 20; this.group.add(mesh);
      return { mesh, a: old[i] ?? 1.45, v: 0 };
    });
    const fm = new THREE.MeshBasicMaterial({ color: '#f6e9cd', transparent: true }); this.frame = [-1, 1].map((s) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w * 0.012 + 0.012, h * 1.1, bh * 0.16), fm); m.position.set(s * w * 0.5, 0, bh * 0.05); m.renderOrder = 21; this.group.add(m); return m;
    });
  }

  /**
   * open: 0 shut, 1 fully open. stagger: 0..1 wave from top to bottom.
   * py: pointer height in window units, or null. Blades near it get pushed.
   */
  update(dt: number, open: number, stagger: number, py: number | null, alpha: number, day: number) {
    this.mat.uniforms.uAlpha.value = alpha; this.mat.uniforms.uDay.value = day; this.group.visible = alpha > 0.01;
    this.frame.forEach((f) => ((f.material as THREE.MeshBasicMaterial).opacity = alpha));
    if (!this.group.visible) return;
    const bh = this.h / this.n, step = Math.min(dt, 1 / 30);
    this.blades.forEach((b, i) => {
      const q = i / (this.n - 1), o = clamp(open * (1 + stagger) - q * stagger);
      let target = lerp(0.02, 1.5, o);
      if (py !== null) { const d = Math.abs(py - b.mesh.position.y) / bh; target = Math.max(target, 1.02 * Math.exp(-d * d * 0.32)); }
      const before = b.a; b.v += ((target - b.a) * 130 - b.v * 13) * step; b.a += b.v * step;
      if (before > 0.09 && b.a <= 0.09 && b.v < -0.6) this.onClack(clamp(-b.v / 8));
      if (b.a < 0) { b.a = 0; b.v *= -0.25; }
      b.mesh.rotation.x = b.a;
    });
  }
  /** Snap without animating, for reduced motion. */
  set(a: number) { this.blades.forEach((b) => { b.a = a; b.v = 0; }); }
}
