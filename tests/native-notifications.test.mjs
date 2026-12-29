import assert from 'node:assert/strict';
import test from 'node:test';
import {
  NATIVE_NOTIFICATION_CHANNEL_ID,
  createNativeNotificationBridge,
  nativeNotificationId,
  toNativeNotifications,
} from '../src/lib/nativeNotifications.js';
import {
  EXACT_ALARM_PERMISSION,
  patchAndroidManifestForExactAlarm,
} from '../scripts/install-android-notifications.mjs';

const NOW = Date.UTC(2026, 11, 28, 9, 0, 0);
const event = (key, minutes, title = key) => ({
  key,
  at: NOW + minutes * 60000,
  title,
  body: `${title} body`,
  url: '/',
});

function fakePlugin({ permission = 'granted', exact = 'granted' } = {}) {
  const calls = [];
  let pending = [{ id: 999 }];
  return {
    calls,
    get pending() { return pending; },
    setExact(value) { exact = value; },
    async checkPermissions() { return { display: permission }; },
    async requestPermissions() { permission = 'granted'; return { display: permission }; },
    async checkExactNotificationSetting() { return { exact_alarm: exact }; },
    async changeExactNotificationSetting() { exact = 'granted'; return { exact_alarm: exact }; },
    async createChannel(channel) { calls.push(['channel', channel]); },
    async getPending() { calls.push(['pending']); return { notifications: pending }; },
    async cancel(options) {
      calls.push(['cancel', options]);
      const ids = new Set(options.notifications.map((n) => n.id));
      pending = pending.filter((n) => !ids.has(n.id));
    },
    async schedule(options) {
      calls.push(['schedule', options]);
      pending = options.notifications.map((n) => ({ id: n.id }));
      return { notifications: pending };
    },
  };
}

test('native ids are stable positive Android ints', () => {
  const id = nativeNotificationId('prayer-2026-12-28-fajr-0');
  assert.equal(id, nativeNotificationId('prayer-2026-12-28-fajr-0'));
  assert.ok(Number.isInteger(id) && id > 0 && id <= 0x7fffffff);
});

test('event conversion drops past/invalid, dedupes, sorts and arms while idle', () => {
  const notifications = toNativeNotifications([
    event('later', 30),
    event('past', -1),
    { key: 'bad', at: 'nope', title: 'x', body: 'y' },
    event('soon', 5, 'old title'),
    event('soon', 5, 'new title'),
  ], NOW);
  assert.deepEqual(notifications.map((n) => n.extra.key), ['soon', 'later']);
  assert.equal(notifications[0].title, 'new title');
  assert.equal(notifications[0].channelId, NATIVE_NOTIFICATION_CHANNEL_ID);
  assert.equal(notifications[0].schedule.allowWhileIdle, true);
  assert.equal(notifications[0].schedule.at.getTime(), NOW + 5 * 60000);
  assert.equal(new Set(notifications.map((n) => n.id)).size, notifications.length);
});

test('sync replaces pending alarms, skips identical state, and cancels on empty', async () => {
  const plugin = fakePlugin();
  const bridge = createNativeNotificationBridge(async () => plugin);
  const events = [event('fajr', 10), event('dhuhr', 60)];

  const first = await bridge.sync(events, { now: NOW, channelName: 'Reminders' });
  assert.equal(first.scheduled, 2);
  assert.deepEqual(plugin.calls.find(([name]) => name === 'cancel')[1], {
    notifications: [{ id: 999 }],
  });
  assert.equal(plugin.pending.length, 2);

  const callCount = plugin.calls.length;
  const second = await bridge.sync(events, { now: NOW, channelName: 'Reminders' });
  assert.equal(second.skipped, true);
  assert.equal(plugin.calls.length, callCount, 'identical sync must not rewrite AlarmManager');

  const cleared = await bridge.sync([], { now: NOW, channelName: 'Reminders' });
  assert.equal(cleared.scheduled, 0);
  assert.deepEqual(plugin.pending, []);
});

test('exact-alarm grant change re-arms the same events', async () => {
  const plugin = fakePlugin({ exact: 'denied' });
  const bridge = createNativeNotificationBridge(async () => plugin);
  const events = [event('maghrib', 20)];

  const before = await bridge.sync(events, { now: NOW });
  assert.equal(before.exactAlarm, 'denied');
  const schedulesBefore = plugin.calls.filter(([name]) => name === 'schedule').length;

  const opened = await bridge.openExactAlarmSettings();
  assert.equal(opened.exactAlarm, 'granted');
  const after = await bridge.sync(events, { now: NOW });
  assert.equal(after.skipped, false);
  assert.equal(
    plugin.calls.filter(([name]) => name === 'schedule').length,
    schedulesBefore + 1,
  );
});

