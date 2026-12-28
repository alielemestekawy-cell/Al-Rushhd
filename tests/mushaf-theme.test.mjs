// Mushaf page themes + pinch zoom (UI/UX P2-1). No browser in the
// work environment, so these guards pin the theme/pinch rules in
// the pure helper and the wiring in source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  MUSHAF_THEMES, DEFAULT_MUSHAF_THEME, normalizeMushafTheme,
  normalizeMushafFont, pinchDistance, pinchFontSize,
} from '../src/lib/mushafTheme.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

test('Madinah cream stays the default and corrupt themes fall back to it', () => {
  assert.deepEqual(MUSHAF_THEMES, ['madinah', 'night', 'white', 'sepia']);
  assert.equal(DEFAULT_MUSHAF_THEME, 'madinah');
  assert.equal(normalizeMushafTheme(undefined), 'madinah');
  assert.equal(normalizeMushafTheme('neon'), 'madinah');
  assert.equal(normalizeMushafTheme('night'), 'night');
  assert.equal(normalizeMushafTheme('sepia'), 'sepia');
});

test('pinch font size shares the slider bounds 18-44', () => {
  assert.equal(normalizeMushafFont(undefined), 26);
  assert.equal(normalizeMushafFont('x'), 26);
  assert.equal(normalizeMushafFont(10), 18);
  assert.equal(normalizeMushafFont(60), 44);
  assert.equal(normalizeMushafFont(30.4), 30);
});

test('pinch distance and scaling are exact and broken input is safe', () => {
  assert.equal(pinchDistance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.equal(pinchDistance(null, { x: 1, y: 1 }), 0);
  // Fingers twice as far apart: double size, clamped at 44.
  assert.equal(pinchFontSize(26, 100, 200), 44);
  assert.equal(pinchFontSize(20, 100, 150), 30);
  // Fingers together: smaller, clamped at 18.
  assert.equal(pinchFontSize(26, 200, 100), 18);
  assert.equal(pinchFontSize(26, 100, 100), 26);
  // Broken start/current distance keeps the starting size.
  assert.equal(pinchFontSize(26, 0, 200), 26);
  assert.equal(pinchFontSize(26, 100, 0), 26);
  assert.equal(pinchFontSize(26, 'x', 200), 26);
});

test('themes only override page variables; default page is unchanged', () => {
  // Default variables are the existing Madinah colours verbatim.
  assert.ok(css.includes('--mp-ink:#2b2114'));
  assert.ok(css.includes('--mp-bg1:#fdf8ea;--mp-bg2:#f7eed3;--mp-bg3:#f3e7c8'));
  for (const theme of ['night', 'white', 'sepia']) {
    assert.ok(css.includes(`.mushaf-page.mushaf-theme-${theme}{`), theme);
    assert.ok(css.includes(`.theme-swatch-${theme}`), theme);
  }
  // Page colours go through the variables, not hard-coded cream.
  assert.ok(css.includes('color:var(--mp-ink)'));
  assert.ok(css.includes('background:var(--mp-playing)'));
  // Night page keeps light ink on the navy ground.
  const night = css.slice(css.indexOf('.mushaf-page.mushaf-theme-night{'));
  assert.ok(night.includes('--mp-ink:#f4ecd8'));
  assert.ok(night.includes('--mp-bg3:#081426'));
});

test('pinch wiring cancels swipe, commits on release, never taps an ayah', () => {
  assert.ok(app.includes('mushafPointersRef'));
  assert.ok(app.includes('mushafPinchRef'));
  assert.ok(app.includes('pinchFontSize('));
  // Second finger cancels the swipe before starting the pinch.
  assert.ok(app.includes('Second finger: cancel the swipe, start the pinch'));
  // Release commits the same quranFont the slider writes.
  assert.ok(app.includes('quranFont: mushafThemeLib.normalizeMushafFont(pinchFont)'));
  // Theme choice is pressed-state buttons in Mushaf settings.
  assert.ok(app.includes("tr('mushafTheme')"));
  assert.ok(app.includes("tr('pinchZoomHint')"));
  assert.ok(app.includes('aria-pressed={(store.mushafTheme'));
  // Swipe, tap and vertical scroll behaviour stay as they were.
  assert.ok(app.includes('touch-action: pan-y') || css.includes('.mushaf-page{touch-action:pan-y'));
  assert.ok(app.includes('plain tap: ayah click proceeds as before'));
});
