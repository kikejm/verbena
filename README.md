# Verbena

Juego de palabras para el móvil, en español, catalán, inglés, francés, alemán, italiano y portugués. Uno o varios jugadores, sin televisión. Se instala en Android como app y en iPhone desde Safari, y se actualiza solo.

## Sacar una versión nueva
1. Cambia lo que quieras del juego.
2. Sube el número de `version` en `js/config.js` y escribe la novedad arriba del todo en `NOVEDADES.md`.
3. Sube los cambios a `main` en GitHub.

GitHub publica la web en un par de minutos. Cada móvil lo ve al abrir el juego, descarga lo nuevo y enseña «Hay una versión nueva». No hay que reinstalar nada.

Solo hace falta un APK nuevo si cambia algo de `android/`. En ese caso sube los dos números de `android/version.txt`, construye el APK (más abajo), cópialo a `publico/verbena.apk`, apunta esos mismos números en `android/publicado.txt` y súbelo. La app avisa igual y abre el instalador del sistema.

Con la app cerrada, `Aviso.java` mira `version.json` cada tres horas y pone una notificación, una vez por versión. Se apaga en Ajustes. Android 13 o posterior pide permiso; el juego lo explica tras la primera partida.

La primera vez hay que encender la web del repositorio: en GitHub, Settings, Pages, Source, «GitHub Actions».

## Construir el APK
Lo construye GitHub: en Actions, «App de Android», Run workflow. Salen dos ficheros en una publicación nueva (Releases):
- `verbena.apk`, el de la web. Cópialo a `publico/verbena.apk` y apunta su versión en `android/publicado.txt`.
- `verbena-play.aab`, para subir a Google Play. Lleva anuncios (`android/play/`) y no se instala nada por su cuenta.

Necesita dos secretos del repositorio: `FIRMA_BASE64` (el fichero de la firma, con `base64 -w0 verbena.jks`) y `FIRMA_CLAVE`. En el ordenador, con el SDK de Android: `cd android && FIRMA=ruta/verbena.jks CLAVE=contraseña gradle assembleWebRelease bundlePlayRelease`.

En cada cambio de `android/`, GitHub instala la app en un móvil simulado, comprueba que arranca, que el paso del APK a la versión de Google Play conserva el progreso y que salen los anuncios de prueba.

La firma (`verbena.jks` y su clave) no está en el repositorio y no debe estarlo. Sin ella no se puede actualizar una app ya instalada: guárdala en dos sitios.

`ANDROID_JAR=… ./android/prueba/probar.sh` prueba el actualizador sin móvil.

## Servidor, anuncios y Google Play
Todo se enciende en `js/config.js`:
- `servidor`: partidas en línea con árbitro y progreso en la nube. Ver [servidor/README.md](servidor/README.md).
- `anuncios`: `{ google: 'ca-pub-…' }`. Dónde y cuándo salen, en `js/anuncios.js`: nunca al abrir ni durante una partida. En el ordenador, `?anuncios=prueba` enseña los huecos.
- `tienda`: la ficha de Google Play. La web deja de dar el APK y manda allí; las apps instaladas con el APK ofrecen pasarse.
- `titular`: nombre y correo de quien responde del juego, para `privacidad.html`.

La página de entrada y la de privacidad están en `publico/`.

## Mapa de pantallas
`https://kikejm.github.io/verbena/pantallas/` es un lienzo con todas las pantallas, en móvil y en tablet: foto, función y línea que la pinta, pasos entre pantallas, datos guardados y botones. Se rehace solo en cada publicación, recorriendo el juego de verdad.

- `tools/pantallas/recorre.js` pulsa los botones, juega partidas cortas y apunta lo que pasa.
- `tools/pantallas/pantallas.js` dice dónde va cada pantalla y para qué sirve. Es lo único que se escribe a mano. Una pantalla nueva sale igualmente en «Sin colocar» y como aviso.
- En el ordenador: `npm install --no-save playwright-core` y `node tools/pantallas/construye.js` (usa `CI=1` para abrir el Chrome instalado).

## Probar en el ordenador
`python3 -m http.server` en esta carpeta y abrir `http://localhost:8000`.

