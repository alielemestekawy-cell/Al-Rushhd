// Adhkar voice: a real recorded human voice first, device speech
// only as a fallback (Ali's request, 2026-12-28: his phone has no
// local Arabic voice, so the button was dead for him).
//
// Recorded voice: every Hisn al-Muslim dhikr (267) and the morning/
// evening list carry the source's own audio file in the data
// (hisnmuslim.com/audio/ar/<id>.mp3, verified file by file). It
// streams from hisnmuslim.com only when the user taps listen — the
// source sees the connection request like any website, needs a
// connection, and no dhikr text, account or local data is sent.
// Morning/evening additions with no recorded file of their own carry
// an app-generated Arabic voice file (generatedAudio) reading the
// displayed wording exactly — disclosed in the app as generated, not
// a human recording (Ali's note, 2026-12-29). Device speech synthesis
// remains only as a last fallback under the original privacy rule:
// only a voice the browser reports as local (`localService ===
// true`); network voices are never used.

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

// Only the documented Hisn source pattern is ever played, so a
// corrupted or foreign audio value in the data can never turn the
// listen button into an arbitrary external request.
const HISN_AUDIO_RE = /^https:\/\/www\.hisnmuslim\.com\/audio\/ar\/(\d+)\.mp3$/;

export function recordedAudioUrl(item) {
  const url = typeof item?.audio === 'string' ? item.audio : '';
  return HISN_AUDIO_RE.test(url) ? url : null;
}

// Generated voice files shipped with the app for the additions that
// have no Hisn recording in their wording. Only this exact local
// pattern is ever played, so corrupted data cannot point the listen
// button at an arbitrary file.
const GENERATED_AUDIO_RE = /^\/audio\/adhkar-extra\/(?:x[2-8]|y[17])\.mp3$/;

export function generatedAudioUrl(item) {
  const url = typeof item?.generatedAudio === 'string' ? item.generatedAudio : '';
  return GENERATED_AUDIO_RE.test(url) ? url : null;
}

export function dhikrVoiceAvailable(item, localVoiceAvailable) {
  return Boolean(recordedAudioUrl(item) || generatedAudioUrl(item) || localVoiceAvailable);
}
