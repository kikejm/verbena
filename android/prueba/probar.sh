#!/bin/bash
# Prueba el actualizador sin móvil: descarga, huella, paquetes malos, vuelta atrás y entrega del APK. ANDROID_JAR solo aporta org.json.
set -euo pipefail
cd "$(dirname "$0")"; S=salida; rm -rf $S; mkdir -p $S/src $S/c; python3 dobles.py $S/src
keytool -genkeypair -alias red -keyalg RSA -keysize 2048 -dname CN=localhost -ext SAN=dns:localhost -validity 30 -storetype PKCS12 -keystore $S/red.p12 -storepass pruebas 2>/dev/null
mkdir -p $S/json && (cd $S/json && unzip -qo "${ANDROID_JAR:?}" 'org/json/*')
javac -nowarn -encoding UTF-8 -cp $S/json -d $S/c $(find $S/src -name '*.java') Juego.java ../src/es/verbena/juego/Novedades.java
java -cp $S/c:$S/json es.verbena.juego.Juego $S/red.p12
javac -encoding UTF-8 -d $S/c TurnoPrueba.java ../src/es/verbena/juego/Turno.java && java -cp $S/c es.verbena.juego.TurnoPrueba
