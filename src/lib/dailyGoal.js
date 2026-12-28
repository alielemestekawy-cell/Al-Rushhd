// Unified daily goal (second P1, 2026-12-28): one goal made of three
// equal pillars — the five prayers, morning/evening adhkar, and the
// Qur'an (reading pages + memorized ayahs). Everything is computed
// from the wird record already stored on the user's device only;
// nothing leaves the device and no account is involved.
//
// Forgiving streak: a day counts toward the streak when the unified
// goal reaches at least two thirds with something done in every
// pillar. One missed day in any seven-day window does not break the
// streak (it is forgiven, but does not add to the count); a second
// missed day inside that window does. Today, still in progress,
// neither counts nor breaks nor consumes the forgiveness.

export const QUALIFY_FRACTION = 2 / 3;
export const GRACE_WINDOW_DAYS = 7;

const clampInt = (value, min, max, fallback) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function normalizeGoals(goals) {
  return {
    pages: clampInt(goals?.pages, 1, 50, 5),
    ayahs: clampInt(goals?.ayahs, 1, 100, 5),
  };
}

export function emptyDay() {
  return { prayers: [false, false, false, false, false], sabah: false, masa: false, pages: 0, ayahs: 0 };
}

export function normalizeDay(day) {
  if (!day || typeof day !== 'object') return emptyDay();
  const prayers = Array.isArray(day.prayers) ? day.prayers : [];
  return {
    prayers: [0, 1, 2, 3, 4].map((i) => prayers[i] === true),
    sabah: day.sabah === true,
    masa: day.masa === true,
    pages: clampInt(day.pages, 0, 999, 0),
    ayahs: clampInt(day.ayahs, 0, 999, 0),
  };
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
export function normalizeWird(wird) {
  if (!wird || typeof wird !== 'object' || Array.isArray(wird)) return {};
  const out = {};
  for (const [key, day] of Object.entries(wird)) {
    if (!DATE_KEY.test(key)) continue;
    const [y, m, d] = key.split('-').map(Number);
    const probe = new Date(y, m - 1, d);
    if (probe.getFullYear() !== y || probe.getMonth() !== m - 1 || probe.getDate() !== d) continue;
    out[key] = normalizeDay(day);
  }
  return out;
}

// Fraction 0..1 of each pillar, plus the raw counts for display.
export function pillarProgress(day, goals) {
  const d = normalizeDay(day);
  const g = normalizeGoals(goals);
  const prayersDone = d.prayers.filter(Boolean).length;
  const adhkarDone = (d.sabah ? 1 : 0) + (d.masa ? 1 : 0);
  const quran = (Math.min(1, d.pages / g.pages) + Math.min(1, d.ayahs / g.ayahs)) / 2;
  return {
    prayers: prayersDone / 5,
    prayersDone,
    adhkar: adhkarDone / 2,
    adhkarDone,
    quran,
    pages: d.pages,
    ayahs: d.ayahs,
  };
}

export function dayFraction(day, goals) {
  const p = pillarProgress(day, goals);
  return (p.prayers + p.adhkar + p.quran) / 3;
}

export function dayPercent(day, goals) {
  return Math.round(dayFraction(day, goals) * 100);
}

export function dayQualifies(day, goals) {
  const p = pillarProgress(day, goals);
  return p.prayers > 0 && p.adhkar > 0 && p.quran > 0
    && (p.prayers + p.adhkar + p.quran) / 3 >= QUALIFY_FRACTION;
}

export const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const addDays = (d, n) => {
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  c.setDate(c.getDate() + n);
  return c;
};

// Forgiving run of qualifying days ending at `end` (a Date at local
// midnight). `end` itself must qualify. Returns the count of
// qualifying days and the forgiven (missed but not breaking) dates.
function runEndingAt(wird, goals, end) {
  let count = 0;
  const graceDates = [];
  let daysSinceGrace = Infinity;
  let cursor = end;
  for (let step = 0; step < 3660; step += 1) {
    const key = dateKey(cursor);
    if (dayQualifies(wird[key], goals)) {
      count += 1;
    } else if (count > 0 && daysSinceGrace >= GRACE_WINDOW_DAYS) {
      graceDates.push(key);
      daysSinceGrace = 0;
    } else {
      break;
    }
    daysSinceGrace += 1;
    cursor = addDays(cursor, -1);
  }
  return { count, graceDates };
}

export function streakInfo(wirdInput, goals, today = new Date()) {
  const wird = normalizeWird(wirdInput);
  const g = normalizeGoals(goals);
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayQualifies = dayQualifies(wird[dateKey(todayMidnight)], g);

  // Current streak: from today when it already qualifies, otherwise
  // from yesterday — today in progress never breaks the streak.
  const anchor = todayQualifies ? todayMidnight : addDays(todayMidnight, -1);
  const current = dayQualifies(wird[dateKey(anchor)], g)
    ? runEndingAt(wird, g, anchor)
    : { count: 0, graceDates: [] };

  // Best streak ever, over every qualifying day on record up to today.
  let best = current.count;
  for (const key of Object.keys(wird)) {
    if (key > dateKey(todayMidnight)) continue;
    if (!dayQualifies(wird[key], g)) continue;
    const [y, m, d] = key.split('-').map(Number);
    best = Math.max(best, runEndingAt(wird, g, new Date(y, m - 1, d)).count);
  }

  const graceSet = new Set(current.graceDates);
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(todayMidnight, i - 6);
    const key = dateKey(date);
    return {
      key,
      percent: dayPercent(wird[key], g),
      qualifies: dayQualifies(wird[key], g),
      grace: graceSet.has(key),
      isToday: i === 6,
    };
  });

  return {
    current: current.count,
    best,
    graceDates: current.graceDates,
    todayQualifies,
    last7,
  };
}
