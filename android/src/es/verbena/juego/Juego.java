package es.verbena.juego;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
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
    private float arriba, abajo;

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
        monta();
        nov.busca(false);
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
        }
        nov.busca(false);
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.onPause();
            web.pauseTimers();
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
