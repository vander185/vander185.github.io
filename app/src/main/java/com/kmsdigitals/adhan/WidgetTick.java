package com.kmsdigitals.adhan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Rafraîchit les widgets à l'heure prévue. */
public class WidgetTick extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent it) { Widgets.updateAll(c); }
}
