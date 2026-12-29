/**
 * A portrait you light yourself. The picture is turned into a surface once,
 * then relit every frame, so the pointer behaves like a lamp in a dark studio.
 *
 * With a photograph: brightness gives the surface, and the photo keeps its own detail.
 * Without one: a plain sculpted figure stands in, so the composition can be judged.
 */
const VERT = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;

const FIGURE = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec2 r;
float el(vec3 p, vec3 s){ float k=length(p/s); return k*(k-1.)/length(p/(s*s)); }
float cap(vec3 p, vec3 a, vec3 b, float R){ vec3 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-R; }
float mn(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float mx(float a,float b,float k){ return -mn(-a,-b,k); }
float skull(vec3 p){
  float h=el(p-vec3(0.,.24,.02),vec3(.735,.84,.86));
  h=mn(h,el(p-vec3(0.,-.26,.0),vec3(.615,.60,.62)),.36);
  return h;
}
float skin(vec3 p){
  vec3 q=vec3(sqrt(p.x*p.x+.004),p.yz);
  float h=skull(p);
  // ears, seen from behind: a thin cupped edge
  float ear=el(q-vec3(.775,-.055,.02),vec3(.085,.225,.12)); ear=mx(ear,-el(q-vec3(.80,-.05,-.10),vec3(.05,.15,.08)),.04);
  h=mn(h,ear,.07);
  h=mn(h,cap(p,vec3(0.,-.5,-.02),vec3(0.,-1.9,-.12),.455),.24);
  h=mn(h,cap(q,vec3(.16,-1.05,.20),vec3(1.0,-1.98,-.05),.20),.42);   // shoulders rising into the neck
  h=mx(h,-cap(p,vec3(0.,-.62,.60),vec3(0.,-1.45,.52),.055),.16);      // the line of the spine
  return h;
}
float cloth(vec3 p){
  vec3 q=vec3(sqrt(p.x*p.x+.03),p.yz);
  float s=cap(q,vec3(.22,-1.80,-.10),vec3(1.60,-2.28,-.20),.50);
  s=mn(s,el(p-vec3(0.,-3.1,-.15),vec3(1.75,1.35,.95)),.6);
  s=mn(s,cap(q,vec3(1.72,-2.5,-.36),vec3(2.0,-4.2,-.2),.50),.35);
  // a high knitted collar, following the neck
  float c=max(skin(p)-.062,p.y+1.17+.10*p.z-.16*p.x*p.x); c=mx(c,-(skin(p)-.004),.03);
  s=mn(s,c,.16);
  s+=.012*sin(p.x*5.+p.y*3.2+sin(p.y*4.)*1.4)*smoothstep(-1.7,-2.6,p.y);
  return s;
}
float map(vec3 p){ return min(skin(p),cloth(p)); }
void main(){
  vec2 u=(v*2.-1.)*vec2(r.x/r.y,1.);
  vec3 ro=vec3(0.,-.62,9.2), rd=normalize(vec3(u*.232,-1.)); float t=6.5,d; bool hit=false;
  for(int i=0;i<110;i++){ d=map(ro+rd*t); if(d<.0012){hit=true;break;} t+=d*.82; if(t>13.) break; }
  if(!hit){ o=vec4(.5,.5,0.,0.); return; }
  vec3 p=ro+rd*t; vec2 e=vec2(.0035,0.);
  vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));
  float ao=0.,w=1.; for(int i=1;i<6;i++){ float h=.07*float(i); ao+=(h-map(p+n*h))*w; w*=.72; }
  float sk=step(skin(p),cloth(p)); float hair=step(abs(skull(p)),.02)*step(-.60+.05*cos(p.x*5.)+.34*smoothstep(.38,.70,abs(p.x)),p.y);
  o=vec4(n.xy*.5+.5, clamp(1.-ao*1.15,0.,1.), sk>.5?(hair>.5?.8:1.):.6);
}`;

const LIGHT = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform sampler2D tex; uniform vec2 r, texR, lamp; uniform float photo, expo, time, zoom, shift; uniform vec3 ink;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec2 fit(vec2 c){ // object-fit: cover, with a focal point
  float a=r.x/r.y, b=texR.x/texR.y; vec2 s=a>b?vec2(1.,b/a):vec2(a/b,1.); vec2 f=vec2(.5,.56);
  return clamp((c-.5)*s/zoom + f + (.5-f)*s + vec2(shift*s.x,0.),0.,1.);
}
// a tall photograph in a wide frame: keep the whole head, stand it to one side, and carry its wall outwards
vec2 tall(vec2 c){ float k=max(texR.x/texR.y/(r.x/r.y),.84); return vec2((c.x-.5+shift)*k*(r.x/r.y)/(texR.x/texR.y)/zoom+.5, 1.-(1.-c.y)*k/zoom); }
vec3 grade(vec3 im){ return pow(mix(vec3(dot(im,vec3(.3,.59,.11))),im,.42)*vec3(.95,.995,1.06),vec3(.9)); }
void main(){
  float a=r.x/r.y; bool st=photo>.5&&a>texR.x/texR.y*1.2; vec2 uv=photo>.5?(st?tall(v):fit(v)):vec2(((v.x-.5+shift)*a/zoom)/(texR.x/texR.y)+.5,(v.y-.5)/zoom+.5);
  vec2 q=(v-.5)*vec2(a,1.), L=(lamp-.5)*vec2(a,1.); vec3 col;
  // backdrop: a painted wall, lit from low behind
  vec2 c0=vec2(-shift*a,.02); float wall=exp(-dot(q-c0,q-c0)*2.6)*.165+exp(-dot(q-L,q-L)*3.)*.05;
  vec3 bg=ink+vec3(.80,.90,1.)*wall;
  if(photo>.5){
    float in_=st?smoothstep(0.,.16,uv.x)*smoothstep(1.,.84,uv.x):1.; vec3 im=texture(tex,uv).rgb; vec2 px=1.5/texR; float l=dot(im,vec3(.3,.59,.11));
    float dx=dot(texture(tex,uv+vec2(px.x,0.)).rgb-texture(tex,uv-vec2(px.x,0.)).rgb,vec3(.33)), dy=dot(texture(tex,uv+vec2(0.,px.y)).rgb-texture(tex,uv-vec2(0.,px.y)).rgb,vec3(.33));
    vec3 n=normalize(vec3(-dx*2.2,-dy*2.2,1.)); vec3 d=vec3(L-q,.5); float k=max(dot(n,normalize(d)),0.)/(1.+dot(d.xy,d.xy)*2.4);
    vec3 wl=(texture(tex,vec2(.03,.97)).rgb+texture(tex,vec2(.97,.97)).rgb+texture(tex,vec2(.03,.72)).rgb+texture(tex,vec2(.97,.72)).rgb)*.25;
    float flat_=normalize(d).z/(1.+dot(d.xy,d.xy)*2.4); im=mix(grade(wl)*(.46+.8*flat_),grade(im)*(.46+.8*k),in_);
    float pale=smoothstep(.22,.75,dot(wl,vec3(.333))); col=im*mix(1.12,.74,pale)*mix(.34,1.,smoothstep(0.,.42,v.y));
  } else {
    vec4 g=(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)?vec4(.5,.5,0.,0.):texture(tex,uv);
    float m=smoothstep(.02,.45,g.a); vec2 nn=(g.xy*2.-1.); vec3 n=vec3(nn,sqrt(max(0.,1.-dot(nn,nn)))); float ao=g.b, sk=smoothstep(.88,.94,g.a), hr=smoothstep(.68,.74,g.a)*(1.-sk);
    vec3 P=vec3(q,.0), K=vec3(L.x*1.35,L.y*1.1+.10,.62), d=K-P; float fall=1./(1.+dot(d,d)*.95); d=normalize(d);
    float dif=max(dot(n,d),0.), wrap=max((dot(n,d)+.25)/1.25,0.); vec3 V=vec3(0.,0.,1.), H=normalize(d+V);
    float gl=pow(max(dot(n,H),0.),mix(9.,34.,sk)), fr=pow(1.-n.z,3.);
    float left=pow(max(dot(n,normalize(vec3(-1.,.28,-.16))),0.),2.2), right=pow(max(dot(n,normalize(vec3(1.,.12,-.32))),0.),2.6);
    vec3 base=mix(vec3(.062,.066,.072),vec3(.128,.103,.094),sk); float gr=h(floor(uv*texR*.55)); base=mix(base,vec3(.036,.037,.041)+gr*.034,hr);
    col=base*(.05+wrap*fall*4.1)*mix(.25,1.,ao)+vec3(.86,.94,1.)*gl*fall*mix(mix(.05,.10,hr),.36,sk)*ao;
    col+=vec3(.70,.84,.96)*left*mix(mix(.22,.46,hr),.74,sk)*ao+vec3(.62,.74,.86)*right*mix(mix(.10,.22,hr),.34,sk)*ao+vec3(.5,.62,.72)*fr*.035;
    col=mix(bg,col,m);
  }
  float vig=smoothstep(1.25,.25,length(q*vec2(.82,1.))); col*=mix(.55,1.,vig);
  col=mix(ink,col,expo); col+=(h(gl_FragCoord.xy+fract(time)*91.)-.5)*.020*expo;
  o=vec4(col,1.);
}`;

