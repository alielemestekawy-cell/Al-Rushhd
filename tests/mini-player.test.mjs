import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYBACK_RATES,
  adjacentSurah,
  clampSeek,
  formatAudioTime,
  nextRate,
  normalizeRate,
  progressPercent,
} from '../src/lib/miniPlayer.js';

test('playback rates cycle and reject unknown values', () => {
  assert.deepEqual(PLAYBACK_RATES, [0.75, 1, 1.25, 1.5]);
  assert.equal(normalizeRate(1.25), 1.25);
  assert.equal(normalizeRate(2), 1);
  assert.equal(normalizeRate('fast'), 1);
  assert.equal(nextRate(0.75), 1);
  assert.equal(nextRate(1.5), 0.75);
  assert.equal(nextRate(undefined), 1.25);
});

test('audio time formats minutes and hours, never NaN', () => {
  assert.equal(formatAudioTime(0), '0:00');
  assert.equal(formatAudioTime(65.9), '1:05');
  assert.equal(formatAudioTime(600), '10:00');
  assert.equal(formatAudioTime(3723), '1:02:03');
  assert.equal(formatAudioTime(Number.NaN), '0:00');
  assert.equal(formatAudioTime(-5), '0:00');
  assert.equal(formatAudioTime(undefined), '0:00');
});

test('seek targets stay inside the track', () => {
  assert.equal(clampSeek(30, 120), 30);
  assert.equal(clampSeek(999, 120), 120);
  assert.equal(clampSeek(-3, 120), 0);
  assert.equal(clampSeek(30, 0), 0);
  assert.equal(clampSeek(30, Number.NaN), 0);
  assert.equal(clampSeek('x', 120), 0);
});

test('progress percent is bounded and calm before metadata', () => {
  assert.equal(progressPercent(0, 0), 0);
  assert.equal(progressPercent(30, 120), 25);
  assert.equal(progressPercent(999, 120), 100);
  assert.equal(progressPercent(-1, 120), 0);
});

test('adjacent surah stops at both ends of the mushaf', () => {
  assert.equal(adjacentSurah(1, 1), 2);
  assert.equal(adjacentSurah(114, -1), 113);
  assert.equal(adjacentSurah(1, -1), null);
  assert.equal(adjacentSurah(114, 1), null);
  assert.equal(adjacentSurah(0, 1), null);
  assert.equal(adjacentSurah(2.5, 1), null);
  assert.equal(adjacentSurah(2, 0), null);
});
