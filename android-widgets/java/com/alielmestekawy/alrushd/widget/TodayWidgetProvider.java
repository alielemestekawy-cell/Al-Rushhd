package com.alielmestekawy.alrushd.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import com.alielmestekawy.alrushd.R;

import org.json.JSONObject;

/**
 * Rushd (رشد) — "today" home-screen widget: Hijri date, the unified
 * daily-goal percentage with a progress bar, and the forgiving-streak
 * line, all from the snapshot the app last published on this device.
 * Tapping opens the app. No network, no tracking.
 */
public class TodayWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager,
                         int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            manager.updateAppWidget(id, buildViews(context));
        }
    }

    private RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(
                context.getPackageName(), R.layout.widget_today);
        JSONObject snapshot = RushdWidgetData.snapshot(context);
        String appName = RushdWidgetData.text(snapshot, "appName", "Rushd");
        String hijri = RushdWidgetData.text(
                snapshot, "hijri", RushdWidgetData.fallbackHijriDate());
        int percent = Math.min(100, Math.max(0,
                snapshot.optInt("goalPercent", 0)));

        views.setTextViewText(R.id.widget_today_app_name, appName);
        views.setTextViewText(R.id.widget_today_hijri, hijri);
        views.setTextViewText(R.id.widget_goal_label,
                RushdWidgetData.text(snapshot, "goalLabel",
                        context.getString(R.string.widget_today_goal)));
        views.setTextViewText(R.id.widget_goal_percent, percent + "%");
        views.setProgressBar(R.id.widget_goal_bar, 100, percent, false);
        views.setTextViewText(R.id.widget_streak,
                RushdWidgetData.text(snapshot, "streakText", ""));

        Intent launch = context.getPackageManager()
                .getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pending = PendingIntent.getActivity(
                    context, 1, launch,
                    PendingIntent.FLAG_UPDATE_CURRENT
                            | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_today_root, pending);
        }
        return views;
    }
}
