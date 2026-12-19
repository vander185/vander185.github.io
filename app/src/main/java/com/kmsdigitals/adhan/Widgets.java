package com.kmsdigitals.adhan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/** Widgets de l'écran d'accueil : mise à jour à chaque prière et à minuit (le compte à rebours tourne tout seul). */
final class Widgets {
    static final int TURQ = 0xFF5EE0D0, NAVY = 0xFF0B1424, WHITE = 0xFFFFFFFF, MUTED = 0xFFB9C7DD, DIM = 0xFF8C9BB4;
    private static final String[] HM = {"Mouharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Joumada al-Oula", "Joumada al-Thania",
            "Rajab", "Chaabane", "Ramadan", "Chawwal", "Dhou al-Qi'da", "Dhou al-Hijja"};

    static String hijri(long now) {
        int jd = (int) Math.floor(now / 86400000.0 + 2440587.5) + 1;
        if (Build.VERSION.SDK_INT >= 24) {
            try {
                android.icu.util.IslamicCalendar ic = new android.icu.util.IslamicCalendar();
                ic.setCalculationType(android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
                ic.setTimeInMillis(now);
                return ic.get(android.icu.util.Calendar.DAY_OF_MONTH) + " " + HM[ic.get(android.icu.util.Calendar.MONTH)] + " " + ic.get(android.icu.util.Calendar.YEAR);
            } catch (Throwable ignored) { }
        }
        int l = jd - 1948440 + 10632, n = (l - 1) / 10631;
        l = l - 10631 * n + 354;
        int j = ((10985 - l) / 5316) * ((50 * l) / 17719) + (l / 5670) * ((43 * l) / 15238);
        l = l - ((30 - j) / 15) * ((17719 * j) / 50) - (j / 16) * ((15238 * j) / 43) + 29;
        int m = (24 * l) / 709, d = l - (709 * m) / 24, y = 30 * n + j - 30;
        return d + " " + HM[Math.max(0, Math.min(11, m - 1))] + " " + y;
    }

    private static PendingIntent openApp(Context c) {
        Intent it = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 5, it, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }

    /** Heures du jour, de demain, index de la prochaine prière et son instant. */
    private static Object[] state(Context ctx, long now) throws Exception {
        JSONObject all = new JSONObject(Scheduler.prefs(ctx).getString("cfg", "{}"));
        JSONObject st = all.optJSONObject("settings"), loc = all.optJSONObject("loc");
        if (loc == null || !loc.has("lat")) return null;
        String method = st == null ? "12" : st.optString("method", "12");
        int asr = st == null ? 1 : st.optInt("asr", 1);
        Calendar c = Calendar.getInstance(); c.setTimeInMillis(now);
        long[] t = Prayer.day(st, c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH), loc.getDouble("lat"), loc.getDouble("lon"));
        c.add(Calendar.DAY_OF_MONTH, 1);
        long[] tm = Prayer.day(st, c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH), loc.getDouble("lat"), loc.getDouble("lon"));
        int idx = -1;
        for (int i = 0; i < 6; i++) if (i != 1 && t[i] > now) { idx = i; break; }
        long at = idx < 0 ? tm[0] : t[idx];
        JSONObject mq = st == null ? null : st.optJSONObject("mosque");
        String place = mq != null && st.optInt("mcy", 0) == Calendar.getInstance().get(Calendar.YEAR) ? mq.optString("name", "") : "";
        return new Object[]{t, tm, idx, at, place.isEmpty() ? loc.optString("city", "") : place};
    }

    private static void countdown(RemoteViews v, long at, long now) {
        long left = Math.max(0, at - now);
        if (Build.VERSION.SDK_INT >= 24) {
            v.setChronometer(R.id.w_cd, SystemClock.elapsedRealtime() + left, null, true);
            v.setChronometerCountDown(R.id.w_cd, true);
            v.setViewVisibility(R.id.w_cd, View.VISIBLE);
            v.setViewVisibility(R.id.w_cdtxt, View.GONE);
        } else {
            long min = (left + 59999) / 60000;
            v.setTextViewText(R.id.w_cdtxt, min >= 60 ? (min / 60) + " h " + String.format(Locale.FRANCE, "%02d", min % 60) : min + " min");
            v.setViewVisibility(R.id.w_cd, View.GONE);
            v.setViewVisibility(R.id.w_cdtxt, View.VISIBLE);
        }
    }

    static RemoteViews small(Context ctx, long now, float w, float h) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_small);
        /* Tout grandit avec le widget (base 150 × 60 dp), mais chaque texte est réduit
           si besoin pour tenir en entier dans la largeur disponible (rien n'est coupé). */
        float k = clamp(Math.min(w / 150f, h / 60f), 0.85f, 3.2f);
        float ik = Math.min(38 * k, Math.min(w * 0.26f, h * 0.7f));          /* rond de l'icône */
        float gap = ik * 0.26f;
        float colW = Math.max(40f, w - 26 * k - ik - gap - 6);                   /* largeur de la colonne de texte */
        int pad = px(ctx, 12 * k);
        v.setViewPadding(R.id.w_root, pad, px(ctx, 8 * k), px(ctx, 14 * k), px(ctx, 8 * k));
        if (Build.VERSION.SDK_INT >= 31) {
            v.setViewLayoutWidth(R.id.w_icon, ik, TypedValue.COMPLEX_UNIT_DIP);
            v.setViewLayoutHeight(R.id.w_icon, ik, TypedValue.COMPLEX_UNIT_DIP);
            v.setViewLayoutWidth(R.id.w_icon_img, ik * 0.58f, TypedValue.COMPLEX_UNIT_DIP);
            v.setViewLayoutHeight(R.id.w_icon_img, ik * 0.58f, TypedValue.COMPLEX_UNIT_DIP);
            v.setViewLayoutMargin(R.id.w_col, RemoteViews.MARGIN_LEFT, gap, TypedValue.COMPLEX_UNIT_DIP);
        }
        v.setOnClickPendingIntent(R.id.w_root, openApp(ctx));
        String next = "Ouvrez KMS Athan";
        int cdLen = 7;
        try {
            Object[] s = state(ctx, now);
            if (s == null) {
                v.setTextViewText(R.id.w_next, next); v.setTextViewText(R.id.w_in, "pour trouver votre position"); v.setViewVisibility(R.id.w_cd, View.GONE);
            } else {
                int idx = (int) s[2]; long at = (long) s[3];
                SimpleDateFormat f = new SimpleDateFormat("HH:mm", Locale.FRANCE);
                next = Prayer.FR[idx < 0 ? 0 : idx] + " " + f.format(new Date(at));
                v.setTextViewText(R.id.w_next, next);
                v.setTextViewText(R.id.w_in, "dans ");
                countdown(v, at, now);
                cdLen = at - now >= 3600000L ? 7 : 5;
            }
        } catch (Exception ignored) { }
        /* Tailles (dp) : la plus grande possible sans dépasser la largeur ni la hauteur */
        float label = Math.min(9 * k, colW / 11.8f);
        float nx = Math.min(18 * k, colW / (0.62f * Math.max(6, next.length())));
        float cd = Math.min(17 * k, colW / (1.8f + 0.6f * cdLen));
        float total = 1.25f * (label + nx + cd), room = h - 16 * k;
        if (total > room && room > 0) { float r = room / total; label *= r; nx *= r; cd *= r; }
        sp(v, R.id.w_label, label); sp(v, R.id.w_next, nx); sp(v, R.id.w_in, cd * 0.68f); sp(v, R.id.w_cd, cd); sp(v, R.id.w_cdtxt, cd);
        return v;
    }

    static RemoteViews large(Context ctx, long now, float w, float h) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_large);
        /* Tout grandit avec le widget : base 290 × 120 dp ; les heures restent dans leur case */
        float k = clamp(Math.min(w / 290f, h / 120f), 0.85f, 2.8f);
        float pad = 12 * k, cellW = (w - 2 * pad - 5 * 4 * k) / 6f;
        float tSize = Math.min(15 * k, cellW / 2.9f), nSize = Math.min(10 * k, cellW / 4.9f);
        float half = (w - 2 * pad) * 0.5f;
        float nxL = Math.min(13 * k, half / (0.62f * 11));
        float cdL = Math.min(16 * k, half / (1.8f + 0.6f * 7));
        sp(v, R.id.w_title, Math.min(13 * k, half / (0.6f * 20))); sp(v, R.id.w_date, Math.min(11 * k, half / (0.55f * 20))); sp(v, R.id.w_next, nxL);
        sp(v, R.id.w_in, cdL * 0.68f); sp(v, R.id.w_cd, cdL); sp(v, R.id.w_cdtxt, cdL);
        int[] nIds = {R.id.w_n0, R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4, R.id.w_n5};
        int[] tIds = {R.id.w_t0, R.id.w_t1, R.id.w_t2, R.id.w_t3, R.id.w_t4, R.id.w_t5};
        int[] cIds = {R.id.w_c0, R.id.w_c1, R.id.w_c2, R.id.w_c3, R.id.w_c4, R.id.w_c5};
        for (int i = 0; i < 6; i++) {
            sp(v, nIds[i], nSize); sp(v, tIds[i], tSize);
            if (Build.VERSION.SDK_INT >= 31 && i > 0) v.setViewLayoutMargin(cIds[i], RemoteViews.MARGIN_LEFT, 4 * k, TypedValue.COMPLEX_UNIT_DIP);
        }
        int p = px(ctx, pad);
        v.setViewPadding(R.id.w_root, p, p, p, p);
        v.setOnClickPendingIntent(R.id.w_root, openApp(ctx));
        try {
            Object[] s = state(ctx, now);
            if (s == null) { v.setTextViewText(R.id.w_title, "KMS Athan"); v.setTextViewText(R.id.w_next, "Ouvrez l'appli"); v.setViewVisibility(R.id.w_cd, View.GONE); v.setTextViewText(R.id.w_in, ""); return v; }
            long[] t = (long[]) s[0], tm = (long[]) s[1]; int idx = (int) s[2]; long at = (long) s[3]; String city = (String) s[4];
            SimpleDateFormat f = new SimpleDateFormat("HH:mm", Locale.FRANCE);
            v.setTextViewText(R.id.w_title, city.isEmpty() ? "KMS Athan" : "KMS Athan · " + city);
            v.setTextViewText(R.id.w_date, hijri(now) + " H");
            v.setTextViewText(R.id.w_next, Prayer.FR[idx < 0 ? 0 : idx] + " " + f.format(new Date(at)));
            countdown(v, at, now);
            int[] cells = {R.id.w_c0, R.id.w_c1, R.id.w_c2, R.id.w_c3, R.id.w_c4, R.id.w_c5};
            int[] ns = {R.id.w_n0, R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4, R.id.w_n5};
            int[] ts = {R.id.w_t0, R.id.w_t1, R.id.w_t2, R.id.w_t3, R.id.w_t4, R.id.w_t5};
            for (int i = 0; i < 6; i++) {
                boolean on = idx < 0 ? i == 0 : i == idx;
                boolean past = idx < 0 || t[i] <= now;
                long ti = idx < 0 && i == 0 ? tm[0] : t[i];
                v.setTextViewText(ts[i], f.format(new Date(ti)));
                v.setInt(cells[i], "setBackgroundResource", on ? R.drawable.w_cell_on : R.drawable.w_cell);
                v.setTextColor(ns[i], on ? NAVY : MUTED);
                v.setTextColor(ts[i], on ? NAVY : past ? DIM : WHITE);
            }
        } catch (Exception ignored) { }
        return v;
    }

    private static float clamp(float x, float lo, float hi) { return Math.max(lo, Math.min(hi, x)); }
    private static void sp(RemoteViews v, int id, float size) { v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_DIP, size); }
    private static int px(Context c, float dp) { return Math.round(dp * c.getResources().getDisplayMetrics().density); }

    /** Taille réelle du widget en dp (téléphone en portrait : largeur mini, hauteur maxi). */
    private static float[] size(AppWidgetManager m, int id, float dw, float dh) {
        Bundle o = m.getAppWidgetOptions(id);
        float w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        float h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        return new float[]{w > 0 ? w : dw, h > 0 ? h : dh};
    }

    static void update(Context ctx, AppWidgetManager m, int id, boolean isLarge, long now) {
        float[] s = isLarge ? size(m, id, 290, 120) : size(m, id, 150, 60);
        m.updateAppWidget(id, isLarge ? large(ctx, now, s[0], s[1]) : small(ctx, now, s[0], s[1]));
    }

    static void updateAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        long now = System.currentTimeMillis();
        int[] a = m.getAppWidgetIds(new ComponentName(ctx, WidgetSmall.class));
        int[] b = m.getAppWidgetIds(new ComponentName(ctx, WidgetLarge.class));
        for (int id : a) update(ctx, m, id, false, now);
        for (int id : b) update(ctx, m, id, true, now);
        scheduleRefresh(ctx, a.length + b.length > 0, now);
    }

    /** Prochain rafraîchissement : à la prochaine prière (ou à minuit, si c'est plus tôt). */
    private static void scheduleRefresh(Context ctx, boolean any, long now) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Intent it = new Intent(ctx, WidgetTick.class);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 3, it, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        if (!any) { am.cancel(pi); return; }
        Calendar mid = Calendar.getInstance(); mid.setTimeInMillis(now);
        mid.add(Calendar.DAY_OF_MONTH, 1); mid.set(Calendar.HOUR_OF_DAY, 0); mid.set(Calendar.MINUTE, 0); mid.set(Calendar.SECOND, 5); mid.set(Calendar.MILLISECOND, 0);
        long next = mid.getTimeInMillis();
        try { Object[] s = state(ctx, now); if (s != null) next = Math.min(next, (long) s[3] + 1000); } catch (Exception ignored) { }
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        if (Build.VERSION.SDK_INT >= 23) { if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC, next, pi); else am.setAndAllowWhileIdle(AlarmManager.RTC, next, pi); }
        else am.setExact(AlarmManager.RTC, next, pi);
    }
}
