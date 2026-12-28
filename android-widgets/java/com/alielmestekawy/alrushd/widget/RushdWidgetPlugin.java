package com.alielmestekawy.alrushd.widget;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Rushd (رشد) — local Capacitor plugin that receives the widget snapshot
 * from the web app (src/lib/widgetSnapshot.js), stores it in the app's
 * private SharedPreferences, and asks Android to redraw both widgets.
 * No network, no account, nothing leaves the device.
 *
 * Registered from MainActivity by scripts/install-android-widgets.mjs.
 */
@CapacitorPlugin(name = "RushdWidget")
public class RushdWidgetPlugin extends Plugin {

    @PluginMethod
    public void setSnapshot(PluginCall call) {
        JSObject snapshot = call.getObject("snapshot");
        if (snapshot == null) {
            call.reject("snapshot is required");
            return;
        }
        Context context = getContext();
        RushdWidgetData.saveSnapshot(context, snapshot.toString());
        requestWidgetUpdate(context, NextPrayerWidgetProvider.class);
        requestWidgetUpdate(context, TodayWidgetProvider.class);
        call.resolve();
    }

    private void requestWidgetUpdate(Context context,
                                     Class<?> providerClass) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(
                new ComponentName(context, providerClass));
        if (ids == null || ids.length == 0) {
            return;
        }
        Intent intent = new Intent(context, providerClass);
        intent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        intent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        context.sendBroadcast(intent);
    }
}
