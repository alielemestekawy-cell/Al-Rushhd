import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  TRACKER_PRAYERS,
  addDaysKey,
  dateKeyOf,
  daySummary,
  isDateKey,
  normalizeTracker,
  qadaBalances,
  setPrayerStatus,
  trackerStats,
} from '../src/lib/prayerTracker.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('tracker day selection always yields a real date, even for damaged keys', () => {
  // Mirrors the App guard: a damaged tracker day falls back to today,
  // and the defined date object is that day at local noon.
  const safeKeyOf = (key) => (isDateKey(key) ? key : dateKeyOf(new Date(2026, 0, 15)));
  assert.equal(safeKeyOf('2026-12-29'), '2026-12-29');
  for (const damaged of [undefined, null, '', 'not-a-date', '2026-02-30', 42, {}, []]) {
    const safe = safeKeyOf(damaged);
    assert.equal(safe, '2026-01-15', `damaged key ${String(damaged)}`);
    const [y, m, d] = safe.split('-').map(Number);
    const obj = new Date(y, m - 1, d, 12);
    assert.ok(!Number.isNaN(obj) && obj.getHours() === 12);
  }
});

test('addDaysKey never throws and always returns a real date key', () => {
  assert.equal(addDaysKey('2026-12-29', -1), '2026-12-28');
  assert.equal(addDaysKey('2026-12-31', 1), '2027-01-01');
  for (const damaged of [undefined, null, '', 'garbage', '2026-13-40', {}]) {
    assert.ok(isDateKey(addDaysKey(damaged, -1)), `damaged key ${String(damaged)}`);
    assert.ok(isDateKey(addDaysKey('2026-12-29', damaged)), `damaged step ${String(damaged)}`);
  }
});

test('damaged stored tracker data normalizes to a renderable shape', () => {
  const damagedInputs = [
    undefined, null, 'tracker', 42, [],
    { days: 'nope', qadaBase: 'nope', qadaDone: null },
    {
      days: {
        '2026-12-29': { fajr: 'prayed', dhuhr: 'bogus', asr: 7, extra: 'missed' },
        'not-a-date': { fajr: 'missed' },
        '2026-02-30': { fajr: 'missed' },
        '2026-12-28': 'broken',
        '2026-12-27': ['prayed'],
      },
      qadaBase: { fajr: -3, dhuhr: '5', asr: Number.NaN, maghrib: 1e9, isha: null },
      qadaDone: { fajr: 2.6 },
    },
  ];
  for (const input of damagedInputs) {
    const tracker = normalizeTracker(input);
    assert.ok(tracker.days && typeof tracker.days === 'object' && !Array.isArray(tracker.days));
    for (const prayer of TRACKER_PRAYERS) {
      assert.ok(Number.isFinite(tracker.qadaBase[prayer]) && tracker.qadaBase[prayer] >= 0);
      assert.ok(Number.isFinite(tracker.qadaDone[prayer]) && tracker.qadaDone[prayer] >= 0);
    }
    // Everything the tracker page computes must survive damaged data.
    assert.ok(Number.isFinite(qadaBalances(input).total));
    assert.ok(Number.isFinite(daySummary(input, '2026-12-29').done));
    assert.equal(trackerStats(input, new Date(2026, 11, 29), 30).marked >= 0, true);
    assert.ok(setPrayerStatus(input, '2026-12-29', 'fajr', 'prayed').days['2026-12-29']);
  }
  const cleaned = normalizeTracker(damagedInputs.at(-1));
  assert.deepEqual(cleaned.days, { '2026-12-29': { fajr: 'prayed' } });
  assert.equal(cleaned.qadaBase.fajr, 0);
  assert.equal(cleaned.qadaBase.dhuhr, 5);
  assert.equal(cleaned.qadaDone.fajr, 3);
  assert.equal(trackerStats(null, new Date(2026, 11, 29), 30).percent, null);
});

test('tracker page opens: date object defined, entries wired, no blank page', () => {
  // The blank page (Ali, 2026-12-29) was trackerDateObj used in the
  // tracker section but never defined, so rendering threw and, with
  // no error boundary, the whole app went empty.
  assert.ok(
    app.includes('const trackerDateObj = new Date(`${trackerDate}T12:00:00`);'),
    'trackerDateObj must be defined from the safe tracker date',
  );
  const trackerSection = app.slice(app.indexOf("{tab === 'tracker'"), app.indexOf("{tab === 'ramadan'"));
  assert.ok(trackerSection.includes('hijriDate(lang, trackerDateObj)'));
  // A render failure inside the tracker shows title + error + retry,
  // never an empty page.
  assert.ok(trackerSection.includes('<SectionErrorBoundary'));
  assert.ok(trackerSection.includes("tr('error')") && trackerSection.includes('onClick={retry}'));
  assert.ok(app.includes('class SectionErrorBoundary extends React.Component'));
  // Entry points: wird button, More tile, and global search (which
  // is built from the More items) all land on the tracker tab.
  assert.ok(app.includes("setTrackerDate(todayKey()); setTab('tracker');"), 'wird entry');
  assert.ok(app.includes("['tracker', 'prayerTracker', 'tracker']"), 'more/search entry');
});
