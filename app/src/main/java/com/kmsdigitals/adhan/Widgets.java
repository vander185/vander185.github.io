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
    /** Date de l'hégire du jour, avec le décalage choisi dans l'appli */
    static String hijri(Context c, long now) { return new Hijri(c, now).text(); }

    /** Date du jour pour le petit widget : « mardi 22 décembre », avec la date de l'hégire s'il y a la place */
    private static String shortDate(Context c, long now, float width) {
        Hijri h = new Hijri(c, now);
        Calendar d = h.today();
        int day = d.get(Calendar.DAY_OF_MONTH), wd = d.get(Calendar.DAY_OF_WEEK) - 1, mo = d.get(Calendar.MONTH);
        String full = Hijri.day(d);
        if (width < 130f) return width < 90f ? Hijri.DAYS[wd].substring(0, 3) + ". " + day + " " + Hijri.MONTHS[mo] : full;
        int[] p = h.parts(d);
        return (width < 200f ? Hijri.DAYS[wd].substring(0, 3) + ". " + day + " " + SHORT[mo] : full) + " · " + p[0] + " " + Hijri.HM[p[1] - 1];
    }
    /** Nom trop long même en tout petit (6 sp) : raccourci avec « … », sinon Android n'en montre que la fin */
    private static String fit(String name, float width) {
        int max = Math.max(8, (int) (width / 3.9f));
        return name.length() <= max ? name : name.substring(0, max - 1).trim() + "…";
    }
    private static final String[] SHORT = {"janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."};

    /** Ouvre l'appli directement sur une page (« calendar » ou « quran ») */
    static PendingIntent openPage(Context c, String page) {
        Intent it = new Intent(c, MainActivity.class).setAction("com.kmsdigitals.adhan.OPEN_" + page).putExtra("page", page).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, "quran".equals(page) ? 7 : 6, it, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }

    static PendingIntent openApp(Context c) {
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
            v.setChronometer(R.id.w_cd, SystemClock.elapsedRealtime() + left, "dans %s", true);
            v.setChronometerCountDown(R.id.w_cd, true);
            v.setViewVisibility(R.id.w_cd, View.VISIBLE);
            v.setViewVisibility(R.id.w_cdtxt, View.GONE);
        } else {
            long min = (left + 59999) / 60000;
            v.setTextViewText(R.id.w_cdtxt, "dans " + (min >= 60 ? (min / 60) + " h " + String.format(Locale.FRANCE, "%02d", min % 60) : min + " min"));
            v.setViewVisibility(R.id.w_cd, View.GONE);
            v.setViewVisibility(R.id.w_cdtxt, View.VISIBLE);
        }
    }

    private static void noCountdown(RemoteViews v, String msg) {
        v.setViewVisibility(R.id.w_cd, View.GONE);
        v.setViewVisibility(R.id.w_cdtxt, View.VISIBLE);
        v.setTextViewText(R.id.w_cdtxt, msg);
    }

    /* Android 8 et plus : chaque texte se réduit tout seul pour tenir dans sa place (autoSize dans le layout).
       Avant Android 8 : tailles calculées ici, prudentes, pour ne jamais couper. */
    static RemoteViews small(Context ctx, long now, float w, float h) {
        /* Widget carré ou plus haut que large : logo en haut et texte en dessous (tout est plus grand) */
        boolean tall = h > w * 0.62f;
        RemoteViews v = new RemoteViews(ctx.getPackageName(), tall ? R.layout.widget_small_tall : R.layout.widget_small);
        float logo = tall ? Math.min(w - 24f, (h - 20f) * 0.52f) : Math.max(30f, Math.min(h - 12f, w * 0.36f));
        if (!tall && Build.VERSION.SDK_INT >= 31) v.setViewLayoutWidth(R.id.w_logo, logo, TypedValue.COMPLEX_UNIT_DIP);
        Motif.small(ctx, v, w, h, tall || Build.VERSION.SDK_INT >= 31 ? logo : 52f, tall); /* avant Android 12, le logo garde la largeur du layout */
        v.setOnClickPendingIntent(R.id.w_root, openApp(ctx));
        String place = "Prochaine prière", next = "Ouvrez KMS Athan";
        try {
            Object[] s = state(ctx, now);
            if (s == null) noCountdown(v, "pour trouver votre position");
            else {
                int idx = (int) s[2]; long at = (long) s[3];
                if (!((String) s[4]).isEmpty()) place = (String) s[4];
                next = Prayer.FR[idx < 0 ? 0 : idx] + " " + new SimpleDateFormat("HH:mm", Locale.FRANCE).format(new Date(at));
                countdown(v, at, now);
            }
        } catch (Exception ignored) { }
        float col = tall ? w - 24f : w - 28f - logo;
        String date = shortDate(ctx, now, col);
        place = fit(place, col);
        v.setTextViewText(R.id.w_place, place);
        v.setTextViewText(R.id.w_date, date);
        v.setTextViewText(R.id.w_next, next);
        if (Build.VERSION.SDK_INT < 26) {
            float colW = Math.max(40f, col), rows = tall ? Math.max(30f, (h - 20f) * 0.48f) : Math.max(30f, h - 12f);
            sp(v, R.id.w_place, Math.min(rows * 0.17f, colW / (0.66f * Math.max(8, place.length()))));
            sp(v, R.id.w_date, Math.min(rows * 0.16f, colW / (0.6f * Math.max(8, date.length()))));
            sp(v, R.id.w_next, Math.min(rows * 0.26f, colW / (0.66f * Math.max(8, next.length()))));
            float cd = Math.min(rows * 0.18f, colW / (0.66f * 13));
            sp(v, R.id.w_cd, cd); sp(v, R.id.w_cdtxt, cd);
        }
        return v;
    }

    static RemoteViews large(Context ctx, long now, float w, float h) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_large);
        float head = (h - 28f) * 0.44f;
        float logo = Math.max(30f, Math.min(head, w * 0.2f));
        if (Build.VERSION.SDK_INT >= 31) v.setViewLayoutWidth(R.id.w_logo, logo, TypedValue.COMPLEX_UNIT_DIP);
        Motif.large(ctx, v, w, h, Build.VERSION.SDK_INT >= 31 ? logo : 50f);
        v.setOnClickPendingIntent(R.id.w_root, openApp(ctx));
        int[] cells = {R.id.w_c0, R.id.w_c1, R.id.w_c2, R.id.w_c3, R.id.w_c4, R.id.w_c5};
        int[] ns = {R.id.w_n0, R.id.w_n1, R.id.w_n2, R.id.w_n3, R.id.w_n4, R.id.w_n5};
        int[] ts = {R.id.w_t0, R.id.w_t1, R.id.w_t2, R.id.w_t3, R.id.w_t4, R.id.w_t5};
        /* Même taille pour toutes les cases : calculée sur le nom le plus long (Chourouk) et sur « 00:00 » */
        float cellW = (w - 20f - 20f) / 6f - 6f, cellH = (h - 28f) * 0.56f - 8f;
        float nSize = Math.max(6f, Math.min(cellH * 0.30f, cellW / (0.6f * 8.4f)));
        float tSize = Math.max(7f, Math.min(cellH * 0.46f, cellW / 3.0f));
        for (int i = 0; i < 6; i++) { sp(v, ns[i], nSize); sp(v, ts[i], tSize); }
        if (Build.VERSION.SDK_INT < 26) {
            float half = (w - 36f - logo) / 2f;
            sp(v, R.id.w_place, Math.min(head * 0.3f, half / (0.66f * 16))); sp(v, R.id.w_greg, Math.min(head * 0.24f, half / (0.6f * 18))); sp(v, R.id.w_date, Math.min(head * 0.22f, half / (0.6f * 16)));
            float nx = Math.min(head * 0.34f, half / (0.66f * 13)); sp(v, R.id.w_next, nx); sp(v, R.id.w_cd, nx); sp(v, R.id.w_cdtxt, nx);
        }
        v.setTextViewText(R.id.w_greg, Hijri.day(new Hijri(ctx, now).today()));
        try {
            Object[] s = state(ctx, now);
            if (s == null) { v.setTextViewText(R.id.w_place, "KMS Athan"); v.setTextViewText(R.id.w_date, hijri(ctx, now) + " H"); v.setTextViewText(R.id.w_next, "Ouvrez l'appli"); noCountdown(v, ""); return v; }
            long[] t = (long[]) s[0], tm = (long[]) s[1]; int idx = (int) s[2]; long at = (long) s[3]; String place = (String) s[4];
            SimpleDateFormat f = new SimpleDateFormat("HH:mm", Locale.FRANCE);
            place = place.isEmpty() ? "KMS Athan" : fit(place, (w - 36f - logo) * 0.53f);
            v.setTextViewText(R.id.w_place, place);
            if (Build.VERSION.SDK_INT < 26) sp(v, R.id.w_place, Math.min(head * 0.3f, (w - 36f - logo) * 0.53f / (0.6f * Math.max(16, place.length()))));
            v.setTextViewText(R.id.w_date, hijri(ctx, now) + " H");
            v.setTextViewText(R.id.w_next, Prayer.FR[idx < 0 ? 0 : idx] + " " + f.format(new Date(at)));
            countdown(v, at, now);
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
    static void sp(RemoteViews v, int id, float size) { v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_DIP, size); }
    private static int px(Context c, float dp) { return Math.round(dp * c.getResources().getDisplayMetrics().density); }

    /** Taille réelle du widget en dp (téléphone en portrait : largeur mini, hauteur maxi). */
    static float[] size(AppWidgetManager m, int id, float dw, float dh) {
        Bundle o = m.getAppWidgetOptions(id);
        float w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        float h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        return new float[]{w > 0 ? w : dw, h > 0 ? h : dh};
    }

    interface Dessin { RemoteViews taille(float w, float h); }

    /** Pose le widget, dessiné pour l'écran debout et, si l'écran d'accueil lui donne une autre taille couché (tablette), aussi pour celle-là : rien n'est étiré. */
    static void put(AppWidgetManager m, int id, float dw, float dh, Dessin d) {
        float[] p = size(m, id, dw, dh);
        Bundle o = m.getAppWidgetOptions(id);
        float w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, 0);
        float h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        if (w > 0 && h > 0 && (Math.abs(w - p[0]) >= 8 || Math.abs(h - p[1]) >= 8)) try {
            long t0 = SystemClock.elapsedRealtime(); RemoteViews a = d.taille(w, h), b = d.taille(p[0], p[1]); long t1 = SystemClock.elapsedRealtime();
            m.updateAppWidget(id, new RemoteViews(a, b)); android.util.Log.i("ESSAI", "envoyé " + id + " deux dessins " + (t1 - t0) + " ms, envoi " + (SystemClock.elapsedRealtime() - t1) + " ms");
            return;
        } catch (RuntimeException ignored) { android.util.Log.w("ESSAI", "trop lourd " + id + " " + ignored); } /* deux dessins trop lourds pour ce téléphone : seulement debout */
        m.updateAppWidget(id, d.taille(p[0], p[1]));
    }

    static void update(Context ctx, AppWidgetManager m, int id, boolean isLarge, long now) {
        if (isLarge) put(m, id, 290, 120, (w, h) -> large(ctx, now, w, h));
        else put(m, id, 150, 60, (w, h) -> small(ctx, now, w, h));
    }

    static void updateAll(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        long now = System.currentTimeMillis();
        int[] a = m.getAppWidgetIds(new ComponentName(ctx, WidgetSmall.class));
        int[] b = m.getAppWidgetIds(new ComponentName(ctx, WidgetLarge.class));
        for (int id : a) update(ctx, m, id, false, now);
        for (int id : b) update(ctx, m, id, true, now);
        int[] cal = WidgetCalendar.ids(ctx, m);
        for (int id : cal) WidgetCalendar.update(ctx, m, id, 0);
        scheduleRefresh(ctx, a.length + b.length + cal.length > 0, now);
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
