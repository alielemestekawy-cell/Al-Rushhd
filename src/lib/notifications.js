// Rushd notifications — local only, no server, no push subscription,
// no tracking. Honest platform limits:
// - While the app/tab is open (or recently in background), timers fire
//   reliably and show a system notification via the Service Worker.
// - The schedule (next 7 days) is also handed to the Service Worker,
//   which persists it in IndexedDB and re-arms timers whenever it wakes
//   (activation, periodic background sync where the browser allows it).
// - Browsers may still kill the Service Worker when the app is fully
//   closed, so a guaranteed alert with the app closed needs the native
//   Android build. The UI says this plainly (notifLimits string).

export const PRAYER_NOTIFICATION_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const PRAYER_BEFORE_OPTIONS = [0, 5, 10, 15, 30];

const defaultPrayerNotifications = (before = 0) => Object.fromEntries(
  PRAYER_NOTIFICATION_KEYS.map((key) => [key, { enabled: true, before }]),
);

export const DEFAULT_NOTIFICATIONS = {
  prayer: false, // master switch for prayer notifications
  prayerBefore: 0, // legacy global offset, kept only to migrate old saves
  prayers: defaultPrayerNotifications(),
  adhkar: false,
  sabahTime: '06:00',
  masaTime: '17:00',
  wisdom: false,
  wisdomTime: '09:00',
  custom: [], // [{ id, text, time:'HH:MM', date:'YYYY-MM-DD', repeat:'once'|'daily'|'weekly', weekday:0-6, enabled }]
};

const normalizeBefore = (value, fallback = 0) => {
  const minutes = Number(value);
  return PRAYER_BEFORE_OPTIONS.includes(minutes) ? minutes : fallback;
};

/**
 * Normalize saved notification settings and migrate the old global
 * prayer switch/offset to one setting per prayer. Existing users keep
 * exactly what they had: if prayer notifications were on, every prayer
 * starts enabled at the old offset; if they were off, the master switch
 * stays off. All values remain local to the device.
 */
export function normalizeNotifications(settings) {
  const source = settings && typeof settings === 'object' ? settings : {};
  const legacyBefore = normalizeBefore(source.prayerBefore);
  const rawPrayers = source.prayers && typeof source.prayers === 'object'
    ? source.prayers
    : null;
  const prayers = Object.fromEntries(PRAYER_NOTIFICATION_KEYS.map((key) => {
    const raw = rawPrayers?.[key];
    if (typeof raw === 'boolean') return [key, { enabled: raw, before: legacyBefore }];
    if (raw && typeof raw === 'object') {
      return [key, {
        enabled: raw.enabled !== false,
        before: normalizeBefore(raw.before ?? raw.minutes, legacyBefore),
      }];
    }
    return [key, { enabled: true, before: legacyBefore }];
  }));
  const anyPrayerEnabled = PRAYER_NOTIFICATION_KEYS.some((key) => prayers[key].enabled);
  return {
    ...DEFAULT_NOTIFICATIONS,
    ...source,
    prayer: typeof source.prayer === 'boolean'
      ? source.prayer
      : Boolean(rawPrayers && anyPrayerEnabled),
    prayerBefore: legacyBefore,
    prayers,
    adhkar: Boolean(source.adhkar),
    wisdom: Boolean(source.wisdom),
    custom: Array.isArray(source.custom) ? source.custom : [],
  };
}

export const notifSupported = () =>
  typeof window !== 'undefined' && 'Notification' in window;

export const notifPermission = () =>
  notifSupported() ? Notification.permission : 'unsupported';

