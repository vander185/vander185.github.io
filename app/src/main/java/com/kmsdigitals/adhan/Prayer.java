package com.kmsdigitals.adhan;

/** Calcul des horaires de prière – même formule que js/prayer.js (instants UTC en ms). */
final class Prayer {
    static final String[] KEYS = {"fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"};
    static final String[] FR = {"Fajr", "Chourouk", "Duhr", "Asr", "Maghrib", "Isha"};
    static final String[] AR = {"الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"};

    private static double dr = Math.PI / 180;
    private static double s(double x) { return Math.sin(x * dr); }
    private static double c(double x) { return Math.cos(x * dr); }
    private static double t(double x) { return Math.tan(x * dr); }
    private static double as(double x) { return Math.asin(x) / dr; }
    private static double ac(double x) { return Math.acos(Math.max(-1, Math.min(1, x))) / dr; }
    private static double a2(double y, double x) { return Math.atan2(y, x) / dr; }
    private static double fx(double a, double b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }

    private final double jd, lat;
    private Prayer(double jd, double lat) { this.jd = jd; this.lat = lat; }
    private double[] sun(double j) {
        double D = j - 2451545, g = fx(357.529 + 0.98560028 * D, 360), q = fx(280.459 + 0.98564736 * D, 360);
        double L = fx(q + 1.915 * s(g) + 0.02 * s(2 * g), 360), e = 23.439 - 0.00000036 * D, RA = fx(a2(c(e) * s(L), c(L)) / 15, 24);
        return new double[]{as(s(e) * s(L)), q / 15 - RA};
    }
    private double noon(double tt) { return fx(12 - sun(jd + tt)[1], 24); }
    private double ang(double a, double tt, boolean ccw) {
        double dec = sun(jd + tt)[0], T = ac((-s(a) - s(dec) * s(lat)) / (c(dec) * c(lat))) / 15;
        return noon(tt) + (ccw ? -T : T);
    }
    private double asr(double tt, int fac) {
        double dec = sun(jd + tt)[0];
        return ang(-Math.atan(1 / (fac + t(Math.abs(lat - dec)))) / dr, tt, false);
    }

    /** Ajustements en minutes réglés par l'utilisateur (pour coller à sa mosquée). */
    static long[] adjust(long[] t, org.json.JSONObject st) {
        org.json.JSONObject adj = st == null ? null : st.optJSONObject("adj");
        if (adj == null) return t;
        for (int i = 0; i < 6; i++) t[i] += adj.optInt(KEYS[i], 0) * 60000L;
        return t;
    }

    /** Horaires d'un jour : calendrier officiel de la mosquée (Mawaqit) s'il existe, sinon calcul. */
    static long[] day(org.json.JSONObject st, int y, int m, int d, double lat, double lon) {
        long[] mt = mosque(st, y, m, d);
        if (mt != null) return adjust(mt, st);
        String method = st == null ? "12" : st.optString("method", "12");
        int asr = st == null ? 1 : st.optInt("asr", 1);
        return adjust(times(y, m, d, lat, lon, method, asr), st);
    }
    private static long[] mosque(org.json.JSONObject st, int y, int m, int d) {
        try {
            if (st == null || st.optJSONObject("mosque") == null || st.optInt("mcy", 0) != y) return null;
            org.json.JSONArray cal = st.optJSONArray("mcal");
            if (cal == null || cal.length() != 12) return null;
            org.json.JSONObject mo = cal.optJSONObject(m - 1);
            org.json.JSONArray row = mo == null ? null : mo.optJSONArray(String.valueOf(d));
            if (row == null || row.length() < 6) return null;
            int off = row.length() - 6;
            long[] out = new long[6];
            java.util.Calendar c = java.util.Calendar.getInstance();
            for (int i = 0; i < 6; i++) {
                String v = row.optString(i + off, "");
                if (!v.matches("^\\d{1,2}:\\d{2}.*")) return null;
                String[] p = v.substring(0, v.indexOf(':') + 3).split(":");
                int h = Integer.parseInt(p[0]), mi = Integer.parseInt(p[1]);
                if (h > 23 || mi > 59) return null;
                c.clear(); c.set(y, m - 1, d, h, mi, 0);
                out[i] = c.getTimeInMillis();
            }
            return out;
        } catch (Exception e) { return null; }
    }

