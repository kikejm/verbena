# Vídeos de TikTok

Vídeos verticales (1080 × 1920, 30 fps) hechos enteros con código: guion, voz, decorados, animación, sonido y montaje. No forman parte de la web: esta carpeta no está en `ficheros.sh`.

| Guion | Formato | Qué prueba |
|---|---|---|
| `pueblo` | «En este pueblo…»: una norma y sus consecuencias | si engancha la historia |
| `salva` | reto de diez segundos con un tablero de verdad | si la gente juega y comenta |
| `pan` | discusión: cómo se llama la punta del pan | si la gente comenta y comparte |

## Cómo se hace uno

1. `guiones/<x>.json`: las frases. `v` quién habla, `t` lo que dice, `s` lo que se lee (`*` en amarillo; `1987.=5` son cinco palabras dichas), `hueco` segundos desde la frase anterior, `en` o `tras` para fijar el momento.
2. `voz.py <x> <voces>/<x>`: graba cada frase varias veces, se queda con la toma que mejor se entiende al transcribirla y apunta cuándo suena cada palabra. Solo repite las frases que cambian.
3. `decorados.py <carpeta> <nombre,…>` y `atrezo.py`: Blender (`bpy`). Cada decorado es una foto con la posición (`.pos`) y la distancia (`.prof`) de cada punto, así la cámara puede moverse y los personajes meterse detrás de las cosas. Con `solo-fondo` al final solo rehace la distancia. Con desenfoque de cámara dentro de Blender (`pan`) hay que borrar el `.prof`.
4. `../arte/hornear_cast.py <nombre> <renders> 6 12` y `reparto.py <renders> <salida>`: los personajes al doble de resolución. Es opcional y lento (media hora por personaje); los tres primeros vídeos usan el reparto del juego.
5. `guiones/<x>.js`: la puesta en escena. Planos, cámara, gestos, letras, efectos y sonidos.
6. `node graba.js <x> hoja.png --fotos 0,1.5,3 --esc .4`: fotos sueltas para revisar.
7. `monta.sh <x> <salida> [trozos]`: graba la imagen por trozos, hace el sonido y lo junta. Unos 20 minutos por minuto de vídeo con cuatro núcleos.

Los decorados, objetos y voces ya hechos están en los archivos del proyecto, en `tiktok/taller/`.

Las carpetas se pasan por variables: `DECO`, `ATREZO`, `VOCES`, `REPARTO`, `TRES` (paquete `three` de npm), `VOZ` (modelo de voz), `MUSICA`.

## Lo que cambia con facilidad

`guiones/textos.js`: la llamada que sale escrita («gratis · enlace en el perfil»). La dirección no aparece en ningún vídeo ni se dice: va en el perfil, así que puede cambiar sin rehacerlos.

## De dónde sale cada cosa

- **Voz**: Supertonic 3 (código MIT, pesos OpenRAIL-M, uso comercial permitido) con `sherpa-onnx`. Los pesos están en npm: `@3sln/donki-lle-voice-multi`, `-2` y `-3`. Es una voz sintética.
- **Oído** (tiempos de cada palabra): `faster-whisper` small; en npm, `@skillninja/shortmovie-telop-model-p0` a `p3`.
- **Música**: la orquestina del juego (`js/musica.js`), sin nada de terceros. **Efectos**: hechos en `sonido.py`.
- **Personajes, azulejos y letras**: los del juego.
- **Nombres del pan**: Directo al Paladar, «Currusco, pico, codo: hay decenas de nombres…».

## Reglas

- Cara y tablero libres: subtítulos a 1385 px de alto, nada importante por debajo de 1550 ni pegado a la derecha, donde TikTok pone sus botones.
- Lo importante pasa en el primer segundo y el final enlaza con el principio.
- Kike ve cada vídeo antes de publicarlo.
