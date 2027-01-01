/* Mapa de pantallas: dónde va cada una en el lienzo y para qué sirve.
   Lo demás sale solo al recorrer el juego: fotos, pasos entre pantallas, función y línea, datos que toca y botones.
   Una pantalla nueva aparece aunque no esté aquí (zona «Sin colocar»). Para colocarla, añade su id con [columna, fila]. */
const ZONAS = [
  { id: 'entrada', n: 'Entrada', x: 0, y: 1, c: '#c23a4b' },
  { id: 'perfil', n: 'Perfil y ajustes', x: 1, y: 0, c: '#7a3aa8' },
  { id: 'camino', n: 'El camino', x: 1, y: 1, c: '#b26a00' },
  { id: 'solo', n: 'Sin conexión', x: 1, y: 2, c: '#0f7a45' },
  { id: 'linea', n: 'En línea', x: 1, y: 3, c: '#2450c8' },
  { id: 'ronda', n: 'La partida', x: 2, y: 1, c: '#0c6670' },
];
const P = (zona, c, f, n, que, mas = {}) => ({ zona, c, f, n, que, ...mas });
const PANTALLAS = {
  'home': P('entrada', 0, 0, 'Portada', 'Punto de partida. El botón grande lleva al camino. Si hay una fiesta a medias, ofrece seguirla.'),

  'hoja:Regalo de hoy': P('entrada', 0, 1, 'Regalo de hoy', 'Sale al abrir el juego, una vez al día, si hay regalo por recoger.'),
  'hoja:botín': P('entrada', 0, 2, 'Lo que te llevas', 'Potenciadores y piñatas del regalo diario.'),
  'hoja:piñata': P('entrada', 0, 3, 'Piñata', 'Tres golpes y suelta los potenciadores. Se puede guardar para luego.'),
  'regalia': P('entrada', 0, 4, 'Regalos', 'Calendario de regalos, piñatas sin romper y los nueve potenciadores.'),
  'hoja:Qué puede salir': P('entrada', 0, 5, 'Qué puede salir', 'Probabilidad de cada rareza en cada piñata.'),

  'perfil': P('perfil', 0, 0, 'Tu perfil', 'Fondo del menú, récords, estadísticas y medallas de logros.'),
  'dress': P('perfil', 1, 0, 'Vestidor', 'Personaje, complemento, marco, azulejos y confeti. La primera vez sale antes de jugar y sin pestañas.'),
  'learn': P('perfil', 2, 0, 'Cómo se juega', 'Práctica guiada con un tablero preparado para cada idioma.'),
  'temporada': P('perfil', 3, 0, 'Temporada', 'Chispas, misiones de hoy y senda de premios. La temporada sale de la fecha.'),
  'hoja:Ajustes': P('perfil', 4, 0, 'Ajustes', 'Idioma, sonido, vibración y versión.'),
  'hoja:¿Te avisamos?': P('perfil', 6, 0, '¿Te avisamos?', 'Solo en la app de Android, una vez, tras la primera partida. Pide permiso para notificar el reto del día y las versiones nuevas.'),
  'hoja:Idioma': P('perfil', 5, 0, 'Idioma', 'Cambia los textos y el diccionario a la vez, y vuelve a la portada.'),

  'camino': P('camino', 0, 0, 'Mapa del camino', '70 niveles en 7 zonas, de abajo arriba. Las nubes tapan las zonas cerradas.'),
  'hoja:nivel': P('camino', 1, 0, 'Ficha del nivel', 'Reto, metas de los tres farolillos, palabras para el chorizo, premio y ventajas que activar.'),
  'hoja:Cómo se juega': P('camino', 1, 1, 'Cómo se juega el modo', 'El «?» de la ficha: el modo paso a paso en un tablero que juega solo, y al final los farolillos y el chorizo.'),
  'hoja:Faltan farolillos': P('camino', 2, 0, 'Faltan farolillos', 'Sale cuando se acaba una zona sin farolillos suficientes para abrir la siguiente.'),
  'fin': P('camino', 3, 0, 'Resultado del nivel', 'Farolillos ganados, logros que han subido y siguiente nivel.'),

  'hoja:Potenciador nuevo': P('camino', 5, 0, 'Potenciador nuevo', 'Cada potenciador y cada ventaja se abre en un nivel del camino, con unos cuantos de regalo y una clase corta al empezar la partida.'),
  'hoja:Bromas': P('camino', 6, 0, 'Bromas', 'La primera vez que toca un nivel con bromas (el 26): qué hacer con las tuyas y qué pasa con las del rival. Desde ahí se pueden poner también contra la peña.'),
  'hoja:Modo nuevo': P('camino', 4, 0, 'Modo nuevo', 'Al superar el nivel 10 de los cuatro primeros pueblos se abre un modo: tómbola, traca, banderines y apagón.'),

  'menu:Sin conexión': P('solo', 0, 0, 'Sin conexión', 'Elige entre la peña, pasar el móvil y el reto del día.'),
  'setup:Contra la peña': P('solo', 1, 0, 'Ajustes de la fiesta', 'Rivales y nivel, más tres ajustes: tamaño, tiempo por tramos y bromas, que se abren en el camino. Las palabras escondidas las sortea una campana de Gauss.'),
  'hoja:Rondas': P('solo', 2, 0, 'Rondas', 'Cuántas y de qué tipo. También sale al pasar el móvil y en la sala.'),
  'hoja:Elige la ronda': P('solo', 3, 0, 'Elegir ronda', 'Cambia el tipo de una ronda del programa. También sale en la sala.'),
  'setup:Pasar el móvil': P('solo', 4, 0, 'Quién juega', 'De dos a seis personas con el mismo móvil.'),
  'hand0': P('solo', 5, 0, 'Cambio de manos', 'Se enseña entre turnos para que nadie vea el tablero.'),
  'daily': P('solo', 6, 0, 'Reto del día', 'El mismo tablero para todo el mundo, con la racha de días y la semana para jugar los anteriores.'),
  'hoja:Premios de la racha': P('solo', 6, 1, 'Premios de la racha', 'Medallas y premios por jugar días seguidos.'),
  'daily.end': P('solo', 7, 0, 'Resultado del reto', 'Racha, puntos, palabras que faltaron, volver a jugar y compartir.'),

  'setup.entreno': P('solo', 8, 0, 'Entrenamiento', 'Cinco niveles sin reloj por cada pueblo abierto, con los premios de su colección, y el nivel personalizado.'),
  'setup.calma': P('solo', 9, 0, 'Nivel personalizado', 'Tablero, letras por palabra y cuántas encontrar. Si hay uno a medias, continuar o empezar de nuevo.'),
  'fin.calma': P('solo', 10, 0, 'Tablero completo', 'Al encontrar todas las palabras del entrenamiento.'),

  'menu:En línea': P('linea', 0, 0, 'En línea', 'Partida rápida o sala de amigos.'),
  'rapida': P('linea', 1, 0, 'Partida rápida', 'Cola por idioma. Si a los 20 s no hay nadie, lo dice y ofrece otra cosa.'),
  'door': P('linea', 2, 0, 'Puerta de la sala', 'Abrir una sala o entrar con un código de cuatro letras.'),
  'lobby': P('linea', 3, 0, 'Sala', 'Código y QR a la vista, y enlace para compartir. Quien la lleva pone los ajustes y empieza. Si se va, hereda otra persona.'),
  'hoja:Entrar a la sala {0}': P('linea', 5, 0, 'Entrar con enlace', 'Al abrir el enlace de una sala en Android: seguir en la app o jugar en el navegador.'),

  'intro': P('ronda', 0, 0, 'Cartel de la ronda', 'Tipo de ronda y reglas. Contra la peña, también las ventajas que activar. En línea pasa solo a los 6,5 s.'),
  'play': P('ronda', 1, 0, 'Ronda', 'El tablero. La comparten todos los modos.'),
  'hoja:Pausa': P('ronda', 2, 0, 'Pausa', 'Tapa el tablero y para el reloj. En línea el reloj sigue.'),
  'count': P('ronda', 0, 1, 'Recuento', 'Primero las compartidas y luego las únicas, con una columna por jugador que sube con sus puntos. Si salen todas, jamón para todos. En el camino, de media cucaña cuelga un chorizo: es de quien encuentra la mitad de las palabras.'),
  'hoja:Repaso': P('ronda', 1, 1, 'Repaso', 'Palabras de cada cual y las que nadie vio.'),
  'rank': P('ronda', 2, 1, 'Clasificación', 'Cómo va la fiesta entre ronda y ronda. No sale si juega una sola persona.'),
  'podium': P('ronda', 0, 2, 'Podio', 'Final de la fiesta: puntos, palabras y puesto de cada cual, y la corona de quien encadena victorias.'),
  'premios': P('ronda', 1, 2, 'Logros de la fiesta', 'Al salir del podio, solo si ha subido alguna medalla o hay premio: logros y chispas de la temporada.'),
  'regalo': P('ronda', 2, 2, 'Premio nuevo', 'Uno por cada premio ganado, encima de los logros o del resultado.'),
};
module.exports = { ZONAS, PANTALLAS };
