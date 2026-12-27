// Qur'an text/search via AlQuran Cloud (public API, no key, no tracking).
// Recitation audio streams from MP3Quran CDN URLs in data/quran.js.
const EDITIONS = { ar: null, en: 'en.sahih', ur: 'ur.jalandhry', bn: 'bn.bengali', ml: 'ml.abdulhameed', hi: 'hi.farooq', fr: 'fr.hamidullah', es: 'es.cortes', tr: 'tr.diyanet', fa: 'fa.ayati', id: 'id.indonesian', ms: 'ms.basmeih', sw: 'sw.barwani', fil: null, ne: null };
export const editionFor = (lang) => EDITIONS[lang] ?? null;
const cache = new Map();
async function getJson(url) {
  if (cache.has(url)) return cache.get(url);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  cache.set(url, j);
  return j;
}
const SURAH_STORE = 'al-rushd-surahs-v3'; // v3: ayahs also carry the global number (1-6236) for per-ayah audio
function readSurahCache() { try { return JSON.parse(localStorage.getItem(SURAH_STORE)) ?? {}; } catch { return {}; } }
export async function fetchSurah(number, lang) {
  const key = `${number}:${lang}`;
  const stored = readSurahCache();
  if (Array.isArray(stored[key]) && stored[key].length) return stored[key];
  const ed = editionFor(lang);
  const editions = ed ? `quran-uthmani,${ed}` : 'quran-uthmani';
  const j = await getJson(`https://api.alquran.cloud/v1/surah/${number}/editions/${editions}`);
  const [ar, tr] = j.data;
  const ayahs = ar.ayahs.map((a, i) => ({ n: a.numberInSurah, global: a.number, text: a.text, page: a.page ?? null, juz: a.juz ?? null, translation: tr?.ayahs?.[i]?.text ?? '' }));
  try {
    stored[key] = ayahs;
    const keys = Object.keys(stored);
    while (keys.length > 20) delete stored[keys.shift()];
    localStorage.setItem(SURAH_STORE, JSON.stringify(stored));
  } catch { /* storage full/unavailable: reading still works online */ }
  return ayahs;
}
export async function searchVerses(query, lang) {
  const isArabicQuery = /[\u0600-\u06FF]/.test(query);
  const ed = isArabicQuery || lang === 'ar' ? 'quran-simple-clean' : (editionFor(lang) ?? 'en.sahih');
  let j;
  try {
    j = await getJson(`https://api.alquran.cloud/v1/search/${encodeURIComponent(query)}/all/${ed}`);
  } catch (e) {
    if (String(e?.message).includes('404')) return []; // no matches, not an error
    throw e;
  }
  return (j.data?.matches ?? []).slice(0, 50).map((m) => ({
    surah: m.surah.number, surahName: m.surah.name, ayah: m.numberInSurah, text: m.text,
  }));
}
export const reciterSurahUrl = (reciter, surah) =>
  `${reciter.server}${String(surah).padStart(3, '0')}.mp3`;

// Verse-synced recitation: per-ayah audio files from the AlQuran Cloud CDN,
// addressed by the global ayah number (1-6236), so the player always knows
// exactly which ayah is sounding — no invented timings. Only editions with
// complete per-ayah files are offered for synced playback; the 174-reciter
// MP3Quran library is whole-surah files with no ayah timings.
export const SYNC_RECITERS = [
  { id: 'ar.alafasy', name: 'مشاري راشد العفاسي' },
  { id: 'ar.husary', name: 'محمود خليل الحصري' },
  { id: 'ar.minshawi', name: 'محمد صديق المنشاوي' },
];
export const ayahAudioUrl = (edition, globalNumber) =>
  `https://cdn.islamic.network/quran/audio/128/${edition}/${globalNumber}.mp3`;
