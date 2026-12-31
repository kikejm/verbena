/* La música: un tema propio y doce piezas, una por pueblo del camino, cada una en un aire popular distinto.
   Las partituras van escritas en notación ABC y las toca una orquestina sintetizada al arrancar: ni un archivo de audio.
   Pensada para acompañar a un juego de pensar: tempo medio, frases de ocho compases que se cantan, descansos sin melodía,
   el instrumento solista cambia en cada vuelta y las capas entran y salen según lo bien que se juega. */
{
  const hz = m => 440 * 2 ** ((m - 69) / 12), SR = 32000, TAU = Math.PI * 2;

  /* ---------- partituras ----------
     bpm: negras por minuto · u: unidades de escritura por negra · c: unidades por compás · arm: sostenidos (+) o bemoles (−)
     forma: orden de las secciones · solo: instrumentos que se turnan la melodía · toca: acompañamiento, cada cifra es una voz del acorde, r = rasgueo
     bajo: 1 fundamental, 5 quinta, 8 octava · per: percusión que entra en cada nivel */
  const OBRA = {
    /* Tema de la verbena: pasodoble tranquilo en la menor, con el trío en la mayor. */
    verbena: { bpm: 100, u: 2, c: 8, arm: 0, forma: 'iABAdABB', solo: ['bandurria', 'clarinete', 'flauta', 'acordeon'], dos: 'marimba',
      toca: ['guitarra', '0.2.3.2.1.3.2.3.', 0.2], bajo: '1...5...1...5.5.', per: { 1: { sonaja: '....x.......x...' }, 2: { palma: '....x..x....x.x.', cajon: 'b.......b..b....' }, 3: { castanuela: '..x.xx....x.xxx.', caja: '....x.......x.x.' } },
      i: { ac: 'Am G F E7' },
      d: { ac: 'Am G F E7 Am G F E7', m: 'z8 z4 G2 B2 A4 z4 ^G4 z4 z8 z4 d2 B2 c4 z4 B4 z4' },
      A: { ac: 'Am Dm G C F Dm E7 E7 Am Dm G C F E7 Am Am+E7', m: 'e3 d c2 A2 f3 e d4 d3 c B2 G2 e3 d c4 c3 B A2 F2 d2 c2 B2 A2 B3 A ^G2 B2 e6 z2 e3 d c2 A2 f3 e d4 d3 e f2 d2 e3 d c2 G2 A2 c2 f2 e2 e2 d2 B2 ^G2 A8 z8' },
      B: { arm: 3, ac: 'A F#m Bm E7 D Dm A+E7 A', m: 'c2 e2 a3 g f4 c4 B2 d2 f3 e e4 d2 B2 f3 e d2 A2 =f3 e d2 A2 e4 d2 B2 A6 z2' } },
    /* La plaza mayor: pasacalle de banda, en do mayor. */
    plaza: { bpm: 106, u: 2, c: 8, arm: 0, forma: 'iAABAdBA', solo: ['clarinete', 'marimba', 'bandurria', 'flauta'], dos: 'pizzicato',
      toca: ['guitarra', '....2.3.....2.3.', 0.2], bajo: '1.......5.......', per: { 1: { sonaja: '..x...x...x...x.' }, 2: { cajon: 'b...s...b...s...', palma: '......x.......x.' }, 3: { caja: '..x.x.xx..x.x.x.', pandereta: 'x...x...x...x...' } },
      i: { ac: 'C G7 C G7' },
      d: { ac: 'F C G7 C F C D7 G7', m: 'z8 z4 e2 g2 z8 z4 g2 e2 z8 z4 e2 g2 z8 z8' },
      A: { ac: 'C C G7 C F C G7 C', m: 'G2 c2 e2 c2 e d c d e2 g2 f2 d2 B2 G2 e4 c2 z2 A2 c2 f2 a2 g f e f g2 e2 d2 g2 f2 d2 c4 z4' },
      B: { ac: 'Am E7 Am C F C D7 G7', m: 'a3 g e2 c2 B2 e2 ^g2 b2 a3 g e4 c2 d2 e2 g2 f3 e c2 A2 e3 d c2 G2 A2 d2 ^f2 a2 g4 f2 d2' } },
    /* El huerto: jota, tres por cuatro en sol mayor. */
    huerto: { bpm: 136, u: 2, c: 6, arm: 1, forma: 'iAABBdABB', solo: ['bandurria', 'flauta', 'marimba', 'clarinete'], dos: 'guitarra',
      toca: ['guitarra', '....r...r...', 0.15], bajo: '1...........', per: { 1: { castanuela: '....x...x...' }, 2: { castanuela: 'x..xxx..x...', pandereta: 'x...........' }, 3: { bombo: 'x...........', palma: '....x...x.x.' } },
      i: { ac: 'G D7 G D7' },
      d: { ac: 'C G D7 G C G D7 G', m: 'z6 z2 g2 d2 z6 z2 B2 d2 z6 z2 g2 d2 z6 z6' },
      A: { ac: 'G G G D7 D7 D7 D7 G G G Em Am D7 D7 D7 G', m: 'd B G B d2 g2 d2 B2 d e d c B2 A4 z2 c A F A c2 a2 f2 c2 e d c B A2 G4 z2 d B G B d2 g2 d2 B2 e2 g2 e2 c4 A2 c A F A c2 a2 f2 d2 e d c A F2 G4 z2' },
      B: { ac: 'C C G G D7 D7 G G', m: 'e4 c2 g4 e2 d4 B2 g4 z2 f2 e2 d2 c2 A2 F2 G4 B2 d4 z2' } },
    /* El puerto: habanera, en re mayor, con acordeón. */
    puerto: { bpm: 74, u: 4, c: 8, arm: 2, forma: 'iABAdABB', solo: ['acordeon', 'marimba', 'flauta', 'acordeon'], dos: 'guitarra',
      toca: ['guitarra', '..1.2.3...1.3.2.', 0.2], bajo: '1.....5.8...5...', per: { 1: { ola: 'x...............' }, 2: { sonaja: '......x.x...x...', cajon: 'b.....s.....s...' }, 3: { castanuela: 'x.....x.x...x.x.', pandereta: '........x.......' } },
      i: { ac: 'D A7 D A7' },
      d: { ac: 'G D A7 D G D A7 D', m: 'z8 z4 a2 f2 z8 z4 d2 f2 z8 z4 a2 f2 z8 z8' },
      A: { ac: 'D Bm Em A7 Em A7 D D D Bm Em A7 G A7 D D', m: 'f3 e f2 a2 f3 e d4 g3 f g2 b2 a3 g e4 B3 ^A B2 e2 g3 f e2 c2 d3 c d2 f2 d4 z4 f3 e f2 a2 f3 e d4 g3 f g2 b2 a3 g e4 b3 a g2 d2 e3 f g2 c2 d6 z2 z8' },
      B: { ac: 'G Gm D B7 Em A7 D D', m: 'b3 a g2 d2 _b3 a g2 d2 a3 g f2 d2 ^d3 e f4 g3 f e2 B2 c3 d e2 g2 f3 e d2 A2 d4 z4' } },
    /* Los molinos: seis por ocho que da vueltas como las aspas, en re menor. */
    molinos: { bpm: 102, u: 2, c: 6, arm: -1, forma: 'iABAdABB', solo: ['flauta', 'bandurria', 'clarinete', 'marimba'], dos: 'guitarra',
      toca: ['guitarra', '0.2.3.4.3.2.', 0.2], bajo: '1.....5.....', per: { 1: { sonaja: '......x.....' }, 2: { cajon: 'b.....s...s.', pandereta: 'x...x.x...x.' }, 3: { palma: '..x.x...x.x.', bombo: 'x.....x.....' } },
      i: { ac: 'Dm C Bb A' },
      d: { ac: 'Dm C Bb A Dm C Bb A', m: 'z6 z3 G c e f6 e6 z6 z3 e2 c d6 ^c6' },
      A: { ac: 'Dm C Dm Am F C Bb A Dm C Dm Am Bb C Dm Dm', m: 'A2 d f2 e e2 c G3 f2 g a2 f e3 c3 a2 g f2 c g2 f e2 c f2 e d2 B ^c3 A3 A2 d f2 e e2 c G3 f2 g a2 f e3 c3 d2 e f2 d e2 f g2 e d6 z6' },
      B: { ac: 'F C Gm Dm Bb F Gm A', m: 'f3 a3 g2 e c3 b2 a g2 d a3 f3 d2 f b2 a a2 f c3 B2 d g2 f e3 ^c3' } },
    /* La sierra: tonada de pastor, abierta y sin prisa, en sol mayor. */
    sierra: { bpm: 84, u: 2, c: 8, arm: 1, forma: 'iABAdBA', solo: ['flauta', 'guitarra', 'clarinete', 'flauta'], dos: 'marimba',
      toca: ['guitarra', '0.1.2.3.4.3.2.1.', 0.19], bajo: '1...........5...', cama: 0.09, per: { 1: { cencerro: 'x...............' }, 2: { sonaja: '....x.......x...', cajon: 'b.........b.....' }, 3: { pandereta: '..x.x...x...x...', bombo: 'x.......x.......' } },
      i: { ac: 'G D/F# C D' },
      d: { ac: 'Em Bm C G Am Em C D', m: 'z8 z4 d2 f2 g4 z4 z8 z8 z4 e2 g2 e4 z4 z8' },
      A: { ac: 'G D/F# Em C G D C D G D/F# Em C G/B D C+D G', m: 'G2 B2 d3 e d4 A4 e2 g2 b3 a g4 e4 d2 e2 g2 d2 A4 d4 e3 d c2 e2 d6 z2 G2 B2 d3 e d4 A4 e2 g2 b3 a g4 e4 d3 e d2 B2 A4 d4 e2 c2 A2 F2 G6 z2' },
      B: { ac: 'Em Bm C G Am Em C D', m: 'e3 f g2 e2 f3 e d2 B2 e3 d c2 G2 d4 B4 c3 d e2 A2 g4 e4 c2 e2 g2 e2 f4 d4' } },
    /* El pueblo nevado: cajita de música, tres por cuatro en fa mayor. */
    nevada: { bpm: 104, u: 2, c: 6, arm: -1, forma: 'iABAdABB', solo: ['celesta', 'flauta', 'celesta', 'clarinete'], dos: 'celesta',
      toca: ['pizzicato', '....2...3...', 0.2], bajo: '1...........', cama: 0.1, per: { 1: { cascabel: 'x...x...x...' }, 2: { cascabel: 'x.x.x.x.x.x.', bombo: 'x...........' }, 3: { triangulo: 'x...........', caja: '....x...x.x.' } },
      i: { ac: 'F C/E Bb C7' },
      d: { ac: 'Bb F C7 F Bb F Gm C7', m: 'z6 z2 a2 f2 z6 z2 c2 f2 z6 z2 a2 f2 z6 z6' },
      A: { ac: 'F C/E Dm Am Bb F Gm C7 F C/E Dm Am Bb F C7 F', m: 'c2 f2 a2 g4 e2 a2 f2 d2 e4 c2 d2 f2 b2 a4 f2 g2 b2 a g g4 z2 c2 f2 a2 g4 e2 a2 f2 d2 e4 c2 d2 f2 b2 a2 f2 c2 g2 e2 c2 f4 z2' },
      B: { ac: 'Bb F C7 F Bb Bdim F/C C7', m: 'b4 f2 a4 c2 g2 a2 b2 a4 f2 d2 e2 f2 =B2 d2 f2 c2 f2 a2 g4 z2' } },
    /* La feria: rumba, en la menor con cadencia andaluza. */
    feria: { bpm: 110, u: 2, c: 8, arm: 0, forma: 'iABAdBAB', solo: ['acordeon', 'bandurria', 'clarinete', 'acordeon'], dos: 'marimba',
      toca: ['guitarra', 'r..r..r.r..r.rr.', 0.1], bajo: '1.....1.5...5...', per: { 1: { palma: '....x.......x...' }, 2: { cajon: 'b..s..b.b..s..s.', palma: '..x.x...x.x.x...' }, 3: { sonaja: 'x.x.x.x.x.x.x.x.', castanuela: '....xxx.....xxx.' } },
      i: { ac: 'Am G F E7' },
      d: { ac: 'Am G F E7 Am G F E7', m: 'z8 z2 d2 B2 G2 z8 z2 B2 ^G2 E2 z8 z2 g2 d2 B2 z8 z8' },
      A: { ac: 'Am G F E7 Am G F E7', m: 'e3 d3 c2 d3 c3 B2 c3 B3 A2 B6 z2 a3 g3 e2 g3 f3 d2 f3 e3 c2 e2 f e d2 ^G2' },
      B: { ac: 'C G Am Em F C Dm E7', m: 'g3 e3 c2 d3 B3 G2 c3 e3 a2 g4 e2 z2 f3 a3 g2 e3 g3 e2 d3 f3 e2 e4 ^g2 b2' } },
    /* Ronda: fandango serrano, tres por cuatro, que cae siempre en mi como los de la sierra malagueña. */
    ronda: { bpm: 112, u: 2, c: 6, arm: 0, forma: 'iABAdBA', solo: ['guitarra', 'flauta', 'bandurria', 'clarinete'], dos: 'guitarra',
      toca: ['guitarra', '0...r...r.r.', 0.12], bajo: '1...........', cama: 0.07, per: { 1: { palma: '....x...x...' }, 2: { castanuela: '....xxx.x.x.', cajon: 'b.......s...' }, 3: { pandereta: 'x...x.x.x...', cencerro: 'x...........' } },
      i: { ac: 'Am G F E' },
      d: { ac: 'Am G F E Am G F E', m: 'z6 z2 d2 B2 z6 z2 B2 ^G2 z6 z2 g2 d2 z6 z6' },
      A: { ac: 'Am G F E Am G F E C G7 C F Dm Am F E', m: 'e2 e f e d d4 B2 c2 c d c B B4 z2 c2 e2 a2 g f g2 d2 f2 e d c d e4 z2 g2 g2 e2 f2 d2 g2 e3 d c2 a4 f2 d2 f2 a2 e3 d c2 d c B2 A2 ^G2 B2 e2' },
      B: { ac: 'C F C G7 C F G7 E', m: "c3 d e2 f3 e f2 g4 e2 d4 z2 e2 g2 c'2 a3 g f2 g f e2 d2 e4 z2" } },
    /* Sevilla: sevillanas, con sus palmas y sus castañuelas. */
    sevilla: { bpm: 140, u: 2, c: 6, arm: 0, forma: 'iAABAdBAA', solo: ['bandurria', 'flauta', 'acordeon', 'clarinete'], dos: 'guitarra',
      toca: ['guitarra', '0...r.r.r...', 0.11], bajo: '1.......5...', per: { 1: { palma: '....x...x...' }, 2: { palma: '..x.x.x.x.x.', cajon: 'b.......b...' }, 3: { castanuela: 'x..xx.x.xxx.', pandereta: 'x...x...x...' } },
      i: { ac: 'Am E7 Am E7' },
      d: { ac: 'Dm Am E7 Am Dm Am E7 Am', m: 'z6 z2 c2 e2 z6 z2 e2 c2 z6 z2 c2 A2 z6 z6' },
      A: { ac: 'Am E7 E7 Am Am E7 E7 Am Dm Am E7 Am Dm Am E7 Am', m: 'E2 A2 c2 B3 c B2 E2 ^G2 B2 A4 z2 A2 c2 e2 d3 e d2 ^G2 B2 d2 c4 z2 f2 f e d2 e3 d c2 d c B2 ^G2 A2 c2 e2 a3 g f2 e2 c2 A2 B2 d c B ^G A4 z2' },
      B: { arm: 3, ac: 'A E7 E7 A D A E7 A', m: 'c2 e2 a2 g3 f e2 d2 g2 b2 a4 e2 f2 a2 f2 e3 d c2 B2 d2 G2 A4 z2' } },
    /* El carnaval: tanguillo, seis por ocho en do mayor, con el bombo y la caja de las comparsas. */
    carnaval: { bpm: 116, u: 2, c: 6, arm: 0, forma: 'iAABAdBAA', solo: ['clarinete', 'bandurria', 'flauta', 'acordeon'], dos: 'guitarra',
      toca: ['guitarra', '0.2.3.r...r.', 0.13], bajo: '1.....5.....', per: { 1: { palma: '....x.....x.' }, 2: { bombo: 'x.....x.....', caja: '..x.x...x.x.' }, 3: { palma: '..x.x...x.x.', castanuela: 'x.xxx.x.x.x.' } },
      i: { ac: 'C G7 C G7' },
      d: { ac: 'F C G7 C F C G7 C', m: 'z6 z3 g2 e f3 d3 z6 z6 z3 e2 g f3 B3 c3 z3' },
      A: { ac: 'C C G7 G7 G7 G7 C C C C7 F F F C G7 C', m: 'G2 G c2 d e2 e e2 c d2 d d2 e f3 d3 B2 B d2 e f2 f e2 d e2 d c2 B c3 z3 c2 c e2 g _b2 _b a2 g a3 f3 c2 f a2 a a2 a g2 f g2 e c2 e d2 f e2 d c3 z3' },
      B: { ac: 'Am E7 Am E7 F C G7 C', m: "e2 e a2 a ^g2 e B3 c2 d e2 c B3 z3 a2 a c'2 a g2 g e2 c d2 e f2 B c3 z3" } },
    /* Las hogueras: pasodoble de banda, en fa mayor, con su bombo. */
    hogueras: { bpm: 112, u: 2, c: 8, arm: -1, forma: 'iABAdBBA', solo: ['clarinete', 'bandurria', 'flauta', 'acordeon'], dos: 'marimba',
      toca: ['guitarra', '....2.3.....2.3.', 0.2], bajo: '1.......5.......', per: { 1: { sonaja: '....x.......x...' }, 2: { bombo: 'x.......x.......', caja: '....x.xx....x.x.' }, 3: { pandereta: 'x...x...x...x...', caja: '..x.x.xx..x.xxxx' } },
      i: { ac: 'F C7 F C7' },
      d: { ac: 'Bb F C7 F Gm F C7 F', m: "z8 z4 a2 c'2 z8 z4 f2 a2 z8 z4 c2 f2 z8 z8" },
      A: { ac: 'F F C7 C7 Gm C7 F F F F7 Bb Bb Bdim F/C C7 F', m: "c2 f2 a3 g f2 a2 c'4 b3 a g2 e2 g6 z2 d2 g2 b3 a g2 b2 e4 a3 g f2 c2 f4 z4 c2 f2 a3 g f2 a2 _e4 d3 e f2 b2 b4 a2 g2 =b2 a2 f2 d2 c3 f a2 f2 g3 a g2 e2 f6 z2" },
      B: { ac: 'Bb F C7 F Bb F/C C7 F', m: "d2 f2 b3 a a4 f4 e2 g2 b3 g a6 z2 d2 f2 b3 a c'3 a f2 c2 b2 g2 e2 g2 f6 z2" } },
    /* El palacio: nocturno de guitarra, tres por cuatro, que descansa en mi como el agua de una fuente. */
    palacio: { bpm: 86, u: 2, c: 6, arm: 0, forma: 'iABAdBA', solo: ['guitarra', 'flauta', 'bandurria', 'flauta'], dos: 'celesta',
      toca: ['guitarra', '0.1.2.3.2.1.', 0.17], bajo: '1...........', cama: 0.11, per: { 1: { triangulo: 'x...........' }, 2: { sonaja: '....x...x...' }, 3: { cajon: 'b.....s.....', pandereta: '....x...x...' } },
      i: { ac: 'Am G F E' },
      d: { ac: 'Am E Am E F C Dm E', m: 'z6 z2 ^g2 b2 z6 z2 e2 ^g2 z6 z2 g2 e2 z6 z6' },
      A: { ac: 'Am Am Dm E E7 E7 Am Am F F C C Dm Am E E', m: "e2 a2 b2 c'4 b2 a2 f2 d2 ^g4 z2 b2 ^g2 e2 d3 e f2 e3 d c2 A4 z2 c2 f2 a2 g3 f e2 e2 g2 c'2 b4 g2 a3 g f2 e3 d c2 d2 c2 B2 ^G4 z2" },
      B: { ac: 'F E F E Am G F E', m: "a3 ^g a2 b4 ^g2 a3 g f2 e4 z2 c'3 b a2 b3 a g2 a3 g f2 f e ^d2 e2" } }
  };
  /* Qué suena en cada sitio y modo. prisa: tempo relativo. noche: sin percusión y con la cajita. */
  const DONDE = { home: ['verbena'], plaza: ['plaza'], traca: ['verbena', { prisa: 1.12 }], banderines: ['huerto'], tombola: ['feria'], apagon: ['verbena', { prisa: 0.84, noche: 1 }], fin: ['verbena', { prisa: 1.08 }] };
  const EN_PUEBLO = { traca: { prisa: 1.08 }, apagon: { prisa: 0.9, noche: 1 } };

  /* ---------- lectura ---------- */
  const ESCALA = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SOST = 'FCGDAEB', BEMOL = 'BEADGCF';
  const altera = (l, arm) => (arm > 0 && SOST.slice(0, arm).includes(l) ? 1 : arm < 0 && BEMOL.slice(0, -arm).includes(l) ? -1 : 0);
  function lee(txt, arm) {
    const out = []; let t = 0;
    for (const [, al, l, oct, n] of txt.matchAll(/([\^_=]?)([A-Ga-gz])([,']*)(\d*)/g)) {
      const d = +n || 1; if (l !== 'z') { const L = l.toUpperCase(); let m = 60 + ESCALA[L] + (l === L ? 0 : 12) + (al ? { '^': 1, _: -1, '=': 0 }[al] : altera(L, arm)); for (const o of oct) m += o === "'" ? 12 : -12; out.push([t, m, d]); } t += d;
    }
    out.largo = t; return out;
  }
  const TIPO = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6] };
  /* Acorde: bajo entre mi y mi bemol graves, y voces cerradas en el registro medio de la guitarra. */
  function acorde(s) {
    const [, r, a, tipo, bl, ba] = s.match(/^([A-G])([#b]?)(m7|m|7|dim)?(?:\/([A-G])([#b]?))?$/), pc = (l, x) => (ESCALA[l] + (x === '#' ? 1 : x === 'b' ? 11 : 0)) % 12, raiz = pc(r, a), son = TIPO[tipo || ''].map(i => (raiz + i) % 12), b = bl ? pc(bl, ba) : raiz;
    const v = []; for (let m = 52; v.length < 6; m++) if (son.includes(m % 12)) v.push(m);
    return { bajo: 40 + (b - 4 + 12) % 12, quinta: (son[2] - b + 12) % 12, v, son, raiz };
  }
  const LEIDA = {};
  function obra(k) {
    if (LEIDA[k]) return LEIDA[k]; const O = OBRA[k], S = {};
    for (const s of 'idAB') { const Q = O[s]; if (!Q) continue; const arm = Q.arm ?? O.arm, ac = Q.ac.split(' ').map(x => x.split('+').map(acorde)), m = Q.m ? lee(Q.m, arm) : []; S[s] = { ac, arm, m: new Map(m.map(([t, n, d]) => [t * 2, [n, d]])), n: ac.length, largo: m.largo }; }
    return (LEIDA[k] = { ...O, S, k });
  }

  /* ---------- instrumentos ----------
     Cada uno se fabrica una vez, cada pocos semitonos, y luego solo se reproduce: tocar una nota cuesta lo mínimo. */
  const azar = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 1073741823.5 - 1; }; })();
  function cuerda(f, { d = 1.6, brillo = 0.55, puntea = 0.16, dura = 1.2, doble = 0 }) {
    const n = Math.floor(SR * d), o = new Float32Array(n), s = Math.min(0.5, Math.max(0.12, 150 / f)), apaga = Math.exp(-1 / (f * dura)), L = Math.round(SR / f + s), una = (des, amp) => {
      const N = Math.max(8, Math.round(L * des)), b = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { lp += (azar() - lp) * brillo; b[i] = lp; }
      const p = Math.max(1, Math.round(N * puntea)), c = b.slice(); let med = 0; for (let i = 0; i < N; i++) { b[i] = c[i] - c[(i + N - p) % N]; med += b[i]; } med /= N; for (let i = 0; i < N; i++) b[i] -= med;
      for (let i = 0, k = 0; i < n; i++) { const a = b[k], e = b[(k + 1) % N]; o[i] += a * amp; b[k] = (a + (e - a) * s) * apaga; k = (k + 1) % N; }
    };
    una(1, 1); if (doble) una(1 + doble, 0.8); let y = 0, z = 0; const w = TAU * 190 / SR; for (let i = 0; i < n; i++) { const x = o[i]; y += w * (x - y - z * 0.6); z += w * y; o[i] = x + y * 0.5; if (i > n - 1600) o[i] *= (n - i) / 1600; }
    return [o, SR / (L - s)];
  }
  /* Suma de parciales: [proporción, fuerza, segundos que dura]. */
  function lamina(f, par, d, golpe = 0) {
    const n = Math.floor(SR * d), o = new Float32Array(n);
    for (const [r, a, s] of par) { const w = TAU * f * r / SR; if (w > 2.6) continue; const c = 2 * Math.cos(w), q = Math.exp(-1 / (SR * s)); let y1 = 0, y0 = Math.sin(w), g = a; for (let i = 0; i < n; i++) { o[i] += y1 * g; const y = c * y0 - y1; y1 = y0; y0 = y; g *= q; } }
    if (golpe) { let lp = 0; for (let i = 0; i < 380; i++) { lp += (azar() - lp) * 0.4; o[i] += lp * golpe * (1 - i / 380) ** 2; } }
    for (let i = 0; i < 40; i++) o[i] *= i / 40; for (let i = n - 1200; i < n; i++) o[i] *= (n - i) / 1200; return [o, f];
  }
  /* Vientos y fuelle: armónicos sostenidos, con ataque, vibrato que entra tarde y un poco de aire. */
  function soplo(f, arm, { d = 2.3, sube = 0.05, vib = 0.004, vel = 5.2, aire = 0, coro = [0], tarda = 0.35 }) {
    const n = Math.floor(SR * d), o = new Float32Array(n), T = 2048, tab = new Float32Array(T + 1);
    arm.forEach((a, i) => { if ((i + 1) * f > SR * 0.42) return; for (let k = 0; k <= T; k++) tab[k] += a * Math.sin(TAU * (i + 1) * k / T); });
    for (const des of coro) { let p = Math.abs(des) * 40 % 1; const w0 = f * (1 + des) / SR; let w = w0; for (let i = 0; i < n; i++) { if (vib && !(i & 63)) { const s = i / SR; w = w0 * (1 + vib * Math.min(1, Math.max(0, (s - tarda) * 3)) * Math.sin(TAU * vel * s)); } p += w; if (p >= 1) p -= 1; const x = p * T, j = x | 0; o[i] += (tab[j] + (tab[j + 1] - tab[j]) * (x - j)) / coro.length; } }
    if (aire) { let a = 0, b = 0; const w = Math.min(0.9, TAU * f * 2 / SR); for (let i = 0; i < n; i++) { a += w * (azar() - a - b * 0.5); b += w * a; o[i] += a * aire * (i < 2200 ? 2.6 - 1.6 * i / 2200 : 1); } }
    const A = sube * SR; for (let i = 0; i < n; i++) { const e = i < A ? Math.sin(Math.PI / 2 * i / A) : 1; o[i] *= e * (i > n - 3200 ? (n - i) / 3200 : 1); } return [o, f];
  }
  /* de, a: registro · cada: semitonos entre muestras · v: volumen · largo: sostiene mientras dura la nota */
  const INS = {
    guitarra: { cada: 4, v: 1.05, f: f => cuerda(f, { d: 1.7, brillo: 0.5 }) },
    bandurria: { cada: 4, v: 0.98, tremolo: 1, f: f => cuerda(f, { d: 1.1, brillo: 0.85, puntea: 0.12, dura: 0.7, doble: 0.004 }) },
    bajo: { cada: 5, v: 1.3, f: f => lamina(f, [[1, 0.8, 0.5], [2, 0.34, 0.28], [3, 0.13, 0.16], [4, 0.06, 0.09]], 1.3, 0.12) },
    marimba: { cada: 5, v: 0.62, f: f => lamina(f, [[1, 0.8, 0.42], [3.93, 0.2, 0.09], [9.6, 0.07, 0.035]], 1.2, 0.1) },
    pizzicato: { cada: 5, v: 1.7, f: f => cuerda(f, { d: 0.6, brillo: 0.34, puntea: 0.3, dura: 0.16 }) },
    celesta: { cada: 5, v: 0.44, sube: 12, f: f => lamina(f, [[1, 0.7, 0.75], [2.01, 0.12, 0.5], [4.02, 0.22, 0.22], [6.9, 0.05, 0.08]], 2, 0.03) },
    flauta: { cada: 5, v: 0.33, largo: 1, f: f => soplo(f, [1, 0.34, 0.12, 0.04, 0.02], { sube: 0.07, vib: 0.005, aire: 0.05 }) },
    clarinete: { cada: 5, v: 0.3, largo: 1, f: f => soplo(f, [1, 0.05, 0.42, 0.05, 0.2, 0.04, 0.09, 0.02, 0.04], { sube: 0.045, vib: 0.0025, aire: 0.012 }) },
    acordeon: { cada: 5, v: 0.32, largo: 1, f: f => soplo(f, [1, 0.62, 0.5, 0.3, 0.26, 0.16, 0.12, 0.08, 0.06, 0.04], { sube: 0.04, vib: 0, coro: [-0.0042, 0, 0.0046] }) },
    cama: { cada: 6, v: 0.5, largo: 1, f: f => soplo(f, [1, 0.4, 0.2, 0.1, 0.05], { d: 4.2, sube: 0.7, vib: 0.002, coro: [-0.005, 0.005], tarda: 0.2 }) }
  };
  /* Percusión: también fabricada de una vez. */
  const ruido = (d, g) => { const n = Math.floor(SR * d), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = g(i / SR, azar()); return o; };
  const paso = (o, f, q) => { let a = 0, b = 0; const w = 2 * Math.sin(Math.PI * Math.min(f, SR * 0.16) / SR); for (let i = 0; i < o.length; i++) { a += w * b; const h = o[i] - a - b / q; b += w * h; o[i] = b; } return o; };
  const PER = {
    palma: () => paso(ruido(0.12, (t, r) => r * (Math.exp(-((t * 90) % 1) * 5) * (t < 0.024 ? 0.8 : 0) + (t >= 0.022 ? Math.exp(-(t - 0.022) * 55) : 0))), 1500, 1.3),
    cajonb: () => { const o = ruido(0.26, (t, r) => Math.sin(TAU * (60 * t + 1.5 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 15) * 0.9 + r * 0.1 * Math.exp(-t * 90)); return o; },
    cajons: () => { const a = paso(ruido(0.13, (t, r) => r * Math.exp(-t * 38)), 2300, 0.9); return a.map((x, i) => x * 0.8 + Math.sin(TAU * 185 * i / SR) * Math.exp(-i / SR * 34) * 0.4); },
    castanuela: () => ruido(0.07, t => (Math.sin(TAU * 1870 * t) + 0.7 * Math.sin(TAU * 2790 * t)) * Math.exp(-t * 105) * 0.5),
    sonaja: () => paso(ruido(0.09, (t, r) => r * Math.min(1, t * 90) * Math.exp(-t * 48)), 5000, 1),
    pandereta: () => ruido(0.22, (t, r) => (r * 0.3 + Math.sin(TAU * 6100 * t) * 0.16 + Math.sin(TAU * 7430 * t) * 0.14 + Math.sin(TAU * 8900 * t) * 0.1) * (Math.exp(-t * 26) + 0.4 * Math.exp(-Math.abs(t - 0.045) * 60))),
    caja: () => paso(ruido(0.11, (t, r) => r * Math.exp(-t * 42)), 3300, 0.7),
    bombo: () => ruido(0.34, t => Math.sin(TAU * (54 * t + 1.1 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 11)),
    cascabel: () => ruido(0.24, (t, r) => (Math.sin(TAU * 5230 * t) + Math.sin(TAU * 6410 * t) * 0.8 + Math.sin(TAU * 7980 * t) * 0.6 + r * 0.5) * 0.24 * Math.min(1, t * 120) * Math.exp(-t * 20)),
    triangulo: () => ruido(0.9, t => (Math.sin(TAU * 4190 * t) + 0.6 * Math.sin(TAU * 6630 * t) + 0.3 * Math.sin(TAU * 9110 * t)) * 0.3 * Math.exp(-t * 5)),
    cencerro: () => ruido(0.5, t => (Math.sin(TAU * 617 * t) + 0.7 * Math.sin(TAU * 925 * t) + 0.25 * Math.sin(TAU * 1830 * t)) * 0.3 * Math.exp(-t * 9)),
    ola: () => { const o = paso(ruido(2.6, (t, r) => r * Math.sin(Math.PI * Math.min(1, t / 2.6)) ** 2), 620, 0.7); return o; }
  };
  const VP = { palma: 0.34, cajonb: 0.5, cajons: 0.3, castanuela: 0.2, sonaja: 0.2, pandereta: 0.16, caja: 0.14, bombo: 0.4, cascabel: 0.15, triangulo: 0.1, cencerro: 0.07, ola: 0.13 };

  /* ---------- la orquestina ---------- */
  VB.Orquesta = class {
    static INS = INS;
    constructor(ac, salida) {
      this.ac = ac; this.sal = salida; this.muestras = {}; this.pend = []; this.nivel = 1; this.t = 0; this.linea = [];
      /* la plaza: ecos cortos y apagados a cada lado */
      const eco = this.eco = ac.createGain(); eco.gain.value = 0.3;
      for (const [d, fb, pan] of [[0.083, 0.42, -0.7], [0.117, 0.38, 0.7], [0.171, 0.3, 0]]) { const D = ac.createDelay(0.5), F = ac.createGain(), L = ac.createBiquadFilter(), P = this.pan(pan); D.delayTime.value = d; F.gain.value = fb; L.type = 'lowpass'; L.frequency.value = 2600; eco.connect(D); D.connect(L); L.connect(F); F.connect(D); L.connect(P); P.connect(salida); }
    }
    pan(x) { if (!this.ac.createStereoPanner) return this.ac.createGain(); const p = this.ac.createStereoPanner(); p.pan.value = x; return p; }
    buffer(o) { const b = this.ac.createBuffer(1, o.length, SR); b.getChannelData(0).set(o); return b; }
    clave(i, m) { const c = INS[i].cada; return Math.round(m / c) * c; }
    muestra(i, m) { const k = this.clave(i, m), id = i + k; return this.muestras[id] || (this.muestras[id] = (() => { const [o, f] = INS[i].f(hz(k)); return { b: this.buffer(o), f }; })()); }
    golpe(p) { return this.muestras[p] || (this.muestras[p] = { b: this.buffer(PER[p]()) }); }
    /* Lo que va a hacer falta para una pieza, para fabricarlo a ratos antes de empezar. */
    reparto(O, noche) {
      const L = new Set(), nota = (i, m) => L.add(i + ':' + this.clave(i, m + (INS[i].sube || 0))), solos = noche ? ['celesta', 'guitarra'] : O.solo;
      for (const S of Object.values(O.S)) { for (const [n] of S.m.values()) for (const i of new Set([...solos, O.dos])) nota(i, n); for (const c of S.ac.flat()) { nota('bajo', c.bajo); nota('bajo', c.bajo + c.quinta); nota('bajo', c.bajo + 12); for (const v of c.v) { nota(O.toca[0], v); if (O.cama || noche) nota('cama', v); } } for (const [n] of S.m.values()) for (let k = 3; k < 10; k++) nota(O.dos, n - k); }
      for (const P of Object.values(O.per)) for (const p of Object.keys(P)) (p === 'cajon' ? ['cajonb', 'cajons'] : [p]).forEach(x => L.add(x + ':')); return [...L];
    }
    /* Prepara la pieza; con prisa = true, del tirón (para ensayos). */
    pide(k, arr = {}, prisa) {
      const O = obra(k), falta = this.reparto(O, arr.noche), usa = new Set(falta.map(x => x.replace(':', ''))); for (const id in this.muestras) if (!usa.has(id)) delete this.muestras[id];
      const haz = x => { const [i, m] = x.split(':'); m ? this.muestra(i, +m) : this.golpe(i); }; clearTimeout(this.obrador); this.lista = false;
      const acaba = () => { this.O = O; this.arr = arr; this.paso = 0; this.sec = 0; this.lista = true; this.linea = []; this.solista = 0; this.bus(); };
      if (prisa) { falta.forEach(haz); acaba(); return; }
      const trozo = () => { const t = performance.now(); while (falta.length && performance.now() - t < 5) haz(falta.pop()); if (falta.length) this.obrador = setTimeout(trozo, 12); else acaba(); }; trozo();
    }
    bus() { const ac = this.ac, B = {}; this.sala = ac.createGain(); this.sala.connect(this.sal); this.sala.connect(this.eco); for (const [k, p] of [['c', 0], ['i', -0.32], ['d', 0.32]]) { B[k] = this.pan(p); B[k].connect(this.sala); } this.B = B; }
    calla(seg = 0.5) { clearTimeout(this.obrador); this.lista = false; const s = this.sala; if (!s) return; this.sala = null; const t = this.ac.currentTime; s.gain.setValueAtTime(s.gain.value, t); s.gain.linearRampToValueAtTime(0, t + seg); setTimeout(() => s.disconnect(), seg * 1000 + 700); }
    get tic() { return 60 / (this.O.bpm * (this.arr.prisa || 1)) / this.O.u / 2; }

    suena(i, m, t, dur, v, bus = 'c') {
      const I = INS[i], n = m + (I.sube || 0), M = this.muestra(i, n), ac = this.ac, s = ac.createBufferSource(), g = ac.createGain(), V = v * I.v, r = hz(n) / M.f; s.buffer = M.b; s.playbackRate.value = r; const fin = M.b.duration / r;
      g.gain.setValueAtTime(V, t); if (I.largo) { const d = Math.min(dur * 0.94, fin - 0.1); g.gain.setValueAtTime(V, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.09); s.start(t); s.stop(t + d + 0.1); } else { const d = Math.max(dur * 1.6, 0.35); if (d < fin) g.gain.setTargetAtTime(0, t + d, 0.09); s.start(t); s.stop(t + Math.min(fin, d + 0.5)); }
      s.connect(g); g.connect(this.B[bus]);
    }
    da(p, t, v, bus = 'd') { const s = this.ac.createBufferSource(), g = this.ac.createGain(); s.buffer = this.golpe(p).b; s.playbackRate.value = 1 + azar() * 0.03; g.gain.value = VP[p] * v; s.connect(g); g.connect(this.B[bus]); s.start(t); }

    /* Un paso de rejilla: media unidad de escritura. */
    toca(t) {
      const { O, arr, nivel } = this, N = O.c * 2, letra = O.forma[this.sec % O.forma.length], S = O.S[letra], compas = Math.floor(this.paso / N), k = this.paso % N, mitad = S.ac[compas], A = mitad[mitad.length > 1 && k >= N / 2 ? 1 : 0], tic = this.tic, z = () => azar() * 0.005, fz = () => 1 + azar() * 0.12, vuelta = Math.floor(this.sec / O.forma.length), da = (P, i) => { const c = P.length === N ? P[i] : i % 2 ? '.' : P[i / 2]; return c === '.' || c === undefined ? null : c; };
      if (k === 0 || (mitad.length > 1 && k === N / 2)) { this.linea.push([t, A, S.arm]); if (this.linea.length > 8) this.linea.shift(); if (O.cama || arr.noche) for (const v of A.v.slice(0, 3)) this.suena('cama', v, t, tic * (mitad.length > 1 ? N / 2 : N), O.cama || 0.09, 'i'); }
      /* bajo y acompañamiento */
      const b = da(O.bajo, k); if (b && !(arr.noche && k)) this.suena('bajo', A.bajo + (b === '5' ? A.quinta : b === '8' ? 12 : 0), t, tic * 3.5, 0.34 * fz());
      const [ins, pat, va] = O.toca, a = da(pat, k); if (a === 'r') A.v.slice(1, 5).forEach((v, i) => this.suena(ins, v, t + i * 0.011 + z(), tic * 2.4, va * fz() * (k ? 0.85 : 1), 'i')); else if (a) this.suena(ins, A.v[+a], t + Math.abs(z()), tic * 4, va * fz(), 'i');
      if (letra === 'i' && k === 0 && nivel > 1 && !a) this.suena(ins, A.v[3], t, tic * 4, va, 'i');
      /* melodía: cada sección la canta otro */
      const nota = S.m.get(this.paso); if (nota) {
        const [m, d] = nota, solos = arr.noche ? ['celesta', 'guitarra'] : O.solo, quien = solos[(this.solista + vuelta) % solos.length], dur = d * 2 * tic, fuerza = (letra === 'd' ? 0.5 : 0.8) * (k === 0 ? 1.08 : 1) * fz();
        if (INS[quien].tremolo && dur > 0.55) { const n = Math.round(dur / 0.105); for (let i = 0; i < n; i++) this.suena(quien, m, t + i * dur / n + z() * 0.6, dur / n, fuerza * (i ? 0.42 + 0.2 * Math.sin(Math.PI * i / n) : 0.85)); }
        else { if (vuelta + this.sec > 2 && d >= 3 && azar() > 0.35) this.suena(quien, m + (S.arm >= 0 ? 2 : 1), t - 0.055 > this.ac.currentTime ? t - 0.055 : t, 0.05, fuerza * 0.4); this.suena(quien, m, t + z(), dur, fuerza); }
        /* segunda voz: la nota del acorde que queda por debajo */
        if (nivel > 1 && !arr.noche && letra !== 'd' && k % (N / 4) === 0) for (let x = m - 3; x > m - 10; x--) if (A.son.includes((x + 120) % 12)) { this.suena(O.dos, x, t + 0.004, dur, nivel > 2 ? 0.42 : 0.3, 'd'); break; }
      }
      /* percusión por capas; la última vuelta de cada sección remata */
      for (let n = 1; n <= Math.min(3, nivel); n++) { const P = O.per[n]; for (const p in P) { if (arr.noche && n > 1) continue; const c = da(P[p], k); if (!c) continue; this.da(p === 'cajon' ? 'cajon' + c : p, t + z(), fz() * (k ? 0.85 : 1.05) * (arr.noche ? 0.5 : 1), p === 'bombo' || p === 'cajon' ? 'c' : 'd'); } }
      if (++this.paso >= S.n * N) { this.paso = 0; this.sec++; if (S.m.size && letra !== 'd') this.solista++; }
      return tic;
    }
    /* Acorde y escala que suenan ahora: los efectos del juego se afinan con ellos. */
    ahora() { const t = this.ac.currentTime + 0.02; let r = null; for (const x of this.linea) if (x[0] <= t) r = x; return this.sala ? r || this.linea[0] : null; }
  };
  VB.musica = { OBRA, obra, donde: (modo, zona) => (zona ? [zona, EN_PUEBLO[modo] || {}] : [DONDE[modo] ? DONDE[modo][0] : 'verbena', (DONDE[modo] || [])[1] || {}]) };
}
