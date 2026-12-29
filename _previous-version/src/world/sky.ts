import * as THREE from 'three';
import { lerp } from '../lib/math';

/** Sky and light through the night. Hours after midnight run past 24. */
const keys: { t: number; top: string; mid: string; low: string; amb: string; day: number }[] = [
  { t: 22.0, top: '#1d1360', mid: '#45309c', low: '#d8663a', amb: '#6353c2', day: 0 },
  { t: 24.5, top: '#160f4c', mid: '#33237e', low: '#8c3a62', amb: '#4d3fa6', day: 0 },
  { t: 28.7, top: '#0f0a38', mid: '#20175e', low: '#4a3190', amb: '#3f3590', day: 0 },
  { t: 29.6, top: '#2f3796', mid: '#8a6cc4', low: '#ff9a7c', amb: '#8d7cc0', day: 0.35 },
  { t: 30.1, top: '#6fb7ee', mid: '#f7c9b4', low: '#ffcf87', amb: '#ffe2c4', day: 0.9 },
  { t: 30.5, top: '#8fd2f7', mid: '#ffe3cc', low: '#ffd592', amb: '#fff0de', day: 1 },
];
const cols = keys.map((k) => ({ top: new THREE.Color(k.top), mid: new THREE.Color(k.mid), low: new THREE.Color(k.low), amb: new THREE.Color(k.amb) }));

export class Sky {
  readonly ambient = new THREE.Color();
  day = 0;
  readonly mesh: THREE.Mesh;
  private u = {
    uTop: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uLow: { value: new THREE.Color() },
    uDay: { value: 0 }, uTime: { value: 0 }, uHorizon: { value: 0.3 }, uRes: { value: new THREE.Vector2(1, 1) }, uHit: { value: 0 },
  };
  constructor() {
    const m = new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`,
      fragmentShader: `
        varying vec2 vUv; uniform vec3 uTop,uMid,uLow; uniform float uDay,uTime,uHorizon,uHit; uniform vec2 uRes;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        void main(){
          float y=(vUv.y-uHorizon)/(1.-uHorizon);
          vec3 c=mix(uLow,uMid,smoothstep(-.05,.34,y));
          c=mix(c,uTop,smoothstep(.25,1.,y));
          // stars, thinned by the city glow
          vec2 g=vUv*uRes/7.; vec2 id=floor(g); float r=h(id);
          float s=step(.9965,r)*smoothstep(.5,.0,length(fract(g)-.5))*smoothstep(.15,.7,y);
          c+=s*(.55+.45*sin(uTime*2.+r*900.))*(1.-uDay);
          // coarse print dot near the horizon, like a cheap club flyer
          vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(uRes.y/170.);
          float d=length(fract(q)-.5), k=smoothstep(.55,-.05,y)*.62;
          c=mix(c,mix(uLow*1.08,uLow,uDay),step(d,k*.62)*.35);
          c+=uHit*vec3(.10,.07,.02);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -10;
  }
  resize(w: number, h: number) { this.u.uRes.value.set(w, h); }
  update(hour: number, time: number, horizon: number, hit: number) {
    let i = 0; while (i < keys.length - 2 && hour > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], k = Math.min(1, Math.max(0, (hour - a.t) / (b.t - a.t)));
    this.u.uTop.value.lerpColors(cols[i].top, cols[i + 1].top, k);
    this.u.uMid.value.lerpColors(cols[i].mid, cols[i + 1].mid, k);
    this.u.uLow.value.lerpColors(cols[i].low, cols[i + 1].low, k);
    this.ambient.lerpColors(cols[i].amb, cols[i + 1].amb, k);
    this.day = lerp(a.day, b.day, k);
    this.u.uDay.value = this.day; this.u.uTime.value = time; this.u.uHorizon.value = horizon; this.u.uHit.value = hit;
  }
}
