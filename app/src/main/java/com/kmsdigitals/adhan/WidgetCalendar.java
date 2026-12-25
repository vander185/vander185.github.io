package com.kmsdigitals.adhan;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import java.util.Calendar;

/** Widget « Calendrier islamique » : le mois comme dans l'appli (‹ › pour changer de mois), ou la date du jour s'il est petit. */
public class WidgetCalendar extends AppWidgetProvider {
    private static final String NAV = "com.kmsdigitals.adhan.CAL_NAV";

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Widgets.updateAll(c); }
    @Override public void onDisabled(Context c) { Widgets.updateAll(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { update(c, m, id, 0); }
    @Override public void onReceive(Context c, Intent it) {
        if (!NAV.equals(it.getAction())) { super.onReceive(c, it); return; }
        update(c, AppWidgetManager.getInstance(c), it.getIntExtra("id", 0), it.getIntExtra("off", 0));
    }

    static int[] ids(Context c, AppWidgetManager m) { return m.getAppWidgetIds(new ComponentName(c, WidgetCalendar.class)); }

    static void update(Context c, AppWidgetManager m, int id, int off) {
        long now = System.currentTimeMillis();
        Widgets.put(m, id, 290, 290, (w, h) -> build(c, now, w, h, id, off));
    }

    static RemoteViews build(Context c, long now, float w, float h, int id, int off) {
        Hijri hj = new Hijri(c, now);
        return h >= 200 && w >= 200 ? month(c, hj, w, h, id, off) : day(c, hj, w, h);
    }

    /* ---------- Petit : date du jour ---------- */
    private static RemoteViews day(Context c, Hijri hj, float w, float h) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_calendar_day);
        Motif.day(c, v, w, h);
        Th k = Th.of(c);
        v.setInt(R.id.wc_num, "setBackgroundResource", k.cellOn); v.setTextColor(R.id.wc_num, k.on);
        v.setTextColor(R.id.wc_month, k.txt); v.setTextColor(R.id.wc_greg, k.mut); v.setTextColor(R.id.wc_event, k.gold);
        int[] p = hj.parts(hj.today());
        v.setTextViewText(R.id.wc_num, String.valueOf(p[0]));
        v.setTextViewText(R.id.wc_month, Hijri.HM[p[1] - 1] + " " + p[2]);
        v.setTextViewText(R.id.wc_greg, Hijri.day(hj.today()));
        v.setTextViewText(R.id.wc_event, hj.nextLine());
        if (Build.VERSION.SDK_INT < 26) { /* avant Android 8, le texte ne se réduit pas tout seul */
            float col = (w - 26f) * 0.7f, rows = h - 16f;
            Widgets.sp(v, R.id.wc_month, Math.min(rows * 0.28f, col / (0.62f * 14)));
            Widgets.sp(v, R.id.wc_greg, Math.min(rows * 0.2f, col / (0.58f * Hijri.day(hj.today()).length())));
            Widgets.sp(v, R.id.wc_event, Math.min(rows * 0.18f, col / (0.6f * Math.max(12, hj.nextLine().length()))));
        }
        v.setOnClickPendingIntent(R.id.w_root, Widgets.openPage(c, "calendar"));
        return v;
    }

    /* ---------- Grand : le mois entier ---------- */
    private static RemoteViews month(Context c, Hijri hj, float w, float h, int id, int off) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_calendar);
        Motif.calendar(c, v, w, h);
        Th k = Th.of(c);
        v.setTextColor(R.id.wc_prev, k.acc); v.setTextColor(R.id.wc_next, k.acc); v.setTextColor(R.id.wc_month, k.txt); v.setTextColor(R.id.wc_sub, k.mut); v.setTextColor(R.id.wc_event, k.gold);
        for (int j : new int[]{R.id.wc_j0, R.id.wc_j1, R.id.wc_j2, R.id.wc_j3, R.id.wc_j4, R.id.wc_j5, R.id.wc_j6}) v.setTextColor(j, k.dim);
        Calendar t = hj.today();
        int[] p = hj.parts(t), ym = Hijri.norm(p[2], p[1] + off);
        int y = ym[0], m = ym[1], len = hj.length(y, m);
        Calendar f = hj.firstDay(y, m), last = Hijri.plus(f, len - 1);
        int lead = (f.get(Calendar.DAY_OF_WEEK) + 5) % 7, rows = (lead + len + 6) / 7;

        int fm = f.get(Calendar.MONTH), lm = last.get(Calendar.MONTH), fy = f.get(Calendar.YEAR), ly = last.get(Calendar.YEAR);
        v.setTextViewText(R.id.wc_month, Hijri.HM[m - 1] + " " + y);
        v.setTextViewText(R.id.wc_sub, "\u200E" + Hijri.HM_AR[m - 1] + "\u200E  ·  " + Hijri.MONTHS[fm] + (fy != ly ? " " + fy : "") + (fm != lm ? " – " + Hijri.MONTHS[lm] : "") + " " + ly);
        v.setTextViewText(R.id.wc_event, hj.nextLine());
        if (Build.VERSION.SDK_INT < 26) {
            Widgets.sp(v, R.id.wc_sub, Math.min(11f, (w - 108f) / (0.5f * 38)));
            Widgets.sp(v, R.id.wc_event, Math.min(13f, (w - 20f) / (0.6f * Math.max(12, hj.nextLine().length()))));
        }

        float cellW = (w - 20f) / 7f - 3f, cellH = (h - 20f - 38f - 16f - 24f) / rows - 3f;
        float big = Math.max(9f, Math.min(20f, Math.min(cellH * 0.46f, cellW * 0.44f))), small = Math.max(6.5f, Math.min(11f, big * 0.6f));
        v.removeAllViews(R.id.wc_grid);
        int d = 1 - lead;
        for (int r = 0; r < rows; r++) {
            RemoteViews row = new RemoteViews(c.getPackageName(), R.layout.widget_calendar_row);
            for (int i = 0; i < 7; i++, d++) {
                RemoteViews cell = new RemoteViews(c.getPackageName(), R.layout.widget_calendar_cell);
                if (d >= 1 && d <= len) {
                    Calendar g = Hijri.plus(f, d - 1);
                    boolean isT = Hijri.between(t, g) == 0;
                    Hijri.Event e = Hijri.event(m, d);
                    int bg = isT ? k.cellOn : e != null && e.big ? k.calBig : e != null ? k.calEv
                            : m != 9 && d >= 13 && d <= 15 ? k.calWhite : k.cal; /* point : jours blancs */
                    int c1 = isT ? k.on : e != null && e.big ? k.onGold : i == 4 ? k.acc : k.txt;
                    int c2 = isT ? k.on : e != null && e.big ? k.onGold : k.dim;
                    cell.setInt(R.id.wc_cell, "setBackgroundResource", bg);
                    cell.setTextViewText(R.id.wc_h, String.valueOf(d));
                    cell.setTextViewText(R.id.wc_g, String.valueOf(g.get(Calendar.DAY_OF_MONTH)));
                    cell.setTextColor(R.id.wc_h, c1);
                    cell.setTextColor(R.id.wc_g, c2);
                    cell.setTextViewTextSize(R.id.wc_h, TypedValue.COMPLEX_UNIT_DIP, big);
                    cell.setTextViewTextSize(R.id.wc_g, TypedValue.COMPLEX_UNIT_DIP, small);
                } else cell.setViewVisibility(R.id.wc_cell, View.INVISIBLE);
                row.addView(R.id.wc_row, cell);
            }
            v.addView(R.id.wc_grid, row);
        }
        v.setOnClickPendingIntent(R.id.w_root, Widgets.openPage(c, "calendar"));
        v.setOnClickPendingIntent(R.id.wc_prev, nav(c, id, off - 1, 0));
        v.setOnClickPendingIntent(R.id.wc_next, nav(c, id, off + 1, 1));
        return v;
    }

    private static PendingIntent nav(Context c, int id, int off, int side) {
        Intent it = new Intent(c, WidgetCalendar.class).setAction(NAV).putExtra("id", id).putExtra("off", off);
        return PendingIntent.getBroadcast(c, 1000 + id * 2 + side, it, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
    }
}
