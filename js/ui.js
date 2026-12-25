/* Piezas de interfaz: cambio de pantalla con toldo, botones, hojas, mecha del reloj. */
{
  const { h, $ } = VB, A = VB.audio; let busy = null;
  const app = () => $('#app');
  /* Encoge un grupo de textos lo justo para que quepan en una línea: cada idioma ocupa lo suyo. */
  const ancho = e => { while (e.firstChild) e = e.firstChild; const r = document.createRange(); r.selectNode(e); return r.getBoundingClientRect().width; };
  const cabe = (els, aire = 0) => { els = [...els]; const k = Math.min(1, ...els.map(e => (e.clientWidth - aire) / (ancho(e) || 1))); if (k < 1 && k > 0.3) els.forEach(e => { const t = e.matches('.ticket') ? e.firstChild : e; t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * k * 0.985).toFixed(1) + 'px'; }); };
  const encaja = el => { el.querySelectorAll('.top h1,.poster h1').forEach(e => cabe([e])); cabe(el.querySelectorAll('.two .plain,.ritmo .plain'), 24); el.querySelectorAll('.two .ticket,.code .ticket').forEach(e => cabe([e], 46));
    /* El cartel de la ronda y el tablero del recuento se encogen antes que empujar el botón fuera. */
    const c = el.matches('.intro') ? el.querySelector('.poster') : el.matches('.count') && el.querySelector('.show'); if (c) for (let z = 1; z > 0.6 && el.scrollHeight > el.clientHeight + 1; z -= 0.04) c.style.zoom = z.toFixed(2); };
  /* Toldo que baja, cambia la pantalla y sube. */
  async function show(build, { scene, quick } = {}) {
    while (busy) await busy; let free; busy = new Promise(r => (free = r)); const t = $('#toldo'), calm = VB.calm();
    if (!quick && app().firstChild && !calm) { t.className = 'down'; A.play('slide'); await VB.wait(330); }
    if (scene) VB.scene.set(scene); const el = build(); app().replaceChildren(el); encaja(el); VB.scene.ropes(!el.querySelector('.top') && !el.matches('.count,.daily')); const f = el.querySelector('h1,h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); }
    if (t.className) { await VB.wait(70); t.className = 'up'; setTimeout(() => { if (t.className === 'up') t.className = ''; }, 420); } busy = null; free(); return el;
  }
  const tap = f => e => { A.boot(); A.play('tap'); A.buzz(8); f && f(e); };
  const ticket = (txt, f, o = {}) => h('button.ticket' + (o.cls ? '.' + o.cls : ''), { type: 'button', onclick: tap(f), disabled: o.off }, h('span', {}, txt, o.sub && h('small', {}, o.sub)));
  const plain = (txt, f, cls = '') => h('button.plain' + (cls ? '.' + cls : ''), { type: 'button', onclick: tap(f) }, txt);
  const ICON = { back: 'M15 5l-7 7 7 7', pause: 'M8 5v14M16 5v14', gear: 'M10.0 4.6L10.3 1.5L13.7 1.5L14.0 4.6L15.8 5.3L18.2 3.4L20.6 5.8L18.7 8.2L19.4 10.0L22.5 10.3L22.5 13.7L19.4 14.0L18.7 15.8L20.6 18.2L18.2 20.6L15.8 18.7L14.0 19.4L13.7 22.5L10.3 22.5L10.0 19.4L8.2 18.7L5.8 20.6L3.4 18.2L5.3 15.8L4.6 14.0L1.5 13.7L1.5 10.3L4.6 10.0L5.3 8.2L3.4 5.8L5.8 3.4L8.2 5.3zM12 8.4a3.6 3.6 0 100 7.2 3.6 3.6 0 000-7.2z', help: 'M8.6 8.8a3.5 3.5 0 116 2.4c-1.1 1.1-2.6 1.6-2.6 3.3M12 18.6v.2', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18' };
  const icon = (k, label, f, cls = '') => { const b = h('button.icon' + (cls ? '.' + cls : ''), { type: 'button', 'aria-label': label, onclick: tap(f) }); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" class="i-${k}"><path d="${ICON[k]}"/></svg>`; return b; };
  /* Selector de una opción. */
  function pick(id, label, opts, val, f) { const w = h('div.pick', { role: 'radiogroup', 'aria-label': label, id }); opts.forEach(([v, t]) => { const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === val), onclick: tap(() => { [...w.children].forEach(c => c.setAttribute('aria-checked', String(c === b))); f(v); }) }, t); w.append(b); }); requestAnimationFrame(() => cabe(w.children, 6)); return w; }
  function sheet(title, ...kids) { let close; const p = new Promise(r => (close = r)), s = h('div.veil', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('div.sheet', {}, h('h2', {}, title), kids)); const old = document.activeElement; document.body.append(s); const b = s.querySelector('button'); b && b.focus({ preventScroll: true }); s.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...s.querySelectorAll('button,input')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }); const end = v => { s.classList.add('bye'); setTimeout(() => s.remove(), 180); old && old.focus && old.focus({ preventScroll: true }); close(v); }; s.cierra = end; return { p, end, el: s }; }
  function toggles() { const row = (k, t) => { const b = h('button.switch', { type: 'button', role: 'switch', 'aria-checked': String(A.on[k]), onclick: tap(() => { A.set({ [k]: !A.on[k] }); b.setAttribute('aria-checked', String(A.on[k])); VB.store.set('sound', A.on); }) }, h('span', {}, t), h('i')); return b; }; return h('div.toggles', {}, row('music', VB.di('Música')), row('sfx', VB.di('Efectos')), row('buzz', VB.di('Vibración'))); }
  const say = t => { const l = $('#live'); l.textContent = ''; requestAnimationFrame(() => (l.textContent = t)); };
  let tt; const toast = t => { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => (e.className = ''), 2200); };

  /* Mecha: se quema de izquierda a derecha hasta el cohete. */
  class Fuse {
    constructor() { this.cv = h('canvas.fuse', { 'aria-hidden': 'true' }); this.im = new Image(); this.im.src = 'img/ui/cohete.webp'; this.sp = []; }
    draw(k, dt, hot) {
      const c = this.cv, w = c.clientWidth, H = c.clientHeight; if (!w) return; const D = Math.min(3, devicePixelRatio || 1); if (c.width !== Math.round(w * D)) { c.width = Math.round(w * D); c.height = Math.round(H * D); } const g = c.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, w, H);
      const x1 = w - 34, Y = u => H * 0.56 + Math.sin(u * 9 + 0.6) * H * 0.14, X = u => 5 + (x1 - 5) * u, dark = VB.scene.PAL[VB.scene.cur].dark; g.lineCap = 'round'; const seg = (a, b, col, lw, dash) => { if (b <= a) return; g.strokeStyle = col; g.lineWidth = lw; g.setLineDash(dash || []); g.beginPath(); for (let u = a; u < b; u += 0.012) g.lineTo(X(u), Y(u)); g.lineTo(X(b), Y(b)); g.stroke(); g.setLineDash([]); };
      seg(0, k, dark ? 'rgba(255,240,210,.25)' : 'rgba(59,10,38,.22)', 3, [1, 7]); seg(k, 1, 'rgba(60,6,30,.55)', 10); seg(k, 1, '#a8773f', 7.5); seg(k, 1, '#f0d3a0', 5); seg(k, 1, '#c98f4e', 5, [2.5, 6]); seg(k, 1, 'rgba(255,255,255,.45)', 1.4);
      g.save(); g.translate(w - 17, Y(1) + 1); g.rotate(hot ? Math.sin(performance.now() / 28) * 0.08 : 0); if (this.im.complete && this.im.naturalWidth) { const q = 52, r = q * this.im.naturalWidth / this.im.naturalHeight; g.drawImage(this.im, -r / 2, -q * 0.52, r, q); } g.restore();
      const x = X(k), y = Y(k); if (k < 1 && dt) for (let i = 0; i < (hot ? 3 : 2); i++) this.sp.push({ x, y, a: Math.random() * 6.3, v: 26 + Math.random() * 60, t: 0, l: 0.16 + Math.random() * 0.26 });
      this.sp = this.sp.filter(s => (s.t += dt) < s.l); for (const s of this.sp) { const d = s.v * s.t; g.strokeStyle = Math.random() < 0.5 ? '#ffcf3b' : '#ff7a3a'; g.globalAlpha = 1 - s.t / s.l; g.lineWidth = 1.8; g.beginPath(); g.moveTo(s.x + Math.cos(s.a) * d, s.y + Math.sin(s.a) * d); g.lineTo(s.x + Math.cos(s.a) * (d + 5), s.y + Math.sin(s.a) * (d + 5)); g.stroke(); } g.globalAlpha = 1;
      if (k < 1) { g.fillStyle = '#ff7a3a'; g.beginPath(); g.arc(x, y, 6.5 + Math.random() * 1.6, 0, 7); g.fill(); g.fillStyle = '#fff3bf'; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
    }
  }
  /* Número que sube contando. */
  function count(el, to, ms = 700, from = Number(el.dataset.v) || 0) { el.dataset.v = to; if (VB.calm()) { el.textContent = to; return; } const t0 = performance.now(), f = n => { const k = Math.min(1, (n - t0) / ms); el.textContent = Math.round(VB.lerp(from, to, VB.ease.out(k))); if (k < 1 && Number(el.dataset.v) === to) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  VB.ui = { show, encaja, tap, ticket, plain, icon, pick, sheet, toggles, say, toast, Fuse, count };
}
