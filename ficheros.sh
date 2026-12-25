#!/bin/bash
# Lista de ficheros que forman el juego (lo que viaja en la app, en la web y en cada actualización).
cd "$(dirname "$0")"; { echo index.html; echo licencias.txt; echo manifest.webmanifest; find css js img icons -type f ! -name '.*'; } | LC_ALL=C sort
