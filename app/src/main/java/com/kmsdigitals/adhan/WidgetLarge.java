package com.kmsdigitals.adhan;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.os.Bundle;

/** Grand widget : les 6 horaires du jour. */
public class WidgetLarge extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Widgets.updateAll(c); }
    @Override public void onDisabled(Context c) { Widgets.updateAll(c); }
    /** Le widget a été agrandi ou réduit : on redessine à la nouvelle taille. */
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        Widgets.update(c, m, id, true, System.currentTimeMillis());
    }
}
