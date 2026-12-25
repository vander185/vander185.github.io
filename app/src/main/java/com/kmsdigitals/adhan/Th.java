package com.kmsdigitals.adhan;

import android.content.Context;

/** Couleurs choisies dans l'appli (Réglages → Couleurs) : les palettes de css/style.css, pour les widgets, les notifications et les barres du téléphone. */
final class Th {
    private static final String[] NOMS = {"turq", "or", "vert", "rose", "noir", "clair"};
    /* bg, nuit, aube, e1, e2, filet, txt, mut, dim, acc, gold, on, onGold, coran, alerte, alerteMut, notif */
    private static final int[][] C = {
            {0xFF0B1424, 0xFF09111F, 0xFF112039, 0xF2213D6B, 0x6B1C3054, 0xFFF6C76A, 0xFFFFFFFF, 0xFFB9C7DD, 0xFF8C9BB4, 0xFF5EE0D0, 0xFFF6C76A, 0xFF0B1424, 0xFF2A1D05, 0xFFF6EFD9, 0xF0080F1C, 0xFFC9D5E8, 0xFF5EE0D0}, // turq
            {0xFF070B1C, 0xFF060918, 0xFF121A40, 0xF22B3775, 0x6B1E2759, 0xFFFFD48A, 0xFFFFF6E6, 0xFFCFCBE0, 0xFF9C9ABA, 0xFFFFD48A, 0xFF8FD0FF, 0xFF141002, 0xFF06192B, 0xFFFFF6E6, 0xF0090D22, 0xFFDAD6EA, 0xFFFFD48A}, // or
            {0xFF06170F, 0xFF05130C, 0xFF0F2C20, 0xF21C5239, 0x6B164230, 0xFFF2C964, 0xFFEFFBF3, 0xFFB9D6C6, 0xFF8AAC9A, 0xFF7BE0A6, 0xFFF2C964, 0xFF05140C, 0xFF2A1D05, 0xFFF3F7E6, 0xF005140D, 0xFFC8E2D4, 0xFF7BE0A6}, // vert
            {0xFF1B0A12, 0xFF17080F, 0xFF331522, 0xF25E253E, 0x6B47192E, 0xFFF6C76A, 0xFFFFF0F4, 0xFFE3C3CE, 0xFFB9979F, 0xFFFF9DB4, 0xFFF6C76A, 0xFF1B0A12, 0xFF2A1D05, 0xFFFBEFE6, 0xF0190911, 0xFFEAD0D9, 0xFFFF9DB4}, // rose
            {0xFF000000, 0xFF000000, 0xFF15151A, 0xF22E2E37, 0x6B212129, 0xFFF6C76A, 0xFFF5F5F7, 0xFFC2C2CA, 0xFF8E8E98, 0xFFFFFFFF, 0xFFF6C76A, 0xFF000000, 0xFF2A1D05, 0xFFF3EFE4, 0xF50A0A0C, 0xFFD2D2DA, 0xFF4A4A55}, // noir
            {0xFFF3F6FB, 0xFFEAF0F7, 0xFFFFFFFF, 0xF2CDE3E2, 0x8CD9E4F0, 0xFFA87A1E, 0xFF0E1A2E, 0xFF42526B, 0xFF5C6B83, 0xFF08736A, 0xFF8F5600, 0xFFFFFFFF, 0xFFFFFFFF, 0xFF1E1A12, 0xF7FFFFFF, 0xFF42526B, 0xFF08736A}, // clair
    };
    /* cases des widgets */
    private static final int[][] D = {
            {R.drawable.w_cell, R.drawable.w_cell_on, R.drawable.w_cell_or, R.drawable.w_cal_cell, R.drawable.w_cal_big, R.drawable.w_cal_ev, R.drawable.w_cal_white},
            {R.drawable.t1_cell, R.drawable.t1_cell_on, R.drawable.t1_cell_or, R.drawable.t1_cal_cell, R.drawable.t1_cal_big, R.drawable.t1_cal_ev, R.drawable.t1_cal_white},
            {R.drawable.t2_cell, R.drawable.t2_cell_on, R.drawable.t2_cell_or, R.drawable.t2_cal_cell, R.drawable.t2_cal_big, R.drawable.t2_cal_ev, R.drawable.t2_cal_white},
            {R.drawable.t3_cell, R.drawable.t3_cell_on, R.drawable.t3_cell_or, R.drawable.t3_cal_cell, R.drawable.t3_cal_big, R.drawable.t3_cal_ev, R.drawable.t3_cal_white},
            {R.drawable.t4_cell, R.drawable.t4_cell_on, R.drawable.t4_cell_or, R.drawable.t4_cal_cell, R.drawable.t4_cal_big, R.drawable.t4_cal_ev, R.drawable.t4_cal_white},
            {R.drawable.t5_cell, R.drawable.t5_cell_on, R.drawable.t5_cell_or, R.drawable.t5_cal_cell, R.drawable.t5_cal_big, R.drawable.t5_cal_ev, R.drawable.t5_cal_white},
    };
    private static final int[] STYLES = {R.style.KMSTheme, R.style.KMSTheme_T1, R.style.KMSTheme_T2, R.style.KMSTheme_T3, R.style.KMSTheme_T4, R.style.KMSTheme_T5};

    final int bg, nuit, aube, e1, e2, filet, txt, mut, dim, acc, gold, on, onGold, coran, alerte, alerteMut, notif;
    final int cell, cellOn, cellOr, cal, calBig, calEv, calWhite, style;
    final boolean clair;

    private Th(int i) {
        int[] c = C[i], d = D[i];
        bg = c[0]; nuit = c[1]; aube = c[2]; e1 = c[3]; e2 = c[4]; filet = c[5];
        txt = c[6]; mut = c[7]; dim = c[8]; acc = c[9]; gold = c[10]; on = c[11];
        onGold = c[12]; coran = c[13]; alerte = c[14]; alerteMut = c[15]; notif = c[16];
        cell = d[0]; cellOn = d[1]; cellOr = d[2]; cal = d[3]; calBig = d[4]; calEv = d[5]; calWhite = d[6];
        style = STYLES[i]; clair = i == 5;
    }
    static Th of(Context c) { return nomme(Scheduler.prefs(c).getString("theme", NOMS[0])); }
    static Th nomme(String nom) { for (int i = 1; i < NOMS.length; i++) if (NOMS[i].equals(nom)) return new Th(i); return new Th(0); }
    /** Même couleur, avec cette transparence (0 à 255) */
    static int alpha(int couleur, int a) { return couleur & 0x00FFFFFF | a << 24; }
}
