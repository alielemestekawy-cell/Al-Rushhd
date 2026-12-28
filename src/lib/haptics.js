// Counting vibration + full-area tap (UI/UX P0-5, 2026-12-28): a
// light vibration with every count in the tasbih and the adhkar /
// Hisn counters, and a clearer one when the target is reached, so
// the user can count without watching the screen. One Settings
// switch turns it off (stored on the device only), the device's
// reduced-motion preference stops it automatically, and where the
// browser/device has no vibration (e.g. iOS Safari) counting simply
// continues silently — the setting hint says so honestly.
//
// Full-area tap: tapping anywhere on a dhikr card, or anywhere on
// the tasbih screen, counts once. Taps on real controls (buttons,
// links, inputs, selects, labels) never double-count, a text
// selection in progress is never counted, and scrolling is left to
// the browser, which suppresses the click after a scroll.

// One short pulse per count; a distinct double pulse at the target.
export const COUNT_VIBRATION = 15;
export const COMPLETE_VIBRATION = [40, 60, 40];

/** On unless the user explicitly turned it off. */
export function normalizeVibration(value) {
  return value !== false;
}

/** True when this count lands exactly on the target (or a multiple
 *  of it, for the tasbih, which keeps counting past the target). */
export function isCompletionCount(count, target) {
  const c = Math.floor(Number(count));
  const t = Math.floor(Number(target));
  return Number.isFinite(c) && Number.isFinite(t) && c > 0 && t > 0 && c % t === 0;
}

/** The pattern for a count: completion at the target, light else. */
export function vibrationPattern(count, target) {
  return isCompletionCount(count, target) ? COMPLETE_VIBRATION : COUNT_VIBRATION;
}

/** The device's reduced-motion preference, read live each time so a
 *  change in system settings is honoured without a reload. */
export function prefersReducedMotion(win = globalThis) {
  try {
    return win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
  } catch {
    return false;
  }
}

/**
 * Vibrate for one count when allowed. Injectable navigator/window
 * for tests. Returns true only when a vibration was actually sent;
 * unsupported, disabled, reduced-motion and throwing environments
 * are all a quiet false — counting never depends on it.
 */
export function vibrateForCount({
  enabled,
  count,
  target,
  nav = globalThis.navigator,
  win = globalThis,
} = {}) {
  if (!normalizeVibration(enabled)) return false;
  if (prefersReducedMotion(win)) return false;
  if (typeof nav?.vibrate !== 'function') return false;
  try {
    return nav.vibrate(vibrationPattern(count, target)) !== false;
  } catch {
    return false;
  }
}

// Controls whose own tap must never also count: the counter button
// itself, favorite/voice/auto-counter/reset buttons, links, form
// fields and their labels.
const INTERACTIVE_SELECTOR = 'button, a, input, select, textarea, label, summary, [role="button"], [role="link"], [contenteditable="true"]';

export function isInteractiveTapTarget(target) {
  try {
    return Boolean(target?.closest?.(INTERACTIVE_SELECTOR));
  } catch {
    return false;
  }
}

/**
 * Whether a click on a dhikr card / the tasbih screen counts:
 * a plain primary tap outside any control, with no modifier keys
 * and no text selection in progress.
 */
export function shouldCountTap(event, win = globalThis) {
  if (!event || event.defaultPrevented) return false;
  if (event.button != null && event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.altKey) return false;
  if (isInteractiveTapTarget(event.target)) return false;
  try {
    const selection = win?.getSelection?.()?.toString?.() ?? '';
    if (selection.trim()) return false;
  } catch { /* selection is a courtesy guard, never a blocker */ }
  return true;
}
