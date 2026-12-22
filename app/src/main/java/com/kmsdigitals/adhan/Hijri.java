package com.kmsdigitals.adhan;

import android.content.Context;
import android.os.Build;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.List;

/** Calendrier islamique des widgets : mêmes calculs et mêmes fêtes que la page « Calendrier » de l'appli (calendar.js). */
final class Hijri {
    static final String[] HM = {"Mouharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Joumada al-Oula", "Joumada al-Thania",
            "Rajab", "Chaabane", "Ramadan", "Chawwal", "Dhou al-Qi'da", "Dhou al-Hijja"};
    static final String[] HM_AR = {"محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
            "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"};
    static final String[] MONTHS = {"janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"};
    static final String[] DAYS = {"dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"};

    static final class Event {
        final int m, d; final String name; final boolean big;
        Event(int m, int d, String name, boolean big) { this.m = m; this.d = d; this.name = name; this.big = big; }
    }
    static final Event[] EVENTS = {
            new Event(1, 1, "Nouvel an hégirien", false),
            new Event(1, 10, "Achoura", false),
            new Event(3, 12, "Mawlid", false),
            new Event(7, 27, "Isra et Miraj", false),
            new Event(8, 15, "Nuit du milieu de Chaabane", false),
            new Event(9, 1, "Début du Ramadan", true),
            new Event(9, 21, "Début des 10 dernières nuits", false),
            new Event(9, 27, "Laylat al-Qadr", true),
            new Event(10, 1, "Aïd al-Fitr", true),
            new Event(12, 1, "Début des 10 jours de Dhou al-Hijja", false),
            new Event(12, 8, "Jour de Tarwiya", false),
            new Event(12, 9, "Jour d'Arafat", true),
            new Event(12, 10, "Aïd al-Adha", true),
            new Event(12, 11, "Jours de Tachriq (11 au 13)", false)
    };
    static Event event(int m, int d) { for (Event e : EVENTS) if (e.m == m && e.d == d) return e; return null; }

    private final int adj;
    private final Calendar today;

    Hijri(Context c, long now) { this(adj(c), now); }
    Hijri(int adj, long now) { this.adj = adj; today = noon(now); }

    /** Décalage choisi dans l'appli (−2 à +2 jours) */
    static int adj(Context c) { return Scheduler.prefs(c).getInt("hadj", 0); }

    static Calendar noon(long t) {
        Calendar c = Calendar.getInstance(); c.setTimeInMillis(t);
        c.set(Calendar.HOUR_OF_DAY, 12); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
        return c;
    }
    static Calendar plus(Calendar d, int n) { Calendar c = (Calendar) d.clone(); c.add(Calendar.DAY_OF_MONTH, n); return c; }
    static int between(Calendar a, Calendar b) { return (int) Math.round((b.getTimeInMillis() - a.getTimeInMillis()) / 86400000.0); }
    Calendar today() { return today; }

    /** {jour, mois 1-12, année} */
    int[] parts(Calendar date) {
        Calendar d = plus(date, adj);
        if (Build.VERSION.SDK_INT >= 24) {
            try {
                android.icu.util.IslamicCalendar ic = new android.icu.util.IslamicCalendar();
                ic.setCalculationType(android.icu.util.IslamicCalendar.CalculationType.ISLAMIC_UMALQURA);
                ic.setTimeInMillis(d.getTimeInMillis());
                return new int[]{ic.get(android.icu.util.Calendar.DAY_OF_MONTH), ic.get(android.icu.util.Calendar.MONTH) + 1, ic.get(android.icu.util.Calendar.YEAR)};
            } catch (Throwable ignored) { }
        }
        Calendar u = Calendar.getInstance(java.util.TimeZone.getTimeZone("UTC"));
        u.clear(); u.set(d.get(Calendar.YEAR), d.get(Calendar.MONTH), d.get(Calendar.DAY_OF_MONTH));
        int jd = (int) Math.floor(u.getTimeInMillis() / 86400000.0 + 2440587.5) + 1;
        int l = jd - 1948440 + 10632, n = (l - 1) / 10631;
        l = l - 10631 * n + 354;
        int j = ((10985 - l) / 5316) * ((50 * l) / 17719) + (l / 5670) * ((43 * l) / 15238);
        l = l - ((30 - j) / 15) * ((17719 * j) / 50) - (j / 16) * ((15238 * j) / 43) + 29;
        int m = (24 * l) / 709;
        return new int[]{l - (709 * m) / 24, Math.max(1, Math.min(12, m)), 30 * n + j - 30};
    }
    String text() { int[] p = parts(today); return p[0] + " " + HM[p[1] - 1] + " " + p[2]; }

    static int[] norm(int y, int m) { while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return new int[]{y, m}; }

    /** Date grégorienne du 1er jour du mois hégirien (y, m) */
    Calendar firstDay(int y, int m) {
        int[] p = parts(today);
        Calendar est = plus(today, (int) Math.round(((y - p[2]) * 12 + (m - p[1])) * 29.5306) - (p[0] - 1));
        for (int k = 0; k <= 6; k++) for (int s = 1; s >= -1; s -= 2) {
            Calendar c = plus(est, k * s); int[] q = parts(c);
            if (q[2] == y && q[1] == m && q[0] == 1) return c;
        }
        return est;
    }
    int length(int y, int m) { int[] n = norm(y, m + 1); return between(firstDay(y, m), firstDay(n[0], n[1])); }

    static String in(int n) { return n == 0 ? "aujourd'hui" : n == 1 ? "demain" : "dans " + n + " jours"; }
    static String day(Calendar d) { return DAYS[d.get(Calendar.DAY_OF_WEEK) - 1] + " " + d.get(Calendar.DAY_OF_MONTH) + " " + MONTHS[d.get(Calendar.MONTH)]; }

    /** Même phrase que sur l'écran principal de l'appli : Ramadan en cours, bientôt, ou prochaine date */
    String nextLine() {
        int[] p = parts(today);
        if (p[1] == 9) return "Ramadan · jour " + p[0] + " · Aïd dans " + (length(p[2], 9) - p[0] + 1) + " j";
        Calendar r = firstDay(p[1] < 9 ? p[2] : p[2] + 1, 9);
        int rn = between(today, r);
        final List<Object[]> up = new ArrayList<>();
        for (int y = p[2]; y <= p[2] + 1; y++) for (Event e : EVENTS) {
            int n = between(today, plus(firstDay(y, e.m), e.d - 1));
            if (n >= 0) up.add(new Object[]{n, e});
        }
        if (up.isEmpty()) return "Ramadan " + in(rn);
        Collections.sort(up, (a, b) -> (Integer) a[0] - (Integer) b[0]);
        int un = (Integer) up.get(0)[0];
        if (rn <= 60 && rn <= un + 30) return "Ramadan " + in(rn);
        return ((Event) up.get(0)[1]).name + " " + in(un);
    }
}
