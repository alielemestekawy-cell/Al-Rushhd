import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ONBOARDING_STEP_COUNT,
  ONBOARDING_STEPS,
  clampOnboardingStep,
  detectLanguage,
  isLastOnboardingStep,
  nextOnboardingStep,
  normalizeOnboardingDone,
  prevOnboardingStep,
  shouldShowOnboarding,
} from '../src/lib/onboarding.js';

const SUPPORTED = ['ar', 'en', 'ur', 'bn', 'ml', 'hi', 'fil', 'fr', 'es', 'tr', 'fa', 'id', 'ms', 'sw', 'ne'];

test('setup is exactly three steps: language, location, notifications', () => {
  assert.equal(ONBOARDING_STEP_COUNT, 3);
  assert.deepEqual(ONBOARDING_STEPS, ['language', 'location', 'notifications']);
});

test('existing users never see the setup; new installs do', () => {
  // A store saved before onboarding existed has no field at all.
  assert.equal(normalizeOnboardingDone(undefined), true);
  assert.equal(normalizeOnboardingDone(null), true);
  assert.equal(normalizeOnboardingDone('yes'), true);
  assert.equal(normalizeOnboardingDone(0), true);
  // Explicit values are kept: mid-setup reload resumes, finished stays done.
  assert.equal(normalizeOnboardingDone(false), false);
  assert.equal(normalizeOnboardingDone(true), true);
  assert.equal(shouldShowOnboarding({ onboardingDone: false }), true);
  assert.equal(shouldShowOnboarding({ onboardingDone: true }), false);
  assert.equal(shouldShowOnboarding({}), false);
  assert.equal(shouldShowOnboarding(null), false);
});

test('step navigation clamps at both ends and rejects junk', () => {
  assert.equal(clampOnboardingStep(0), 0);
  assert.equal(clampOnboardingStep(2), 2);
  assert.equal(clampOnboardingStep(99), 2);
  assert.equal(clampOnboardingStep(-5), 0);
  assert.equal(clampOnboardingStep('junk'), 0);
  assert.equal(clampOnboardingStep(undefined), 0);
  assert.equal(nextOnboardingStep(0), 1);
  assert.equal(nextOnboardingStep(2), 2);
  assert.equal(prevOnboardingStep(2), 1);
  assert.equal(prevOnboardingStep(0), 0);
  assert.equal(isLastOnboardingStep(2), true);
  assert.equal(isLastOnboardingStep(1), false);
});

test('device language is detected so setup opens in the user language', () => {
  assert.equal(detectLanguage(['bn-BD', 'en'], SUPPORTED), 'bn');
  assert.equal(detectLanguage(['ur-PK'], SUPPORTED), 'ur');
  assert.equal(detectLanguage(['ar-EG'], SUPPORTED), 'ar');
  assert.equal(detectLanguage(['tl-PH'], SUPPORTED), 'fil');
  assert.equal(detectLanguage(['de-DE', 'tr-TR'], SUPPORTED), 'tr');
  assert.equal(detectLanguage('hi_IN', SUPPORTED), 'hi');
  assert.equal(detectLanguage(['de', 'ja'], SUPPORTED), 'ar');
  assert.equal(detectLanguage([], SUPPORTED), 'ar');
  assert.equal(detectLanguage(null, SUPPORTED), 'ar');
  assert.equal(detectLanguage([null, '', 'sw-KE'], SUPPORTED), 'sw');
});
