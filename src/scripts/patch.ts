/** Lights the patch as thread: height comes from the stitching itself, and the lamp follows the pointer. */
const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 lamp, px; uniform float heat;
float hgt(vec2 u){ return dot(texture(t,u).rgb,vec3(.333))*.75+dot(textureLod(t,u,3.).rgb,vec3(.333))*.9; }
void main(){
  vec4 c=texture(t,v); if(c.a<.01){ o=vec4(0.); return; }
  float a=hgt(v-vec2(px.x,0.)), b=hgt(v+vec2(px.x,0.)), d=hgt(v-vec2(0.,px.y)), e=hgt(v+vec2(0.,px.y));
  // the edge of the patch rolls away from the light
  float ea=textureLod(t,v-vec2(px.x*9.,0.),3.).a-textureLod(t,v+vec2(px.x*9.,0.),3.).a, eb=textureLod(t,v-vec2(0.,px.y*9.),3.).a-textureLod(t,v+vec2(0.,px.y*9.),3.).a;
  vec3 n=normalize(vec3((a-b)*1.7-ea*.8,(d-e)*1.7-eb*.8,1.)); vec3 pos=vec3((v-.5)*vec2(1.35,1.),0.), L=normalize(vec3((lamp-.5)*vec2(1.6,1.3),.42)-pos), H=normalize(L+vec3(0.,0.,1.));
  float dist=length((lamp-v)*vec2(1.35,1.)), fall=mix(.34,1.32,exp(-dist*dist*1.9)), dif=max(dot(n,L),0.), sp=pow(max(dot(n,H),0.),26.);
  vec3 base=pow(c.rgb,vec3(1.12)), col=base*(.20+dif*1.25*fall)+vec3(1.,.96,.88)*sp*(.05+base.r*.55)*fall; col+=vec3(.93,.35,.11)*heat*base*exp(-dist*3.); o=vec4(col*c.a,c.a);
}`;
export function light(el: HTMLElement, calm: boolean, level: () => number) {
  const c = document.createElement('canvas'), g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) return () => {};
  c.width = 836; c.height = 619; g.viewport(0, 0, 836, 619); c.setAttribute('aria-hidden', 'true'); const P = g.createProgram()!; for (const [k, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const x = g.createShader(k)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) return () => {}; g.attachShader(P, x); }
  g.bindAttribLocation(P, 0, 'p'); g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); const u = (n: string) => g.getUniformLocation(P, n), lamp = u('lamp'), heat = u('heat'); g.uniform2f(u('px'), 1 / 1216, 1 / 900);
  let on = false, dead = false, raf = 0, x = 0.2, y = 0.9, mx = 0, my = 0, near = 0, ready = false;
  const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = 1 - (e.clientY - r.top) / r.height; near = e.pointerType === 'touch' ? 0 : performance.now(); };
  let odd = false; const draw = (t: number) => { if (!on || dead || !ready) return; odd = !odd; if (odd && !calm) { raf = requestAnimationFrame(draw); return; } const s = t / 1000, free = performance.now() - near > 2600 || !near, tx = calm ? 0.3 : free ? 0.5 + Math.cos(s * 0.55) * 0.55 : mx, ty = calm ? 0.8 : free ? 0.55 + Math.sin(s * 0.8) * 0.42 : my; x += (tx - x) * 0.13; y += (ty - y) * 0.13; g.uniform2f(lamp, calm ? tx : x, calm ? ty : y); g.uniform1f(heat, level() * 1.6); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.TRIANGLES, 0, 3); if (!calm) raf = requestAnimationFrame(draw); };
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(draw); }); addEventListener('pointermove', move, { passive: true });
  const im = new Image(); im.src = el.dataset.patch!; void im.decode().then(() => { if (dead) return; g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); ready = true; el.append(c); el.classList.add('lit'); io.observe(el); }).catch(() => {});
  return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', move); g.getExtension('WEBGL_lose_context')?.loseContext(); c.remove(); el.classList.remove('lit'); };
}
