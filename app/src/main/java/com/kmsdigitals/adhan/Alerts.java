package com.kmsdigitals.adhan;

import android.animation.ObjectAnimator;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.UiModeManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.view.animation.LinearInterpolator;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Alerte discrète : bannière par-dessus les applis sur TV (si autorisée), sinon notification silencieuse. */
final class Alerts {
    static final int TURQ = 0xFF5EE0D0, GOLD = 0xFFF6C76A, NAVY = 0xFF0B1424;
    static final String CH = "prieres";

    static boolean isTV(Context c) {
        UiModeManager um = (UiModeManager) c.getSystemService(Context.UI_MODE_SERVICE);
        return (um != null && um.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION)
                || c.getPackageManager().hasSystemFeature(PackageManager.FEATURE_LEANBACK);
    }
    static boolean canOverlay(Context c) { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c); }

    static String city(Context c) {
        try { return new JSONObject(Scheduler.prefs(c).getString("cfg", "{}")).optJSONObject("loc").optString("city", ""); }
        catch (Exception e) { return ""; }
    }
    /** Iqama (ou Jumu'a) de la prière dont l'athan est à « at » : {instant, 1 si Jumu'a}, ou null */
    static long[] iqama(Context c, int idx, long at) {
        try {
            JSONObject all = new JSONObject(Scheduler.prefs(c).getString("cfg", "{}")), st = all.getJSONObject("settings");
            java.util.Calendar k = java.util.Calendar.getInstance(); k.setTimeInMillis(at);
            int y = k.get(java.util.Calendar.YEAR), m = k.get(java.util.Calendar.MONTH) + 1, d = k.get(java.util.Calendar.DAY_OF_MONTH);
            long[] t = new long[6]; java.util.Arrays.fill(t, at);
            long q = Prayer.iqama(st, y, m, d, t)[idx];
            return q > at ? new long[]{q, idx == 2 && Prayer.jumua(st, y, m, d) ? 1 : 0} : null;
        } catch (Exception e) { return null; }
    }
    private static String iqamaText(long[] q) { return (q[1] == 1 ? "Jumu’a à " : "Iqama à ") + new SimpleDateFormat("HH:mm", Locale.FRANCE).format(new Date(q[0])); }

    static int duration(Context c) {
        try { return Math.max(5, new JSONObject(Scheduler.prefs(c).getString("cfg", "{}")).optJSONObject("settings").optInt("duration", 15)); }
        catch (Exception e) { return 15; }
    }

    /* ---------- Son de la notification (carillon / doux / aucun) ---------- */
    private static android.media.MediaPlayer player;
    static String soundName(Context c) {
        try { return new JSONObject(Scheduler.prefs(c).getString("cfg", "{}")).optJSONObject("settings").optString("sound", "carillon"); }
        catch (Exception e) { return "carillon"; }
    }
    static void playSound(Context ctx, boolean remind) {
        try {
            String s = soundName(ctx);
            if ("off".equals(s)) return;
            boolean tv = isTV(ctx);
            if (!tv) {   // téléphone en silencieux / vibreur : on respecte
                android.media.AudioManager am = (android.media.AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
                if (am != null && am.getRingerMode() != android.media.AudioManager.RINGER_MODE_NORMAL) return;
            }
            int res = remind ? R.raw.rappel : ("doux".equals(s) ? R.raw.doux : R.raw.carillon);
            if (player != null) { try { player.release(); } catch (Exception ignored) { } player = null; }
            android.media.MediaPlayer mp = new android.media.MediaPlayer();
            mp.setAudioAttributes(new android.media.AudioAttributes.Builder()
                    .setUsage(tv ? android.media.AudioAttributes.USAGE_MEDIA : android.media.AudioAttributes.USAGE_NOTIFICATION_EVENT)
                    .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            android.content.res.AssetFileDescriptor afd = ctx.getApplicationContext().getResources().openRawResourceFd(res);
            mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            mp.setOnCompletionListener(m -> { try { m.release(); } catch (Exception ignored) { } if (player == m) player = null; });
            mp.prepare();
            mp.start();
            player = mp;
        } catch (Exception ignored) { }
    }

    static void show(final Context ctx, final boolean remind, final int idx, final long at) {
        playSound(ctx, remind);
        final long prayerAt = remind ? at + 600000L : at;
        final String time = new SimpleDateFormat("HH:mm", Locale.FRANCE).format(new Date(prayerAt));
        if (isTV(ctx) && canOverlay(ctx)) {
            new Handler(Looper.getMainLooper()).post(() -> {
                try { overlay(ctx, remind, idx, time, prayerAt); } catch (Exception e) { notify(ctx, remind, idx, time, prayerAt); }
            });
        } else notify(ctx, remind, idx, time, prayerAt);
    }

    static void notify(Context ctx, boolean remind, int idx, String time, long at) {
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "Heures de prière", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("Notification discrète à l'heure de chaque prière");
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        String c = city(ctx);
        String title = remind ? Prayer.FR[idx] + " dans 10 minutes" : Prayer.FR[idx] + " · " + time;
        String text = (remind ? "Prière à " + time : "C'est l'heure de la prière") + (c.isEmpty() ? "" : " à " + c);
        long[] q = iqama(ctx, idx, at);
        if (q != null) text = remind ? "Prière à " + time + " · " + iqamaText(q) : iqamaText(q) + " (dans " + Math.round((q[0] - at) / 60000f) + " min)";
        Intent open = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 2, open, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0));
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CH) : new Notification.Builder(ctx);
        b.setSmallIcon(R.drawable.ic_stat).setContentTitle(title).setContentText(text + "  " + Prayer.AR[idx])
                .setColor(remind ? GOLD : TURQ).setAutoCancel(true).setContentIntent(pi)
                .setCategory(Notification.CATEGORY_REMINDER);
        if (Build.VERSION.SDK_INT >= 26) b.setTimeoutAfter(20 * 60000L);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH).setDefaults(0).setVibrate(new long[]{0});
        try { nm.notify(10 + idx, b.build()); } catch (SecurityException ignored) { }
    }

    private static int dp(Context c, float v) { return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, c.getResources().getDisplayMetrics())); }
    private static TextView tv(Context c, String s, float sp, int color, boolean bold) {
        TextView t = new TextView(c);
        t.setText(s); t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp); t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setSingleLine(true);
        return t;
    }

    /** Bannière en haut à droite, qui ne prend ni le focus ni la télécommande, puis disparaît seule. */
    static void overlay(final Context ctx, boolean remind, int idx, String time, long at) {
        final WindowManager wm = (WindowManager) ctx.getSystemService(Context.WINDOW_SERVICE);
        int acc = remind ? GOLD : TURQ;

        LinearLayout card = new LinearLayout(ctx);
        card.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xF0080F1C); bg.setCornerRadius(dp(ctx, 22)); bg.setStroke(dp(ctx, 1.5f), (acc & 0x00FFFFFF) | 0x8C000000);
        card.setBackground(bg);
        card.setElevation(dp(ctx, 12));

        LinearLayout row = new LinearLayout(ctx);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(dp(ctx, 16), dp(ctx, 14), dp(ctx, 20), dp(ctx, 12));

        FrameLayout ic = new FrameLayout(ctx);
        GradientDrawable circ = new GradientDrawable(); circ.setShape(GradientDrawable.OVAL); circ.setColor(acc);
        ic.setBackground(circ);
        ImageView iv = new ImageView(ctx); iv.setImageResource(R.drawable.ic_mosque_dark);
        ic.addView(iv, new FrameLayout.LayoutParams(dp(ctx, 30), dp(ctx, 30), Gravity.CENTER));
        row.addView(ic, new LinearLayout.LayoutParams(dp(ctx, 56), dp(ctx, 56)));

        LinearLayout col = new LinearLayout(ctx);
        col.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams colLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1);
        colLp.leftMargin = dp(ctx, 16);
        TextView eb = tv(ctx, remind ? "DANS 10 MINUTES" : "C'EST L'HEURE DE LA PRIÈRE", 11, acc, true);
        eb.setLetterSpacing(0.14f);
        col.addView(eb);
        LinearLayout nameRow = new LinearLayout(ctx);
        nameRow.setOrientation(LinearLayout.HORIZONTAL);
        nameRow.setGravity(Gravity.BOTTOM);
        nameRow.addView(tv(ctx, Prayer.FR[idx], 28, Color.WHITE, true), new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        nameRow.addView(tv(ctx, Prayer.AR[idx], 20, Color.WHITE, true));
        col.addView(nameRow);
        String c = city(ctx);
        long[] q = iqama(ctx, idx, at);
        TextView meta = tv(ctx, time + (q != null ? "   ·   " + iqamaText(q) : c.isEmpty() ? "" : "   ·   " + c), 14, 0xFFC9D5E8, false);
        col.addView(meta);
        row.addView(col, colLp);
        card.addView(row);

        View bar = new View(ctx);
        bar.setBackgroundColor(acc);
        bar.setPivotX(0);
        card.addView(bar, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(ctx, 3)));

        int type = Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE;
        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(dp(ctx, 400), WindowManager.LayoutParams.WRAP_CONTENT, type,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.TOP | Gravity.END;
        lp.x = dp(ctx, 28); lp.y = dp(ctx, 28);
        lp.windowAnimations = android.R.style.Animation_Toast;
        wm.addView(card, lp);

        long ms = duration(ctx) * 1000L;
        ObjectAnimator an = ObjectAnimator.ofFloat(bar, "scaleX", 1f, 0f);
        an.setDuration(ms); an.setInterpolator(new LinearInterpolator()); an.start();
        new Handler(Looper.getMainLooper()).postDelayed(() -> { try { wm.removeView(card); } catch (Exception ignored) { } }, ms);
    }
}
