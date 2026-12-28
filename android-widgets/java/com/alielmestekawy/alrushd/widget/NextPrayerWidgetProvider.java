package com.alielmestekawy.alrushd.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import com.alielmestekawy.alrushd.R;

import org.json.JSONObject;

/**
 * Rushd (رشد) — "next prayer" home-screen widget (original design:
 * deep navy + gold, matching the app identity).
 *
 * Renders only the snapshot the app last published on this device. When
 * that prayer time has passed (app not opened since), it shows the app
 * name and Hijri date instead of a stale time. Tapping opens the app.
 */
public class NextPrayerWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager,
                         int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            manager.updateAppWidget(id, buildViews(context));
        }
    }

    private RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(
                context.getPackageName(), R.layout.widget_next_prayer);
        JSONObject snapshot = RushdWidgetData.snapshot(context);
        String appName = RushdWidgetData.text(snapshot, "appName", "Rushd");
        String hijri = RushdWidgetData.text(
                snapshot, "hijri", RushdWidgetData.fallbackHijriDate());

        views.setTextViewText(R.id.widget_app_name, appName);
        views.setTextViewText(R.id.widget_hijri, hijri);

        if (RushdWidgetData.nextPrayerIsCurrent(snapshot)) {
            views.setViewVisibility(R.id.widget_prayer_block, View.VISIBLE);
            views.setViewVisibility(R.id.widget_open_hint, View.GONE);
            views.setTextViewText(R.id.widget_next_label,
                    RushdWidgetData.text(snapshot, "nextPrayerLabel", ""));
            views.setTextViewText(R.id.widget_next_name,
                    RushdWidgetData.text(snapshot, "nextPrayerName", ""));
            views.setTextViewText(R.id.widget_next_time,
                    RushdWidgetData.text(snapshot, "nextPrayerTime", ""));
            views.setTextViewText(R.id.widget_city,
                    RushdWidgetData.text(snapshot, "city", ""));
        } else {
            // No snapshot yet, or its prayer already passed: never show a
            // stale time — invite opening the app to refresh it.
            views.setViewVisibility(R.id.widget_prayer_block, View.GONE);
            views.setViewVisibility(R.id.widget_open_hint, View.VISIBLE);
            views.setTextViewText(R.id.widget_open_hint,
                    RushdWidgetData.text(snapshot, "openAppLabel",
                            context.getString(R.string.widget_open_app)));
        }

        Intent launch = context.getPackageManager()
                .getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pending = PendingIntent.getActivity(
                    context, 0, launch,
                    PendingIntent.FLAG_UPDATE_CURRENT
                            | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_root, pending);
        }
        return views;
    }
}
