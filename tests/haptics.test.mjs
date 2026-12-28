import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMPLETE_VIBRATION,
  COUNT_VIBRATION,
  isCompletionCount,
  isInteractiveTapTarget,
  normalizeVibration,
  prefersReducedMotion,
  shouldCountTap,
  vibrateForCount,
  vibrationPattern,
} from '../src/lib/haptics.js';
import {
  VIBRATE_PERMISSION,
  patchAndroidManifestForVibrate,
} from '../scripts/install-android-haptics.mjs';

const fakeNav = () => {
  const calls = [];
  return { calls, vibrate(pattern) { calls.push(pattern); return true; } };
};
const fakeWin = (reduced) => ({
  matchMedia: (query) => ({ matches: reduced, media: query }),
  getSelection: () => ({ toString: () => '' }),
});

test('vibration is on unless explicitly turned off', () => {
  assert.equal(normalizeVibration(undefined), true);
  assert.equal(normalizeVibration(null), true);
  assert.equal(normalizeVibration('yes'), true);
  assert.equal(normalizeVibration(true), true);
  assert.equal(normalizeVibration(false), false);
});

test('light pulse per count, clearer pulse at the target', () => {
  assert.equal(vibrationPattern(1, 33), COUNT_VIBRATION);
  assert.equal(vibrationPattern(32, 33), COUNT_VIBRATION);
  assert.deepEqual(vibrationPattern(33, 33), COMPLETE_VIBRATION);
  // The tasbih keeps counting past the target: each full round
  // completes again, counts between rounds stay light.
  assert.deepEqual(vibrationPattern(66, 33), COMPLETE_VIBRATION);
  assert.equal(vibrationPattern(34, 33), COUNT_VIBRATION);
  assert.equal(isCompletionCount(0, 33), false);
  assert.equal(isCompletionCount(33, 0), false);
  assert.equal(isCompletionCount('junk', 33), false);
  assert.equal(isCompletionCount(100, 100), true);
});

test('vibrateForCount honours the off switch and reduced motion', () => {
  const nav = fakeNav();
  assert.equal(vibrateForCount({ enabled: true, count: 1, target: 33, nav, win: fakeWin(false) }), true);
  assert.deepEqual(nav.calls, [COUNT_VIBRATION]);
  assert.equal(vibrateForCount({ enabled: true, count: 33, target: 33, nav, win: fakeWin(false) }), true);
  assert.deepEqual(nav.calls[1], COMPLETE_VIBRATION);
  // Off in Settings: nothing, even at the target.
  assert.equal(vibrateForCount({ enabled: false, count: 33, target: 33, nav, win: fakeWin(false) }), false);
  // Reduced-motion preference: nothing, even when switched on.
  assert.equal(vibrateForCount({ enabled: true, count: 33, target: 33, nav, win: fakeWin(true) }), false);
  assert.equal(nav.calls.length, 2);
  assert.equal(prefersReducedMotion(fakeWin(true)), true);
  assert.equal(prefersReducedMotion(fakeWin(false)), false);
  assert.equal(prefersReducedMotion({}), false);
  assert.equal(prefersReducedMotion({ matchMedia() { throw new Error('x'); } }), false);
});

test('unsupported or throwing vibration is a quiet false', () => {
  assert.equal(vibrateForCount({ enabled: true, count: 1, target: 33, nav: {}, win: fakeWin(false) }), false);
  assert.equal(vibrateForCount({ enabled: true, count: 1, target: 33, nav: null, win: fakeWin(false) }), false);
  const throwing = { vibrate() { throw new Error('denied'); } };
  assert.equal(vibrateForCount({ enabled: true, count: 1, target: 33, nav: throwing, win: fakeWin(false) }), false);
  const refused = { vibrate: () => false };
  assert.equal(vibrateForCount({ enabled: true, count: 1, target: 33, nav: refused, win: fakeWin(false) }), false);
});

test('full-area tap counts only plain taps outside controls', () => {
  const plain = { closest: () => null };
  const inButton = { closest: (selector) => (selector.includes('button') ? {} : null) };
  assert.equal(isInteractiveTapTarget(plain), false);
  assert.equal(isInteractiveTapTarget(inButton), true);
  assert.equal(isInteractiveTapTarget(null), false);
  const win = fakeWin(false);
  assert.equal(shouldCountTap({ target: plain, button: 0 }, win), true);
  assert.equal(shouldCountTap({ target: inButton, button: 0 }, win), false);
  assert.equal(shouldCountTap({ target: plain, button: 2 }, win), false);
  assert.equal(shouldCountTap({ target: plain, button: 0, ctrlKey: true }, win), false);
  assert.equal(shouldCountTap({ target: plain, button: 0, defaultPrevented: true }, win), false);
  assert.equal(shouldCountTap(null, win), false);
  // A text selection in progress is never counted.
  const selecting = { getSelection: () => ({ toString: () => 'سبحان الله' }) };
  assert.equal(shouldCountTap({ target: plain, button: 0 }, selecting), false);
});

test('vibrate manifest patch is inserted once and fails loudly without anchors', () => {
  const manifest = '<manifest><application android:label="Rushd" /></manifest>';
  const once = patchAndroidManifestForVibrate(manifest);
  assert.match(once, new RegExp(VIBRATE_PERMISSION.replaceAll('.', '\\.')));
  assert.equal(patchAndroidManifestForVibrate(once), once);
  assert.throws(() => patchAndroidManifestForVibrate('<manifest>'), /anchor/);
});
