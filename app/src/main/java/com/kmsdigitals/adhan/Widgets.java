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

/** Widgets de l'écran d'accueil : mise à jour à chaque athan, à chaque iqama et à minuit (les comptes à rebours tournent tout seuls). */
final class Widgets {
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

    /** Ce qu'il y a à montrer maintenant */
    private static final class Etat {
        long[] t, tm, q;            /* athans du jour et de demain, iqamas du jour (0 : pas donnée par la mosquée) */
        int idx = -1; long at, iq;  /* prochaine prière (-1 : Fajr de demain), son athan, son iqama */
        boolean ju, ven;            /* la prochaine « iqama » est la Jumu'a ; aujourd'hui, Duhr est la Jumu'a */
        int wi = -1; long wt, wq;   /* athan fait, prière pas encore commencée : laquelle, son athan, son iqama */
        boolean wju, veille;        /* ... c'est la Jumu'a ; c'est l'Isha d'hier (iqama après minuit) */
        String place;
    }
    private static Etat state(Context ctx, long now) throws Exception {
        JSONObject all = new JSONObject(Scheduler.prefs(ctx).getString("cfg", "{}"));
        JSONObject st = all.optJSONObject("settings"), loc = all.optJSONObject("loc");
        if (loc == null || !loc.has("lat")) return null;
        double lat = loc.getDouble("lat"), lon = loc.getDouble("lon");
        Etat e = new Etat();
        long[][] t = new long[3][], q = new long[3][]; boolean[] ju = new boolean[3];
        for (int o = 0; o < 3; o++) { /* hier, aujourd'hui, demain */
            Calendar c = Calendar.getInstance(); c.setTimeInMillis(now); c.add(Calendar.DAY_OF_MONTH, o - 1);
            int y = c.get(Calendar.YEAR), m = c.get(Calendar.MONTH) + 1, d = c.get(Calendar.DAY_OF_MONTH);
            t[o] = Prayer.day(st, y, m, d, lat, lon); q[o] = Prayer.iqama(st, y, m, d, t[o]); ju[o] = Prayer.jumua(st, y, m, d);
        }
        e.t = t[1]; e.tm = t[2]; e.q = q[1]; e.ven = ju[1];
        for (int i = 0; i < 6; i++) if (i != 1 && e.t[i] > now) { e.idx = i; break; }
        e.at = e.idx < 0 ? e.tm[0] : e.t[e.idx];
        e.iq = e.idx < 0 ? q[2][0] : e.q[e.idx];
        e.ju = e.idx == 2 && ju[1];
        for (int o = 0; o < 2; o++) for (int i = 0; i < 6; i++)
            if (t[o][i] <= now && q[o][i] > now && (e.wi < 0 || q[o][i] < e.wq)) { e.wi = i; e.wt = t[o][i]; e.wq = q[o][i]; e.wju = i == 2 && ju[o]; e.veille = o == 0; }
        JSONObject mq = st == null ? null : st.optJSONObject("mosque");
        String place = mq != null && st.optInt("mcy", 0) == Calendar.getInstance().get(Calendar.YEAR) ? mq.optString("name", "") : "";
        e.place = place.isEmpty() ? loc.optString("city", "") : place;
        return e;
    }
    private static String hm(long t) { return new SimpleDateFormat("HH:mm", Locale.FRANCE).format(new Date(t)); }
    private static String nom(boolean jumua) { return jumua ? "Jumu’a" : "Iqama"; }

