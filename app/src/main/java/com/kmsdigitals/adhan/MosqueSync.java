package com.kmsdigitals.adhan;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Calendar;
import java.util.Locale;

/** Récupère chaque jour les horaires de la mosquée choisie (Mawaqit) et les applique aux alertes et widgets. */
final class MosqueSync {
    static String get(String url) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(12000); c.setReadTimeout(15000);
            c.setRequestProperty("Accept", "application/json");
            if (c.getResponseCode() != 200) return null;
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] b = new byte[16384]; int n;
                while ((n = in.read(b)) > 0) { bo.write(b, 0, n); if (bo.size() > 4_000_000) break; }
                return bo.toString("UTF-8");
            }
        } catch (Exception e) { return null; }
        finally { if (c != null) c.disconnect(); }
    }

    private static long hm(String s) {
        try {
            String[] p = s.trim().substring(0, 5).split(":");
            Calendar c = Calendar.getInstance();
            c.set(Calendar.HOUR_OF_DAY, Integer.parseInt(p[0])); c.set(Calendar.MINUTE, Integer.parseInt(p[1]));
            c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
            return c.getTimeInMillis();
        } catch (Exception e) { return 0; }
    }

    static void run(Context ctx) {
        try {
            JSONObject all = new JSONObject(Scheduler.prefs(ctx).getString("cfg", "{}"));
            JSONObject st = all.optJSONObject("settings"), loc = all.optJSONObject("loc");
            if (st == null || loc == null || !loc.has("lat")) return;
            JSONObject mo = st.optJSONObject("mosque");
            if (mo == null || "off".equals(mo.optString("mode", "auto"))) return;
            double lat = loc.getDouble("lat"), lon = loc.getDouble("lon");
            String body = get(String.format(Locale.US, "https://mawaqit.net/api/2.0/mosque/search?lat=%.5f&lon=%.5f", lat, lon));
            if (body == null) return;
            JSONArray list = new JSONArray(body);
            JSONObject best = null;
            for (int i = 0; i < list.length(); i++) {
                JSONObject m = list.optJSONObject(i);
                if (m == null || m.optJSONArray("times") == null || m.optJSONArray("times").length() < 5) continue;
                if ("manual".equals(mo.optString("mode")) && mo.optString("uuid").equals(m.optString("uuid"))) { best = m; break; }
                if (best == null || m.optDouble("proximity", 1e9) < best.optDouble("proximity", 1e9)) best = m;
            }
            if (best == null || best.optDouble("proximity", 0) > 30000) return;
            JSONArray t = best.getJSONArray("times");
            String[] mt = t.length() >= 6 ? new String[]{t.getString(0), t.getString(1), t.getString(2), t.getString(3), t.getString(4), t.getString(5)}
                    : new String[]{t.getString(0), null, t.getString(1), t.getString(2), t.getString(3), t.getString(4)};
            Calendar c = Calendar.getInstance();
            long[] calc = Prayer.times(c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH), lat, lon, st.optString("method", "12"), st.optInt("asr", 1));
            JSONObject madj = new JSONObject(), uadj = st.optJSONObject("uadj"), adj = new JSONObject();
            for (int i = 0; i < 6; i++) {
                int d = 0;
                if (i != 1 && mt[i] != null) { long ms = hm(mt[i]); if (ms > 0) { d = (int) Math.round((ms - calc[i]) / 60000.0); if (Math.abs(d) > 120) d = 0; } }
                madj.put(Prayer.KEYS[i], d);
                adj.put(Prayer.KEYS[i], d + (uadj == null ? 0 : uadj.optInt(Prayer.KEYS[i], 0)));
            }
            st.put("madj", madj); st.put("adj", adj);
            mo.put("uuid", best.optString("uuid")); mo.put("name", best.optString("name", best.optString("label", "Mosquée")));
            mo.put("dist", best.optInt("proximity", 0)); mo.put("t", System.currentTimeMillis());
            st.put("mosque", mo); all.put("settings", st);
            Scheduler.prefs(ctx).edit().putString("cfg", all.toString()).apply();
            Scheduler.reschedule(ctx);
            Widgets.updateAll(ctx);
        } catch (Exception ignored) { }
    }
}
