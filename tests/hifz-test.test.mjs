import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  normalizeHifzMarks, toggleHifzMark, hifzMarkOf, hifzStats,
  clearHifzSurah, ayahCue, isAyahHidden,
} from '../src/lib/hifzTest.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');

test('marks normalize defensively and never invent progress', () => {
  assert.deepEqual(normalizeHifzMarks(null), {});
  assert.deepEqual(normalizeHifzMarks('known'), {});
  assert.deepEqual(normalizeHifzMarks(['2:255']), {});
  assert.deepEqual(normalizeHifzMarks({
    '2:255': 'known', '2:256': 'review', '2:999': 'known',
    '115:1': 'known', 'x:y': 'known', '3:1': 'maybe',
  }), { '2:255': 'known', '2:256': 'review' });
});

test('marking toggles, replaces, and stats count per surah', () => {
  let marks = toggleHifzMark({}, 2, 255, 'known');
  assert.equal(hifzMarkOf(marks, 2, 255), 'known');
  marks = toggleHifzMark(marks, 2, 255, 'review');
  assert.equal(hifzMarkOf(marks, 2, 255), 'review');
  marks = toggleHifzMark(marks, 2, 255, 'review');
  assert.equal(hifzMarkOf(marks, 2, 255), null);
  marks = { '2:255': 'known', '2:256': 'review', '3:1': 'known' };
  assert.deepEqual(hifzStats(marks, 2), { known: 1, review: 1 });
  assert.deepEqual(hifzStats(marks), { known: 2, review: 1 });
  assert.deepEqual(clearHifzSurah(marks, 2), { '3:1': 'known' });
  assert.deepEqual(toggleHifzMark(marks, 999, 1, 'known'), marks);
});

test('cue is the first word only; one-word ayahs hide whole', () => {
  assert.deepEqual(ayahCue('ٱللَّهُ لَآ إِلَٰهَ'), { cue: 'ٱللَّهُ', rest: 'لَآ إِلَٰهَ' });
  assert.deepEqual(ayahCue('مُدْهَآمَّتَانِ'), { cue: '', rest: 'مُدْهَآمَّتَانِ' });
  assert.deepEqual(ayahCue('  '), { cue: '', rest: '' });
});

test('hidden only inside a session until revealed', () => {
  assert.equal(isAyahHidden({ session: false, revealed: new Set(), ayah: 1 }), false);
  assert.equal(isAyahHidden({ session: true, revealed: new Set(), ayah: 1 }), true);
  assert.equal(isAyahHidden({ session: true, revealed: new Set([1]), ayah: 1 }), false);
  assert.equal(isAyahHidden({ session: true, revealed: null, ayah: 1 }), true);
});

test('app wires the session locally: reveal on tap, marks in the menu, no leak', () => {
  for (const needle of ['hifzTestLib', 'hifzMarks', 'hifzSession', 'hifzRevealed',
    'hifz-test-card', 'hifzKnown', 'hifzReview', 'hifzRevealAll', 'hifzHideAll']) {
    assert.ok(app.includes(needle), `App.jsx missing ${needle}`);
  }
  // Hidden ayah: screen-reader label must not carry the text, and
  // the translation paragraph hides with it.
  assert.ok(app.includes("tr('hifzHidden')"), 'hidden ayah label missing');
  assert.ok(css.includes('.mushaf-ayah.hifz-hidden .hifz-rest'), 'blur style missing');
  assert.ok(css.includes('.translation.hifz-hidden'), 'translation hide style missing');
  // Marks persist in the local store only; the session does not.
  assert.ok(app.includes('normalizeHifzMarks(parsed.hifzMarks)'), 'store normalization missing');
  assert.ok(!app.includes('hifzSession:'), 'session must not be stored');
});
