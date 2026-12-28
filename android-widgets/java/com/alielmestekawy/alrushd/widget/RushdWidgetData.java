package com.alielmestekawy.alrushd.widget;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.time.LocalDate;
import java.time.chrono.HijrahDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Rushd (رشد) — storage + rendering helpers for the home-screen widgets.
 *
 * The web app publishes one pre-localized snapshot (see
 * src/lib/widgetSnapshot.js) through {@link RushdWidgetPlugin}; it is kept
 * in this app's private SharedPreferences on the device only. The widgets
 * never use the network, never compute prayer times, and fall back to the
 * app name plus today's Umm al-Qura Hijri date (built into Android via
 * {@link HijrahDate}) before the app has been opened once.
 */
final class RushdWidgetData {

    static final String PREFS = "rushd_widget";
    static final String KEY_SNAPSHOT = "snapshot_json";

    private RushdWidgetData() {
    }

    static void saveSnapshot(Context context, String json) {
        SharedPreferences prefs =
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        prefs.edit().putString(KEY_SNAPSHOT, json).apply();
    }

    /** Parsed snapshot, or an empty object when absent/corrupt. */
    static JSONObject snapshot(Context context) {
        try {
            String json = context
                    .getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                    .getString(KEY_SNAPSHOT, null);
            if (json == null || json.isEmpty()) {
                return new JSONObject();
            }
            return new JSONObject(json);
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static String text(JSONObject snapshot, String key, String fallback) {
        String value = snapshot.optString(key, "");
        return value == null || value.trim().isEmpty() ? fallback : value.trim();
    }

    /** True only while the snapshot's next prayer is still ahead. */
    static boolean nextPrayerIsCurrent(JSONObject snapshot) {
        long at = snapshot.optLong("nextPrayerAt", 0L);
        return at > System.currentTimeMillis();
    }

    /**
     * Today's Hijri (Umm al-Qura) date in the device locale, used only as
     * the pre-first-open fallback; the snapshot's own localized string is
     * preferred whenever the app has published one.
     */
    static String fallbackHijriDate() {
        try {
            HijrahDate today = HijrahDate.from(LocalDate.now());
            DateTimeFormatter formatter = DateTimeFormatter
                    .ofPattern("d MMMM yyyy", Locale.getDefault());
            return formatter.format(today);
        } catch (Exception e) {
            return "";
        }
    }
}
