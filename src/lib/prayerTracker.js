// Prayer tracker + qada (third P1, 2026-12-28): mark each of the
// five prayers per day and keep a make-up (qada) balance. Everything
// lives in the store on the user's device only; no account, no sync,
// nothing leaves the device.
//
// Statuses per prayer per day:
//   'prayed'  — prayed (the wird checkbox maps here; no timing claim)
//   'late'    — prayed late
//   'missed'  — missed, still owed (adds to the qada balance)
//   'qada'    — a missed prayer of that day has been made up
//   'excused' — excused; never adds to the qada balance
// No status = not marked yet.
//
// Qada balance per prayer =
//   starting balance the user entered (old debt before tracking)
//   + days still marked 'missed'
//   - make-ups recorded with the qada counter,
// never below zero. Marking a missed day 'qada' also clears it from
// the balance, so the counter is for older debt, not for a day the
// user already flipped to 'qada' (explained in the UI note).

export const TRACKER_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const PRAYER_STATUSES = ['prayed', 'late', 'missed', 'qada', 'excused'];
const DONE_STATUSES = new Set(['prayed', 'late', 'qada']);
const MAX_COUNT = 100000;

const clampCount = (value) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(MAX_COUNT, Math.max(0, n)) : 0;
};

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
export function isDateKey(key) {
  if (!DATE_KEY.test(String(key ?? ''))) return false;
  const [y, m, d] = key.split('-').map(Number);
  const probe = new Date(y, m - 1, d);
  return probe.getFullYear() === y && probe.getMonth() === m - 1 && probe.getDate() === d;
}

export const dateKeyOf = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function addDaysKey(key, n) {
  // A damaged key or step must never throw or produce an invalid
  // date: fall back to today so the tracker always opens.
  const [y, m, d] = (isDateKey(key) ? key : dateKeyOf(new Date())).split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + (Math.trunc(n) || 0));
  return dateKeyOf(date);
}

function normalizeCounts(counts) {
  const out = {};
  for (const prayer of TRACKER_PRAYERS) out[prayer] = clampCount(counts?.[prayer]);
  return out;
}

export function emptyTracker() {
  return { days: {}, qadaBase: normalizeCounts(), qadaDone: normalizeCounts() };
}

// Defensive normalization: only real dates, only the five prayers,
// only known statuses; empty days are dropped so the store stays
// small. A damaged or older value never breaks the UI.
export function normalizeTracker(tracker) {
  const out = emptyTracker();
  if (!tracker || typeof tracker !== 'object' || Array.isArray(tracker)) return out;
  const days = tracker.days && typeof tracker.days === 'object' && !Array.isArray(tracker.days)
    ? tracker.days : {};
  for (const [key, day] of Object.entries(days)) {
    if (!isDateKey(key) || !day || typeof day !== 'object') continue;
    const clean = {};
    for (const prayer of TRACKER_PRAYERS) {
      if (PRAYER_STATUSES.includes(day[prayer])) clean[prayer] = day[prayer];
    }
    if (Object.keys(clean).length) out.days[key] = clean;
  }
  out.qadaBase = normalizeCounts(tracker.qadaBase);
  out.qadaDone = normalizeCounts(tracker.qadaDone);
  return out;
}

// Seed from the existing wird record: a checked prayer becomes
// 'prayed' (no claim about timing). Existing tracker marks always
// win, so re-running this never overwrites the user's own statuses.
export function seedFromWird(trackerInput, wird) {
  const tracker = normalizeTracker(trackerInput);
  if (!wird || typeof wird !== 'object') return tracker;
  for (const [key, day] of Object.entries(wird)) {
    if (!isDateKey(key) || !Array.isArray(day?.prayers)) continue;
    TRACKER_PRAYERS.forEach((prayer, i) => {
      if (day.prayers[i] === true && !tracker.days[key]?.[prayer]) {
        tracker.days[key] = { ...(tracker.days[key] ?? {}), [prayer]: 'prayed' };
      }
    });
  }
  return tracker;
}

export const isDoneStatus = (status) => DONE_STATUSES.has(status);

// The wird checkbox array for a tracked day, so the daily goal and
// the tracker always agree.
export function wirdPrayersForDay(tracker, key) {
  const day = normalizeTracker(tracker).days[key] ?? {};
  return TRACKER_PRAYERS.map((prayer) => isDoneStatus(day[prayer]));
}

// Set or clear (status null) one prayer on one day. Returns a new
// normalized tracker; the input is not mutated.
export function setPrayerStatus(trackerInput, key, prayer, status) {
  const tracker = normalizeTracker(trackerInput);
  if (!isDateKey(key) || !TRACKER_PRAYERS.includes(prayer)) return tracker;
  const day = { ...(tracker.days[key] ?? {}) };
  if (PRAYER_STATUSES.includes(status)) day[prayer] = status;
  else delete day[prayer];
  if (Object.keys(day).length) tracker.days[key] = day;
  else delete tracker.days[key];
  return tracker;
}

export function setQadaCount(trackerInput, field, prayer, value) {
  const tracker = normalizeTracker(trackerInput);
  if (!['qadaBase', 'qadaDone'].includes(field) || !TRACKER_PRAYERS.includes(prayer)) return tracker;
  tracker[field] = { ...tracker[field], [prayer]: clampCount(value) };
  return tracker;
}

// Per-prayer qada balance and totals. 'missed' days still owed add
// one each; 'excused' never adds; the counter records make-ups of
// older debt. Balance is floored at zero so extra make-ups recorded
// by mistake never show a negative debt.
export function qadaBalances(trackerInput) {
  const tracker = normalizeTracker(trackerInput);
  const missed = normalizeCounts();
  for (const day of Object.values(tracker.days)) {
    for (const prayer of TRACKER_PRAYERS) {
      if (day[prayer] === 'missed') missed[prayer] += 1;
    }
  }
  const balances = {};
  let total = 0;
  for (const prayer of TRACKER_PRAYERS) {
    balances[prayer] = Math.max(
      0,
      tracker.qadaBase[prayer] + missed[prayer] - tracker.qadaDone[prayer],
    );
    total += balances[prayer];
  }
  return { balances, missed, total };
}

// Completion over the last `days` days ending today: done statuses
// over marked slots, excused excluded from both sides. Unmarked
// slots are not counted against the user — the tracker only judges
// what was actually recorded.
export function trackerStats(trackerInput, today = new Date(), days = 30) {
  const tracker = normalizeTracker(trackerInput);
  const todayKey = dateKeyOf(today);
  let done = 0;
  let marked = 0;
  let missed = 0;
  for (let i = 0; i < days; i += 1) {
    const day = tracker.days[addDaysKey(todayKey, -i)] ?? {};
    for (const prayer of TRACKER_PRAYERS) {
      const status = day[prayer];
      if (!status || status === 'excused') continue;
      marked += 1;
      if (isDoneStatus(status)) done += 1;
      if (status === 'missed') missed += 1;
    }
  }
  return {
    done,
    marked,
    missed,
    percent: marked ? Math.round((done / marked) * 100) : null,
  };
}

export function daySummary(trackerInput, key) {
  const day = normalizeTracker(trackerInput).days[key] ?? {};
  let done = 0;
  let excused = 0;
  for (const prayer of TRACKER_PRAYERS) {
    if (isDoneStatus(day[prayer])) done += 1;
    if (day[prayer] === 'excused') excused += 1;
  }
  return { done, excused, due: TRACKER_PRAYERS.length - excused };
}
