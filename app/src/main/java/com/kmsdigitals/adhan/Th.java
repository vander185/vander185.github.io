package com.kmsdigitals.adhan;

import android.content.Context;

/** Couleurs choisies dans l'appli (Réglages → Couleurs) : les palettes de css/style.css, pour les widgets, les notifications et les barres du téléphone. */
final class Th {
    private static final String[] NOMS = {"turq", "vif", "or", "vert", "rubis", "violet", "noir", "clair"};
    /* bg, haut, nuit, aube, e1, e2, filet, txt, mut, dim, acc, gold, on, onOr, onGold, coran, alerte, alerteMut, notif, bas */
    private static final int[][] C = {
            {0xFF0B1424, 0xFF0B1424, 0xFF09111F, 0xFF112039, 0xF2213D6B, 0x6B1C3054, 0xFFF6C76A, 0xFFFFFFFF, 0xFFB9C7DD, 0xFF8C9BB4, 0xFF5EE0D0, 0xFFF6C76A, 0xFF0B1424, 0xFF0B1424, 0xFF2A1D05, 0xFFF6EFD9, 0xF0080F1C, 0xFFC9D5E8, 0xFF5EE0D0, 0xFF0B1424}, // turq
            {0xFF031230, 0xFF0B4486, 0xFF03102B, 0xFF0B3B78, 0xF211569C, 0x780C3672, 0xFFFFD23D, 0xFFFFFFFF, 0xFFCFE4FF, 0xFF9DBCE6, 0xFF2CF5DC, 0xFFFFC61A, 0xFF00162B, 0xFF2A1600, 0xFF2A1600, 0xFFFFF7E0, 0xF5051A40, 0xFFCFE4FF, 0xFF00BFD8, 0xFF061D45}, // vif
            {0xFF060E4A, 0xFF1A32B8, 0xFF050D43, 0xFF162CA8, 0xF23149BF, 0x78172CA0, 0xFFFFD02E, 0xFFFFFFFF, 0xFFD6DEFF, 0xFFA9B7FC, 0xFFFFD02E, 0xFF5CDBFF, 0xFF1F1000, 0xFF00182B, 0xFF00182B, 0xFFFFF7E0, 0xF50A1560, 0xFFD6DEFF, 0xFFFF9D00, 0xFF0A1767}, // or
            {0xFF002417, 0xFF00603E, 0xFF002015, 0xFF005738, 0xF2036A42, 0x78004F32, 0xFFFFD84D, 0xFFFFFFFF, 0xFFC6F5DD, 0xFF9CDDBD, 0xFF2BF08F, 0xFFFFCC1F, 0xFF00210F, 0xFF2A1600, 0xFF2A1600, 0xFFFFF7E0, 0xF500301E, 0xFFC6F5DD, 0xFF00B862, 0xFF003320}, // vert
            {0xFF2E000E, 0xFF7E0A2A, 0xFF29000D, 0xFF710927, 0xF2951834, 0x786C0928, 0xFFFFC933, 0xFFFFFFFF, 0xFFFFD6DE, 0xFFEDA3B4, 0xFFFFC933, 0xFFFFC933, 0xFFFFFFFF, 0xFF2A1600, 0xFF2A1600, 0xFFFFF7E0, 0xF53D0215, 0xFFFFD6DE, 0xFFD41440, 0xFF410317}, // rubis
            {0xFF16053D, 0xFF4417A6, 0xFF140437, 0xFF3D1496, 0xF25621AF, 0x7839138A, 0xFFFFCC1F, 0xFFFFFFFF, 0xFFE6D8FF, 0xFFC2ABF8, 0xFFFF93E8, 0xFFFFCC1F, 0xFFFFFFFF, 0xFF2A1600, 0xFF2A1600, 0xFFFFF7E0, 0xF51F0852, 0xFFE6D8FF, 0xFF7A20E0, 0xFF220A58}, // violet
            {0xFF000000, 0xFF2E1600, 0xFF000000, 0xFF261709, 0xF23A2A1C, 0x7826262B, 0xFFFF9A2E, 0xFFFFFFFF, 0xFFDADAE0, 0xFFA6A6AF, 0xFFFF9A2E, 0xFFFFE14D, 0xFF1C0C00, 0xFF241900, 0xFF241900, 0xFFFFF7E0, 0xF5080809, 0xFFDADAE0, 0xFFFF6A00, 0xFF0B0B0C}, // noir
            {0xFFF2F7FF, 0xFFCFE0FF, 0xFFE9F1FF, 0xFFFFFFFF, 0xF2C9DBFF, 0x8CDCE8FF, 0xFF2E6BF0, 0xFF0A1840, 0xFF33446E, 0xFF4C5C84, 0xFF0B52E0, 0xFFA83900, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFF0A1840, 0xF5FFFFFF, 0xFF33446E, 0xFF0038C7, 0xFFFFFFFF}, // clair
    };
    /* cases des widgets */
    private static final int[][] D = {
            {R.drawable.w_cell, R.drawable.w_cell_on, R.drawable.w_cell_or, R.drawable.w_cal_cell, R.drawable.w_cal_big, R.drawable.w_cal_ev, R.drawable.w_cal_white},
            {R.drawable.t1_cell, R.drawable.t1_cell_on, R.drawable.t1_cell_or, R.drawable.t1_cal_cell, R.drawable.t1_cal_big, R.drawable.t1_cal_ev, R.drawable.t1_cal_white},
            {R.drawable.t2_cell, R.drawable.t2_cell_on, R.drawable.t2_cell_or, R.drawable.t2_cal_cell, R.drawable.t2_cal_big, R.drawable.t2_cal_ev, R.drawable.t2_cal_white},
            {R.drawable.t3_cell, R.drawable.t3_cell_on, R.drawable.t3_cell_or, R.drawable.t3_cal_cell, R.drawable.t3_cal_big, R.drawable.t3_cal_ev, R.drawable.t3_cal_white},
            {R.drawable.t4_cell, R.drawable.t4_cell_on, R.drawable.t4_cell_or, R.drawable.t4_cal_cell, R.drawable.t4_cal_big, R.drawable.t4_cal_ev, R.drawable.t4_cal_white},
            {R.drawable.t5_cell, R.drawable.t5_cell_on, R.drawable.t5_cell_or, R.drawable.t5_cal_cell, R.drawable.t5_cal_big, R.drawable.t5_cal_ev, R.drawable.t5_cal_white},
            {R.drawable.t6_cell, R.drawable.t6_cell_on, R.drawable.t6_cell_or, R.drawable.t6_cal_cell, R.drawable.t6_cal_big, R.drawable.t6_cal_ev, R.drawable.t6_cal_white},
            {R.drawable.t7_cell, R.drawable.t7_cell_on, R.drawable.t7_cell_or, R.drawable.t7_cal_cell, R.drawable.t7_cal_big, R.drawable.t7_cal_ev, R.drawable.t7_cal_white},
    };
    private static final int[] STYLES = {R.style.KMSTheme, R.style.KMSTheme_T1, R.style.KMSTheme_T2, R.style.KMSTheme_T3, R.style.KMSTheme_T4, R.style.KMSTheme_T5, R.style.KMSTheme_T6, R.style.KMSTheme_T7};

