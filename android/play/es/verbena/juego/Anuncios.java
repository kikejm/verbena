package es.verbena.juego;

import android.os.Handler;
import android.os.Looper;

import com.google.android.libraries.ads.mobile.sdk.MobileAds;
import com.google.android.libraries.ads.mobile.sdk.common.AdLoadCallback;
import com.google.android.libraries.ads.mobile.sdk.common.AdRequest;
import com.google.android.libraries.ads.mobile.sdk.common.FullScreenContentError;
import com.google.android.libraries.ads.mobile.sdk.common.LoadAdError;
import com.google.android.libraries.ads.mobile.sdk.common.RequestConfiguration;
import com.google.android.libraries.ads.mobile.sdk.initialization.InitializationConfig;
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAd;
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAdEventCallback;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAd;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAdEventCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

/**
 * Anuncios de AdMob en la versión de Google Play. Cuándo salen lo decide el juego (js/anuncios.js); aquí se pide permiso, se tienen
 * dos listos (uno entre partidas y otro con premio) y se avisa al cerrarlos. AdMob contesta desde otro hilo: todo pasa por el principal.
 */
final class Anuncios {
    static final boolean HAY = true;
    private final Juego app;
    private final Handler hilo = new Handler(Looper.getMainLooper());
    private final ConsentInformation permiso;
    private boolean arrancado, pedido, ganado;
    private InterstitialAd corte;
    private RewardedAd premio;
    private volatile boolean hayCorte, hayPremio, conOpciones, viendo;
    /** Resultado que espera a que el juego vuelva a estar delante. */
    private Boolean fin;

    Anuncios(Juego a) {
        app = a;
        permiso = UserMessagingPlatform.getConsentInformation(a);
    }

    /** Al abrir: mira si hace falta permiso, sin enseñar nada. Si no hace falta o ya se dio, deja anuncios listos. */
    void prepara() {
        permiso.requestConsentInfoUpdate(app, new ConsentRequestParameters.Builder().build(), this::mira, e -> mira());
    }

    private void mira() {
        conOpciones = permiso.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
        if (permiso.canRequestAds()) arranca();
    }

    /** El juego avisa cuando la persona ya ha jugado unas partidas: es el momento de preguntar, una sola vez por sesión. */
    void pide() {
        hilo.post(() -> {
            if (pedido || arrancado || app.isFinishing()) return;
            pedido = true;
            UserMessagingPlatform.loadAndShowConsentFormIfRequired(app, e -> mira());
        });
    }

    private void arranca() {
        if (arrancado) return;
        arrancado = true;
        new Thread(() -> {
            RequestConfiguration r = new RequestConfiguration.Builder().setMaxAdContentRating(RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_PG).build();
            MobileAds.initialize(app.getApplicationContext(), new InitializationConfig.Builder(BuildConfig.ADMOB).setRequestConfiguration(r).build(), s -> {
            });
            hilo.post(() -> {
                cargaCorte(0);
                cargaPremio(0);
            });
        }, "anuncios").start();
    }

    /** Si no hay anuncio se vuelve a pedir, cada vez más tarde: 30 s, 1 min, 2 min… hasta media hora. */
    private static long espera(int n) {
        return Math.min(30000L << Math.min(n, 6), 1800000L);
    }

    private void cargaCorte(final int n) {
        InterstitialAd.load(new AdRequest.Builder(BuildConfig.CORTE).build(), new AdLoadCallback<InterstitialAd>() {
            @Override
            public void onAdLoaded(InterstitialAd a) {
                hilo.post(() -> {
                    corte = a;
                    hayCorte = true;
                });
            }

            @Override
            public void onAdFailedToLoad(LoadAdError e) {
                hilo.postDelayed(() -> cargaCorte(n + 1), espera(n));
            }
        });
    }

    private void cargaPremio(final int n) {
        RewardedAd.load(new AdRequest.Builder(BuildConfig.PREMIO).build(), new AdLoadCallback<RewardedAd>() {
            @Override
            public void onAdLoaded(RewardedAd a) {
                hilo.post(() -> {
                    premio = a;
                    hayPremio = true;
                });
            }

            @Override
            public void onAdFailedToLoad(LoadAdError e) {
                hilo.postDelayed(() -> cargaPremio(n + 1), espera(n));
            }
        });
    }

    boolean listo(String tipo) {
        return "premio".equals(tipo) ? hayPremio : hayCorte;
    }

    void abre(String tipo) {
        hilo.post(() -> {
            if (!listo(tipo)) {
                acaba(false);
                return;
            }
            viendo = true;
            if ("premio".equals(tipo)) {
                RewardedAd a = premio;
                premio = null;
                hayPremio = false;
                ganado = false;
                a.setAdEventCallback(new RewardedAdEventCallback() {
                    @Override
                    public void onAdDismissedFullScreenContent() {
                        hilo.post(() -> {
                            acaba(ganado);
                            cargaPremio(0);
                        });
                    }

                    @Override
                    public void onAdFailedToShowFullScreenContent(FullScreenContentError e) {
                        hilo.post(() -> {
                            acaba(false);
                            cargaPremio(0);
                        });
                    }
                });
                a.show(app, r -> hilo.post(() -> ganado = true));
            } else {
                InterstitialAd a = corte;
                corte = null;
                hayCorte = false;
                a.setAdEventCallback(new InterstitialAdEventCallback() {
                    @Override
                    public void onAdDismissedFullScreenContent() {
                        hilo.post(() -> {
                            acaba(true);
                            cargaCorte(0);
                        });
                    }

                    @Override
                    public void onAdFailedToShowFullScreenContent(FullScreenContentError e) {
                        hilo.post(() -> {
                            acaba(false);
                            cargaCorte(0);
                        });
                    }
                });
                a.show(app);
            }
        });
    }

    /** Con el juego detrás del anuncio, la página está parada: el resultado se entrega al volver. */
    private void acaba(boolean visto) {
        viendo = false;
        fin = visto;
        if (app.delante()) vuelve();
    }

    void vuelve() {
        if (fin == null) return;
        boolean v = fin;
        fin = null;
        app.js("window.VB&&VB.anuncios&&VB.anuncios.fin(" + v + ")");
    }

    boolean viendo() {
        return viendo;
    }

    /** En Europa hay que poder cambiar de idea: el juego enseña un botón en Ajustes. */
    boolean opciones() {
        return conOpciones;
    }

    void abreOpciones() {
        hilo.post(() -> UserMessagingPlatform.showPrivacyOptionsForm(app, e -> mira()));
    }
}
