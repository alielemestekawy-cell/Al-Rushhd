// Adhkar voice (first P1, 2026-12-28): device speech synthesis only.
//
// Privacy rule: Rushd never sends dhikr text to its own server or any
// audio service, and it only uses a voice the browser reports as
// local (`localService === true`). Network voices are deliberately not
// used, even when that means voice is unavailable on a device. This is
// automated device pronunciation, not a human recitation.

export const VOICE_RATES = [0.75, 0.9, 1, 1.1];

export function normalizeVoiceRate(value) {
  const rate = Number(value);
  return VOICE_RATES.includes(rate) ? rate : 0.9;
}

export function localArabicVoice(voices = []) {
  const arabic = voices.filter((voice) =>
    voice?.localService === true
    && /^ar(?:[-_]|$)/i.test(String(voice.lang ?? '')));
  return arabic.find((voice) => /^ar[-_]SA$/i.test(String(voice.lang)))
    ?? arabic.find((voice) => voice.default)
    ?? arabic[0]
    ?? null;
}

export function cleanSpeechText(text) {
  return String(text ?? '')
    .replace(/ﷺ/g, 'صلى الله عليه وسلم')
    .replace(/[﴿﴾ۚۖۗۘۙۛۜ۝۞۩]/g, ' ')
    .replace(/[()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Some speech engines stop on long utterances, so queue short chunks
// split at Arabic punctuation first and spaces second.
export function chunkSpeechText(text, maxLength = 180) {
  const clean = cleanSpeechText(text);
  if (!clean) return [];
  const parts = clean.match(/[^،؛.!؟:]+[،؛.!؟:]?/g) ?? [clean];
  const chunks = [];
  let current = '';
  const push = () => { if (current.trim()) chunks.push(current.trim()); current = ''; };
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    if (part.length > maxLength) {
      push();
      let rest = part;
      while (rest.length > maxLength) {
        let cut = rest.lastIndexOf(' ', maxLength);
        if (cut < 40) cut = maxLength;
        chunks.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trim();
      }
      if (rest) current = rest;
    } else if (!current) {
      current = part;
    } else if (`${current} ${part}`.length <= maxLength) {
      current = `${current} ${part}`;
    } else {
      push();
      current = part;
    }
  }
  push();
  return chunks;
}

export function hasLocalArabicVoice(synth = globalThis.speechSynthesis) {
  return Boolean(synth && localArabicVoice(synth.getVoices?.() ?? []));
}

export function stopDhikrVoice(synth = globalThis.speechSynthesis) {
  synth?.cancel?.();
}

export function speakDhikr(text, {
  rate = 0.9,
  onEnd = () => {},
  onError = () => {},
  synth = globalThis.speechSynthesis,
  Utterance = globalThis.SpeechSynthesisUtterance,
} = {}) {
  if (!synth || !Utterance) return false;
  const voice = localArabicVoice(synth.getVoices?.() ?? []);
  const chunks = chunkSpeechText(text);
  if (!voice || chunks.length === 0) return false;

  synth.cancel();
  let finished = false;
  const finish = (callback) => {
    if (finished) return;
    finished = true;
    callback();
  };
  chunks.forEach((chunk, index) => {
    const utterance = new Utterance(chunk);
    utterance.voice = voice;
    utterance.lang = voice.lang || 'ar-SA';
    utterance.rate = normalizeVoiceRate(rate);
    utterance.pitch = 1;
    if (index === chunks.length - 1) {
      utterance.onend = () => finish(onEnd);
      utterance.onerror = (event) => {
        // Cancellation is the user's stop action, not a voice failure.
        if (event?.error === 'canceled' || event?.error === 'interrupted') finish(onEnd);
        else finish(onError);
      };
    }
    synth.speak(utterance);
  });
  return true;
}
