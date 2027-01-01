/* Pincel WebGL: lo comparten el escenario y el mapa. Lotes de cuadriláteros, brillos, piezas giradas en su plano
   y fondos con vida: una máscara dice qué se mece con el viento, qué es agua y qué da luz. */
{
  const TAU = Math.PI * 2, HP = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const VS = 'attribute vec2 p;attribute vec2 u;attribute vec4 c;varying vec2 v;varying vec4 k;uniform vec3 r;void main(){v=u;k=c;gl_Position=vec4((p.x+r.z)/r.x*2.-1.,1.-p.y/r.y*2.,0.,1.);}';
  const FS = HP + 'varying vec2 v;varying vec4 k;uniform sampler2D t;uniform vec4 m;void main(){vec4 a=texture2D(t,v);vec3 q=mix(a.rgb,m.rgb*a.a,m.a);gl_FragColor=vec4(q*k.rgb,a.a)*k.a;}';
  const FV = 'attribute vec2 p;varying vec2 v;uniform vec4 q;uniform vec4 w;uniform vec3 r;void main(){v=mix(w.xy,w.zw,p);vec2 o=q.xy+p*q.zw;gl_Position=vec4((o.x+r.z)/r.x*2.-1.,1.-o.y/r.y*2.,0.,1.);}';
  /* El ruido (nubes, agua, bordes) sale de una textura de 256 × 256 al azar: una lectura por píxel en lugar de cuatro senos.
     hz: altura del horizonte en anchos (negativa en el mapa, que se ve desde arriba). so: sombra de las nubes que pasan.
     El agua lleva cáusticas: dos mallas de crestas que se cruzan, puestas en perspectiva sobre su plano.
     T tiempo, g ráfaga, n noche (0 a 1), al alto/ancho, o fundido de los bordes: arriba liso, abajo a manchas, como la hierba que se come la arena. */
  const FF = HP + `varying vec2 v;uniform sampler2D t,m,rz,tp;uniform float T,g,n,al,hz,so,tn,um;uniform vec2 o;uniform vec4 tb,tc;
float ru(vec2 p){vec2 i=floor(p),f=fract(p);return texture2D(rz,(i+f*f*(3.-2.*f)+.5)/256.).r;}
float cr(vec2 p){return 1.-abs(2.*ru(p)-1.);}
void main(){vec3 k=texture2D(m,v).rgb;k*=k;float y=v.y*al,b=y-hz;
float s=sin(T*1.4+v.x*9.+y*5.)+.5*sin(T*2.9+v.x*27.-y*13.);vec2 d=vec2(s,s*.22/al)*k.r*(.0062+g*.012);
d+=k.g*vec2(sin(y*230.+T*2.1)*.0012+sin(v.x*46.+y*120.-T*1.3)*.0017,sin(v.x*70.+T*1.7)*.0012/al);
vec4 a=texture2D(t,v+d);vec3 c=a.rgb;if(k.g>.02){vec2 w=hz<0.?vec2(v.x,y*1.5)*30.:vec2((v.x-.5)*1.4,.22)/max(b,.012)*3.4;vec2 e=vec2(ru(w*.7+T*.35),ru(w*.7+9.-T*.3))*1.3;float z=cr(w+e+T*.22)*cr(w*1.35-e.yx-T*.17+4.);float l=hz<0.?1.:smoothstep(.006,.07,b);c+=k.g*a.a*vec3(.80,1.,.94)*(pow(z,5.)*.85*l+pow(z,2.)*.07);}
if(so>0.){float q=max(b,0.)+.14;vec2 w=hz<0.?vec2(v.x,y)*2.4+vec2(T*.03,-T*.012):vec2((v.x-.5)/q-T*.05,.5/q+min(b,0.)*3.);c*=mix(vec3(1.),vec3(.70,.74,.90),so*smoothstep(.46,.70,.66*ru(w*1.1)+.34*ru(w*2.7+3.)));}
float q0=ru(v*vec2(11.,11.*al)),f=.5+.3*sin(T*1.7+17.*q0)+.2*sin(T*3.1+29.*q0+1.);
vec3 di=c+c*k.b*.5*(f-.5),no=c*vec3(.25,.24,.50)+a.a*k.b*vec3(1.,.70,.32)*(.7+.4*f);
float e=smoothstep(0.,max(o.x,1e-4),v.y);if(o.y>0.){float q=(1.-v.y)/o.y;if(q<1.){vec2 w=vec2(v.x,y);float u=.12+.7*(.6*ru(w*vec2(11.,13.)+7.)+.28*ru(w*34.)+.12*ru(w*90.));e*=smoothstep(u-.09,u+.09,q)*smoothstep(0.,.05,q);}}gl_FragColor=vec4(mix(di,no,n),a.a)*e;
if(tn>0.){float h=texture2D(tp,mix(tc.xy,tc.zw,clamp((v+d-tb.xy)/(tb.zw-tb.xy),0.,1.))).r;gl_FragColor*=um>0.?smoothstep(um-.004,um+.004,h):h;}}`;

  VB.pincel = (cv, alpha = false) => {
    const gl = cv.getContext('webgl', { alpha, antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); if (!gl) throw Error('sin contexto');
    const N = 512, V = new Float32Array(N * 48), G = { gl, W: 1, H: 1, ox: 0 }; let q = 0, bt = null, badd = false;
    function prog(vs, fs) {
      const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
      gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u, a: k => gl.getAttribLocation(p, k) };
    }
    function texture(src) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, w: src.width || src.naturalWidth, h: src.height || src.naturalHeight };
    }
    /* ruido, siempre puesto en la unidad 2 */
    { const R = VB.rng(77), d = new Uint8Array(65536).map(() => R() * 256); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, d); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0); }
    const P = prog(VS, FS), F = prog(FV, FF), buf = gl.createBuffer(), uno = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, uno); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enable(gl.BLEND);
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), rad = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [o, a] of [[0, 1], [0.25, 0.55], [0.6, 0.14], [1, 0]]) rad.addColorStop(o, `rgba(255,255,255,${a})`); g.fillStyle = rad; g.fillRect(0, 0, 64, 64); const dot = texture(c); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); dot.sq = texture(c);
    /* línea con los bordes difuminados: cuerdas y pájaros sin dientes de sierra */
    g.clearRect(0, 0, 64, 64); const l = g.createLinearGradient(0, 0, 0, 64); for (const [o, v] of [[0, 0], [0.3, 1], [0.7, 1], [1, 0]]) l.addColorStop(o, `rgba(255,255,255,${v})`); g.fillStyle = l; g.fillRect(0, 0, 64, 64); dot.ln = texture(c);
    g.clearRect(0, 0, 64, 64); const di = g.createRadialGradient(32, 32, 0, 32, 32, 31); for (const [o, a] of [[0, 1], [0.82, 1], [1, 0]]) di.addColorStop(o, `rgba(255,255,255,${a})`); g.fillStyle = di; g.fillRect(0, 0, 64, 64); dot.di = texture(c);

    function flush() {
      if (!q) return; gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, q * 48), gl.DYNAMIC_DRAW); for (const [k, n, o] of [['p', 2, 0], ['u', 2, 8], ['c', 4, 16]]) { const a = P.a(k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 32, o); }
      gl.uniform3f(P.u.r, G.W, G.H, G.ox); gl.uniform4f(P.u.m, 1, 1, 1, 0); gl.bindTexture(gl.TEXTURE_2D, bt); if (badd) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); /* luz sobre luz sin quemar: cada brillo suma menos cuanto más claro está el fondo */ else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, q * 6); q = 0;
    }
    /* Cuatro esquinas en pantalla, en orden: arriba izquierda, arriba derecha, abajo izquierda, abajo derecha. */
    function poli(t, p, [u0, v0, u1, v1], [r, g, b], a, add) {
      if (bt !== t.t || badd !== add || q >= N) { flush(); bt = t.t; badd = add; } let o = q * 48;
      for (const [i, u, v] of [[0, u0, v0], [1, u1, v0], [2, u0, v1], [2, u0, v1], [1, u1, v0], [3, u1, v1]]) { V[o++] = p[i * 2]; V[o++] = p[i * 2 + 1]; V[o++] = u; V[o++] = v; V[o++] = r; V[o++] = g; V[o++] = b; V[o++] = a; } q++;
    }
    const ENT = [0, 0, 1, 1], BL = [1, 1, 1];
    /* ox, oy: punto de giro dentro del sprite. uv en [0, 1]. */
    function quad(t, x, y, w, h, { ox = 0, oy = 0, rot = 0, uv = null, c = null, a = 1, add = false, sk = 0 } = {}) {
      const C = Math.cos(rot), S = Math.sin(rot), p = []; for (const [px, py] of [[0, 0], [w, 0], [0, h], [w, h]]) { const X = px - ox + sk * (py / h), Y = py - oy; p.push(x + X * C - Y * S, y + X * S + Y * C); } poli(t, p, uv || ENT, c || BL, a, add);
    }
    const glow = (x, y, r, c, a) => quad(dot, x - r, y - r, r * 2, r * 2, { c, a, add: true });
    const uvs = (e, t) => [e[0] / t.w, e[1] / t.h, (e[0] + e[2]) / t.w, (e[1] + e[3]) / t.h];
    /* Pieza de un atlas, de pie. s: tamaño en pantalla de una unidad de la pieza. */
    function pieza(t, e, x, y, s, o = {}) { if (!e || !t || !t.ok) return; const m = s / e[6]; quad(t, x, y, e[2] * m, e[3] * m, { ...o, ox: -e[4] * m, oy: -e[5] * m, uv: uvs(e, t) }); }
    /* Pieza plana puesta en su plano del mundo: X e Y son los ejes en pantalla de una unidad. th: giro en ese plano. */
    function plano(t, e, x, y, X, Y, th = 0, c = null, a = 1) {
      if (!e || !t || !t.ok) return; const C = Math.cos(th), S = Math.sin(th), p = []; for (const [px, py] of [[0, 0], [e[2], 0], [0, e[3]], [e[2], e[3]]]) { const u = (px + e[4]) / e[6], v = -(py + e[5]) / e[6], U = u * C + v * S, W = v * C - u * S; p.push(x + X[0] * U + Y[0] * W, y + X[1] * U + Y[1] * W); } poli(t, p, uvs(e, t), c || BL, a, false);
    }
    /* Fondo con vida. */
    function fondo(t, m, x, y, w, h, { T = 0, g = 0, n = 0, uv = ENT, o0 = 0, o1 = 0, hz = -1, so = 0, tapa = null, borra = tapa && tapa.borra } = {}) {
      /* tapa: repintar solo lo que la máscara marca dentro de un recuadro (b, en partes de la imagen; c, dónde está en la lámina de máscaras). um: la lámina guarda cercanías y solo se repinta lo que pasa de ese valor. borra: en vez de pintar, quitar lo ya puesto. */
      if (tapa) { const [a, b, c, d] = tapa.b; x += a * w; y += b * h; w *= c - a; h *= d - b; uv = tapa.b; }
      flush(); gl.useProgram(F.p); gl.bindBuffer(gl.ARRAY_BUFFER, uno); const a = F.a('p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); gl.uniform3f(F.u.r, G.W, G.H, G.ox); gl.uniform4f(F.u.q, x, y, w, h); gl.uniform4f(F.u.w, ...uv); gl.uniform1f(F.u.T, T % 1256.637); gl.uniform1f(F.u.g, g); gl.uniform1f(F.u.n, n); gl.uniform1f(F.u.hz, hz); gl.uniform1f(F.u.so, so); gl.uniform1f(F.u.al, t.h / t.w); gl.uniform2f(F.u.o, o0, o1);
      gl.uniform1f(F.u.tn, tapa ? 1 : 0); gl.uniform1i(F.u.tp, 3); gl.uniform1f(F.u.um, tapa && tapa.um || 0); if (tapa) { gl.uniform4f(F.u.tb, ...tapa.b); gl.uniform4f(F.u.tc, ...tapa.t); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tapa.tex.t); }
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, m && m.ok ? m.t : nada.t); gl.uniform1i(F.u.m, 1); gl.uniform1i(F.u.rz, 2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(F.u.t, 0); gl.blendFunc(borra ? gl.ZERO : gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); bt = null;
    }
    const nc = document.createElement('canvas'); nc.width = nc.height = 1; const ng = nc.getContext('2d'); ng.fillStyle = '#000'; ng.fillRect(0, 0, 1, 1); const nada = texture(nc);

    /* Texturas por nombre: se piden al entrar y se sueltan al salir, que en el móvil manda la memoria. */
    const tex = {}; function need(url) {
      const x = tex[url] || (tex[url] = { ok: false }); if (x.ok || x.go || performance.now() < x.no) return x; x.go = true;
      VB.art.image(url).then(im => { x.go = false; if (!gl.isContextLost() && tex[url] === x) try { Object.assign(x, texture(im)); x.ok = true; } catch (e) { G.falla ? G.falla(e) : console.warn(e); } }, () => { x.go = false; x.no = performance.now() + 4000; }); return x;
    }
    /* Fondo con sus tiras laterales (lado: cuánto añade cada una, en anchos). Entran un poco en el centro y ahí se funden. */
    function ancha(url, tiras, lado) {
      const k = url + '+', x = tex[k] || (tex[k] = { ok: false }); if (x.ok || x.go || performance.now() < x.no) return x; x.go = true;
      Promise.all([url, tiras].map(VB.art.image)).then(([a, b]) => { x.go = false; if (gl.isContextLost() || tex[k] !== x) return; const w = a.naturalWidth || a.width, hh = a.naturalHeight || a.height, l = Math.round(w * lado), s = Math.round(w * 0.04), c = document.createElement('canvas'), g = c.getContext('2d'), d = document.createElement('canvas'), e = d.getContext('2d'), m = (b.naturalWidth || b.width) / 2, n = b.naturalHeight || b.height; c.width = w + l * 2; c.height = d.height = hh; d.width = l + s; g.drawImage(a, l, 0, w, hh);
        for (const i of [0, 1]) { const q = i ? e.createLinearGradient(0, 0, s, 0) : e.createLinearGradient(l + s, 0, l, 0); q.addColorStop(0, 'transparent'); q.addColorStop(1, '#000'); e.globalCompositeOperation = 'copy'; e.drawImage(b, i * m, 0, m, n, 0, 0, l + s, hh); e.globalCompositeOperation = 'destination-in'; e.fillStyle = q; e.fillRect(0, 0, l + s, hh); g.drawImage(d, i * (w - s + l), 0); }
        Object.assign(x, texture(c)); x.ok = true; c.width = c.height = d.width = d.height = 1; }, () => { x.go = false; x.no = performance.now() + 4000; }); return x;
    }
    function trim(keep) { for (const k in tex) if (!keep.has(k) && tex[k].ok) { gl.deleteTexture(tex[k].t); delete tex[k]; } }

    /* ---------- piezas con vida que venían marcadas en los renders ---------- */
    const CAB = ['rojo', 'ocre', 'azul', 'verde', 'vino'], E = k => VB.ARTE.vivas[k];
    /* v: viento acumulado (nunca tiempo × ráfaga: al cambiar la ráfaga las aspas pegarían un acelerón). L: lista de la capa; x0, y0, w: dónde está pintada; z: 0 detrás, 1 delante. */
    /* El tren de la montaña rusa: m.p es el recorrido (puntos a la misma distancia), m.s dónde va la cabeza en cada instante de la vuelta (más deprisa
       abajo), m.t lo que dura y m.u cuánto mide una unidad del mundo. Los vagones, en img/plaza/vagon.webp, se apoyan en el raíl y giran con él. */
    function tren(m, x0, y0, w, T, c) {
      const V = need('img/plaza/vagon.webp'); if (!V.ok) return; const lee = (L, u) => { const i = Math.min(L.length - 2, Math.floor(u * (L.length - 1))); return [L[i], L[i + 1], u * (L.length - 1) - i]; };
      const [a, b, r] = lee(m.s, (T / m.t + 0.2) % 1), cabeza = a + (b - a) * r, hueco = 2.25 / m.largo, an = 2.2 * m.u * w, al = an * 0.75;
      for (let k = 0; k < 5; k++) { const [p, q, f] = lee(m.p, (cabeza - k * hueco + 1) % 1); quad(V, x0 + (p[0] + (q[0] - p[0]) * f) * w, y0 + (p[1] + (q[1] - p[1]) * f) * w, an, al, { ox: an / 2, oy: al * 0.94, rot: Math.atan2(q[1] - p[1], q[0] - p[0]), uv: [(k % 3) / 3, 0, (k % 3 + 1) / 3, 1], c }); }
    }
    function vivas(L, z, x0, y0, w, T, { n = 0, v: soplo = 0, clave = '', orden = null, tras = null } = {}) {
      if (!L) return; const A = need('img/vivas.webp'); if (!A.ok) return; const nc = n ? [1 - 0.62 * n, 1 - 0.64 * n, 1 - 0.36 * n] : null;
      /* orden: de atrás adelante; tras(i): repintar lo que queda por delante de la pieza i */
      (orden || L.map((_, i) => i)).forEach(i => { const m = L[i];
        if (m.z !== z) return; const x = x0 + (m.c ? m.c[0] : 0) * w, y = y0 + (m.c ? m.c[1] : 0.3) * w; if (y < -w || y > G.H + w) return; const X = m.x && [m.x[0] * w, m.x[1] * w], Y = m.y && [m.y[0] * w, m.y[1] * w];
        if (m.k === 'via') tren(m, x0, y0, w, T, nc);
        else if (m.k === 'aspas') plano(A, E('aspas'), x, y, X, Y, (i % 2 ? -1 : 1) * (T * (0.5 + (i % 3) * 0.09) + soplo * 0.3) + i, nc);
        else if (m.k === 'rueda') {
          const th = T * 0.16 * (i % 2 ? -1 : 1) + i; plano(A, E('rueda'), x, y, X, Y, th, nc); const u = [X[0] / 2, X[1] / 2], v = [Y[0] / 2, Y[1] / 2], s = Math.hypot(X[0], X[1]) / 2;
          for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + th, U = Math.sin(a) * 2, W = Math.cos(a) * 2, cx = x + u[0] * U + v[0] * W, cy = y + u[1] * U + v[1] * W, e = E('cab_' + CAB[k % 5]); pieza(A, e, cx, cy, s, { rot: Math.sin(T * 1.1 + k) * 0.07, c: nc }); }
          plano(A, E('patas'), x, y, X, Y, 0, nc); for (let k = 0; k < 20; k++) { const a = k * TAU / 20 + th, on = 0.5 + 0.5 * Math.sin(T * 5 - k * 0.94); glow(x + u[0] * Math.sin(a) * 2 + v[0] * Math.cos(a) * 2, y + u[1] * Math.sin(a) * 2 + v[1] * Math.cos(a) * 2, s * (0.22 + 0.16 * on), [1, 0.78, 0.4], 0.25 + 0.55 * on); }
        } else if (m.k === 'humo') { const s = w * 0.03 * (m.s || 1); for (let k = 0; k < 7; k++) { const u = (T * 0.11 + k / 7 + i * 0.37) % 1; quad(dot, x + Math.sin(T * 0.6 + k + u * 4) * s * u * 0.8 + u * u * s * 1.7 - s * (0.35 + u), y - u * s * 4.4 - s * (0.35 + u), s * 2 * (0.35 + u), s * 2 * (0.35 + u), { c: n ? [0.5, 0.46, 0.66] : [1, 0.99, 0.98], a: 0.5 * (1 - u) * Math.min(1, u * 6) }); } }
        else if (m.k === 'corte') { const e = E(clave + '-' + m.i); if (!e) return; const bx = (m.b[2] - m.b[0]) * w, by = (m.b[3] - m.b[1]) * w, tren = m.m === 'tren', dr = tren ? Math.sin(T * 0.3 + i) * m.a * w : m.m === 'barca' ? Math.sin(T * 0.07 + i * 2.1) * (m.a || 0.035) * w : 0, bo = Math.sin(T * 1.25 + i * 1.7), U = uvs(e, A);
          /* su reflejo en el agua: la misma pieza boca abajo, más corta y temblando */
          for (let r = 0; r < (tren ? 0 : 4); r++) { const a = r / 4, b = (r + 1) / 4, v = q => U[3] + (U[1] - U[3]) * q, pie = y + (m.b[3] - m.c[1]) * w - by * 0.05; quad(A, x + dr - (m.c[0] - m.b[0]) * w + Math.sin(T * 2.1 + r * 1.9 + i) * bx * 0.02 * (r + 1), pie + by * 0.55 * a, bx, by * 0.55 / 4 + 0.5, { uv: [U[0], v(a), U[2], v(b)], c: nc || [0.78, 0.94, 1], a: 0.34 * (1 - a * 0.85) }); }
          quad(A, x + dr, y + (tren ? Math.abs(Math.sin(T * 9)) * by * 0.008 : bo * bx * 0.022), bx, by, { ox: (m.c[0] - m.b[0]) * w, oy: (m.c[1] - m.b[1]) * w, rot: tren ? 0 : Math.sin(T * 0.95 + i) * 0.055, uv: U, c: nc }); }
        if (tras) tras(i);
      });
    }
    return Object.assign(G, { prog, texture, flush, suelta: () => { bt = null; }, quad, glow, dot, pieza, plano, fondo, vivas, need, ancha, trim, tex, uno, E });
  };
}
