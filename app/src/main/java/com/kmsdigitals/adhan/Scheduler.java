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
                long[] t = Prayer.adjust(Prayer.times(cal.get(Calendar.YEAR), cal.get(Calendar.MONTH) + 1, cal.get(Calendar.DAY_OF_MONTH), lat, lon, method, asr), st);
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

    static void reschedule(Context ctx) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Intent it = new Intent(ctx, AlarmReceiver.class);
        int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        long[] n = next(ctx, System.currentTimeMillis() + 1000);
        if (n == null) { am.cancel(PendingIntent.getBroadcast(ctx, 1, it, fl)); return; }
        it.putExtra("at", n[0]).putExtra("kind", n[1] == 1 ? "remind" : "now").putExtra("idx", (int) n[2]);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 1, it, fl);
        boolean exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        if (Build.VERSION.SDK_INT >= 23) {
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n[0], pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n[0], pi);
        } else am.setExact(AlarmManager.RTC_WAKEUP, n[0], pi);
    }
}