    /** Compte à rebours qui tourne tout seul (cd), ou texte (txt) avant Android 7 */
    private static void countdown(RemoteViews v, int cd, int txt, String avant, int color, long at, long now) {
        long left = Math.max(0, at - now);
        if (Build.VERSION.SDK_INT >= 24) {
            v.setChronometer(cd, SystemClock.elapsedRealtime() + left, avant + "%s", true);
            v.setChronometerCountDown(cd, true);
            v.setTextColor(cd, color);
            v.setViewVisibility(cd, View.VISIBLE);
            v.setViewVisibility(txt, View.GONE);
        } else {
            long min = (left + 59999) / 60000;
            text(v, cd, txt, avant + (min >= 60 ? (min / 60) + " h " + String.format(Locale.FRANCE, "%02d", min % 60) : min + " min"), color);
        }
    }
    /** Texte fixe à la place du compte à rebours ; null : ligne enlevée */
    private static void text(RemoteViews v, int cd, int txt, String s, int color) {
        v.setViewVisibility(cd, View.GONE);
        v.setViewVisibility(txt, s == null ? View.GONE : View.VISIBLE);
        if (s != null) { v.setTextViewText(txt, s); v.setTextColor(txt, color); }
    }
    /** Prière et ses deux comptes à rebours : avant l'athan, « dans … » puis « Iqama dans … » ; après l'athan, « Iqama dans … » en grand jusqu'à l'iqama. */
    private static String fill(Context ctx, RemoteViews v, Etat e, long now, boolean line, float row) {
        String next = Prayer.FR[Math.max(0, e.idx)] + " " + hm(e.at);
        Th c = Th.of(ctx);
        /* « puis Isha … » reste plus petit que le compte à rebours de l'iqama : un peu d'air au-dessus et en dessous */
        int air = e.wi >= 0 && Build.VERSION.SDK_INT >= 26 ? px(ctx, row * 0.17f) : 0; /* avant Android 8, sa taille est déjà calculée plus petite */
        v.setViewPadding(R.id.w_iqtxt, 0, air, 0, air);
        if (e.wi >= 0) {
            countdown(v, R.id.w_cd, R.id.w_cdtxt, nom(e.wju) + " dans ", c.gold, e.wq, now);
            text(v, R.id.w_iq, R.id.w_iqtxt, line ? "puis " + next : null, c.mut);
            return Prayer.FR[e.wi] + " " + hm(e.wt);
        }
        countdown(v, R.id.w_cd, R.id.w_cdtxt, "dans ", c.acc, e.at, now);
        if (line && e.iq > e.at) countdown(v, R.id.w_iq, R.id.w_iqtxt, nom(e.ju) + " dans ", c.gold, e.iq, now);
        else text(v, R.id.w_iq, R.id.w_iqtxt, line && e.ju && e.iq > 0 ? "Jumu’a à " + hm(e.iq) : null, c.gold);
        return next;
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
        float rows = tall ? Math.max(30f, (h - 20f) * 0.48f) : Math.max(30f, h - 12f);
        boolean line = rows >= 60f, five = false, wait = false; /* assez de hauteur pour une cinquième ligne */
        Th c = Th.of(ctx);
        v.setTextColor(R.id.w_place, c.acc); v.setTextColor(R.id.w_date, c.mut); v.setTextColor(R.id.w_next, c.txt);
        text(v, R.id.w_cd, R.id.w_cdtxt, "", c.acc); text(v, R.id.w_iq, R.id.w_iqtxt, null, c.gold);
        try {
            Etat e = state(ctx, now);
            if (e == null) text(v, R.id.w_cd, R.id.w_cdtxt, "pour trouver votre position", c.acc);
            else {
                if (!e.place.isEmpty()) place = e.place;
                next = fill(ctx, v, e, now, line, rows / 6f);
                five = line && (e.wi >= 0 || e.iq > 0); wait = e.wi >= 0;
            }
        } catch (Exception ignored) { }
        float col = tall ? w - 24f : w - 28f - logo;
        String date = shortDate(ctx, now, col);
        place = fit(place, col);
        v.setTextViewText(R.id.w_place, place);
        v.setTextViewText(R.id.w_date, date);
        v.setTextViewText(R.id.w_next, next);
        if (Build.VERSION.SDK_INT < 26) {
            float colW = Math.max(40f, col);
            if (five) rows /= 1.2f;
            sp(v, R.id.w_place, Math.min(rows * 0.17f, colW / (0.74f * Math.max(8, place.length()))));
            sp(v, R.id.w_date, Math.min(rows * 0.16f, colW / (0.6f * Math.max(8, date.length()))));
            sp(v, R.id.w_next, Math.min(rows * 0.26f, colW / (0.66f * Math.max(8, next.length()))));
            float cd = Math.min(rows * 0.18f, colW / (0.66f * (wait ? 18 : 13)));
            sp(v, R.id.w_cd, cd); sp(v, R.id.w_cdtxt, cd);
            float iq = Math.min(rows * 0.16f, colW / (0.62f * 18)); sp(v, R.id.w_iq, iq); sp(v, R.id.w_iqtxt, iq);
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
        int[] is = {R.id.w_i0, R.id.w_i1, R.id.w_i2, R.id.w_i3, R.id.w_i4, R.id.w_i5};
        Etat e = null;
        try { e = state(ctx, now); } catch (Exception ignored) { }
        boolean line = head >= 36f;
        /* Même taille pour toutes les cases : calculée sur le nom le plus long (Chourouk) et sur « 00:00 » */
        float cellW = (w - 20f - 20f) / 6f - 6f, cellH = (h - 28f) * 0.56f - 8f;
        /* Délai de l'iqama sous chaque heure (« +10 min »), si la mosquée le donne et si la case est assez haute */
        boolean delais = false;
        if (e != null && cellH >= 40f) for (long x : e.q) if (x > 0) delais = true;
        float part = delais ? cellH / 1.34f : cellH;
        float nSize = Math.max(6f, Math.min(part * 0.30f, cellW / (0.6f * 8.4f)));
        float tSize = Math.max(7f, Math.min(part * 0.46f, cellW / 3.0f));
        float iSize = Math.max(6f, Math.min(part * 0.27f, cellW / (0.62f * 7f)));
        for (int i = 0; i < 6; i++) { sp(v, ns[i], nSize); sp(v, ts[i], tSize); sp(v, is[i], iSize); v.setViewVisibility(is[i], delais ? View.VISIBLE : View.GONE); }
        Th c = Th.of(ctx);
        v.setTextColor(R.id.w_place, c.txt); v.setTextColor(R.id.w_greg, c.txt); v.setTextColor(R.id.w_date, c.mut); v.setTextColor(R.id.w_next, c.acc);
        for (int i = 0; i < 6; i++) { v.setInt(cells[i], "setBackgroundResource", c.cell); v.setTextColor(ns[i], c.mut); v.setTextColor(ts[i], c.txt); }
        if (Build.VERSION.SDK_INT < 26) {
            float half = (w - 36f - logo) / 2f;
            sp(v, R.id.w_place, Math.min(head * 0.3f, half / (0.66f * 16))); sp(v, R.id.w_greg, Math.min(head * 0.24f, half / (0.6f * 18))); sp(v, R.id.w_date, Math.min(head * 0.22f, half / (0.6f * 16)));
            float nx = Math.min(head * 0.31f, half / (0.66f * 13)); sp(v, R.id.w_next, nx); 
            float cd = Math.min(head * 0.25f, half / (0.62f * 16)); sp(v, R.id.w_cd, cd); sp(v, R.id.w_cdtxt, cd); sp(v, R.id.w_iq, Math.min(head * 0.21f, half / (0.62f * 18))); sp(v, R.id.w_iqtxt, Math.min(head * 0.21f, half / (0.62f * 18)));
        }
        v.setTextViewText(R.id.w_greg, Hijri.day(new Hijri(ctx, now).today()));
        try {
            if (e == null) {
                v.setTextViewText(R.id.w_place, "KMS Athan"); v.setTextViewText(R.id.w_date, hijri(ctx, now) + " H"); v.setTextViewText(R.id.w_next, "Ouvrez l'appli");
                text(v, R.id.w_cd, R.id.w_cdtxt, "", c.acc); text(v, R.id.w_iq, R.id.w_iqtxt, null, c.gold);
                return v;
            }
            String place = e.place.isEmpty() ? "KMS Athan" : fit(e.place, (w - 36f - logo) * 0.53f);
            v.setTextViewText(R.id.w_place, place);
            if (Build.VERSION.SDK_INT < 26) sp(v, R.id.w_place, Math.min(head * 0.3f, (w - 36f - logo) * 0.53f / (0.6f * Math.max(16, place.length()))));
            v.setTextViewText(R.id.w_date, hijri(ctx, now) + " H");
            v.setTextViewText(R.id.w_next, fill(ctx, v, e, now, line, head * 0.28f));
            v.setTextColor(R.id.w_next, e.wi >= 0 ? c.txt : c.acc);
            int wait = e.wi >= 0 && !e.veille ? e.wi : -1;
            for (int i = 0; i < 6; i++) {
                boolean demain = e.idx < 0 && i == 0;                          /* la journée est finie : Fajr de demain */
                boolean on = e.wi < 0 && i == Math.max(0, e.idx), or = i == wait;  /* prochaine prière ; prière dont on attend l'iqama */
                boolean past = !demain && e.t[i] <= now;
                long ti = demain ? e.tm[0] : e.t[i], iq = demain ? e.iq : e.q[i];
                v.setTextViewText(ts[i], hm(ti));
                v.setTextViewText(is[i], i == 2 && e.ven && iq > 0 ? "Jumu’a" : iq > ti ? "+" + Math.round((iq - ti) / 60000f) + " min" : "");
                v.setInt(cells[i], "setBackgroundResource", on ? c.cellOn : or ? c.cellOr : c.cell);
                v.setTextColor(ns[i], on ? c.on : or ? c.onOr : c.mut);
                v.setTextColor(ts[i], on ? c.on : or ? c.onOr : past ? c.dim : c.txt);
                v.setTextColor(is[i], on ? c.on : or ? c.onOr : past ? c.dim : c.gold);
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
            m.updateAppWidget(id, new RemoteViews(d.taille(w, h), d.taille(p[0], p[1])));
            return;
        } catch (RuntimeException ignored) { } /* deux dessins trop lourds pour ce téléphone : seulement debout */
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

    /** Prochain rafraîchissement : au prochain athan ou à la prochaine iqama (ou à minuit, si c'est plus tôt). */
    private static void scheduleRefresh(Context ctx, boolean any, long now) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Intent it = new Intent(ctx, WidgetTick.class);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 3, it, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        if (!any) { am.cancel(pi); return; }
        Calendar mid = Calendar.getInstance(); mid.setTimeInMillis(now);
        mid.add(Calendar.DAY_OF_MONTH, 1); mid.set(Calendar.HOUR_OF_DAY, 0); mid.set(Calendar.MINUTE, 0); mid.set(Calendar.SECOND, 5); mid.set(Calendar.MILLISECOND, 0);
        long next = mid.getTimeInMillis();
        try { Etat e = state(ctx, now); if (e != null) next = Math.min(next, (e.wi >= 0 ? Math.min(e.at, e.wq) : e.at) + 1000); } catch (Exception ignored) { }
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        if (Build.VERSION.SDK_INT >= 23) { if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC, next, pi); else am.setAndAllowWhileIdle(AlarmManager.RTC, next, pi); }
        else am.setExact(AlarmManager.RTC, next, pi);
    }
}
