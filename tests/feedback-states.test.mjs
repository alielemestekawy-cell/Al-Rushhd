// Empty / loading / calm-completion states (UI/UX P1-5). No browser
// in the work environment, so these guards pin the completion rules
// in the pure helper and the unified components in source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isCompleteSet, isExactCompletion, skeletonRows,
} from '../src/lib/feedbackStates.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

test('a set completes only when non-empty and every target is reached', () => {
  assert.equal(isCompleteSet([]), false);
  assert.equal(isCompleteSet(null), false);
  assert.equal(isCompleteSet([{ count: 1, target: 1 }, { count: 3, target: 3 }]), true);
  assert.equal(isCompleteSet([{ count: 1, target: 1 }, { count: 2, target: 3 }]), false);
  // A zero or broken target never counts as completed.
  assert.equal(isCompleteSet([{ count: 0, target: 0 }]), false);
  assert.equal(isCompleteSet([{ count: 'x', target: 1 }]), false);
});

test('a counter celebrates only at an exact completed cycle', () => {
  assert.equal(isExactCompletion(33, 33), true);
  assert.equal(isExactCompletion(66, 33), true);
  assert.equal(isExactCompletion(34, 33), false);
  assert.equal(isExactCompletion(0, 33), false);
  assert.equal(isExactCompletion(33, 0), false);
});

test('skeleton rows hold the shape without flooding the page', () => {
  assert.equal(skeletonRows('page'), 5);
  assert.equal(skeletonRows('list'), 3);
  assert.equal(skeletonRows('card'), 2);
  assert.equal(skeletonRows(undefined), 2);
});

test('empty, loading and completion use one calm component each', () => {
  assert.ok(app.includes('function Empty('));
  assert.ok(app.includes('function LoadingState('));
  assert.ok(app.includes('function CompletionNote('));
  // Loading is announced and busy; skeletons are decorative only.
  assert.ok(app.includes('className="loading-state" role="status" aria-busy="true"'));
  assert.ok(app.includes('className="skeleton" aria-hidden="true"'));
  // No bare loading paragraph is left behind.
  assert.ok(!app.includes("<p>{tr('loading')}</p>"));
  assert.ok(!app.includes('<p className="notice" aria-busy="true">{tr(\'loading\')}</p>'));
  // Search empties carry the guidance hint in every language.
  assert.ok(app.includes("hint={tr('emptySearchHint')}"));
});

test('completion celebration is calm and respects reduced motion', () => {
  assert.ok(css.includes('.completion-note'));
  assert.ok(css.includes('.completion-medallion'));
  assert.ok(css.includes('@keyframes completionGlow'));
  assert.ok(css.includes('@keyframes loadingSpin'));
  const reduced = css.slice(css.indexOf('Empty / loading / calm completion'));
  assert.ok(reduced.includes('@media(prefers-reduced-motion:reduce)'));
  assert.ok(reduced.includes('.loading-spinner,.skeleton-bar,.completion-medallion{animation:none}'));
  // No confetti-style celebration anywhere in the new states.
  assert.ok(!/confetti/i.test(app + css));
});
