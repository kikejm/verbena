/* Partida rápida: una cola por idioma en los mismos repetidores que la sala. Quien lleva más tiempo esperando forma la mesa,
   reparte su código y todos se sientan. Entre desconocidos solo viaja un mote, nunca el nombre escrito. */
{
  const { di, wait } = VB, MAX = 4, ESPERA = 5000, SENTARSE = 8000;
  const mote = yo => { if (!yo.mote) { yo.mote = 10 + Math.floor(Math.random() * 90); VB.screens.guarda(); } return `${VB.cast.CAST[yo.char].name} ${yo.mote}`; };
  /* Busca hasta encontrar gente o hasta que se cancele. dice(estado, cuántos, quiénes) pinta el progreso. Devuelve {T, g} o null. */
  function busca(yo, plan, dice) {
    let vivo = true, sala = null, mesa = null; const corta = () => { vivo = false; if (sala) sala.leave(); sala = null; if (mesa) mesa.leave(); mesa = null; };
    const ficha = at => ({ n: mote(yo), c: yo.char, a: yo.acc, m: yo.marco || null, at });
    if (VB.casa.hay()) return conCasa(yo, dice, ficha);
    const p = (async () => {
      const lang = VB.idioma.cur;
      while (vivo) {
        /* 1. La cola */
        const at = Date.now(); sala = await VB.net.cola(lang); if (!vivo) { sala.leave(); return null; } await sala.set({ ...ficha(at), mesa: null }); let dos = 0, voy = null, mia = false;
        while (vivo && !voy) {
          const L = sala.list(), yoP = L.find(p => p.me); dice('cola', L.filter(p => !p.mesa).length, L.filter(p => !p.mesa && !p.me));
          /* Una mesa que me incluye: manda la de quien lleva más tiempo. */
          const inv = L.find(p => p.mesa && p.mesa.ids.includes(yoP.id)); if (inv && !(inv.me)) { voy = inv.mesa; mia = false; break; }
          const libres = L.filter(p => !p.mesa); if (libres.length > 1) { if (!dos) dos = Date.now(); if (libres[0].me && (libres.length >= MAX || Date.now() - dos > ESPERA)) { voy = { c: 'q' + VB.net.code().toLowerCase() + VB.net.code().toLowerCase(), ids: libres.slice(0, MAX).map(p => p.id) }; mia = true; await sala.set({ mesa: voy }); break; } } else dos = 0;
          if (sala.dead) throw Error('sin conexión'); await wait(250);
        }
        if (!vivo) return null; dice('mesa', voy.ids.length, sala.list().filter(p => !p.me && voy.ids.includes(p.id)));
        /* 2. La mesa: se abre con el código repartido; empieza quien la formó con los que hayan llegado. */
        mesa = await VB.net.Table.open(voy.c); if (!vivo) { corta(); return null; } await mesa.set({ ...ficha(mia ? 1 : Date.now()), host: mia || null, s: 0, ep: 0, done: 0, log: '', g: mia ? { ep: 0, ph: 'lobby', lang } : null });
        const t0 = Date.now(); let g = null;
        while (vivo && !g && Date.now() - t0 < SENTARSE + (mia ? 0 : 5000)) {
          const L = mesa.list(), hst = L.find(p => p.host); if (mia && (L.length >= voy.ids.length || (Date.now() - t0 > SENTARSE - 1500 && L.length > 1))) { await wait(400); g = { ep: 1, ph: 'round', i: 0, seed: (Math.random() * 1e9) | 0, lang, plan, dur: 90, size: 16, ids: mesa.list().slice(0, MAX).map(p => p.id) }; mesa.set({ g }); }
          else if (!mia && hst && hst.g && hst.g.ph === 'round' && hst.g.ep > 0 && Array.isArray(hst.g.ids)) { if (hst.g.ids.includes(L.find(p => p.me).id)) g = hst.g; else break; } if (!g) await wait(160);
        }
        sala.leave(); sala = null; if (g && vivo) { const M = mesa; mesa = null; return { T: M, g }; } if (mesa) mesa.leave(); mesa = null; await wait(300);
      }
      return null;
    })();
    return { p, corta };
  }
  /* Con servidor propio la cola la lleva él: sienta a la gente, reparte la mesa y arranca la partida. */
  function conCasa(yo, dice, ficha) {
    let vivo = true, q = null, mesa = null; const corta = () => { vivo = false; if (q) q.corta(); if (mesa) mesa.leave(); mesa = null; }, gente = L => L.map(VB.net.persona);
    const p = (async () => {
      while (vivo) {
        q = VB.casa.cola(VB.idioma.cur, { ...ficha(0), at: undefined }, (n, L) => dice('cola', n, gente(L))); const r = await q.p; q = null; if (!vivo || !r) return null;
        dice('mesa', r.L.length + 1, gente(r.L)); try { mesa = await VB.net.Table.open(r.c); } catch { mesa = null; await wait(400); continue; } if (!vivo) { corta(); return null; }
        await mesa.set(ficha(0)); let g = null; const t0 = Date.now(); while (vivo && !g && !mesa.dead && !mesa.arb.sola() && Date.now() - t0 < 20000) { const x = mesa.arb.g(); if (x.ph === 'round') g = x; else await wait(80); }
        if (g && vivo) { const T = mesa; mesa = null; return { T, g }; } if (mesa) mesa.leave(); mesa = null;
      }
      return null;
    })();
    return { p, corta };
  }
  VB.linea = { busca, mote };
}
