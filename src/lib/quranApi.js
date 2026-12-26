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
export async function fetchSurah(number, lang) {
  const ed = editionFor(lang);
  const editions = ed ? `quran-uthmani,${ed}` : 'quran-uthmani';
  const j = await getJson(`https://api.alquran.cloud/v1/surah/${number}/editions/${editions}`);
  const [ar, tr] = j.data;
  return ar.ayahs.map((a, i) => ({ n: a.numberInSurah, text: a.text, translation: tr?.ayahs?.[i]?.text ?? '' }));
}
export async function searchVerses(query, lang) {
  const ed = editionFor(lang) ?? 'en.sahih';
  const j = await getJson(`https://api.alquran.cloud/v1/search/${encodeURIComponent(query)}/all/${ed}`);
  return (j.data?.matches ?? []).slice(0, 50).map((m) => ({
    surah: m.surah.number, surahName: m.surah.name, ayah: m.numberInSurah, text: m.text,
  }));
}
export const reciterSurahUrl = (reciter, surah) =>
  `${reciter.server}${String(surah).padStart(3, '0')}.mp3`;
