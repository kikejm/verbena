/* Las reglas del juego en Node, con sus diccionarios. */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
globalThis.window = globalThis; globalThis.VB = {};
const raiz = new URL('../../js/', import.meta.url), carga = f => vm.runInThisContext(readFileSync(new URL(f, raiz), 'utf8'), { filename: f });
for (const f of ['azar.js', 'dict.js', 'board.js', 'rules.js']) carga(f);
VB.idioma = { script: async s => carga(s.replace('js/', '')) };
await VB.dict.use('es');
