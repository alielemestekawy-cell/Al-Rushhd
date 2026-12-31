// Recorded adhkar voice (Ali's request, 2026-12-28): a real human
// reading streamed from the Hisn al-Muslim source on tap, instead of
// depending on a local device voice his phone does not have. These
// guards pin full recorded coverage of the shipped Hisn data, the
// exact-wording-only audio on morning/evening additions, and that
// only the documented source pattern can ever be played.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { recordedAudioUrl, generatedAudioUrl, dhikrVoiceAvailable } from '../src/lib/adhkarVoice.js';
import { ADHKAR_SABAH, ADHKAR_MASA, HISN_CHAPTERS } from '../src/data/hisn.js';
import { ADHKAR_SABAH_EXTRA, ADHKAR_MASA_EXTRA } from '../src/data/adhkar-extra.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const lib = readFileSync(new URL('../src/lib/adhkarVoice.js', import.meta.url), 'utf8');

test('every Hisn dhikr and morning/evening base dhikr has recorded audio', () => {
  const items = HISN_CHAPTERS.flatMap((chapter) => chapter.adhkar);
  assert.equal(items.length, 267);
  for (const item of [...items, ...ADHKAR_SABAH, ...ADHKAR_MASA]) {
    assert.equal(recordedAudioUrl(item),
      `https://www.hisnmuslim.com/audio/ar/${item.id}.mp3`, `dhikr ${item.id}`);
  }
  assert.equal(new Set(items.map((item) => item.audio)).size, 267);
});

test('additions carry recorded audio only where the wording matches exactly', () => {
  const byId = Object.fromEntries(
    [...ADHKAR_SABAH_EXTRA, ...ADHKAR_MASA_EXTRA].map((item) => [item.id, item]));
  assert.equal(recordedAudioUrl(byId.x1), 'https://www.hisnmuslim.com/audio/ar/1.mp3');
  assert.equal(recordedAudioUrl(byId.y9), 'https://www.hisnmuslim.com/audio/ar/108.mp3');
  assert.equal(recordedAudioUrl(byId.y10), 'https://www.hisnmuslim.com/audio/ar/111.mp3');
  // x8/y8 differ in word order from file 121 and y7's file 93 says
  // "a hundred times in the morning", so none of them may borrow it.
  // Instead each carries the app-generated voice file reading its own
  // displayed wording (Ali's note, 2026-12-29: not every dhikr had a
  // voice); duplicates of the same wording share one file.
  const generated = { x2: 'x2', x3: 'x3', x4: 'x4', x5: 'x5', x6: 'x6',
    x7: 'x7', x8: 'x8', y1: 'y1', y2: 'x3', y3: 'x4', y4: 'x5',
    y5: 'x6', y6: 'x7', y7: 'y7', y8: 'x8' };
  for (const [id, file] of Object.entries(generated)) {
    assert.equal(recordedAudioUrl(byId[id]), null, id);
    assert.equal(generatedAudioUrl(byId[id]),
      `/audio/adhkar-extra/${file}.mp3`, id);
    assert.equal(dhikrVoiceAvailable(byId[id], false), true, id);
  }
  // Every morning/evening dhikr now has a voice with no local device
  // voice at all (Ali's phone has none).
  for (const item of [...ADHKAR_SABAH, ...ADHKAR_MASA,
    ...ADHKAR_SABAH_EXTRA, ...ADHKAR_MASA_EXTRA]) {
    assert.equal(dhikrVoiceAvailable(item, false), true, item.id);
  }
});

test('only the documented Hisn source pattern can be played', () => {
  assert.equal(recordedAudioUrl({ audio: 'https://evil.example/audio/ar/1.mp3' }), null);
  assert.equal(recordedAudioUrl({ audio: 'http://www.hisnmuslim.com/audio/ar/1.mp3' }), null);
  assert.equal(recordedAudioUrl({ audio: 'https://www.hisnmuslim.com/audio/ar/1.mp3?x=1' }), null);
  assert.equal(recordedAudioUrl({}), null);
  assert.equal(recordedAudioUrl(null), null);
  // Availability: recorded file alone is enough (Ali's phone has no
  // local Arabic voice); additions still need the local voice.
  assert.equal(dhikrVoiceAvailable({ audio: 'https://www.hisnmuslim.com/audio/ar/75.mp3' }, false), true);
  assert.equal(dhikrVoiceAvailable({}, true), true);
  assert.equal(dhikrVoiceAvailable({}, false), false);
  assert.equal(generatedAudioUrl({ generatedAudio: '/audio/adhkar-extra/x2.mp3' }),
    '/audio/adhkar-extra/x2.mp3');
  assert.equal(generatedAudioUrl({ generatedAudio: 'https://evil.example/x2.mp3' }), null);
  assert.equal(generatedAudioUrl({ generatedAudio: '/audio/adhkar-extra/z9.mp3' }), null);
});

