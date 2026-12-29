import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Shared light: night ambient, one sodium street lamp, and the phone torch that follows your pointer. */
export const light = {
  uAmbient: { value: new THREE.Color() }, uDay: { value: 0 }, uPower: { value: 1 },
  uLamp: { value: new THREE.Vector3(-13, 7.5, 7) },
  uTorch: { value: new THREE.Vector3(0, 0, 0) }, uTorchR: { value: 5 }, uTorchI: { value: 0 },
};
export const lightGLSL = `
  uniform vec3 uAmbient,uLamp,uTorch; uniform float uDay,uPower,uTorchR,uTorchI;
  vec3 lit(vec3 N, vec3 W){
    float n=max(dot(N,normalize(vec3(-.45,.7,.65))),0.);
    vec3 L=uAmbient*(.52+.55*n)*mix(.78,1.,uDay);
    vec3 d=uLamp-W; float a=max(dot(N,normalize(d)),0.)/(1.+dot(d,d)*.010);
    L+=vec3(1.,.52,.16)*a*1.5*uPower*(1.-uDay);
    float r=length(W.xy-uTorch.xy);
    L+=vec3(1.,.90,.68)*smoothstep(uTorchR,uTorchR*.15,r)*uTorchI*(.25+.75*max(N.z,0.))*(1.-uDay);
    return L;
  }`;

export const paintMaterial = () => new THREE.ShaderMaterial({
  uniforms: light,
  vertexShader: `attribute vec3 color; varying vec3 vC,vN,vW; void main(){ vC=color; vN=normal; vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vC,vN,vW; ${lightGLSL}
    float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
    float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    void main(){
      // rain streaks and patched emulsion
      float st=ns(vec2(vW.x*3.1,vW.y*.32))*.6+ns(vW.xy*1.4)*.4;
      vec3 c=vC*mix(.72,1.06,smoothstep(.18,.72,st));
      gl_FragColor=vec4(c*lit(normalize(vN),vW),1.);
      #include <colorspace_fragment>
    }`,
});

/** Collects coloured boxes and merges them into a single draw call. */
export class Bricks {
  private g: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, color: string) {
    const c = new THREE.Color(color), g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count;
    const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); this.g.push(g); return this;
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    return this.add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  }
  cyl(x: number, y: number, z: number, r: number, h: number, color: string, seg = 18, rx = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(r, r, h, seg); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz);
    return this.add(g.translate(x, y, z), color);
  }
  build(mat: THREE.Material) { const m = new THREE.Mesh(mergeGeometries(this.g), mat); this.g.forEach((g) => g.dispose()); this.g = []; return m; }
}
