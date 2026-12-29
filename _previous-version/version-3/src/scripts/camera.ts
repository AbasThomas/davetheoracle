/**
 * The camera. One picture plane sits behind the whole site and never unloads, so moving
 * between sections and pages is a move between shots, not a cut to a new page.
 *
 * Each photograph has a depth map, which gives parallax and focus. On top of that it is alive:
 * lamps flicker and answer the music, rain falls, water moves, traffic flows.
 */
export interface Scene { id: string; src: string; depth?: string; focal: [number, number]; fx: 'none' | 'beam' | 'rain' | 'water' | 'flow'; tint: 'none' | 'cold' | 'warm' | 'dim'; lamps: number[][] }
interface Loaded { s: Scene; img: WebGLTexture; dep: WebGLTexture; aspect: number }

const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform vec2 r, mouse; uniform float time, level, mixer, expo, lit, shade, whip, win; uniform sampler2D glyph; uniform vec4 glyphBox;
uniform sampler2D imgA, depA, imgB, depB; uniform vec4 setA, setB; uniform vec4 camA, camB; uniform vec4 lampsA[6], lampsB[6]; uniform vec3 toneA, toneB;
// set = focal x, focal y, aspect, fx     cam = push, blur, drift, unused
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fog(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15; }
vec3 kelvin(float k){ return k<.5?vec3(.93,.97,1.):k<1.5?vec3(1.,.66,.30):vec3(.42,.92,1.); }

