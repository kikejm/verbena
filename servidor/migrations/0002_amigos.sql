-- Amigos. El ID es lo único de una cuenta que se comparte: el identificador interno no sale nunca.
CREATE TABLE perfiles (
  jugador TEXT PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  visto INTEGER NOT NULL
) WITHOUT ROWID;

-- estado 0: «de» ha pedido amistad a «para». estado 1: amigos; se guarda una fila en cada sentido.
CREATE TABLE amistades (
  de TEXT NOT NULL,
  para TEXT NOT NULL,
  estado INTEGER NOT NULL,
  creada INTEGER NOT NULL,
  PRIMARY KEY (de, para)
) WITHOUT ROWID;
CREATE INDEX amistades_para ON amistades (para);

-- Invitaciones a una sala. Duran unos minutos y se entregan una vez.
CREATE TABLE invitaciones (
  para TEXT NOT NULL,
  de TEXT NOT NULL,
  sala TEXT NOT NULL,
  creada INTEGER NOT NULL,
  PRIMARY KEY (para, de)
) WITHOUT ROWID;
