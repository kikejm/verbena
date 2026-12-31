/* Giros intermedios. Cada personaje viene en 9 fotos, una cada 6 grados. Fundir una con otra se ve a capas; aquí se calcula la
   vista que falta: con la profundidad de cada punto se sabe a dónde se mueve al girar, así que la textura resbala por el volumen.
   Se hace una vez por postura y se guarda; después solo se copia. Sin WebGL, cast.js vuelve al fundido. */
{
  const PASO = 4, GRADOS = 6 * Math.PI / 180, TOPE = 8e6, POR_GOLPE = 4, listas = new Map(), hojas = new Map(), hondas = new Map(); let gl = null, cv, pr, u = {}, mal = false, px = 0, golpe = -1, hechas = 0;
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}';
  /* Con OffscreenCanvas la vista pasa a imagen sin copiarla. */
  const MAPA = (() => { try { return !!new OffscreenCanvas(1, 1).getContext('webgl') && !!OffscreenCanvas.prototype.transferToImageBitmap; } catch { return false; } })();
  /* c: rincón y tamaño de la celda en unidades de juego. f: lo que ocupa una celda en la hoja, que debajo lleva los párpados. a, b: casilla de cada foto en la rejilla de 3×3. g: ángulo desde cada una. */
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D s,d;uniform vec4 c;uniform vec2 a,b,g,m,f;uniform float t;
vec2 en(vec2 q,vec2 k){return k+clamp((q-c.xy)/c.zw,m,1.-m);}
float h(vec2 q,vec2 k){return (texture2D(d,en(q,k)/3.).r-.5)*180.;}
vec4 ve(vec2 q,vec2 k,float r,out float w){float S=sin(r),C=cos(r),y=h(q,k);vec2 z=q;for(int i=0;i<3;i++){z.x=(q.x+y*S)/C;z.y=q.y+(z.x*S+y*(C-1.))*.1219;y=h(z,k);}
float e=q.x-(z.x*C-y*S);w=.02+exp(-e*e*.35);return texture2D(s,en(z,k)*f);}
void main(){vec2 q=c.xy+v*c.zw;float x,y;vec4 A=ve(q,a,g.x,x),B=ve(q,b,g.y,y);x*=1.-t;y*=t;gl_FragColor=(A*x+B*y)/(x+y);}`;

  function arranca() {
    cv = MAPA ? new OffscreenCanvas(4, 4) : document.createElement('canvas'); cv.width = cv.height = 4; gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false }); if (!gl) { mal = true; return; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; mal = true; hojas.clear(); }, { once: true });
    const sh = (k, src) => { const o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); return o; }; pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl = null; mal = true; return; }
    gl.useProgram(pr); for (const k of ['s', 'd', 'c', 'a', 'b', 'g', 'm', 'f', 't']) u[k] = gl.getUniformLocation(pr, k); gl.uniform1i(u.s, 0); gl.uniform1i(u.d, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0); gl.disable(gl.BLEND);
  }
  function textura(clave, im) {
    let t = hojas.get(clave); if (t) { hojas.delete(clave); hojas.set(clave, t); return t; }
    t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); hojas.set(clave, t); if (hojas.size > 14) { const [k, o] = hojas.entries().next().value; gl.deleteTexture(o); hojas.delete(k); } return t;
  }
  const honda = n => { let i = hondas.get(n); if (!i) { i = new Image(); i.ok = false; i.onload = () => { i.ok = true; }; i.src = `img/cast/${n}-d.webp`; hondas.set(n, i); } return i.ok ? i : null; };

  /* La vista número j (hay PASO entre foto y foto) de la hoja n, a k píxeles por unidad. im: la hoja, a kh veces su tamaño. */
  function vista(n, A, j, k, im, kh) {
    const clave = n + '|' + k + '|' + (kh === 1 ? 'g' : 'm') + j; let c = listas.get(clave); if (c) { listas.delete(clave); listas.set(clave, c); return c; }
    if (mal) return null; if (golpe !== VB.ritmo.golpe) { golpe = VB.ritmo.golpe; hechas = 0; }
    /* pocas por cuadro, para no dar tirones: mientras tanto vale la vecina */
    if (hechas >= POR_GOLPE && !VB.giro.libre) for (const d of [1, -1, 2, -2]) { c = listas.get(clave.slice(0, clave.length - String(j).length) + (j + d)); if (c) return c; }
    const D = honda(n); if (!D) return null; if (!gl) arranca(); if (!gl) return null;
    const w = Math.max(2, Math.round(A.w / 3 * k)), h = Math.max(2, Math.round(A.h / 3 * k)), i = Math.min(7, Math.floor(j / PASO)), t = j / PASO - i;
    hechas++; if (MAPA) { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } } else if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
    gl.viewport(0, cv.height - h, w, h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, textura(n + 'd', D)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textura(n + kh, im));
    gl.uniform4f(u.c, A.x, A.y, A.w / 3, A.h / 3); gl.uniform2f(u.a, i % 3, Math.floor(i / 3)); gl.uniform2f(u.b, (i + 1) % 3, Math.floor((i + 1) / 3)); gl.uniform2f(u.g, t * GRADOS, (t - 1) * GRADOS); gl.uniform2f(u.m, 0.6 / (A.w * kh), 0.6 / (A.h * kh)); gl.uniform2f(u.f, A.w * kh / im.naturalWidth, A.h * kh / im.naturalHeight); gl.uniform1f(u.t, t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (MAPA) c = cv.transferToImageBitmap(); else { c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(cv, 0, 0, w, h, 0, 0, w, h); } listas.set(clave, c); px += w * h;
    while (px > TOPE && listas.size > 4) { const [q, o] = listas.entries().next().value; px -= o.width * o.height; tira(o); listas.delete(q); } return c;
  }
  const tira = o => { if (o.close) o.close(); else o.width = o.height = 0; };
  VB.giro = { PASO, vista, honda, /* durante la carga se calculan todas seguidas */ libre: false, falta: () => [...hondas.values()].some(i => !i.ok && !i.complete), get estado() { return { vistas: listas.size, megas: Math.round(px * 4 / 1e5) / 10, mal }; }, suelta() { for (const c of listas.values()) tira(c); listas.clear(); px = 0; } };
}
