import * as THREE from 'three';
import { Bricks, light, paintMaterial } from './paint';
import { rand } from '../lib/math';

/** Everything behind the block: rusted roofs, a few towers, lights, and the wires across the street. */
export function buildCity(blockWidth: number, blockHeight: number) {
  const g = new THREE.Group(), b = new Bricks();
  const walls = ['#d9b98a', '#c9d3b0', '#e8d9c0', '#9fc4c9', '#d99a86', '#cbb7d6'], roofs = ['#a4452f', '#8a3527', '#b85a36', '#7d4a3c', '#6f7f8f'];
  const pts: number[] = []; let n = 0;
  for (let row = 0; row < 11; row++) {
    const z = -12 - row * 8.5 - row * row * 0.35;
    for (let x = -70 - row * 7; x < 70 + row * 7; ) {
      const s = ++n, w = 5 + rand(s) * 6, tall = row > 3 && rand(s * 3) > 0.88;
      const h = tall ? 14 + rand(s * 5) * 18 : 3 + rand(s * 5) * (row < 2 ? 2.4 : 5);
      if (!(Math.abs(x + w / 2) < blockWidth / 2 + 3 && row === 0)) {
        b.box(x + w / 2, h / 2, z, w, h, 6, walls[Math.floor(rand(s * 7) * walls.length)]);
        if (!tall) {
          const r = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1).rotateY(Math.PI / 4).scale(w * 0.78, 1.6 + rand(s) * 1.1, 4.9).translate(x + w / 2, h + 0.9, z);
          b.add(r, roofs[Math.floor(rand(s * 11) * roofs.length)]);
        } else b.box(x + w / 2, h + 0.2, z, w + 0.5, 0.4, 6.4, '#f0e4cc');
        const lights = tall ? 9 : 2;
        for (let i = 0; i < lights; i++) if (row > 0 && rand(s * 13 + i) > 0.35) pts.push(x + 0.8 + rand(s * 17 + i) * (w - 1.6), 1 + rand(s * 19 + i) * (h - 1.6), z + 3.05);
      }
      x += w + 0.7 + rand(s * 23) * 1.8;
    }
  }
  b.box(0, -0.35, -75, 420, 0.3, 150, '#4b3f5e');
  // a mast and a church tower to break the line
  b.box(34, 16, -52, 0.35, 32, 0.35, '#d94f3d'); for (let i = 0; i < 5; i++) b.box(34, 8 + i * 5, -52, 2.4 - i * 0.3, 0.16, 0.16, '#f6e9cd');
  b.box(-46, 9, -62, 4.6, 20, 4.6, '#f6e9cd'); b.add(new THREE.ConeGeometry(3.5, 7, 4).rotateY(Math.PI / 4).translate(-46, 22.5, -62), '#a4452f');
  b.box(-46, 27.4, -62, 0.2, 3, 0.2, '#fff6e0'); b.box(-46, 27.9, -62, 1.5, 0.2, 0.2, '#fff6e0');
  g.add(b.build(paintMaterial()));

  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const u = { ...light, uScale: { value: 1 }, uTime: { value: 0 } };
  const lamps = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `uniform float uScale,uTime; varying float vR; void main(){ vR=fract(sin(dot(position.xy,vec2(12.98,78.23)))*43758.5); vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=max(1.5,uScale*.75/-m.z); }`,
    fragmentShader: `uniform float uPower,uDay,uTime; varying float vR; void main(){ vec3 c=vR>.7?vec3(.72,.98,.90):vR>.62?vec3(1.,.42,.66):vec3(1.,.72,.30); gl_FragColor=vec4(c,(.55+.45*step(.03,fract(uTime*.05+vR)))*uPower*(1.-uDay)); 
      #include <colorspace_fragment>
    }`,
  }));
  lamps.frustumCulled = false; g.add(lamps);

  // NEPA wires
  const wires: number[] = [], H = blockHeight;
  for (let k = 0; k < 6; k++) {
    const y = 9 + k * 0.5 + (k % 2) * 0.3, z = 4 + k * 0.35, sag = 1.6 + k * 0.35;
    for (let i = 0; i < 40; i++) for (const j of [i, i + 1]) { const q = j / 40; wires.push(-34 + q * 68, y + k * 0.2 * q + (q - 0.5) ** 2 * 4 * sag - sag, z); }
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 30; i++) for (const j of [i, i + 1]) { const q = j / 30; wires.push(blockWidth / 2 - 0.5 - q * blockWidth * (0.7 + k * 0.1), H + 1.4 + (q - 0.5) ** 2 * 4 - 1 + q * k, 0.5 + k * 0.3); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  const wm = new THREE.LineBasicMaterial({ color: '#120b3c', transparent: true, opacity: 0.8 });
  g.add(new THREE.LineSegments(wg, wm));
  return { group: g, update(t: number, px: number) { u.uTime.value = t; u.uScale.value = px; } };
}
