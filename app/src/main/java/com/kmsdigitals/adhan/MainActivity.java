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

import java.util.List;
import java.util.Locale;

public class MainActivity extends Activity {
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
        web.setBackgroundColor(0xFF0B1424);
        web.addJavascriptInterface(new Bridge(), "KMSAdhanNative");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith("file:///android_asset/");
            }
        });
        setContentView(web);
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

    private void locate() {
        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            locPending = true;
            requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOC);
            return;
        }
        final LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (lm == null) { sendLoc(null); return; }
        Location best = null;
        try {
            for (String p : lm.getProviders(true)) {
                Location l = lm.getLastKnownLocation(p);
                if (l != null && (best == null || l.getTime() > best.getTime())) best = l;
            }
        } catch (SecurityException ignored) { }
        if (best != null && System.currentTimeMillis() - best.getTime() < 3 * 3600000L) { geocode(best); return; }
        final Location fallback = best;
        final boolean[] done = {false};
        final LocationListener li = new LocationListener() {
            @Override public void onLocationChanged(Location l) { if (!done[0]) { done[0] = true; lm.removeUpdates(this); geocode(l); } }
            @Override public void onStatusChanged(String p, int st, Bundle e) { }
            @Override public void onProviderEnabled(String p) { }
            @Override public void onProviderDisabled(String p) { }
        };
        try {
            String prov = lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) ? LocationManager.NETWORK_PROVIDER
                    : lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ? LocationManager.GPS_PROVIDER : null;
            if (prov == null) { if (fallback != null) geocode(fallback); else sendLoc(null); return; }
            lm.requestLocationUpdates(prov, 0, 0, li, Looper.getMainLooper());
        } catch (Exception e) { if (fallback != null) geocode(fallback); else sendLoc(null); return; }
        ui.postDelayed(() -> {
            if (done[0]) return;
            done[0] = true;
            try { lm.removeUpdates(li); } catch (Exception ignored) { }
            if (fallback != null) geocode(fallback); else sendLoc(null);
        }, 12000);
    }

    private void geocode(final Location l) {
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
                sendLoc(j.toString());
            } catch (Exception e) { sendLoc(null); }
        }).start();
    }

    @Override public void onRequestPermissionsResult(int req, String[] perms, int[] res) {
        if (req == REQ_LOC && locPending) {
            locPending = false;
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) locate(); else sendLoc(null);
        }
    }

    /* ---------- Pont JavaScript ---------- */
    private class Bridge {
        @JavascriptInterface public boolean isTV() { return Alerts.isTV(MainActivity.this); }
        @JavascriptInterface public void getLocation() { ui.post(MainActivity.this::locate); }
        @JavascriptInterface public void saveSettings(String json) {
            Scheduler.prefs(MainActivity.this).edit().putString("cfg", json).apply();
            Scheduler.reschedule(MainActivity.this);
            Widgets.updateAll(MainActivity.this);
        }
        @JavascriptInterface public void testAlert(String kind, int idx) {
            Alerts.show(getApplicationContext(), "remind".equals(kind), Math.max(0, Math.min(5, idx)), System.currentTimeMillis() + ("remind".equals(kind) ? 0 : 0));
        }
        @JavascriptInterface public boolean canOverlay() { return Alerts.canOverlay(MainActivity.this); }
        @JavascriptInterface public void openOverlaySettings() { ui.post(MainActivity.this::openOverlaySettings); }
        @JavascriptInterface public void exit() { ui.post(MainActivity.this::finish); }
    }
}
