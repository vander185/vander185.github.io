package com.kmsdigitals.adhan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Après un redémarrage, une mise à jour ou un changement d'heure : on reprogramme. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context ctx, Intent it) { Scheduler.reschedule(ctx); Widgets.updateAll(ctx); }
}
