/* Los fondos vivos de las tarjetas de logros más altas: uranio, magma, ópalo negro, tormenta, galaxia y traca final.
   Un solo lienzo WebGL pinta cada material una vez por cuadro y las tarjetas a la vista lo copian (en espejo, para que no parezcan
   iguales). Solo se preparan y se pintan los materiales que se ven. Va a 30 por segundo y se para si no se ve ninguno.
   Sin WebGL queda la foto fija que pone el CSS (t_N.webp, sacadas con «foto»). */
{
  const VER = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const BASE = `precision highp float;varying vec2 v;uniform sampler2D N;uniform float T,A;
vec2 r(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(N,(i+f+.5)/64.).rg;}
vec4 azar(vec2 i){return texture2D(N,(floor(i)+.5)/64.);}
vec2 nube(vec2 p){mat2 m=mat2(1.6,1.2,-1.2,1.6);vec2 s=r(p)*.53;p=m*p+3.1;s+=r(p)*.27;p=m*p+7.7;s+=r(p)*.13;p=m*p+1.3;return s+r(p)*.07;}
float asc(vec2 p,float t){vec2 i=floor(p),f=p-i;vec2 h=r(i*7.31+2.)*.6+.2;float b=r(i*3.17+9.).x,l=length((f-h-.12*vec2(sin(t+b*40.),cos(t*.8+b*60.)))*vec2(1.,1.7));return step(.60,b)*smoothstep(.13,.0,l)*(.55+.45*sin(t*2.6+b*90.));}
vec3 arco(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}
/* distancia al borde de las celdas, y el azar de la celda */
vec4 celdas(vec2 p,float mov){vec2 n=floor(p),f=p-n,mg,mr;float md=8.;vec2 id=n;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 o=azar(n+g).rg;o=.5+.38*sin(mov+6.2831*o);vec2 q=g+o-f;float d=dot(q,q);if(d<md){md=d;mr=q;mg=g;}}id=n+mg;float e=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=mg+vec2(float(i),float(j));vec2 o=azar(n+g).rg;o=.5+.38*sin(mov+6.2831*o);vec2 q=g+o-f;vec2 w=q-mr;if(dot(w,w)>.0001)e=min(e,dot(.5*(mr+q),normalize(w)));}return vec4(e,md,id);}
`;
  const PIX = {
    7: `void main(){vec2 p=vec2(v.x*A,v.y)*1.75;float t=T;vec2 q=mat2(.80,-.60,.60,.80)*p;q=vec2(q.x*.50-t*.075,q.y);vec2 w=nube(q*1.15+vec2(0.,t*.045))-.5;vec2 u=q+w*1.55;vec2 c=nube(u*1.7+vec2(t*.03,-t*.05)),d=nube(u*3.4+vec2(-t*.05,11.));
float g=nube(p*7.+vec2(3.,8.)).x,masa=c.x+.22*(d.x-.5)+.07*(g-.5);float k=smoothstep(.485,.640,masa),orilla=smoothstep(.45,.55,masa)*(1.-smoothstep(.55,.69,masa));float gr=nube(p*19.).y;vec3 col=vec3(.022,.025,.020)+vec3(.150,.146,.125)*smoothstep(.40,.86,g*.72+gr*.36)*(1.-k);float z=smoothstep(.52,.86,masa);
vec3 e=mix(vec3(.012,.20,.045),vec3(.10,.66,.05),z);e=mix(e,vec3(.0,.42,.27),smoothstep(.50,.74,c.y)*.62);e=mix(e,vec3(.50,.98,.14),smoothstep(.68,.92,masa+.10*(d.y-.5)));col=mix(col,e*(.62+.66*d.y),k);col+=vec3(.16,.62,.03)*orilla*.50;
float f1=1.-abs(2.*nube(u*1.25+vec2(-t*.02,4.)).y-1.),f2=1.-abs(2.*d.y-1.);f1=smoothstep(.90,1.,f1);f2=smoothstep(.93,1.,f2);float la=.55+.45*sin(t*1.3+w.x*22.);col+=vec3(.52,1.,.20)*f1*f1*(.18+.95*k)*(.65+.35*la)+vec3(.80,1.,.55)*pow(f1,6.)*(.12+k)*.75*la+vec3(.36,.95,.10)*f2*.42*k;
vec2 s=vec2(q.x*2.,q.y)*2.6;float a1=asc(s+vec2(-t*.10,t*.05),t),a2=asc(s*1.9+vec2(-t*.16,-t*.06)+4.,t*1.2);col+=vec3(.92,1.,.38)*(a1*1.1+a2*.8);gl_FragColor=vec4(col/(col*.16+.93),1.);}`,
    /* magma: placas de basalto que se abren y se cierran sobre un río de lava */
    8: `void main(){vec2 p=vec2(v.x*A,v.y);float t=T;vec2 w=nube(p*2.2+vec2(t*.02,0.))-.5;vec2 q=p*2.1+w*.55+vec2(t*.055,-t*.02);vec4 c=celdas(q,t*.22);
float ancho=.05+.30*smoothstep(.42,.72,nube(p*.85+vec2(-t*.05,t*.03)).x);float g=nube(p*9.+vec2(t*.055,-t*.02)*4.3).x,g2=nube(p*21.).y;float e=c.x+.10*(g-.5);float l=1.-smoothstep(ancho*.45,ancho,e);
vec2 f=p*3.2+w*2.2+vec2(t*.20,t*.05);vec2 n=nube(f+nube(f*.7+vec2(0.,t*.12))*1.6);float h=clamp(.30+1.05*(n.x-.28)+.45*(1.-smoothstep(0.,ancho,e)),0.,1.25);
vec3 lava=vec3(1.05*smoothstep(0.,.42,h),.90*pow(smoothstep(.22,1.05,h),1.7),.42*pow(smoothstep(.62,1.25,h),2.2));
float az=azar(c.zw).b;vec3 roca=vec3(.050,.030,.028)+vec3(.16,.10,.085)*smoothstep(.35,.85,g*.7+g2*.4)*(.5+.7*az);float canto=smoothstep(ancho+.16,ancho,e);roca+=vec3(.75,.10,.01)*canto*canto*(.55+.45*sin(t*1.1+az*20.));
vec3 col=mix(roca,lava,l);col+=vec3(.50,.08,.0)*exp(-max(e-ancho*.5,0.)*9.)*.55;
vec2 s=p*3.+vec2(-t*.10,-t*.34);col+=vec3(1.,.62,.16)*(asc(s+w,t*1.6)*1.2+asc(s*1.9+5.,t*2.2)*.9);gl_FragColor=vec4(col,1.);}`,
    /* ópalo negro: teselas que cambian de color al girar la luz, bajo un velo lechoso */
    9: `void main(){vec2 p=vec2(v.x*A,v.y);float t=T;vec2 w=nube(p*1.5+4.)-.5;vec3 col=vec3(.018,.022,.075)+vec3(.02,.06,.16)*nube(p*2.+vec2(t*.03,0.)).x;
for(int k=0;k<2;k++){float K=float(k);vec2 q=mat2(.86,.5,-.5,.86)*p*(3.1+K*2.9)+w*(2.4-K*.8)+K*13.;vec4 c=celdas(q,1.+K*2.);vec4 a=azar(c.zw+K*7.);
float giro=t*(.34+.25*a.b)+a.a*6.283;float ve=nube(p*1.25+vec2(t*.06+K*4.,-t*.04)).x;float luz=pow(.5+.5*cos(giro+p.x*1.6),3.)*smoothstep(.28,.56,ve+.16*(a.g-.5));
float raya=.72+.28*sin(dot(q,vec2(cos(a.r*6.28),sin(a.r*6.28)))*17.+t*.6);vec3 tono=arco(a.r*.42+ve*1.5+t*.035+p.x*.12);tono=pow(tono,vec3(1.35))*1.25;
col+=tono*luz*raya*smoothstep(.0,.09,c.x)*(k==0?1.15:.70);}
float lechoso=smoothstep(.52,.80,nube(p*1.1+w+vec2(-t*.05,2.)).y);col+=mix(vec3(.12,.35,.62),vec3(.65,.30,.62),v.x)*lechoso*.38;
float b=p.x*.6+p.y-fract(t*.085)*4.6+.6;col+=(.25+arco(b*1.3)*.75)*exp(-b*b*26.)*.42;
vec2 s=p*4.4;col+=vec3(1.)*(asc(s,t*1.4)*.9);gl_FragColor=vec4(col/(col*.22+.86),1.);}`,
    /* tormenta: nubes que se encienden por dentro y rayos que cruzan de punta a punta */
    10: `float rayo(vec2 p,float s,float amp){float x=p.x*1.5;float y=.5+amp*((r(vec2(x*1.1+s,s*3.7)).x-.5)*1.5+(r(vec2(x*3.7+s*2.,s)).y-.5)*.62+(r(vec2(x*11.+s,s*5.)).x-.5)*.26+(r(vec2(x*27.,s*9.)).y-.5)*.10);return abs(p.y-y);}
float fogo(float t,float k,out float s){float c=t*(.42+k*.11)+k*3.7;s=floor(c)*7.13+k*19.;float f=fract(c);return step(f,.55)*(exp(-f*9.)+.75*exp(-abs(f-.16)*30.)+.45*exp(-abs(f-.27)*40.));}
void main(){vec2 p=vec2(v.x*A,v.y);float t=T;vec2 w=nube(p*1.3+vec2(t*.05,0.))-.5;vec2 c=nube(p*1.9+w*1.5+vec2(t*.10,t*.02)),d=nube(p*4.6+w*2.+vec2(t*.16,6.));float m=c.x*.72+d.x*.34;
vec3 col=mix(vec3(.030,.016,.110),vec3(.25,.17,.62),smoothstep(.34,.80,m));col=mix(col,vec3(.08,.26,.62),smoothstep(.52,.80,c.y)*.5);float luz=0.;
for(int i=0;i<3;i++){float k=float(i),s,f=fogo(t,k,s);vec4 a=texture2D(N,vec2(s*.137,s*.071));float cx=a.r*A;luz+=f*exp(-pow((p.x-cx)*.95,2.))*(.35+1.1*smoothstep(.36,.75,m));
float dd=rayo(p+vec2(0.,(a.g-.5)*.40),s,1.05),x0=a.b*A*.35,x1=A*(.62+.5*a.a);float en=smoothstep(x0-.1,x0+.1,p.x)*(1.-smoothstep(x1-.3,x1,p.x));col+=en*f*(vec3(.78,.74,1.)*.0105/(dd+.0045)+vec3(.30,.22,1.)*.050/(dd+.05));
float d2=rayo(p+vec2(.0,(a.g-.5)*.40+(p.x-cx)*(a.b-.5)*1.3),s+3.,.9);col+=en*f*smoothstep(0.,.3,p.x-cx)*(1.-smoothstep(.5,1.3,p.x-cx))*vec3(.60,.62,1.)*.0060/(d2+.006);}
col+=vec3(.46,.38,.98)*luz*.95;float h=rayo(p,floor(t*9.)*1.7,.30);col+=(vec3(.55,.62,1.)*.0036/(h+.004)+vec3(.25,.20,.9)*.014/(h+.05))*(.42+.35*sin(t*23.)*sin(t*7.));
gl_FragColor=vec4(col/(col*.20+.88),1.);}`,
    /* galaxia: la espiral gira despacio, con el núcleo detrás de la medalla */
    11: `float est(vec2 p,float t,float dens){vec2 i=floor(p),f=p-i;vec4 a=azar(i);vec2 d=f-(.2+.6*a.rg);float b=step(dens,a.b),l=length(d);float ti=.55+.45*sin(t*(1.+3.*a.a)+a.a*40.);return b*ti*(smoothstep(.10,.0,l)+.30*a.a*(exp(-abs(d.x)*46.-abs(d.y)*9.)+exp(-abs(d.y)*46.-abs(d.x)*9.)));}
void main(){vec2 p=vec2(v.x*A,v.y);float t=T;vec2 c=p-vec2(.50,.52);c=mat2(.94,-.34,.34,.94)*c;c.y*=1.75;float R=length(c),an=atan(c.y,c.x);float g=an+2.6*log(R+.10)-t*.16;vec2 rot=vec2(cos(g),sin(g));vec2 n=nube(rot*1.3+R*1.5+3.),m=nube(p*2.7+vec2(t*.02,0.)),fi=nube(vec2(cos(an-t*.05),sin(an-t*.05))*R*4.5+9.);
float br=pow(.5+.5*cos(2.*g+1.6*(n.x-.5)),2.2);float cae=exp(-R*.40);vec3 col=vec3(.022,.012,.070)+vec3(.13,.03,.22)*smoothstep(.40,.80,m.x)+vec3(.0,.09,.24)*smoothstep(.45,.85,m.y);
vec3 to=mix(vec3(1.,.72,.50),vec3(.95,.26,.80),smoothstep(.15,.75,R));to=mix(to,vec3(.36,.38,1.),smoothstep(.7,1.9,R));to=mix(to,vec3(.10,.70,.95),smoothstep(1.7,3.1,R)*.7);
col+=to*br*cae*(.35+1.5*smoothstep(.30,.80,fi.x))*1.35;col*=1.-.55*smoothstep(.52,.75,fi.y)*br*smoothstep(.2,.5,R);col+=vec3(1.,.86,.66)*exp(-R*R*9.)*1.2+vec3(1.,.55,.60)*exp(-R*3.)*.40;
vec2 e=p+vec2(t*.008,0.);col+=vec3(.95,.92,1.)*est(e*7.,t,.66)+vec3(.80,.86,1.)*est(e*13.+5.,t*1.3,.60)*.75+vec3(1.,.8,.95)*est(e*3.4+9.,t*.8,.80)*1.25;
float k=t*.16,f=fract(k);vec4 a=azar(vec2(floor(k)*3.,5.));vec2 o=vec2(.8+a.r*1.6,1.05),di=normalize(vec2(1.,-.42)),q=p-o-di*f*9.;float la=dot(q,di),pe=length(q-di*la);col+=vec3(.85,.92,1.)*step(la,0.)*exp(la*3.4)*exp(-pe*pe*9000.)*1.5*step(f,.45);
gl_FragColor=vec4(col/(col*.24+.84),1.);}`,
    /* traca: castillo de fuegos sobre la noche de la verbena */
    12: `vec3 color(float k){k=fract(k)*6.;return k<1.?vec3(1.,.20,.26):k<2.?vec3(1.,.72,.12):k<3.?vec3(.16,.95,.50):k<4.?vec3(.22,.58,1.):k<5.?vec3(1.,.28,.74):vec3(1.,.45,.08);}
void main(){vec2 p=vec2(v.x*A,v.y);float t=T;vec2 n=nube(p*1.7+vec2(t*.05,0.));vec3 col=mix(vec3(.055,.018,.15),vec3(.012,.014,.085),v.y);vec3 hum=vec3(0.);
for(int i=0;i<7;i++){float k=float(i),c=t*.30+k*.1429*1.0+k*3.,s=floor(c),f=fract(c);vec4 a=azar(vec2(s*5.+k*11.,k*3.+s)),b=azar(vec2(s*3.+k*7.+31.,k+s*2.));vec2 o=vec2((k+.5+(a.r-.5)*1.1)*A/7.,.34+.50*a.g);o.x=mod(o.x+s*1.37,A);vec3 cc=color(a.b),c2=color(a.b+.17+.3*b.g);
if(f<.16){float u=f/.16;vec2 q=p-vec2(o.x+.05*sin(u*9.+k)*(1.-u),mix(-.15,o.y,1.-(1.-u)*(1.-u)));col+=vec3(1.,.78,.40)*(.0016/(dot(q,q)+.0008)+exp(-abs(q.x)*90.)*step(q.y,0.)*exp(q.y*9.)*.8)*(1.-u*.4);}
else{float u=(f-.16)/.84;vec2 q=p-o;float ra=(.38+.36*b.r)*(1.-exp(-u*4.6));q.y+=u*u*.26;float R=length(q),an=atan(q.y,q.x)+b.b*6.28;float pal=step(.78,b.a);float M=pal>.5?22.:30.;float j=floor(an/6.2832*M),fa=fract(an/6.2832*M)-.5;float h=azar(vec2(mod(j,M)+k*9.,s+k)).r;float rr=ra*(.74+.30*h);float lat=abs(fa)*6.2832/M*R;float vida=pow(1.-u,.85);
float cola=(pal>.5?.62:.34)*(.3+ra);float es=smoothstep(rr-cola,rr,R)*step(R,rr);float tre=.6+.4*sin(t*31.+h*80.);vec3 tt=pal>.5?vec3(1.,.72,.26):mix(cc,c2,step(.55,R/max(ra,.01)));
col+=tt*es*es*exp(-lat*lat*26000.)*vida*2.3;float pu=length(vec2(R-rr,lat));col+=mix(tt,vec3(1.,.95,.80),.42)*(.00050/(pu*pu+.00022))*vida*tre;
float r2=ra*.52*(.8+.3*h);float p2=length(vec2(R-r2,lat));col+=c2*(.00030/(p2*p2+.00016))*vida*(1.-pal);
col+=tt*exp(-R*R*34.)*exp(-u*13.)*2.4;hum+=tt*exp(-R*R*5.)*vida*.42;}}
col+=hum*(.35+1.3*smoothstep(.35,.75,n.x));vec2 s=p*3.4+vec2(0.,t*.26);col+=vec3(1.,.80,.36)*asc(s,t*2.)*.8+color(n.y*3.)*asc(s*1.7+3.,t*2.4)*.7;gl_FragColor=vec4(col/(col*.20+.88),1.);}`
  };
  /* Cómo se puede girar cada uno sin que se note: 1 en espejo, 2 boca abajo. Las ascuas suben, los cohetes también, y el núcleo de la galaxia va tras la medalla. */
  const GIRO = { 7: 3, 8: 1, 9: 3, 10: 3, 11: 2, 12: 1 };
  const L = new Set(), P = {}; let cv, gl, V, tarea = null, roto = false, vig = null; const ANCHO = [512, 448, 384, 320];
  const so = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  function arma() {
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: true }); if (!gl) throw Error('sin contexto');
    V = so(gl.VERTEX_SHADER, VER); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const D = new Uint8Array(64 * 64 * 4); let s = 20761; for (let i = 0; i < D.length; i++) { s = (s * 16807) % 2147483647; D[i] = s >> 8 & 255; }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    cv.addEventListener('webglcontextlost', () => { roto = true; });
  }
  /* El programa de un material, la primera vez que hace falta. Si no compila, esa tarjeta se queda con su foto. */
  function prog(k) {
    if (k in P) return P[k]; const p = gl.createProgram(); gl.attachShader(p, V); gl.attachShader(p, so(gl.FRAGMENT_SHADER, BASE + PIX[k])); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return (P[k] = null);
    gl.useProgram(p); gl.uniform1f(gl.getUniformLocation(p, 'A'), 3.6); return (P[k] = { p, t: gl.getUniformLocation(p, 'T') });
  }
  function mide(w) { if (cv.width === w) return; cv.width = w; cv.height = Math.round(w / 3.6); gl.viewport(0, 0, cv.width, cv.height); }
  function pinta(k, s) { const q = prog(k); if (!q) return false; gl.useProgram(q.p); gl.uniform1f(q.t, s); gl.drawArrays(gl.TRIANGLES, 0, 3); return true; }
  function copia(c) { if (c.width !== cv.width) { c.width = cv.width; c.height = cv.height; } const g = c.g || (c.g = c.getContext('2d', { alpha: false })), k = c.lado & GIRO[c.mat]; g.setTransform(k & 1 ? -1 : 1, 0, 0, k & 2 ? -1 : 1, k & 1 ? c.width : 0, k & 2 ? c.height : 0); g.drawImage(cv, 0, 0); c.classList.add('vivo'); }
  function cuadro(now) {
    const ve = [...L].filter(c => c.visto); if (roto || !ve.length) { tarea = null; return false; }
    mide(ANCHO[VB.nivel || 0]); for (const k of new Set(ve.map(c => c.mat))) if (pinta(k, 40 + now / 1000 % 3600)) for (const c of ve) if (c.mat === k) copia(c);
    if (VB.calm()) { tarea = null; return false; }
  }
  /* Arranca cuando asoma una tarjeta y se para sola cuando no queda ninguna. Con «menos movimiento», un solo cuadro. */
  const mira = E => { for (const e of E) { const c = e.target; c.visto = e.isIntersecting; if (!c.isConnected && performance.now() - c.nace > 5000) { L.delete(c); vig.unobserve(c); } } if (!tarea && [...L].some(c => c.visto)) tarea = VB.ritmo.pon(cuadro, 2); };
  let turno = 0;
  /* Un lienzo para una tarjeta del nivel k. Mientras no arranca, o si no puede, se ve la foto fija de debajo. */
  function lienzo(k) {
    const c = VB.h('canvas.magma', { 'aria-hidden': 'true' }); c.mat = k; c.lado = turno++ % 4; c.nace = performance.now(); if (roto) return c;
    try { cv || arma(); } catch (e) { roto = true; return c; }
    vig = vig || new IntersectionObserver(mira); for (const x of L) if (!x.isConnected && c.nace - x.nace > 5000) { L.delete(x); vig.unobserve(x); }
    L.add(c); vig.observe(c); return c;
  }
  const quita = c => { c.remove(); L.delete(c); vig && vig.unobserve(c); };
  VB.materiales = { lienzo, quita, foto(k, ms, w = 1040) { cv || arma(); mide(w); return pinta(k, 40 + ms / 1000) ? cv.toDataURL('image/png') : null; } };
}