const compile = (g: WebGL2RenderingContext, fs: string) => {
  const p = g.createProgram()!;
  for (const [t, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, fs]] as const) { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x) ?? 'shader'); g.attachShader(p, x); }
  g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); return p;
};

export class Portrait {
  /** Animate these from outside. lampX and lampY are 0..1 across the frame. */
  view = { expo: 0, zoom: 1, shift: 0, lampX: 0.2, lampY: 0.75 };
  private g: WebGL2RenderingContext; private lit: WebGLProgram; private tex: WebGLTexture; private size: [number, number] = [1, 1];
  private u: Record<string, WebGLUniformLocation | null> = {}; private raf = 0; private cur = { x: 0.2, y: 0.75 }; private seen = true; private ro: ResizeObserver; private io: IntersectionObserver;
  private photo = 0; private dead = false;

  constructor(private canvas: HTMLCanvasElement, private follow: () => { x: number; y: number } | null) {
    const g = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) throw new Error('no webgl');
    this.g = g; const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.lit = compile(g, LIGHT); this.tex = g.createTexture()!;
    for (const n of ['tex', 'r', 'texR', 'lamp', 'photo', 'expo', 'time', 'zoom', 'shift', 'ink']) this.u[n] = g.getUniformLocation(this.lit, n);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas); this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; }); this.io.observe(canvas); this.resize();
  }
  private params() { const g = this.g; for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); }

  async load(src?: string) {
    const g = this.g;
    if (src) {
      const im = new Image(); im.decoding = 'async'; im.src = src; await im.decode(); if (this.dead) return; this.photo = 1; this.size = [im.naturalWidth, im.naturalHeight];
      g.bindTexture(g.TEXTURE_2D, this.tex); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); this.params();
    } else {
      const [w, h] = (this.size = [1720, 1100]), p = compile(g, FIGURE); g.bindTexture(g.TEXTURE_2D, this.tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); this.params();
      const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tex, 0); g.viewport(0, 0, w, h);
      g.useProgram(p); g.uniform2f(g.getUniformLocation(p, 'r'), w, h); g.drawArrays(g.TRIANGLES, 0, 3); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.deleteProgram(p);
    }
    this.tick(performance.now());
  }
  private resize() { const d = Math.min(devicePixelRatio, 1.6), w = Math.max(1, Math.round(this.canvas.clientWidth * d)), h = Math.max(1, Math.round(this.canvas.clientHeight * d)); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } }
  private tick = (now: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.tick); if (!this.seen || document.hidden) return;
    const g = this.g, f = this.follow() ?? { x: this.view.lampX, y: this.view.lampY }; this.cur.x += (f.x - this.cur.x) * 0.07; this.cur.y += (f.y - this.cur.y) * 0.07;
    g.viewport(0, 0, this.canvas.width, this.canvas.height); g.useProgram(this.lit); g.bindTexture(g.TEXTURE_2D, this.tex);
    g.uniform2f(this.u.r, this.canvas.width, this.canvas.height); g.uniform2f(this.u.texR, ...this.size); g.uniform2f(this.u.lamp, this.cur.x, this.cur.y);
    g.uniform1f(this.u.photo, this.photo); g.uniform1f(this.u.expo, this.view.expo); g.uniform1f(this.u.time, (now / 1000) % 60); g.uniform1f(this.u.zoom, this.view.zoom); g.uniform1f(this.u.shift, this.view.shift); g.uniform3f(this.u.ink, 0.0549, 0.0588, 0.0627);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); this.g.getExtension('WEBGL_lose_context')?.loseContext(); }
}
