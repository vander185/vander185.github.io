package com.kmsdigitals.adhan;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** Grand widget : les 6 horaires du jour. */
public class WidgetLarge extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { Widgets.updateAll(c); }
    @Override public void onDisabled(Context c) { Widgets.updateAll(c); }
}
