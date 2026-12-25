package com.kmsdigitals.adhan;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.InputStream;
import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity implements android.hardware.SensorEventListener {
    /* ---------- Boussole (Qibla) ---------- */
    private android.hardware.SensorManager sm;
    private boolean compassOn = false;
    private float lastAz = -999; private long lastSent = 0; private int compassAcc = 3;
    private final float[] rot = new float[9], rot2 = new float[9], ori = new float[3];

    private void startCompass() {
        if (sm == null) sm = (android.hardware.SensorManager) getSystemService(SENSOR_SERVICE);
        if (sm == null || compassOn) return;
        android.hardware.Sensor s = sm.getDefaultSensor(android.hardware.Sensor.TYPE_ROTATION_VECTOR);
        if (s == null) return;
        compassOn = sm.registerListener(this, s, android.hardware.SensorManager.SENSOR_DELAY_UI);
    }
    private void stopCompass() { if (sm != null && compassOn) sm.unregisterListener(this); compassOn = false; }
    @Override public void onAccuracyChanged(android.hardware.Sensor s, int a) { compassAcc = a; }
    @Override public void onSensorChanged(android.hardware.SensorEvent e) {
        android.hardware.SensorManager.getRotationMatrixFromVector(rot, e.values);
        int r = getWindowManager().getDefaultDisplay().getRotation();
        int ax = android.hardware.SensorManager.AXIS_X, ay = android.hardware.SensorManager.AXIS_Y;
        if (r == android.view.Surface.ROTATION_90) android.hardware.SensorManager.remapCoordinateSystem(rot, ay, android.hardware.SensorManager.AXIS_MINUS_X, rot2);
        else if (r == android.view.Surface.ROTATION_180) android.hardware.SensorManager.remapCoordinateSystem(rot, android.hardware.SensorManager.AXIS_MINUS_X, android.hardware.SensorManager.AXIS_MINUS_Y, rot2);
        else if (r == android.view.Surface.ROTATION_270) android.hardware.SensorManager.remapCoordinateSystem(rot, android.hardware.SensorManager.AXIS_MINUS_Y, ax, rot2);
        else System.arraycopy(rot, 0, rot2, 0, 9);
        android.hardware.SensorManager.getOrientation(rot2, ori);
        float az = (float) Math.toDegrees(ori[0]);
        az += declination();
        az = (az + 360) % 360;
        long now = System.currentTimeMillis();
        float d = Math.abs(((az - lastAz + 540) % 360) - 180);
        if (d < 0.4f || now - lastSent < 40) return;
        lastAz = az; lastSent = now;
        web.evaluateJavascript("window.KMSCompass&&KMSCompass(" + az + "," + compassAcc + ")", null);
    }
    private float decl = Float.NaN;
    /* Déclinaison magnétique au lieu de l'utilisateur (nord magnétique -> nord géographique) */
    private float declination() {
        if (!Float.isNaN(decl)) return decl;
        decl = 0;
        try {
            JSONObject loc = new JSONObject(Scheduler.prefs(this).getString("cfg", "{}")).optJSONObject("loc");
            if (loc != null) decl = new android.hardware.GeomagneticField((float) loc.getDouble("lat"), (float) loc.getDouble("lon"), 0, System.currentTimeMillis()).getDeclination();
        } catch (Exception ignored) { }
        return decl;
    }
    @Override protected void onPause() { super.onPause(); stopCompass(); syncState(); }

    /* ---------- Widgets Calendrier et Coran ---------- */
    private String askedPage = null;
    private boolean loaded = false;
    private void askPage(Intent it) {
        if (it == null || (it.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String p = it.getStringExtra("page");
        if (p != null) { askedPage = p; it.removeExtra("page"); }
    }
    @Override protected void onNewIntent(Intent it) { super.onNewIntent(it); askPage(it); openAsked(); }
    /** Widget touché : on attend que l'appli soit prête, puis on ouvre la page (Coran : à la page où on s'était arrêté). */
    private void openAsked() {
        if (askedPage == null || !loaded) return;
        String go = "quran".equals(askedPage)
                ? "Quran.openIndex();var k=0;(function c(){if(document.querySelector('[data-k=\"cont\"]'))Quran.act('cont');else if(k++<50&&!document.querySelector('.q-list'))setTimeout(c,100);})();"
                : "calendar".equals(askedPage) ? "Calendar.open();" : "";
        askedPage = null;
        web.evaluateJavascript("(function(){var n=0;(function w(){if(window.KMSAdhan){" + go + "}else if(n++<80)setTimeout(w,100);})();})()", null);
    }
    /** Copie pour les widgets la page du Coran en cours et le décalage du calendrier (gardés par la page web de l'appli). */
    private void syncState() {
        if (web == null || !loaded) return;
        web.evaluateJavascript("(function(){try{return JSON.stringify({q:localStorage.getItem('kmsadhan_quran')||'{}',a:parseInt(localStorage.getItem('kmsadhan_hadj'),10)||0})}catch(e){return ''}})()", v -> {
            try {
                JSONObject o = new JSONObject((String) new org.json.JSONTokener(v).nextValue());
                String q = o.getString("q"); int a = Math.max(-2, Math.min(2, o.optInt("a", 0)));
                android.content.SharedPreferences p = Scheduler.prefs(this);
                boolean nq = !q.equals(p.getString("quran", "{}")), na = a != p.getInt("hadj", 0);
                if (!nq && !na) return;
                p.edit().putString("quran", q).putInt("hadj", a).apply();
                if (na) { Widgets.updateAll(getApplicationContext()); Scheduler.reschedule(this); }
                if (nq) WidgetQuran.updateAll(this, null);
            } catch (Exception ignored) { }
        });
    }

    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private static final int REQ_LOC = 7, REQ_NOTIF = 8;
    private boolean locPending = false;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        WebView.setWebContentsDebuggingEnabled(true); /* ESSAI SEULEMENT */
        web.addJavascriptInterface(new Bridge(), "KMSAdhanNative");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith("file:///android_asset/");
            }
            @Override public void onPageFinished(WebView v, String url) { loaded = true; openAsked(); ui.postDelayed(MainActivity.this::syncState, 4000); }
        });
        setContentView(web);
        couleurs();
        askPage(getIntent());
        web.loadUrl("file:///android_asset/www/index.html");
        web.requestFocus();

        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
        /* TV : une seule fois, proposer l'autorisation d'afficher la bannière par-dessus les autres applis */
        if (Alerts.isTV(this) && !Alerts.canOverlay(this) && !Scheduler.prefs(this).getBoolean("askedOverlay", false)) {
            Scheduler.prefs(this).edit().putBoolean("askedOverlay", true).apply();
            openOverlaySettings();
        }
        Scheduler.reschedule(this);
    }

    /** Barres du téléphone, fond et écran de démarrage dans la couleur choisie (icônes foncées avec les couleurs claires). */
    @SuppressWarnings("deprecation")
    private void couleurs() {
        Th t = Th.of(this);
        android.view.Window w = getWindow();
        boolean haut = !t.clair || Build.VERSION.SDK_INT >= 23, bas = !t.clair || Build.VERSION.SDK_INT >= 26; /* avant, les icônes restent blanches */
        w.setStatusBarColor(haut ? t.haut : 0xFF0B1424); w.setNavigationBarColor(bas ? t.bas : 0xFF0B1424);
        w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(t.bg));
        web.setBackgroundColor(t.bg);
        int f = w.getDecorView().getSystemUiVisibility();
        if (Build.VERSION.SDK_INT >= 23) f = t.clair ? f | android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : f & ~android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) f = t.clair ? f | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : f & ~android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        w.getDecorView().setSystemUiVisibility(f);
        if (Build.VERSION.SDK_INT >= 31) getSplashScreen().setSplashScreenTheme(t.style);
    }

    private boolean openOverlaySettings() {
        if (Build.VERSION.SDK_INT < 23) return false;
        try { startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); return true; }
        catch (Exception e) {
            try { startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION)); return true; } catch (Exception e2) { return false; }
        }
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        /* Retour de la télécommande -> géré par la page (Échap) */
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (e.getAction() == KeyEvent.ACTION_UP) web.evaluateJavascript("document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:27,bubbles:true}))", null);
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override protected void onResume() { super.onResume(); Scheduler.reschedule(this); Widgets.updateAll(this); }

    /* ---------- Localisation ---------- */
    private void sendLoc(String json) { ui.post(() -> web.evaluateJavascript("window.KMSAdhanLocated&&KMSAdhanLocated(" + (json == null ? "null" : JSONObject.quote(json)) + ")", null)); }

    private boolean has(String perm) { return Build.VERSION.SDK_INT < 23 || checkSelfPermission(perm) == PackageManager.PERMISSION_GRANTED; }

    /** Position précise : GPS + réseau en même temps, on garde la meilleure mesure (≤ 10 s). */
    private void locate() {
        boolean fine = has(Manifest.permission.ACCESS_FINE_LOCATION), coarse = has(Manifest.permission.ACCESS_COARSE_LOCATION);
        boolean askedOnce = Scheduler.prefs(this).getBoolean("askedPrecise", false);
        if (!fine && (!coarse || !askedOnce) && Build.VERSION.SDK_INT >= 23) {
            Scheduler.prefs(this).edit().putBoolean("askedPrecise", true).apply(); locPending = true;
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC);
            return;
        }
        if (!fine && !coarse) { sendLoc(null); return; }
        final boolean approx = !fine;
        final LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (lm == null) { sendLoc(null); return; }
        Location last = null;
        try {
            for (String p : lm.getProviders(true)) {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (last == null || l.getTime() > last.getTime())) last = l;
            }
        } catch (SecurityException ignored) { }
        long age = last == null ? Long.MAX_VALUE : System.currentTimeMillis() - last.getTime();
        if (last != null && age < 2 * 60000L && last.hasAccuracy() && last.getAccuracy() <= 60) { geocode(last, approx); return; }
        final Location fallback = last != null && age < 30 * 60000L ? last : null;
        final Location[] best = {null};
        final boolean[] done = {false};
        final LocationListener li = new LocationListener() {
            @Override public void onLocationChanged(Location l) {
                if (done[0]) return;
                if (best[0] == null || (l.hasAccuracy() && (!best[0].hasAccuracy() || l.getAccuracy() < best[0].getAccuracy()))) best[0] = l;
                if (l.hasAccuracy() && l.getAccuracy() <= 35) { done[0] = true; try { lm.removeUpdates(this); } catch (Exception ignored) { } geocode(l, approx); }
            }
            @Override public void onStatusChanged(String p, int st, Bundle e) { }
            @Override public void onProviderEnabled(String p) { }
            @Override public void onProviderDisabled(String p) { }
        };
        int started = 0;
        String[] provs = Build.VERSION.SDK_INT >= 31 ? new String[]{"fused", LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER} : new String[]{LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER};
        for (String p : provs) {
            try { if (lm.isProviderEnabled(p)) { lm.requestLocationUpdates(p, 0, 0, li, Looper.getMainLooper()); started++; } } catch (Exception ignored) { }
        }
        if (started == 0) { if (fallback != null) geocode(fallback, approx); else sendLoc(null); return; }
        ui.postDelayed(() -> {
            if (done[0]) return;
            done[0] = true;
            try { lm.removeUpdates(li); } catch (Exception ignored) { }
            Location l = best[0] != null ? best[0] : fallback;
            if (l != null) geocode(l, approx); else sendLoc(null);
        }, 10000);
    }

    private void geocode(final Location l, final boolean approx) {
        new Thread(() -> {
            String city = "", cc = "";
            try {
                if (Geocoder.isPresent()) {
                    List<Address> a = new Geocoder(this, Locale.FRANCE).getFromLocation(l.getLatitude(), l.getLongitude(), 1);
                    if (a != null && !a.isEmpty()) {
                        Address ad = a.get(0);
                        city = ad.getLocality() != null ? ad.getLocality() : ad.getSubAdminArea() != null ? ad.getSubAdminArea() : "";
                        cc = ad.getCountryCode() != null ? ad.getCountryCode() : "";
                    }
                }
            } catch (Exception ignored) { }
            try {
                JSONObject j = new JSONObject();
                j.put("lat", l.getLatitude()); j.put("lon", l.getLongitude()); j.put("city", city); j.put("cc", cc);
                if (l.hasAccuracy()) j.put("acc", Math.round(l.getAccuracy()));
                j.put("approx", approx);
                sendLoc(j.toString());
            } catch (Exception e) { sendLoc(null); }
        }).start();
    }

    @Override public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req == REQ_LOC && locPending) {
            locPending = false;
            boolean any = false; for (int x : res) any |= x == PackageManager.PERMISSION_GRANTED; if (any) locate(); else sendLoc(null);
        }
    }

    private void jsCall(final String js) { ui.post(() -> web.evaluateJavascript(js, null)); }

    /** Télécharge la nouvelle APK puis ouvre l'installateur Android (les données de l'appli sont conservées). */
    private void downloadAndInstall(String url) {
        try {
            if (!url.startsWith("https://vander185.github.io/")) throw new Exception("Adresse de mise à jour refusée.");
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                ui.post(() -> {
                    try {
                        startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                                Uri.parse("package:" + getPackageName())));
                    } catch (Exception ignored) { }
                });
                jsCall("window.KMSApkDone&&KMSApkDone(" + JSONObject.quote("Autorisez KMS Athan à installer des applis (écran qui vient de s'ouvrir), puis revenez et choisissez à nouveau « Installer ».") + ")");
                return;
            }
            java.io.File dir = new java.io.File(getCacheDir(), "update");
            dir.mkdirs();
            java.io.File f = new java.io.File(dir, "KMSAdhan.apk");
            java.net.HttpURLConnection c = null;
            String u = url;
            for (int i = 0; i < 5; i++) {
                c = (java.net.HttpURLConnection) new java.net.URL(u).openConnection();
                c.setInstanceFollowRedirects(true);
                c.setConnectTimeout(15000); c.setReadTimeout(30000);
                int code = c.getResponseCode();
                if (code >= 300 && code < 400 && c.getHeaderField("Location") != null) { u = new java.net.URL(new java.net.URL(u), c.getHeaderField("Location")).toString(); c.disconnect(); continue; }
                if (code != 200) throw new Exception("Erreur du serveur (" + code + ").");
                break;
            }
            long total = c.getContentLength(), done = 0; int last = -1;
            try (InputStream in = c.getInputStream(); java.io.FileOutputStream out = new java.io.FileOutputStream(f)) {
                byte[] buf = new byte[65536]; int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n); done += n;
                    if (total > 0) { int pct = (int) (done * 100 / total); if (pct != last) { last = pct; jsCall("window.KMSApkProgress&&KMSApkProgress(" + pct + ")"); } }
                }
            } finally { c.disconnect(); }
            final Uri apk = androidx.core.content.FileProvider.getUriForFile(this, getPackageName() + ".update", f);
            ui.post(() -> {
                try {
                    Intent it = new Intent(Intent.ACTION_VIEW).setDataAndType(apk, "application/vnd.android.package-archive")
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(it);
                    web.evaluateJavascript("window.KMSApkDone&&KMSApkDone(null)", null);
                } catch (Exception e) {
                    web.evaluateJavascript("window.KMSApkDone&&KMSApkDone(" + JSONObject.quote("Impossible d'ouvrir l'installateur : " + e.getMessage()) + ")", null);
                }
            });
        } catch (Exception e) {
            jsCall("window.KMSApkDone&&KMSApkDone(" + JSONObject.quote("Téléchargement impossible : " + e.getMessage()) + ")");
        }
    }


    /* ---------- Pont JavaScript ---------- */
    private class Bridge {
        @JavascriptInterface public boolean isTV() { return Alerts.isTV(MainActivity.this); }
        @JavascriptInterface public void getLocation() { ui.post(MainActivity.this::locate); }
        @JavascriptInterface public void openAppSettings() { ui.post(() -> { try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) { } }); }
        /** Redemande l'autorisation de position PRÉCISE (Android 12+ : « Précise » au lieu d'« Approximative »). */
        @JavascriptInterface public void askPrecise() { ui.post(() -> { if (has(Manifest.permission.ACCESS_FINE_LOCATION)) locate(); else { locPending = true; requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC); } }); }
        @JavascriptInterface public void saveSettings(String json) {
            String avant = Scheduler.prefs(MainActivity.this).getString("theme", "turq"), couleur = avant;
            try { couleur = new JSONObject(json).getJSONObject("settings").optString("theme", "turq"); } catch (Exception ignored) { }
            Scheduler.prefs(MainActivity.this).edit().putString("cfg", json).putString("theme", couleur).apply();
            if (!couleur.equals(avant)) { ui.post(MainActivity.this::couleurs); WidgetQuran.updateAll(MainActivity.this, null); }
            Scheduler.reschedule(MainActivity.this);
            Widgets.updateAll(MainActivity.this);
        }
        @JavascriptInterface public void testAlert(String kind, int idx) {
            Alerts.show(getApplicationContext(), "remind".equals(kind), Math.max(0, Math.min(5, idx)), System.currentTimeMillis() + ("remind".equals(kind) ? 0 : 0));
        }
        /** Exemple pour une date du calendrier : le début du Ramadan. (Sa présence dit aussi à la page que l'appli sait prévenir de ces dates.) */
        @JavascriptInterface public void testEvent() { Alerts.showEvent(getApplicationContext(), Hijri.index(9, 1), false, true); }
        @JavascriptInterface public boolean canOverlay() { return Alerts.canOverlay(MainActivity.this); }
        @JavascriptInterface public void openOverlaySettings() { ui.post(MainActivity.this::openOverlaySettings); }
        @JavascriptInterface public void exit() { ui.post(MainActivity.this::finish); }
        /** Requêtes vers l'API officielle Mawaqit uniquement (connexion du compte, recherche, horaires). */
        @JavascriptInterface public void http(final String method, final String url, final String headers, final String id) {
            new Thread(() -> {
                String[] r = MosqueSync.request(method, url, headers);
                jsCall("window.KMSHttp&&KMSHttp(" + JSONObject.quote(id) + "," + r[0] + "," + (r[1] == null ? "null" : JSONObject.quote(r[1])) + ")");
            }).start();
        }
        @JavascriptInterface public void startCompass() { ui.post(MainActivity.this::startCompass); }
        @JavascriptInterface public void stopCompass() { ui.post(MainActivity.this::stopCompass); }
        @JavascriptInterface public int versionCode() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
        }
        @JavascriptInterface public void installApk(final String url) { new Thread(() -> downloadAndInstall(url)).start(); }
    }
}
