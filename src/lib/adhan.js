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

// [id, url]; androidResource is adhan_<id with underscores>; mecca/malmo are CC BY 3.0 extracted
// MP3s served by the app itself (see AdhanSection for attribution).
export const ADHAN_VOICES = [
  ['aaqib-azeez', 'https://upload.wikimedia.org/wikipedia/commons/7/7d/The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3'],
  ['prophets-mosque', 'https://upload.wikimedia.org/wikipedia/commons/7/7c/33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg'],
  ['adam-synagda', 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Beautiful_adhan.ogg'],
  ['galata-istanbul', 'https://cdn.freesound.org/previews/705/705292_2409224-lq.mp3'],
  ['mecca', '/audio/adhan/mecca.mp3'],
  ['malmo', '/audio/adhan/malmo.mp3'],
  ['marrakech', 'https://cdn.freesound.org/previews/583/583206_7145976-hq.mp3'],
].map(([id, url]) => ({ id, url, androidResource: `adhan_${id.replace(/-/g, '_')}` }));

export const DEFAULT_ADHAN_VOICE_ID = ADHAN_VOICES[0].id;

export const normalizeAdhanVoiceId = (value) =>
  ADHAN_VOICES.some((v) => v.id === value) ? value : DEFAULT_ADHAN_VOICE_ID;

export const adhanVoiceById = (value) =>
  ADHAN_VOICES.find((v) => v.id === normalizeAdhanVoiceId(value));
