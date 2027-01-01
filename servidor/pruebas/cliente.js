/* Un móvil de mentira que habla con el servidor: para las pruebas y para la carga. */
import WebSocket from 'ws';
import { randomBytes } from 'node:crypto';
import './vb.js';
export const VB = globalThis.VB, espera = ms => new Promise(r => setTimeout(r, ms));
export const BASE = process.env.SERVIDOR || 'http://127.0.0.1:8787';
export class Movil {
  constructor(nombre) { Object.assign(this, { nombre, f: randomBytes(16).toString('hex'), M: [], J: {}, env: 0, rec: 0, oye: new Set() }); }
  entra(sala, { crea = 0, l = 'es', cola = false } = {}) {
    this.sala = sala; const w = this.w = new WebSocket(cola ? `${BASE.replace('http', 'ws')}/ws/cola/${l}` : `${BASE.replace('http', 'ws')}/ws/sala/${sala}?f=${this.f}&crea=${crea}&l=${l}`);
    w.on('message', b => { if (w !== this.w) return; this.rec++; const m = JSON.parse(b); this.M.push(m); if (m.t === 'estado') { this.yo = m.yo; this.J = Object.fromEntries(m.J.map(j => [j.id, j])); this.J[m.yo].p.n = this.nombre; this.jefe = m.jefe; this.g = m.g; this.logs = m.logs; } if (m.t === 'j') this.J[m.j.id] = m.j; if (m.t === 'x') delete this.J[m.id]; if (m.t === 'jefe') this.jefe = m.id; if (m.t === 'g') { this.g = m.g; this.logs = null; this.n = 0; } if (m.t === 'cierra') this.logs = m.logs; for (const f of [...this.oye]) f(m); });
    return new Promise((ok, no) => { w.on('open', () => { if (!cola) this.di({ t: 'p', p: { n: this.nombre, c: 'sandi', a: 'nada', v: 22 } }); ok(this); }); w.on('error', no); w.on('close', (c, r) => { this.cerrado = [c, String(r)]; }); });
  }
  di(o) { this.env++; this.w.send(typeof o === 'string' ? o : JSON.stringify(o)); }
  /* Espera a que se cumpla algo, mirando tras cada mensaje. */
  hasta(f, ms = 15000, que = f) { return new Promise((ok, no) => { if (f(this)) return ok(this); const t = setTimeout(() => { this.oye.delete(g); no(Error(`${this.nombre}: no llega ${que}`)); }, ms), g = () => { if (f(this)) { clearTimeout(t); this.oye.delete(g); ok(this); } }; this.oye.add(g); }); }
  ahora() { return Date.now() - this.g.t0; }
  palabra(path, s = this.ahora()) { this.n = (this.n || 0) + 1; this.di({ t: 'w', ep: this.g.ep, n: this.n, c: path.map(i => i.toString(36)).join(''), s: Math.round(s) }); return this.n; }
  corta() { this.w.terminate(); }
  sale() { this.di({ t: 'adios' }); }
}
