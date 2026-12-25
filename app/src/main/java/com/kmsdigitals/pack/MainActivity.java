package com.kmsdigitals.pack;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.UiModeManager;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/** KMS Pack : installe et met à jour les applis KMS faites pour l'appareil (KMS TV sur une télé, KMS Tube sur un téléphone ou une tablette). */
public class MainActivity extends Activity {
    private static final String ONLINE = "https://vander185.github.io/kms/pack/";
    private static final String LOCAL = "file:///android_asset/www/index.html";
    private WebView web;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setTextZoom(100);
        web.setBackgroundColor(0xFF0B1424);
        web.addJavascriptInterface(new Bridge(), "KMSPackNative");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                return !(u.startsWith("file:///android_asset/") || u.startsWith(ONLINE));
            }
            /* Pas d'internet ou site en panne : page fournie avec l'appli */
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && !r.getUrl().toString().startsWith("file:")) v.loadUrl(LOCAL);
            }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) {
                if (r.isForMainFrame()) v.loadUrl(LOCAL);
            }
        });
        setContentView(web);
        web.loadUrl(ONLINE);
        web.requestFocus();
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.KMSPackResume&&KMSPackResume()", null);
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        int k = e.getKeyCode();
        if (k == KeyEvent.KEYCODE_DPAD_CENTER && e.getAction() == KeyEvent.ACTION_UP) {
            web.evaluateJavascript("document.dispatchEvent(new KeyboardEvent('keydown',{keyCode:13,bubbles:true}))", null);
            return true;
        }
        if (k == KeyEvent.KEYCODE_DPAD_CENTER) return true;
        return super.dispatchKeyEvent(e);
    }

    private void js(String s) { ui.post(() -> web.evaluateJavascript(s, null)); }

    /** Un vrai écran tactile est-il branché ? (certains boîtiers TV disent en avoir un alors qu'il n'y en a pas) */
    private boolean touchScreen() {
        if (!getPackageManager().hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN)) return false;
        for (int id : InputDevice.getDeviceIds()) {
            InputDevice d = InputDevice.getDevice(id);
            if (d != null && (d.getSources() & InputDevice.SOURCE_TOUCHSCREEN) == InputDevice.SOURCE_TOUCHSCREEN) return true;
        }
        return false;
    }

    private boolean battery() {
        Intent b = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        return b != null && b.getBooleanExtra(BatteryManager.EXTRA_PRESENT, false);
    }

    /** « tv » ou « mobile » (téléphone, tablette, borne tactile) : décide des applis montrées et installées. */
    private String deviceType() {
        PackageManager pm = getPackageManager();
        boolean touch = touchScreen(), sim = pm.hasSystemFeature(PackageManager.FEATURE_TELEPHONY);
        if (touch && sim) return "mobile";                                   // un téléphone, quoi qu'en dise le système
        UiModeManager um = (UiModeManager) getSystemService(UI_MODE_SERVICE);
        if ((um != null && um.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION)
                || pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK)
                || pm.hasSystemFeature("android.hardware.type.television")
                || pm.hasSystemFeature("amazon.hardware.fire_tv")) return "tv";
        if (touch || pm.hasSystemFeature("org.chromium.arc") || (sim && battery())) return "mobile";
        return "tv";                                                         // boîtier TV sans l'étiquette Android TV
    }

    private boolean isTV() { return "tv".equals(deviceType()); }

    private void download(String id, String url) {
        String qid = JSONObject.quote(id);
        try {
            if (!(url.startsWith("https://vander185.github.io/") || url.startsWith("https://github.com/vander185/")))
                throw new Exception("adresse refusée");
            if (!isTV() && ("tv".equals(id) || url.contains("KMS_TV"))) {
                js("KMSPackDone(" + qid + "," + JSONObject.quote("KMS TV est faite pour la télé : elle ne s'installe pas sur un téléphone ou une tablette.") + ")");
                return;
            }
            if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
                ui.post(() -> {
                    try { startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); }
                    catch (Exception ignored) { }
                });
                js("KMSPackDone(" + qid + "," + JSONObject.quote("Autorisez KMS Pack à installer des applis (écran qui vient de s'ouvrir), puis revenez et réessayez.") + ")");
                return;
            }
            File dir = new File(getCacheDir(), "apk");
            dir.mkdirs();
            File f = new File(dir, id + ".apk");
            HttpURLConnection c = null;
            String u = url;
            for (int i = 0; i < 6; i++) {
                c = (HttpURLConnection) new URL(u).openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(15000); c.setReadTimeout(30000);
                int code = c.getResponseCode();
                if (code >= 300 && code < 400 && c.getHeaderField("Location") != null) {
                    u = new URL(new URL(u), c.getHeaderField("Location")).toString();
                    c.disconnect();
                    if (!u.startsWith("https://")) throw new Exception("redirection non sécurisée");
                    continue;
                }
                if (code != 200) throw new Exception("erreur du serveur (" + code + ")");
                break;
            }
            long total = c.getContentLength(), done = 0; int last = -1;
            try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(f)) {
                byte[] buf = new byte[65536]; int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n); done += n;
                    if (total > 0) { int p = (int) (done * 100 / total); if (p != last) { last = p; js("KMSPackProgress(" + qid + "," + p + ")"); } }
                }
            } finally { c.disconnect(); }
            final Uri apk = androidx.core.content.FileProvider.getUriForFile(this, getPackageName() + ".files", f);
            ui.post(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(apk, "application/vnd.android.package-archive")
                            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                    web.evaluateJavascript("KMSPackDone(" + qid + ",null)", null);
                } catch (Exception e) {
                    web.evaluateJavascript("KMSPackDone(" + qid + "," + JSONObject.quote("Impossible d'ouvrir l'installateur : " + e.getMessage()) + ")", null);
                }
            });
        } catch (Exception e) {
            js("KMSPackDone(" + qid + "," + JSONObject.quote("Téléchargement impossible : " + e.getMessage()) + ")");
        }
    }

    private class Bridge {
        @JavascriptInterface public boolean isTV() { return MainActivity.this.isTV(); }
        @JavascriptInterface public String deviceType() { return MainActivity.this.deviceType(); }
        @JavascriptInterface public String installedVersion(String pkg) {
            try { PackageInfo pi = getPackageManager().getPackageInfo(pkg, 0); return pi.versionName == null ? "?" : pi.versionName; }
            catch (Exception e) { return ""; }
        }
        @JavascriptInterface public void install(String id, String url) { new Thread(() -> download(id, url)).start(); }
        @JavascriptInterface public void open(String pkg) {
            ui.post(() -> {
                PackageManager pm = getPackageManager();
                Intent it = isTV() && Build.VERSION.SDK_INT >= 21 ? pm.getLeanbackLaunchIntentForPackage(pkg) : null;
                if (it == null) it = pm.getLaunchIntentForPackage(pkg);
                if (it != null) startActivity(it);
            });
        }
    }
}
