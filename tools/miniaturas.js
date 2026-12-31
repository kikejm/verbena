/* Miniaturas del fondo del menú (img/fondos), sacadas del propio juego: una por pueblo del camino. Y, para la pantalla de carga, lo que se mueve en cada uno
   (aspas, norias, barcos…), parado y en láminas transparentes: img/plaza/quieto-* y su lista, js/arte-quieto.js.
   Uso: node tools/miniaturas.js [pueblo…]. Sin nombres, las hace todas. Hace falta al añadir un pueblo. */
const http = require('http'), fs = require('fs'), path = require('path'), RAIZ = path.join(__dirname, '..'), SAL = path.join(RAIZ, 'img/fondos');
let PW; try { PW = require('playwright'); } catch { PW = require('playwright-core'); }
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp' };
(async () => {
  const s = http.createServer((q, a) => fs.readFile(path.join(RAIZ, q.url.split('?')[0].replace(/\/$/, '/index.html')), (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': TIPO[q.url.split('?')[0].split('.').pop()] || 'text/html' }); a.end(d); })); await new Promise(r => s.listen(0, '127.0.0.1', r));
  const b = await PW.chromium.launch(process.env.CI ? { channel: 'chrome' } : {}), p = await b.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); await p.goto(`http://127.0.0.1:${s.address().port}/?mock`); await p.waitForSelector('body.ready .home', { timeout: 60000 });
  await p.addStyleTag({ content: 'body>*:not(#bg){visibility:hidden!important}#bg{visibility:visible!important}' }); await p.evaluate(() => VB.scene.ropes(false)); fs.mkdirSync(SAL, { recursive: true });
  const L = process.argv.slice(2); for (const k of L.length ? L : await p.evaluate(() => VB.camino.ZONAS.map(z => z.k))) {
    await p.evaluate(k => VB.scene.set('home@' + k), k); await p.waitForFunction(() => VB.scene.ready(), null, { timeout: 60000 }); await p.waitForTimeout(3500);
    const png = (await p.screenshot({ clip: { x: 0, y: 250, width: 390, height: 560 } })).toString('base64');
    const w = await p.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = 210; c.height = 302; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 210, 302); return c.toDataURL('image/webp', 0.82).split(',')[1]; }, png);
    fs.writeFileSync(path.join(SAL, k + '.webp'), Buffer.from(w, 'base64')); console.log(k);
  }
  const F = path.join(RAIZ, 'js/arte-quieto.js'); global.VB = {}; if (fs.existsSync(F)) require(F); const Q = global.VB.QUIETO || {};
  for (const k of L.length ? L : ['home', ...await p.evaluate(() => VB.camino.ZONAS.map(z => z.k).filter(k => VB.scene.ZONA[k]))]) {
    const R = await p.evaluate(async k => {
      const amb = k === 'home' ? 'home' : 'home@' + k, o = {}; for (const capa of ['lomas', 'plaza']) for (const z of [0, 1]) {
        const im = await VB.art.image(`img/plaza/${capa}-${k}.webp`), c = document.createElement('canvas'); c.width = 1200; c.height = Math.round(1200 * im.naturalHeight / im.naturalWidth); const G = VB.pincel(c, true), pinta = () => { G.W = c.width; G.H = c.height; G.gl.viewport(0, 0, c.width, c.height); G.gl.clear(G.gl.COLOR_BUFFER_BIT); return VB.scene.suelto(G, amb, capa, z, c.width); };
        if (pinta()) { for (let i = 0; i < 3; i++) { while (Object.values(G.tex).some(t => !t.ok)) await VB.wait(50); pinta(); } o[capa + '-' + z] = c.toDataURL('image/webp', 0.85).split(',')[1]; } G.gl.getExtension('WEBGL_lose_context').loseContext();
      } return o;
    }, k);
    delete Q[k]; for (const n in R) { fs.writeFileSync(path.join(RAIZ, `img/plaza/quieto-${n}-${k}.webp`), Buffer.from(R[n], 'base64')); (Q[k] = Q[k] || []).push(n); } console.log(k, Object.keys(R).join(' ') || 'nada suelto');
  }
  fs.writeFileSync(F, '/* Láminas de la pantalla de carga con lo que se mueve en cada pueblo. Lo escribe tools/miniaturas.js. */\nVB.QUIETO = ' + JSON.stringify(Q) + ';\n');
  await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1); });
