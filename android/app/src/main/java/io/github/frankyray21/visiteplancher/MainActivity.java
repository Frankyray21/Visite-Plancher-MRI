package io.github.frankyray21.visiteplancher;

import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Visite plancher MRI, hors ligne.
 * La WebView ouvre la visite à son adresse habituelle (GitHub Pages) ; chaque requête est servie depuis assets/web/<hôte>/<chemin>
 * (fichiers préparés par android/preparer-actifs.mjs). La page, three.js, les polices, la vidéo et l'app Procédures de la tablette
 * sont donc tous dans l'APK : aucun réseau n'est nécessaire. Une adresse absente de l'APK passe au réseau (s'il y en a).
 */
public class MainActivity extends Activity {
    private static final String TAG = "VisiteAPK";
    static final String DEPART = "https://frankyray21.github.io/Visite-Plancher-MRI/index.html";

    private WebView web;
    private FrameLayout racine;
    private View vuePleinEcran;
    private WebChromeClient.CustomViewCallback finPleinEcran;
    private final Map<String, String[]> index = new HashMap<>(); // clé -> [type MIME, octets]
    private AssetManager actifs;
    private WebChromeClient chrome;
    private final Partie partie = new Partie();
    private boolean devant, arrete; // devant : app à l'écran ; arrete : moteur d'affichage arrêté, pas encore dit à la personne

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        actifs = getAssets();
        chargeIndex();

        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }

        racine = new FrameLayout(this);
        racine.setBackgroundColor(Color.rgb(0x14, 0x17, 0x1a));
        setContentView(racine);
        // Le service worker de l'app Procédures (dans la tablette) passe aussi par l'APK.
        if (Build.VERSION.SDK_INT >= 24) {
            ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebResourceRequest r) {
                    return sert(r.getUrl(), r.getRequestHeaders());
                }
            });
        }
        partie.reprend(etat);
        ouvreWeb();
        pleinEcran();
        if (etat == null || web.restoreState(etat) == null) web.loadUrl(DEPART); // état sans page : départ normal, pas un écran vide
    }

    /** Une WebView neuve dans l'écran : au départ, puis chaque fois que la précédente a perdu son moteur d'affichage. */
    @SuppressLint("SetJavaScriptEnabled")
    private void ouvreWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0x14, 0x17, 0x1a));
        racine.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.addJavascriptInterface(partie, "VisitePartie");

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return sert(r.getUrl(), r.getRequestHeaders());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame()) return false;
                Uri u = r.getUrl();
                if (trouve(u) != null) return false;                 // page de l'APK : reste dans l'app
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { Log.w(TAG, "aucune app pour " + u); }
                return true;                                          // autre site (crédits, sources) : navigateur de l'appareil
            }

            // Android 8 et plus : la 3D prend beaucoup de mémoire, Android peut tuer le moteur d'affichage. Sans réponse ici, il fermait l'app d'un coup,
            // sans un mot, et tout ce qui était rempli était perdu.
            @TargetApi(26)
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                Log.e(TAG, "moteur d'affichage arrêté : " + (d.didCrash() ? "plantage" : "mémoire"));
                if (v == web) { remplaceWeb(); arrete = true; if (devant) ditArret(); }
                return true;
            }
        });
        chrome = new WebChromeClient() {
            @Override
            public void onShowCustomView(View vue, CustomViewCallback fin) {
                if (vuePleinEcran != null) { fin.onCustomViewHidden(); return; }
                vuePleinEcran = vue; finPleinEcran = fin;
                racine.addView(vue, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
                web.setVisibility(View.GONE);
                pleinEcran();
            }

            @Override
            public void onHideCustomView() {
                if (vuePleinEcran == null) return;
                racine.removeView(vuePleinEcran);
                vuePleinEcran = null;
                web.setVisibility(View.VISIBLE);
                if (finPleinEcran != null) finPleinEcran.onCustomViewHidden();
                finPleinEcran = null;
                pleinEcran();
            }
        };
        web.setWebChromeClient(chrome);
    }

    // ---- moteur d'affichage arrêté

    /** La WebView sans moteur ne sert plus à rien (Android l'exige) : on la retire, avec la vidéo plein écran s'il y en a une. */
    private void remplaceWeb() {
        if (vuePleinEcran != null) { racine.removeView(vuePleinEcran); vuePleinEcran = null; finPleinEcran = null; }
        racine.removeView(web);
        web.destroy();
        ouvreWeb();
    }

    /** On le dit, et la personne rouvre elle-même : si la mémoire manque encore, l'app ne tourne pas en rond. */
    private void ditArret() {
        arrete = false;
        new AlertDialog.Builder(this)
                .setTitle("L'affichage 3D s'est arrêté")
                .setMessage("L'appareil manque de mémoire. Ferme les autres applications, puis rouvre la visite. Ce que tu as rempli est gardé.")
                .setCancelable(false)
                .setPositiveButton("Rouvrir la visite", (boite, choix) -> { web.loadUrl(DEPART); pleinEcran(); })
                .show();
    }

    /**
     * La partie en cours (carte, fiche, ronde…), écrite et relue par la page (inter_garde_partie.js). Le sessionStorage disparaît avec la WebView ;
     * ici elle survit au moteur d'affichage tué et à l'app mise de côté par Android. Rien sur le disque : fermer l'app efface tout.
     */
    static final class Partie {
        private static final int MAX = 200000; // caractères : l'état d'une activité a une taille limitée
        private final Map<String, String> m = new ConcurrentHashMap<>();

        @JavascriptInterface
        public String lit(String cle) { return cle == null ? null : m.get(cle); }

        @JavascriptInterface
        public void garde(String cle, String valeur) { if (cle == null) return; if (valeur == null) m.remove(cle); else m.put(cle, valeur); }

        void range(Bundle etat) { int n = 0; for (String v : m.values()) n += v.length(); if (n < MAX) etat.putSerializable("partie", new HashMap<>(m)); }

        void reprend(Bundle etat) {
            Object o = etat == null ? null : etat.getSerializable("partie");
            if (o instanceof Map) for (Map.Entry<?, ?> e : ((Map<?, ?>) o).entrySet()) garde(String.valueOf(e.getKey()), String.valueOf(e.getValue()));
        }
    }

    // ---- fichiers de l'APK

    private void chargeIndex() {
        try (InputStream in = actifs.open("web/_index.json")) {
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            byte[] t = new byte[65536];
            int n;
            while ((n = in.read(t)) > 0) b.write(t, 0, n);
            JSONObject o = new JSONObject(b.toString("UTF-8"));
            JSONArray noms = o.names();
            for (int i = 0; noms != null && i < noms.length(); i++) {
                String k = noms.getString(i);
                JSONArray v = o.getJSONArray(k);
                index.put(k, new String[]{v.getString(0), String.valueOf(v.getLong(1))});
            }
            Log.i(TAG, index.size() + " fichiers dans l'APK");
        } catch (Exception e) {
            Log.e(TAG, "index des fichiers illisible", e);
        }
    }

    /** Clé de rangement (même règle que cle() dans preparer-actifs.mjs). */
    private String trouve(Uri u) {
        if (u == null || u.getHost() == null || !"https".equals(u.getScheme())) return null;
        String p = u.getPath();
        if (p == null || p.isEmpty()) p = "/";
        if (p.endsWith("/")) p += "index.html";
        String base = u.getHost() + p;
        String q = u.getEncodedQuery();
        if (q != null && !q.isEmpty()) {
            String k = base + "~" + md5(q).substring(0, 12);
            if (index.containsKey(k)) return k;
        }
        if (index.containsKey(base)) return base;
        if (!p.endsWith("index.html") && index.containsKey(base + "/index.html")) return base + "/index.html"; // dossier sans « / »
        return null;
    }

    private WebResourceResponse sert(Uri u, Map<String, String> entetes) {
        String k = trouve(u);
        if (k == null) {
            if (u != null && u.getScheme() != null && u.getScheme().startsWith("http")) Log.w(TAG, "absent de l'APK : " + u);
            return null;
        }
        String[] f = index.get(k);
        String mime = f[0];
        long taille = Long.parseLong(f[1]);
        String encodage = mime.startsWith("text/") || mime.endsWith("json") || mime.endsWith("javascript") ? "UTF-8" : null;
        Map<String, String> h = new HashMap<>();
        h.put("Access-Control-Allow-Origin", "*");
        h.put("Accept-Ranges", "bytes");
        h.put("Cache-Control", "no-cache");
        try {
            InputStream in = actifs.open("web/" + k, AssetManager.ACCESS_STREAMING);
            String plage = null;
            if (entetes != null) for (Map.Entry<String, String> e : entetes.entrySet()) if ("range".equalsIgnoreCase(e.getKey())) plage = e.getValue();
            if (plage != null && plage.startsWith("bytes=") && taille > 0) {
                // lecture par morceaux (vidéo) : réponse 206
                String[] ab = plage.substring(6).split(",")[0].trim().split("-", -1);
                long debut, fin;
                if (ab[0].isEmpty()) { debut = Math.max(0, taille - Long.parseLong(ab[1])); fin = taille - 1; }
                else { debut = Long.parseLong(ab[0]); fin = ab.length > 1 && !ab[1].isEmpty() ? Math.min(Long.parseLong(ab[1]), taille - 1) : taille - 1; }
                if (debut >= taille) {
                    in.close();
                    h.put("Content-Range", "bytes */" + taille);
                    return new WebResourceResponse(mime, encodage, 416, "Range Not Satisfiable", h, new java.io.ByteArrayInputStream(new byte[0]));
                }
                saute(in, debut);
                long n = fin - debut + 1;
                h.put("Content-Range", "bytes " + debut + "-" + fin + "/" + taille);
                h.put("Content-Length", String.valueOf(n));
                return new WebResourceResponse(mime, encodage, 206, "Partial Content", h, new Borne(in, n));
            }
            h.put("Content-Length", String.valueOf(taille));
            return new WebResourceResponse(mime, encodage, 200, "OK", h, in);
        } catch (IOException e) {
            Log.e(TAG, "lecture impossible : " + k, e);
            return null;
        }
    }

    private static void saute(InputStream in, long n) throws IOException {
        while (n > 0) {
            long s = in.skip(n);
            if (s <= 0) { if (in.read() < 0) return; s = 1; }
            n -= s;
        }
    }

    /** Flux limité à n octets (réponse partielle). */
    private static final class Borne extends FilterInputStream {
        private long reste;
        Borne(InputStream in, long n) { super(in); reste = n; }
        @Override public int read() throws IOException { if (reste <= 0) return -1; int c = super.read(); if (c >= 0) reste--; return c; }
        @Override public int read(byte[] b, int o, int l) throws IOException {
            if (reste <= 0) return -1;
            int n = super.read(b, o, (int) Math.min(l, reste));
            if (n > 0) reste -= n;
            return n;
        }
        @Override public int available() throws IOException { return (int) Math.min(super.available(), reste); }
    }

    private static String md5(String s) {
        try {
            byte[] d = MessageDigest.getInstance("MD5").digest(s.getBytes(StandardCharsets.UTF_8));
            StringBuilder b = new StringBuilder();
            for (byte x : d) b.append(String.format("%02x", x));
            return b.toString();
        } catch (Exception e) {
            return "";
        }
    }

    // ---- écran

    @SuppressWarnings("deprecation")
    private void pleinEcran() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) pleinEcran();
    }

    @Override
    protected void onSaveInstanceState(Bundle etat) {
        super.onSaveInstanceState(etat);
        web.saveState(etat);
        partie.range(etat);
    }

    @Override
    protected void onPause() { super.onPause(); devant = false; web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); devant = true; web.onResume(); pleinEcran(); if (arrete) ditArret(); }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (vuePleinEcran != null) { chrome.onHideCustomView(); return; }
        if (web.canGoBack()) { web.goBack(); return; }
        moveTaskToBack(true); // v255 : avant Android 12, super.onBackPressed() fermait l'activité et la partie en cours était perdue
    }

    @Override
    protected void onDestroy() {
        if (web != null) { racine.removeView(web); web.destroy(); }
        super.onDestroy();
    }
}
