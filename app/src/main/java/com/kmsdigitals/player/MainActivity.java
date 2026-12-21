package com.kmsdigitals.player;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.util.Base64;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.annotation.OptIn;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.Format;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.TrackSelectionOverride;
import androidx.media3.common.Tracks;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.upstream.DefaultLoadErrorHandlingPolicy;
import androidx.media3.exoplayer.upstream.LoadErrorHandlingPolicy;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.extractor.DefaultExtractorsFactory;
import androidx.media3.extractor.ts.DefaultTsPayloadReaderFactory;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.PlayerView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * KMS Player pour Android TV / Google TV et téléphones.
 * L'interface est la même que sur Samsung (pages web dans assets/www) ;
 * la vidéo est lue par ExoPlayer, placée sous l'interface (comme AVPlay sur Tizen).
 */
@OptIn(markerClass = UnstableApi.class)
public class MainActivity extends Activity {

    private static final String UA = "VLC/3.0.20 LibVLC/3.0.20";

    private FrameLayout root;
    private WebView web;
    private PlayerView playerView;
    private ExoPlayer player;
    private final Handler ui = new Handler(Looper.getMainLooper());

    private String currentUrl = null;
    private boolean prepared = false;
    private boolean resumeOnStart = false;
    private volatile long posMs = 0;
    private volatile long durMs = 0;

    private final Runnable tick = new Runnable() {
        @Override public void run() {
            if (player != null && currentUrl != null) {
                posMs = Math.max(0, player.getCurrentPosition());
                long d = player.getDuration();
                durMs = d == C.TIME_UNSET ? 0 : Math.max(0, d);
                if (player.isPlaying()) event("time", String.valueOf(posMs), true);
            }
            ui.postDelayed(this, 700);
        }
    };

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        // Vidéo (sous l'interface)
        playerView = new PlayerView(this);
        playerView.setUseController(false);
        playerView.setShutterBackgroundColor(Color.BLACK);
        playerView.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
        playerView.setFocusable(false);
        playerView.setVisibility(View.GONE);
        root.addView(playerView, new FrameLayout.LayoutParams(1, 1));

        // Interface (pages web transparentes par-dessus)
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setUseWideViewPort(false);
        s.setLoadWithOverviewMode(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        web.addJavascriptInterface(new Bridge(), "KMSNative");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith("file:///android_asset/");
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        initPlayer();
        web.loadUrl("file:///android_asset/www/index.html");
        web.requestFocus();
        ui.post(tick);
    }

