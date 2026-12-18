package com.kmsdigitals.adhan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Heure de la prière (ou rappel) : affiche l'alerte puis programme la suivante. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context ctx, Intent it) {
        long at = it.getLongExtra("at", 0);
        String kind = it.getStringExtra("kind");
        int idx = it.getIntExtra("idx", 4);
        long late = System.currentTimeMillis() - at;
        if (at > 0 && late < 3 * 60000L && late > -3 * 60000L) Alerts.show(ctx.getApplicationContext(), "remind".equals(kind), idx, at);
        Scheduler.reschedule(ctx);
        Widgets.updateAll(ctx);
        /* Une fois par jour (à Fajr) : horaires du jour de la mosquée */
        if (idx == 0 && !"remind".equals(kind)) { final android.content.BroadcastReceiver.PendingResult pr = goAsync(); final Context app = ctx.getApplicationContext(); new Thread(() -> { try { MosqueSync.run(app); } finally { pr.finish(); } }).start(); }
    }
}
