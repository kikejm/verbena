package es.verbena.juego;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/** Pantalla única: el juego a pantalla completa, servido desde el propio móvil. */
public class Juego extends Activity {
    /** Dominio reservado por Android para contenido local: da origen seguro sin salir a la red. */
    static final String CASA = "https://appassets.androidplatform.net/";
    private WebView web;
    private Novedades nov;
    private Anuncios anuncios;
    private boolean delante;
    private float arriba, abajo;
    private boolean volver;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        // En móvil, siempre en vertical; en tablet, como se sujete.
        setRequestedOrientation(getResources().getConfiguration().smallestScreenWidthDp >= 600 ? ActivityInfo.SCREEN_ORIENTATION_FULL_USER : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        nov = new Novedades(this);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = w.getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(p);
        }
        if (b == null) {
            invitado(getIntent());
            alReto(getIntent());
        }
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        anuncios = new Anuncios(this);
        monta();
        anuncios.prepara();
        if (b == null && getIntent().getBooleanExtra("actualiza", false)) nov.actualizaYa();
        else nov.busca(false);
        Aviso.programa(this);
        Reto.programa(this);
    }

    /** Se ha abierto tocando el recordatorio del reto del día. */
    private volatile boolean reto;

    private void alReto(Intent i) {
        if (i.getBooleanExtra("reto", false) && (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) reto = true;
    }

    /** Código de la sala a la que invita el enlace con el que se ha abierto el juego. */
    private volatile String sala = "";
    /** ID de quien comparte el enlace de amistad con el que se ha abierto el juego. */
    private volatile String amigo = "";

    private void invitado(Intent i) {
        android.net.Uri d = i.getData();
        if (d == null || !"verbena".equals(d.getScheme()) || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String c = d.getLastPathSegment();
        if (c == null) return;
        if ("amigo".equals(d.getHost())) {
            if (c.matches("[A-Z2-9]{8}")) amigo = c;
        } else if (c.matches("[A-Z]{4}")) sala = c;
    }

    /** Se ha tocado la notificación o un enlace de sala con el juego ya abierto. */
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        invitado(i);
        if (!sala.isEmpty() || !amigo.isEmpty()) js("window.VB&&VB.screens&&VB.screens.invitacion&&VB.screens.invitacion()");
        alReto(i);
        if (reto) js("window.VB&&VB.app&&VB.app.alReto&&VB.app.alReto()");
        if (i.getBooleanExtra("actualiza", false)) nov.actualizaYa();
    }

    @Override
    public void onRequestPermissionsResult(int n, String[] p, int[] r) {
        super.onRequestPermissionsResult(n, p, r);
        avisos();
    }

    private void avisos() {
        Aviso.programa(this);
        Reto.programa(this);
        js("window.VB&&VB.app&&VB.app.aviso('avisos')");
    }

    private void monta() {
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.addJavascriptInterface(new Puente(), "VerbenaApp");
        web.setWebViewClient(new Cliente());
        web.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
                float d = getResources().getDisplayMetrics().density;
                int a = 0, z = 0;
                if (Build.VERSION.SDK_INT >= 28 && i.getDisplayCutout() != null) {
                    a = i.getDisplayCutout().getSafeInsetTop();
                    z = i.getDisplayCutout().getSafeInsetBottom();
                }
                arriba = a / d;
                abajo = z / d;
                margenes();
                return i;
            }
        });
        setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(CASA + "index.html");
    }

    private void margenes() {
        js(String.format(Locale.US, "document.documentElement.style.setProperty('--t','%.1fpx');document.documentElement.style.setProperty('--b','%.1fpx');dispatchEvent(new Event('resize'))", arriba, abajo));
    }

    /** El juego está a la vista, sin un anuncio delante. */
    boolean delante() {
        return delante;
    }

    void js(final String codigo) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (web != null) web.evaluateJavascript(codigo, null);
            }
        });
    }

    void recarga() {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (web != null) web.loadUrl(CASA + "index.html");
            }
        });
    }

    private void pantallaCompleta() {
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (foco) pantallaCompleta();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.resumeTimers();
            js("window.VB&&VB.net&&VB.net.fondo&&VB.net.fondo(false)");
        }
        Aviso.delante = true;
        Aviso.retira(this);
        Reto.abierto(this);
        delante = true;
        anuncios.vuelve();
        if (volver) {
            volver = false;
            avisos();
        }
        nov.busca(false);
    }

    @Override
    protected void onPause() {
        Aviso.delante = false;
        delante = false;
        if (web != null) {
            js("window.VB&&VB.net&&VB.net.fondo&&VB.net.fondo(true)");
            web.onPause();
            // Para los relojes de todas las páginas de la app, también la del anuncio: con uno delante, no.
            if (!anuncios.viendo()) web.pauseTimers();
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.resumeTimers();
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** Desde Android 13 hay que pedirlo. Si ya se negó para siempre, o en Android anteriores, se abre la página de ajustes de la app. */
    private void pidePermiso(SharedPreferences p) {
        String q = "android.permission.POST_NOTIFICATIONS";
        if (Build.VERSION.SDK_INT >= 33 && (!p.getBoolean("pedido", false) || shouldShowRequestPermissionRationale(q))) {
            p.edit().putBoolean("pedido", true).apply();
            requestPermissions(new String[]{q}, Aviso.TAREA);
            return;
        }
        volver = true;
        try {
            startActivity(Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()) : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
        } catch (Exception e) {
            volver = false;
        }
    }

    /** El juego decide si «atrás» cierra una hoja o vuelve de pantalla; en la portada, la app se aparta. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("!!(window.VB&&VB.app&&VB.app.atras())", new android.webkit.ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) moveTaskToBack(true);
            }
        });
    }

    private final class Cliente extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString();
            if (!u.startsWith(CASA)) return null;
            String ruta = r.getUrl().getPath();
            ruta = ruta == null || ruta.length() < 2 ? "index.html" : ruta.substring(1);
            Map<String, String> h = new HashMap<String, String>();
            h.put("Cache-Control", "no-store");
            h.put("Access-Control-Allow-Origin", "*");
            try {
                InputStream in = nov.abre(ruta);
                return new WebResourceResponse(tipo(ruta), ruta.matches(".*\\.(html|js|css|json|webmanifest|svg)$") ? "utf-8" : null, 200, "OK", h, in);
            } catch (Exception e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "No encontrado", h, new ByteArrayInputStream(new byte[0]));
            }
        }

        /** Los enlaces de fuera se abren en el navegador, nunca dentro del juego. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (r.getUrl().toString().startsWith(CASA)) return false;
            if ("https".equals(r.getUrl().getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl()));
                } catch (Exception e) {
                    return true;
                }
            }
            return true;
        }

        @Override
        public void onPageFinished(WebView v, String u) {
            margenes();
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            ((ViewGroup) v.getParent()).removeView(v);
            v.destroy();
            web = null;
            monta();
            return true;
        }
    }

    static String tipo(String r) {
        String e = r.substring(r.lastIndexOf('.') + 1).toLowerCase(Locale.US);
        if (e.equals("html")) return "text/html";
        if (e.equals("js")) return "text/javascript";
        if (e.equals("css")) return "text/css";
        if (e.equals("json")) return "application/json";
        if (e.equals("webp")) return "image/webp";
        if (e.equals("png")) return "image/png";
        if (e.equals("svg")) return "image/svg+xml";
        if (e.equals("webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    /** Lo que el juego puede pedirle al móvil. */
    private final class Puente {
        @JavascriptInterface
        public String estado() {
            return nov.estado();
        }

        @JavascriptInterface
        public String salaPendiente() {
            String c = sala;
            sala = "";
            return c;
        }

        @JavascriptInterface
        public String amigoPendiente() {
            String c = amigo;
            amigo = "";
            return c;
        }

        /** El juego avisa de que ha arrancado bien; si no lo hace, se vuelve a la versión anterior. */
        @JavascriptInterface
        public void listo() {
            nov.confirma();
        }

        @JavascriptInterface
        public void buscar() {
            nov.busca(true);
        }

        @JavascriptInterface
        public void aplicar() {
            nov.aplica();
        }

        /** Notificaciones, todas o ninguna: «si», «no» (apagada en el juego) o «falta» (Android no la deja pasar). */
        @JavascriptInterface
        public String avisosEstado() {
            if (!getSharedPreferences("novedades", 0).getBoolean("avisar", true)) return "no";
            return Aviso.permitido(Juego.this) ? "si" : "falta";
        }

        /** Textos de la notificación en el idioma del juego. */
        @JavascriptInterface
        public void textosAviso(String titulo, String texto, String canal, boolean es) {
            getSharedPreferences("novedades", 0).edit().putString("titulo", titulo).putString("texto", texto).putString("canal", canal).putBoolean("en_es", es).apply();
        }

        @JavascriptInterface
        public void avisar(final boolean si) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    SharedPreferences p = getSharedPreferences("novedades", 0);
                    p.edit().putBoolean("avisar", si).apply();
                    if (!si || Aviso.permitido(Juego.this)) avisos();
                    else pidePermiso(p);
                }
            });
        }

        /** Último día jugado, racha y textos en el idioma del juego. Con el de hoy hecho, el aviso que hubiera se quita. */
        @JavascriptInterface
        public void retoDatos(String json) {
            try {
                org.json.JSONObject o = new org.json.JSONObject(json), t = o.getJSONObject("textos");
                SharedPreferences.Editor e = getSharedPreferences("reto", 0).edit().putString("jugado", o.getString("jugado")).putInt("racha", o.getInt("racha"));
                for (String k : new String[]{"manana", "noche", "racha"}) e.putString("t_" + k, t.getJSONArray(k).getString(0)).putString("x_" + k, t.getJSONArray(k).getString(1));
                e.apply();
                Reto.retira(Juego.this);
            } catch (org.json.JSONException e) {
                android.util.Log.w("Verbena", "reto", e);
            }
        }

        /** Se ha entrado tocando el recordatorio; se contesta una sola vez. */
        @JavascriptInterface
        public boolean retoPendiente() {
            boolean r = reto;
            reto = false;
            return r;
        }

        /** «letra», «palabra», «larga», «fuerte» o un dibujo en milisegundos «vibra,calla,vibra…». El «no» está en el juego (Ajustes). */
        @JavascriptInterface
        public void vibra(String que) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            AudioAttributes uso = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).build();
            if (que.indexOf(',') >= 0) {
                String[] p = que.split(",");
                long[] t = new long[p.length + 1];
                for (int i = 0; i < p.length; i++) t[i + 1] = Long.parseLong(p[i]);
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(t, -1), uso);
                else v.vibrate(t, -1, uso);
                return;
            }
            boolean letra = que.equals("letra"), palabra = que.equals("palabra");
            if (Build.VERSION.SDK_INT >= 29) {
                // Efectos que cada fabricante afina para su motor: secos, sin zumbido.
                int e = letra ? VibrationEffect.EFFECT_TICK : palabra ? VibrationEffect.EFFECT_CLICK : que.equals("larga") ? VibrationEffect.EFFECT_DOUBLE_CLICK : VibrationEffect.EFFECT_HEAVY_CLICK;
                v.vibrate(VibrationEffect.createPredefined(e), uso);
                return;
            }
            long ms = letra ? 14 : palabra ? 35 : 60;
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE), uso);
            else v.vibrate(ms, uso);
        }

        @JavascriptInterface
        public boolean anunciosHay() {
            return Anuncios.HAY;
        }

        /** Pregunta por el uso de datos, si hace falta, y empieza a tener anuncios listos. */
        @JavascriptInterface
        public void anunciosPide() {
            anuncios.pide();
        }

        /** «corte», entre partidas, o «premio». */
        @JavascriptInterface
        public boolean anuncioListo(String tipo) {
            return anuncios.listo(tipo);
        }

        /** Al cerrarse, el juego recibe VB.anuncios.fin(visto). */
        @JavascriptInterface
        public void anuncio(String tipo, String sitio) {
            anuncios.abre(tipo);
        }

        @JavascriptInterface
        public boolean anunciosOpciones() {
            return anuncios.opciones();
        }

        @JavascriptInterface
        public void anunciosAbreOpciones() {
            anuncios.abreOpciones();
        }

        @JavascriptInterface
        public void despierto(final boolean si) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (si) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            });
        }

        @JavascriptInterface
        public void compartir(String texto) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, texto);
            startActivity(Intent.createChooser(i, null));
        }
    }
}
