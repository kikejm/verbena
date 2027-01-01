/* Cloudflare no admite ficheros de más de 25 MiB. Lo que pase (el paquete del juego para las actualizaciones y, cuando crezca, el APK)
   se parte aquí en trozos, se aparta con .assetsignore y el programa lo sirve entero, uniéndolos (src/index.js). */
import { readdirSync, statSync, readFileSync, writeFileSync } from 'node:fs';
const W = new URL('../dist/web/', import.meta.url), TOPE = 24 * 1024 * 1024, fuera = [];
for (const f of readdirSync(W)) {
  const s = statSync(new URL(f, W)); if (!s.isFile() || s.size <= TOPE) continue;
  const d = readFileSync(new URL(f, W)), n = Math.ceil(d.length / TOPE);
  for (let i = 0; i < n; i++) writeFileSync(new URL(`${f}.trozo${i}`, W), d.subarray(i * TOPE, (i + 1) * TOPE));
  writeFileSync(new URL(`${f}.partes`, W), JSON.stringify({ n, total: d.length })); fuera.push('/' + f);
}
writeFileSync(new URL('.assetsignore', W), fuera.join('\n') + '\n');
