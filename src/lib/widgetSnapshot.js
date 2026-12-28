// Rushd (رشد) — Android home-screen widget snapshot bridge.
//
// The native widgets (android-widgets/) never compute prayer times and
// never touch the network. The web app — which already knows the user's
// city, calculation method, language and daily goal — publishes one
// small, pre-localized snapshot through the local Capacitor plugin
// "RushdWidget"; the plugin stores it in the app's private
// SharedPreferences on this device only and asks Android to redraw the
// widgets. Nothing leaves the device, no account, no tracking.
//
// On the web/PWA this is a no-op: Capacitor is only present inside the
// native shell, and any failure is swallowed so the UI never breaks.

const cleanText = (value, max = 120) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const cleanEpoch = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

/** Build the JSON-safe snapshot the native widgets render. Pure. */
export function buildWidgetSnapshot(input = {}) {
  const percent = Number(input.goalPercent);
  return {
    version: 1,
    appName: cleanText(input.appName, 40) || 'Rushd',
    nextPrayerLabel: cleanText(input.nextPrayerLabel, 60),
    nextPrayerName: cleanText(input.nextPrayerName, 60),
    nextPrayerTime: cleanText(input.nextPrayerTime, 40),
    nextPrayerAt: cleanEpoch(input.nextPrayerAt),
    city: cleanText(input.city, 80),
    hijri: cleanText(input.hijri, 80),
    goalLabel: cleanText(input.goalLabel, 60),
    goalPercent: Number.isFinite(percent)
      ? Math.min(100, Math.max(0, Math.round(percent)))
      : 0,
    streakText: cleanText(input.streakText, 80),
    openAppLabel: cleanText(input.openAppLabel, 80),
    updatedAt: cleanEpoch(input.updatedAt) || Date.now(),
  };
}

/**
 * Identity of a snapshot's visible content. `updatedAt` is excluded:
 * it changes on every build even when nothing the widgets show has
 * changed. Pure.
 */
export function widgetSnapshotSignature(snapshot) {
  const { updatedAt, ...visible } = buildWidgetSnapshot(snapshot);
  return JSON.stringify(visible);
}

let pluginPromise = null;
let lastPublishedSignature = null;

/**
 * Publish a snapshot to the native widgets when running inside the
 * Android shell. Returns true only when the native plugin accepted it;
 * false on web/PWA or on any error (never throws).
 */
export async function publishWidgetSnapshot(snapshot) {
  try {
    if (!pluginPromise) {
      pluginPromise = import('@capacitor/core').then(({ Capacitor, registerPlugin }) => {
        if (!Capacitor?.isNativePlatform?.()) return null;
        return registerPlugin('RushdWidget');
      }).catch(() => null);
    }
    const plugin = await pluginPromise;
    if (!plugin?.setSnapshot) return false;
    // Skip republishing identical content: the native side stores the
    // snapshot and redraws on every publish, so a repeat would only
    // cost a storage write and a redraw. Cached only after the plugin
    // accepted it, so a failed publish is retried next time.
    const signature = widgetSnapshotSignature(snapshot);
    if (signature === lastPublishedSignature) return true;
    await plugin.setSnapshot({ snapshot: buildWidgetSnapshot(snapshot) });
    lastPublishedSignature = signature;
    return true;
  } catch {
    return false;
  }
}
