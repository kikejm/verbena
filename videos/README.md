# Vídeos de TikTok

Vídeos verticales (1080 × 1920, 30 fps) hechos enteros con código: guion, voz, decorados, animación, sonido y montaje. No forman parte de la web: esta carpeta no está en `ficheros.sh`.

| Guion | Formato | Qué prueba |
|---|---|---|
| `pueblo` | «En este pueblo…»: una norma y sus consecuencias | si engancha la historia |
| `salva` | reto de diez segundos con un tablero de verdad | si la gente juega y comenta |
| `pan` | discusión: cómo se llama la punta del pan | si la gente comenta y comparte |
| `salle` | curiosidad: el imperativo de *salirle* se dice, pero no se escribe | si la gente lo intenta y lo manda a otros |
| `nombre` | historia: lo que nadie nombra en todo el día desaparece | si la emoción aguanta hasta el final |
| `abuela` | prueba con los dedos de la mano: cinco palabras de abuela | si la gente cuenta su resultado y añade palabras |
| `flan`, `croque`, `pimi` | la serie de `salva` con otro personaje y otro rescate (globos, paraguas, colchón) | si la serie de retos engancha |
| `precio` | «En este pueblo, cada letra cuesta un euro» | si la gente comenta qué diría con diez euros |
| `sina` | «En este pueblo han prohibido la letra A» | si la gente escribe su nombre sin la A |

## Cómo se hace uno

1. `guiones/<x>.json`: las frases. `v` quién habla, `t` lo que dice, `s` lo que se lee (`*` en amarillo; `1987.=5` son cinco palabras dichas), `hueco` segundos desde la frase anterior, `en` o `tras` para fijar el momento.
2. `voz.py <x> <voces>/<x>`: graba cada frase varias veces, se queda con la toma que mejor se entiende al transcribirla y apunta cuándo suena cada palabra. Solo repite las frases que cambian.
3. `decorados.py <carpeta> <nombre,…>` y `atrezo.py`: Blender (`bpy`). Cada decorado es una foto con la posición (`.pos`) y la distancia (`.prof`) de cada punto, así la cámara puede moverse y los personajes meterse detrás de las cosas. Con `solo-fondo` al final solo rehace la distancia. Con desenfoque de cámara dentro de Blender (`pan`) hay que borrar el `.prof`. Dos fotos de la misma cámara se funden con `foto2` y `onda` (`dia` y `dia_st`, la plaza sin torre; `muro_b` y `muro_b_on`, el tablero apagado y encendido). En los interiores, `sella()` tapa las rendijas por las que se ve el vacío.
4. `../arte/hornear_cast.py <nombre> <renders> 6 12` y `reparto.py <renders> <salida>`: los personajes al doble de resolución. Es opcional y lento (media hora por personaje); los tres primeros vídeos usan el reparto del juego.
5. `guiones/<x>.js`: la puesta en escena. Planos, cámara, gestos, letras, efectos y sonidos.
6. `node graba.js <x> hoja.png --fotos 0,1.5,3 --esc .4`: fotos sueltas para revisar. Con `--texto 1` escribe los subtítulos con su tiempo.
   `desvanece()` (en `motor/fx.js`) convierte una cosa en su palabra y la palabra en polvo; con `vuelve: true`, al revés.
7. `monta.sh <x> <salida> [trozos]`: graba la imagen por trozos, hace el sonido y lo junta. Unos 20 minutos por minuto de vídeo con cuatro núcleos.

Los decorados, objetos y voces ya hechos están en los archivos del proyecto, en `tiktok/taller/`.

Las carpetas se pasan por variables: `DECO`, `ATREZO`, `VOCES`, `REPARTO`, `TRES` (paquete `three` de npm), `VOZ` (modelo de voz), `MUSICA`.

## Un reto nuevo

`guiones/reto.js` es la puesta en escena común: cada episodio son tres líneas (`flan.js`) que dicen personaje, rescate y tablero, y su `.json` de frases. El tablero no se renderiza: `tablero.py <nombre> <16 letras>` cambia las letras de las fotos de la taza. Las dos palabras tienen que ser caminos de letras vecinas (comprobarlo con el diccionario del juego). Objetos del rescate en `atrezo.py`.

## El final

El narrador dice «enlace en mi perfil» y `flecha()` (en `pueblo.js`) señala el icono del perfil de TikTok. Sin etiqueta escrita y sin decir «gratis». La dirección no aparece en ningún vídeo: va en el perfil, así que puede cambiar sin rehacerlos.

## De dónde sale cada cosa

- **Narrador**: voz «Fenrir» de Gemini (`narrador.py`), con la clave del usuario; el plan gratis da 3 peticiones por minuto y 10 al día, así que va una por vídeo.
- **Personajes**: Supertonic 3 (código MIT, pesos OpenRAIL-M, uso comercial permitido) con `sherpa-onnx`. Los pesos están en npm: `@3sln/donki-lle-voice-multi`, `-2` y `-3`. Es una voz sintética.
- En los azulejos no hay letras con tilde: una palabra dicha en azulejos se escribe sin ella.
- **Oído** (tiempos de cada palabra): `faster-whisper` small; en npm, `@skillninja/shortmovie-telop-model-p0` a `p3`.
- **Música**: la orquestina del juego (`js/musica.js`), sin nada de terceros. **Efectos**: hechos en `sonido.py`.
- **Personajes, azulejos y letras**: los del juego.
- **Nombres del pan**: Directo al Paladar, «Currusco, pico, codo: hay decenas de nombres…».
- **«Sal» + «le»**: respuesta de la Real Academia recogida por Fundéu y The Objective, «El imperativo de *salirle*, la palabra imposible»: no hay forma de escribirlo; se dice de otro modo («sal a su encuentro»).

## Reglas

- Cara y tablero libres: subtítulos a 1385 px de alto (si tapan una cara, se baja `mz`, el punto al que mira la cámara), nada importante por debajo de 1550 ni pegado a la derecha, donde TikTok pone sus botones.
- Lo importante pasa en el primer segundo y el final enlaza con el principio.
- Kike ve cada vídeo antes de publicarlo.
