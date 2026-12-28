// Spoken qibla guidance (UI/UX P2-3, 2026-12-28): for low-vision
// users, the qibla direction and live turn guidance are spoken with
// the device's own speech synthesis only.
//
// Privacy rule (same as adhkar voice): only a voice the browser
// reports as local (`localService === true`) in the interface
// language is ever used; network voices are never selected, even
// when that means guidance is unavailable. Compass heading is read
// on-device for the live session only — never stored or sent.

export const CARDINAL_KEYS = [
  'dirNorth', 'dirNorthEast', 'dirEast', 'dirSouthEast',
  'dirSouth', 'dirSouthWest', 'dirWest', 'dirNorthWest',
];

export const ALIGNED_WITHIN = 5; // degrees either side counts as facing
export const SPEAK_MIN_INTERVAL_MS = 3500;

const finite = (value) => {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

export function normalizeHeading(value) {
  const n = finite(value);
  if (n === null) return null;
  return ((n % 360) + 360) % 360;
}

// Compass heading of the top of the phone, degrees clockwise from
// north. iOS reports webkitCompassHeading directly; other browsers
// report absolute alpha (counter-clockwise), so heading = 360-alpha.
// A non-absolute alpha is not a compass and is rejected.
export function headingFromEvent(event) {
  if (!event) return null;
  const webkit = finite(event.webkitCompassHeading);
  if (webkit !== null) return normalizeHeading(webkit);
  if (event.absolute !== true) return null;
  const alpha = finite(event.alpha);
  return alpha === null ? null : normalizeHeading(360 - alpha);
}

export function cardinalKey(bearing) {
  const b = normalizeHeading(bearing);
  if (b === null) return CARDINAL_KEYS[0];
  return CARDINAL_KEYS[Math.round(b / 45) % 8];
}

// Signed turn from the current heading to the qibla bearing:
// positive = turn right (clockwise), negative = turn left.
export function turnGuidance(bearing, heading) {
  const b = normalizeHeading(bearing);
  const h = normalizeHeading(heading);
  if (b === null || h === null) return null;
  const delta = ((b - h + 540) % 360) - 180;
  const degrees = Math.round(Math.abs(delta));
  if (degrees <= ALIGNED_WITHIN) return { status: 'aligned', degrees: 0 };
  return { status: delta > 0 ? 'right' : 'left', degrees };
}

// Decide whether a new guidance reading is worth speaking: first
// reading, entering/leaving alignment, or crossing a 15-degree
// bucket — and never more often than the minimum interval, except
// the moment of alignment, which is announced at once.
export function shouldSpeakGuidance(previous, guidance, now) {
  if (!guidance) return false;
  if (!previous) return true;
  const bucket = (g) => (g.status === 'aligned' ? 'aligned' : `${g.status}:${Math.round(g.degrees / 15)}`);
  if (bucket(previous.guidance) === bucket(guidance)) return false;
  if (guidance.status === 'aligned') return true;
  return now - previous.at >= SPEAK_MIN_INTERVAL_MS;
}

const voiceBases = (lang) => {
  const base = String(lang ?? '').toLowerCase().split(/[-_]/)[0];
  if (base === 'fil') return ['fil', 'tl'];
  return base ? [base] : [];
};

export function localVoiceForLang(voices = [], lang) {
  const bases = voiceBases(lang);
  const matching = (voices ?? []).filter((voice) =>
    voice?.localService === true
    && bases.includes(String(voice.lang ?? '').toLowerCase().split(/[-_]/)[0]));
  return matching.find((voice) => voice.default) ?? matching[0] ?? null;
}

export function hasLocalVoice(lang, synth = globalThis.speechSynthesis) {
  return Boolean(synth && localVoiceForLang(synth.getVoices?.() ?? [], lang));
}

export function stopQiblaVoice(synth = globalThis.speechSynthesis) {
  synth?.cancel?.();
}

// Speak one short guidance sentence. Returns false (and speaks
// nothing) when no local voice exists for the interface language.
export function speakQibla(text, lang, {
  synth = globalThis.speechSynthesis,
  Utterance = globalThis.SpeechSynthesisUtterance,
} = {}) {
  const clean = String(text ?? '').trim();
  if (!synth || !Utterance || !clean) return false;
  const voice = localVoiceForLang(synth.getVoices?.() ?? [], lang);
  if (!voice) return false;
  synth.cancel();
  const utterance = new Utterance(clean);
  utterance.voice = voice;
  utterance.lang = voice.lang || lang;
  utterance.rate = 0.95;
  utterance.pitch = 1;
  synth.speak(utterance);
  return true;
}
