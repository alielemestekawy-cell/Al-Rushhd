// Rushd native Android notifications.
//
// The web/PWA schedule remains in notifications.js. Inside the
// Capacitor Android shell, the same already-localized events are handed
// to @capacitor/local-notifications instead: Android's AlarmManager and
// the plugin's boot receiver then deliver them while the app process is
// closed and restore them after reboot. No server, push subscription,
// account, or tracking is involved; titles/bodies stay on the device.

export const NATIVE_NOTIFICATION_CHANNEL_ID = 'rushd-reminders';

// Android notification-channel sounds are immutable after a channel is
// created, so each licensed adhan voice gets its own prayer channel.
// Changing the selected voice therefore schedules at-time prayer
// alerts on that voice's channel instead of trying (and failing) to
// mutate the sound of an existing channel.
export const prayerAdhanChannelId = (voiceId) =>
  `rushd-prayer-${String(voiceId ?? '').replace(/[^a-z0-9-]/gi, '-').toLowerCase() || 'adhan'}`;

const cleanText = (value, max) => String(value ?? '').trim().slice(0, max);

/**
 * Stable positive 31-bit Android notification id for an event key.
 * FNV-1a is enough here: ids only need to be deterministic so a resync
 * replaces the same alarm instead of accumulating duplicates.
 */
export function nativeNotificationId(key) {
  let hash = 0x811c9dc5;
  const text = String(key ?? '');
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash & 0x7fffffff) || 1;
}

/**
 * Convert Rushd's platform-neutral events to the Capacitor schema.
 * Pure and injectable-clock friendly for tests. Past/invalid events are
 * dropped, duplicate keys collapse to the last copy, and the Android
 * 32-bit id space is probed deterministically if two keys collide.
 */
export function toNativeNotifications(events, now = Date.now(), options = {}) {
  const byKey = new Map();
  for (const event of Array.isArray(events) ? events : []) {
    const at = Number(event?.at);
    const key = cleanText(event?.key, 240);
    const title = cleanText(event?.title, 160);
    const body = cleanText(event?.body, 500);
    if (!key || !title || !body || !Number.isFinite(at) || at <= now) continue;
      byKey.set(key, {
        key, at: Math.round(at), title, body,
        url: cleanText(event?.url, 240) || '/',
        kind: cleanText(event?.kind, 40),
        before: Number(event?.before) || 0,
      });
  }

  const usedIds = new Set();
  return [...byKey.values()]
    .sort((a, b) => a.at - b.at || a.key.localeCompare(b.key))
    .slice(0, 250)
    .map((event) => {
      let id = nativeNotificationId(event.key);
      while (usedIds.has(id)) id = id === 0x7fffffff ? 1 : id + 1;
      usedIds.add(id);
      const useAdhanSound = Boolean(options.adhanSoundResource)
        && event.kind === 'prayer' && event.before === 0;
      return {
        id,
        title: event.title,
        body: event.body,
        largeBody: event.body,
        channelId: useAdhanSound
          ? prayerAdhanChannelId(options.adhanVoiceId)
          : NATIVE_NOTIFICATION_CHANNEL_ID,
        ...(useAdhanSound ? { sound: cleanText(options.adhanSoundResource, 120) } : {}),
        autoCancel: true,
        iconColor: '#C9A227',
        schedule: { at: new Date(event.at), allowWhileIdle: true },
        extra: { key: event.key, url: event.url },
      };
    });
}

const mapPermission = (value) => {
  if (value === 'granted') return 'granted';
  if (value === 'denied') return 'denied';
  return 'default';
};

async function loadCapacitorLocalNotifications() {
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (!Capacitor?.isNativePlatform?.() || Capacitor.getPlatform?.() !== 'android') return null;
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    return LocalNotifications ?? null;
  } catch {
    return null;
  }
}

/**
 * Bridge factory with an injectable plugin loader. Production uses the
 * lazy Capacitor loader above; tests use a fake plugin and therefore
 * exercise permission, exact-alarm, cancellation and resync behaviour
 * without an Android device.
 */