export async function requestNotifPermission() {
  if (!notifSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/** Show a system notification through the SW when possible (works in
 *  background tabs and installed PWAs), else the page Notification API.
 *  Same `tag` replaces an earlier notification, which de-duplicates
 *  page-timer vs service-worker-timer delivery of the same event. */
export async function showNotification(title, body, tag, url = '/') {
  if (!notifSupported() || Notification.permission !== 'granted') return false;
  const options = {
    body,
    tag,
    icon: '/icons/icon-192.png?v=2',
    badge: '/icons/icon-192.png?v=2',
    dir: 'auto',
    data: { url },
  };
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg?.showNotification) {
      await reg.showNotification(title, options);
      return true;
    }
  } catch { /* fall through */ }
  try {
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

let lastSyncedSchedule = null;

/**
 * Hand the upcoming schedule to the Service Worker (persist + timers).
 * An identical schedule is not re-sent: the SW persists it in
 * IndexedDB and re-arms its own timers on wake, so re-posting the same
 * events would only rewrite IndexedDB and re-arm timers for nothing.
 * The signature is cached only once a SW actually received it, so a
 * schedule built before the SW was ready is still delivered later.
 */
export async function syncScheduleToSW(events) {
  try {
    const signature = JSON.stringify(events ?? []);
    if (signature === lastSyncedSchedule) return;
    const reg = await navigator.serviceWorker?.ready;
    const target = reg?.active ?? navigator.serviceWorker?.controller;
    if (!target) return;
    target.postMessage({ type: 'SCHEDULE_NOTIFICATIONS', events });
    lastSyncedSchedule = signature;
    // Periodic background sync lets the SW wake and re-arm timers even
    // without a visit, where the browser supports and permits it.
    if (reg?.periodicSync && events.length) {
      const status = await navigator.permissions
        ?.query({ name: 'periodic-background-sync' })
        .catch(() => null);
      if (status?.state === 'granted') {
        await reg.periodicSync
          .register('al-rushd-notifications', { minInterval: 12 * 60 * 60 * 1000 })
          .catch(() => {});
      }
    }
  } catch { /* page timers still cover the open-app case */ }
}

const pad = (n) => String(n).padStart(2, '0');
export const dateKeyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Parse a 'YYYY-MM-DD' key as a local date (no UTC shift). */
export function parseDateKey(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key ?? ''));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return dateKeyOf(d) === key ? d : null;
}

/**
 * Next occurrence date key for a recurring to-do task, or null for
 * one-off/invalid input. Monthly tasks keep their anchor day: a task
 * anchored on the 31st falls on Feb 28/29, then back on Mar 31.
 */
export function nextRecurringDate(dateKey, repeat, anchorDay) {
  const d = parseDateKey(dateKey);
  if (!d) return null;
  if (repeat === 'daily' || repeat === 'weekly') {
    d.setDate(d.getDate() + (repeat === 'daily' ? 1 : 7));
    return dateKeyOf(d);
  }
  if (repeat === 'monthly') {
    const anchor = Math.min(31, Math.max(1, Number(anchorDay) || d.getDate()));
    const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(anchor, lastDay));
    return dateKeyOf(next);
  }
  return null;
}

/**
 * The date key of the instance generated when a recurring task is
 * completed: the next occurrence after its due date, skipping any
 * occurrences already in the past so a late completion does not spawn
 * an already-overdue copy. Null for one-off tasks.
 */
export function nextTaskDate(task, todayKey) {
  if (!task || !['daily', 'weekly', 'monthly'].includes(task.repeat)) return null;
  let date = nextRecurringDate(task.date, task.repeat, task.anchorDay);
  let guard = 0;
  while (date && todayKey && date <= todayKey && guard < 400) {
    date = nextRecurringDate(date, task.repeat, task.anchorDay);
    guard += 1;
  }
  return date;
}

