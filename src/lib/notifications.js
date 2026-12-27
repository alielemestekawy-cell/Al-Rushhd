// Al-Rushd notifications — local only, no server, no push subscription,
// no tracking. Honest platform limits:
// - While the app/tab is open (or recently in background), timers fire
//   reliably and show a system notification via the Service Worker.
// - The schedule (next 7 days) is also handed to the Service Worker,
//   which persists it in IndexedDB and re-arms timers whenever it wakes
//   (activation, periodic background sync where the browser allows it).
// - Browsers may still kill the Service Worker when the app is fully
//   closed, so a guaranteed alert with the app closed needs the native
//   Android build. The UI says this plainly (notifLimits string).

export const DEFAULT_NOTIFICATIONS = {
  prayer: false,
  prayerBefore: 0, // minutes before the prayer time
  adhkar: false,
  sabahTime: '06:00',
  masaTime: '17:00',
  wisdom: false,
  wisdomTime: '09:00',
  custom: [], // [{ id, text, time:'HH:MM', date:'YYYY-MM-DD', repeat:'once'|'daily'|'weekly', weekday:0-6, enabled }]
};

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
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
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

/** Hand the upcoming schedule to the Service Worker (persist + timers). */
export async function syncScheduleToSW(events) {
  try {
    const reg = await navigator.serviceWorker?.ready;
    const target = reg?.active ?? navigator.serviceWorker?.controller;
    target?.postMessage({ type: 'SCHEDULE_NOTIFICATIONS', events });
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
  const s = { ...DEFAULT_NOTIFICATIONS, ...(settings ?? {}) };
  const events = [];
  const push = (key, at, title, body) => {
    if (at && at.getTime() > now.getTime()) {
      events.push({ key, at: at.getTime(), title, body, url: '/' });
    }
  };

  for (let offset = 0; offset < days; offset += 1) {
    const dayDate = new Date(now);
    dayDate.setDate(dayDate.getDate() + offset);
    const dk = dateKeyOf(dayDate);

    if (s.prayer) {
      const times = prayerDays[offset] ?? {};
      for (const [prayer, at] of Object.entries(times)) {
        if (!at) continue;
        const when = new Date(at.getTime() - (Number(s.prayerBefore) || 0) * 60000);
        push(
          `prayer-${dk}-${prayer}-${s.prayerBefore}`,
          when,
          labels.prayerTitle(prayer),
          labels.prayerBody(prayer, at),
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
  const horizon = now.getTime() + days * 86400000;
  for (const task of todos ?? []) {
    if (!task?.remind || task.done || !task.text?.trim() || !task.date) continue;
    const when = atTime(new Date(`${task.date}T00:00:00`), task.time || '09:00', 0);
    if (when.getTime() <= horizon) {
      push(`todo-${task.id}-${task.date}-${task.time || '09:00'}`, when,
        labels.todoTitle ?? labels.customTitle,
        labels.todoBody ? labels.todoBody(task.text.trim()) : task.text.trim());
    }
  }
  return events.sort((a, b) => a.at - b.at).slice(0, 250);
}
