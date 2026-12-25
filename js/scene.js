/* Escenario en WebGL: la plaza del pueblo renderizada en 3D, en seis luces, con cielo vivo, molinos, farolillos y banderines al viento. */
{
  const { rng, lerp, clamp } = VB, TAU = Math.PI * 2;
  /* gy: altura del horizonte. z: escala de la plaza respecto al ancho. */
  const PAL = {
    home: { sky: ['#e8486c', '#ff8a5e', '#ffd07a'], sun: '#fff0b8', at: [0.5, 0.2, 0.3], haze: '#ffb070', cloud: '#ffd2b4', shade: '#d9506e', capa: 'plaza', ink: '#3b0a26', dark: false },
    plaza: { sky: ['#ff8a66', '#ffb877', '#ffe6a8'], sun: '#fffbe0', at: [0.16, 0.12, 0.16], haze: '#ffcf8f', cloud: '#fff3e2', shade: '#f59a7e', capa: 'plaza', ink: '#3b0a26', dark: false },
    traca: { sky: ['#032b3a', '#0a5a68', '#2b9a8e'], sun: '#eafbe0', at: [0.84, 0.13, 0.045], haze: '#1f7f80', cloud: '#2f8f92', shade: '#0b4a58', capa: 'plaza', ink: '#fff8e8', dark: true, stars: 1 },
    banderines: { sky: ['#1fa9d6', '#6cd3e6', '#e2f8df'], sun: '#ffffff', at: [0.14, 0.1, 0.1], haze: '#cdeee0', cloud: '#ffffff', shade: '#9fd3ea', capa: 'plaza', ink: '#2a0d2e', dark: false },
    tombola: { sky: ['#7a1024', '#7a1024', '#7a1024'], sun: '#ffe9b0', at: [0.5, -0.2, 0.1], haze: '#ffc02e', cloud: '#ffffff', shade: '#ffffff', capa: 'carpa', ink: '#3b0a26', dark: false, tent: true },
    apagon: { sky: ['#120722', '#2c1248', '#5a2b6a'], sun: '#fbecc8', at: [0.82, 0.14, 0.05], haze: '#4a2462', cloud: '#4c2a68', shade: '#241038', capa: 'plaza', ink: '#ffeed0', dark: true, stars: 1, luna: 1 }
  };
  const FLAGS = ['#e0263a', '#ffcf3b', '#2f55d4', '#fff8ef', '#129a5b', '#ee4a8b'], KEYS = ['rojo', 'yema', 'azul', 'crema', 'verde', 'rosa'];
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  let cv, gl, W = 0, H = 0, D = 1, cur = 'home', prev = null, fade = 1, last = 0, skip = 0, gust = 0, show = 1, want = 1, off = 0, P = null, S = null, buf, buf2, tex = {}, dot = null, R0 = rng(5), bits = [], rays = [], next = 1, fija = false;

  const VS = 'attribute vec2 p;attribute vec2 u;attribute vec4 c;varying vec2 v;varying vec4 k;uniform vec2 r;void main(){v=u;k=c;gl_Position=vec4(p.x/r.x*2.-1.,1.-p.y/r.y*2.,0.,1.);}';
  const FS = 'precision mediump float;varying vec2 v;varying vec4 k;uniform sampler2D t;uniform vec4 m;void main(){vec4 a=texture2D(t,v);vec3 q=mix(a.rgb,m.rgb*a.a,m.a);gl_FragColor=vec4(q*k.rgb,a.a)*k.a;}';
  const SS = `precision highp float;varying vec2 v;uniform vec2 r;uniform float gy,t,st,lu;uniform vec3 a,b,c,s,h;uniform vec3 at;
float n(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=v*r;float y=clamp(p.y/gy,0.,1.);vec3 q=y<.55?mix(a,b,smoothstep(0.,1.,y/.55)):mix(b,c,smoothstep(0.,1.,(y-.55)/.45));
vec2 o=vec2(at.x*r.x,at.y*r.y);float d=length(p-o),R=at.z*r.x;
if(st>0.){vec2 g=floor(p/13.);float w=n(g);vec2 f=(g+.5+(vec2(n(g+3.),n(g+7.))-.5)*.7)*13.;float e=length(p-f);float z=.55+.45*sin(t*(1.+w*3.)+w*40.);q+=step(.86,w)*(1.-y)*smoothstep(1.5*w,0.,e)*z*vec3(1.,.95,.8);}
q=mix(q,s,exp(-max(d-R,0.)/(R*1.9))*.62);float A=smoothstep(R+1.2,R-1.2,d);
if(lu>0.){float m=smoothstep(R*.92,R*.92-1.6,length(p-o-vec2(R*.42,-R*.18)));A*=1.-m;}
else if(st<1.){float an=atan(p.y-o.y,p.x-o.x);q+=s*.05*smoothstep(.2,1.,sin(an*14.+t*.05))*exp(-d/(r.x*.7));}
q=mix(q,s,A);q=mix(q,h,smoothstep(.72,1.02,y)*.55);q+=(n(p+t)-.5)/160.;gl_FragColor=vec4(q,1.);}`;
  const SV = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';

  function prog(vs, fs) {
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u, a: k => gl.getAttribLocation(p, k) };
  }
  function texture(src) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, w: src.width || src.naturalWidth, h: src.height || src.naturalHeight };
  }
  /* Las texturas de cada ambiente se piden al entrar y se sueltan al salir: en el móvil manda la memoria. */
  function need(name) {
    const x = tex[name] || (tex[name] = { ok: false }); if (x.ok || x.go || performance.now() < x.no) return x; x.go = true;
    VB.art.image('img/plaza/' + name + '.webp').then(im => { x.go = false; if (gl && !gl.isContextLost()) try { Object.assign(x, texture(im)); x.ok = true; } catch (e) { quieta(e); } }, () => { x.go = false; x.no = performance.now() + 4000; }); return x;
  }
  const layers = n => (PAL[n].tent ? ['carpa'] : ['lomas-' + n, 'plaza-' + n]);
  function trim() { const keep = new Set([cur, prev].filter(Boolean).flatMap(layers).concat('piezas')); for (const k in tex) if (!keep.has(k) && tex[k].ok) { gl.deleteTexture(tex[k].t); delete tex[k]; } }

  /* Lote de cuadriláteros de una misma textura. */
  const N = 512, V = new Float32Array(N * 6 * 8); let q = 0, bt = null, badd = false, tint = [1, 1, 1, 0];
  function flush() {
    if (!q) return; gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, q * 48), gl.DYNAMIC_DRAW); for (const [k, n, o] of [['p', 2, 0], ['u', 2, 8], ['c', 4, 16]]) { const a = P.a(k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 32, o); }
    gl.uniform2f(P.u.r, W, H); gl.uniform4fv(P.u.m, tint); gl.bindTexture(gl.TEXTURE_2D, bt); if (badd) gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, q * 6); q = 0;
  }
  /* ox, oy: punto de giro dentro del sprite. uv en [0, 1]. */
  function quad(t, x, y, w, h, { ox = 0, oy = 0, rot = 0, uv = null, c = null, a = 1, add = false, sk = 0 } = {}) {
    if (bt !== t.t || badd !== add || q >= N) { flush(); bt = t.t; badd = add; } const [u0, v0, u1, v1] = uv || [0, 0, 1, 1], C = Math.cos(rot), S2 = Math.sin(rot), [r, g, b] = c || [1, 1, 1]; let o = q * 48;
    const pt = (px, py, u, v) => { const X = px - ox + sk * (py / h), Y = py - oy; V[o++] = x + X * C - Y * S2; V[o++] = y + X * S2 + Y * C; V[o++] = u; V[o++] = v; V[o++] = r; V[o++] = g; V[o++] = b; V[o++] = a; };
    pt(0, 0, u0, v0); pt(w, 0, u1, v0); pt(0, h, u0, v1); pt(0, h, u0, v1); pt(w, 0, u1, v0); pt(w, h, u1, v1); q++;
  }
  const glow = (x, y, r, c, a) => quad(dot, x - r, y - r, r * 2, r * 2, { c, a, add: true });

  /* Encuadre: en la portada se ve el pueblo entero; jugando, la cámara se acerca y el tablero descansa sobre el empedrado. */
  function rig(name) { const home = name === 'home', z = home ? Math.max(1.04, H / W * 0.5) : Math.max(1.36, H / W * 0.72); return { z, gy: home ? H * 0.655 : H * 0.36 }; }
  const HOR = 0.62;
  function sprite(k, x, y, s, o = {}) { const e = VB.ARTE.piezas[k], t = tex.piezas; if (!e || !t || !t.ok) return; const m = s / e[6]; quad(t, x, y, e[2] * m, e[3] * m, { ...o, ox: -e[4] * m, oy: -e[5] * m, uv: [e[0] / t.w, e[1] / t.h, (e[0] + e[2]) / t.w, (e[1] + e[3]) / t.h] }); }

  function world(name, t, al) {
    const p = PAL[name], { z, gy } = rig(name), sway = VB.calm() ? 0 : Math.sin(t * 0.13) * 5, zw = W * z;
    if (!p.tent) {
      flush(); gl.useProgram(S.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf2); const a = S.a('p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(S.u.r, W, H); gl.uniform1f(S.u.gy, gy); gl.uniform1f(S.u.t, t % 600); gl.uniform1f(S.u.st, p.stars ? 1 : 0); gl.uniform1f(S.u.lu, p.luna ? 1 : 0); for (const [k, c] of [['a', p.sky[0]], ['b', p.sky[1]], ['c', p.sky[2]], ['s', p.sun], ['h', p.haze]]) gl.uniform3fv(S.u[k], hex(c));
      gl.uniform3f(S.u.at, p.at[0], name === 'home' ? (gy - W * 0.62) / H : p.at[1], p.at[2]); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
      const c = hex(p.cloud), w = W + 420; for (let i = 0; i < 6; i++) { const s = [1.05, 0.62, 0.8, 0.5, 0.92, 0.7][i] * Math.min(W, 520) * 0.42, x = (((i * 0.37 + 0.12) * w + t * (3 + i * 1.3)) % w) - 210, y = gy * [0.3, 0.52, 0.68, 0.18, 0.8, 0.42][i]; sprite('nube_' + (i % 3 + 1), x + sway * 0.2, y, s, { c, a: (p.dark ? 0.38 : 0.92) * (i === 4 ? 0.8 : 1) }); }
      if (name === 'traca') for (const r of rays) burst(r, t);
      const L = need('lomas-' + name); if (L.ok) { const h = zw * L.h / L.w, x = W / 2 - zw / 2 + sway * 0.4, y = gy - h * (0.5 + 0.1 / 0.62) + 2; quad(L, x, y, zw, h); flush();
        const d = p.dark ? (name === 'traca' ? [0.24, 0.52, 0.56] : [0.32, 0.22, 0.46]) : name === 'home' ? [1, 0.74, 0.62] : [1, 0.97, 0.93]; VB.ARTE.molinos.forEach((m, i) => sprite('aspas', x + m[0] * zw, y + m[1] * zw, m[2] * zw, { rot: (i % 2 ? -1 : 1) * t * (0.32 + i * 0.05 + gust * 0.2) + i, c: d })); }
    }
    const T = need(p.tent ? 'carpa' : 'plaza-' + name); if (T.ok) { const h = zw * T.h / T.w; quad(T, W / 2 - zw / 2 + sway, gy - HOR * zw, zw, h); const low = gy - HOR * zw + h; if (low < H) quad(T, W / 2 - zw / 2 + sway, low - 1, zw, H - low + 2, { uv: [0, 0.985, 1, 1] }); }
    air(name, p, t, gy, dtt);
  }
  /* Vida en el aire: vencejos, papelillos, luciérnagas y cohetes lejanos. */
  let dtt = 0;
  function burst(r, t) { const u = (t - r.t) / 1.9; if (u < 0 || u > 1) return; const k = 1 - Math.pow(1 - u, 3), c = hex(r.c); if (u < 0.3) glow(r.x, r.y, 90 * (1 - u / 0.3) + 30, c, 0.5 * (1 - u / 0.3)); for (let i = 0; i < 42; i++) { const a = i * 2.399, d = r.r * k * (0.35 + 0.65 * ((i * 7 % 10) / 10)), s = 3.4 * (1 - u) + 1; glow(r.x + Math.cos(a) * d, r.y + Math.sin(a) * d + u * u * 34, s * 2, i % 3 ? c : [1, 0.95, 0.8], (1 - u) * (0.7 + 0.3 * Math.sin(t * 30 + i))); } }
  function air(name, p, t, gy, dt) {
    if (VB.calm()) return; const kind = name === 'apagon' ? 'fly' : p.dark ? 'dust' : p.tent || name === 'banderines' ? 'paper' : 'dust', n = kind === 'paper' ? 22 : 18;
    while (bits.length < n) bits.push({ x: R0() * W, y: R0() * H, s: 0.6 + R0() * 0.8, p: R0() * TAU, k: R0.int ? R0.int(6) : Math.floor(R0() * 6) });
    for (const b of bits) {
      b.p += dt * (1 + b.s); if (kind === 'paper') { b.y += dt * (16 + b.s * 18); b.x += dt * (Math.sin(b.p) * 16 + gust * 90); if (b.y > H + 10) { b.y = -10; b.x = R0() * W; } if (b.x > W + 10) b.x = -10; quad(dot.sq, b.x, b.y, 7 * b.s * Math.abs(Math.cos(b.p * 1.7)) + 1, 5 * b.s, { rot: b.p * 0.8, c: hex(FLAGS[b.k]), a: 0.9 }); }
      else { b.x += dt * (Math.sin(b.p * 0.7) * 9 + 3 + gust * 60); b.y += dt * (Math.cos(b.p * 0.5) * 7 - 3); if (b.x > W + 12) b.x = -12; if (b.y < -12) b.y = H + 8; const f = kind === 'fly'; glow(b.x, b.y, (f ? 9 : 5) * b.s, f ? [0.95, 1, 0.45] : [1, 0.88, 0.6], (f ? 0.75 : 0.35) * (0.5 + 0.5 * Math.sin(b.p * 2.2))); }
    }
    if (name === 'home' || name === 'banderines') for (let i = 0; i < 5; i++) { const u = (t * 0.045 + i * 0.05) % 1, x = lerp(-40, W + 60, u) + Math.sin(i * 9) * 20, y = gy * (0.36 + 0.05 * Math.sin(i * 5)) + Math.sin(t * 0.9 + i) * 12, w = 7 + i % 3 * 2, f = Math.sin(t * 9 + i * 2) * 0.5, c = hex(p.ink); quad(dot.ln, x, y, w, 2.6, { oy: 1.3, rot: -0.45 - f, c, a: 0.6 }); quad(dot.ln, x, y, w, 2.6, { oy: 1.3, rot: Math.PI + 0.45 + f, c, a: 0.6 }); }
  }

  /* Cuerda de lado a lado con farolillos o banderines; el viento es una onda que la recorre. */
  function rope(t, y0, y1, sag, n, kind, p, phase) {
    const Q = u => { const w = Math.sin(t * 1.1 + u * 5 + phase) * (3 + gust * 9); return [lerp(-12, W + 12, u), lerp(y0, y1, u) + Math.sin(u * Math.PI) * sag + w * Math.sin(u * Math.PI)]; }, c = p.dark ? [0.36, 0.26, 0.3] : [0.3, 0.09, 0.17];
    for (let i = 0; i < 28; i++) { const a = Q(i / 28), b = Q((i + 1) / 28), d = Math.hypot(b[0] - a[0], b[1] - a[1]); quad(dot.ln, a[0], a[1], d + 0.5, 3.4, { oy: 1.7, rot: Math.atan2(b[1] - a[1], b[0] - a[0]), c }); }
    const out = cur === 'apagon', nt = p.dark && !out, s = kind === 'flag' ? 34 : 36;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, [x, y] = Q(u), a = Math.sin(t * 1.7 + i * 0.8 + phase) * (0.12 + gust * 0.4), k = (i * 5 + (phase | 0)) % 6;
      if (kind === 'flag') sprite('band_' + KEYS[k], x, y - 1, s, { rot: a, sk: Math.sin(t * 3 + i) * 2.4, c: nt ? [0.62, 0.78, 0.8] : null });
      else { sprite('farol_' + KEYS[k], x, y, s, { rot: a, c: out ? [0.34, 0.25, 0.44] : null }); if (nt || cur === 'home') { const f = 0.85 + 0.15 * Math.sin(t * 5 + i * 3); glow(x - Math.sin(a) * 18, y + 19, 34, [1, 0.72, 0.32], (nt ? 0.55 : 0.2) * f); glow(x - Math.sin(a) * 18, y + 19, 13, [1, 0.8, 0.45], (nt ? 0.5 : 0.2) * f); } }
    }
  }
  /* Faldón de la tómbola: una lona de tres rayas que se repite. */
  function awning(t) { const w = 88, n = Math.ceil(W / w) + 1; for (let i = 0; i < n; i++) sprite('toldo', (i - 0.25) * w, off + 30 + Math.sin(t * 1.6 + i * 0.8) * 2, w / 1.2); }

  function frame(now) {
    requestAnimationFrame(frame); ritmo(now); skip ^= 1; if (skip && fade >= 1) return; const dt = Math.min(0.08, (now - last) / 1000 || 0); last = now; if (!W || !gl || gl.isContextLost()) return; dtt = dt;
    const t = VB.calm() ? 0 : now / 1000, p = PAL[cur]; gust *= Math.exp(-dt * 1.4); gl.viewport(0, 0, cv.width, cv.height);
    if (cur === 'traca' && t > next) { next = t + 0.9 + R0() * 1.8; rays = rays.filter(r => t - r.t < 2); rays.push({ t, x: W * (0.12 + R0() * 0.76), y: H * (0.05 + R0() * 0.13), r: 34 + R0() * 34, c: FLAGS[Math.floor(R0() * 6)] }); }
    /* al cambiar de ambiente, el nuevo entra cuando su plaza ya está cargada */
    const ready = layers(cur).every(k => need(k).ok); if (prev && !ready) { world(prev, t); flush(); } else { world(cur, t); flush(); if (prev) { fade = Math.min(1, fade + dt * 2.2); const c = hex(PAL[cur].sky[1]); quad(dot.sq, 0, 0, W, H, { c, a: Math.pow(1 - fade, 1.4) }); if (fade >= 1) { prev = null; trim(); } } else fade = 1; }
    show = lerp(show, want, 1 - Math.exp(-dt * 7)); const top = off - (1 - show) * 190;
    if (show > 0.02 && dot) { if (cur === 'home') { rope(t, top + 16, top + 40, 34, 9, 'lamp', p, 0); if (H > 700) rope(t, top + 92, top + 26, 58, 13, 'flag', p, 2); } else if (p.tent) { const o = off; off -= (1 - show) * 100; awning(t); off = o; } else if (cur === 'banderines') { rope(t, top + 4, top + 26, 22, 14, 'flag', p, 1); rope(t, top + 40, top + 6, 40, 13, 'flag', p, 4); } else rope(t, top + 2, top + 10, 30, 9, 'lamp', p, 1); }
    flush();
  }
  /* Sin WebGL (o si el navegador no deja usar las imágenes en él): la misma plaza, quieta, como fondo de CSS. */
  function quieta(e) { if (!gl && fija) return; console.warn('Fondo fijo: ' + e.message); gl = null; fija = true; const c = cv.cloneNode(); cv.replaceWith(c); cv = c; theme(); }
  function postal(p) {
    const { z, gy } = rig(cur), zw = W * z, x = W / 2 - zw / 2, im = (n, y) => `url(img/plaza/${n}.webp) ${x}px ${y}px/${zw}px auto no-repeat`, a = [im(p.tent ? 'carpa' : 'plaza-' + cur, gy - HOR * zw)];
    if (!p.tent) a.push(im('lomas-' + cur, gy - zw * 0.62 * (0.5 + 0.1 / 0.62) + 2)); return a.join() + ',';
  }
  function boot() {
    gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); if (!gl) throw Error('sin contexto'); tex = {}; P = prog(VS, FS); S = prog(SV, SS); buf = gl.createBuffer(); buf2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf2); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [o, a] of [[0, 1], [0.25, 0.55], [0.6, 0.14], [1, 0]]) r.addColorStop(o, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); dot = texture(c); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); dot.sq = texture(c); /* línea con los bordes difuminados: cuerdas y pájaros sin dientes de sierra */ g.clearRect(0, 0, 64, 64); const l = g.createLinearGradient(0, 0, 0, 64); for (const [o, v] of [[0, 0], [0.3, 1], [0.7, 1], [1, 0]]) l.addColorStop(o, `rgba(255,255,255,${v})`); g.fillStyle = l; g.fillRect(0, 0, 64, 64); dot.ln = texture(c); need('piezas');
  }
  /* Si el móvil no llega a unos 43 cuadros por segundo se baja un nivel de definición. Si con eso no mejora
     (ahorro de batería a 30 Hz, por ejemplo) se vuelve al nivel de antes y no se toca más. */
  VB.nivel = 0; const rit = { n: -40, t: 0, l: 0, antes: 0, fijo: false };
  function ritmo(now) {
    const d = now - rit.l; rit.l = now; if (rit.fijo || !gl || d > 250) return; if (++rit.n <= 0) return; rit.t += d; if (rit.n < 110) return; const m = rit.t / rit.n; rit.n = -20; rit.t = 0;
    if (rit.antes) { if (m > rit.antes * 0.9) { VB.nivel--; rit.fijo = true; size(); return; } rit.antes = 0; }
    if (m > 23) { if (VB.nivel < 2) { rit.antes = m; VB.nivel++; size(); } else rit.fijo = true; }
  }
  function size() { const pr = document.createElement('i'); pr.style.cssText = 'position:fixed;top:0;height:var(--t)'; document.body.append(pr); off = pr.offsetHeight; pr.remove(); W = innerWidth; H = innerHeight; D = Math.min([2, 1.5, 1.1][VB.nivel], devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D); bits = []; if (fija) theme(); }
  function set(name) { if (name === cur) return; prev = prev || cur; fade = 0; cur = name; if (gl) layers(name).forEach(need); gust = 1; theme(); }
  function theme() { const p = PAL[cur], r = document.documentElement; r.style.setProperty('--on', p.ink); r.style.setProperty('--sky', p.sky[0]); r.dataset.night = p.dark ? '1' : '0'; r.dataset.luz = cur; cv.style.background = (fija ? postal(p) : '') + `linear-gradient(${p.sky.join()})`; const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = p.sky[0]; }
  function start(canvas) {
    cv = canvas; size(); theme(); try { boot(); } catch (e) { quieta(e); }
    cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', boot); let k; addEventListener('resize', () => { clearTimeout(k); k = setTimeout(size, 90); }); requestAnimationFrame(frame);
  }
  VB.scene = { start, ropes: v => { want = v ? 1 : 0; }, set, PAL, FLAGS, gust: (v = 1) => { gust = clamp(gust + v, 0, 1.6); }, get cur() { return cur; }, ready: () => fija || layers(cur).every(k => need(k).ok) };
}
