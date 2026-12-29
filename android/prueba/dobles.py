"""Escribe los dobles mínimos de Android que necesita Novedades.java para ejecutarse en un ordenador."""
import os, sys
D = sys.argv[1]
F = {
 'android/content/Context': 'public abstract class Context { public void startActivity(Intent i) {} public abstract SharedPreferences getSharedPreferences(String s, int m); public abstract android.content.res.AssetManager getAssets(); public abstract android.content.pm.PackageManager getPackageManager(); public abstract String getPackageName(); }',
 'android/content/Intent': 'public class Intent { public String a; public Intent(String a, android.net.Uri u) { this.a = a; } public Intent(Context c, Class<?> k) {} }',
 'android/content/SharedPreferences': 'public interface SharedPreferences { int getInt(String k, int d); String getString(String k, String d); boolean getBoolean(String k, boolean d); Editor edit(); interface Editor { Editor putInt(String k, int v); Editor putString(String k, String v); Editor putBoolean(String k, boolean v); Editor remove(String k); void apply(); boolean commit(); } }',
 'android/content/res/AssetManager': 'public class AssetManager { final java.io.File d; public AssetManager(java.io.File d) { this.d = d; } public java.io.InputStream open(String r) throws java.io.IOException { return new java.io.FileInputStream(new java.io.File(d, r)); } }',
 'android/content/pm/PackageInfo': 'public class PackageInfo { public int versionCode = 2; public String versionName = "2.0"; }',
 'android/content/pm/PackageManager': 'public class PackageManager { public boolean permiso; public PackageInstaller pi = new PackageInstaller(); public PackageInfo getPackageInfo(String p, int f) { return new PackageInfo(); } public String getInstallerPackageName(String p) { return null; } public boolean canRequestPackageInstalls() { return permiso; } public PackageInstaller getPackageInstaller() { return pi; } }',
 'android/content/pm/PackageInstaller': 'public class PackageInstaller { public java.io.ByteArrayOutputStream escrito = new java.io.ByteArrayOutputStream(); public int entregas; public static class SessionParams { public static final int MODE_FULL_INSTALL = 1; public SessionParams(int m) {} public void setAppPackageName(String p) {} } public int createSession(SessionParams p) { return 1; } public Session openSession(int i) { return new Session(); } public class Session { public java.io.OutputStream openWrite(String n, long o, long l) { return escrito; } public void fsync(java.io.OutputStream o) {} public void commit(android.content.IntentSender s) { entregas++; } public void close() {} } }',
 'android/content/IntentSender': 'public class IntentSender {}',
 'android/app/PendingIntent': 'public class PendingIntent { public static final int FLAG_UPDATE_CURRENT = 1, FLAG_MUTABLE = 2; public static PendingIntent getBroadcast(android.content.Context c, int i, android.content.Intent n, int f) { return new PendingIntent(); } public android.content.IntentSender getIntentSender() { return new android.content.IntentSender(); } }',
 'android/net/Uri': 'public class Uri { public static Uri parse(String s) { return new Uri(); } }',
 'android/os/Build': 'public class Build { public static class VERSION { public static int SDK_INT = 34; } }',
 'android/provider/Settings': 'public class Settings { public static final String ACTION_MANAGE_UNKNOWN_APP_SOURCES = "permiso"; }',
 'es/verbena/juego/Instalado': 'class Instalado {}',
}
for k, v in F.items():
    p, _ = k.rsplit('/', 1); os.makedirs(f'{D}/{p}', exist_ok=True); open(f'{D}/{k}.java', 'w').write(f'package {p.replace("/", ".")};\n{v}\n')
