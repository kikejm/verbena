package es.verbena.juego;

import android.content.*;
import android.content.pm.PackageManager;
import android.content.res.AssetManager;

import com.sun.net.httpserver.*;

import org.json.JSONObject;

import java.io.*;
import java.net.InetSocketAddress;
import java.nio.file.Files;
import java.security.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.*;

import javax.net.ssl.*;

/** Doble de la app y pruebas del actualizador de verdad (Novedades.java) contra un servidor HTTPS local. */
public class Juego extends Context {
    static File casa; static Map<String, Object> memoria = new ConcurrentHashMap<>(); static Map<String, byte[]> red = new ConcurrentHashMap<>();
    final List<String> avisos = new CopyOnWriteArrayList<>(); final List<String> abiertas = new ArrayList<>(); final PackageManager pm = new PackageManager(); int recargas; Novedades n = new Novedades(this);

    public SharedPreferences getSharedPreferences(String s, int m) {
        return new SharedPreferences() {
            public int getInt(String k, int d) { return (Integer) memoria.getOrDefault(k, d); }
            public String getString(String k, String d) { return (String) memoria.getOrDefault(k, d); }
            public boolean getBoolean(String k, boolean d) { return (Boolean) memoria.getOrDefault(k, d); }
            public Editor edit() { return new Editor() {
                public Editor putString(String k, String v) { memoria.put(k, v); return this; }
                public Editor putInt(String k, int v) { memoria.put(k, v); return this; } public Editor putBoolean(String k, boolean v) { memoria.put(k, v); return this; }
                public Editor remove(String k) { memoria.remove(k); return this; } public void apply() {} public boolean commit() { return true; } }; }
        };
    }
    File dir(String s) { File f = new File(casa, s); f.mkdirs(); return f; }
    File getFilesDir() { return dir("files"); } File getCacheDir() { return dir("cache"); } public AssetManager getAssets() { return new AssetManager(dir("assets")); }
    public PackageManager getPackageManager() { return pm; } public String getPackageName() { return "es.verbena.juego"; } void js(String s) { avisos.add(s); } void recarga() { recargas++; }
    @Override public void startActivity(Intent i) { abiertas.add(i.a); }

