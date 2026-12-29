/* Motor de los vídeos. Cada plano es una foto 3D (decorados.py) puesta en relieve con la posición de cada punto, así la cámara se
   puede mover por dentro. Encima van los personajes del juego, letras de azulejo en 3D, luces, polvo y los subtítulos.
   Todo depende solo del instante: se puede pintar un fotograma suelto o repartirlos entre varias páginas. */
import * as T from 'three';
import { RoundedBoxGeometry } from '/three/examples/jsm/geometries/RoundedBoxGeometry.js';
export const W = 1080, H = 1920, FPS = 30, TAU = Math.PI * 2;
export const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mez = (a, b, t) => a + (b - a) * t, paso = (a, b, t) => { t = cl((t - a) / (b - a)); return t * t * (3 - 2 * t); }, tramo = (a, b, t) => cl((t - a) / (b - a));
export const CURVA = { l: t => t, s: t => t * t * (3 - 2 * t), fuera: t => 1 - (1 - t) ** 3, dentro: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, rebote: t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; } };
export const azar = s => { let a = (s * 2654435761 + 12345) >>> 0; const f = (x = 0, y = 1) => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return x + (y - x) * (((t ^ (t >>> 14)) >>> 0) / 4294967296); }; return f; };
const semilla = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h % 100000; };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const V = (x, y, z) => new T.Vector3(x, y, z);
/* valor en t de una lista [[t, valor, curva], ...]; el valor puede ser número o lista */
export function clave(L, t) { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t < L[i][0]) { const [a, x] = L[i - 1], [b, y, c] = L[i], k = CURVA[c || 's']((t - a) / (b - a)); return Array.isArray(x) ? x.map((v, j) => mez(v, y[j], k)) : mez(x, y, k); } return L[L.length - 1][1]; }

/* ------------------------------------------------------------------ sombreadores */
const VPLA = `varying vec2 u;varying vec3 P;varying float dd;attribute vec2 uv2;attribute float dis;uniform vec3 pos0;void main(){u=uv2;P=position;dd=dis*distance(position,cameraPosition)/distance(position,pos0);gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const FPLA = `precision highp float;varying vec2 u;varying vec3 P;varying float dd;uniform sampler2D A,B,HA,HB;uniform float mezcla,brillo,halo,sat,foco,ap,lado;uniform vec4 onda;uniform vec3 tinte,ondaC;uniform vec3 cen[16];uniform float on[16];uniform int n;uniform vec2 px;float rel=0.;
#ifdef FONDO
/* La malla da el rayo; aquí se busca qué punto de la foto cae en él, avanzando de lo cercano a lo lejano. Así los filos salen enteros en vez de estirarse,
   y lo que la foto no vio (detrás de un filo) se rellena con el fondo de al lado, en espejo. */
