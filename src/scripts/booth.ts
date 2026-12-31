/**
 * The booth. A 193-pixel studio photograph, redrawn as ink dots on the graphics card, so it is sharp at any size.
 * The dots start as a line of sound, gather into the picture, part around the pointer and beat with the song.
 */
const VERT = `#version 300 es
precision highp float; layout(location=0) in vec2 cell; uniform sampler2D tone; uniform vec2 res, ptr, org, size; uniform float time, form, level, cellPx, push; uniform vec4 rings[4]; out float heat; out float alpha;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 uv=cell; float ink=1.-textureLod(tone,uv,0.).r, r=h(cell), beat=level;
  vec2 home=org+uv*size;
  // before the picture there is only sound
  float x=mix(-.06,1.06,fract(r*7.13+cell.x*.37))*res.x, env=sin(clamp(x/res.x,0.,1.)*3.1416), amp=(sin(x*.012+time*1.7)*.5+sin(x*.031-time*2.6)*.3+sin(x*.006+time*.8)*.6)*(.5+.5*sin(x*.0021+3.));
  vec2 wave=vec2(x,res.y*.5+amp*env*res.y*(.17+beat*.2)*(h(cell+3.)*2.-1.));
  float d0=r*.45+distance(uv,vec2(.29,.38))*.32, k=smoothstep(d0,d0+.42,form*1.2); k=k*k*(3.-2.*k); vec2 p=mix(wave,home,k); p.y+=sin(k*3.1416)*(h(cell+9.)-.5)*res.y*.35;
  // rings of sound leave the microphone
  vec2 mic=org+vec2(.80,.565)*size; float lit=0.; for(int i=0;i<4;i++){ if(rings[i].w<=0.) continue; float age=time-rings[i].z; if(age>0.&&age<3.2){ vec2 q=p-rings[i].xy; float l=length(q), w=exp(-pow((l-age*res.y*.42)/(res.y*.045),2.))*exp(-age*1.1)*rings[i].w; p+=q/(l+1.)*w*cellPx*4.2*k; lit+=w; } }
  vec2 q=p-ptr; float l=length(q), R=res.y*.15, f=exp(-l*l/(R*R))*push; p+=q/(l+1.)*f*R*.42;
  float near=exp(-pow(distance(p,mic)/(size.y*.10),2.)), rad=sqrt(max(0.,ink-.03))*.66; rad=mix(.17+.2*r,rad,k); rad*=1.+beat*(.30*r+.5*near)+lit*.25;
  // the paper runs out at the edges
  float e=smoothstep(0.,.10,uv.x)*smoothstep(1.,.80,uv.x)*smoothstep(0.,.05,uv.y); rad*=mix(1.,mix(step(1.-e,h(cell+5.)*.98+.02),1.,.35)*sqrt(e),k);
  heat=clamp(max(near*(.55+beat),max(lit*.75,f*.9))*k+(1.-k)*step(.80,r),0.,1.); alpha=step(.05,rad); gl_PointSize=max(0.,rad*2.*cellPx+1.); gl_Position=vec4(p/res*vec2(2.,-2.)+vec2(-1.,1.),0.,1.); if(rad<.05) gl_Position=vec4(9.);
}`;
const FRAG = `#version 300 es
precision highp float; in float heat; in float alpha; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q), a=1.-smoothstep(1.-fwidth(d)*1.5,1.,d); if(a<=0.) discard; o=vec4(mix(vec3(.024,.024,.028),vec3(.90,.30,.05),heat),1.)*a; }`;
export interface Booth { form: number; still: boolean; stop: () => void; ring: (x?: number, y?: number, a?: number) => void }
export function booth(c: HTMLCanvasElement, calm: boolean, level: () => number): Booth | undefined {
  const g = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!g) return; const P = g.createProgram()!;
  for (const [k, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const x = g.createShader(k)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) { console.warn(g.getShaderInfoLog(x)); return; } g.attachShader(P, x); }
  g.linkProgram(P); g.useProgram(P); const at = new Map<string, WebGLUniformLocation | null>(), u = (n: string) => (at.has(n) || at.set(n, g.getUniformLocation(P, n)), at.get(n)!);
  const small = innerWidth < 760 || innerWidth < innerHeight, rows = small ? 146 : 176, cols = Math.round(rows * 0.7975 * 0.866), cells = new Float32Array(rows * cols * 2); let n = 0; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { cells[n++] = (k + (r % 2 ? 0.75 : 0.25)) / cols; cells[n++] = (r + 0.5) / rows; }
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, cells, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  let scale = 1, slow = 0, then = 0, on = false, dead = false, ready = false, raf = 0, w = 0, h = 0, dpr = 1, org = [0, 0], size = [1, 1], beat = 0, last = 0; const p = { x: -9999, y: -9999, tx: -9999, ty: -9999, push: 0, want: 0 }, rings = new Float32Array(16), t0 = performance.now(), now = () => (performance.now() - t0) / 1000; let slot = 0;
  const self: Booth = { form: calm ? 1 : 0, still: calm, stop: () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener('pointermove', move); g.getExtension('WEBGL_lose_context')?.loseContext(); }, ring: (x, y, a = 1) => { const mx = x ?? org[0] + 0.8 * size[0], my = y ?? org[1] + 0.565 * size[1]; rings.set([mx, my, now(), a], (slot++ % 4) * 4); } };
  const fit = () => { dpr = Math.min(devicePixelRatio, innerWidth < 760 ? 1.75 : 1.25) * scale; w = c.clientWidth * dpr; h = c.clientHeight * dpr; c.width = w; c.height = h; g.viewport(0, 0, w, h); const H = small ? Math.max(h * 0.66, (w * 1.18) / 0.7975) : h * 1.12, W = H * 0.7975; size = [W, H]; org = small ? [(w - W) * 0.42, h * 0.0] : [Math.max(-W * 0.04, w * 0.31 - W / 2), -h * 0.07]; if (calm) raf = requestAnimationFrame(draw); };
  const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); p.tx = (e.clientX - r.left) * dpr; p.ty = (e.clientY - r.top) * dpr; if (p.x < -999) { p.x = p.tx; p.y = p.ty; } p.want = p.ty > 0 && p.ty < h && e.pointerType !== 'touch' ? 1 : 0; };
  const draw = () => { if (dead || !ready || !on) return; const t = now(), dt = t - then; then = t; if (dt > 0.024 && dt < 0.25) slow++; else if (slow) slow -= 0.5; if (slow > 24 && scale > 0.6) { scale *= 0.8; slow = -30; fit(); } p.x += (p.tx - p.x) * 0.14; p.y += (p.ty - p.y) * 0.14; p.push += (p.want - p.push) * 0.06; const v = level(); if (v > beat + 0.13 && t - last > 0.42 && self.form > 0.8) { self.ring(undefined, undefined, 0.45 + v); last = t; } beat += (v - beat) * (v > beat ? 0.5 : 0.1); if (!calm && self.form > 0.95 && t - last > 4.5) { self.ring(undefined, undefined, 0.6); last = t; }
    g.uniform2f(u('res'), w, h); g.uniform2f(u('ptr'), p.x, p.y); g.uniform2f(u('org'), org[0], org[1]); g.uniform2f(u('size'), size[0], size[1]); g.uniform1f(u('time'), calm ? 1 : t); g.uniform1f(u('form'), self.form); g.uniform1f(u('level'), beat); g.uniform1f(u('cellPx'), size[1] / rows / 0.866); g.uniform1f(u('push'), calm ? 0 : p.push * self.form); g.uniform4fv(u('rings[0]'), rings); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.drawArrays(g.POINTS, 0, n / 2); if (!calm) raf = requestAnimationFrame(draw); };
  const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; cancelAnimationFrame(raf); if (on) raf = requestAnimationFrame(draw); }, { rootMargin: '10%' }), ro = new ResizeObserver(fit); addEventListener('pointermove', move, { passive: true });
  const im = new Image(); im.src = c.dataset.tone!; void im.decode().then(() => { if (dead) return; g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); ready = true; c.parentElement!.classList.add('drawn'); ro.observe(c); io.observe(c); }).catch(() => {});
  return self;
}
