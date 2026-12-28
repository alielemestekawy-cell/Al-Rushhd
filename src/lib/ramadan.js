// Hijri calendar, Ramadan countdown/imsakia dates and the local fasting
// tracker (first P2, 2026-12-28).
//
// Dates use the Umm al-Qura calendar already used elsewhere in Rushd
// (Intl `islamic-umalqura`, calculated on the device — no network, no
// account, no tracking). This is a calculated calendar: the actual
// start of Ramadan and Eid follows the moon sighting announced in the
// user's country, and the UI says so plainly. Prayer/imsakia times are
// computed by lib/prayer.js from the user's chosen place and method.
// Fasting marks and the qada balance live on this device only.

export const FAST_STATUSES = ['fasted', 'missed', 'excused'];
export const IMSAK_MINUTES = [0, 5, 10, 15];

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
export function isDateKey(key) {
  if (typeof key !== 'string' || !DATE_KEY.test(key)) return false;
  const [y, m, d] = key.split('-').map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  return probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d;
}

export const dateKeyUTC = (d) =>
  `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;

export function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return { y, m, d };
}

/** A date key as an instant at UTC noon, safe for calendar formatting. */
export function dateKeyToUTCNoon(key) {
  const { y, m, d } = parseDateKey(key);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

export function addDaysKey(key, n) {
  const date = dateKeyToUTCNoon(key);
  date.setUTCDate(date.getUTCDate() + Math.round(Number(n) || 0));
  return dateKeyUTC(date);
}

/** Whole calendar days from a to b (b - a). */
export function diffDays(aKey, bKey) {
  return Math.round((dateKeyToUTCNoon(bKey) - dateKeyToUTCNoon(aKey)) / 86400000);
}

/**
 * The civil date key "today" in an IANA time zone, so the calendar and
 * countdown follow the chosen prayer place, not the device clock zone.
 */
export function dateKeyInTimeZone(date = new Date(), timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || undefined,
      year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(date);
    const v = Object.fromEntries(parts.map((x) => [x.type, x.value]));
    return `${v.year}-${v.month}-${v.day}`;
  } catch {
    return dateKeyUTC(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())));
  }
}

const hijriFormatter = (() => {
  try {
    return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric',
    });
  } catch {
    return null;
  }
})();

/** Umm al-Qura Hijri { year, month, day } for a Gregorian date key. */
export function hijriParts(dateKey) {
  if (!hijriFormatter || !isDateKey(dateKey)) return null;
  try {
    const parts = hijriFormatter.formatToParts(dateKeyToUTCNoon(dateKey));
    const v = Object.fromEntries(parts.map((x) => [x.type, Number(x.value)]));
    if (![v.year, v.month, v.day].every(Number.isFinite)) return null;
    return { year: v.year, month: v.month, day: v.day };
  } catch {
    return null;
  }
}

const clampHijriMonth = (month) => Math.min(12, Math.max(1, Math.round(Number(month) || 1)));
const clampHijriYear = (year) => Math.min(3000, Math.max(1, Math.round(Number(year) || 1448)));

export function shiftHijriMonth(year, month, delta) {
  const total = clampHijriYear(year) * 12 + (clampHijriMonth(month) - 1) + Math.round(Number(delta) || 0);
  return { year: Math.floor(total / 12), month: (total % 12) + 1 };
}

const compareHijri = (a, b) =>
  (a.year - b.year) || (a.month - b.month) || (a.day - b.day);

/**
 * Gregorian date key of 1 <month> <year> (Umm al-Qura). Found by
 * estimating from a known date, then correcting against Intl itself,
 * so no table is embedded and no date is invented.
 */
export function hijriMonthStart(year, month, nearKey) {
  const target = { year: clampHijriYear(year), month: clampHijriMonth(month), day: 1 };
  const near = isDateKey(nearKey) ? nearKey : dateKeyUTC(new Date());
  const nearHijri = hijriParts(near);
  if (!nearHijri) return null;
  const estimate = Math.round(
    (target.year - nearHijri.year) * 354.367
    + (target.month - nearHijri.month) * 29.53
    - (nearHijri.day - 1),
  );
  // Binary-search the first Gregorian day whose Hijri date reaches the
  // target. Hijri dates increase monotonically with Gregorian days, so
  // this cannot oscillate around a 29/30-day month boundary.
  const radius = 400 + Math.abs(target.year - nearHijri.year) * 12;
  let lo = estimate - radius; // known/assumed before the target
  let hi = estimate + radius; // known/assumed on/after the target
  const cmpAt = (offset) => {
    const parts = hijriParts(addDaysKey(near, offset));
    return parts ? compareHijri(parts, target) : null;
  };
  if (cmpAt(lo) === null || cmpAt(hi) === null) return null;
  while (cmpAt(lo) >= 0) lo -= radius;
  while (cmpAt(hi) < 0) hi += radius;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (cmpAt(mid) < 0) lo = mid;
    else hi = mid;
  }
  const candidate = addDaysKey(near, hi);
  return compareHijri(hijriParts(candidate), target) === 0 ? candidate : null;
}

export function hijriMonthLength(year, month, nearKey) {
  const start = hijriMonthStart(year, month, nearKey);
  const next = shiftHijriMonth(year, month, 1);
  const nextStart = start ? hijriMonthStart(next.year, next.month, start) : null;
  return start && nextStart ? diffDays(start, nextStart) : null;
}

/** Every day of one Hijri month as Gregorian date keys, in order. */
export function hijriMonthDays(year, month, nearKey) {
  const start = hijriMonthStart(year, month, nearKey);
  const length = start ? hijriMonthLength(year, month, start) : null;
  if (!start || !length) return { start: null, length: 0, days: [] };
  return {
    start,
    length,
    days: Array.from({ length }, (_, i) => ({
      hijriDay: i + 1,
      dateKey: addDaysKey(start, i),
    })),
  };
}

// Fixed calendar occasions only (month/day in the Hijri year). Dates
// whose observance is disputed or sighting-dependent beyond the month
// start itself are deliberately not presented as settled facts.
export const HIJRI_EVENTS = [
  { month: 1, day: 1, key: 'eventNewYear' },
  { month: 1, day: 10, key: 'eventAshura' },
  { month: 9, day: 1, key: 'eventRamadanStart' },
  { month: 10, day: 1, key: 'eventEidFitr' },
  { month: 12, day: 9, key: 'eventArafah' },
  { month: 12, day: 10, key: 'eventEidAdha' },
];

export const eventForHijri = (month, day) =>
  HIJRI_EVENTS.find((e) => e.month === month && e.day === day)?.key ?? null;

/**
 * Where today stands against Ramadan (Umm al-Qura calculation):
 * before it (countdown to 1 Ramadan), inside it (day number and days
 * left), or after it (countdown to next year's Ramadan).
 */
export function ramadanInfo(todayKey) {
  const today = isDateKey(todayKey) ? todayKey : dateKeyUTC(new Date());
  const hijri = hijriParts(today);
  if (!hijri) return null;
  const inRamadan = hijri.month === 9;
  const year = hijri.month > 9 ? hijri.year + 1 : hijri.year;
  const start = hijriMonthStart(year, 9, today);
  const length = start ? hijriMonthLength(year, 9, start) : null;
  if (!start || !length) return null;
  const end = addDaysKey(start, length - 1);
  const eid = addDaysKey(start, length);
  // The fasting summary keeps showing the Ramadan that just ended
  // (instead of resetting to the upcoming one) until the next Ramadan
  // begins; the countdown/imsakia above already target the next one.
  const summaryYear = hijri.month > 9 ? year - 1 : year;
  const summaryStart = summaryYear === year ? start : hijriMonthStart(summaryYear, 9, today);
  const summaryLength = summaryYear === year
    ? length
    : (summaryStart ? hijriMonthLength(summaryYear, 9, summaryStart) : null);
  return {
    hijri,
    inRamadan,
    year,
    start,
    end,
    eid,
    length,
    dayOfRamadan: inRamadan ? hijri.day : null,
    daysUntil: inRamadan ? 0 : Math.max(0, diffDays(today, start)),
    daysLeft: inRamadan ? Math.max(0, diffDays(today, eid)) : length,
    days: Array.from({ length }, (_, i) => ({
      hijriDay: i + 1,
      dateKey: addDaysKey(start, i),
    })),
    summaryYear,
    summaryDays: summaryStart && summaryLength
      ? Array.from({ length: summaryLength }, (_, i) => ({
        hijriDay: i + 1,
        dateKey: addDaysKey(summaryStart, i),
      }))
      : [],
  };
}

export function normalizeImsakMinutes(value) {
  const n = Math.round(Number(value));
  return IMSAK_MINUTES.includes(n) ? n : 10;
}

const clampCount = (value) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(100000, Math.max(0, n)) : 0;
};

export const emptyFastingTracker = () => ({ days: {}, qadaBase: 0, qadaDone: 0 });

/** Defensive cleanup: real dates and known statuses only. */
export function normalizeFastingTracker(raw) {
  const out = emptyFastingTracker();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days)) {
    for (const [key, status] of Object.entries(raw.days)) {
      if (isDateKey(key) && FAST_STATUSES.includes(status)) out.days[key] = status;
    }
  }
  out.qadaBase = clampCount(raw.qadaBase);
  out.qadaDone = clampCount(raw.qadaDone);
  return out;
}

export function setFastStatus(raw, dateKey, status) {
  const tracker = normalizeFastingTracker(raw);
  if (!isDateKey(dateKey)) return tracker;
  if (FAST_STATUSES.includes(status)) tracker.days[dateKey] = status;
  else delete tracker.days[dateKey];
  return tracker;
}

export function setFastingQada(raw, field, value) {
  const tracker = normalizeFastingTracker(raw);
  if (field === 'qadaBase' || field === 'qadaDone') tracker[field] = clampCount(value);
  return tracker;
}

/**
 * Qada balance: the starting debt the user entered, plus every day
 * marked missed, minus make-up fasts recorded — never below zero.
 * Excused days add nothing here; this is personal organisation, not
 * a fatwa, and the UI says so.
 */
export function fastingSummary(raw, dateKeys = null) {
  const tracker = normalizeFastingTracker(raw);
  const keys = Array.isArray(dateKeys) ? dateKeys : Object.keys(tracker.days);
  const counts = { fasted: 0, missed: 0, excused: 0, marked: 0 };
  for (const key of keys) {
    const status = tracker.days[key];
    if (FAST_STATUSES.includes(status)) {
      counts[status] += 1;
      counts.marked += 1;
    }
  }
  const allMissed = Object.values(tracker.days).filter((s) => s === 'missed').length;
  return {
    ...counts,
    qadaBase: tracker.qadaBase,
    qadaDone: tracker.qadaDone,
    qadaBalance: Math.max(0, tracker.qadaBase + allMissed - tracker.qadaDone),
  };
}