    final int bg, haut, nuit, aube, e1, e2, filet, txt, mut, dim, acc, gold, on, onOr, onGold, coran, alerte, alerteMut, notif, bas;
    final int cell, cellOn, cellOr, cal, calBig, calEv, calWhite, style;
    final boolean clair;

    private Th(int i) {
        int[] c = C[i], d = D[i];
        bg = c[0]; haut = c[1]; nuit = c[2]; aube = c[3]; e1 = c[4]; e2 = c[5];
        filet = c[6]; txt = c[7]; mut = c[8]; dim = c[9]; acc = c[10]; gold = c[11];
        on = c[12]; onOr = c[13]; onGold = c[14]; coran = c[15]; alerte = c[16]; alerteMut = c[17];
        notif = c[18]; bas = c[19];
        cell = d[0]; cellOn = d[1]; cellOr = d[2]; cal = d[3]; calBig = d[4]; calEv = d[5]; calWhite = d[6];
        style = STYLES[i]; clair = "clair".equals(NOMS[i]);
    }
    static Th of(Context c) {
        android.content.SharedPreferences p = Scheduler.prefs(c);
        String nom = p.getString("theme", null);
        if (nom == null) { /* appli mise à jour mais pas encore rouverte : la couleur est déjà dans les réglages envoyés par la page */
            nom = NOMS[0];
            try { nom = new org.json.JSONObject(p.getString("cfg", "{}")).getJSONObject("settings").optString("theme", NOMS[0]); } catch (Exception ignored) { }
            p.edit().putString("theme", nom).apply();
        }
        return nomme(nom);
    }
    static Th nomme(String nom) { for (int i = 1; i < NOMS.length; i++) if (NOMS[i].equals(nom)) return new Th(i); return new Th(0); }
    /** Même couleur, avec cette transparence (0 à 255) */
    static int alpha(int couleur, int a) { return couleur & 0x00FFFFFF | a << 24; }
    /** Couleur d'un dessin posé sur « fond » : foncée sur un fond clair, blanche sur un fond foncé */
    static int dessus(int fond) {
        double l = 0.299 * (fond >> 16 & 255) + 0.587 * (fond >> 8 & 255) + 0.114 * (fond & 255);
        return l > 140 ? 0xFF0B1424 : 0xFFFFFFFF;
    }
}