    private long bufStart = 0;
    private int nativeRetry = 0;
    /** Lecture fluide : grand tampon, nouvelles tentatives réseau, décodeur de secours, relance si blocage. */
    private void initPlayer() {
        DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory()
                .setUserAgent(UA)
                .setAllowCrossProtocolRedirects(true)
                .setKeepPostFor302Redirects(true)
                .setConnectTimeoutMs(10000)
                .setReadTimeoutMs(15000);
        DefaultExtractorsFactory extractors = new DefaultExtractorsFactory()
                .setTsExtractorFlags(DefaultTsPayloadReaderFactory.FLAG_ALLOW_NON_IDR_KEYFRAMES
                        | DefaultTsPayloadReaderFactory.FLAG_DETECT_ACCESS_UNITS)
                .setTsExtractorTimestampSearchBytes(1500 * 188);
        // Coupures réseau : jusqu'à 8 nouvelles tentatives (1 s, 2 s, 3 s… 5 s max) avant d'abandonner
        LoadErrorHandlingPolicy retry = new DefaultLoadErrorHandlingPolicy(8) {
            @Override public long getRetryDelayMsFor(LoadErrorHandlingPolicy.LoadErrorInfo info) {
                return Math.min(5000, 1000L * info.errorCount);
            }
        };
        DefaultMediaSourceFactory msf = new DefaultMediaSourceFactory(http, extractors).setLoadErrorHandlingPolicy(retry);
        DefaultLoadControl load = new DefaultLoadControl.Builder()
                .setBufferDurationsMs(25000, 60000, 1500, 4000)
                .setPrioritizeTimeOverSizeThresholds(true)
                .setBackBuffer(0, false)
                .build();
        DefaultRenderersFactory rf = new DefaultRenderersFactory(this)
                .setEnableDecoderFallback(true)
                .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON);
        player = new ExoPlayer.Builder(this, rf)
                .setMediaSourceFactory(msf)
                .setLoadControl(load)
                .setHandleAudioBecomingNoisy(true)
                .build();
        player.setVideoScalingMode(C.VIDEO_SCALING_MODE_SCALE_TO_FIT);
        playerView.setPlayer(player);
        player.addListener(new Player.Listener() {
            @Override public void onPlaybackStateChanged(int state) {
                if (state == Player.STATE_BUFFERING) { if (bufStart == 0) bufStart = System.currentTimeMillis(); event("bufferingStart", null, false); }
                else if (state == Player.STATE_READY) {
                    bufStart = 0; nativeRetry = 0;
                    if (!prepared) { prepared = true; event("prepared", null, false); }
                    event("bufferingEnd", null, false);
                } else if (state == Player.STATE_ENDED) { bufStart = 0; event("ended", null, false); }
                else bufStart = 0;
            }
            @Override public void onTracksChanged(Tracks tracks) { updateTracks(tracks); }
            @Override public void onPlayerError(PlaybackException e) {
                // Direct en retard / coupure réseau : on relance tout seul 2 fois avant de prévenir l'interface
                boolean net = e.errorCode == PlaybackException.ERROR_CODE_BEHIND_LIVE_WINDOW
                        || (e.errorCode >= 2000 && e.errorCode < 3000);
                if (net && nativeRetry < 2 && currentUrl != null) {
                    nativeRetry++;
                    final long at = player.isCurrentMediaItemLive() || player.getDuration() == C.TIME_UNSET ? C.TIME_UNSET : player.getCurrentPosition();
                    ui.postDelayed(() -> {
                        if (currentUrl == null) return;
                        if (at == C.TIME_UNSET) player.seekToDefaultPosition(); else player.seekTo(at);
                        player.prepare(); player.play();
                    }, 800L * nativeRetry);
                    return;
                }
                event("error", e.getErrorCodeName(), false);
            }
        });
    }

    /** Envoie un événement du lecteur à l'interface. */
    private void event(String type, String arg, boolean number) {
        if (web == null) return;
        String a = arg == null ? "null" : (number ? arg : JSONObject.quote(arg));
        final String js = "window.KMSNativeEvent&&KMSNativeEvent('" + type + "'," + a + ")";
        ui.post(() -> web.evaluateJavascript(js, null));
    }

    private void sendKey(int samsungCode) {
        web.evaluateJavascript("window.KMSKey&&KMSKey(" + samsungCode + ")", null);
    }

    private static boolean isHls(String url) {
        String u = url.toLowerCase();
        return u.contains(".m3u8") || u.contains("type=m3u8") || u.contains("/hls/");
    }

    /** Pont appelé par js/native.js (habillé comme l'API AVPlay). */
    private class Bridge {
        @JavascriptInterface public void open(final String url) {
            ui.post(() -> { currentUrl = url; prepared = false; posMs = 0; durMs = 0; });
        }
        @JavascriptInterface public void prepare() {
            ui.post(() -> {
                if (currentUrl == null) return;
                MediaItem.Builder b = new MediaItem.Builder().setUri(currentUrl);
                if (isHls(currentUrl)) b.setMimeType(MimeTypes.APPLICATION_M3U8);
                player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon()
                        .clearOverrides().setTrackTypeDisabled(C.TRACK_TYPE_TEXT, true).build());
                tracksJson = "[]"; nativeRetry = 0; bufStart = 0;
                player.setMediaItem(b.build());
                player.setPlayWhenReady(false);
                player.prepare();
                playerView.setVisibility(View.VISIBLE);
            });
        }
        @JavascriptInterface public void play() { ui.post(() -> player.play()); }
        @JavascriptInterface public void pause() { ui.post(() -> player.pause()); }
        @JavascriptInterface public void stop() { ui.post(() -> player.stop()); }
        @JavascriptInterface public void close() {
            ui.post(() -> {
                player.stop();
                player.clearMediaItems();
                playerView.setVisibility(View.GONE);
                currentUrl = null; prepared = false; posMs = 0; durMs = 0;
            });
        }
        @JavascriptInterface public void seekTo(final long ms) { ui.post(() -> player.seekTo(ms)); }
        @JavascriptInterface public long getDuration() { return durMs; }
        @JavascriptInterface public long getPosition() { return posMs; }
        @JavascriptInterface public void setRect(final int x, final int y, final int w, final int h) {
            ui.post(() -> {
                FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(Math.max(1, w), Math.max(1, h));
                lp.leftMargin = x; lp.topMargin = y;
                playerView.setLayoutParams(lp);
            });
        }
        @JavascriptInterface public void exit() { ui.post(MainActivity.this::finish); }

        /* Mise à jour de l'appli Android (voir js/boot.js) */
        /** Identifiant stable de l'appareil (pour la sauvegarde en ligne des playlists). */
        @JavascriptInterface public String deviceId() {
            try { return android.provider.Settings.Secure.getString(getContentResolver(), android.provider.Settings.Secure.ANDROID_ID); }
            catch (Exception e) { return ""; }
        }
        @JavascriptInterface public int versionCode() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
        }
        @JavascriptInterface public void installApk(final String url) {
            new Thread(() -> downloadAndInstall(url)).start();
        }

        /* Choisir une photo dans la galerie (téléphone). Renvoie false s'il n'y a pas de galerie (TV). */
        @JavascriptInterface public boolean pickImage(final String kind) {
            final Intent it = new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
            if (it.resolveActivity(getPackageManager()) == null) return false;
            pickKind = kind == null ? "bg" : kind;
            ui.post(() -> {
                try { startActivityForResult(it, REQ_IMG); }
                catch (Exception e) { web.evaluateJavascript("window.KMSImagePicked&&KMSImagePicked(null)", null); }
            });
            return true;
        }

        /* Format d'image : fit | fill | zoom */
        @JavascriptInterface public void setResize(final String mode) {
            ui.post(() -> playerView.setResizeMode("fill".equals(mode) ? AspectRatioFrameLayout.RESIZE_MODE_FILL
                    : "zoom".equals(mode) ? AspectRatioFrameLayout.RESIZE_MODE_ZOOM : AspectRatioFrameLayout.RESIZE_MODE_FIT));
        }
        /* Pistes audio et sous-titres : [{type, index, lang, label, selected}] */
        @JavascriptInterface public String getTracks() { return tracksJson; }
        @JavascriptInterface public void selectTrack(final String type, final int index) {
            ui.post(() -> {
                boolean text = "TEXT".equals(type);
                int ct = text ? C.TRACK_TYPE_TEXT : C.TRACK_TYPE_AUDIO;
                if (index < 0) {
                    player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon()
                            .setTrackTypeDisabled(ct, true).build());
                    return;
                }
                for (TrackRef r : trackRefs) {
                    if (r.type == ct && r.index == index) {
                        player.setTrackSelectionParameters(player.getTrackSelectionParameters().buildUpon()
                                .setTrackTypeDisabled(ct, false)
                                .setOverrideForType(new TrackSelectionOverride(r.group.getMediaTrackGroup(), r.trackIndex))
                                .build());
                        return;
                    }
                }
            });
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
                jsCall("window.KMSApkDone&&KMSApkDone(" + JSONObject.quote("Autorisez KMS Player à installer des applis (écran qui vient de s'ouvrir), puis revenez et choisissez à nouveau « Installer ».") + ")");
                return;
            }
            java.io.File dir = new java.io.File(getCacheDir(), "update");
            dir.mkdirs();
            java.io.File f = new java.io.File(dir, "KMSPlayer.apk");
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

    private static final int REQ_IMG = 41;
    private String pickKind = "bg";

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != REQ_IMG) return;
        final Uri uri = res == RESULT_OK && data != null ? data.getData() : null;
        final String kind = pickKind;
        new Thread(() -> {
            String out = null;
            if (uri != null) {
                try { out = imageToDataUrl(uri, kind); } catch (Exception ignored) { }
            }
            final String js = "window.KMSImagePicked&&KMSImagePicked(" + (out == null ? "null" : JSONObject.quote(out)) + ")";
            ui.post(() -> web.evaluateJavascript(js, null));
        }).start();
    }

    /** Recadre la photo (fond 1920×1080, logo carré, tuile) et la renvoie en JPEG base64. */
    private String imageToDataUrl(Uri uri, String kind) throws Exception {
        int tw = "sq".equals(kind) ? 640 : "tile".equals(kind) ? 1080 : 1920;
        int th = "sq".equals(kind) ? 640 : "tile".equals(kind) ? 620 : 1080;
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = getContentResolver().openInputStream(uri)) { BitmapFactory.decodeStream(in, null, o); }
        int sample = 1;
        while (o.outWidth / (sample * 2) >= tw && o.outHeight / (sample * 2) >= th) sample *= 2;
        BitmapFactory.Options o2 = new BitmapFactory.Options();
        o2.inSampleSize = sample;
        Bitmap src;
        try (InputStream in = getContentResolver().openInputStream(uri)) { src = BitmapFactory.decodeStream(in, null, o2); }
        if (src == null) return null;
        int rot = 0;
        if (Build.VERSION.SDK_INT >= 24) {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                android.media.ExifInterface ex = new android.media.ExifInterface(in);
                int or = ex.getAttributeInt(android.media.ExifInterface.TAG_ORIENTATION, 1);
                rot = or == 6 ? 90 : or == 3 ? 180 : or == 8 ? 270 : 0;
            } catch (Exception ignored) { }
        }
        if (rot != 0) {
            Matrix m = new Matrix(); m.postRotate(rot);
            Bitmap r = Bitmap.createBitmap(src, 0, 0, src.getWidth(), src.getHeight(), m, true);
            if (r != src) src.recycle();
            src = r;
        }
        Bitmap dst = Bitmap.createBitmap(tw, th, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(dst);
        c.drawColor(Color.BLACK);
        float sc = Math.max((float) tw / src.getWidth(), (float) th / src.getHeight());
        float w = src.getWidth() * sc, h = src.getHeight() * sc;
        c.drawBitmap(src, null, new RectF((tw - w) / 2f, (th - h) / 2f, (tw + w) / 2f, (th + h) / 2f), new Paint(Paint.FILTER_BITMAP_FLAG));
        src.recycle();
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        dst.compress(Bitmap.CompressFormat.JPEG, 82, bo);
        dst.recycle();
        return "data:image/jpeg;base64," + Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP);
    }

    private static class TrackRef {
        int type, index, trackIndex; Tracks.Group group;
        TrackRef(int type, int index, Tracks.Group g, int ti) { this.type = type; this.index = index; this.group = g; this.trackIndex = ti; }
    }
    private final List<TrackRef> trackRefs = new ArrayList<>();
    private volatile String tracksJson = "[]";

    private void updateTracks(Tracks tracks) {
        trackRefs.clear();
        JSONArray out = new JSONArray();
        int n = 0;
        for (Tracks.Group g : tracks.getGroups()) {
            int t = g.getType();
            if (t != C.TRACK_TYPE_AUDIO && t != C.TRACK_TYPE_TEXT) continue;
            for (int i = 0; i < g.length; i++) {
                if (!g.isTrackSupported(i)) continue;
                Format f = g.getTrackFormat(i);
                TrackRef r = new TrackRef(t, n++, g, i);
                trackRefs.add(r);
                try {
                    JSONObject o = new JSONObject();
                    o.put("type", t == C.TRACK_TYPE_TEXT ? "TEXT" : "AUDIO");
                    o.put("index", r.index);
                    o.put("lang", f.language == null ? "" : f.language);
                    o.put("label", f.label == null ? "" : f.label);
                    o.put("selected", g.isTrackSelected(i));
                    out.put(o);
                } catch (Exception ignored) { }
            }
        }
        tracksJson = out.toString();
    }

    /* ---------- Télécommande : on traduit en codes Samsung pour l'interface ---------- */
    private static int samsungCode(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_BACK: return 10009;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: return 10252;
            case KeyEvent.KEYCODE_MEDIA_PLAY: return 415;
            case KeyEvent.KEYCODE_MEDIA_PAUSE: return 19;
            case KeyEvent.KEYCODE_MEDIA_STOP: return 413;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: return 417;
            case KeyEvent.KEYCODE_MEDIA_REWIND: return 412;
            case KeyEvent.KEYCODE_CHANNEL_UP:
            case KeyEvent.KEYCODE_PAGE_UP: return 427;
            case KeyEvent.KEYCODE_CHANNEL_DOWN:
            case KeyEvent.KEYCODE_PAGE_DOWN: return 428;
            case KeyEvent.KEYCODE_PROG_RED: return 403;
            case KeyEvent.KEYCODE_PROG_GREEN: return 404;
            case KeyEvent.KEYCODE_PROG_YELLOW: return 405;
            case KeyEvent.KEYCODE_PROG_BLUE: return 406;
            case KeyEvent.KEYCODE_INFO:
            case KeyEvent.KEYCODE_GUIDE:
            case KeyEvent.KEYCODE_MENU: return 457;
            default: return 0;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int code = samsungCode(e.getKeyCode());
        if (code != 0) {
            if (e.getAction() == KeyEvent.ACTION_DOWN) sendKey(code);
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() { sendKey(10009); }

    private void immersive() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    @Override
    protected void onStart() {
        super.onStart();
        immersive();
        if (resumeOnStart && player != null) player.play();
        resumeOnStart = false;
    }

    @Override
    protected void onStop() {
        if (player != null) { resumeOnStart = player.getPlayWhenReady() && currentUrl != null; player.pause(); }
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        ui.removeCallbacksAndMessages(null);
        if (player != null) { player.release(); player = null; }
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
