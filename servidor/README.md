# Servidor de Verbena

Un programa pequeño en Cloudflare: sirve la web y el juego, lleva las salas, junta a la gente de la partida rápida y guarda el progreso.

| Pieza | Qué hace |
|---|---|
| `src/sala.js` | Una sala. Es el árbitro: reparte el tablero, comprueba cada palabra con las mismas reglas del juego, lleva el reloj y los puntos. Si a alguien se le corta la red, le guarda el sitio 60 segundos. |
| `src/cola.js` | Partida rápida, una cola por idioma. Junta hasta cuatro personas. Si no hay nadie, lo dice: nunca finge gente. |
| `src/cuentas.js` | Cuentas de invitado, copia del progreso y códigos para pasar a otro móvil. Cada noche borra las cuentas con dos años sin uso. |
| `src/amigos.js` | Amigos: ID para compartir, peticiones que hay que aceptar, marcas y estadísticas (salen del progreso guardado) e invitaciones a salas. |
| `src/juego.js`, `src/suelo.js` | Cargan las reglas y los diccionarios de `../js`. No hay una copia aparte. |
| `migrations/` | Tablas de la base de datos (D1). |

En el juego, la conexión está en `js/casa.js` (salas) y `js/nube.js` (progreso) y `js/amigos.js` (amigos). Con `servidor` vacío en `js/config.js` no se usa nada de esto.

## Ponerlo en marcha
1. En Cloudflare, crea un token con la plantilla «Edit Cloudflare Workers» y añádele el permiso D1, Edit.
2. En GitHub, Settings, Secrets and variables, Actions: guarda `CLOUDFLARE_API_TOKEN` y `CLOUDFLARE_ACCOUNT_ID`.
3. En Actions, lanza «Servidor». Crea la base de datos (en la Unión Europea), publica y juega una ronda de prueba contra lo publicado. La dirección sale en el resumen.
4. Pon esa dirección en `servidor`, en `js/config.js`, y saca versión nueva.

Con dominio propio, ponlo en `origen` (`js/config.js`): el despliegue lo conecta solo si el dominio está en la misma cuenta.

## Probar
`npm install` y `npm run dev` (hace falta haber lanzado antes `../publicar.sh`). Con el servidor en marcha:
- `node pruebas/salas.js [nombre]`: el árbitro, la cola y las cuentas.
- `node pruebas/juego.js [nombre]`: partidas en el navegador, con cortes de red incluidos.
- `node pruebas/carga.js 150 25`: 150 mesas de cuatro durante 25 segundos.
- `SERVIDOR=https://… node pruebas/humo.js`: comprobación rápida de un servidor publicado.

En el juego, `?servidor=http://127.0.0.1:8787` lo conecta al de pruebas (solo desde localhost).
