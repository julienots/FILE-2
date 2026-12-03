package studio.superessence.gloupi;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Gloupi : le jeu tourne dans une WebView, en plein écran et en portrait.
 * Les fichiers du jeu sont servis depuis l'APK (assets/www) sous une adresse https
 * locale, pour que les modules JavaScript et le stockage local fonctionnent hors ligne.
 */
public class MainActivity extends Activity {
    private static final String ORIGINE = "https://gloupi.local/";
    private WebView vue;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        autoriserEncoche();

        vue = new WebView(this);
        vue.setBackgroundColor(0xFF000000);
        WebSettings s = vue.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false);
        vue.setVerticalScrollBarEnabled(false);
        vue.setHorizontalScrollBarEnabled(false);
        vue.setWebChromeClient(new WebChromeClient());
        vue.setWebViewClient(new Client());
        setContentView(vue);
        immersif();
        vue.loadUrl(ORIGINE + "index.html");
    }

    // Affichage sous l'encoche (Android 9+), via réflexion pour rester compatible.
    private void autoriserEncoche() {
        if (Build.VERSION.SDK_INT < 28) return;
        try {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.getClass().getField("layoutInDisplayCutoutMode").setInt(p, 1);
            getWindow().setAttributes(p);
        } catch (Exception ignore) {
            // Non disponible : l'interface utilise déjà les zones sûres.
        }
    }

    private void immersif() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersif();
    }

    @Override
    protected void onPause() {
        // Le jeu se met en pause et coupe le son (événement « visibilitychange »).
        vue.onPause();
        vue.pauseTimers();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        vue.resumeTimers();
        vue.onResume();
        immersif();
    }

    @Override
    protected void onDestroy() {
        if (vue != null) {
            vue.destroy();
            vue = null;
        }
        super.onDestroy();
    }

    // Retour : ferme le menu ouvert ou met le jeu en pause ; quitte seulement depuis le menu principal.
    @Override
    public void onBackPressed() {
        String url = vue.getUrl();
        if (url != null && !url.contains("index.html") && vue.canGoBack()) {
            vue.goBack();
            return;
        }
        vue.evaluateJavascript("(window.__retour && window.__retour()) ? '1' : '0'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (v == null || !v.contains("1")) finish();
            }
        });
    }

    private static final Map<String, String> TYPES = new HashMap<String, String>();
    static {
        TYPES.put("html", "text/html");
        TYPES.put("js", "text/javascript");
        TYPES.put("css", "text/css");
        TYPES.put("png", "image/png");
        TYPES.put("svg", "image/svg+xml");
        TYPES.put("woff2", "font/woff2");
        TYPES.put("webmanifest", "application/manifest+json");
        TYPES.put("json", "application/json");
        TYPES.put("txt", "text/plain");
    }

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, String url) {
            return !url.startsWith(ORIGINE); // aucune navigation vers l'extérieur
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, String url) {
            if (!url.startsWith(ORIGINE)) return null;
            String chemin = url.substring(ORIGINE.length());
            int q = chemin.indexOf('?');
            if (q >= 0) chemin = chemin.substring(0, q);
            int h = chemin.indexOf('#');
            if (h >= 0) chemin = chemin.substring(0, h);
            if (chemin.isEmpty()) chemin = "index.html";
            String ext = chemin.contains(".") ? chemin.substring(chemin.lastIndexOf('.') + 1) : "";
            String type = TYPES.containsKey(ext) ? TYPES.get(ext) : "application/octet-stream";
            String encodage = type.startsWith("text/") || type.endsWith("json") || type.endsWith("xml") ? "utf-8" : null;
            Map<String, String> entetes = new HashMap<String, String>();
            entetes.put("Access-Control-Allow-Origin", "*");
            entetes.put("Cache-Control", "no-cache");
            try {
                InputStream flux = getAssets().open("www/" + chemin);
                return new WebResourceResponse(type, encodage, 200, "OK", entetes, flux);
            } catch (Exception e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", entetes, new ByteArrayInputStream(new byte[0]));
            }
        }
    }
}
