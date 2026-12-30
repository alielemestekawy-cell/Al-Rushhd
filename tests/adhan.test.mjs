import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  ADHAN_VOICES,
  DEFAULT_ADHAN_VOICE_ID,
  adhanVoiceById,
  normalizeAdhanVoiceId,
} from '../src/lib/adhan.js';
import {
  ADHAN_SOUND_FILES,
  looksLikeAudio,
} from '../scripts/install-android-adhan-sounds.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('adhan catalogue is licensed recordings only, no famous unlicensed stream', () => {
  assert.equal(ADHAN_VOICES.length, 7);
  assert.equal(new Set(ADHAN_VOICES.map((v) => v.id)).size, 7);
  for (const voice of ADHAN_VOICES) {
    assert.match(voice.url, /^(https:\/\/(upload\.wikimedia\.org|cdn\.freesound\.org)\/|\/audio\/adhan\/[a-z-]+\.mp3$)/);
    assert.match(voice.androidResource, /^adhan_[a-z_]+$/);
  }
  const app = read('src/App.jsx');
  const lib = read('src/lib/adhan.js');
  const section = read('src/components/AdhanSection.jsx');
  for (const source of [app, lib, section]) {
    assert.doesNotMatch(source, /cdn\.aladhan\.com|a1\.mp3/);
  }
  // Every catalogue entry documents attribution, source and licence.
  for (const voice of ADHAN_VOICES) {
    assert.ok(section.includes(`id: '${voice.id}'`), voice.id);
  }
  assert.match(section, /CC0 1\.0/);
  assert.match(section, /CC BY 3\.0/);
  assert.match(section, /CC BY 4\.0/);
  assert.match(section, /commons\.wikimedia\.org\/wiki\/File:/);
  assert.match(section, /freesound\.org\/people\/RTB45\/sounds\/705292/);
  assert.match(section, /Seyfula Islam/);
  assert.match(section, /Islamic Center Malmö \(Besim Azemi\)/);
  assert.match(section, /freesound\.org\/people\/Redalemage\/sounds\/583206/);
  assert.doesNotMatch(section, /Sabah Fakhry|صباح فخري/);
  assert.match(section, /creativecommons\.org/);
  // Unnamed field recordings say so instead of inventing a muezzin.
  assert.equal((section.match(/unnamed: true/g) ?? []).length, 4);
});

test('selected voice is normalized, saved on device and wired to playback/notifications', () => {
  assert.equal(normalizeAdhanVoiceId('galata-istanbul'), 'galata-istanbul');
  assert.equal(normalizeAdhanVoiceId('mishary-alafasy'), DEFAULT_ADHAN_VOICE_ID);
  assert.equal(normalizeAdhanVoiceId(undefined), DEFAULT_ADHAN_VOICE_ID);
  assert.equal(adhanVoiceById('prophets-mosque').androidResource, 'adhan_prophets_mosque');
  const app = read('src/App.jsx');
  assert.match(app, /adhanVoice: adhanLib\.DEFAULT_ADHAN_VOICE_ID/);
  assert.match(app, /adhanVoice: adhanLib\.normalizeAdhanVoiceId\(parsed\.adhanVoice\)/);
  assert.match(app, /playAdhanVoice\(store\.adhanVoice\)/);
  assert.match(app, /adhanVoiceId: adhanLib\.normalizeAdhanVoiceId\(store\.adhanVoice\)/);
  assert.match(app, /VITE_RUSHD_ANDROID_ADHAN_SOUNDS/);
  assert.match(app, /AdhanSection/);
  assert.match(app, /adhanNotificationVoice/);
});

test('Android sound installer mirrors the catalogue and validates audio', () => {
  assert.deepEqual(
    ADHAN_SOUND_FILES.map((f) => f.resource),
    ADHAN_VOICES.map((v) => v.androidResource),
  );
  assert.deepEqual(
    ADHAN_SOUND_FILES.map((f) => f.url),
    ADHAN_VOICES.map((v) => v.url),
  );
  for (const file of ADHAN_SOUND_FILES) {
    assert.match(file.license, /^CC0 1\.0|CC BY [34]\.0$/);
    assert.ok(file.attribution.length > 5);
  }
  const ogg = new Uint8Array(100001); ogg.set([0x4f, 0x67, 0x67, 0x53]);
  const mp3 = new Uint8Array(100001); mp3.set([0x49, 0x44, 0x33]);
  assert.equal(looksLikeAudio(ogg, 'x.ogg'), true);
  assert.equal(looksLikeAudio(mp3, 'x.mp3'), true);
  assert.equal(looksLikeAudio(new Uint8Array(10), 'x.mp3'), false);
  assert.equal(looksLikeAudio(ogg, 'x.mp3'), false);
});