uniform sampler2D Z,MM;uniform mat4 cam0;uniform vec3 pos0;
vec2 pide(vec3 r,vec3 c,float d){float b=dot(c,r),s=-b+sqrt(max(0.,b*b-dot(c,c)+d*d));vec4 q=cam0*vec4(cameraPosition+r*s,1.);return q.xy/q.w*.5+.5;}
vec2 busca(vec2 m,vec3 p){vec3 c=cameraPosition-pos0,r=normalize(p-cameraPosition);float d=m.x;vec2 a=u;
for(int i=0;i<7;i++){a=pide(r,c,d);float z=min(texture2D(Z,a).r,90.);if(z>80.)return pide(r,c,min(m.x,z)); /* cielo: se queda pegado a lo más cercano, con su borde suave */
bool tras=z<d*.95;if(!tras&&z<=d*1.02&&d>m.x*1.04){vec2 q=px*2.2;tras=min(min(texture2D(Z,a+vec2(q.x,0.)).r,texture2D(Z,a-vec2(q.x,0.)).r),min(texture2D(Z,a+vec2(0.,q.y)).r,texture2D(Z,a-vec2(0.,q.y)).r))<d*.95;}
if(tras){vec2 e=px*5.,g=vec2(texture2D(Z,a+vec2(e.x,0.)).r-texture2D(Z,a-vec2(e.x,0.)).r,texture2D(Z,a+vec2(0.,e.y)).r-texture2D(Z,a-vec2(0.,e.y)).r);g+=.0001;if(dot(g,g)<1e-4){e=px*14.;g=vec2(texture2D(Z,a+vec2(e.x,0.)).r-texture2D(Z,a-vec2(e.x,0.)).r,texture2D(Z,a+vec2(0.,e.y)).r-texture2D(Z,a-vec2(0.,e.y)).r)+.0001;}g=normalize(g)*px;
for(int k=1;k<=20;k++){float f=float(k)*2.;if(texture2D(Z,a+g*f).r>=d*.95){rel=1.;return a+g*(f*1.6+5.);}}rel=1.;return u;}
if(z<=d*1.02)return a;d=z;}return a;}
#endif
/* el desenfoque ya viene hecho en los niveles de la textura (ver niveles) */
vec4 lee(sampler2D S,vec2 q,float l){return textureLod(S,q,max(BAS,l<2.?l*.5:l-1.));}
void main(){float D=dd,l=clamp(log2(1.+abs(D-foco)/D*ap*14.),0.,4.5);float m=mezcla;
vec4 a=vec4(0.),b=vec4(0.);vec3 ha=vec3(0.),hb=vec3(0.);
#ifdef DOS
#define SUMA(U,L) a+=lee(A,U,L);b+=lee(B,U,L);ha+=texture2D(HA,U).rgb;hb+=texture2D(HB,U).rgb;
#else
#define SUMA(U,L) a+=lee(A,U,L);ha+=texture2D(HA,U).rgb;
#endif
#ifdef FONDO
vec2 mm=texture2D(MM,u).rg;if(distance(cameraPosition,pos0)<.035||mm.y<mm.x*1.05||l>1.5){SUMA(u,l)}else{vec3 dx=dFdx(P),dy=dFdy(P);for(int i=0;i<2;i++){vec2 o=i==0?vec2(.25,.2):vec2(-.25,-.2);rel=0.;vec2 U=busca(mm,P+dx*o.x+dy*o.y);float L=max(l,rel*2.6);SUMA(U,L)}a*=.5;b*=.5;ha*=.5;hb*=.5;}
#else
SUMA(u,l)
#endif
#ifdef DOS
float bor=0.;if(onda.w>0.){float q=distance(P*vec3(1.,.75,1.),onda.xyz*vec3(1.,.75,1.));m=max(m,1.-smoothstep(onda.w*.72,onda.w,q));bor=exp(-pow((q-onda.w*.9)/(.35+onda.w*.10),2.));}
for(int i=0;i<16;i++){if(i>=n)break;float d=max(abs(P.x-cen[i].x),abs(P.z-cen[i].z));m=max(m,on[i]*(1.-smoothstep(.485*lado,.515*lado,d)));}
vec3 c=mix(a.rgb,b.rgb,m);vec3 h=mix(ha,hb,m);c+=ondaC*bor*(.25+c)*a.a;a.a=mix(a.a,b.a,m); /* lo que falta en la otra foto deja ver el cielo */
#else
vec3 c=a.rgb;vec3 h=ha;
#endif
h*=halo;c=1.-(1.-c)*(1.-h*.9);float y=dot(c,vec3(.3,.59,.11));c=mix(vec3(y),c,sat)*brillo*tinte;gl_FragColor=vec4(c,1.-(1.-a.a)*(1.-max(h.r,h.g)*.9));}`; /* color ya multiplicado por su opacidad */
const VACT = `varying vec2 u;varying vec3 P;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
/* personaje: lo tapa lo que tenga delante en la foto; luz de ambiente de abajo arriba y un filo de contraluz */
const FACT = `precision highp float;varying vec2 u;varying vec3 P;uniform sampler2D A,Z;uniform mat4 cam0;uniform vec3 pos0,luz,suelo,filo;uniform vec2 dir,px;uniform float al,tapa,sat,nit,techo;
void main(){vec4 c=texture2D(A,u);if(c.a<.004)discard;float o=1.;if(tapa>0.&&P.z<techo){vec4 q=cam0*vec4(P,1.);vec2 s=q.xy/q.w*.5+.5;float d=distance(P,pos0);o=0.;for(int i=0;i<4;i++){vec2 k=s+vec2(i<2?-.0004:.0004,(i==0||i==2)?-.00022:.00022);o+=step(d,texture2D(Z,k).r+tapa)*.25;}if(o<=0.)discard;}
vec3 r=c.rgb/max(c.a,.001);if(nit>0.){vec4 v=texture2D(A,u+vec2(px.x,0.))+texture2D(A,u-vec2(px.x,0.))+texture2D(A,u+vec2(0.,px.y))+texture2D(A,u-vec2(0.,px.y));if(v.a>3.9)r=clamp(r+(r-v.rgb*.25)*nit,0.,1.);}
float y=dot(r,vec3(.3,.59,.11));r=mix(vec3(y),r,sat);r*=mix(suelo,luz,smoothstep(.0,.62,u.y));float e=c.a*(1.-texture2D(A,u+dir*px*9.).a)*.75+c.a*(1.-texture2D(A,u+dir*px*4.).a)*.5;r=1.-(1.-r)*(1.-filo*clamp(e,0.,1.));gl_FragColor=vec4(r,1.)*c.a*o*al;}`;
const FSOM = `precision highp float;varying vec2 u;uniform sampler2D A;uniform float al;uniform vec3 col;void main(){float l=1.2+u.y*4.2;float a=(textureLod(A,u,l).a*2.+textureLod(A,u+vec2(.012,.0)*(.5+u.y),l).a+textureLod(A,u-vec2(.012,.0)*(.5+u.y),l).a)*.25;gl_FragColor=vec4(col,1.)*a*al*(1.-u.y*.55);}`;
const FMAN = `precision highp float;varying vec2 u;uniform float al;uniform vec3 col;void main(){float d=length(u-.5)*2.;gl_FragColor=vec4(col,1.)*al*pow(max(0.,1.-d),1.6);}`;

