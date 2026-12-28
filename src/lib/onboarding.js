// Optional first-run setup (UI/UX P0-4, 2026-12-28): three short,
// skippable steps — language, place, notifications — with the reason
// for each permission explained before it is asked. No account is
// created or asked for at any point; every choice is the same local
// setting the app already stores on the device, changeable later.
//
// Who sees it: a brand-new install (or a store so damaged it fell
// back to defaults, where re-choosing language/place helps). A store
// that predates this feature has no onboardingDone field and is
// migrated to done, so existing users are never interrupted. A new
// install that reloads mid-setup saved onboardingDone:false and
// simply sees the setup again from the first step.

export const ONBOARDING_STEP_COUNT = 3;
export const ONBOARDING_STEPS = ['language', 'location', 'notifications'];

/** Only an explicit boolean is trusted. A missing/invalid value in an
 *  existing store means the user predates onboarding: done, forever. */
export function normalizeOnboardingDone(value) {
  return typeof value === 'boolean' ? value : true;
}

/** Show the setup only until it is finished or skipped as a whole. */
export function shouldShowOnboarding(store) {
  return store?.onboardingDone === false;
}

/** Clamp any step value into the valid range. */
export function clampOnboardingStep(step) {
  const n = Math.floor(Number(step));
  if (!Number.isFinite(n)) return 0;
  return Math.min(ONBOARDING_STEP_COUNT - 1, Math.max(0, n));
}

export function nextOnboardingStep(step) {
  return clampOnboardingStep(clampOnboardingStep(step) + 1);
}

export function prevOnboardingStep(step) {
  return clampOnboardingStep(clampOnboardingStep(step) - 1);
}

export function isLastOnboardingStep(step) {
  return clampOnboardingStep(step) === ONBOARDING_STEP_COUNT - 1;
}

// Browser language tags that mean one of Rushd's languages under a
// different primary subtag (Tagalog is the Filipino UI language).
const LANGUAGE_ALIASES = { tl: 'fil' };

/**
 * Pick the first device/browser language Rushd supports, so a new
 * user opens the setup already in their language and step 1 is a
 * confirmation, not a puzzle in Arabic. Region subtags are ignored
 * (ur-PK -> ur); unsupported languages fall through to the next
 * candidate, then to Arabic, the app's original default.
 */
export function detectLanguage(candidates, supported, fallback = 'ar') {
  const codes = new Set(Array.isArray(supported) ? supported : []);
  for (const candidate of Array.isArray(candidates) ? candidates : [candidates]) {
    const primary = String(candidate ?? '').trim().toLowerCase().split(/[-_]/)[0];
    if (!primary) continue;
    const code = LANGUAGE_ALIASES[primary] ?? primary;
    if (codes.has(code)) return code;
  }
  return codes.has(fallback) ? fallback : ([...codes][0] ?? fallback);
}