    // ---- ayudas ----
    static int van;
    static void ok(String que, boolean b) { if (!b) throw new AssertionError(que); van++; }
    String lee(String r) throws IOException { try (InputStream in = n.abre(r)) { return new String(in.readAllBytes(), "UTF-8"); } }
    JSONObject e() throws Exception { return new JSONObject(n.estado()); }
    Juego espera() throws Exception { long t = System.currentTimeMillis() + 15000; Thread.sleep(20); while (e().getBoolean("ocupada")) { ok("no acaba", System.currentTimeMillis() < t); Thread.sleep(10); } Thread.sleep(20); return this; }
    static Juego abre() throws Exception { Juego j = new Juego(); j.n.busca(false); return j.espera(); }
    Juego busca() throws Exception { n.busca(true); return espera(); }
    boolean dijo(String s) { return !avisos.isEmpty() && avisos.get(avisos.size() - 1).contains('"' + s + '"'); }
    static void limpia() throws Exception { memoria.clear(); red.clear(); casa = Files.createTempDirectory("verbena").toFile(); File a = new File(casa, "assets/juego"); a.mkdirs(); Files.writeString(new File(a, "index.html").toPath(), "v2"); Files.writeString(new File(a, "../app.json").toPath(), "{\"version\":2,\"origen\":\"https://localhost:8743/juego/\"}"); }
    static byte[] zip(String... f) throws IOException { ByteArrayOutputStream o = new ByteArrayOutputStream(); ZipOutputStream z = new ZipOutputStream(o); for (int i = 0; i < f.length; i += 2) { z.putNextEntry(new ZipEntry(f[i])); z.write(f[i + 1].getBytes("UTF-8")); z.closeEntry(); } z.close(); return o.toByteArray(); }
    static String sha(byte[] b) throws Exception { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); }
    static void publica(int v, byte[] z, String huella, int minimo, int apk, byte[] a) throws Exception { red.put("juego-" + v + ".zip", z); if (a != null) red.put("verbena.apk", a); red.put("version.json", ("{\"juego\":{\"version\":" + v + ",\"fichero\":\"juego-" + v + ".zip\",\"sha256\":\"" + huella + "\",\"minimo\":" + minimo + ",\"notas\":\"ñ\"}" + (a != null ? ",\"apk\":{\"codigo\":" + apk + ",\"fichero\":\"verbena.apk\",\"sha256\":\"" + sha(a) + "\"}" : "") + "}").getBytes("UTF-8")); }

    public static void main(String[] args) throws Exception {
        KeyStore k = KeyStore.getInstance("PKCS12"); try (InputStream in = new FileInputStream(args[0])) { k.load(in, "pruebas".toCharArray()); }
        KeyManagerFactory km = KeyManagerFactory.getInstance("SunX509"); km.init(k, "pruebas".toCharArray()); TrustManagerFactory tm = TrustManagerFactory.getInstance("PKIX"); KeyStore t = KeyStore.getInstance("PKCS12"); t.load(null); t.setCertificateEntry("red", k.getCertificate("red")); tm.init(t);
        SSLContext c = SSLContext.getInstance("TLS"); c.init(km.getKeyManagers(), tm.getTrustManagers(), null); HttpsURLConnection.setDefaultSSLSocketFactory(c.getSocketFactory());
        HttpsServer srv = HttpsServer.create(new InetSocketAddress("localhost", 8743), 0); srv.setHttpsConfigurator(new HttpsConfigurator(c)); int[] pide = {0};
        srv.createContext("/", x -> { pide[0]++; byte[] b = red.get(x.getRequestURI().getPath().replaceFirst("^/juego/", "")); if (b == null) x.sendResponseHeaders(404, -1); else { x.sendResponseHeaders(200, b.length); x.getResponseBody().write(b); } x.close(); }); srv.start();

        limpia(); Juego j = abre();
        ok("sin red arranca la del APK", j.lee("index.html").equals("v2") && j.e().getInt("version") == 2 && j.avisos.isEmpty());
        try { j.lee("a/../../app.json"); ok("ruta con ..", false); } catch (FileNotFoundException e) { ok("", true); }

        byte[] z = zip("index.html", "v3", "js/a.js", "1"); publica(3, z, sha(z), 0, 0, null); j = abre();
        ok("avisa y no cambia sola", j.dijo("lista") && j.e().getInt("lista") == 3 && j.e().getString("notas").equals("ñ") && j.lee("index.html").equals("v2"));
        j.n.aplica(); ok("aplica al pulsar", j.recargas == 1 && j.lee("index.html").equals("v3") && j.lee("js/a.js").equals("1") && j.e().getInt("version") == 3);
        j = abre(); ok("segunda oportunidad", j.e().getInt("version") == 3);
        j = abre(); ok("si nunca confirma, vuelve a la del APK y no la baja otra vez", j.e().getInt("version") == 2 && j.e().getInt("lista") == 0 && j.lee("index.html").equals("v2"));
        z = zip("index.html", "v4"); publica(4, z, sha(z), 0, 0, null); j = abre(); j.n.aplica(); j.n.confirma(); red.clear();
        for (int i = 0; i < 5; i++) { j = abre(); ok("confirmada, se queda sin red", j.e().getInt("version") == 4 && j.lee("index.html").equals("v4")); }
        ok("solo guarda la que usa", j.dir("files/juego").list().length == 1);
        z = zip("index.html", "v5"); publica(5, z, sha(z), 0, 0, null); j = abre(); ok("de la 4 a la 5", j.e().getInt("lista") == 5 && j.lee("index.html").equals("v4")); j = abre(); ok("si no pulsa, entra al abrir otra vez", j.lee("index.html").equals("v5"));

        limpia(); z = zip("index.html", "v3"); publica(3, z, sha(zip("index.html", "otro")), 0, 0, null); j = abre().busca(); ok("huella falsa", j.dijo("error") && j.e().getInt("lista") == 0);
        z = zip("index.html", "v3", "../../fuera.txt", "x"); publica(3, z, sha(z), 0, 0, null); j.busca(); ok("zip que se sale", j.dijo("error") && !new File(casa, "fuera.txt").exists() && !new File(casa, "files/fuera.txt").exists());
        z = zip("otra.html", "v3"); publica(3, z, sha(z), 0, 0, null); j.busca(); ok("zip sin portada", j.dijo("error"));
        z = zip("index.html", "v3"); publica(3, z, sha(z), 9, 0, null); j.busca(); ok("pide una app más nueva", j.dijo("al-dia") && j.lee("index.html").equals("v2"));
        j = abre(); ok("tras los fallos sigue la del APK", j.lee("index.html").equals("v2")); int antes = pide[0]; j.n.busca(false); j.espera(); ok("no pregunta cada vez", pide[0] == antes);

        limpia(); byte[] a = "apk nuevo".getBytes(); z = zip("index.html", "v2"); publica(2, z, sha(z), 0, 3, a); j = abre(); ok("app nueva", j.dijo("apk") && j.e().getBoolean("apk"));
        j.n.aplica(); ok("pide permiso", j.abiertas.contains("permiso") && j.pm.pi.entregas == 0); j.pm.permiso = true; j.n.aplica(); j.espera(); ok("entrega el APK entero al instalador", j.pm.pi.entregas == 1 && Arrays.equals(j.pm.pi.escrito.toByteArray(), a));
        red.put("verbena.apk", "manipulado".getBytes()); j.n.aplica(); j.espera(); ok("APK manipulado no se instala", j.pm.pi.entregas == 1 && j.dijo("error"));

        // Notificación con la app cerrada: asoma() dice qué hay de nuevo sin descargar ni cambiar nada
        limpia(); z = zip("index.html", "v2"); publica(2, z, sha(z), 0, 2, a); j = new Juego(); ok("al día, no notifica", Novedades.asoma(j) == null);
        z = zip("index.html", "v3"); publica(3, z, sha(z), 0, 0, null); JSONObject s = Novedades.asoma(j); ok("notifica la 3 con sus notas", s.getString("clave").equals("j3") && s.getString("notas").equals("ñ"));
        ok("asomarse no descarga ni toca nada", j.dir("files/juego").list().length == 0 && !memoria.containsKey("version") && j.lee("index.html").equals("v2"));
        memoria.put("avisada", "j3"); ok("una sola vez por versión", Novedades.asoma(j) == null);
        z = zip("index.html", "v4"); publica(4, z, sha(z), 0, 0, null); ok("la siguiente sí", Novedades.asoma(j).getString("clave").equals("j4")); memoria.put("mala", 4); ok("la que falló al arrancar, no", Novedades.asoma(j) == null); memoria.remove("mala");
        publica(4, z, sha(z), 9, 0, null); ok("si pide una app más nueva y no la hay, no", Novedades.asoma(j) == null); publica(4, z, sha(z), 9, 3, a); ok("si la app nueva está, avisa de la app", Novedades.asoma(j).getString("clave").equals("a3"));
        publica(4, z, sha(z), 0, 0, null); j = new Juego(); j.n.actualizaYa(); j.espera(); ok("al tocarla se descarga y pide ponerse sola", j.dijo("lista") && j.e().getBoolean("ya")); j.n.aplica(); ok("y se pone", j.lee("index.html").equals("v4") && !j.e().getBoolean("ya")); ok("ya instalada, no notifica", Novedades.asoma(j) == null);
        j = new Juego(); j.n.actualizaYa(); j.espera(); ok("tocada estando al día, no hace nada raro", j.dijo("al-dia") && !j.e().getBoolean("ya"));
        red.clear(); try { Novedades.asoma(j); ok("sin red", false); } catch (IOException e) { ok("", true); } j = new Juego(); j.n.actualizaYa(); j.espera(); ok("sin red lo dice y no se queda pendiente", j.dijo("error") && !j.e().getBoolean("ya"));
        srv.stop(0); System.out.println("PASA, " + van + " comprobaciones"); System.exit(0);
    }
}