test('denied notification permission cancels pending and schedules nothing', async () => {
  const plugin = fakePlugin({ permission: 'denied' });
  const bridge = createNativeNotificationBridge(async () => plugin);
  const result = await bridge.sync([event('isha', 15)], { now: NOW });
  assert.equal(result.permission, 'denied');
  assert.equal(result.scheduled, 0);
  assert.deepEqual(plugin.pending, []);
  assert.equal(plugin.calls.some(([name]) => name === 'schedule'), false);
});

test('permission request maps prompt to granted through the plugin', async () => {
  const plugin = fakePlugin({ permission: 'prompt' });
  const bridge = createNativeNotificationBridge(async () => plugin);
  assert.equal((await bridge.getState()).permission, 'default');
  assert.equal((await bridge.requestPermission()).permission, 'granted');
});

test('web/no plugin is a clean null, never a throw', async () => {
  const bridge = createNativeNotificationBridge(async () => null);
  assert.equal(await bridge.getState(), null);
  assert.equal(await bridge.sync([event('fajr', 5)], { now: NOW }), null);
  assert.equal(await bridge.show('t', 'b', 'test'), null);
});

test('exact-alarm manifest patch is inserted once and fails loudly without anchors', () => {
  const manifest = '<manifest><application android:label="Rushd" /></manifest>';
  const once = patchAndroidManifestForExactAlarm(manifest);
  assert.match(once, new RegExp(EXACT_ALARM_PERMISSION.replaceAll('.', '\\.')));
  assert.equal(patchAndroidManifestForExactAlarm(once), once);
  assert.throws(() => patchAndroidManifestForExactAlarm('<manifest>'), /anchor/);
});

test('at-time prayer alerts use selected adhan channel/sound, reminders do not', async () => {
  const prayer = { ...event('prayer-fajr', 10), kind: 'prayer', prayer: 'fajr', before: 0 };
  const before = { ...event('prayer-fajr-before', 5), kind: 'prayer', prayer: 'fajr', before: 5 };
  const custom = event('custom', 7);
  const options = {
    adhanVoiceId: 'aaqib-azeez',
    adhanSoundResource: 'adhan_aaqib_azeez',
    adhanChannelName: 'Prayer adhan',
  };
  const converted = toNativeNotifications([prayer, before, custom], NOW, options);
  const byKey = Object.fromEntries(converted.map((n) => [n.extra.key, n]));
  assert.equal(byKey['prayer-fajr'].channelId, 'rushd-prayer-aaqib-azeez');
  assert.equal(byKey['prayer-fajr'].sound, 'adhan_aaqib_azeez');
  assert.equal(byKey['prayer-fajr-before'].channelId, NATIVE_NOTIFICATION_CHANNEL_ID);
  assert.equal(byKey['prayer-fajr-before'].sound, undefined);
  assert.equal(byKey.custom.channelId, NATIVE_NOTIFICATION_CHANNEL_ID);

  // Without bundled raw resources no channel references a missing sound.
  const unbundled = toNativeNotifications([prayer], NOW, { adhanVoiceId: 'aaqib-azeez' });
  assert.equal(unbundled[0].channelId, NATIVE_NOTIFICATION_CHANNEL_ID);
  assert.equal(unbundled[0].sound, undefined);

  const plugin = fakePlugin();
  const bridge = createNativeNotificationBridge(async () => plugin);
  await bridge.sync([prayer], { now: NOW, channelName: 'Reminders', ...options });
  const channels = plugin.calls.filter(([name]) => name === 'channel').map(([, c]) => c);
  assert.deepEqual(channels.map((c) => c.id), [NATIVE_NOTIFICATION_CHANNEL_ID, 'rushd-prayer-aaqib-azeez']);
  assert.equal(channels[1].sound, 'adhan_aaqib_azeez');
  // Changing voice re-arms on the new voice channel (channel sounds
  // are immutable, so the signature must change with the voice).
  const changed = await bridge.sync([prayer], {
    now: NOW,
    channelName: 'Reminders',
    adhanVoiceId: 'galata-istanbul',
    adhanSoundResource: 'adhan_galata_istanbul',
    adhanChannelName: 'Prayer adhan',
  });
  assert.equal(changed.skipped, false);
});