    /** Vendredi, dans une mosquée qui fait la Jumu'a : à Duhr on montre l'heure de la Jumu'a au lieu d'une iqama. */
    static boolean jumua(org.json.JSONObject st, int y, int m, int d) {
        if (st == null || st.optJSONObject("mosque") == null || !(st.optBoolean("mjd") || !st.optString("mju").isEmpty())) return false;
        return new java.util.GregorianCalendar(y, m - 1, d).get(java.util.Calendar.DAY_OF_WEEK) == java.util.Calendar.FRIDAY;
    }
    /** Iqamas du jour, comme iqamaOf() dans js/app.js : délai (« +10 ») ou heure fixe (« 13:30 ») donnés par la mosquée ; 0 si elle ne les donne pas. t : athans du jour. */
    static long[] iqama(org.json.JSONObject st, int y, int m, int d, long[] t) {
        long[] q = new long[6];
        try {
            if (st == null || st.optJSONObject("mosque") == null) return q;
            org.json.JSONArray cal = st.optJSONArray("miq");
            org.json.JSONObject mo = cal == null ? null : cal.optJSONObject(m - 1);
            org.json.JSONArray row = mo == null ? null : mo.optJSONArray(String.valueOf(d));
            for (int i = 0; i < 6; i++) {
                if (i == 1) continue;
                if (i == 2 && jumua(st, y, m, d)) { q[i] = st.optBoolean("mjd") ? t[i] : fixed(y, m, d, st.optString("mju"), t[i]); continue; }
                if (row == null || row.length() < 5) continue;
                String v = row.optString(row.length() >= 6 ? i : i == 0 ? 0 : i - 1, "").trim();
                long x = v.matches("^\\+?\\d{1,3}$") ? t[i] + Integer.parseInt(v.replace("+", "")) * 60000L : fixed(y, m, d, v, t[i]);
                if (x > t[i]) q[i] = x;
            }
        } catch (Exception ignored) { }
        return q;
    }
    private static long fixed(int y, int m, int d, String v, long at) {
        if (v == null || !v.matches("^\\d{1,2}:\\d{2}.*")) return 0;
        int h = Integer.parseInt(v.substring(0, v.indexOf(':'))), mi = Integer.parseInt(v.substring(v.indexOf(':') + 1, v.indexOf(':') + 3));
        if (h > 23 || mi > 59) return 0;
        java.util.Calendar c = java.util.Calendar.getInstance(); c.clear(); c.set(y, m - 1, d, h, mi, 0);
        if (c.getTimeInMillis() < at - 43200000L) c.add(java.util.Calendar.DAY_OF_MONTH, 1); /* Isha tard : iqama après minuit */
        return c.getTimeInMillis();
    }

    /** y, m (1-12), d : jour local. method : 12, 15, 18, 19, maroc. asr : 1 ou 2. */
    static long[] times(int y, int m, int d, double lat, double lon, String method, int asrFac) {
        double fa, ia = 0, ishaMin = 0;
        switch (method == null ? "12" : method) {
            case "15": fa = 15; ia = 15; break;
            case "18": fa = 18; ia = 17; break;
            case "19": fa = 18.5; ishaMin = 90; break;
            case "maroc": fa = 19; ia = 17; break;
            default: fa = 12; ia = 12;
        }
        int Y = y, M = m;
        if (M <= 2) { Y -= 1; M += 12; }
        int A = Y / 100, B = 2 - A + A / 4;
        double jd = Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5 - lon / 360;
        Prayer p = new Prayer(jd, lat);
        double sunrise = p.ang(0.833, 6.0 / 24, true), sunset = p.ang(0.833, 18.0 / 24, false);
        double fajr = p.ang(fa, 5.0 / 24, true);
        double isha = ishaMin > 0 ? sunset + ishaMin / 60 : p.ang(ia, 18.0 / 24, false);
        double night = 24 - (sunset - sunrise);
        /* Hautes latitudes : méthode « angle » (angle/60 de la nuit), comme les calendriers belges MWL 18°/17° */
        double pf = fa / 60 * night;
        if (Double.isNaN(fajr) || sunrise - fajr > pf) fajr = sunrise - pf;
        if (ishaMin == 0) { double pi = ia / 60 * night; if (Double.isNaN(isha) || isha - sunset > pi) isha = sunset + pi; }
        double[] h = {fajr, sunrise, p.noon(0.5), p.asr(13.0 / 24, asrFac == 2 ? 2 : 1), sunset, isha};
        java.util.Calendar u = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"));
        u.clear(); u.set(y, m - 1, d, 0, 0, 0);
        long base = u.getTimeInMillis();
        long[] out = new long[6];
        for (int i = 0; i < 6; i++) out[i] = base + Math.round((h[i] - lon / 15) * 60) * 60000L;
        return out;
    }
}