/* ------------------------------------------------------------------ personajes */
const CAM = { u: 3.4 };   /* píxeles del lienzo por unidad de juego */
class Actor {
  constructor(M, o) {
    Object.assign(this, { esc: 1, acc: 'nada', x: 0, y: -7, z: 0, gesto: [[0, 'idle']], ver: [[0, 1]], voces: [], fase: semilla(o.id + (o.k || '')) % 60 / 10, sombra: 1, tapa: 0, alt: 0, u: CAM.u }, o); this.M = M; this.q = { ...VB.cast.REST }; this.parp = 1 + (this.fase % 2);
    const w = Math.round(330 * this.u), h = Math.round(330 * this.u); this.c = lienzo(w, h); this.g = this.c.getContext('2d'); this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.NoColorSpace; this.t.generateMipmaps = true; this.t.minFilter = T.LinearMipmapLinearFilter; this.t.premultiplyAlpha = true;
    this.m = new T.ShaderMaterial({ vertexShader: VACT, fragmentShader: FACT, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { A: { value: this.t }, Z: { value: null }, cam0: { value: new T.Matrix4() }, pos0: { value: V() }, luz: { value: V(1, 1, 1) }, suelo: { value: V(1, 1, 1) }, filo: { value: V(0, 0, 0) }, dir: { value: new T.Vector2(-.6, .8) }, px: { value: new T.Vector2(1 / w, 1 / h) }, al: { value: 1 }, tapa: { value: 0 }, techo: { value: this.techo ?? 1e3 } /* por encima de esta altura ya nada lo tapa: se asoma */, sat: { value: 1 }, nit: { value: .35 } } });
    this.p = new T.Mesh(M.cuadro, this.m); this.ms = new T.ShaderMaterial({ vertexShader: VACT, fragmentShader: FSOM, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { A: { value: this.t }, al: { value: .5 }, col: { value: V(.10, .02, .10) } } });
    this.s = new T.Mesh(M.suelo.clone(), this.ms); this.mm = new T.ShaderMaterial({ vertexShader: VACT, fragmentShader: FMAN, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { al: { value: .55 }, col: { value: V(.08, .01, .08) } } }); this.n = new T.Mesh(M.charco, this.mm);
  }
  val(k, t) { const v = this[k]; return typeof v === 'function' ? v(t) : Array.isArray(v) ? clave(v, t) : v; }
  /* un paso de los muelles: gesto de base, lo que pida el guion y la boca según la voz */
  anda(t, dt) {
    if (this.img) return;
    let m = this.gesto[0], sig = null; for (const g of this.gesto) if (t >= g[0]) m = g; const C = VB.cast, mv = m[1], tt = t - m[0], base = typeof mv === 'string' ? C.MOVES[mv](mv === 'ole' || mv === 'shock' ? tt : t + this.fase, this.fase) : typeof mv === 'function' ? mv(tt, t) : mv, to = { ...C.REST, ...base, ...(m[2] || {}) };
    if (this.pose) Object.assign(to, this.pose(t, to) || {});
    if (to.yaw === undefined || (base.yaw === undefined && !(m[2] && 'yaw' in m[2]) && !this.pose)) to.yaw = (to.gx || 0) * 8;
    let habla = 0; for (const id of this.voces) { const v = this.M.voz[id], f = Math.floor((t - v.a) * FPS + .5); if (f >= 0 && f < v.boca.length) { habla = Math.max(habla, v.boca[f]); } if (t > v.a - .1 && t < v.b + .1) this.charla = t; }
    if (habla > .08) { to.open = cl(habla * .85 + .08); to.sq = (to.sq || 0) - habla * .035; to.tilt = (to.tilt || 0) + Math.sin(t * 9 + this.fase) * .035; to.hop = (to.hop || 0) + habla * 3; }
    this.parp -= dt; if (this.parp < -.13) this.parp = 1.4 + (Math.sin(t * 77 + this.fase * 9) * .5 + .5) * 2.4; if (this.parp < 0 && to.eye > .3) to.eye = .05;
    for (const k in C.REST) this.q[k] = mez(this.q[k], to[k], 1 - Math.exp(-dt * (C.SOFT[k] || 15) * (k === 'open' && habla ? 2.2 : 1)));
  }
  pinta(P, t) {
    const v = cl(this.val('ver', t)), M = this.M; this.p.visible = v > .003; this.s.visible = this.n.visible = v > .003 && this.sombra > 0; if (v <= .003) return;
    const g = this.g, u = this.u, w = this.c.width, h = this.c.height, x = this.val('x', t), y = this.val('y', t), z = this.val('z', t), e = this.val('esc', t), alt = this.val('alt', t), gi = this.val('giro', t) || 0; if (!this.img || !this.hecho) { this.hecho = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(u, 0, 0, u, w / 2, h - 30 * u); if (this.antes) this.antes(g, t, this); if (this.img) { const i = this.img, k = this.alto * 100 / i.height; g.drawImage(i, -i.width * k / 2, -i.height * k, i.width * k, i.height * k); } else VB.cast.draw(g, this.id, this.val('acc', t), { ...this.q }); if (this.despues) this.despues(g, t, this); this.t.needsUpdate = true; }
    const L = (typeof P.luz === 'function' ? P.luz(t, this) : P.luz) || {};
    const A = 3.3 * e; this.p.position.set(x, y, z + alt - .30 * e); this.p.scale.set(A, 1, A); this.p.rotation.set(0, gi, 0, 'XYZ'); if (gi && this.eje) { const r = V(0, 0, this.eje * e); const r2 = r.clone().applyAxisAngle(V(0, 1, 0), gi); this.p.position.add(r).sub(r2); }
    const U = this.m.uniforms, k = P.tinteA ? P.tinteA(t) : 1; U.al.value = v; U.luz.value.set(...(this.luz || L.arriba || [1, 1, 1])).multiplyScalar(k); U.suelo.value.set(...(this.suelo || L.abajo || [.86, .8, .86])).multiplyScalar(k); U.filo.value.set(...(this.filo || L.filo || [0, 0, 0])); U.dir.value.set(...(L.dir || [-.6, .8])); U.sat.value = L.sat ?? 1; U.tapa.value = this.val('tapa', t); if (this.val('tapa', t) > 0) { U.Z.value = P.foto.prof; U.cam0.value.copy(P.foto.mat); U.pos0.value.copy(P.foto.pos); }
    if (this.sombra) { const s = L.sombra || [.55, .75, .42], b = this.s.geometry.attributes.position, zz = z + .012, a = A * .5, y0 = y + .02; const put = (i, X, Y) => b.setXYZ(i, X, Y, zz); /* pies en el suelo, cabeza tumbada hacia atrás */ const f0 = .30 / 3.3; const top = (k, sx) => [x + sx * a + s[0] * k * A, y0 + s[1] * k * A]; const lo = -f0, hi = 1 - f0; put(0, ...top(hi, -1)); put(1, ...top(hi, 1)); put(2, ...top(lo, -1)); put(3, ...top(lo, 1)); b.needsUpdate = true; const sub = cl(1 - (alt + this.q.hop / 100) * .55, .15, 1); this.ms.uniforms.al.value = s[2] * v * this.sombra * sub * (1 - Math.abs(gi)); this.mm.uniforms.al.value = .62 * v * sub * this.sombra; this.n.position.set(x, y - .02, zz); this.n.scale.set(1.25 * e * mez(.8, 1, sub), .50 * e, 1); }
    this.q0 = [x, y, z + alt, e];
  }
  boca(t) { const C = VB.cast.CAST[this.id].face, x = this.val('x', t), e = this.val('esc', t); return V(x + .02, this.val('y', t) - .25, this.val('z', t) + this.val('alt', t) + (-C.y - 22) / 100 * e); }
}

