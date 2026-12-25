package com.kmsdigitals.adhan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONObject;

import java.util.Calendar;

/** Programme la prochaine alerte (une seule à la fois ; chaque alerte programme la suivante). */
final class Scheduler {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("kmsadhan", Context.MODE_PRIVATE); }

    /** Prochain événement après « after » : {at, kind (now|remind), idx} ou null. */
    static long[] next(Context ctx, long after) {
        try {
            JSONObject all = new JSONObject(prefs(ctx).getString("cfg", "{}"));
            JSONObject st = all.optJSONObject("settings"), loc = all.optJSONObject("loc");
            if (st == null || loc == null || !loc.has("lat")) return null;
            double lat = loc.getDouble("lat"), lon = loc.getDouble("lon");
            String method = st.optString("method", "12");
            int asr = st.optInt("asr", 1);
            boolean remind = st.optBoolean("remind", true);
            JSONObject al = st.optJSONObject("alerts");
            long best = Long.MAX_VALUE; int bestKind = 0, bestIdx = -1;
            Calendar cal = Calendar.getInstance();
            cal.setTimeInMillis(after);
            for (int day = 0; day < 3; day++) {
                long[] t = Prayer.day(st, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH), lat, lon);
                for (int i = 0; i < 6; i++) {
                    boolean on = al == null ? i != 1 : al.optBoolean(Prayer.KEYS[i], i != 1);
                    if (!on) continue;
                    if (t[i] > after && t[i] < best) { best = t[i]; bestKind = 0; bestIdx = i; }
                    long r = t[i] - 600000L;
                    if (remind && i != 1 && r > after && r < best) { best = r; bestKind = 1; bestIdx = i; }
                }
                cal.add(Calendar.DAY_OF_MONTH, 1);
            }
            return bestIdx < 0 ? null : new long[]{best, bestKind, bestIdx};
        } catch (Exception e) { return null; }
    }

    /* ---------- Dates du calendrier islamique (Ramadan, Aïd…) : une alarme à part, qui ne gêne pas celles des prières ---------- */
    static boolean events(Context ctx) {
        try { JSONObject st = new JSONObject(prefs(ctx).getString("cfg", "{}")).optJSONObject("settings"); return st == null || st.optBoolean("events", true); }
        catch (Exception e) { return true; }
    }
    private static void rescheduleEvent(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Intent it = new Intent(ctx, AlarmReceiver.class);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        long now = System.currentTimeMillis() + 1000;
        long[] n = events(ctx) ? new Hijri(ctx, now).nextNotice(now) : null;
        if (n == null) { am.cancel(PendingIntent.getBroadcast(ctx, 4, it, fl)); return; }
        it.putExtra("at", n[0]).putExtra("kind", "event").putExtra("idx", (int) n[1]).putExtra("matin", n[2] == 1);
        alarm(am, n[0], PendingIntent.getBroadcast(ctx, 4, it, fl));
    }
    private static void alarm(AlarmManager am, long at, PendingIntent pi) {
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        if (Build.VERSION.SDK_INT >= 23) {
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } else am.setExact(AlarmManager.RTC_WAKEUP, at, pi);
    }

    static void reschedule(Context ctx) {
        try { rescheduleEvent(ctx); } catch (Exception ignored) { } /* ne doit jamais empêcher les prières */
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Intent it = new Intent(ctx, AlarmReceiver.class);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        long[] n = next(ctx, System.currentTimeMillis() + 1000);
        if (n == null) { am.cancel(PendingIntent.getBroadcast(ctx, 1, it, fl)); return; }
        it.putExtra("at", n[0]).putExtra("kind", n[1] == 1 ? "remind" : "now").putExtra("idx", (int) n[2]);
        alarm(am, n[0], PendingIntent.getBroadcast(ctx, 1, it, fl));
    }
}
