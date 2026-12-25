package com.kmsdigitals.adhan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Heure de la prière (ou rappel), ou date du calendrier islamique : affiche l'alerte (avec son) puis programme la suivante. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context ctx, Intent it) {
        final Context app = ctx.getApplicationContext();
        long at = it.getLongExtra("at", 0);
        String kind = it.getStringExtra("kind");
        int idx = it.getIntExtra("idx", 4);
        long late = System.currentTimeMillis() - at;
        boolean event = "event".equals(kind);
        /* date du calendrier : le téléphone en veille profonde peut la donner un peu en retard, elle reste utile */
        boolean shown = at > 0 && late < (event ? 180 : 3) * 60000L && late > -3 * 60000L;
        if (shown && event) Alerts.showEvent(app, idx, it.getBooleanExtra("matin", false), false);
        else if (shown) Alerts.show(app, "remind".equals(kind), idx, at);
        Scheduler.reschedule(ctx);
        Widgets.updateAll(ctx);
        final boolean sync = idx == 0 && !event && !"remind".equals(kind);   // une fois par jour (Fajr) : horaires de la mosquée
        if (!shown && !sync) return;
        // Garder l'appli active le temps que le son se joue (et que la synchro se fasse)
        final BroadcastReceiver.PendingResult pr = goAsync();
        new Thread(() -> {
            long t0 = System.currentTimeMillis();
            try { if (sync) MosqueSync.run(app); } catch (Exception ignored) { }
            long wait = 5000 - (System.currentTimeMillis() - t0);
            if (shown && wait > 0) { try { Thread.sleep(wait); } catch (InterruptedException ignored) { } }
            pr.finish();
        }).start();
    }
}
