/* Datos de esta versión. «version» sube con cada publicación (ver android/build.gradle y publicar.sh).
   «servidor»: el de las salas y las cuentas (carpeta servidor/). Vacío, las salas van por js/sala.js y no hay copia en la nube.
   «tienda»: la ficha de Google Play. Al rellenarla, la web manda allí en vez de dar el APK y las apps instaladas con el APK ofrecen pasarse.
   «titular»: { nombre, correo } de quien responde del juego, para la página de privacidad.
   «anuncios»: { google: 'ca-pub-…' } enciende los de la web (js/anuncios.js). Vacío, no hay anuncios ni botones que los ofrezcan. */
VB.config = { version: 24, origen: 'https://kikejm.github.io/verbena/', servidor: '', tienda: '', titular: {}, anuncios: {} };
