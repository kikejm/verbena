/* Publica el servidor en Cloudflare: base de datos (la crea la primera vez), migraciones, programa y web.
   Necesita CLOUDFLARE_API_TOKEN y CLOUDFLARE_ACCOUNT_ID, y dist/web ya preparado (../publicar.sh).
   Uso: node despliega.js [--ensayo]   (--ensayo solo comprueba que todo se empaqueta; no toca la cuenta) */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import vm from 'node:vm';
import './trocea.js';

const ensayo = process.argv.includes('--ensayo'), T = process.env.CLOUDFLARE_API_TOKEN, A = process.env.CLOUDFLARE_ACCOUNT_ID, CONF = '.despliegue.json';
const w = (...a) => execFileSync('npx', ['wrangler', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
const api = async (ruta, o = {}) => { const r = await fetch('https://api.cloudflare.com/client/v4/accounts/' + A + ruta, { ...o, headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' } }); return r.json(); };
/* wrangler.jsonc sin comentarios, para poder rellenarlo aquí sin tocar el del repositorio. */
const c = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const caja = { VB: {} }; vm.runInNewContext(readFileSync('../js/config.js', 'utf8'), caja);

/* Con dominio propio en js/config.js («origen»), Cloudflare lo conecta solo. */
const casa = new URL(caja.VB.config.origen).hostname, propio = !/\.(github\.io|workers\.dev)$/.test(casa);
if (propio) { c.routes = [{ pattern: casa, custom_domain: true }]; c.vars.ORIGENES += ',https://' + casa; }
const escribe = () => writeFileSync(CONF, JSON.stringify(c, null, 1));

try {
  if (ensayo) { escribe(); console.log(w('deploy', '--dry-run', '-c', CONF)); }
  else {
    if (!T || !A) throw Error('Faltan CLOUDFLARE_API_TOKEN o CLOUDFLARE_ACCOUNT_ID.');
    /* Una cuenta recién abierta no tiene todavía su dirección workers.dev. Se puede cambiar luego en el panel. */
    let s = await api('/workers/subdomain'); if (!s.result || !s.result.subdomain) s = await api('/workers/subdomain', { method: 'PUT', body: JSON.stringify({ subdomain: 'juegos-' + randomBytes(3).toString('hex') }) }); if (!s.success) throw Error('La cuenta no responde: ' + JSON.stringify(s.errors));
    const busca = () => JSON.parse(w('d1', 'list', '--json')).find(b => b.name === 'verbena'); let b = busca(); if (!b) { console.log(w('d1', 'create', 'verbena', '--jurisdiction', 'eu', '--update-config=false')); b = busca(); }
    c.d1_databases[0].database_id = b.uuid; escribe(); console.log(w('d1', 'migrations', 'apply', 'verbena', '--remote', '-c', CONF)); console.log(w('deploy', '-c', CONF));
    const url = propio ? 'https://' + casa : `https://${c.name}.${s.result.subdomain}.workers.dev`; console.log('Publicado en ' + url); if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `url=${url}\n`); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Servidor publicado en ${url}\n`);
  }
} finally { rmSync(CONF, { force: true }); }
