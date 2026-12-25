package com.kmsdigitals.adhan;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Calendar;
import java.util.Iterator;

/** API officielle Mawaqit (compte gratuit de l'utilisateur) : requêtes et mise à jour du calendrier de la mosquée. */
final class MosqueSync {
    private static final String API = "https://mawaqit.net/api/";
    /** Relais KMS : garde la clé Mawaqit en ligne (aucun compte à saisir sur l'appareil). */
    private static final String RELAY = "https://vmhznuivhwwfphmypsic.supabase.co/functions/v1/kms-mawaqit?p=";

    /** Renvoie {code HTTP, corps}. Seules les adresses de l'API Mawaqit sont permises. */
    static String[] request(String method, String url, String headersJson) {
        if (url == null || !url.startsWith(API) || !("GET".equals(method) || "POST".equals(method))) return new String[]{"0", null};
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setRequestMethod(method);
            c.setConnectTimeout(12000); c.setReadTimeout(20000);
            c.setRequestProperty("User-Agent", "KMSAdhan/Android");
            JSONObject h = headersJson == null ? new JSONObject() : new JSONObject(headersJson);
            for (Iterator<String> it = h.keys(); it.hasNext(); ) { String k = it.next(); c.setRequestProperty(k, h.optString(k)); }
            if ("POST".equals(method)) { c.setDoOutput(true); c.setFixedLengthStreamingMode(0); c.getOutputStream().close(); }
            int code = c.getResponseCode();
            InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
            String body = null;
            if (in != null) try (InputStream i = in) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] b = new byte[16384]; int n;
                while ((n = i.read(b)) > 0) { bo.write(b, 0, n); if (bo.size() > 4_000_000) break; }
                body = bo.toString("UTF-8");
            }
            return new String[]{String.valueOf(code), body};
        } catch (Exception e) { return new String[]{"0", null}; }
        finally { if (c != null) c.disconnect(); }
    }

    /** Calendrier par le relais KMS (sans clé sur l'appareil). */
    private static String[] relay(String path) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(RELAY + java.net.URLEncoder.encode("/" + path, "UTF-8")).openConnection();
            c.setConnectTimeout(12000); c.setReadTimeout(25000);
            c.setRequestProperty("Accept", "application/json");
            int code = c.getResponseCode();
            InputStream in = code < 400 ? c.getInputStream() : c.getErrorStream();
            String body = null;
            if (in != null) try (InputStream i = in) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] b = new byte[16384]; int n;
                while ((n = i.read(b)) > 0) { bo.write(b, 0, n); if (bo.size() > 4_000_000) break; }
                body = bo.toString("UTF-8");
            }
            return new String[]{String.valueOf(code), body};
        } catch (Exception e) { return new String[]{"0", null}; }
        finally { if (c != null) c.disconnect(); }
    }

    /** En arrière-plan (à Fajr) : recharge le calendrier de la mosquée s'il a plus de 7 jours ou si l'année a changé. */
    static void run(Context ctx) {
        try {
            JSONObject all = new JSONObject(Scheduler.prefs(ctx).getString("cfg", "{}"));
            JSONObject st = all.optJSONObject("settings");
            if (st == null) return;
            JSONObject mo = st.optJSONObject("mosque"), mw = st.optJSONObject("mw");
            if (mo == null || "off".equals(mo.optString("mode")) || mo.optString("uuid").isEmpty()) return;
            String token = mw == null ? "" : mw.optString("token");
            int year = Calendar.getInstance().get(Calendar.YEAR);
            if (st.optInt("mcy", 0) == year && System.currentTimeMillis() - st.optLong("mct", 0) < 7L * 86400000L && st.has("mju")) return;
            String path = "2.0/mosque/" + java.net.URLEncoder.encode(mo.optString("uuid"), "UTF-8") + "/prayer-times";
            String[] r;
            if (!token.isEmpty()) {
                JSONObject h = new JSONObject().put("Accept", "application/json").put("Api-Access-Token", token);
                r = request("GET", API + path, h.toString());
            } else {
                r = relay(path);
            }
            if (!"200".equals(r[0]) || r[1] == null) return;
            JSONObject rep = new JSONObject(r[1]);
            JSONArray cal = rep.optJSONArray("calendar");
            if (cal == null || cal.length() != 12) return;
            st.put("mcal", cal); st.put("mcy", year); st.put("mct", System.currentTimeMillis());
            st.put("miq", rep.optBoolean("iqamaEnabled", true) ? rep.optJSONArray("iqamaCalendar") : null); /* null : retiré */
            st.put("mju", rep.isNull("jumua") ? "" : rep.optString("jumua")); st.put("mjd", rep.optBoolean("jumuaAsDuhr"));
            all.put("settings", st);
            Scheduler.prefs(ctx).edit().putString("cfg", all.toString()).apply();
            Scheduler.reschedule(ctx);
            Widgets.updateAll(ctx);
        } catch (Exception ignored) { }
    }
}