/** Local Date at HH:MM on the day of `base` (+ dayOffset). */
export function atTime(base, hhmm, dayOffset = 0) {
  const [h, m] = String(hhmm || '00:00').split(':').map(Number);
  const d = new Date(base);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(Number.isFinite(h) ? h : 0, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

/**
 * Expand settings into concrete events for the next `days` days.
 * Pure function (all inputs injected) so it is easy to verify.
 * events: [{ key, at: epochMs, title, body, url }]
 */
export function buildEvents({ settings, days = 7, now = new Date(), prayerDays = [], labels, todos = [] }) {
  const s = normalizeNotifications(settings);
  const events = [];
  const push = (key, at, title, body, meta = {}) => {
    if (at && at.getTime() > now.getTime()) {
      events.push({ key, at: at.getTime(), title, body, url: '/', ...meta });
    }
  };

  for (let offset = 0; offset < days; offset += 1) {
    const dayDate = new Date(now);
    dayDate.setDate(dayDate.getDate() + offset);
    const dk = dateKeyOf(dayDate);

    if (s.prayer) {
      const times = prayerDays[offset] ?? {};
      for (const prayer of PRAYER_NOTIFICATION_KEYS) {
        const at = times[prayer];
        const prayerSetting = s.prayers[prayer];
        if (!at || !prayerSetting.enabled) continue;
        const before = prayerSetting.before;
        const when = new Date(at.getTime() - before * 60000);
        push(
          `prayer-${dk}-${prayer}-${before}`,
          when,
          labels.prayerTitle(prayer),
          labels.prayerBody(prayer, at, before),
          // Android uses this to give only the at-time prayer alert
          // the selected licensed adhan sound; before-time reminders
          // keep the default reminder sound.
          { kind: 'prayer', prayer, before },
        );
      }
    }
    if (s.adhkar) {
      push(`adhkar-sabah-${dk}`, atTime(now, s.sabahTime, offset),
        labels.adhkarTitle('sabah'), labels.adhkarBody('sabah'));
      push(`adhkar-masa-${dk}`, atTime(now, s.masaTime, offset),
        labels.adhkarTitle('masa'), labels.adhkarBody('masa'));
    }
    if (s.wisdom) {
      const when = atTime(now, s.wisdomTime, offset);
      push(`wisdom-${dk}`, when, labels.wisdomTitle, labels.wisdomBody(when));
    }
    for (const r of s.custom ?? []) {
      if (!r?.enabled || !r.text?.trim()) continue;
      const when = atTime(now, r.time, offset);
      const due =
        (r.repeat === 'daily') ||
        (r.repeat === 'weekly' && when.getDay() === Number(r.weekday)) ||
        (r.repeat === 'once' && r.date === dk);
      if (due) push(`custom-${r.id}-${dk}`, when, labels.customTitle, r.text.trim());
    }
  }
  // To-do tasks: one local reminder at the due date+time for every
  // unfinished task that opted in (same honest web limits as above).
  // Recurring tasks (daily/weekly/monthly) expand to every upcoming
  // occurrence inside the schedule window, even before the current
  // instance is completed.
  const horizon = now.getTime() + days * 86400000;
  for (const task of todos ?? []) {
    if (!task?.remind || task.done || !task.text?.trim() || !parseDateKey(task.date)) continue;
    let dateKey = task.date;
    // Fast-forward a long-overdue recurring task to the current period
    // so expansion stays bounded no matter how old the task is.
    const start = parseDateKey(dateKey);
    if (start < now && (task.repeat === 'daily' || task.repeat === 'weekly')) {
      const periodMs = (task.repeat === 'daily' ? 1 : 7) * 86400000;
      const skip = Math.floor((now.getTime() - start.getTime()) / periodMs);
      if (skip > 0) {
        start.setDate(start.getDate() + skip * (task.repeat === 'daily' ? 1 : 7));
        dateKey = dateKeyOf(start);
      }
    } else if (start < now && task.repeat === 'monthly') {
      let next = nextRecurringDate(dateKey, task.repeat, task.anchorDay);
      while (next && parseDateKey(next) < now) {
        dateKey = next;
        next = nextRecurringDate(dateKey, task.repeat, task.anchorDay);
      }
    }
    let guard = 0;
    while (dateKey && guard < 400) {
      const when = atTime(parseDateKey(dateKey), task.time || '09:00', 0);
      if (when.getTime() > horizon) break;
      push(`todo-${task.id}-${dateKey}-${task.time || '09:00'}`, when,
        labels.todoTitle ?? labels.customTitle,
        labels.todoBody ? labels.todoBody(task.text.trim()) : task.text.trim());
      dateKey = nextRecurringDate(dateKey, task.repeat, task.anchorDay);
      guard += 1;
    }
  }
  return events.sort((a, b) => a.at - b.at).slice(0, 250);
}