/* ------------------------------------------------------------------ foto en relieve */
class Foto {
  constructor(M, n) { this.M = M; this.n = n; }
  /* niveles de la foto cada vez más desenfocados: el k mide 1/2^k y lleva un disco de 2 píxeles suyos, sumado en luz lineal para que las bombillas hagan círculo */
  niveles(im) {
    let w = im.width, h = im.height; const c = lienzo(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(256).map((_, i) => (i / 255) ** 2.2), d0 = new Uint8Array(d.length), R = [{ data: d0, width: w, height: h }]; let a = new Float32Array(w * h * 4);
    for (let i = 0; i < a.length; i += 4) { const o = d[i + 3] / 255; a[i] = L[d[i]] * o; a[i + 1] = L[d[i + 1]] * o; a[i + 2] = L[d[i + 2]] * o; a[i + 3] = o; d0[i] = d[i] * o; d0[i + 1] = d[i + 1] * o; d0[i + 2] = d[i + 2] * o; d0[i + 3] = d[i + 3]; }
    const K = []; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const p = Math.min(1, Math.max(0, 2.6 - Math.hypot(x, y))); if (p) K.push([x, y, p]); } const T8 = new Uint8Array(4097).map((_, i) => Math.round((i / 4096) ** (1 / 2.2) * 255));
    for (let n = 1; n < 6; n++) {
      const W2 = w >> 1, H2 = h >> 1, b = new Float32Array(W2 * H2 * 4), o = new Uint8ClampedArray(W2 * H2 * 4);
      for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) for (let e = 0; e < 4; e++) { const k = (y * 2 * w + x * 2) * 4 + e; b[(y * W2 + x) * 4 + e] = (a[k] + a[k + 4] + a[k + w * 4] + a[k + w * 4 + 4]) / 4; }
      for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { let r = 0, v = 0, z = 0, q = 0, s = 0; for (let i = 0; i < K.length; i++) { const f = K[i], X = Math.min(W2 - 1, Math.max(0, x + f[0])), Y = Math.min(H2 - 1, Math.max(0, y + f[1])), k = (Y * W2 + X) * 4, p = f[2]; r += b[k] * p; v += b[k + 1] * p; z += b[k + 2] * p; q += b[k + 3] * p; s += p; } const k = (y * W2 + x) * 4; if (q > 1e-4) { const f = q / s; o[k] = T8[Math.min(4096, r / q * 4096 | 0)] * f; o[k + 1] = T8[Math.min(4096, v / q * 4096 | 0)] * f; o[k + 2] = T8[Math.min(4096, z / q * 4096 | 0)] * f; } o[k + 3] = q / s * 255; }
      R.push({ data: new Uint8Array(o.buffer), width: W2, height: H2 }); a = b; w = W2; h = H2;
    }
    return R;
  }
  async carga() {
    const n = this.n, J = this.J = await (await fetch(`/deco/${n}.json`)).json(), tex = async (f, mip) => { const im = await createImageBitmap(await (await fetch(`/deco/${f}`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', imageOrientation: 'flipY' }), t = new T.Texture(im); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.needsUpdate = true; if (!mip) return t; const N = this.niveles(im), q = new T.DataTexture(N[0].data, im.width, im.height); q.mipmaps = N; q.generateMipmaps = false; q.colorSpace = T.NoColorSpace; q.minFilter = T.LinearMipmapLinearFilter; q.magFilter = T.LinearFilter; q.needsUpdate = true; return q; };
    this.A = await tex(n + '.png', 1); this.H = await tex(n + '-h.png'); const p = new Float32Array(await (await fetch(`/deco/${n}.pos`)).arrayBuffer()), { pw, ph } = J; this.pos = V(...J.cam); this.mira = V(...J.mira);
    const c = this.cam0 = new T.PerspectiveCamera(2 * Math.atan(18 / J.lente * J.h / J.w) * 180 / Math.PI, J.w / J.h, .05, 300); c.up.set(0, 0, 1); c.position.copy(this.pos); c.lookAt(this.mira); c.updateMatrixWorld(); this.mat = new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    /* cielo: donde no hay nada, el punto se manda lejos en la misma dirección */
    const uv = new Float32Array(pw * ph * 2), r = V(); this.D = new Float32Array(pw * ph);
    /* en los filos la posición es media de dos cosas y no cae en su píxel: se cambia por la del vecino bueno más próximo */
    const mal = new Uint8Array(pw * ph); for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const k = j * pw + i; if (p[k * 3] !== p[k * 3]) continue; r.set(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]); const d = r.distanceTo(this.pos); r.project(c); if (d < .4 || Math.hypot((r.x + 1) / 2 * J.w - i * 4 - 2.5, (1 - r.y) / 2 * J.h - j * 4 - 2.5) > J.w * .0025 + 1.6) mal[k] = 1; }
    for (let v = 0; v < 6; v++) for (let k = 0; k < mal.length; k++) if (mal[k]) for (const e of [1, -1, pw, -pw]) { const q = k + e; if (q >= 0 && q < mal.length && !mal[q] && p[q * 3] === p[q * 3]) { p[k * 3] = p[q * 3]; p[k * 3 + 1] = p[q * 3 + 1]; p[k * 3 + 2] = p[q * 3 + 2]; mal[k] = 0; break; } }
    for (let k = 0; k < mal.length; k++) if (mal[k]) p[k * 3] = NaN;
    /* el cielo es transparente: cada punto suyo se queda a la distancia de lo más cercano que haya, y así los filos no se estiran al mover la cámara */
    const lej = new Float32Array(pw * ph), cola = []; for (let k = 0; k < lej.length; k++) if (p[k * 3] === p[k * 3]) { lej[k] = Math.hypot(p[k * 3] - J.cam[0], p[k * 3 + 1] - J.cam[1], p[k * 3 + 2] - J.cam[2]); cola.push(k); }
    for (let a = 0; a < cola.length; a++) { const k = cola[a], i = k % pw; for (const [e, ok] of [[1, i < pw - 1], [-1, i > 0], [pw, k + pw < lej.length], [-pw, k >= pw]]) if (ok && !lej[k + e]) { lej[k + e] = lej[k]; cola.push(k + e); } }
    for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const k = j * pw + i, x = (i * 4 + 2.5) / J.w, y = 1 - (j * 4 + 2.5) / J.h; uv[k * 2] = x; uv[k * 2 + 1] = y; if (p[k * 3] !== p[k * 3]) { r.set(x * 2 - 1, y * 2 - 1, .5).unproject(c).sub(this.pos).normalize().multiplyScalar(lej[k] || 60).add(this.pos); p[k * 3] = r.x; p[k * 3 + 1] = r.y; p[k * 3 + 2] = r.z; } this.D[k] = Math.hypot(p[k * 3] - J.cam[0], p[k * 3 + 1] - J.cam[1], p[k * 3 + 2] - J.cam[2]); }
    /* lo cercano se ensancha una celda para que su filo de verdad caiga siempre dentro de la malla; el sombreador recorta por donde toca */
    { const D0 = this.D.slice(); for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) { const k = j * pw + i; let m = D0[k]; for (let y = Math.max(0, j - 1); y <= Math.min(ph - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(pw - 1, i + 1); x++) m = Math.min(m, D0[y * pw + x]); if (m < D0[k] * .94) { const f = m / D0[k]; for (let e = 0; e < 3; e++) p[k * 3 + e] = J.cam[e] + (p[k * 3 + e] - J.cam[e]) * f; } } }
    /* el borde de la rejilla se estira hasta el filo de la foto */
    const ix = new Uint32Array((pw - 1) * (ph - 1) * 6); let q = 0; for (let j = 0; j < ph - 1; j++) for (let i = 0; i < pw - 1; i++) { const a = j * pw + i; ix[q++] = a; ix[q++] = a + pw; ix[q++] = a + 1; ix[q++] = a + 1; ix[q++] = a + pw; ix[q++] = a + pw + 1; }
    const g = this.g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv2', new T.BufferAttribute(uv, 2)); 
    /* distancia suavizada, solo para el desenfoque: sin esto los filos salen en escalera */
    let s1 = this.D.map(Math.log); for (let v = 0; v < 2; v++) for (const [e, N, M2] of [[1, pw, ph], [pw, ph, pw]]) { const o = new Float32Array(s1.length), f = e === 1 ? pw : 1; for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) { let s = 0; for (let k = -3; k <= 3; k++) s += s1[j * f + Math.min(N - 1, Math.max(0, i + k)) * e]; o[j * f + i * e] = s / 7; } s1 = o; }
    g.setAttribute('dis', new T.BufferAttribute(s1.map(Math.exp), 1)); g.setIndex(new T.BufferAttribute(ix, 1)); g.boundingSphere = new T.Sphere(V(), 1e4);
    try { const b = await fetch(`/deco/${n}.prof`); if (b.ok) { const h = new Uint16Array(await b.arrayBuffer()), f = new Uint16Array(h.length); for (let j = 0; j < J.h; j++) f.set(h.subarray(j * J.w, (j + 1) * J.w), (J.h - 1 - j) * J.w); 
        const w = J.w, h2 = J.h, hf = v => { const e = v >> 10 & 31, m = v & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : m * 2 ** -24; }, tab = new Float32Array(65536).map((_, i) => i < 32768 ? hf(i) : 0); let z = new Float32Array(f.length); for (let k = 0; k < z.length; k++) z[k] = tab[f[k]];
        /* en los filos la distancia es media de lo de delante y lo de detrás: se le da la de uno de los dos */
        const o = z.slice(); for (let y = 1; y < h2 - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x, v = o[k]; let a = 1e3, b = 0; for (let j = -w; j <= w; j += w) for (let i = -1; i <= 1; i++) { const q = o[k + j + i]; if (q < a) a = q; if (q > b) b = q; } if (b > a * 1.04 && v > a * 1.01 && v < b * .99) z[k] = v * v < a * b ? a : b; }
        /* las rendijas de menos de siete píxeles se dan por pintadas en lo de delante: si no, parpadean */
        const pasa = (s, mayor) => { for (const [e, N, Q, fi] of [[1, w, h2, w], [w, h2, w, 1]]) { const d = s.slice(); for (let j = 0; j < Q; j++) for (let i = 3; i < N - 3; i++) { const k = j * fi + i * e; let v = s[k]; for (let q = -3; q <= 3; q++) { const c = s[k + q * e]; if (mayor ? c > v : c < v) v = c; } d[k] = v; } s = d; } return s; }; const cie = pasa(pasa(z, false), true); for (let k = 0; k < z.length; k++) if (cie[k] < z[k] * .95) z[k] = cie[k];
        /* lo más cercano y lo más lejano alrededor de cada celda de 4 píxeles: donde se parecen no hay filo y no se busca nada */
        const cw = w >> 2, ch = h2 >> 2; let mn = new Float32Array(cw * ch).fill(1e3), mx = new Float32Array(cw * ch);
        for (let y = 0; y < ch * 4; y++) for (let x = 0; x < cw * 4; x++) { const v = z[y * w + x], k = (y >> 2) * cw + (x >> 2); if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
        for (const [e, N, Q] of [[1, cw, ch], [cw, ch, cw]]) { const a = mn.slice(), b = mx.slice(), fi = e === 1 ? cw : 1; for (let j = 0; j < Q; j++) for (let i = 0; i < N; i++) for (let k = -3; k <= 3; k++) { const o = j * fi + i * e, q = j * fi + Math.min(N - 1, Math.max(0, i + k)) * e; if (a[q] < mn[o]) mn[o] = a[q]; if (b[q] > mx[o]) mx[o] = b[q]; } }
        this.prof = new T.DataTexture(z, w, h2, T.RedFormat, T.FloatType); this.prof.minFilter = this.prof.magFilter = T.NearestFilter; this.prof.needsUpdate = true;
        const D = new Float32Array(cw * ch * 2); for (let k = 0; k < mn.length; k++) { D[k * 2] = mn[k]; D[k * 2 + 1] = mx[k]; } this.mm = new T.DataTexture(D, cw, ch, T.RGFormat, T.FloatType); this.mm.minFilter = this.mm.magFilter = T.NearestFilter; this.mm.needsUpdate = true; } } catch (e) { console.log('fondo', n, String(e)); }
    return this;
  }
}

