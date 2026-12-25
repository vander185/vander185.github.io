package com.kmsdigitals.adhan;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Typeface;
import android.os.Bundle;
import android.text.Layout;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.text.style.MetricAffectingSpan;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Widget « Coran » : le début de la page où la lecture s'est arrêtée, dans la lecture (Warsh…) et l'écriture choisies dans l'appli.
 * Un appui reprend la lecture à cette page. Le texte est dessiné avec les polices de l'appli (impossible autrement dans un widget).
 */
public class WidgetQuran extends AppWidgetProvider {
    private static final ExecutorService BG = Executors.newSingleThreadExecutor();

    @Override public void onReceive(Context c, Intent it) {
        String a = it.getAction();
        if (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(a) || AppWidgetManager.ACTION_APPWIDGET_OPTIONS_CHANGED.equals(a)) updateAll(c, goAsync());
        else super.onReceive(c, it);
    }

    static void updateAll(Context ctx, final BroadcastReceiver.PendingResult res) {
        final Context c = ctx.getApplicationContext();
        BG.execute(() -> {
            try {
                AppWidgetManager m = AppWidgetManager.getInstance(c);
                for (int id : m.getAppWidgetIds(new ComponentName(c, WidgetQuran.class))) {
                    Widgets.put(m, id, 290, 130, (w, h) -> build(c, w, h));
                }
            } catch (Throwable ignored) { } finally { if (res != null) res.finish(); }
        });
    }

