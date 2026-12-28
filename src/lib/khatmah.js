// Adaptive khatmah (Qur'an completion) plan (fourth P1, 2026-12-28).
//
// The user picks a duration in days and a starting mushaf page
// (Madinah mushaf, 604 pages). Today's quota is recomputed every day
// from what is actually left — remaining pages over remaining days —
// so falling behind raises the quota gently and reading ahead lowers
// it; nothing is ever "missed" permanently. An overdue plan can be
// extended a week at a time instead of demanding everything at once.
// Progress, the reading log and completed khatmahs live on the user's
// device only; no account, no sync, nothing leaves the device.

export const TOTAL_PAGES = 604;
export const DURATION_PRESETS = [7, 15, 30, 60, 90];

const clampInt = (value, min, max, fallback) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
export function isDateKey(key) {
  if (typeof key !== 'string' || !DATE_KEY.test(key)) return false;
  const [y, m, d] = key.split('-').map(Number);
  const probe = new Date(y, m - 1, d);
  return probe.getFullYear() === y && probe.getMonth() === m - 1 && probe.getDate() === d;
}

export const dateKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysKey(key, n) {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

// Whole days from a to b (b - a), local calendar days.
export function diffDays(aKey, bKey) {
  const a = parseDateKey(aKey);
  const b = parseDateKey(bKey);
  return Math.round((b - a) / 86400000);
}

function normalizeLog(log, startPage) {
  if (!Array.isArray(log)) return [];
  const byDate = new Map();
  for (const entry of log) {
    if (!entry || !isDateKey(entry.date)) continue;
    const pages = clampInt(entry.pages, 0, TOTAL_PAGES, 0);
    if (pages <= 0) continue;
    byDate.set(entry.date, Math.min(TOTAL_PAGES, (byDate.get(entry.date) ?? 0) + pages));
  }
  void startPage;
  return [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .slice(-400)
    .map(([date, pages]) => ({ date, pages }));
}

// A stored plan is only trusted when every field is sane; anything
// else from an older or damaged store becomes "no plan" instead of
// breaking the Qur'an section.
export function normalizeKhatmah(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!isDateKey(raw.startDate)) return null;
  const startPage = clampInt(raw.startPage, 1, TOTAL_PAGES, 1);
  const currentPage = clampInt(raw.currentPage, startPage, TOTAL_PAGES + 1, startPage);
  return {
    startDate: raw.startDate,
    targetDays: clampInt(raw.targetDays, 1, 730, 30),
    startPage,
    currentPage, // next page to read; 605 means finished
    log: normalizeLog(raw.log, startPage),
    completions: clampInt(raw.completions, 0, 9999, 0),
    completedAt: isDateKey(raw.completedAt) ? raw.completedAt : null,
  };
}

export function createPlan({ startDate, targetDays, startPage, completions = 0 }) {
  return normalizeKhatmah({
    startDate,
    targetDays,
    startPage,
    currentPage: clampInt(startPage, 1, TOTAL_PAGES, 1),
    log: [],
    completions,
    completedAt: null,
  });
}

export function planInfo(planInput, today = new Date()) {
  const plan = normalizeKhatmah(planInput);
  if (!plan) return null;
  const todayKey = dateKey(today);
  const total = TOTAL_PAGES + 1 - plan.startPage;
  const done = plan.currentPage - plan.startPage;
  const remaining = TOTAL_PAGES + 1 - plan.currentPage;
  const complete = remaining <= 0;
  const elapsed = Math.max(0, diffDays(plan.startDate, todayKey) + 1); // incl. today
  const daysLeft = plan.targetDays - elapsed + 1; // incl. today; <=0 = overdue
  const overdue = !complete && daysLeft < 1;
  // The adaptive heart: today's quota spreads what is left over the
  // days that are left, recomputed from real progress every day.
  const todayLogged = plan.log
    .filter((e) => e.date === todayKey)
    .reduce((sum, e) => sum + e.pages, 0);
  // Today's quota is the share due at the start of today minus what
  // was already logged today, so finishing the quota never creates a
  // fresh demand for more pages on the same day.
  const quotaDueToday = complete ? 0 : Math.ceil((remaining + todayLogged) / Math.max(1, daysLeft));
  const quota = Math.max(0, quotaDueToday - todayLogged);
  const expectedDone = Math.round(
    (total * Math.min(Math.max(elapsed - 1, 0), plan.targetDays)) / plan.targetDays,
  ); // scheduled by the start of today
  const diff = done - expectedDone;
  const status = complete ? 'complete' : overdue ? 'overdue' : diff > 0 ? 'ahead' : diff < 0 ? 'behind' : 'onTrack';
  const targetDate = addDaysKey(plan.startDate, plan.targetDays - 1);
  // Projection at the pace actually kept so far (pages per elapsed day).
  let projectedDate = targetDate;
  if (complete) projectedDate = plan.completedAt ?? todayKey;
  else if (done > 0 && elapsed > 0) {
    const pace = done / elapsed;
    projectedDate = addDaysKey(todayKey, Math.max(0, Math.ceil(remaining / pace) - 1));
  }
  return {
    plan,
    total,
    done,
    remaining,
    complete,
    percent: total > 0 ? Math.round((done / total) * 100) : 100,
    elapsed,
    daysLeft: Math.max(0, daysLeft),
    overdue,
    quota,
    quotaFrom: complete || quota === 0 ? null : plan.currentPage,
    quotaTo: complete || quota === 0 ? null : Math.min(TOTAL_PAGES, plan.currentPage + quota - 1),
    expectedDone,
    diff,
    status,
    targetDate,
    projectedDate,
    todayLogged,
  };
}

// Record pages read on a date. Returns the new plan and how many
// pages were actually applied (clamped at the end of the mushaf), so
// the caller can mirror exactly that into today's wird counter.
export function logPages(planInput, pages, onDateKey) {
  const plan = normalizeKhatmah(planInput);
  if (!plan || !isDateKey(onDateKey)) return { plan, applied: 0 };
  const remaining = TOTAL_PAGES + 1 - plan.currentPage;
  const applied = Math.min(clampInt(pages, 0, TOTAL_PAGES, 0), Math.max(0, remaining));
  if (applied <= 0) return { plan, applied: 0 };
  const currentPage = plan.currentPage + applied;
  const finished = currentPage > TOTAL_PAGES;
  return {
    applied,
    plan: {
      ...plan,
      currentPage,
      log: normalizeLog([...plan.log, { date: onDateKey, pages: applied }], plan.startPage),
      completions: finished && !plan.completedAt ? plan.completions + 1 : plan.completions,
      completedAt: finished ? (plan.completedAt ?? onDateKey) : plan.completedAt,
    },
  };
}

// Undo the most recent day's log entry (whole entry). Returns the
// pages and date undone so today's wird counter can be mirrored back
// only when the undone entry was today's.
export function undoLastLog(planInput) {
  const plan = normalizeKhatmah(planInput);
  if (!plan || plan.log.length === 0) return { plan, undone: 0, date: null };
  const last = plan.log[plan.log.length - 1];
  const currentPage = Math.max(plan.startPage, plan.currentPage - last.pages);
  return {
    undone: last.pages,
    date: last.date,
    plan: {
      ...plan,
      currentPage,
      log: plan.log.slice(0, -1),
      completions: currentPage <= TOTAL_PAGES && plan.completedAt
        ? Math.max(0, plan.completions - 1)
        : plan.completions,
      completedAt: currentPage <= TOTAL_PAGES ? null : plan.completedAt,
    },
  };
}

export function extendPlan(planInput, extraDays) {
  const plan = normalizeKhatmah(planInput);
  if (!plan) return null;
  return { ...plan, targetDays: clampInt(plan.targetDays + clampInt(extraDays, 0, 365, 0), 1, 730, plan.targetDays) };
}
