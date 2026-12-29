package es.verbena.juego;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Actualizaciones. El juego viaja dentro del APK y, cuando hay una versión más nueva en el origen, se descarga entera,
 * se comprueba su huella y se guarda aparte. La versión en uso no se toca hasta que la nueva está completa.
 */
final class Novedades {
    private final Juego app;
    private final SharedPreferences pref;
    private final File raiz;
    private int dentro, activa, lista;
    private String origen = "", notas = "";
    private JSONObject apk;
    private File carpeta;
    private volatile boolean ocupada;
    /** Viene de tocar la notificación: en cuanto esté lista la versión nueva, el juego la pone sin preguntar. */
    private volatile boolean quiere;
    private long ultima;

    Novedades(Juego a) {
        app = a;
        pref = a.getSharedPreferences("novedades", 0);
        raiz = new File(a.getFilesDir(), "juego");
        raiz.mkdirs();
        try {
            JSONObject o = new JSONObject(texto(a.getAssets().open("app.json")));
            dentro = o.getInt("version");
            origen = o.optString("origen", "");
        } catch (Exception e) {
            dentro = 0;
        }
        elige();
    }

    /** Usa la descargada si es más nueva que la del APK y no ha fallado al arrancar. */
    private void elige() {
        int v = pref.getInt("version", 0), pruebas = pref.getInt("pruebas", 0);
        File d = new File(raiz, String.valueOf(v));
        if (v > dentro && pruebas >= 2) {
            pref.edit().putInt("mala", v).remove("version").remove("pruebas").apply();
            v = 0;
        }
        if (v > dentro && new File(d, "index.html").isFile()) {
            activa = v;
            carpeta = d;
            if (!pref.getBoolean("buena", false)) pref.edit().putInt("pruebas", pruebas + 1).commit();
        } else {
            activa = dentro;
            carpeta = null;
        }
        lista = 0;
        File[] viejas = raiz.listFiles();
        if (viejas != null) for (File f : viejas) if (!f.getName().equals(String.valueOf(activa))) borra(f);
    }

    InputStream abre(String ruta) throws IOException {
        if (ruta.contains("..")) throw new FileNotFoundException(ruta);
        File d = carpeta;
        if (d != null) return new BufferedInputStream(new FileInputStream(new File(d, ruta)), 65536);
        return app.getAssets().open("juego/" + ruta);
    }

    void confirma() {
        if (carpeta != null) pref.edit().putBoolean("buena", true).remove("pruebas").apply();
    }

    String estado() {
        try {
            JSONObject o = new JSONObject();
            o.put("version", activa);
            o.put("app", app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName);
            o.put("lista", lista);
            o.put("apk", apk != null);
            o.put("notas", notas);
            o.put("origen", !origen.isEmpty());
            // Instalada desde Google Play: las versiones nuevas del APK llegan por allí.
            o.put("play", "com.android.vending".equals(app.getPackageManager().getInstallerPackageName(app.getPackageName())));
            o.put("ocupada", ocupada);
            o.put("ya", quiere && (lista > 0 || apk != null));
            return o.toString();
        } catch (Exception e) {
            return "{}";
        }
    }

    private void avisa(String que) {
        app.js("window.VB&&VB.app&&VB.app.aviso(" + JSONObject.quote(que) + ")");
    }

    void actualizaYa() {
        quiere = true;
        busca(false);
    }

    /** Para la notificación: qué hay más nuevo que lo guardado en el móvil y aún no se ha contado. No descarga ni cambia nada. */
    static JSONObject asoma(Context c) throws Exception {
        JSONObject d = new JSONObject(texto(c.getAssets().open("app.json")));
        SharedPreferences p = c.getSharedPreferences("novedades", 0);
        String origen = d.optString("origen", "");
        if (origen.isEmpty()) return null;
        JSONObject o = new JSONObject(texto(baja(origen, "version.json?t=" + System.currentTimeMillis()))), j = o.getJSONObject("juego"), a = o.optJSONObject("apk");
        int code = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode, v = j.getInt("version");
        String clave = null;
        if (v > Math.max(d.getInt("version"), p.getInt("version", 0)) && v != p.getInt("mala", -1) && j.optInt("minimo", 0) <= code) clave = "j" + v;
        else if (a != null && a.getInt("codigo") > code) clave = "a" + a.getInt("codigo");
        if (clave == null || clave.equals(p.getString("avisada", ""))) return null;
        return new JSONObject().put("clave", clave).put("notas", j.optString("notas", ""));
    }

    /** Mira en el origen como mucho una vez cada diez minutos, salvo que lo pida la persona. */
    void busca(final boolean pedida) {
        if (origen.isEmpty()) {
            if (pedida) avisa("sin-origen");
            return;
        }
        if (ocupada || (!pedida && !quiere && System.currentTimeMillis() - ultima < 600000L)) return;
        ocupada = true;
        ultima = System.currentTimeMillis();
        new Thread(new Runnable() {
            @Override
            public void run() {
                String r;
                try {
                    r = mira();
                } catch (Exception e) {
                    r = "error";
                }
                ocupada = false;
                boolean cuenta = pedida || quiere;
                if (r.equals("al-dia") || r.equals("error")) quiere = false;
                if (cuenta || r.equals("lista") || r.equals("apk")) avisa(r);
            }
        }, "novedades").start();
    }

