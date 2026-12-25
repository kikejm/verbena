/* Miniaturas de los escenarios para elegirlos en los ajustes de la partida (img/mapa/t1..7.webp).
   Uso, con el juego servido en local: node arte/miniaturas.js http://localhost:8765/ */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const Z = { plaza: 1, huerto: 2, puerto: 3, molinos: 4, sierra: 5, feria: 6, nevada: 7 }, OUT = path.join(__dirname, '../img/mapa');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); await p.goto(process.argv[2]); await p.waitForSelector('.home'); await p.evaluate(() => { for (const q of ['#app', '#fx']) document.querySelector(q).style.visibility = 'hidden'; VB.scene.ropes(false); });
  for (const [k, n] of Object.entries(Z)) {
    await p.evaluate(k => VB.scene.set('plaza' + (k === 'plaza' ? '' : '@' + k)), k); await p.waitForTimeout(3200); const png = (await p.screenshot({ clip: { x: 0, y: 96, width: 390, height: 390 } })).toString('base64');
    const w = await p.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(i, 0, 0, 200, 200); return c.toDataURL('image/webp', 0.82).split(',')[1]; }, png); fs.writeFileSync(path.join(OUT, `t${n}.webp`), Buffer.from(w, 'base64'));
  }
  await b.close(); console.log('listo');
})();