vec3 look(sampler2D t, vec2 uv, float blur){
  if(blur<.35) return texture(t,uv).rgb;
  vec3 c=vec3(0.); float w=0.; vec2 px=blur*vec2(1.,setA.z)/2048.; float l=max(0.,log2(blur)-1.6);
  for(int i=0;i<14;i++){ float a=float(i)*2.39996+h(gl_FragCoord.xy)*1.2, q=sqrt((float(i)+.5)/14.); vec3 s=textureLod(t,uv+vec2(cos(a),sin(a))*q*px,l).rgb; float b=.4+dot(s,s); c+=s*b; w+=b; }
  return c/w;
}
vec3 shot(sampler2D img, sampler2D dep, vec4 set, vec4 cam, vec4 lamps[6], vec3 tone){
  float a=r.x/r.y, b=set.z; vec2 f=set.xy; vec2 s=a>b?vec2(1.,b/a):vec2(a/b,1.); float z=1.07+cam.x*.16;
  // frame the photo around its subject, then never let the frame leave the photo
  vec2 half_=.5*s/z, c=clamp(mix(vec2(.5),f,.85),half_,1.-half_); vec2 uv=c+(v-.5)*s/z; uv.x+=whip*.5*s.x;
  float d=texture(dep,uv).r; vec2 sway=(mouse-.5)*vec2(.030,.018)+vec2(sin(time*.13+cam.z),cos(time*.11+cam.z))*.004;
  for(int i=0;i<2;i++){ vec2 u=uv-sway*(d-.3)*s; u=f+(u-f)*(1.-cam.x*.13*(d-.15)); d=mix(d,texture(dep,u).r,.7); if(i==1) uv=u; }
  float fx=set.w;
  if(fx>2.5&&fx<3.5&&uv.y<.212){ float k=(.212-uv.y)/.212; float w1=sin(uv.y*mix(900.,120.,k)+time*1.7+n(uv*vec2(26.,60.))*5.), w2=sin(uv.x*70.+time*.8+uv.y*220.); uv+=vec2(w1*.0016+w2*.0009,w1*.0022)*(.3+k*1.6); }
  uv=clamp(uv,.001,.999);
  vec3 col=look(img,uv,cam.y+abs(whip)*26.);
  if(fx>3.5){ float band=smoothstep(.255,.285,uv.y)*smoothstep(.40,.34,uv.y); float t1=n(vec2(uv.x*9.-time*2.6,uv.y*150.)), t2=n(vec2(uv.x*5.+time*1.7,uv.y*90.+9.)); float hot=smoothstep(.28,.75,dot(col,vec3(.333))); col*=1.+band*hot*(t1*1.5+t2*.8-.9); }
  col=col*tone;
  // lamps: a halo, an anamorphic streak, and a beam that turns towards the pointer
  vec2 m=c+(mouse-.5)*s/z;
  for(int i=0;i<6;i++){ vec4 L=lamps[i]; if(L.z<=0.) continue; float on=smoothstep(float(i)*.24,float(i)*.24+.03,lit)*(1.-.75*step(.5,fract(sin(floor(lit*46.)+float(i)*3.)*41.))*step(float(i)*.24,lit)*(1.-smoothstep(float(i)*.24+.05,float(i)*.24+.12,lit)));
    vec2 q=(uv-L.xy)*vec2(b,1.); float r2=dot(q,q), near=exp(-length((m-L.xy)*vec2(b,1.))*3.2), pulse=.8+.1*sin(time*(1.3+float(i)*.37)+float(i)*4.)+level*1.5+near*.55; vec3 k=kelvin(L.w)*L.z*pulse*on;
    col+=k*(.0011/(r2+.0035)+.085*exp(-abs(q.y)*150.)*exp(-abs(q.x)*3.4)+.03*exp(-r2*16.));
    if(fx>.5&&fx<1.5){ vec2 dir=normalize((m-L.xy)*vec2(b,1.)+vec2(.0001,-.02)), e=q/(length(q)+.0001); float cone=smoothstep(.955,1.,dot(e,dir)); col+=k*cone*exp(-length(q)*2.1)*(.10+.24*fog(q*3.5+vec2(time*.07,-time*.05)))*(.55+level); }
  }
  if(fx>1.5&&fx<2.5){ float w=0.; for(int i=0;i<3;i++){ float sc=16.+float(i)*13.; vec2 g=vec2(v.x*a+v.y*.09,v.y)*vec2(sc*1.8,sc*.12); g.y+=time*(3.4-float(i)*.55)+h(vec2(floor(g.x),float(i)))*9.; float id=h(floor(g)+float(i)*17.); vec2 fr=fract(g); w+=step(.72,id)*smoothstep(.14,.0,abs(fr.x-.5))*smoothstep(.0,.3,fr.y)*smoothstep(1.,.55,fr.y)*(.32-.08*float(i)); } col+=vec3(.62,.78,.92)*w*.42; }
  return col;
}
void main(){
  vec3 A=shot(imgA,depA,setA,camA,lampsA,toneA), col=A;
  if(mixer>.001){ vec3 B=shot(imgB,depB,setB,camB,lampsB,toneB); float l=clamp(dot(B,vec3(.4)),0.,1.); float k=smoothstep(0.,1.,clamp(mixer*1.7-.7+l*.7*step(.001,mixer),0.,1.)); k=mix(k,1.,smoothstep(.85,1.,mixer)); col=mix(A,B,k)+B*(1.-k)*k*.35; }
  // one grade across every photograph: cool shadows, warm light, soft shoulder
  float y=dot(col,vec3(.3,.59,.11)); col=mix(vec3(y),col,.80); col=mix(col*vec3(.86,.97,1.12),col*vec3(1.05,1.,.93),smoothstep(.08,.65,y)); col=max(col-.012,0.); col=1.-exp(-col*1.42);
  col*=mix(.42,1.,smoothstep(1.15,.25,length((v-.5)*vec2(1.25,1.15)))); col*=mix(1.,.30+.70*smoothstep(0.,.62,v.y),.75); col*=1.-shade;
  if(win>.001){ float a=r.x/r.y; vec2 g=(v-.5)*vec2(1.,1./a)*glyphBox.z/win+glyphBox.xy; float t=max(fwidth(g.x)*900.,.05), k=texture(glyph,vec2(g.x,g.y*glyphBox.w)).r; if(g.x<0.||g.x>1.||g.y<0.||g.y*glyphBox.w>1.) k=0.; col=mix(vec3(.055,.059,.063),col*1.25,smoothstep(.5-min(t,.35),.5+min(t,.35),k)); }
  col=mix(vec3(0.),col,expo); col+=(h(gl_FragCoord.xy+fract(time*13.)*97.)-.5)*.045*(.35+expo*.65); o=vec4(col,1.);
}`;
const TONE = { none: [1, 1, 1], cold: [0.94, 1, 1.08], warm: [0.60, 0.57, 0.62], dim: [0.55, 0.57, 0.61] }, FX = { none: 0, beam: 1, rain: 2, water: 3, flow: 4 };
const ease = (t: number) => t * t * (3 - 2 * t), clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));

export class Camera {
  /** expo and lit are animated by the opening titles. */
  view = { expo: 0, lit: 0, shade: 0, blur: 0, push: 0, win: 0 }; level = 0; mouse = { x: 0.5, y: 0.5 }; onShot: (id: string) => void = () => {}; now = '';
  private g: WebGL2RenderingContext; private prog: WebGLProgram; private u = new Map<string, WebGLUniformLocation | null>(); private stock = new Map<string, Promise<Loaded>>(); private a?: Loaded; private b?: Loaded; private t0 = 0; private span = 1.3; private whipDir = 0; private pushA = 0; private pushB = 0; private queue = ''; private m = { x: 0.5, y: 0.5 }; private live = true; private scale = 1; private slow = 0; private last = 0; private cur = { blur: 0, shade: 0, push: 0 }; private box = [0.5, 0.5, 1, 1];
  constructor(private canvas: HTMLCanvasElement, private scenes: Scene[], private calm: boolean) {
    const g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw new Error('no webgl'); this.g = g; const p = (this.prog = g.createProgram()!);
    for (const [t, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x) ?? 'shader'); g.attachShader(p, x); }
    g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    for (const [i, n] of ['imgA', 'depA', 'imgB', 'depB', 'glyph'].entries()) g.uniform1i(this.at(n), i); this.scale = Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 1.25);
    addEventListener('resize', () => this.size()); this.size(); requestAnimationFrame(this.tick);
  }
  private at(n: string) { if (!this.u.has(n)) this.u.set(n, this.g.getUniformLocation(this.prog, n)); return this.u.get(n)!; }
  private size() { const w = Math.round(innerWidth * this.scale), h = Math.round((this.canvas.clientHeight || innerHeight) * this.scale); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  private texture(src: TexImageSource, mips = true) { const g = this.g, t = g.createTexture()!; g.activeTexture(g.TEXTURE5); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); if (mips) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mips ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; }
  load(id: string) {
    const s = this.scenes.find((x) => x.id === id) ?? this.scenes[0]; let p = this.stock.get(s.id); if (p) return p;
    p = (async () => { const get = async (u: string) => { const i = new Image(); i.src = u; await i.decode(); return i; }; const [im, dp] = await Promise.all([get(s.src), s.depth ? get(s.depth) : null]);
      // a tall portrait is set to one side of a wide studio wall made from its own backdrop
      if (im.naturalWidth / im.naturalHeight < 1.35) { const c = innerWidth < innerHeight ? this.upright(im) : this.studio(im); return { s: innerWidth < innerHeight ? { ...s, focal: [0.5, 0.5], lamps: [] } : s, img: this.texture(c.pic), dep: this.texture(c.depth), aspect: c.pic.width / c.pic.height }; }
      return { s, img: this.texture(im), dep: this.texture(dp ?? this.flat()), aspect: im.naturalWidth / im.naturalHeight }; })();
    this.stock.set(s.id, p); p.catch(() => this.stock.delete(s.id)); return p;
  }
  private flat() { const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d')!; x.fillStyle = '#555'; x.fillRect(0, 0, 2, 2); return c; }
  private studio(im: HTMLImageElement) {
    const W = 2048, H = 1152, pic = document.createElement('canvas'), depth = document.createElement('canvas'); pic.width = W; pic.height = H; depth.width = 512; depth.height = 288; const x = pic.getContext('2d')!, d = depth.getContext('2d')!;
    const h = H * 1.08, w = (im.naturalWidth / im.naturalHeight) * h, left = W * 0.62 - w / 2, cut = document.createElement('canvas'); cut.width = W; cut.height = H; const k = cut.getContext('2d')!;
    x.filter = 'blur(70px)'; x.drawImage(im, 0, 0, im.naturalWidth * 0.1, im.naturalHeight * 0.7, -120, -120, left + w * 0.3 + 120, H + 240); x.drawImage(im, im.naturalWidth * 0.9, 0, im.naturalWidth * 0.1, im.naturalHeight * 0.7, left + w * 0.6, -120, W - left - w * 0.6 + 120, H + 240); x.filter = 'none';
    k.drawImage(im, left, 0, w, h); k.globalCompositeOperation = 'destination-in'; const g = k.createLinearGradient(left, 0, left + w, 0); [[0, 0], [0.16, 1], [0.84, 1], [1, 0]].forEach(([o, a]) => g.addColorStop(o, `rgba(0,0,0,${a})`)); k.fillStyle = g; k.fillRect(0, 0, W, H); x.drawImage(cut, 0, 0);
    // a bright backdrop is brought down to a dark studio: light stays on the face and falls away behind
    const tiny = document.createElement('canvas'); tiny.width = tiny.height = 8; const ty = tiny.getContext('2d')!; ty.drawImage(im, 0, 0, 8, 8); const px = ty.getImageData(0, 0, 8, 8).data, wall = ([0, 7, 8, 15].reduce((a, i) => a + px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2], 0) / 12 / 255); if (wall > 0.35) { x.globalCompositeOperation = 'multiply'; const f = x.createRadialGradient(W * 0.62, H * 0.42, H * 0.12, W * 0.62, H * 0.45, W * 0.62), lo = Math.round(255 * (1 - wall * 0.86)); f.addColorStop(0, '#f2f2f2'); f.addColorStop(0.26, `rgb(${Math.round(lo + (255 - lo) * 0.5)},${Math.round(lo + (255 - lo) * 0.52)},${Math.round(lo + (255 - lo) * 0.56)})`); f.addColorStop(1, `rgb(${lo},${lo},${lo + 6})`); x.fillStyle = f; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
    d.fillStyle = '#1a1a1a'; d.fillRect(0, 0, 512, 288); const e = d.createRadialGradient(0.62 * 512, 150, 20, 0.62 * 512, 150, 150); e.addColorStop(0, '#fff'); e.addColorStop(0.5, '#ccc'); e.addColorStop(1, 'rgba(26,26,26,0)'); d.fillStyle = e; d.fillRect(0, 0, 512, 288); return { pic, depth };
  }
  /** The same portrait for a phone: the whole head, high in the frame, with room for the name below. */
  private upright(im: HTMLImageElement) {
    const W = 1152, H = 2048, pic = document.createElement('canvas'), depth = document.createElement('canvas'); pic.width = W; pic.height = H; depth.width = 288; depth.height = 512; const x = pic.getContext('2d')!, d = depth.getContext('2d')!, r = im.naturalHeight / im.naturalWidth, w = W * Math.max(1.12, 1.35 / Math.max(1, r)), h = w * r, top = H * 0.07, cut = document.createElement('canvas'); cut.width = W; cut.height = H; const k = cut.getContext('2d')!;
    x.filter = 'blur(80px)'; x.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * 0.12, -200, -200, W + 400, H + 400); x.filter = 'none'; k.drawImage(im, (W - w) / 2, top, w, h); k.globalCompositeOperation = 'destination-in'; const g = k.createLinearGradient(0, top, 0, top + h); [[0, 0], [0.1, 1], [0.8, 1], [1, 0]].forEach(([o, a]) => g.addColorStop(o, `rgba(0,0,0,${a})`)); k.fillStyle = g; k.fillRect(0, 0, W, H); x.drawImage(cut, 0, 0);
    x.globalCompositeOperation = 'multiply'; const f = x.createRadialGradient(W / 2, H * 0.34, W * 0.2, W / 2, H * 0.36, H * 0.66); f.addColorStop(0, '#f0f0f0'); f.addColorStop(0.4, '#8a8e94'); f.addColorStop(1, '#121417'); x.fillStyle = f; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; d.fillStyle = '#1a1a1a'; d.fillRect(0, 0, 288, 512); const e = d.createRadialGradient(144, 190, 20, 144, 200, 170); e.addColorStop(0, '#fff'); e.addColorStop(0.6, '#bbb'); e.addColorStop(1, 'rgba(26,26,26,0)'); d.fillStyle = e; d.fillRect(0, 0, 288, 512); return { pic, depth };
  }
  /** Lettering that the picture shows through. */
  letters(text: string) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1024); x.fillStyle = '#fff'; x.font = '600 1000px Host'; x.letterSpacing = '-85px'; const m = x.measureText(text), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; x.font = `600 ${(1000 * 1960) / w}px Host`; x.letterSpacing = `${(-85 * 1960) / w}px`; const n = x.measureText(text), top = (1024 - n.actualBoundingBoxAscent) / 2; x.fillText(text, 44 + n.actualBoundingBoxLeft, top + n.actualBoundingBoxAscent);
    const t = this.texture(c, false); this.g.activeTexture(this.g.TEXTURE4); this.g.bindTexture(this.g.TEXTURE_2D, t);
    // end the zoom inside the right-hand stroke of the 0: find its middle
    const row = x.getImageData(0, 512, 2048, 1).data, runs: [number, number][] = []; let s = -1; for (let i = 0; i < 2048; i++) { const on = row[i * 4] > 128; if (on && s < 0) s = i; if (!on && s >= 0) { runs.push([s, i]); s = -1; } } const z = runs[2] ?? runs[0] ?? [1000, 1048]; this.box = [(z[0] + z[1]) / 2 / 2048, 0.25, 1, 2];
  }
  /** Move to another shot. `whip` pans across, otherwise the lights of the next picture arrive first. */
  async to(id: string, whip = 0) {
    if (this.now === id) return; this.now = id; this.onShot(id); const n = await this.load(id).catch(() => undefined); if (!n || this.now !== id) return;
    if (!this.a) { this.a = n; this.pushA = this.view.push; return; } if (this.b) { if (this.mix() < 0.5) { this.b = undefined; } else { this.a = this.b; this.b = undefined; } } if (this.a === n) return;
    this.b = n; this.t0 = performance.now(); this.whipDir = this.calm ? 0 : whip; this.span = this.calm ? 0.01 : whip ? 1.15 : 1.7;
  }
  get ready() { return !!this.a; }
  private mix() { return this.b ? clamp((performance.now() - this.t0) / 1000 / this.span) : 0; }
  set running(v: boolean) { this.live = v; }
  private set(k: 'A' | 'B', l: Loaded, push: number, i: number) {
    const g = this.g, s = l.s; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, l.img); g.activeTexture(g.TEXTURE1 + i); g.bindTexture(g.TEXTURE_2D, l.dep);
    g.uniform4f(this.at(`set${k}`), s.focal[0], s.focal[1], l.aspect, FX[s.fx]); g.uniform4f(this.at(`cam${k}`), push, this.cur.blur, s.id.length * 1.7, 0); const t = TONE[s.tint]; g.uniform3f(this.at(`tone${k}`), t[0], t[1], t[2]); const f = new Float32Array(24); s.lamps.slice(0, 6).forEach((q, n) => f.set(q, n * 4)); g.uniform4fv(this.at(`lamps${k}[0]`), f);
  }
  private tick = (now: number) => {
    requestAnimationFrame(this.tick); const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; if (!this.live || document.hidden || !this.a) return; const g = this.g, v = this.view, k = 1 - Math.exp(-dt * 5);
    // if the machine struggles, draw fewer pixels rather than fewer frames
    if (dt > 0.026) this.slow++; else this.slow = Math.max(0, this.slow - 1); if (this.slow > 40 && this.scale > 0.6) { this.scale *= 0.82; this.slow = 0; this.size(); }
    this.m.x += (this.mouse.x - this.m.x) * (1 - Math.exp(-dt * 3.2)); this.m.y += (this.mouse.y - this.m.y) * (1 - Math.exp(-dt * 3.2)); this.cur.blur += (v.blur - this.cur.blur) * k; this.cur.shade += (v.shade - this.cur.shade) * k; this.cur.push += (v.push - this.cur.push) * (1 - Math.exp(-dt * 7));
    const raw = this.mix(), m = ease(raw); if (this.b) this.pushB = this.cur.push; else this.pushA = this.cur.push;
    g.viewport(0, 0, this.canvas.width, this.canvas.height); g.useProgram(this.prog); this.set('A', this.a, this.pushA, 0); this.set('B', this.b ?? this.a, this.b ? this.pushB : this.pushA, 2);
    g.uniform2f(this.at('r'), this.canvas.width, this.canvas.height); g.uniform2f(this.at('mouse'), this.calm ? 0.5 : this.m.x, this.calm ? 0.5 : 1 - this.m.y); g.uniform1f(this.at('time'), this.calm ? 3 : (now / 1000) % 900); g.uniform1f(this.at('level'), this.level); g.uniform1f(this.at('mixer'), this.b ? (this.whipDir ? +(raw > 0.5) : m) : 0); g.uniform1f(this.at('whip'), this.whipDir && this.b ? this.whipDir * (raw < 0.5 ? ease(raw * 2) * 0.55 : -(1 - ease(raw * 2 - 1)) * 0.55) : 0);
    g.uniform1f(this.at('expo'), v.expo); g.uniform1f(this.at('lit'), v.lit); g.uniform1f(this.at('shade'), this.cur.shade); g.uniform1f(this.at('win'), v.win); g.uniform4f(this.at('glyphBox'), this.box[0] + (0.5 - this.box[0]) * (1 / (1 + Math.max(0, v.win - 1.06) * 1.6)), this.box[1], this.box[2], this.box[3]); g.drawArrays(g.TRIANGLES, 0, 3);
    if (this.b && raw >= 1) { this.a = this.b; this.b = undefined; this.pushA = this.pushB; }
  };
}
