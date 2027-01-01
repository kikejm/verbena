/* Escenario en WebGL: doce pueblos renderizados en 3D, con cielo vivo, viento, agua, luces y piezas en movimiento.
   Un ambiente es «puesto» o «puesto@zona»: el puesto pone la luz y los adornos; la zona, el lugar. */
{
  const { rng, lerp, clamp } = VB, TAU = Math.PI * 2;
  /* gy: altura del horizonte. z: escala de la plaza respecto al ancho. */
  const PAL = {
    home: { bruma: [0.55, 0.16], haces: 0.34, nubla: 0.3, sky: ['#e8486c', '#ff8a5e', '#ffd07a'], sun: '#fff0b8', at: [0.5, 0.2, 0.3], haze: '#ffb070', cloud: '#ffd2b4', shade: '#d9506e', capa: 'plaza', ink: '#3b0a26', dark: false },
    plaza: { bruma: [0.22, 0], haces: 0.2, sky: ['#ff8a66', '#ffb877', '#ffe6a8'], sun: '#fffbe0', at: [0.16, 0.12, 0.16], haze: '#ffcf8f', cloud: '#fff3e2', shade: '#f59a7e', capa: 'plaza', ink: '#3b0a26', dark: false },
    traca: { bruma: [0.3, 0.1], sky: ['#032b3a', '#0a5a68', '#2b9a8e'], sun: '#eafbe0', at: [0.84, 0.13, 0.045], haze: '#1f7f80', cloud: '#2f8f92', shade: '#0b4a58', capa: 'plaza', ink: '#fff8e8', dark: true, stars: 1 },
    banderines: { bruma: [0.16, 0], sky: ['#1fa9d6', '#6cd3e6', '#e2f8df'], sun: '#ffffff', at: [0.14, 0.1, 0.1], haze: '#cdeee0', cloud: '#ffffff', shade: '#9fd3ea', capa: 'plaza', ink: '#2a0d2e', dark: false },
    tombola: { sky: ['#7a1024', '#7a1024', '#7a1024'], sun: '#ffe9b0', at: [0.5, -0.2, 0.1], haze: '#ffc02e', cloud: '#ffffff', shade: '#ffffff', capa: 'carpa', ink: '#3b0a26', dark: false, tent: true },
    apagon: { bruma: [0.6, 0.3], sky: ['#120722', '#2c1248', '#5a2b6a'], sun: '#fbecc8', at: [0.82, 0.14, 0.05], haze: '#4a2462', cloud: '#4c2a68', shade: '#241038', capa: 'plaza', ink: '#ffeed0', dark: true, stars: 1, luna: 1 }
  };
  /* Zonas del camino. La plaza es la de siempre; las demás ponen su cielo y su aire. */
  const ZONA = {
    huerto: { bruma: [0.24, 0], haces: 0.12, sky: ['#4fc0e4', '#a6e6e0', '#f4f6c4'], sun: '#fffbe0', at: [0.16, 0.1, 0.13], haze: '#e4f2c0', cloud: '#ffffff', ink: '#17351a', aire: 'mariposas' },
    puerto: { bruma: [0.2, 0], sky: ['#17a4e0', '#6fd6f0', '#e8fbf0'], sun: '#ffffff', at: [0.82, 0.09, 0.1], haze: '#d8f8f4', cloud: '#ffffff', ink: '#08324a', aire: 'gaviotas' },
    molinos: { bruma: [0.45, 0.1], haces: 0.32, nubla: 0.4, sky: ['#e8604a', '#ff9a58', '#ffdc8a'], sun: '#fff2c0', at: [0.24, 0.17, 0.2], haze: '#ffc070', cloud: '#ffd8b8', ink: '#4a1410', aire: 'espigas' },
    sierra: { bruma: [0.6, 0], sky: ['#3f8fe0', '#8cc8f4', '#e4f4f4'], sun: '#ffffff', at: [0.84, 0.1, 0.11], haze: '#d4e8f4', cloud: '#ffffff', ink: '#102a4a', aire: 'globos' },
    nevada: { brillo: 0.55, bruma: [0.6, 0.16], nubla: 0.3, sky: ['#7a8ce0', '#c4b4ec', '#ffdcd4'], sun: '#fff0dc', at: [0.2, 0.15, 0.12], haze: '#ffe0dc', cloud: '#fdf4ff', ink: '#2a2460', aire: 'nieve' },
    ronda: { bruma: [0.4, 0], haces: 0.14, sky: ['#3f96e0', '#94cdf4', '#fdf0d8'], sun: '#fffbe8', at: [0.15, 0.1, 0.11], haze: '#f4e4cc', cloud: '#ffffff', ink: '#3a1e14', aire: 'gaviotas' },
    sevilla: { bruma: [0.22, 0], haces: 0.26, sky: ['#3f88e0', '#a8cbee', '#ffdcae'], sun: '#fff4d0', at: [0.84, 0.1, 0.12], haze: '#ffd8a8', cloud: '#fff4e8', ink: '#3b1220', aire: 'petalos' },
    carnaval: { brillo: 0.3, nubla: 0.4, bruma: [0.2, 0], haces: 0.08, sky: ['#2590e6', '#86d2f6', '#fbf4dc'], sun: '#fffbe8', at: [0.16, 0.1, 0.11], haze: '#dcf2f4', cloud: '#ffffff', ink: '#10305a', aire: 'carnaval' },
    hogueras: { brillo: 0.6, bruma: [0.3, 0.1], sky: ['#1a1450', '#7c2c7c', '#ff9458'], sun: '#ffb070', at: [0.5, -0.3, 0.05], haze: '#d8607a', cloud: '#9a4a8a', ink: '#ffeed0', aire: 'cohetes', dark: true, stars: 1 },
    palacio: { brillo: 0.6, bruma: [0.36, 0.1], sky: ['#070a30', '#1a2768', '#5a5aa8'], sun: '#fbf0d0', at: [0.2, 0.11, 0.05], haze: '#4a55a0', cloud: '#4a5090', ink: '#ffeed0', aire: 'fly', dark: true, stars: 1, luna: 1 },
    feria: { bruma: [0.22, 0.12], brillo: 0.42, sky: ['#150a40', '#3a1a78', '#8a3a96'], sun: '#fbecc8', at: [0.8, 0.12, 0.05], haze: '#7a3a90', cloud: '#5a3a90', ink: '#ffeed0', aire: 'feria', dark: true, stars: 1, luna: 1 }
  };
  /* Hay cohetes en el cielo: en la traca, en la feria y en las hogueras. */
  const cohetes = p => p.modo === 'traca' || p.aire === 'feria' || p.aire === 'cohetes';
  const HECHO = {};
  function amb(k) {
    if (HECHO[k]) return HECHO[k]; const [m, z] = k.split('@'), p = PAL[m] || PAL.plaza; let q = p;
    if (z && ZONA[z] && !p.tent) { const o = ZONA[z]; q = m === 'traca' || m === 'apagon' ? { ...p, zona: z, noche: o.dark ? 0.35 : 1, aire: o.aire === 'nieve' ? 'nieve' : null } : { dark: false, ...o, zona: z }; }
    return (HECHO[k] = { ...q, modo: m, foto: q.zona || m });
  }
  const FLAGS = ['#e0263a', '#ffcf3b', '#2f55d4', '#fff8ef', '#129a5b', '#ee4a8b'], KEYS = ['rojo', 'yema', 'azul', 'crema', 'verde', 'rosa'];
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  let cv, G = null, gl = null, W = 0, H = 0, D = 1, cur = 'home', prev = null, fade = 1, last = 0, reloj = 0, racha = 0, gust = 0, viento = 0, show = 1, want = 1, off = 0, S = null, N = null, R0 = rng(5), bits = [], rays = [], next = 1, fija = false, pintado = false, quieto = false, helado = true, epoca = null;

  const SS = `precision highp float;varying vec2 v;uniform vec2 r;uniform float gy,t,st,lu;uniform vec3 a,b,c,s,h;uniform vec3 at;
float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=v*r;float y=clamp(p.y/gy,0.,1.);vec3 q=y<.55?mix(a,b,smoothstep(0.,1.,y/.55)):mix(b,c,smoothstep(0.,1.,(y-.55)/.45));
vec2 o=vec2(at.x*r.x,at.y*r.y);float d=length(p-o),R=at.z*r.x;
if(st>0.){vec2 g=floor(p/13.);float w=n(g);vec2 f=(g+.5+(vec2(n(g+3.),n(g+7.))-.5)*.7)*13.;float e=length(p-f);float z=.55+.45*sin(t*(1.+w*3.)+w*40.);q+=step(.86,w)*(1.-y)*smoothstep(1.5*w,0.,e)*z*vec3(1.,.95,.8);}
q=mix(q,s,exp(-max(d-R,0.)/(R*1.9))*.62);float A=smoothstep(R+1.2,R-1.2,d);
if(lu>0.){float m=smoothstep(R*.92,R*.92-1.6,length(p-o-vec2(R*.42,-R*.18)));A*=1.-m;}
else if(st<1.){float an=atan(p.y-o.y,p.x-o.x);q+=s*.05*smoothstep(.2,1.,sin(an*14.+t*.05))*exp(-d/(r.x*.7));}
q=mix(q,s,A);q=mix(q,h,smoothstep(.72,1.02,y)*.55);q+=(n(p+t)-.5)/160.;gl_FragColor=vec4(q,1.);}`;
  /* Aire con cuerpo. m = 0: bancos de bruma que se deshilachan entre las lomas y el pueblo. m = 1: haces de sol que lo cruzan. */
  const SN = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D rz;uniform vec4 q;uniform vec3 c;uniform vec2 o;uniform float T,k,m;
float ru(vec2 p){vec2 i=floor(p),f=fract(p);return texture2D(rz,(i+f*f*(3.-2.*f)+.5)/256.).r;}
void main(){float a;if(m<.5){vec2 p=vec2(v.x*q.z,v.y*q.w)/150.;p.x+=T*.055;float w=ru(p*1.6-T*.03);a=ru(p+w*1.3)*.62+ru(p*2.6+w-T*.04)*.38;a=smoothstep(.26,.80,a)*smoothstep(0.,.45,v.y)*smoothstep(1.,.5,v.y);}
else{vec2 p=q.xy+v*q.zw-o;float d=length(p)+.01;vec2 u=p/d;a=ru(u*2.6+T*.05+9.)*.62+ru(u*6.7-T*.07+31.)*.38;a=smoothstep(.42,.86,a)*exp(-d/(q.z*.95))*smoothstep(q.z*.05,q.z*.30,d);}
gl_FragColor=vec4(c*a*k,m<.5?a*k:0.);}`;
  const NV = 'attribute vec2 p;varying vec2 v;uniform vec4 q;uniform vec2 r;void main(){v=p;vec2 o=q.xy+p*q.zw;gl_Position=vec4(o.x/r.x*2.-1.,1.-o.y/r.y*2.,0.,1.);}';
  const SV = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}';

  /* Capas de cada ambiente: fondo lejano y primer plano, cada una con su máscara de vida. */
  const img = n => 'img/plaza/' + n + '.webp', capas = k => { const p = amb(k); return p.tent ? ['carpa'] : ['lomas-' + p.foto, 'plaza-' + p.foto]; }, masc = k => { const p = amb(k); return p.tent ? [] : ['vida-lomas-' + (p.zona || 'plaza'), 'vida-plaza-' + (p.zona || 'plaza'), ...tapas(k), ...(p.zona === 'feria' ? ['vagon'] : [])]; }, tapas = k => capas(k).filter(c => VB.ARTE.tapas[c]).map(c => 'tapa-' + c), todo = k => [...capas(k), ...tapas(k), ...(amb(k).zona === 'feria' ? ['vagon'] : [])];
  const need = n => G.need(img(n)), trim = () => G.trim(new Set([cur, prev].filter(Boolean).flatMap(k => [...capas(k), ...masc(k), ...capas(k).map(c => 'halo-' + c + (amb(k).noche === 1 ? '-n' : ''))]).concat('piezas', amb(cur).zona === 'sevilla' ? ['tranvia', 'hondo-sevilla'] : []).map(img).concat(amb(cur).zona ? 'img/vivas.webp' : [])));
  function aire(m, x, y, w, h, c, k, t, o = [0, 0]) {
    if (k <= 0 || VB.nivel > 1) return; G.flush(); gl.useProgram(N.p); gl.bindBuffer(gl.ARRAY_BUFFER, G.uno); const a = N.a('p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.uniform4f(N.u.q, x, y, w, h); gl.uniform2f(N.u.r, W, H); gl.uniform3fv(N.u.c, hex(c)); gl.uniform2f(N.u.o, ...o); gl.uniform1f(N.u.T, t % 3600); gl.uniform1f(N.u.k, k); gl.uniform1f(N.u.m, m); gl.uniform1i(N.u.rz, 2);
    m ? gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR) : gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); G.suelta();
  }
  /* Resplandor de bombillas y ventanas, sacado de la luz del propio render: se derrama por delante y titila. */
  function halo(k, p, x, y, w, h, t) { const T = need('halo-' + k + '-' + p.foto + (p.noche === 1 ? '-n' : '')); if (!T.ok) return; const f = VB.calm() ? 1 : 0.92 + 0.05 * Math.sin(t * 2.3) + 0.03 * Math.sin(t * 7.1); quad(T, x, y, w, h, { c: [f, f, f], a: p.brillo || 1, add: true }); }
  const quad = (...a) => G.quad(...a), glow = (...a) => G.glow(...a), sprite = (k, x, y, s, o) => G.pieza(need('piezas'), VB.ARTE.piezas[k], x, y, s, o);

  /* Encuadre: en la portada se ve el pueblo entero; jugando, la cámara se acerca y el tablero descansa sobre el empedrado. */
  function rig(m) { const home = m === 'home', z = home ? Math.max(1.04, H / W * 0.5) : Math.max(1.36, H / W * 0.72), k = W > H ? 0.8 : 1; return { z: home ? Math.min(z, 1.1) || z : Math.max(1, z * k), gy: home ? H * 0.655 : H * 0.36 }; }
  const HOR = 0.62;

  /* El tranvía de Sevilla circula por su vía: se renderizó suelto (arte/andalucia.py) y aquí se acerca desde el fondo, creciendo hacia el punto de fuga de la plaza.
     Después se repinta la parte de la plaza que queda más cerca que él (arte/hondo.py): así pasa por detrás de la maceta, los naranjos y los bancos.
     caja: recuadro de esa lámina de cercanías, en anchos; cerca y lejos: lo que vale blanco y la distancia a la que está el tranvía con escala 1. */
  const TRANVIA = { b: [0.7225, 0.61667, 0.87333, 0.81167], caja: [0.62, 0.54, 1, 1.14], cerca: 8, lejos: 14.2 };
  function tranvia(x, y, zw, t, n, base, M, o) {
    const T = need('tranvia'), Z = need('hondo-sevilla'); if (!T.ok || !Z.ok) return; const [x0, y0, x1, y1] = TRANVIA.b, u = (t * 0.07 + 0.44) % 1, s = lerp(0.76, 2.5, u * u), vx = x + zw / 2, vy = y + HOR * zw, px = vx + (x + x0 * zw - vx) * s, py = vy + (y + y0 * zw - vy) * s, w = (x1 - x0) * zw * s, h = (y1 - y0) * zw * s, a = Math.min(1, u * 9), tiembla = VB.calm() ? 0 : Math.abs(Math.sin(t * 11)) * h * 0.004;
    quad(G.dot, px - w * 0.12, py + h * 0.86, w * 1.24, h * 0.2, { c: [0.25, 0.08, 0.1], a: 0.4 * a }); quad(T, px, py - tiembla, w, h, { c: n ? [1 - 0.55 * n, 1 - 0.58 * n, 1 - 0.34 * n] : null, a });
    /* el recuadro del tranvía y su sombra, en partes de la plaza, recortado a la lámina de cercanías */
    const al = base.h / base.w, [c0, c1, c2, c3] = TRANVIA.caja, q = [Math.max(c0, (px - w * 0.12 - x) / zw), Math.max(c1, (py - h * 0.02 - y) / zw), Math.min(c2, (px + w * 1.12 - x) / zw), Math.min(c3, al, (py + h * 1.1 - y) / zw)];
    if (q[0] < q[2] && q[1] < q[3]) G.fondo(base, M, x, y, zw, zw * al, { ...o, tapa: { tex: Z, um: s * TRANVIA.cerca / TRANVIA.lejos, b: [q[0], q[1] / al, q[2], q[3] / al], t: [(q[0] - c0) / (c2 - c0), (q[1] - c1) / (c3 - c1), (q[2] - c0) / (c2 - c0), (q[3] - c1) / (c3 - c1)] } });
  }

  const aspas = (x, y, zw, t, c) => VB.ARTE.molinos.forEach((q, i) => sprite('aspas', x + q[0] * zw, y + q[1] * zw, q[2] * zw, { rot: (i % 2 ? -1 : 1) * (t * (0.32 + i * 0.05) + viento * 0.2) + i, c }));
  /* Las piezas de un pueblo y, tras cada una, lo que la tapa (arte/tapas.py): así un aspa del fondo no pasa por encima de lo que tiene delante.
     base: la capa ya pintada en (x, y, zw, h), con su máscara M y sus ajustes o. */
  function piezas(capa, p, z, x, y, zw, h, t, base, M, o, v, borra) {
    const K = capa + '-' + p.zona, L = VB.ARTE.vivas[K], T = VB.ARTE.tapas[K], A = T && need('tapa-' + K);
    G.vivas(L, z, x, y, zw, t, { ...v, clave: K, orden: T && T.map(q => q.i), tras: T && A.ok ? i => { const q = T.find(q => q.i === i); if (L[i].z === z) G.fondo(base, M, x, y, zw, h, { ...o, tapa: { tex: A, b: q.b, t: q.t, borra } }); } : null });
  }
  function world(key, t) {
    const p = amb(key), m = p.modo, { z, gy } = rig(m), sway = VB.calm() ? 0 : Math.sin(t * 0.13) * 5, zw = W * z, n = p.noche || 0, vv = VB.ARTE.vivas || {}, so = p.dark || n || p.nubla === 0 ? 0 : p.nubla || 0.62;
    if (!p.tent) {
      G.flush(); gl.useProgram(S.p); gl.bindBuffer(gl.ARRAY_BUFFER, G.uno); const a = S.a('p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(S.u.r, W, H); gl.uniform1f(S.u.gy, gy); gl.uniform1f(S.u.t, t % 600); gl.uniform1f(S.u.st, p.stars ? 1 : 0); gl.uniform1f(S.u.lu, p.luna ? 1 : 0); for (const [k, c] of [['a', p.sky[0]], ['b', p.sky[1]], ['c', p.sky[2]], ['s', p.sun], ['h', p.haze]]) gl.uniform3fv(S.u[k], hex(c));
      gl.uniform3f(S.u.at, p.at[0], m === 'home' ? (gy - W * 0.62) / H : p.at[1], p.at[2] * Math.min(1, H / W * 0.6)); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
      const c = hex(p.cloud), w = W + 420; for (let i = 0; i < 6; i++) { const s = [1.05, 0.62, 0.8, 0.5, 0.92, 0.7][i] * Math.min(W, 520) * 0.42, x = (((i * 0.37 + 0.12) * w + t * (3 + i * 1.3)) % w) - 210, y = gy * [0.3, 0.52, 0.68, 0.18, 0.8, 0.42][i]; sprite('nube_' + (i % 3 + 1), x + sway * 0.2, y, s, { c, a: (p.dark ? 0.38 : 0.92) * (i === 4 ? 0.8 : 1) }); }
      if (cohetes(p)) for (const r of rays) burst(r, t, gy);
      lejos(p, t, gy);
      const L = need('lomas-' + p.foto); if (L.ok) { const h = zw * L.h / L.w, x = W / 2 - zw / 2 + sway * 0.4, y = gy - h * (0.5 + 0.1 / 0.62) + 2; if (p.zona) G.vivas(vv['lomas-' + p.zona], -1, x, y, zw, t, { n, v: viento }); /* detrás de las lomas: las carpas tapan el tren */ G.fondo(L, need('vida-lomas-' + (p.zona || 'plaza')), x, y, zw, h, { T: t, g: gust, n, hz: 0.41, so });
        halo('lomas', p, x, y, zw, h, t); if (p.zona) for (const q of [0, 1]) piezas('lomas', p, q, x, y, zw, h, t, L, need('vida-lomas-' + p.zona), { T: t, g: gust, n, hz: 0.41, so }, { n, v: viento });
        else { const d = p.dark ? (m === 'traca' ? [0.24, 0.52, 0.56] : [0.32, 0.22, 0.46]) : m === 'home' ? [1, 0.74, 0.62] : [1, 0.97, 0.93]; aspas(x, y, zw, t, d); } }
    }
    if (!p.tent && p.bruma) aire(0, 0, gy - zw * 0.24, W, zw * 0.34, p.haze, p.bruma[0], t);
    const T = need(p.tent ? 'carpa' : 'plaza-' + p.foto); if (T.ok) {
      const h = zw * T.h / T.w, x = W / 2 - zw / 2 + sway, y = gy - HOR * zw, low = y + h, o = { T: t, g: gust, n, hz: HOR, so: p.tent ? 0 : so }, M = p.tent ? null : need('vida-plaza-' + (p.zona || 'plaza')); if (p.zona) G.vivas(vv['plaza-' + p.zona], 0, x, y, zw, t, { n, v: viento, clave: 'plaza-' + p.zona });
      G.fondo(T, M, x, y, zw, h, o); if (low < H) G.fondo(T, null, x, low - 1, zw, H - low + 2, { ...o, uv: [0, 0.985, 1, 1] }); if (p.zona) piezas('plaza', p, 1, x, y, zw, h, t, T, M, o, { n, v: viento });
      if (p.zona === 'sevilla' && !p.tent) tranvia(x, y, zw, t, n, T, M, o);
      if (!p.tent) halo('plaza', p, x, y, zw, h, t);
      if (cohetes(p)) for (const r of rays) espejo(r, t, gy);
    }
    if (p.bruma && p.bruma[1]) aire(0, 0, gy - zw * 0.02, W, zw * 0.5, p.haze, p.bruma[1], t + 90);
    if (p.haces && !VB.calm()) aire(1, 0, 0, W, Math.min(H, gy + zw * 0.75), p.sun, p.haces, t, [p.at[0] * W, m === 'home' ? gy - W * 0.62 : p.at[1] * H]);
    air(p, t, gy, dtt);
  }
  /* Lo que vuela por detrás del pueblo: globos en la sierra, farolillos en la feria, el haz del faro. */
  function lejos(p, t, gy) {
    if (p.aire !== 'globos' && p.aire !== 'feria') return; const A = G.need('img/vivas.webp'), K = Math.min(W, 520);
    if (p.aire === 'globos') for (let i = 0; i < 3; i++) { const w = W + 260, x = ((i * 0.41 + 0.18) * w + t * (5 + i * 2.2)) % w - 130, y = gy * [0.36, 0.2, 0.52][i] + Math.sin(t * 0.4 + i * 2) * 7; G.pieza(A, G.E('globo'), x, y, K * [0.075, 0.042, 0.055][i], { rot: Math.sin(t * 0.5 + i) * 0.03 }); }
    else for (let i = 0; i < 14; i++) { const u = (t * (0.018 + (i % 4) * 0.004) + i * 0.137) % 1, x = W * ((i * 0.217) % 1) + Math.sin(t * 0.4 + i) * 16, y = gy * (1.02 - u * 1.15), s = K * (0.16 - u * 0.07) * (0.7 + (i % 3) * 0.2); G.pieza(A, G.E('fvol_' + i % 4), x, y, s, { a: Math.min(1, u * 8) }); glow(x, y, s * 0.55, [1, 0.65, 0.3], 0.35 * Math.min(1, u * 8)); }
  }
  /* Vida en el aire: vencejos, gaviotas, mariposas, nieve, papelillos, luciérnagas y cohetes lejanos. */
  let dtt = 0;
  /* Castillo de fuegos: el cohete sube con su estela, abre en palmera, sauce dorado o crisantemo de dos colores, y las puntas caen y parpadean. */
  function castillo(r, t, gy) {
    const s = t - r.t; if (s < -0.8) return; const c = hex(r.c), c2 = hex(r.c2), oro = [1, 0.9, 0.66];
    if (s < 0) { const q = 1 + s / 0.8, k = 1 - (1 - q) ** 2; for (let i = 0; i < 9; i++) { const e = Math.max(0, k - i * 0.035), y = lerp(gy, r.y, e), x = r.x + Math.sin(e * 9 + r.p) * 3 + (1 - e) * r.p * 5; glow(x, y, 9 - i * 0.8, oro, (1 - i / 9) * 0.8 * Math.min(1, (1 - q) * 6 + 0.25)); } return; }
    const u = s / 2.5; if (u > 1) return; if (u < 0.22) { glow(r.x, r.y, r.r * 1.5 * (1 - u / 0.22) + 20, c, 0.55 * (1 - u / 0.22)); glow(r.x, r.y, 26 * (1 - u / 0.22), oro, 0.9); }
    const n = VB.nivel > 1 ? 30 : [34, 40, 54][r.m], col = VB.nivel > 1 ? 3 : [9, 9, 6][r.m], cae = [0.8, 1.05, 0.4][r.m], tono = r.m === 1 ? [1, 0.62, 0.18] : c;
    for (let i = 0; i < n; i++) {
      const a = i * 2.399, az = Math.sin(i * 78.2 + r.p * 9) * 43758.5, f = r.m === 2 ? 0.4 + 0.6 * Math.sqrt(az - Math.floor(az)) : 0.72 + 0.28 * (az - Math.floor(az)), q = r.m === 2 && i % 3 === 0 ? c2 : tono, dx = Math.cos(a) * r.r * f, dy = Math.sin(a) * r.r * f, tit = u > 0.6 ? 0.4 + 0.6 * Math.abs(Math.sin(t * 19 + i * 2.7)) : 1;
      for (let j = col - 1; j >= 0; j--) { const e = 1 - j / col * (0.62 - u * 0.25), w = u * e, d = (1 - (1 - u) ** 3.4) * e, x = r.x + dx * d, y = r.y + dy * d + w * w * r.r * cae, al = (1 - u) ** 0.7 * (1 - j / col) * tit; glow(x, y, (j ? 6.5 : 10) * (1.15 - u * 0.4) * (1 - j / col * 0.3), q, al); if (!j) glow(x, y, 4, oro, al); }
    }
  }
  function burst(r, t, gy) { if (r.c2) return castillo(r, t, gy); const u = (t - r.t) / 1.9; if (u < 0 || u > 1) return; const k = 1 - Math.pow(1 - u, 3), c = hex(r.c); if (u < 0.3) glow(r.x, r.y, 90 * (1 - u / 0.3) + 30, c, 0.5 * (1 - u / 0.3)); for (let i = 0; i < 42; i++) { const a = i * 2.399, d = r.r * k * (0.35 + 0.65 * ((i * 7 % 10) / 10)), s = 3.4 * (1 - u) + 1; glow(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d + u * u * 34, s * 2, i % 3 ? c : [1, 0.95, 0.8], (1 - u) * (0.7 + 0.3 * Math.sin(t * 30 + i))); } }
  /* El cohete también se ve en el suelo mojado: una mancha de su color, alargada hacia quien mira, y un fogonazo sobre las fachadas. */
  function espejo(r, t, gy) { const u = (t - r.t) / 1.9; if (u < 0.02 || u > 1) return; const c = hex(r.c), a = Math.pow(1 - u, 1.5), y = gy + (gy - r.y) * 0.42 + H * 0.07, w = r.r * (1.5 + u), l = r.r * 5.4; quad(G.dot, r.x - w / 2, y - l * 0.35, w, l, { c, a: 0.42 * a, add: true }); quad(G.dot, r.x - w * 1.6, y - l * 0.12, w * 3.2, l * 0.5, { c, a: 0.16 * a, add: true }); glow(r.x, gy - 10, W * 0.5, c, 0.16 * a * a); }
  const NUM = { fly: 18, paper: 22, dust: 18, nieve: 74, espigas: 26, petalos: 24, hojas: 20, chispas: 26, mariposas: 7 };
  function ave(x, y, w, f, c, gordo) { quad(G.dot.ln, x, y, w, gordo, { oy: gordo / 2, rot: -0.45 - f, c, a: 0.85 }); quad(G.dot.ln, x, y, w, gordo, { oy: gordo / 2, rot: Math.PI + 0.45 + f, c, a: 0.85 }); }
  function air(p, t, gy, dt) {
    if (VB.calm()) return; const m = p.modo, kind = m === 'home' && epoca && p.aire !== 'nieve' ? epoca : m === 'apagon' && p.aire !== 'nieve' ? 'fly' : p.aire === 'feria' || p.aire === 'carnaval' || p.tent || m === 'banderines' ? 'paper' : p.aire === 'cohetes' ? 'chispas' : NUM[p.aire] ? p.aire : 'dust', n = NUM[kind];
    if (bits.k !== kind) { bits = []; bits.k = kind; } while (bits.length < n) bits.push({ x: R0() * W, y: R0() * H, s: 0.6 + R0() * 0.8, p: R0() * TAU, k: R0.int(6) });
    for (const b of bits) {
      b.p += dt * (1 + b.s);
      if (kind === 'nieve') { const f = b.s * b.s; b.y += dt * (26 + f * 46); b.x += dt * (Math.sin(b.p * 0.6) * 14 * b.s + 8 + gust * 90); if (b.y > H + 10) { b.y = -10; b.x = R0() * W; } if (b.x > W + 10) b.x = -10; const r = 1.6 + f * 2.6; quad(G.dot.di, b.x - r, b.y - r, r * 2, r * 2, { c: [1, 1, 1], a: 0.55 + 0.3 * b.s }); }
      else if (kind === 'paper' || kind === 'petalos' || kind === 'hojas' || kind === 'espigas') {
        const v = kind === 'paper' ? 1 : kind === 'espigas' ? 0.35 : 0.8; b.y += dt * (16 + b.s * 18) * v; b.x += dt * (Math.sin(b.p) * 16 + (kind === 'espigas' ? 34 : 4) + gust * 90); if (b.y > H + 10) { b.y = -10; b.x = R0() * W; } if (b.x > W + 10) { b.x = -10; b.y = R0() * H; }
        const giro = Math.abs(Math.cos(b.p * 1.7)), c = kind === 'paper' ? hex(FLAGS[b.k]) : kind === 'petalos' ? [[1, 0.62, 0.78], [1, 0.82, 0.9], [1, 0.95, 0.96]][b.k % 3] : kind === 'hojas' ? [[0.93, 0.42, 0.1], [0.98, 0.72, 0.16], [0.76, 0.2, 0.1]][b.k % 3] : [1, 0.86, 0.45];
        if (kind === 'paper') quad(G.dot.sq, b.x, b.y, 7 * b.s * giro + 1, 5 * b.s, { rot: b.p * 0.8, c, a: 0.9 }); else { const w = (kind === 'espigas' ? 7 : 13) * b.s, h = kind === 'espigas' ? 2.4 : w * (0.25 + 0.4 * giro); quad(G.dot.di, b.x, b.y, w, h, { ox: w / 2, oy: h / 2, rot: b.p * 0.9, c, a: 0.92 }); }
      } else if (kind === 'mariposas') { b.x += dt * (Math.sin(b.p * 0.9) * 40 + 9); b.y += dt * (Math.cos(b.p * 1.3) * 34); if (b.x > W + 20) b.x = -20; if (b.x < -20) b.x = W + 20; b.y = clamp(b.y, gy * 0.6, H * 0.94); const f = 0.25 + 0.75 * Math.abs(Math.sin(t * 9 + b.k)), c = [[1, 0.78, 0.2], [1, 1, 1], [1, 0.5, 0.66], [0.55, 0.72, 1], [1, 0.6, 0.25], [0.8, 0.6, 1]][b.k], s = 7 * b.s + 3; for (const q of [-1, 1]) { quad(G.dot.di, b.x + q * s * f * 0.55, b.y, s * f, s * 1.25, { ox: s * f / 2, oy: s * 0.7, rot: q * 0.35, c, a: 1 }); quad(G.dot.di, b.x + q * s * f * 0.42, b.y + s * 0.62, s * f * 0.72, s * 0.8, { ox: s * f * 0.36, oy: s * 0.4, rot: -q * 0.3, c, a: 1 }); } quad(G.dot.di, b.x, b.y, 2.2, s * 1.3, { ox: 1.1, oy: s * 0.6, c: [0.2, 0.1, 0.14] }); }
      else if (kind === 'chispas') { b.y -= dt * (22 + b.s * 30); b.x += dt * (Math.sin(b.p) * 14 + gust * 50); if (b.y < -10) { b.y = H + 8; b.x = R0() * W; } glow(b.x, b.y, 7 * b.s, [1, 0.62, 0.22], 0.75 * (0.6 + 0.4 * Math.sin(b.p * 3))); }
      else { b.x += dt * (Math.sin(b.p * 0.7) * 9 + 3 + gust * 60); b.y += dt * (Math.cos(b.p * 0.5) * 7 - 3); if (b.x > W + 12) b.x = -12; if (b.y < -12) b.y = H + 8; const f = kind === 'fly'; glow(b.x, b.y, (f ? 9 : 5) * b.s, f ? [0.95, 1, 0.45] : [1, 0.88, 0.6], (f ? 0.75 : 0.35) * (0.5 + 0.5 * Math.sin(b.p * 2.2))); }
    }
    if (!p.dark && !p.tent && kind !== 'nieve') { const gav = p.aire === 'gaviotas' || p.aire === 'carnaval', N = gav ? 6 : 5; for (let i = 0; i < N; i++) { const u = (t * (gav ? 0.03 : 0.045) + i * (gav ? 0.17 : 0.05)) % 1, x = lerp(-40, W + 60, i % 2 && gav ? 1 - u : u) + Math.sin(i * 9) * 20, y = gy * (0.36 + (gav ? 0.16 : 0.05) * Math.sin(i * 5)) + Math.sin(t * 0.9 + i) * 12, w = (gav ? 13 : 7) + i % 3 * 2, plan = gav && Math.sin(t * 0.5 + i * 2) > 0.1; ave(x, y, w, plan ? -0.18 + Math.sin(t + i) * 0.08 : Math.sin(t * (gav ? 5 : 9) + i * 2) * 0.5, gav ? [1, 1, 1] : hex(p.ink), gav ? 4.4 : 2.6); } }
  }

  /* Cuerda de lado a lado con farolillos o banderines; el viento es una onda que la recorre. */
  function rope(t, y0, y1, sag, n, kind, p, phase) {
    const Q = u => { const w = Math.sin(t * 1.1 + u * 5 + phase) * (3 + gust * 9); return [lerp(-12, W + 12, u), lerp(y0, y1, u) + Math.sin(u * Math.PI) * sag + w * Math.sin(u * Math.PI)]; }, c = p.dark ? [0.36, 0.26, 0.3] : [0.3, 0.09, 0.17];
    for (let i = 0; i < 28; i++) { const a = Q(i / 28), b = Q((i + 1) / 28), d = Math.hypot(b[0] - a[0], b[1] - a[1]); quad(G.dot.ln, a[0], a[1], d + 0.5, 3.4, { oy: 1.7, rot: Math.atan2(b[1] - a[1], b[0] - a[0]), c }); }
    const home = p.modo === 'home', out = p.modo === 'apagon', nt = p.dark && !out, s = kind === 'flag' ? 34 : 36;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, [x, y] = Q(u), a = Math.sin(t * 1.7 + i * 0.8 + phase) * (0.12 + gust * 0.4), k = (i * 5 + (phase | 0)) % 6;
      if (kind === 'flag') sprite('band_' + KEYS[k], x, y - 1, s, { rot: a, sk: Math.sin(t * 3 + i) * 2.4, c: nt ? [0.62, 0.78, 0.8] : null });
      else { sprite('farol_' + KEYS[k], x, y, s, { rot: a, c: out ? [0.34, 0.25, 0.44] : null }); if (nt || home) { const f = 0.85 + 0.15 * Math.sin(t * 5 + i * 3); glow(x - Math.sin(a) * 18, y + 19, 34, [1, 0.72, 0.32], (nt ? 0.55 : 0.2) * f); glow(x - Math.sin(a) * 18, y + 19, 13, [1, 0.8, 0.45], (nt ? 0.5 : 0.2) * f); } }
    }
  }
  /* Faldón de la tómbola: una lona de tres rayas que se repite. */
  function awning(t) { const w = 88, n = Math.ceil(W / w) + 1; for (let i = 0; i < n; i++) sprite('toldo', (i - 0.25) * w, off + 30 + Math.sin(t * 1.6 + i * 0.8) * 2, w / 1.2); }

  function frame(now) {
    if (quieto) return; const dt = Math.min(0.08, (now - last) / 1000 || 0); last = now; if (!W || !gl || gl.isContextLost()) return; const da = helado ? 0 : dt; dtt = da;
    /* reloj propio: si un cuadro tarda (al cargar, al volver de la pausa) nada pega un salto. viento es lo soplado hasta ahora. */
    if (!VB.calm()) reloj += da; viento += da * gust; const t = reloj, p = amb(cur), m = p.modo; racha *= Math.exp(-dt * 1.4); gust += (racha - gust) * (1 - Math.exp(-dt * 5)); if (!helado && !VB.calm() && Math.random() < dt * 0.09) racha = Math.min(1.2, racha + 0.5); gl.viewport(0, 0, cv.width, cv.height); G.W = W; G.H = H;
    if (cohetes(p) && t > next) { next = t + (m === 'traca' ? 0.9 : 2.4) + R0() * 1.8; rays = rays.filter(r => t - r.t < 2.6); const K = () => FLAGS[Math.floor(R0() * 6)]; if (p.aire === 'cohetes') { next = t + 0.45 + R0() * 1.1; const [a, b] = m === 'home' && H > W ? [0.3, 0.2] : [0.06, 0.15]; rays.push({ t: t + 0.8, x: W * (0.1 + R0() * 0.8), y: H * (a + R0() * b), r: Math.min(W, 620) * (0.17 + R0() * 0.13), c: K(), c2: K(), m: R0.int(3), p: R0() * 4 - 2 }); } else rays.push({ t, x: W * (0.12 + R0() * 0.76), y: H * (0.05 + R0() * 0.13), r: 34 + R0() * 34, c: FLAGS[Math.floor(R0() * 6)] }); }
    /* al cambiar de ambiente, el nuevo entra cuando su pueblo ya está cargado */
    const ready = todo(cur).every(k => need(k).ok); if (prev && !ready) { world(prev, t); G.flush(); } else { world(cur, t); G.flush(); if (ready) pintado = true; if (prev) { fade = Math.min(1, fade + dt * 2.2); quad(G.dot.sq, 0, 0, W, H, { c: hex(p.sky[1]), a: Math.pow(1 - fade, 1.4) }); if (fade >= 1) { prev = null; trim(); } } else fade = 1; }
    show = lerp(show, want, 1 - Math.exp(-dt * 7)); const top = off - (1 - show) * 190;
    if (show > 0.02) { if (m === 'home') { rope(t, top + 16, top + 40, 34, 9, 'lamp', p, 0); if (H > 700) rope(t, top + 92, top + 26, 58, 13, 'flag', p, 2); } else if (p.tent) { const o = off; off -= (1 - show) * 100; awning(t); off = o; } else if (m === 'banderines') { rope(t, top + 4, top + 26, 22, 14, 'flag', p, 1); rope(t, top + 40, top + 6, 40, 13, 'flag', p, 4); } else rope(t, top + 2, top + 10, 30, 9, 'lamp', p, 1); }
    G.flush();
  }
  /* Lo que se mueve en un pueblo, suelto y tal como está en el instante cero, con fondo transparente: con esto tools/miniaturas.js hace las láminas de la
     pantalla de carga. P: pincel propio. z: 0 detrás de la capa, 1 delante (en las lomas todo va delante). Devuelve si hay algo que pintar. */
  function suelto(P, key, capa, z, w) {
    const g = G, p = amb(key), K = capa + '-' + p.zona, L = p.zona && VB.ARTE.vivas[K], home = !p.zona && capa === 'lomas' && z, tren = p.zona === 'sevilla' && capa === 'plaza' && z; if (!home && !tren && !(L && (capa === 'lomas' ? z : L.some(m => m.z === z)))) return false; G = P;
    try { if (home) aspas(0, 0, w, 0, [1, 0.74, 0.62]); else { const lomas = capa === 'lomas'; if (lomas && p.zona === 'feria') need('vagon'); const base = (lomas || tren || VB.ARTE.tapas[K]) && need(capa + '-' + p.foto); if (lomas && base.ok) { G.vivas(L, -1, 0, 0, w, 0, {}); G.fondo(base, null, 0, 0, w, w * base.h / base.w, { tapa: null, borra: true }); } for (const q of capa === 'lomas' ? [0, 1] : [z]) if (base && base.ok) piezas(capa, p, q, 0, 0, w, w * base.h / base.w, 0, base, null, {}, {}, true); else G.vivas(L, q, 0, 0, w, 0, { clave: K }); if (tren && base.ok) tranvia(0, 0, w, 0, 0, base, null, { borra: true }); /* en la lámina suelta, lo que tapa al tranvía se le recorta */ } G.flush(); } finally { G = g; } return true;
  }
  /* Sin WebGL (o si el navegador no deja usar las imágenes en él): el mismo pueblo, quieto, como fondo de CSS. */
  function quieta(e) { if (!gl && fija) return; console.warn('Fondo fijo: ' + e.message); gl = null; fija = true; const c = cv.cloneNode(); cv.replaceWith(c); cv = c; theme(); }
  function postal(p) {
    const { z, gy } = rig(p.modo), zw = W * z, x = W / 2 - zw / 2, im = (n, y) => `url(${img(n)}) ${x}px ${y}px/${zw}px auto no-repeat`, a = [im(p.tent ? 'carpa' : 'plaza-' + p.foto, gy - HOR * zw)];
    if (!p.tent) a.push(im('lomas-' + p.foto, gy - zw * 0.62 * (0.5 + 0.1 / 0.62) + 2)); return (p.noche ? 'linear-gradient(#140a30b0,#140a30b0),' : '') + a.join() + ',';
  }
  function boot() { pintado = false; G = VB.pincel(cv); gl = G.gl; G.falla = quieta; S = G.prog(SV, SS); N = G.prog(NV, SN); need('piezas'); }
  function size() { const pr = document.createElement('i'); pr.style.cssText = 'position:fixed;top:0;height:var(--t)'; document.body.append(pr); off = pr.offsetHeight; pr.remove(); W = innerWidth; H = innerHeight; D = Math.min([1.75, 1.35, 1, 0.75][VB.nivel], devicePixelRatio || 1, 2200 / Math.max(W, H)); cv.width = Math.round(W * D); cv.height = Math.round(H * D); bits = []; if (fija) theme(); }
  /* «home» a secas es el menú, con el pueblo que toque (js/fondo.js); «home@plaza» es siempre la plaza al atardecer. */
  const menu = n => (n === 'home' ? 'home@' + VB.fondo.cual() : n);
  function set(name) { name = menu(name); const m = name.split('@')[0]; if (name === cur || !(PAL[m] || VB.rules.MODES[m])) return; prev = prev || cur; fade = 0; pintado = false; cur = name; if (gl) todo(name).forEach(need); racha = 1; theme(); }
  function theme() { const p = amb(cur), r = document.documentElement; if (p.modo === 'home') VB.store.set('carga', { f: p.foto, c: p.sky, s: p.sun, x: p.at[0], r: p.at[2], l: p.luna }); /* para la pantalla de carga */ r.style.setProperty('--on', p.ink); r.style.setProperty('--sky', p.sky[0]); r.dataset.night = p.dark ? '1' : '0'; r.dataset.luz = p.modo; r.dataset.zona = p.zona || 'plaza'; cv.style.background = (fija ? postal(p) : '') + `linear-gradient(${p.sky.join()})`; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = p.sky[0]; }
  function start(canvas) {
    cv = canvas; cur = menu('home'); size(); theme(); try { boot(); } catch (e) { quieta(e); }
    cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', boot); let k; addEventListener('resize', () => { clearTimeout(k); k = setTimeout(size, 90); }); /* cambiar el tamaño borra el lienzo: se repinta en el acto, o se vería un cuadro en negro */ VB.ritmo.alCambiar(() => { size(); frame(performance.now()); }); VB.ritmo.pon(frame, 2);
  }
  VB.scene = { start, ropes: v => { want = v ? 1 : 0; }, set, PAL, ZONA, FLAGS, pausa: v => { quieto = v; }, /* mientras se carga, el pueblo está pintado pero no corre el tiempo */ hiela: v => { helado = v; }, suelto, get fija() { return fija; }, epoca: k => { epoca = { copos: 'nieve', serpentinas: 'paper', petalos: 'petalos', chispas: 'chispas', uvas: 'dust', hojas: 'hojas' }[k] || null; }, gust: (v = 1) => { racha = clamp(racha + v, 0, 1.6); }, get cur() { return cur; }, get amb() { return amb(cur); }, /* el pueblo que toca se ha pintado de verdad y todo lo demás está en la tarjeta gráfica (o ha fallado) */ lista: () => fija || (G && pintado && !prev && !gl.isContextLost() && todo(cur).every(k => need(k).ok) && Object.values(G.tex).every(x => x.ok || !x.go)), ready: () => fija || (G && todo(cur).every(k => need(k).ok)) };
}
