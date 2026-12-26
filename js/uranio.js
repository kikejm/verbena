/* El fondo de la tarjeta de uranio: piedra calcinada con plasma verde que fluye por dentro, en diagonal, con filamentos y ascuas.
   Se dibuja una sola vez por cuadro en un lienzo WebGL común y cada tarjeta a la vista lo copia (girado o en espejo, para que no
   parezcan iguales). Va a 30 por segundo y se para si no se ve ninguna. Sin WebGL queda la foto fija que pone el CSS. */
{
  const VER = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const PIX = `precision highp float;varying vec2 v;uniform sampler2D N;uniform float T,A;
/* ruido suave a partir de una tabla de 64 x 64: dos valores por lectura */
vec2 r(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(N,(i+f+.5)/64.).rg;}
vec2 nube(vec2 p){mat2 m=mat2(1.6,1.2,-1.2,1.6);vec2 s=r(p)*.53;p=m*p+3.1;s+=r(p)*.27;p=m*p+7.7;s+=r(p)*.13;p=m*p+1.3;return s+r(p)*.07;}
float asc(vec2 p,float t){vec2 i=floor(p),f=p-i;vec2 h=r(i*7.31+2.)*.6+.2;float b=r(i*3.17+9.).x,l=length((f-h-.12*vec2(sin(t+b*40.),cos(t*.8+b*60.)))*vec2(1.,1.7));return step(.60,b)*smoothstep(.13,.0,l)*(.55+.45*sin(t*2.6+b*90.));}
void main(){
  vec2 p=vec2(v.x*A,v.y)*1.75;float t=T;
  /* la corriente va en diagonal y estirada, como en una nebulosa */
  vec2 q=mat2(.80,-.60,.60,.80)*p;q=vec2(q.x*.50-t*.075,q.y);
  vec2 w=nube(q*1.15+vec2(0.,t*.045))-.5;
  vec2 u=q+w*1.55;
  vec2 c=nube(u*1.7+vec2(t*.03,-t*.05)),d=nube(u*3.4+vec2(-t*.05,11.));
  /* piedra: grano áspero y casi negro; la energía asoma donde la nube es densa, con borde roto */
  float g=nube(p*7.+vec2(3.,8.)).x,masa=c.x+.22*(d.x-.5)+.07*(g-.5);
  float k=smoothstep(.485,.640,masa),orilla=smoothstep(.45,.55,masa)*(1.-smoothstep(.55,.69,masa));
  float gr=nube(p*19.).y;vec3 col=vec3(.022,.025,.020)+vec3(.150,.146,.125)*smoothstep(.40,.86,g*.72+gr*.36)*(1.-k);
  float z=smoothstep(.52,.86,masa);
  vec3 e=mix(vec3(.012,.20,.045),vec3(.10,.66,.05),z);e=mix(e,vec3(.0,.42,.27),smoothstep(.50,.74,c.y)*.62);e=mix(e,vec3(.50,.98,.14),smoothstep(.68,.92,masa+.10*(d.y-.5)));
  col=mix(col,e*(.62+.66*d.y),k);
  col+=vec3(.16,.62,.03)*orilla*.50;
  /* filamentos: rayos finos que recorren la corriente */
  float f1=1.-abs(2.*nube(u*1.25+vec2(-t*.02,4.)).y-1.),f2=1.-abs(2.*d.y-1.);
  f1=smoothstep(.90,1.,f1);f2=smoothstep(.93,1.,f2);float la=.55+.45*sin(t*1.3+w.x*22.);
  col+=vec3(.52,1.,.20)*f1*f1*(.18+.95*k)*(.65+.35*la)+vec3(.80,1.,.55)*pow(f1,6.)*(.12+k)*.75*la+vec3(.36,.95,.10)*f2*.42*k;
  /* ascuas que derivan */
  vec2 s=vec2(q.x*2.,q.y)*2.6;float a1=asc(s+vec2(-t*.10,t*.05),t),a2=asc(s*1.9+vec2(-t*.16,-t*.06)+4.,t*1.2);
  col+=vec3(.92,1.,.38)*(a1*1.1+a2*.8);
  gl_FragColor=vec4(col/(col*.16+.93),1.);
}`;
  const L = new Set(); let cv, gl, uT, tarea = null, roto = false, vig = null; const ANCHO = [640, 512, 400, 320];
  function arma() {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: true }); if (!gl) throw Error('sin contexto');
    const so = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const P = gl.createProgram(); gl.attachShader(P, so(gl.VERTEX_SHADER, VER)); gl.attachShader(P, so(gl.FRAGMENT_SHADER, PIX)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw Error('no enlaza'); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(P, 'a'), 2, gl.FLOAT, false, 0, 0);
    const D = new Uint8Array(64 * 64 * 4); let s = 20761; for (let i = 0; i < D.length; i++) { s = (s * 16807) % 2147483647; D[i] = s >> 8 & 255; }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    uT = gl.getUniformLocation(P, 'T'); gl.uniform1f(gl.getUniformLocation(P, 'A'), 3.6); cv.addEventListener('webglcontextlost', () => { roto = true; });
  }
  function pinta(ms) {
    const w = ANCHO[VB.nivel || 0], h = Math.round(w / 3.6); if (cv.width !== w) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform1f(uT, 40 + ms / 1000 % 3600); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function copia(c) { if (c.width !== cv.width) { c.width = cv.width; c.height = cv.height; } const g = c.g || (c.g = c.getContext('2d', { alpha: false })), k = c.lado; g.setTransform(k & 1 ? -1 : 1, 0, 0, k & 2 ? -1 : 1, k & 1 ? c.width : 0, k & 2 ? c.height : 0); g.drawImage(cv, 0, 0); c.classList.add('vivo'); }
  const alguno = () => [...L].some(c => c.visto);
  function cuadro(now) { if (roto || !alguno()) { tarea = null; return false; } pinta(now); for (const c of L) if (c.visto) copia(c); if (VB.calm()) { tarea = null; return false; } }
  /* Arranca cuando asoma una tarjeta y se para sola cuando no queda ninguna. Con «menos movimiento», un solo cuadro. */
  const mira = E => { for (const e of E) { const c = e.target; c.visto = e.isIntersecting; if (!c.isConnected && performance.now() - c.nace > 5000) { L.delete(c); vig.unobserve(c); } } if (!tarea && alguno()) tarea = VB.ritmo.pon(cuadro, 2); };
  let turno = 0;
  /* Un lienzo para una tarjeta. Mientras no arranca, o si no puede, se ve la foto fija de debajo. */
  function lienzo() {
    const c = VB.h('canvas.magma', { 'aria-hidden': 'true' }); c.lado = turno++ % 4; c.nace = performance.now(); if (roto) return c;
    try { cv || arma(); } catch (e) { roto = true; return c; }
    vig = vig || new IntersectionObserver(mira); for (const x of L) if (!x.isConnected && c.nace - x.nace > 5000) { L.delete(x); vig.unobserve(x); }
    L.add(c); vig.observe(c); return c;
  }
  VB.uranio = { lienzo, foto(ms, w = 960) { cv || arma(); const h = Math.round(w / 3.6); cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); gl.uniform1f(uT, 40 + ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); return cv.toDataURL('image/png'); } };
}
