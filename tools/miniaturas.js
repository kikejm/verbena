/* Miniaturas del fondo del menú (img/fondos), sacadas del propio juego: una por pueblo del camino.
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
  await b.close(); s.close();
})().catch(e => { console.error(e); process.exit(1); });
