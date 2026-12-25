/* Iconos de la app con el arte del juego. Uso: node arte/iconos.js http://localhost:8765  (con el juego servido) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(process.argv[2] || 'http://localhost:8765'); await p.waitForSelector('.home');
  /* capa: 'todo' (icono completo), 'fondo' y 'frente' (icono adaptable de Android). k = tamaño del dibujo respecto al lienzo. */
  const pinta = (n, capa, k, y) => p.evaluate(async ([n, capa, k, y]) => {
    const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), U = n / 512; g.scale(U, U);
    if (capa !== 'frente') {
      g.save(); if (capa === 'fondo') { g.translate(256, 256); g.scale(0.7, 0.7); g.translate(-256, -256); }
      let q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#c8245c'); q.addColorStop(0.55, '#f4616a'); q.addColorStop(1, '#ffb45a'); g.fillStyle = q; g.fillRect(-200, -200, 912, 912);
      g.save(); g.translate(256, 300); for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.fillStyle = 'rgba(255,226,150,.16)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-62, -640); g.lineTo(62, -640); g.fill(); } g.restore();
      q = g.createRadialGradient(256, 300, 20, 256, 300, 250); q.addColorStop(0, '#fff3c4'); q.addColorStop(0.62, '#ffdf86'); q.addColorStop(0.64, 'rgba(255,214,120,.55)'); q.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); g.restore();
    }
    if (capa !== 'fondo') {
      const a = new VB.cast.Actor('faro', 'nada', 'ole'); for (let i = 0; i < 40; i++) a.step(0.03); Object.assign(a.q, { hop: 0, lean: 0, sq: 0, eye: 1.05, smile: 1, open: 0.95, aL: 2.45, aR: 2.45, bL: 0.35, bR: 0.35, fL: 0, fR: 0, gx: 0, gy: 0, yaw: 0, ext: 0, tilt: 0, brow: 0.35 });
      const t = document.createElement('canvas'); t.width = t.height = 8; for (let i = 0; i < 40; i++) { const h = t.getContext('2d'); h.save(); h.scale(3, 3); VB.cast.draw(h, 'faro', 'nada', a.q); h.restore(); await new Promise(r => setTimeout(r, 25)); }
      g.translate(256, y); g.scale(k, k); VB.cast.draw(g, 'faro', 'nada', a.q);
    }
    return c.toDataURL('image/png');
  }, [n, capa, k, y]);
  const guarda = async (f, ...a) => fs.writeFileSync(path.join(R, f), Buffer.from((await pinta(...a)).split(',')[1], 'base64'));
  for (const n of [180, 192, 512]) await guarda(`icons/icon-${n}.png`, n, 'todo', 2.2, 470);
  await guarda('icons/icon-mascara.png', 512, 'todo', 1.72, 428);
  const D = 'android/res/mipmap-xxxhdpi/'; await guarda(D + 'ic_fondo.png', 432, 'fondo'); await guarda(D + 'ic_frente.png', 432, 'frente', 1.3, 390); await guarda(D + 'ic_launcher.png', 192, 'todo', 2.2, 470);
  await b.close(); console.log('iconos listos');
})().catch(e => { console.log('FALLO', e.message); process.exit(1); });