## Dónde tocar
- Vibración: `buzz` en `js/audio.js` (`letra`, `palabra`, `larga`); en la app la pone `vibra` de `Juego.java`, así que sus cambios solo llegan con un APK nuevo. iPhone no deja vibrar a una web.
- Puntos, modos y rivales: `js/rules.js` (n letras valen n − 2; las únicas, por 2).
- La explicación de la ficha de un nivel, que se abre con el icono del modo (el modo paso a paso, en un tablero que juega solo): `js/demo.js`; los textos de cada paso son los `how` de cada modo en `js/rules.js`.
- Entrenamiento (sin reloj ni puntos): `js/calma.js` (medidas de cada nivel en `medidas`, premios de cada pueblo en `PREMIOS`); el tablero con un número exacto de palabras, `justo` en `js/board.js`.
- Banderines: marcas, cierre y bandos en `js/rules.js` (`claim`, `CIERRE`, `bandos`); quién va en cada bando y el refuerzo cuando son impares, en `gentio` de `js/screens.js`.
- Tamaños de tablero y cantidad de palabras: `js/board.js` (`SIZES`, `DENS`). Reparto de las vocales: `riega` (ninguna consonante sin una vocal al lado, y vocales en cada esquina) y `cojo` (que haya palabras por todo el tablero). En El tranvía, `via` de `js/rules.js` elige la fila que deja menos consonantes sueltas.
- Pantallas y recuento: `js/screens.js` (el cordel de los banderines, `js/cordel.js`). Ronda: `js/round.js`. Tablero: `js/boardview.js`.
- Chorizos del camino (mitad de las palabras de un nivel): `prepara` y `juega` en `js/camino.js`; la marca de la barra, en `recount` de `js/screens.js`.
- Bromas (en el código, trampas): `js/trampas.js`. Los niveles con bromas llevan un asterisco en `ZONAS`, en `js/camino.js`; el primero (`BROMA`) las presenta y las abre contra la peña.
- Jamones del camino, uno por nivel: `S.j` en `js/camino.js`; los sellos de la tarjeta (jamón y chorizo), `estampa`.
- Potenciadores, piñatas y regalo diario: `js/ayudas.js` (`TIPO`, qué hace cada uno y cuáles son ventajas de antes de empezar, `antes`; `PINATA`, probabilidades; `CAL`, los 28 regalos; `EN`, el nivel del camino en el que se abre cada uno; `clase`, su lección; `NIVELES`, niveles con piñata). No entran en el reto, las salas ni al pasar el móvil.
- Recordatorio del reto del día: horas y reglas en `android/src/es/verbena/juego/Turno.java`; textos y permiso, en `js/app.js`. Lo pone el propio Android, así que solo llega con un APK nuevo; en el navegador y en iPhone haría falta un servidor de avisos.
- Modos que se abren en el camino: `m` de cada pueblo en `ZONAS`, en `js/camino.js`. Limitan los niveles y la fiesta contra la peña; en salas y al pasar el móvil están todos.
- Pantalla de carga: `js/carga.js` y `#boot` en `css/app.css`. Tapa la portada mientras se calculan los giros de los personajes (`templa` en `js/cast.js`) y se ajusta la definición (`juzga` en `js/ritmo.js`). Las piezas que se mueven (aspas, norias, barcos) van en láminas quietas que hace `node tools/miniaturas.js clave`; hay que repetirlo al añadir un pueblo o cambiar esas piezas. Lo que deba salir solo al abrir el juego espera a `VB.carga.abierta`.
- Profundidad de las piezas móviles: tras cada aspa se repinta lo que la tiene delante. Las máscaras (`img/plaza/tapa-*`, `js/arte-tapas.js`) las calcula `arte/tapas.py proyecto zona` sin tocar los renders; hay que repetirlo si cambia un escenario con aspas. El tren de la montaña rusa de la feria corre por el recorrido apuntado en `js/arte-vida.js` y sus vagones los dibuja `arte/vagon.py`. El tranvía de Sevilla pasa por detrás de lo que tiene delante gracias a `img/plaza/hondo-sevilla.webp`, una lámina de cercanías que saca `arte/hondo.py proyecto`; hay que repetirla si cambia ese escenario.
- Fondo del menú: `js/fondo.js`. Saca los pueblos de `ZONAS`; al añadir uno, `node tools/miniaturas.js clave` hace su miniatura en `img/fondos`.
- Nombres del reto del día y el entrenamiento que asoman en la portada: `nombra` en `js/screens.js`, `.nombre` en `css/progreso.css`.
- Personajes: `js/cast.js`. Decorado: `js/scene.js`. Música: `js/musica.js`. Sonidos y mezcla: `js/audio.js`. Reloj y consumo: `js/ritmo.js`.
- Amigos (solo con servidor propio): `js/amigos.js` y `servidor/src/amigos.js`. Enlaces `?amigo=ID` y, en la app, `verbena://amigo/ID`.
- Salas entre móviles: `js/sala.js`. Van cifradas por servidores MQTT públicos y gratuitos (lista al principio del fichero). No tienen garantía de servicio: si el juego crece, pon uno propio en esa lista.
- Textos: el español está en el propio código, dentro de `di('…')`, y hace de clave. Las traducciones, en `tools/textos.txt`; tras tocarlas, `python3 tools/textos.py`. Si cambias una frase en español, cámbiala también ahí.
- Idiomas: `js/idioma.js`. En una sala se juega con las palabras del idioma de quien la abre.
- Dirección desde la que se actualiza la app: `origen` en `js/config.js`. Va dentro del APK, así que cambiarla exige un APK nuevo.

