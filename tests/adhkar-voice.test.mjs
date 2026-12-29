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