    private String mira() throws Exception {
        JSONObject o = new JSONObject(texto(baja(origen, "version.json?t=" + System.currentTimeMillis())));
        JSONObject a = o.optJSONObject("apk");
        int code = app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionCode;
        apk = a != null && a.getInt("codigo") > code ? a : null;
        JSONObject j = o.getJSONObject("juego");
        int v = j.getInt("version");
        notas = j.optString("notas", "");
        if (v <= activa || v == pref.getInt("mala", -1) || j.optInt("minimo", 0) > code) return apk != null ? "apk" : "al-dia";
        if (lista == v) return "lista";
        File zip = new File(app.getCacheDir(), "juego.zip"), tmp = new File(raiz, v + ".tmp"), fin = new File(raiz, String.valueOf(v));
        guarda(j.getString("fichero"), zip, j.getString("sha256"));
        borra(tmp);
        borra(fin);
        abreZip(zip, tmp);
        zip.delete();
        if (!new File(tmp, "index.html").isFile() || !tmp.renameTo(fin)) throw new IOException("paquete incompleto");
        pref.edit().putInt("version", v).putBoolean("buena", false).remove("pruebas").commit();
        lista = v;
        return "lista";
    }

    /** Pasa ya a la versión descargada o, si lo nuevo es la propia app, abre el instalador del sistema. */
    void aplica() {
        quiere = false;
        if (lista > 0) {
            elige();
            app.recarga();
            return;
        }
        final JSONObject a = apk;
        if (a == null || ocupada) return;
        if (Build.VERSION.SDK_INT >= 26 && !app.getPackageManager().canRequestPackageInstalls()) {
            avisa("permiso");
            app.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + app.getPackageName())));
            return;
        }
        ocupada = true;
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File f = new File(app.getCacheDir(), "verbena.apk");
                    guarda(a.getString("fichero"), f, a.getString("sha256"));
                    instala(f);
                    f.delete();
                } catch (Exception e) {
                    avisa("error");
                }
                ocupada = false;
            }
        }, "instalador").start();
    }

    private void instala(File f) throws IOException {
        PackageInstaller pi = app.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(app.getPackageName());
        int id = pi.createSession(p);
        PackageInstaller.Session s = pi.openSession(id);
        OutputStream out = s.openWrite("verbena", 0, f.length());
        copia(new FileInputStream(f), out, null);
        s.fsync(out);
        out.close();
        int marca = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        s.commit(PendingIntent.getBroadcast(app, id, new Intent(app, Instalado.class), marca).getIntentSender());
        s.close();
    }

    // ---- red y ficheros ----

    private static InputStream baja(String origen, String ruta) throws IOException {
        URL u = new URL(new URL(origen), ruta);
        if (!"https".equals(u.getProtocol()) || !u.toString().startsWith(origen)) throw new IOException("origen no válido");
        HttpURLConnection c = (HttpURLConnection) u.openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("respuesta " + c.getResponseCode());
        return c.getInputStream();
    }

    private void guarda(String ruta, File f, String huella) throws Exception {
        MessageDigest m = MessageDigest.getInstance("SHA-256");
        FileOutputStream o = new FileOutputStream(f);
        copia(baja(origen, ruta), o, m);
        o.close();
        StringBuilder h = new StringBuilder();
        for (byte b : m.digest()) h.append(String.format("%02x", b));
        if (!h.toString().equalsIgnoreCase(huella)) {
            f.delete();
            throw new IOException("la huella no coincide");
        }
    }

    static void abreZip(File zip, File destino) throws IOException {
        String base = destino.getCanonicalPath() + File.separator;
        ZipInputStream z = new ZipInputStream(new BufferedInputStream(new FileInputStream(zip)));
        try {
            ZipEntry e;
            while ((e = z.getNextEntry()) != null) {
                File f = new File(destino, e.getName());
                if (!f.getCanonicalPath().startsWith(base)) throw new IOException("ruta no válida");
                if (e.isDirectory()) continue;
                f.getParentFile().mkdirs();
                FileOutputStream o = new FileOutputStream(f);
                byte[] b = new byte[65536];
                int n;
                while ((n = z.read(b)) > 0) o.write(b, 0, n);
                o.close();
            }
        } finally {
            z.close();
        }
    }

    private static void copia(InputStream in, OutputStream out, MessageDigest m) throws IOException {
        try {
            byte[] b = new byte[65536];
            int n;
            while ((n = in.read(b)) > 0) {
                out.write(b, 0, n);
                if (m != null) m.update(b, 0, n);
            }
        } finally {
            in.close();
        }
    }

    private static String texto(InputStream in) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        copia(in, o, null);
        return o.toString("UTF-8");
    }

    private static void borra(File f) {
        File[] h = f.listFiles();
        if (h != null) for (File x : h) borra(x);
        f.delete();
    }
}