export function createNativeNotificationBridge(loadPlugin = loadCapacitorLocalNotifications) {
  let pluginPromise = null;
  let lastSignature = null;
  let queue = Promise.resolve();

  const plugin = () => {
    if (!pluginPromise) pluginPromise = Promise.resolve().then(loadPlugin).catch(() => null);
    return pluginPromise;
  };

  const stateFromPlugin = async (native) => {
    const [permission, exact] = await Promise.all([
      native.checkPermissions(),
      native.checkExactNotificationSetting?.().catch(() => null) ?? Promise.resolve(null),
    ]);
    return {
      native: true,
      permission: mapPermission(permission?.display),
      exactAlarm: exact ? mapPermission(exact.exact_alarm) : 'unsupported',
    };
  };

  const enqueue = (work) => {
    const run = queue.then(work, work);
    // Keep the chain alive after a failure; callers still see `run`.
    queue = run.catch(() => {});
    return run;
  };

  async function getState() {
    const native = await plugin();
    if (!native) return null;
    try { return await stateFromPlugin(native); } catch { return null; }
  }

  async function requestPermission() {
    const native = await plugin();
    if (!native) return null;
    try {
      const before = await stateFromPlugin(native);
      if (before.permission === 'default') await native.requestPermissions();
      return await stateFromPlugin(native);
    } catch {
      return null;
    }
  }

  async function openExactAlarmSettings() {
    const native = await plugin();
    if (!native?.changeExactNotificationSetting) return null;
    try {
      await native.changeExactNotificationSetting();
      return await stateFromPlugin(native);
    } catch {
      return getState();
    }
  }

  const ensureChannel = async (native, channelName, channelDescription, options = {}) => {
    await native.createChannel({
      id: NATIVE_NOTIFICATION_CHANNEL_ID,
      name: cleanText(channelName, 80) || 'Rushd reminders',
      description: cleanText(channelDescription, 240),
      importance: 4, // IMPORTANCE_HIGH: prayer/reminder alerts heads-up.
      visibility: 0, // VISIBILITY_PRIVATE on the lock screen.
      vibration: true,
    });
    // Prayer-at-time channel with the selected licensed adhan as its
    // sound. `sound` is the Android raw-resource name (no extension)
    // bundled by scripts/install-android-adhan-sounds.mjs; App.jsx
    // only passes it when that bundling actually happened.
    if (options.adhanSoundResource) {
      await native.createChannel({
        id: prayerAdhanChannelId(options.adhanVoiceId),
        name: cleanText(options.adhanChannelName, 80) || 'Prayer adhan',
        description: cleanText(channelDescription, 240),
        importance: 4,
        visibility: 0,
        vibration: true,
        sound: cleanText(options.adhanSoundResource, 120),
      });
    }
  };

  /**
   * Replace the complete pending set with `events`. Replacing (rather
   * than only adding) is what makes disabling a prayer/custom reminder
   * cancel its already-armed Android alarm. Identical event + channel
   * + permission + exact-alarm state is skipped, so ordinary rerenders
   * do not rewrite AlarmManager; returning from exact-alarm settings
   * changes the signature and re-arms the same events exactly.
   */
  function sync(events, options = {}) {
    return enqueue(async () => {
      const native = await plugin();
      if (!native) return null;
      const state = await stateFromPlugin(native);
      const notifications = toNativeNotifications(events, options.now ?? Date.now(), options);
      const channelName = cleanText(options.channelName, 80) || 'Rushd reminders';
      const channelDescription = cleanText(options.channelDescription, 240);
      const signature = JSON.stringify({
        state,
        channelName,
        channelDescription,
        adhanVoiceId: options.adhanVoiceId ?? '',
        adhanSoundResource: options.adhanSoundResource ?? '',
        adhanChannelName: options.adhanChannelName ?? '',
        notifications: notifications.map((n) => ({
          ...n,
          schedule: { at: n.schedule.at.getTime(), allowWhileIdle: true },
        })),
      });
      if (signature === lastSignature) {
        return { ...state, scheduled: state.permission === 'granted' ? notifications.length : 0, skipped: true };
      }

      const pending = await native.getPending();
      const pendingIds = (pending?.notifications ?? [])
        .map((n) => Number(n?.id))
        .filter((id) => Number.isInteger(id));
      if (pendingIds.length) {
        await native.cancel({ notifications: pendingIds.map((id) => ({ id })) });
      }

      let scheduled = 0;
      if (state.permission === 'granted' && notifications.length) {
        await ensureChannel(native, channelName, channelDescription, options);
        const result = await native.schedule({ notifications });
        scheduled = result?.notifications?.length ?? notifications.length;
      }
      lastSignature = signature;
      return { ...state, scheduled, skipped: false };
    }).catch(() => null);
  }

  /** Immediate test notification through the same native channel. */
  function show(title, body, key, options = {}) {
    return enqueue(async () => {
      const native = await plugin();
      if (!native) return null;
      const state = await stateFromPlugin(native);
      if (state.permission !== 'granted') return { ...state, scheduled: 0 };
      await ensureChannel(native, options.channelName, options.channelDescription);
      const at = Date.now() + 750;
      await native.schedule({
        notifications: [{
          id: nativeNotificationId(`${key || 'test'}-${at}`),
          title: cleanText(title, 160),
          body: cleanText(body, 500),
          largeBody: cleanText(body, 500),
          channelId: NATIVE_NOTIFICATION_CHANNEL_ID,
          autoCancel: true,
          iconColor: '#C9A227',
          schedule: { at: new Date(at), allowWhileIdle: true },
          extra: { key: cleanText(key, 240), url: '/' },
        }],
      });
      return { ...state, scheduled: 1 };
    }).catch(() => null);
  }

  return { getState, requestPermission, openExactAlarmSettings, sync, show };
}

const defaultBridge = createNativeNotificationBridge();

export const getNativeNotificationState = () => defaultBridge.getState();
export const requestNativeNotificationPermission = () => defaultBridge.requestPermission();
export const openNativeExactAlarmSettings = () => defaultBridge.openExactAlarmSettings();
export const syncNativeNotifications = (events, options) => defaultBridge.sync(events, options);
export const showNativeNotification = (title, body, key, options) =>
  defaultBridge.show(title, body, key, options);
