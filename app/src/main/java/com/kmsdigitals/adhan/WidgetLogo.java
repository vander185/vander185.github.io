package com.kmsdigitals.adhan;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.widget.RemoteViews;

/** Widget « logo seul » : le logo sans fond (impossible avec une icône d'appli Android), un appui ouvre l'appli. */
public class WidgetLogo extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_logo);
        v.setOnClickPendingIntent(R.id.w_root, Widgets.openApp(c));
        m.updateAppWidget(ids, v);
    }
}
