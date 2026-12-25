package com.kmsdigitals.adhan;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BlurMaskFilter;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.os.Build;
import android.widget.RemoteViews;

/**
 * Fond des widgets : un pavage islamique d'étoiles à douze branches, ton sur ton dans la couleur choisie (Th.java), souligné de filets d'or.
 * Le motif part du logo (ou d'un coin) et s'adoucit en s'éloignant ; un voile le calme sous les textes, qui restent faciles à lire.
 * Il est dessiné à la taille exacte du widget : les étoiles ne sont jamais étirées ni coupées de travers.
 */
final class Motif {
    private static final double TH = Math.toRadians(60), SQ3 = Math.sqrt(3);

    static void small(Context c, RemoteViews v, float w, float h, float logo, boolean tall) {
        float period = Math.max(48f, Math.min(64f, logo * 0.8f));
        if (tall) {
            float y = 10f + (h - 20f) * 0.26f;
            put(c, v, w, h, period, w / 2f, y, w / 2f, y, new float[][]{{10f, 10f + (h - 20f) * 0.54f, w - 20f, (h - 20f) * 0.46f, 0.62f, 10f}});
        } else put(c, v, w, h, period, 8f + logo / 2f, h / 2f, 8f + logo / 2f, h / 2f, new float[][]{{logo + 14f, 4f, w - logo - 20f, h - 8f, 0.62f, 10f}});
    }

    static void large(Context c, RemoteViews v, float w, float h, float logo) {
        float head = (h - 28f) * 0.44f, x = 10f + logo / 2f, y = 10f + head / 2f;
        put(c, v, w, h, 60f, x, y, x, y, new float[][]{{18f + logo, 8f, w - logo - 28f, head + 4f, 0.62f, 10f}});
    }

    static void calendar(Context c, RemoteViews v, float w, float h) {
        put(c, v, w, h, 64f, w / 2f, h / 2f, w / 2f, -h * 0.1f, new float[][]{{w * 0.2f, 8f, w * 0.6f, 40f, 0.66f, 10f}, {12f, 48f, w - 24f, 14f, 0.5f, 6f}, {w * 0.16f, h - 34f, w * 0.68f, 24f, 0.62f, 9f}});
    }

    static void day(Context c, RemoteViews v, float w, float h) {
        float x = 8f + (w - 26f) * 0.15f;
        put(c, v, w, h, 52f, x, h / 2f, x, h / 2f, new float[][]{{16f + (w - 26f) * 0.3f, 4f, (w - 26f) * 0.7f, h - 8f, 0.62f, 10f}});
    }

    static void quran(Context c, RemoteViews v, float w, float h) {
        put(c, v, w, h, 60f, w, 0f, w, 0f, new float[][]{{12f, 10f, w - 24f, h - 20f, 0.66f, 16f}});
    }

    /** @param veils voiles sous les textes : x, y, largeur, hauteur, force (0 à 1), flou — tout est en dp */
    private static void put(Context c, RemoteViews v, float w, float h, float period, float ox, float oy, float fx, float fy, float[][] veils) {
        try { v.setImageViewBitmap(R.id.w_fond, draw(c, w, h, period, ox, oy, fx, fy, veils)); }
        catch (Throwable e) { /* pas assez de mémoire : un fond uni, pour que les textes restent lisibles */
            v.setViewVisibility(R.id.w_fond, android.view.View.INVISIBLE);
            v.setInt(R.id.w_root, "setBackgroundColor", Th.of(c).nuit);
        }
    }

    static Bitmap draw(Context c, float w, float h, float period, float ox, float oy, float fx, float fy, float[][] veils) {
        float dens = c.getResources().getDisplayMetrics().density, s = Math.min(Math.min(dens, 2.75f), (float) Math.sqrt(1.1e6 / (w * h))); /* 4,4 Mo au plus : Android refuse les widgets trop lourds */
        Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        Th t = Th.of(c);
        k.scale(b.getWidth() / w, b.getHeight() / h);
        float r = radius(c, dens);
        Path all = new Path();
        all.addRoundRect(new RectF(0, 0, w, h), r, r, Path.Direction.CW);
        k.save();
        k.clipPath(all);

        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG);
        p.setShader(new LinearGradient(0, 0, w * 0.5f, h, t.aube, t.nuit, Shader.TileMode.CLAMP));
        k.drawRect(0, 0, w, h, p);

