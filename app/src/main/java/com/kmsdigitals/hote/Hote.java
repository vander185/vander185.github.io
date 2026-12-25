package com.kmsdigitals.hote;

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

/** ESSAI SEULEMENT : pose de vrais widgets KMS Athan, aux tailles demandées, sur un faux écran d'accueil. */
public class Hote extends Activity {
    private AppWidgetHost host;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (getIntent().getBooleanExtra("couche", false) && getResources().getConfiguration().orientation != android.content.res.Configuration.ORIENTATION_LANDSCAPE) {
            setRequestedOrientation(android.content.pm.ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE); return; /* l'écran se couche, puis tout recommence */
        }
        boolean clair = getIntent().getBooleanExtra("clair", false);
        FrameLayout root = new FrameLayout(this);
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR, clair ? new int[]{0xFFF4E9DA, 0xFFBFD6E8, 0xFFE9C9B5} : new int[]{0xFF31506F, 0xFF7A6A8E, 0xFF1B2D3F}));
        setContentView(root);
        host = new AppWidgetHost(getApplicationContext(), 4242) { /* la marge du système est remise à chaque mise à jour de l'appli : on l'enlève à chaque fois */
            @Override protected AppWidgetHostView onCreateView(android.content.Context c, int id, android.appwidget.AppWidgetProviderInfo i) {
                return new AppWidgetHostView(c) { @Override public void setAppWidget(int n, android.appwidget.AppWidgetProviderInfo p) { super.setAppWidget(n, p); setPadding(0, 0, 0, 0); } };
            }
        };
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
            boolean ok = m.bindAppWidgetIdIfAllowed(id, new ComponentName("com.kmsdigitals.adhan", "com.kmsdigitals.adhan." + p[0]), o);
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
        root.postDelayed(() -> { StringBuilder t = new StringBuilder(); controle(root, t); lire(root); Log.i("ESSAI", "FINI " + getIntent().getStringExtra("page_nom") + " densite=" + d + t); }, getIntent().getIntExtra("attente", 5000));
    }

    @Override protected void onNewIntent(android.content.Intent i) {
        super.onNewIntent(i); View r = getWindow().getDecorView(); StringBuilder t = new StringBuilder();
        r.postDelayed(() -> { controle(r, t); lire(r); Log.i("ESSAI", "FINI " + i.getStringExtra("page_nom")); }, i.getIntExtra("attente", 1500));
    }
    private void lire(View v) {
        if (v instanceof AppWidgetHostView) { StringBuilder o = new StringBuilder(); mots(v, o); Log.i("ESSAI", "WIDGET " + ((AppWidgetHostView) v).getAppWidgetInfo().provider.getShortClassName() + " :" + o); return; }
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) lire(((ViewGroup) v).getChildAt(i));
    }
    private void mots(View v, StringBuilder o) {
        if (!v.isShown()) return;
        if (v instanceof TextView && ((TextView) v).getText().length() > 0) o.append(" | ").append(((TextView) v).getText());
        if (v instanceof ViewGroup) for (int i = 0; i < ((ViewGroup) v).getChildCount(); i++) mots(((ViewGroup) v).getChildAt(i), o);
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
