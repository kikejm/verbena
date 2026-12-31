/* Pantalla de carga. La barra dice lo que de verdad falta: primero, letras, idioma y dibujos; después, con la portada ya puesta debajo,
   se suben las texturas, se calculan los giros de los personajes se ajusta la definición a lo que da el móvil y se espera a que los cuadros salgan seguidos. Solo entonces se quita,
   y así el atasco de los primeros segundos no se ve. La barra se mueve con transform: sigue fluida aunque el juego esté ocupado. */
{
  const { $, wait } = VB, boot = $('#boot'), barra = $('#boot .barra'), t0 = performance.now(), MINIMO = 1300, TOPE = 6000; let v = 0, abre;
  const abierta = new Promise(r => (abre = r)), cuadro = () => Promise.race([new Promise(requestAnimationFrame), wait(120)]);
  function pon(n) { if (n <= v) return; v = Math.min(1, n); barra.firstElementChild.style.transform = `translateX(${v * 100 - 100}%)`; barra.setAttribute('aria-valuenow', Math.round(v * 100)); }
  /* El pueblo que se ve al cargar es el de la última portada; la primera vez, la plaza al atardecer. Lo apunta js/scene.js. */
  const P = VB.store.get('carga', null) || { f: 'home' }, foto = n => `url("${new URL(`img/plaza/${n}-${P.f}.webp`, document.baseURI)}")`, E = boot.style;
  E.setProperty('--pl', foto('plaza')); E.setProperty('--lo', foto('lomas')); /* aspas, norias, barcos… van en láminas aparte: tools/miniaturas.js */ for (const k of (VB.QUIETO || {})[P.f] || []) E.setProperty('--' + k, foto('quieto-' + k)); if (P.c) { E.setProperty('--cielo', `linear-gradient(${P.c[0]},${P.c[1]} 36%,${P.c[2]} 65% 88%,#a8524a 90%)`); E.setProperty('--sol', P.s); [0.62, 0.38, 0.14].forEach((a, i) => E.setProperty('--s' + (i + 1), VB.rgba(P.s, a))); E.setProperty('--sx', P.x * 100 + '%'); E.setProperty('--sr', P.r); /* luna: un mordisco del color del cielo que la rodea */ if (P.l) E.setProperty('--luna', `radial-gradient(circle at calc(${P.x * 100}% + var(--r)*.42) calc(65.5vh - 62vw - var(--r)*.18),${VB.mix(P.c[1], P.s, 0.6)} calc(var(--r)*.92),transparent calc(var(--r)*.92 + 1px))`); }
  /* Tramo de la barra que se reparten n piezas: se llama una vez por pieza terminada. */
  const tramo = (a, b) => { let hechas = 0; return n => pon(a + (b - a) * Math.min(1, ++hechas / n)); };
  /* En cuanto el decorado de verdad está pintado, sustituye a la foto: el mismo pueblo, parado, con sus nubes y sus luces. Tapa la portada, que se prepara debajo. */
  async function asoma() { while (!VB.scene.lista()) { if (!boot.isConnected) return; await cuadro(); } if (!VB.scene.fija) document.body.classList.add('pintado'); }
  /* Medio segundo de cuadros parejos. Se miran de cuatro en cuatro, porque el decorado va en cuadros alternos, y cada móvil se compara con su propio ritmo. */
  async function parejo(fin) {
    VB.ritmo.juzga(true); let L = [], antes = performance.now(); while (performance.now() < fin) { for (let i = 0; i < 4; i++) await cuadro(); const n = performance.now(); L.push(n - antes); antes = n; if (L.length > 8) L.shift(); if (L.length === 8 && Math.max(...L) < Math.min(...L) * 1.35 + 8 && VB.ritmo.conforme) return; }
  }
  /* El rótulo de la carga viaja hasta el sitio del de la portada y le cede el puesto. */
  async function quita(home) {
    VB.scene.hiela(false);
    const a = $('#boot h1'), b = home && home.querySelector('.logo h1'); if (b && !VB.calm() && a.animate) {
      const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); b.style.visibility = 'hidden'; document.body.classList.add('ready');
      try { await Promise.race([a.animate([{ transform: 'none' }, { transform: `translate(${q.left + q.width / 2 - p.left - p.width / 2}px,${q.top + q.height / 2 - p.top - p.height / 2}px) scale(${q.width / p.width})` }], { duration: 480, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' }).finished, wait(900)]); } catch { /* se quita igual */ } b.style.visibility = '';
    } else { document.body.classList.add('ready'); await wait(VB.calm() ? 0 : 350); }
    await cuadro(); boot.remove();
  }
  async function termina(home) {
    const fin = performance.now() + TOPE;
    try {
      while (!VB.scene.lista() && performance.now() < fin) await cuadro(); pon(0.72);
      if (!VB.calm()) { /* el decorado ya ha pintado: se para mientras tanto, para acabar antes */ await cuadro(); VB.scene.pausa(true); try { await VB.cast.templa(home, fin, k => pon(0.72 + 0.2 * k)); } finally { VB.scene.pausa(false); } await parejo(Math.min(fin, performance.now() + 2500)); }
    } catch (e) { console.warn('Carga: ' + e.message); }
    /* el decorado pudo cambiar de pueblo o de tamaño mientras tanto */ while (!VB.scene.lista() && performance.now() < fin + 2000) await cuadro();
    if (!VB.calm()) await wait(MINIMO - (performance.now() - t0)); pon(1); if (!VB.calm()) await wait(360);
    await quita(home); VB.ritmo.juzga(false); abre();
  }
  VB.carga = { pon, tramo, asoma, termina, abierta };
}
