# Verbena

Juego de palabras para el móvil, en español, catalán, inglés, francés, alemán, italiano y portugués. Uno o varios jugadores, sin televisión. Se instala en Android como app y en iPhone desde Safari, y se actualiza solo.

## Sacar una versión nueva
1. Cambia lo que quieras del juego.
2. Sube el número de `version` en `js/config.js` y escribe la novedad arriba del todo en `NOVEDADES.md`.
3. Sube los cambios a `main` en GitHub.

GitHub publica la web en un par de minutos. Cada móvil lo ve al abrir el juego, descarga lo nuevo y enseña «Hay una versión nueva». No hay que reinstalar nada.

Solo hace falta un APK nuevo si cambia algo de `android/`. En ese caso sube también los dos números de `android/version.txt`, construye el APK, cópialo a `publico/verbena.apk` y súbelo. La app avisa igual y abre el instalador del sistema.

Con la app cerrada, `Aviso.java` mira `version.json` cada tres horas y pone una notificación, una vez por versión. Se apaga en Ajustes. Android 13 o posterior pide permiso; el juego lo explica tras la primera partida.

La primera vez hay que encender la web del repositorio: en GitHub, Settings, Pages, Source, «GitHub Actions».

## Construir el APK
`FIRMA=ruta/verbena.jks CLAVE=contraseña ./android/construir.sh` deja `dist/verbena.apk`. Sirve con el SDK de Android (`ANDROID_HOME`) o con los paquetes de Ubuntu que explica el propio script.

La firma (`verbena.jks` y su clave) no está en el repositorio y no debe estarlo. Sin ella no se puede actualizar una app ya instalada: guárdala en dos sitios.

`ANDROID_JAR=… ./android/prueba/probar.sh` prueba el actualizador sin móvil.

## Mapa de pantallas
`https://kikejm.github.io/verbena/pantallas/` es un lienzo con todas las pantallas, en móvil y en tablet: foto, función y línea que la pinta, pasos entre pantallas, datos guardados y botones. Se rehace solo en cada publicación, recorriendo el juego de verdad.

- `tools/pantallas/recorre.js` pulsa los botones, juega partidas cortas y apunta lo que pasa.
- `tools/pantallas/pantallas.js` dice dónde va cada pantalla y para qué sirve. Es lo único que se escribe a mano. Una pantalla nueva sale igualmente en «Sin colocar» y como aviso.
- En el ordenador: `npm install --no-save playwright-core` y `node tools/pantallas/construye.js` (usa `CI=1` para abrir el Chrome instalado).

## Probar en el ordenador
`python3 -m http.server` en esta carpeta y abrir `http://localhost:8000`.

## Dónde tocar
- Puntos, modos y rivales: `js/rules.js` (n letras valen n − 2; las únicas, por 2).
- Tamaños de tablero y cantidad de palabras: `js/board.js` (`SIZES`, `DENS`).
- Pantallas y recuento: `js/screens.js`. Ronda: `js/round.js`. Tablero: `js/boardview.js`.
- Personajes: `js/cast.js`. Decorado: `js/scene.js`. Música y sonidos: `js/audio.js`.
- Salas entre móviles: `js/sala.js`. Van cifradas por servidores MQTT públicos y gratuitos (lista al principio del fichero). No tienen garantía de servicio: si el juego crece, pon uno propio en esa lista.
- Textos: el español está en el propio código, dentro de `di('…')`, y hace de clave. Las traducciones, en `tools/textos.txt`; tras tocarlas, `python3 tools/textos.py`. Si cambias una frase en español, cámbiala también ahí.
- Idiomas: `js/idioma.js`. En una sala se juega con las palabras del idioma de quien la abre.
- Dirección desde la que se actualiza la app: `origen` en `js/config.js`. Va dentro del APK, así que cambiarla exige un APK nuevo.

## Arte
Todo se modela y renderiza con Blender desde Python (`pip install bpy pillow scipy scikit-image`), en `arte/`:

- `cast.py`, `hornear_cast.py`, `todo_cast.sh`, `parpados.sh`, `atlas_cast.py`: personajes, manos, zapatos y complementos.
- `plaza.py`, `todo_plaza.sh`, `atlas_plaza.py`: la plaza en sus cinco luces, las lomas y la carpa.
- `cosas.py`, `todo_cosas.sh`, `atlas_cosas.py`: azulejos, letras, botones, rótulo, farolillos y medallas.
- `corona.py`: pantalla final (columnas, números del puesto) y las siete coronas.
- `iconos.js`: iconos de la app.

## Diccionarios
`python3 tools/build_dict.py es palabras.json frecuencias.txt js/dic/es.js`

Uno por idioma, y el juego solo abre el que hace falta. Las letras de cada idioma, las siglas que se quitan y las palabras que los rivales no dicen están en `tools/lenguas.py`. Los acentos no cuentan; Ñ, Ä, Ö, Ü y Ç sí son letras aparte donde se usan.

Fuentes y licencias: `licencias.txt`, que viaja también dentro de la app.
