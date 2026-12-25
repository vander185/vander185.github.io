package com.kmsdigitals.adhan;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.util.SizeF;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.Calendar;

/** ESSAI SEULEMENT : pose de vrais widgets KMS Athan, aux tailles demandées, sur un faux écran d'accueil. */
public class EssaiWidgets extends Activity {
    private AppWidgetHost host;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (getIntent().getBooleanExtra("couche", false) && getResources().getConfiguration().orientation != android.content.res.Configuration.ORIENTATION_LANDSCAPE) {
            setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE); return; /* l'écran se couche, puis tout recommence */
        }
        String nom = getIntent().getStringExtra("mosquee");
        int an = Calendar.getInstance().get(Calendar.YEAR);
        try {
            org.json.JSONObject st = new org.json.JSONObject().put("method", "12").put("asr", 1);
            if (nom != null) st.put("mosque", new org.json.JSONObject().put("name", nom)).put("mcy", an);
            String iq = getIntent().getStringExtra("iqama"); /* « secondes avant l'athan de Maghrib, délai en minutes [, heure de Jumu'a] » */
            if (iq != null) {
                String[] z = iq.split(","); long mg = System.currentTimeMillis() + Long.parseLong(z[0]) * 1000L;
                String[] h = new String[6]; long[] ec = {-34200000L, -27000000L, -14400000L, -8220000L, 0, 7200000L};
                for (int i = 0; i < 6; i++) h[i] = new java.text.SimpleDateFormat("HH:mm", java.util.Locale.FRANCE).format(new java.util.Date(mg + ec[i]));
                org.json.JSONArray cal = new org.json.JSONArray(), miq = new org.json.JSONArray();
                for (int m = 0; m < 12; m++) {
                    org.json.JSONObject a = new org.json.JSONObject(), q = new org.json.JSONObject();
                    for (int j = 1; j <= 31; j++) { a.put("" + j, new org.json.JSONArray(java.util.Arrays.asList(h))); q.put("" + j, new org.json.JSONArray(java.util.Arrays.asList("+10", "+10", "+10", "+" + z[1], "+10"))); }
                    cal.put(a); miq.put(q);
                }
                st.put("mcal", cal).put("miq", miq).put("mcy", an).put("mju", z.length > 2 ? z[2] : "").put("mjd", false);
                Log.i("ESSAI", "heures " + java.util.Arrays.toString(h) + " maintenant " + new java.util.Date());
            }
            org.json.JSONObject loc = new org.json.JSONObject().put("lat", 50.8503).put("lon", 4.3517).put("city", "Bruxelles");
            boolean vide = getIntent().getBooleanExtra("vide", false);
            String couleur = getIntent().getStringExtra("couleur"); if (couleur != null) Scheduler.prefs(this).edit().putString("theme", couleur).apply();
            Scheduler.prefs(this).edit().putString("cfg", vide ? "{}" : new org.json.JSONObject().put("settings", st).put("loc", loc).toString())
                .putString("quran", new org.json.JSONObject().put("riw", "warsh").put("font", "magh").put("lastBy", new org.json.JSONObject().put("warsh", new org.json.JSONObject().put("page", getIntent().getIntExtra("page", 293)))).toString()).commit();
        } catch (Exception e) { Log.e("ESSAI", "cfg", e); }
        boolean clair = getIntent().getBooleanExtra("clair", false);
        FrameLayout root = new FrameLayout(this);
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR, clair ? new int[]{0xFFF4E9DA, 0xFFBFD6E8, 0xFFE9C9B5} : new int[]{0xFF31506F, 0xFF7A6A8E, 0xFF1B2D3F}));
        setContentView(root);
        host = new AppWidgetHost(getApplicationContext(), 4242);
        host.deleteHost();
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        float d = getResources().getDisplayMetrics().density;
        /* liste : Classe,x,y,l,h;… en dp */
        for (String s : getIntent().getStringExtra("liste").split(";")) {
            String[] p = s.split(",");
            int x = Integer.parseInt(p[1]), y = Integer.parseInt(p[2]), w = Integer.parseInt(p[3]), h = Integer.parseInt(p[4]);
            int wl = w, hl = h; /* taille quand l'écran est couché */
            if (p.length > 8) { wl = Integer.parseInt(p[7]); hl = Integer.parseInt(p[8]); }
            int id = host.allocateAppWidgetId();
            Bundle o = new Bundle();
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, w); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, wl);
            o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, hl); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, h);
            if (Build.VERSION.SDK_INT >= 31) { ArrayList<SizeF> z = new ArrayList<>(); z.add(new SizeF(w, h)); if (wl != w || hl != h) z.add(new SizeF(wl, hl)); o.putParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES, z); }
            boolean ok = m.bindAppWidgetIdIfAllowed(id, new ComponentName(this, "com.kmsdigitals.adhan." + p[0]), o);
            Log.i("ESSAI", p[0] + " " + w + "x" + h + " posé=" + ok);
            if (!ok) continue;
            AppWidgetHostView v = host.createView(getApplicationContext(), id, m.getAppWidgetInfo(id));
            v.setPadding(0, 0, 0, 0);
            if (Build.VERSION.SDK_INT >= 31) { /* comme l'écran d'accueil : coins arrondis */
                float r = getResources().getDimension(android.R.dimen.system_app_widget_background_radius);
                v.setOutlineProvider(new android.view.ViewOutlineProvider() { @Override public void getOutline(View q, android.graphics.Outline g) { g.setRoundRect(0, 0, q.getWidth(), q.getHeight(), r); } });
                v.setClipToOutline(true);
            }
            if (p.length > 8 && getResources().getConfiguration().orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE) { x = Integer.parseInt(p[5]); y = Integer.parseInt(p[6]); w = wl; h = hl; }
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(Math.round(w * d), Math.round(h * d));
            lp.leftMargin = Math.round(x * d); lp.topMargin = Math.round(y * d);
            root.addView(v, lp);
        }
        host.startListening();
        root.postDelayed(() -> { StringBuilder t = new StringBuilder(); controle(root, t); Log.i("ESSAI", "FINI " + getIntent().getStringExtra("page_nom") + " densite=" + d + t); }, getIntent().getIntExtra("attente", 5000));
    }

    /** Cherche les textes coupés */
    private void controle(View v, StringBuilder o) {
        if (v instanceof TextView && v.isShown()) {
            TextView t = (TextView) v; android.text.Layout l = t.getLayout();
            if (l != null && t.getText().length() > 0) {
                float larg = 0; for (int i = 0; i < l.getLineCount(); i++) larg = Math.max(larg, l.getLineWidth(i));
                boolean coupe = larg > t.getWidth() - t.getPaddingLeft() - t.getPaddingRight() + 1 || l.getHeight() > t.getHeight() - t.getPaddingTop() - t.getPaddingBottom() + 2 || l.getEllipsisCount(0) > 0;
                if (coupe) Log.w("ESSAI", "COUPE « " + t.getText() + " » " + Math.round(larg) + "x" + l.getHeight() + " dans " + t.getWidth() + "x" + t.getHeight());
            }
        }
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) controle(((ViewGroup) v).getChildAt(i), o);
    }

    @Override protected void onDestroy() { super.onDestroy(); if (host != null) try { host.stopListening(); } catch (Exception ignored) { } }
}
