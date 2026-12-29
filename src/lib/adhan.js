// Licensed adhan recordings only (2026-12-29).
//
// Every stream below has a documented source page and an express
// Creative Commons licence that permits redistribution/streaming.
// Famous-muezzin recordings circulated by adhan APIs were deliberately
// excluded: their terms retain the reciters' copyrights and do not
// grant express permission, so Rushd must not present or play them as
// licensed. Full attribution/source/licence metadata lives in the lazy
// Adhan section; this tiny module is only what scheduled playback and
// Android notification wiring need before that section is opened.

export const ADHAN_VOICES = [
  {
    id: 'aaqib-azeez',
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/7d/The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
    androidResource: 'adhan_aaqib_azeez',
  },
  {
    id: 'prophets-mosque',
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg',
    androidResource: 'adhan_prophets_mosque',
  },
  {
    id: 'adam-synagda',
    url: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Beautiful_adhan.ogg',
    androidResource: 'adhan_adam_synagda',
  },
  {
    id: 'galata-istanbul',
    url: 'https://cdn.freesound.org/previews/705/705292_2409224-lq.mp3',
    androidResource: 'adhan_galata_istanbul',
  },
];

export const DEFAULT_ADHAN_VOICE_ID = ADHAN_VOICES[0].id;

export function normalizeAdhanVoiceId(value) {
  return ADHAN_VOICES.some((voice) => voice.id === value)
    ? value
    : DEFAULT_ADHAN_VOICE_ID;
}

export function adhanVoiceById(value) {
  const id = normalizeAdhanVoiceId(value);
  return ADHAN_VOICES.find((voice) => voice.id === id) ?? ADHAN_VOICES[0];
}