/* ------------------------------------------------------------------ motor */
export class Motor {
  constructor(voz, esc = 1) {
    this.voz = Object.fromEntries(voz.frases.map(f => [f.id, f])); this.frases = voz.frases; this.esc = esc; this.w = Math.round(W * esc); this.h = Math.round(H * esc); this.planos = []; this.sonidos = []; this.efectos = []; this.dur = voz.fin + .4; this.golpes = []; this.fotos = {}; this.tapas = []; this.fundidos = [];
    const c = this.gl = lienzo(this.w, this.h), R = this.R = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: false, preserveDrawingBuffer: true }); R.setSize(this.w, this.h, false); R.outputColorSpace = T.LinearSRGBColorSpace; R.setClearColor(0x120812); this.c = lienzo(this.w, this.h); this.g = this.c.getContext('2d', { willReadFrequently: true }); document.body.append(this.c);
    this.cam = new T.PerspectiveCamera(40, W / H, .05, 400); this.cam.up.set(0, 0, 1);
    /* cuadro vertical con los pies abajo; suelo y mancha de contacto */
    const q = this.cuadro = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, 0, 1, .5, 0, 1, -.5, 0, 0, .5, 0, 0]), 3)); q.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]), 2)); q.setIndex([0, 2, 1, 1, 2, 3]); q.boundingSphere = new T.Sphere(V(), 1e4);
    this.suelo = q.clone(); this.suelo.boundingSphere = new T.Sphere(V(), 1e4); const z = this.charco = q.clone(); z.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, .5, 0, .5, .5, 0, -.5, -.5, 0, .5, -.5, 0]), 3)); z.boundingSphere = new T.Sphere(V(), 1e4);
    this.cc = lienzo(540, 960); this.cg = this.cc.getContext('2d'); this.ct = new T.CanvasTexture(this.cc); this.ct.colorSpace = T.NoColorSpace; this.cm = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { A: { value: this.ct } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,.999,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D A;void main(){gl_FragColor=vec4(texture2D(A,u).rgb,1.);}' })); this.cm.frustumCulled = false; this.cm.renderOrder = -10;
  }
  async arranca() { await Promise.all([VB.cast.load(), VB.art.load(), document.fonts.load('900 60px Gabarito'), document.fonts.load('400 60px Shrikhand')]); }
  async imagen(n) { return this.ims?.[n] || ((this.ims ||= {})[n] = await createImageBitmap(await (await fetch(`/atrezo/${n}.png`)).blob())); }
  async foto(n) { return this.fotos[n] || (this.fotos[n] = await new Foto(this, n).carga()); }
  /* o: { a, b, foto, foto2, cielo(g,t), cam:[[t,{...}]], actores, luz, ... } */
  async plano(o) {
    o = { cam: [[0, {}]], actores: [], ap: 0, foco: 6, ...o }; o.foto = await this.foto(o.foto); if (o.foto2) o.foto2 = await this.foto(o.foto2); const F = o.foto, S = o.esc = new T.Scene(), dos = !!o.foto2;
    o.mat = new T.ShaderMaterial({ vertexShader: VPLA, fragmentShader: `#define BAS ${Math.max(0, -Math.log2(this.esc) * .6).toFixed(2)}\n` + (dos ? '#define DOS\n' : '') + (F.prof && F.mm ? '#define FONDO\n' : '') + FPLA, transparent: true, premultipliedAlpha: true, depthWrite: true, uniforms: { pos0: { value: F.pos }, cam0: { value: F.mat }, Z: { value: F.prof }, MM: { value: F.mm }, A: { value: F.A }, B: { value: dos ? o.foto2.A : null }, HA: { value: F.H }, HB: { value: dos ? o.foto2.H : null }, mezcla: { value: 0 }, brillo: { value: 1 }, halo: { value: 1 }, sat: { value: 1 }, foco: { value: 6 }, ap: { value: 0 }, lado: { value: .585 }, onda: { value: new T.Vector4() }, tinte: { value: V(1, 1, 1) }, ondaC: { value: V(1, .7, .3) }, cen: { value: Array.from({ length: 16 }, (_, i) => V(...(F.J.puntos && F.J.puntos[i] || [0, 0, -99]))) }, on: { value: Array(16).fill(0) }, n: { value: F.J.puntos ? Math.min(16, F.J.puntos.length) : 0 }, px: { value: new T.Vector2(1 / F.J.w, 1 / F.J.h) } } });
    const m = new T.Mesh(F.g, o.mat); m.frustumCulled = false; m.renderOrder = 0; S.add(this.cm.clone(), m); o.actores = o.actores.map(a => a instanceof Actor ? a : new Actor(this, a)); for (const a of o.actores) { a.s.renderOrder = 1; a.n.renderOrder = 2; a.p.renderOrder = 10 - a.val('y', o.a); [a.s, a.n, a.p].forEach(q => { q.frustumCulled = false; S.add(q); }); }
    const L = (typeof o.luz === 'function' ? o.luz(o.a, null) : o.luz) || {}, hs = new T.HemisphereLight(new T.Color(...(L.arriba || [1, 1, 1])), new T.Color(...(L.abajo || [.7, .6, .7])), 2.0), ds = new T.DirectionalLight(new T.Color(...(L.clave || [1, .95, .85])), 1.9); ds.position.set(...(L.de || [-3, -5, 6])); S.add(hs, ds); hs.position.set(0, 0, 1); o.grupo = new T.Group(); S.add(o.grupo); this.planos.push(o); return o;
  }
  actor(o) { return new Actor(this, o); }
  son(n, t, vol = 1, pan = 0, k = {}) { this.sonidos.push({ n, t: +t.toFixed(3), vol, pan, ...k }); }
  golpe(t, f = 1) { this.golpes.push([t, f]); }
  efecto(a, b, fn, capa = 1) { this.efectos.push({ a, b, fn, capa }); }
  async prepara() { this.planos.sort((a, b) => a.a - b.a); this.ult = -1; }

  camara(P, t) {
    const F = P.foto, K = P.cam, b = { x: 0, y: 0, z: 0, mx: 0, my: 0, mz: 0, zoom: 1, rol: 0 }, get = k => clave(K.map(([a, o, c]) => [a, o[k] ?? b[k], c]), t), v = {}; for (const k in b) v[k] = get(k);
    const m = P.mano ?? 1, n = (s, f) => Math.sin(t * f * 1.0 + s) * .6 + Math.sin(t * f * 2.17 + s * 3.1) * .4; let sx = 0, sy = 0; for (const [a, f] of this.golpes) if (t >= a && t < a + .7) { const k = f * Math.exp(-(t - a) * 7) * .045; sx += Math.sin((t - a) * 71) * k; sy += Math.cos((t - a) * 83) * k; }
    const c = this.cam; c.position.set(F.pos.x + v.x + n(1, .9) * .018 * m + sx, F.pos.y + v.y, F.pos.z + v.z + n(4, .8) * .014 * m + sy); const mira = V(F.mira.x + v.mx + n(2, .7) * .012 * m + sx * .6, F.mira.y + v.my, F.mira.z + v.mz + n(7, .75) * .010 * m + sy * .6);
    /* si el encuadre se sale de la foto, se cierra lo justo */
    c.lookAt(mira); if (v.rol) c.rotateZ(v.rol); const q = V(), dentro = z => { c.fov = 2 * Math.atan(18 / F.J.lente * F.J.h / F.J.w / 1.1 / z) * 180 / Math.PI; c.updateProjectionMatrix(); c.updateMatrixWorld(); for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { q.set(x, y, .5).unproject(c).sub(c.position).normalize(); const d = q.z < -.02 ? Math.min(14, c.position.z / -q.z) : 14; q.multiplyScalar(d).add(c.position).project(F.cam0); if (Math.abs(q.x) > .994 || Math.abs(q.y) > .996) return false; } return true; };
    if (!dentro(v.zoom)) { let a = v.zoom, b = v.zoom * 1.6; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; dentro(m) ? b = m : a = m; } dentro(b); v.zoom = b; } this.zoom = v.zoom;
  }
  /* punto del mundo → [x, y, píxeles por metro] en el lienzo de 1080×1920 */
  punto(p) { const q = (p.isVector3 ? p : V(...p)).clone(), d = q.clone().sub(this.cam.position), z = -q.clone().applyMatrix4(this.cam.matrixWorldInverse).z; q.project(this.cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H, H / 2 / Math.tan(this.cam.fov * Math.PI / 360) / z]; }
  planoEn(t) { let P = this.planos[0]; for (const p of this.planos) if (t >= p.a - 1e-6) P = p; return P; }

  /* avanza los muelles hasta el fotograma n sin pintar; luego pinta */
  hasta(n) { for (let f = this.ult + 1; f <= n; f++) { const t = f / FPS, P = this.planoEn(t); siembra(f + 1); if (P !== this.ahora) { this.ahora = P; if (!P.sigue) for (const a of P.actores) { for (let i = 0; i < 24; i++) a.anda(t - (24 - i) / FPS < P.a - 1 ? t : t, 1 / FPS); } } for (const a of P.actores) a.anda(t, 1 / FPS); this.ult = f; } }
  pinta(n) {
    this.hasta(n); const t = n / FPS, P = this.ahora, R = this.R, U = P.mat.uniforms; window.RELOJ = t; VB.ritmo.golpe++; this.camara(P, t);
    U.mezcla.value = P.mezcla ? P.mezcla(t) : 0; U.brillo.value = P.brillo ? P.brillo(t) : 1; U.halo.value = P.halo ? P.halo(t) : 1; U.sat.value = P.sat ?? 1; U.foco.value = typeof P.foco === 'function' ? P.foco(t) : P.foco; U.ap.value = typeof P.ap === 'function' ? P.ap(t) : P.ap; if (P.tinte) U.tinte.value.set(...P.tinte(t)); if (P.onda) { const o = P.onda(t); U.onda.value.set(...o); } if (P.on) P.on(t, U.on.value); if (P.lado) U.lado.value = P.lado;
    if (P.cielo) { this.cg.setTransform(1, 0, 0, 1, 0, 0); this.cg.clearRect(0, 0, 540, 960); P.cielo(this.cg, t, this); } this.ct.needsUpdate = true;
    for (const a of P.actores) { if (a.p.parent !== P.esc) P.esc.add(a.s, a.n, a.p); a.pinta(P, t); } P.grupo.children.forEach(o => { if (o.anima) o.anima(t); }); if (P.antes) P.antes(t); R.render(P.esc, this.cam);
    const g = this.g, k = this.esc; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(this.gl, 0, 0); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = 'high';
    const E = this.efectos.filter(e => t >= e.a && t < e.b); for (const e of E) if (e.capa === 1) { g.save(); e.fn(g, t - e.a, t); g.restore(); }
    if (P.encima) { g.save(); P.encima(g, t); g.restore(); } this.barrido(g, t); this.acabado(g, t, P); this.subtitulos(g, t); for (const e of E) if (e.capa === 2) { g.save(); e.fn(g, t - e.a, t); g.restore(); }
  }
  /* cambio de plano de latigazo: la imagen sale barrida y entra barrida */
  latigazo(t, dir = 1) { this.fundidos.push([t, dir]); this.son('latigazo', t - .16, .5); }
  barrido(g, t) { for (const [a, d] of this.fundidos) { const u = (t - a) / .15; if (Math.abs(u) >= 1) continue; const v = (1 - Math.abs(u)) ** 1.5, off = (u < 0 ? -1 : 1) * v * W * .34 * d, N = 11, c = this.tmp || (this.tmp = lienzo(this.w, this.h)), q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.drawImage(this.c, 0, 0); g.save(); for (let i = 0; i < N; i++) { g.globalAlpha = 1 / (i + 1); const x = off + (i / (N - 1) - .5) * v * W * .42; g.drawImage(c, x, 0, W, H); if (x > 0) { g.save(); g.scale(-1, 1); g.drawImage(c, -x, 0, W, H); g.restore(); } else { g.save(); g.scale(-1, 1); g.drawImage(c, -x - 2 * W, 0, W, H); g.restore(); } } g.restore(); } }
  acabado(g, t, P) {
    const v = this.vin || (this.vin = (() => { const c = lienzo(270, 480), q = c.getContext('2d'), r = q.createRadialGradient(135, 225, 130, 135, 240, 330); r.addColorStop(0, 'rgba(20,2,22,0)'); r.addColorStop(1, 'rgba(20,2,22,.62)'); q.fillStyle = r; q.fillRect(0, 0, 270, 480); const l = q.createLinearGradient(0, 290, 0, 480); l.addColorStop(0, 'rgba(20,2,22,0)'); l.addColorStop(1, 'rgba(20,2,22,.30)'); q.fillStyle = l; q.fillRect(0, 290, 270, 190); return c; })()); g.globalAlpha = P.vineta ?? .8; g.drawImage(v, 0, 0, W, H); g.globalAlpha = 1;
  }

  /* ---- subtítulos: de una a cuatro palabras, la que suena salta y las importantes van en amarillo ---- */
  bloques() {
    if (this._b) return this._b; const B = [];
    /* se parte cada frase por donde se respira: mejor renglones de unas 16 letras, sin dejar al final un artículo ni una palabra suelta */
    const CORTA = /^(a|al|de|del|el|la|los|las|un|una|y|e|o|en|con|se|lo|no|mi|tu|su|que|por|sin|para|es|cada|si|hay|más)$/i, coste = G => { const l = G.reduce((s, w) => s + w.p.length + 1, -1), u = G[G.length - 1].p; return (G.length > 4 ? 60 : 0) + (l > 16 ? (l - 16) * 2.2 : (16 - l) * .35) + (CORTA.test(u.replace(/[«¿¡]/g, '')) ? 9 : 0) + (G.map(w => w.p).join('').replace(/[^«»]/g, '').length % 2 ? 30 : 0) + (G.length === 1 && l < 7 ? 3 : 0) + 2; };
    for (const f of this.frases) { if (f.mudo) continue; const T = []; let G = []; f.pal.forEach((w, i) => { G.push(w); if (/[.!?…:]$/.test(w.p) || (/,$/.test(w.p) && G.length > 1) || i === f.pal.length - 1) { T.push(G); G = []; } });
      for (const S of T) { const n = S.length, C = [0], D = [0]; for (let i = 1; i <= n; i++) { C[i] = 1e9; for (let k = Math.max(0, i - 5); k < i; k++) { const c = C[k] + coste(S.slice(k, i)) - (i === n && CORTA.test(S[n - 1].p) ? 9 : 0); if (c < C[i]) { C[i] = c; D[i] = k; } } } const L = []; for (let i = n; i > 0; i = D[i]) L.unshift(S.slice(D[i], i)); for (const w of L) B.push({ f, w, a: w[0].a - .04, b: 0 }); } }
    B.forEach((b, i) => { const s = B[i + 1]; b.b = Math.min(b.w[b.w.length - 1].b + .45, s ? s.a : 1e9); for (const P of this.planos) if (!P.sigue && P.a > b.w[b.w.length - 1].b - .05 && P.a < b.b) b.b = P.a; /* no pasa al plano siguiente */ b.a = b.a < .7 && !i ? 0 : Math.max(0, b.a); }); return (this._b = B);
  }
  subtitulos(g, t) {
    const b = this.bloques().find(b => t >= b.a && t < b.b); if (!b) return; const narra = b.f.v === 'narra', C = narra ? null : VB.cast.CAST[{ lola: 'faro' }[b.f.v] || b.f.v], Y = this.ySub ? this.ySub(t) : 1385, LIM = 860; let S = this.tamSub || 104; const F = s => `900 ${s}px Gabarito`; g.font = F(S);
    /* dos renglones como mucho */
    const ancho = w => g.measureText(w.p).width; let R; for (;;) { g.font = F(S); const e = S * .40, A = b.w.map(w => [w, ancho(w)]), l = r => r.reduce((s, q) => s + q[1] + e, -e); R = [A]; if (l(A) > LIM) { let m = 1e9; for (let i = 1; i < A.length; i++) { const x = Math.max(l(A.slice(0, i)), l(A.slice(i))) * (1 + (A[i - 1][0].p.length < 3 ? .12 : 0)); if (x < m) { m = x; R = [A.slice(0, i), A.slice(i)]; } } } if (R.every(r => l(r) <= LIM) || S < 60) break; S -= 6; }
    const e = S * .40, al = S * 1.06, en = b.a ? CURVA.rebote(tramo(b.a, b.a + .13, t)) : 1; g.save(); g.translate(W / 2, Y - (R.length > 1 && this.dosSub ? this.dosSub(t) : 0)); g.scale(mez(.8, 1, en), mez(.8, 1, en)); g.globalAlpha = b.a ? tramo(b.a, b.a + .05, t) : 1; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    for (const capa of [0, 1]) R.forEach((r, j) => { let x = -r.reduce((s, q) => s + q[1] + e, -e) / 2; for (const [w, a] of r) { const on = t >= w.a - .03, act = on && t < w.b + .05, k = 1 + (act ? .10 * Math.exp(-Math.max(0, t - w.a) * 5) + .02 : 0), y = (j - (R.length - 1) / 2) * al + S * .34; g.save(); g.translate(x + a / 2, y); g.scale(k, k); g.textAlign = 'center'; if (!capa) { g.shadowColor = 'rgba(20,0,16,.55)'; g.shadowBlur = 16 * this.esc; g.shadowOffsetY = 7 * this.esc; g.strokeStyle = '#2b0718'; g.lineWidth = S * .20; g.strokeText(w.p, 0, 0); } else { g.fillStyle = w.f ? '#ffcf2e' : C ? VB.mix(C.color, '#ffffff', .72) : '#ffffff'; g.fillText(w.p, 0, 0); } g.restore(); x += a + e; } });
    g.restore();
  }
}
export { T, V, lienzo, RoundedBoxGeometry, semilla };
