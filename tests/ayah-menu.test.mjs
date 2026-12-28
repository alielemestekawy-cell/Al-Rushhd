// Unified ayah menu + hide-other-ayahs focus (UI/UX P1-3).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeHideOtherAyahs, isAyahDimmed, ayahPlayAction, ayahShareText,
} from '../src/lib/ayahMenu.js';

test('hide-other-ayahs is opt-in: only an explicit true enables it', () => {
  assert.equal(normalizeHideOtherAyahs(true), true);
  for (const bad of [false, undefined, null, 'true', 1, {}, []]) {
    assert.equal(normalizeHideOtherAyahs(bad), false);
  }
});

test('only the other ayahs dim, and only during a synced session', () => {
  const on = { enabled: true, playingAyah: 5 };
  assert.equal(isAyahDimmed({ ...on, ayah: 5 }), false); // sounding ayah
  assert.equal(isAyahDimmed({ ...on, ayah: 4 }), true);
  assert.equal(isAyahDimmed({ ...on, ayah: 6 }), true);
  // Choice off, or no session: nothing ever dims.
  assert.equal(isAyahDimmed({ enabled: false, playingAyah: 5, ayah: 4 }), false);
  assert.equal(isAyahDimmed({ enabled: true, playingAyah: null, ayah: 4 }), false);
  assert.equal(isAyahDimmed({ enabled: true, playingAyah: undefined, ayah: 4 }), false);
  // Damaged numbers never dim the page.
  assert.equal(isAyahDimmed({ enabled: true, playingAyah: '5', ayah: 4 }), false);
  assert.equal(isAyahDimmed({ enabled: true, playingAyah: 5, ayah: null }), false);
});

test('menu play button: play, pause or resume for the tapped ayah', () => {
  assert.equal(ayahPlayAction({ playingAyah: null, syncPaused: false, ayah: 3 }), 'play');
  assert.equal(ayahPlayAction({ playingAyah: 5, syncPaused: false, ayah: 3 }), 'play');
  assert.equal(ayahPlayAction({ playingAyah: 3, syncPaused: false, ayah: 3 }), 'pause');
  assert.equal(ayahPlayAction({ playingAyah: 3, syncPaused: true, ayah: 3 }), 'resume');
  assert.equal(ayahPlayAction({ playingAyah: 3, syncPaused: true, ayah: 0 }), 'play');
});

test('copy/share text keeps the ayah verbatim with its reference', () => {
  assert.equal(
    ayahShareText({ text: '  إِنَّ مَعَ الْعُسْرِ يُسْرًا  ', surahName: 'الشرح', verseLabel: 'آية', ayah: 6 }),
    'إِنَّ مَعَ الْعُسْرِ يُسْرًا\n— الشرح · آية 6',
  );
  // Missing pieces are dropped, never invented.
  assert.equal(ayahShareText({ text: 'نص', surahName: '', verseLabel: 'Verse', ayah: null }), 'نص');
  assert.equal(ayahShareText({ text: '', surahName: 'Al-Fil', verseLabel: 'Verse', ayah: 1 }), '— Al-Fil · Verse 1');
  assert.equal(ayahShareText({}), '');
});