## Arte
Todo se modela y renderiza con Blender desde Python (`pip install bpy pillow scipy scikit-image OpenEXR opencolorio`), en `arte/`:

- `kit.py`: materiales y luz de estudio. Cada material lleva su rugosidad, relieve fino, suciedad en los rincones, borde claro y, si es carne o fruta, luz que la atraviesa.
- `revelado.py`: del render en bruto a la imagen. De día, tono neutro; al atardecer y de noche, ACES 2.0. Añade el resplandor de las bombillas y saca los halos aparte.
- `cast.py`, `hornear_cast.py`, `todo_cast.sh`, `parpados.sh`, `atlas_cast.py`: personajes, manos, zapatos y complementos. `*-d.webp` es la profundidad de cada postura, que usa `js/giro.js` para girar sin saltos.
- `plaza.py`, `escenas.py`, `todo_plaza.sh`, `atlas_plaza.py`: la plaza en sus cinco luces, los pueblos, las lomas y la carpa. Los monumentos de Ronda y Sevilla están en `andalucia.py`; los del carnaval, las hogueras y el palacio, en `fiestas.py`.
- `mapa.py`, `vida.py`, `todo_mapa.sh`, `atlas_vida.py`: el camino visto desde arriba y lo que se mueve en él. Para añadir pueblos basta con sus renders: `atlas_vida.py renders proyecto suma`.
- `cosas.py`, `todo_cosas.sh`, `atlas_cosas.py`: azulejos, letras, botones, rótulo, farolillos y medallas.
- `premios.py`, `tarjetas.py`: las medallas, los dibujos y los fondos de los logros, cada nivel de su material (bronce, plata, oro, diamante, platino, rubí, uranio, magma, ópalo negro, tormenta, galaxia y traca final). Del uranio en adelante el fondo se dibuja en vivo: `js/materiales.js`. Cómo estalla cada nivel al subir, `estalla` en `js/fx.js`; las cifras, `L` en `js/logros.js`. Los farolillos y los chorizos terminan en el camino perfecto: al añadir un pueblo hay que subir sus últimas cifras.
- `pista.py`: el azulejo de la pista en cada idioma y su pestaña de madera (letra Abril Fatface, licencia OFL).
- `corona.py`: pantalla final (columnas, números del puesto) y las siete coronas.
- `sello.py`: el tampón y las huellas de los sellos «pata negra» y chorizo.
- `ayudas.py`, `todo_ayudas.sh`: potenciadores y piñatas.
- `iconos.js`: iconos de la app.

## Música
`js/musica.js` guarda las trece piezas en notación ABC y las toca con instrumentos hechos por código: no hay ficheros de audio. `DONDE` dice qué pieza suena en cada sitio.

## Rendimiento
`js/ritmo.js` es el único reloj: tablero y dedos a 60 cuadros por segundo, personajes a 60 y decorado a 30. Si el móvil no llega, baja la definición del decorado y, en último caso, fija todo a 30. Lo nuevo que se mueva debe entrar por `VB.ritmo.pon(función, clase)` y no con un `requestAnimationFrame` propio.

## Diccionarios
`python3 tools/build_dict.py es palabras.json frecuencias.txt js/dic/es.js`

El español y el inglés se filtran antes: `python3 tools/filtra.py es|en lista.json index.aff index.dic palabras.json` (necesita `pip install wordfreq verbecc lemminflect`) quita las palabras que casi nadie conoce. Las de 3 y 4 letras que valen son las de `tools/es_cortas.txt` y `tools/en_cortas.txt`, más las formas verbales: valen todas las conjugaciones de todos los verbos (con `verbecc` y `lemminflect`). Las de `tools/fuera.txt` no valen nunca.

Uno por idioma, y el juego solo abre el que hace falta. Las letras de cada idioma, las siglas que se quitan y las palabras que los rivales no dicen están en `tools/lenguas.py`. Los acentos no cuentan; Ñ, Ä, Ö, Ü y Ç sí son letras aparte donde se usan.

Fuentes y licencias: `licencias.txt`, que viaja también dentro de la app.
