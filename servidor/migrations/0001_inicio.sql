-- Cuentas de invitado: no hay correo ni contraseña, solo un identificador al azar.
CREATE TABLE jugadores (
  id TEXT PRIMARY KEY,
  creado INTEGER NOT NULL,
  visto INTEGER NOT NULL,
  idioma TEXT NOT NULL DEFAULT 'es'
) WITHOUT ROWID;

-- Cada móvil de una cuenta tiene su llave. Aquí solo se guarda su huella, nunca la llave.
CREATE TABLE llaves (
  huella TEXT PRIMARY KEY,
  jugador TEXT NOT NULL,
  creada INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX llaves_jugador ON llaves (jugador);

-- El progreso (camino, logros, premios, temporada), tal como lo guarda el juego. rev evita que un móvil pise a otro.
CREATE TABLE progreso (
  jugador TEXT PRIMARY KEY,
  rev INTEGER NOT NULL,
  datos TEXT NOT NULL,
  cambiado INTEGER NOT NULL
) WITHOUT ROWID;

-- Códigos de un solo uso para llevar la cuenta a otro móvil.
CREATE TABLE traspasos (
  codigo TEXT PRIMARY KEY,
  jugador TEXT NOT NULL,
  caduca INTEGER NOT NULL
) WITHOUT ROWID;

-- Partidas en línea terminadas, con lo que contó el árbitro.
CREATE TABLE partidas (
  id TEXT PRIMARY KEY,
  fin INTEGER NOT NULL,
  idioma TEXT NOT NULL,
  rapida INTEGER NOT NULL,
  rondas INTEGER NOT NULL,
  segundos INTEGER NOT NULL,
  gente INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE resultados (
  partida TEXT NOT NULL,
  silla INTEGER NOT NULL,
  jugador TEXT,
  puntos INTEGER NOT NULL,
  palabras INTEGER NOT NULL,
  puesto INTEGER NOT NULL,
  PRIMARY KEY (partida, silla)
) WITHOUT ROWID;
-- Para desligar los resultados de una cuenta que se borra sin leer la tabla entera.
CREATE INDEX resultados_jugador ON resultados (jugador) WHERE jugador IS NOT NULL;