test('app streams on tap only and keeps the local-voice fallback rule', () => {
  for (const needle of ['recordedAudioUrl(item)', 'dhikrAudioRef',
    'dhikrVoiceAvailable(a, adhkarVoiceAvailable)',
    'dhikrVoiceAvailable(item, adhkarVoiceAvailable)']) {
    assert.ok(app.includes(needle), `App.jsx recorded adhkar voice missing: ${needle}`);
  }
  assert.ok(lib.includes('localService === true'),
    'device-speech fallback must only use a local voice');
});

// Meaning voice (Ali's decision, 2026-12-29): free app-generated
// voice with honest disclosure, instead of Azure. Every meaning in
// the 14 non-Arabic languages has a generated file reading the
// displayed meaning itself; duplicates share one file via the map.
import { existsSync, statSync } from 'node:fs';
import { meaningAudioUrl, MEANING_VOICE_MAP } from '../src/data/meaning-voice-map.js';
const MEANING_VOICE_LANGS = Object.keys(MEANING_VOICE_MAP);

test('meaning voice covers every meaning in all 14 non-Arabic languages', async () => {
  assert.equal(MEANING_VOICE_LANGS.length, 14);
  let files = 0;
  for (const lang of MEANING_VOICE_LANGS) {
    const content = (await import(`../src/data/content-i18n/content-${lang}.js`)).default;
    const keys = Object.keys(content.meanings);
    assert.equal(keys.length, 285, lang);
    const canonical = new Set();
    for (const key of keys) {
      const url = meaningAudioUrl(lang, key);
      assert.ok(url, `${lang}/${key} has no meaning voice`);
      canonical.add(MEANING_VOICE_MAP[lang][key]);
      // Duplicates point at a key with the identical displayed text.
      assert.equal(content.meanings[MEANING_VOICE_MAP[lang][key]],
        content.meanings[key], `${lang}/${key} duplicate text differs`);
    }
    for (const id of canonical) {
      const path = new URL(`../public/audio/meaning/${lang}/${id}.mp3`, import.meta.url);
      assert.ok(existsSync(path) && statSync(path).size > 2000,
        `meaning voice file missing/small: ${lang}/${id}.mp3`);
      files += 1;
    }
  }
  // 3869 since 2026-12-31: official IslamHouse Hisn texts in
  // twelve languages (all but English and Malayalam) have their
  // own duplicate-meaning counts.
  assert.equal(files, 3869);
});

test('meaning voice URL whitelist and Android streaming base', () => {
  assert.equal(meaningAudioUrl('en', '75'),
    `/audio/meaning/en/${MEANING_VOICE_MAP.en['75']}.mp3`);
  assert.equal(meaningAudioUrl('en', '75', 'https://al-rushd.pages.dev'),
    `https://al-rushd.pages.dev/audio/meaning/en/${MEANING_VOICE_MAP.en['75']}.mp3`);
  assert.equal(meaningAudioUrl('ar', '75'), null);
  assert.equal(meaningAudioUrl('en', '../evil'), null);
  assert.equal(meaningAudioUrl('en', '75', 'https://evil.example'),
    `/audio/meaning/en/${MEANING_VOICE_MAP.en['75']}.mp3`);
});

test('meaning voice button on all four adhkar surfaces, one voice at a time', () => {
  assert.equal((app.match(/labelKey="listenMeaning"/g) ?? []).length, 4);
  for (const needle of ['toggleMeaningVoice', 'meaningVoiceUrlOf',
    "import('./data/meaning-voice-map.js')", 'VITE_RUSHD_ANDROID']) {
    assert.ok(app.includes(needle), `App.jsx meaning voice missing: ${needle}`);
  }
});
