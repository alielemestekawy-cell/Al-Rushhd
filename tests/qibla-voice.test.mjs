import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  cardinalKey, hasLocalVoice, headingFromEvent, localVoiceForLang,
  normalizeHeading, shouldSpeakGuidance, speakQibla, turnGuidance,
} from '../src/lib/qiblaVoice.js';

test('heading comes only from a real compass reading', () => {
  assert.equal(headingFromEvent({ webkitCompassHeading: 270 }), 270);
  assert.equal(headingFromEvent({ absolute: true, alpha: 90 }), 270);
  assert.equal(headingFromEvent({ absolute: true, alpha: 0 }), 0);
  assert.equal(headingFromEvent({ absolute: false, alpha: 90 }), null);
  assert.equal(headingFromEvent({ alpha: 90 }), null);
  assert.equal(headingFromEvent(null), null);
  assert.equal(headingFromEvent({ webkitCompassHeading: 'x' }), null);
  assert.equal(normalizeHeading(-10), 350);
  assert.equal(normalizeHeading(370), 10);
  assert.equal(normalizeHeading('nope'), null);
});

test('turn guidance points right, left, or aligned across north', () => {
  assert.deepEqual(turnGuidance(136, 100), { status: 'right', degrees: 36 });
  assert.deepEqual(turnGuidance(136, 180), { status: 'left', degrees: 44 });
  assert.deepEqual(turnGuidance(136, 133), { status: 'aligned', degrees: 0 });
  assert.deepEqual(turnGuidance(10, 350), { status: 'right', degrees: 20 });
  assert.deepEqual(turnGuidance(350, 10), { status: 'left', degrees: 20 });
  assert.deepEqual(turnGuidance(0, 180), { status: 'left', degrees: 180 });
  assert.equal(turnGuidance(136, null), null);
  assert.equal(turnGuidance(null, 100), null);
});

test('cardinal direction covers the eight winds', () => {
  assert.equal(cardinalKey(0), 'dirNorth');
  assert.equal(cardinalKey(45), 'dirNorthEast');
  assert.equal(cardinalKey(136), 'dirSouthEast');
  assert.equal(cardinalKey(180), 'dirSouth');
  assert.equal(cardinalKey(270), 'dirWest');
  assert.equal(cardinalKey(359), 'dirNorth');
});

test('guidance is spoken on change, throttled, alignment at once', () => {
  const first = { guidance: { status: 'right', degrees: 60 }, at: 1000 };
  assert.equal(shouldSpeakGuidance(null, first.guidance, 1000), true);
  // Same 15-degree bucket: stay quiet however long passes.
  assert.equal(shouldSpeakGuidance(first, { status: 'right', degrees: 55 }, 9000), false);
  // New bucket too soon: wait.
  assert.equal(shouldSpeakGuidance(first, { status: 'right', degrees: 40 }, 2000), false);
  // New bucket after the interval: speak.
  assert.equal(shouldSpeakGuidance(first, { status: 'right', degrees: 40 }, 5000), true);
  // Alignment is announced immediately.
  assert.equal(shouldSpeakGuidance(first, { status: 'aligned', degrees: 0 }, 1100), true);
  // Leaving alignment also speaks after the interval.
  const aligned = { guidance: { status: 'aligned', degrees: 0 }, at: 1000 };
  assert.equal(shouldSpeakGuidance(aligned, { status: 'left', degrees: 30 }, 5000), true);
  assert.equal(shouldSpeakGuidance(first, null, 5000), false);
});

test('only a local voice in the interface language is ever used', () => {
  const voices = [
    { lang: 'ar-SA', localService: false, name: 'network arabic' },
    { lang: 'en-US', localService: true, name: 'local english' },
    { lang: 'ar-EG', localService: true, name: 'local arabic' },
    { lang: 'tl-PH', localService: true, name: 'local tagalog' },
  ];
  assert.equal(localVoiceForLang(voices, 'ar').name, 'local arabic');
  assert.equal(localVoiceForLang(voices, 'en').name, 'local english');
  assert.equal(localVoiceForLang(voices, 'fil').name, 'local tagalog');
  assert.equal(localVoiceForLang(voices, 'bn'), null);
  assert.equal(localVoiceForLang([], 'ar'), null);

  const spoken = [];
  class FakeUtterance { constructor(text) { this.text = text; } }
  const synth = {
    getVoices: () => voices,
    cancel: () => spoken.push('cancel'),
    speak: (u) => spoken.push(u),
  };
  assert.equal(hasLocalVoice('ar', synth), true);
  assert.equal(hasLocalVoice('bn', synth), false);
  assert.equal(speakQibla('اتجه يمينًا', 'ar', { synth, Utterance: FakeUtterance }), true);
  assert.equal(spoken.at(-1).voice.name, 'local arabic');
  // No local Bengali voice: nothing is spoken, network never used.
  assert.equal(speakQibla('ডানে ঘুরুন', 'bn', { synth, Utterance: FakeUtterance }), false);
  assert.equal(speakQibla('', 'ar', { synth, Utterance: FakeUtterance }), false);
});

test('app wires spoken guidance with cleanup and no stored heading', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  for (const needle of ['qiblaVoiceLib', 'qiblaSpoken', 'startQiblaGuidance',
    'stopQiblaGuidance', 'deviceorientationabsolute', 'aria-live="polite"']) {
    assert.ok(app.includes(needle), `App.jsx missing ${needle}`);
  }
  assert.ok(!/localStorage[^\n]*[Hh]eading/.test(app), 'heading must not be stored');
  const lib = readFileSync(new URL('../src/lib/qiblaVoice.js', import.meta.url), 'utf8');
  assert.ok(lib.includes('localService === true'), 'local-voice rule must stay');
});