        Path stars = new Path(), lines = new Path();
        tiles(stars, lines, w, h, period, ox, oy);
        float far = Math.max(120f, (float) Math.hypot(w, h) * 0.8f);
        p.setShader(new RadialGradient(fx, fy, far, t.e1, t.e2, Shader.TileMode.CLAMP));
        k.drawPath(stars, p);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(0.75f);
        p.setShader(new RadialGradient(fx, fy, far, Th.alpha(t.filet, t.clair ? 0x8C : 0x75), Th.alpha(t.filet, t.clair ? 0x38 : 0x21), Shader.TileMode.CLAMP));
        k.drawPath(lines, p);

        Paint veil = new Paint(Paint.ANTI_ALIAS_FLAG);
        for (float[] z : veils) {
            if (z[2] <= 0 || z[3] <= 0) continue;
            veil.setColor(t.nuit);
            veil.setAlpha(Math.round(z[4] * 255));
            veil.setMaskFilter(new BlurMaskFilter(z[5], BlurMaskFilter.Blur.NORMAL));
            k.drawRoundRect(new RectF(z[0], z[1], z[0] + z[2], z[1] + z[3]), 12f, 12f, veil);
        }
        k.restore();

        p.setStrokeWidth(1.1f);
        p.setShader(new LinearGradient(0, 0, w, h, new int[]{Th.alpha(t.filet, 0xCC), Th.alpha(t.filet, t.clair ? 0x66 : 0x4D), Th.alpha(t.filet, 0xA6)}, new float[]{0f, 0.5f, 1f}, Shader.TileMode.CLAMP));
        k.drawRoundRect(new RectF(0.75f, 0.75f, w - 0.75f, h - 0.75f), r - 0.6f, r - 0.6f, p);
        return b;
    }

    /** Coins ronds : comme ceux que le téléphone donne aux widgets, pour que le filet d'or ne soit pas coupé */
    private static float radius(Context c, float dens) {
        float r = 22f;
        if (Build.VERSION.SDK_INT >= 31) try { r = Math.max(r, c.getResources().getDimension(android.R.dimen.system_app_widget_background_radius) / dens); } catch (Exception ignored) { }
        return Math.min(r, 32f);
    }

    /** Dodécagones, hexagones et carrés ; dans chacun, l'étoile formée par des lignes qui partent du milieu des côtés à 60°. */
    private static void tiles(Path stars, Path lines, float w, float h, float period, float ox, float oy) {
        double side = period / (1 / Math.tan(Math.PI / 12) + 1), row = period * SQ3 / 2;
        int left = (int) (ox / period) + 3, up = (int) (oy / row) + 2;
        for (int j = -up; j <= (h - oy) / row + 2; j++) for (int i = -left; i <= (w - ox) / period + 2; i++) {
            double x = ox + period * (i + (j & 1) / 2.0), y = oy + row * j;
            star(stars, x, y, (period - side) / 2, 12, 0);
            star(lines, x, y, (period - side) / 2, 12, 0);
            for (int q = 0; q < 3; q++) { double t = q * Math.PI / 3; star(lines, x + period / 2 * Math.cos(t), y + period / 2 * Math.sin(t), side / 2, 4, t); }
            for (int q = 0; q < 2; q++) { double t = Math.PI / 6 + q * Math.PI / 3; star(lines, x + period / SQ3 * Math.cos(t), y + period / SQ3 * Math.sin(t), side * SQ3 / 2, 6, Math.PI / 6); }
        }
    }

    /** Étoile à n branches dans un polygone régulier : in = distance du centre au milieu des côtés, a = direction du premier */
    private static void star(Path p, double x, double y, double in, int n, double a) {
        double b = Math.PI / n, al = Math.PI / 2 - TH, r = in * Math.sin(al) / Math.sin(Math.PI - al - b);
        for (int k = 0; k < n; k++) {
            double t = a + 2 * b * k;
            float px = (float) (x + in * Math.cos(t)), py = (float) (y + in * Math.sin(t));
            if (k == 0) p.moveTo(px, py); else p.lineTo(px, py);
            p.lineTo((float) (x + r * Math.cos(t + b)), (float) (y + r * Math.sin(t + b)));
        }
        p.close();
    }
}