    static RemoteViews build(Context c, float w, float h) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_quran);
        Motif.quran(c, v, w, h);
        Th k = Th.of(c);
        v.setTextColor(R.id.wq_title, k.acc); v.setTextColor(R.id.wq_page, k.mut); v.setTextColor(R.id.wq_msg, k.coran);
        v.setOnClickPendingIntent(R.id.w_root, Widgets.openPage(c, "quran"));
        try {
            JSONObject q = content(c);
            v.setTextViewText(R.id.wq_title, q.getString("fr"));
            v.setTextViewText(R.id.wq_page, (q.getInt("juz") > 0 ? "Juz " + q.getInt("juz") + " · " : "") + "page " + q.getInt("page"));
            float d = c.getResources().getDisplayMetrics().density;
            Bitmap b = draw(c, q, Math.round((w - 28f) * d), Math.round((h - 24f - 22f) * d), d);
            if (b != null) v.setImageViewBitmap(R.id.wq_text, b);
            v.setViewVisibility(R.id.wq_text, b != null ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.wq_msg, b != null ? View.GONE : View.VISIBLE);
        } catch (Throwable e) {
            v.setTextViewText(R.id.wq_title, "Coran");
            v.setTextViewText(R.id.wq_page, "Ouvrir");
        }
        return v;
    }

    /* ---------- Contenu : page en cours ---------- */
    /** Lit la page une seule fois (le fichier est gros) puis garde le résultat tant que la page et la lecture ne changent pas. */
    static JSONObject content(Context c) throws Exception {
        SharedPreferences sp = Scheduler.prefs(c);
        JSONObject st = new JSONObject(sp.getString("quran", "{}"));
        String riw = st.optString("riw", "warsh"), font = st.optString("font", "magh");
        JSONObject by = st.optJSONObject("lastBy"), last = by == null ? null : by.optJSONObject(riw);
        int page = last == null ? 1 : Math.max(1, last.optInt("page", 1));
        String key = "2|" + riw + "|" + page;
        JSONObject q = null;
        if (key.equals(sp.getString("quranKey", ""))) try { q = new JSONObject(sp.getString("quranPage", "")); } catch (Exception ignored) { }
        if (q == null) { q = read(c, riw, page); sp.edit().putString("quranKey", key).putString("quranPage", q.toString()).apply(); }
        q.put("riw", riw); q.put("font", font);
        return q;
    }

    private static JSONObject read(Context c, String riw, int page) throws Exception {
        String js;
        try (InputStream in = c.getAssets().open("www/data/" + ("warsh".equals(riw) ? "quran" : "q-" + riw) + ".js")) {
            ByteArrayOutputStream o = new ByteArrayOutputStream(1 << 21); byte[] buf = new byte[65536]; int n;
            while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            js = o.toString("UTF-8");
        } catch (java.io.FileNotFoundException e) {
            /* Lecture téléchargée à part, absente de l'APK : on n'affiche que la page */
            return new JSONObject().put("fr", "Coran").put("page", page).put("juz", 0).put("v", new JSONArray());
        }
        JSONObject D = new JSONObject(js.substring(js.indexOf('{'), js.lastIndexOf('}') + 1));
        JSONArray P = D.getJSONArray("p"), S = D.getJSONArray("s"), J = D.getJSONArray("j"), T = D.getJSONArray("t");
        page = Math.min(page, P.length());
        int s = P.getJSONArray(page - 1).getInt(0), v = P.getJSONArray(page - 1).getInt(1);
        int es = 115, ev = 1;
        if (page < P.length()) { es = P.getJSONArray(page).getInt(0); ev = P.getJSONArray(page).getInt(1); }
        int juz = 1;
        for (int i = 0; i < J.length(); i++) { int js0 = J.getJSONArray(i).getInt(0), jv = J.getJSONArray(i).getInt(1); if (js0 < s || (js0 == s && jv <= v)) juz = i + 1; }
        boolean k = D.optInt("k", 0) != 0, b1 = D.optBoolean("b1", false);
        JSONArray t = T.getJSONArray(s - 1), out = new JSONArray();
        /* Versets de cette page, sans passer à la sourate suivante */
        for (int i = v; i <= t.length() && (s < es || i < ev); i++) out.put(new JSONArray().put(i).put(t.getString(i - 1)));
        JSONObject q = new JSONObject().put("fr", S.getJSONArray(s - 1).getString(1)).put("page", page).put("juz", juz).put("k", k).put("v", out);
        if (v == 1 && s != 9 && !(s == 1 && (!k || b1))) q.put("b", D.has("b") ? D.getString("b") : T.getJSONArray(0).getString(0));
        return q;
    }

    /* ---------- Dessin du texte arabe ---------- */
    private static final class Face extends MetricAffectingSpan {
        private final Typeface f; private final float k;
        Face(Typeface f, float k) { this.f = f; this.k = k; }
        @Override public void updateDrawState(TextPaint p) { p.setTypeface(f); p.setTextSize(p.getTextSize() * k); }
        @Override public void updateMeasureState(TextPaint p) { p.setTypeface(f); p.setTextSize(p.getTextSize() * k); }
    }
    private static Typeface face(Context c, String f) { return Typeface.createFromAsset(c.getAssets(), "wfonts/" + f + ".ttf"); }
    private static String num(int n) { StringBuilder b = new StringBuilder(); for (char x : String.valueOf(n).toCharArray()) b.append((char) (0x660 + x - '0')); return b.toString(); }

    static Bitmap draw(Context c, JSONObject q, int w, int h, float dens) throws Exception {
        JSONArray vs = q.getJSONArray("v");
        if (vs.length() == 0 || w < 50 || h < 30) return null;
        String font = q.getString("font"), riw = q.getString("riw");
        boolean uth = "uth".equals(font), magh = false, k = q.optBoolean("k");
        /* Mêmes polices et mêmes proportions que dans l'appli (FONTS de quran.js) */
        String file; float f;
        switch (font) {
            case "uth": file = riw; f = 1f; break;
            case "amiri": file = "amiri-quran"; f = 1f; break;
            case "scheh": file = "scheherazade"; f = 1.05f; break;
            case "naskh": file = "naskh"; f = 0.95f; break;
            case "lateef": file = "lateef"; f = 1.3f; break;
            default: file = "aalmaghribi"; f = 1.2f; magh = true;
        }
        Typeface tf = face(c, file), amiri = face(c, "amiri-quran");
        TextPaint p = new TextPaint(android.graphics.Paint.ANTI_ALIAS_FLAG | android.graphics.Paint.SUBPIXEL_TEXT_FLAG);
        p.setTypeface(tf); p.setColor(Th.of(c).coran);

        CharSequence[] parts = new CharSequence[vs.length()];
        for (int i = 0; i < parts.length; i++) {
            int n = vs.getJSONArray(i).getInt(0); String tx = vs.getJSONArray(i).getString(1);
            SpannableStringBuilder sb = new SpannableStringBuilder();
            if (uth) sb.append(tx).append(k ? "" : " " + num(n));
            else {
                if (k) tx = tx.split("\u00a0")[0];
                if (magh) tx = tx.replace('\u06D2', '\u0649').replace('\u08F0', '\u064B').replace('\u08F1', '\u064C').replace('\u08F2', '\u064D');
                sb.append(tx).append(' ');
                int a = sb.length(); sb.append('\u06DD').append(num(n));
                sb.setSpan(new Face(amiri, magh ? 0.8f : 1f), a, sb.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
            }
            parts[i] = sb;
        }
        String basm = q.optString("b", "");
        /* La plus grande taille où le premier verset tient en entier, puis autant de versets entiers que possible */
        StaticLayout best = null; float used = 0;
        for (int essai = 0; essai < (basm.isEmpty() ? 1 : 2) && best == null; essai++) {
            if (essai == 1) basm = ""; /* petit widget : la place est gardée pour le verset */
            for (float s = 27f; s >= 14f && best == null; s -= 1f) {
                StaticLayout l = lay(p, join(basm, parts, 1), w, s * f * dens);
                if (height(l, s * f * dens) <= h) { best = l; used = s * f * dens; }
            }
        }
        if (best != null) {
            for (int n = 2; n <= parts.length; n++) {
                StaticLayout l = lay(p, join(basm, parts, n), w, used);
                if (height(l, used) > h) break;
                best = l;
            }
        } else {
            /* Verset très long : les lignes entières qui tiennent, puis « … » */
            used = 14f * f * dens;
            CharSequence all = join(basm, parts, 1);
            StaticLayout l = lay(p, all, w, used);
            int line = l.getLineCount() - 1;
            while (line > 0 && l.getLineBottom(line) + used * 0.5f > h) line--;
            int end = l.getLineEnd(line);
            while (end > 1 && best == null) {
                while (end > 1 && all.charAt(end - 1) == ' ') end--;
                StaticLayout cut = lay(p, new SpannableStringBuilder(all.subSequence(0, end)).append(" …"), w, used);
                if (cut.getLineCount() <= line + 1) best = cut;
                else { int sp = all.toString().lastIndexOf(' ', end - 1); if (sp < 1) break; end = sp; }
            }
            if (best == null) best = l;
        }
        p.setTextSize(used);
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        cv.translate(0, Math.max(used * 0.25f, (h - best.getHeight()) / 2f));
        best.draw(cv);
        return b;
    }
    private static float height(StaticLayout l, float size) { return l.getHeight() + size * 0.5f; }
    private static CharSequence join(String basm, CharSequence[] parts, int n) {
        SpannableStringBuilder sb = new SpannableStringBuilder();
        if (!basm.isEmpty()) sb.append(basm).append('\n');
        for (int i = 0; i < n; i++) { if (i > 0) sb.append(' '); sb.append(parts[i]); }
        return sb;
    }
    @SuppressWarnings("deprecation")
    private static StaticLayout lay(TextPaint base, CharSequence t, int w, float size) {
        TextPaint p = new TextPaint(base); p.setTextSize(size);
        float natural = p.getFontMetrics().descent - p.getFontMetrics().ascent;
        return new StaticLayout(t, p, w, Layout.Alignment.ALIGN_CENTER, 1f, size * 1.95f - natural, true);
    }
}
