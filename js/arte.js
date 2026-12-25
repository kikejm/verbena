/* Arte renderizado: carga de láminas y recorte de piezas al tamaño justo, para que en pantalla queden nítidas. */
{
  const IM = {}, CUT = new Map(); let sheet = null;
  const image = src => IM[src] || (IM[src] = new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = () => { delete IM[src]; no(Error(src)); }; im.src = src; }));
  /* Reduce por mitades antes del último paso: así no se pierden los filetes finos. */
  function shrink(im, x, y, w, h, W, H) {
    let src = im, sx = x, sy = y, sw = w, sh = h; while (sw > W * 2 && sh > H * 2) { const c = document.createElement('canvas'); c.width = Math.ceil(sw / 2); c.height = Math.ceil(sh / 2); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height); src = c; sx = sy = 0; sw = c.width; sh = c.height; }
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W)); c.height = Math.max(1, Math.round(H)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height); return c;
  }
  /* Pieza k de la lámina del tablero con la unidad a s píxeles CSS. Devuelve el lienzo con x, y, w, h en píxeles CSS respecto a su centro de giro. */
  function cut(k, s, D = 1) {
    const S = Math.round(s * D * 2) / 2, key = k + '|' + S; let c = CUT.get(key); if (c) return c; const e = VB.ARTE.tablero[k]; if (!e || !sheet) return null; if (CUT.size > 260) CUT.clear();
    const m = S / e[6]; c = shrink(sheet, e[0], e[1], e[2], e[3], e[2] * m, e[3] * m); c.x = e[4] * m / D; c.y = e[5] * m / D; c.w = e[2] * m / D; c.h = e[3] * m / D; CUT.set(key, c); return c;
  }
  const put = (g, k, s, D, sx = 1, sy = sx) => { const c = cut(k, s, D); if (c) g.drawImage(c, c.x * sx, c.y * sy, c.w * sx, c.h * sy); return c; };
  /* Lo que sale en la primera pantalla o cambia sin aviso se carga antes de empezar. */
  const UI = ['btn_yema', 'btn_azul', 'btn_papel', 'redondo_papel', 'redondo_yema', 'panel', 'panel_noche', 'rotulo_a', 'rotulo_b', 'toldo', 'cohete', 'jamon', 'palo', 'palo_lleno', 'medalla_1', 'medalla_2', 'medalla_3', 'farol_yema', 'ico_plaza', 'ico_traca', 'ico_banderines', 'ico_tombola', 'ico_apagon'];
  const letters = 'abcdefghijklmnñopqrstuvwxyz-äöüç', letter = l => String(l.length > 1 ? 27 : letters.indexOf(l)).padStart(2, '0');
  VB.art = { image, cut, put, letter, load: () => Promise.all([image('img/tablero.webp').then(im => { sheet = im; }), ...UI.map(k => image(`img/ui/${k}.webp`).then(im => im.decode && im.decode()).catch(() => {}))]) };
}
