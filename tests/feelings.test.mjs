// "I feel…" entry (UI/UX P2-2): a feeling only opens existing Hisn
// chapters. These guards pin that every mapped chapter exists in the
// shipped Hisn data, every entry is that data's own item (same
// object, with its source), and no dua text lives in the new code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FEELINGS, feelingById, normalizeFeeling, feelingEntries } from '../src/lib/feelings.js';
import { HISN_CHAPTERS } from '../src/data/hisn.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../src/lib/feelings.js', import.meta.url), 'utf8');

test('every feeling maps to real Hisn chapters with sourced items', () => {
  assert.equal(FEELINGS.length, 14);
  const ids = new Set(FEELINGS.map((feeling) => feeling.id));
  assert.equal(ids.size, FEELINGS.length);
  for (const feeling of FEELINGS) {
    assert.ok(feeling.chapters.length >= 1, feeling.id);
    const entries = feelingEntries(feeling.id, HISN_CHAPTERS);
    assert.ok(entries.length >= 1, feeling.id);
    for (const { item, chapter, chapterIdx, itemIdx } of entries) {
      // The entry is the shipped Hisn item itself, never a copy or
      // a reworded text, and it carries its own source.
      assert.equal(item, HISN_CHAPTERS[chapterIdx].adhkar[itemIdx]);
      assert.equal(chapter, HISN_CHAPTERS[chapterIdx]);
      assert.ok(String(item.text ?? '').trim().length > 0, `${feeling.id}/${item.id} text`);
      assert.ok(String(item.source ?? '').trim().length > 0, `${feeling.id}/${item.id} source`);
    }
    // No dhikr is shown twice inside one feeling.
    const itemIds = entries.map(({ item }) => String(item.id));
    assert.equal(new Set(itemIds).size, itemIds.length, feeling.id);
  }
});

test('known feelings open their known chapters', () => {
  const chaptersOf = (id) => [...new Set(feelingEntries(id, HISN_CHAPTERS).map(({ chapter }) => chapter.id))];
  assert.deepEqual(chaptersOf('worry'), [34]); // دعاء الهم والحزن
  assert.deepEqual(chaptersOf('anger'), [82]); // دعاء الغضب
  assert.deepEqual(chaptersOf('debt'), [41]); // دعاء قضاء الدين
  assert.deepEqual(chaptersOf('decision'), [26]); // الاستخارة
  assert.deepEqual(chaptersOf('pain'), [124]); // وجع في الجسد
  assert.equal(feelingEntries('worry', HISN_CHAPTERS).length, 2);
});

test('unknown or corrupt selection shows nothing, never a guess', () => {
  assert.equal(normalizeFeeling('worry'), 'worry');
  assert.equal(normalizeFeeling('happy-ish'), null);
  assert.equal(normalizeFeeling(undefined), null);
  assert.equal(feelingById(null), null);
  assert.deepEqual(feelingEntries('nope', HISN_CHAPTERS), []);
  assert.deepEqual(feelingEntries('worry', null), []);
  assert.deepEqual(feelingEntries('worry', []), []);
  // A chapter missing from the data is skipped, not invented.
  const partial = HISN_CHAPTERS.filter((chapter) => chapter.id !== 46);
  assert.deepEqual(
    [...new Set(feelingEntries('distress', partial).map(({ chapter }) => chapter.id))],
    [35],
  );
});

test('no dua text is written in the feelings code itself', () => {
  // The lib holds only ids, label keys and chapter numbers; the only
  // Arabic in it is chapter-title comments naming the Hisn chapter.
  assert.ok(!/اللهم|يا رب|أعوذ|بسم الله/.test(lib));
  assert.ok(lib.includes('no dua text of'));
  // The UI renders the item through the existing dhikr card parts.
  for (const needle of ['feelings-card', 'feeling-chip', "tr('iFeel')", "tr('iFeelHint')",
    'feelingsLib.feelingEntries', 'VirtueSource', 'bumpHisn(chapterIdx, itemIdx, target)']) {
    assert.ok(app.includes(needle), needle);
  }
  assert.ok(css.includes('.feelings-chips') && css.includes('.feeling-chip.active'));
});
