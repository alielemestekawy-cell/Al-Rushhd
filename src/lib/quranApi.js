// Qur'an mushaf text: the OFFICIAL King Fahd Glorious Quran Printing
// Complex (KFGQPC) Unicode Hafs data, version 3.0, from the Complex's
// own developer platform (qurancomplex.gov.sa), shipped as local
// per-surah files under public/quran/kfgqpc-hafs-v30/ and displayed
// with the Complex's own font (public/fonts/kfgqpc_hafs_v30.ttf,
// byte-identical, unmodified — see MADINAH-MUSHAF.md). The layout is
// the app's own 604-page Madinah-style page; these are NOT images or
// vector pages of the Complex's printed mushaf. Arabic verse search
// runs on-device over the Complex's imla'i spelling shipped beside
// the text, so the Arabic text and search need no external service.
// Meaning translations, Tafsir al-Muyassar and the verse-synced
// recitation audio still come from AlQuran Cloud (unchanged in this
// step); the 174-reciter library streams from MP3Quran URLs in
// data/quran.js. When the user downloaded the offline Qur'an pack
// (lib/offline.js), surahs are read from IndexedDB first.
import { readDisposableCache, writeDisposableCache } from './storage.js';
const mushafSurahUrl = (n) => `/quran/kfgqpc-hafs-v30/surah-${String(n).padStart(3, '0')}.json`;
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
const SURAH_STORE = 'al-rushd-surahs-v4'; // v4: KFGQPC official text (v3 held the old AlQuran Cloud text)
// Disposable cache sharing the localStorage quota with the user's
// store: reads tolerate corruption, writes shrink to fit, and the
// store write may evict it entirely (src/lib/storage.js).
function readSurahCache() { return readDisposableCache(localStorage, SURAH_STORE); }
// One surah of the official local text. Rows are
// [global, aya, jozz, page, text] exactly as generated from the
// Complex's data by scripts/build-madinah-mushaf.mjs; the text
// string itself is never altered here or anywhere else.
export async function fetchLocalSurah(number) {
  const j = await getJson(mushafSurahUrl(number));
  if (!Array.isArray(j?.ayahs) || !j.ayahs.length) throw new Error('bad-data');
  return j.ayahs.map(([global, n, juz, page, text]) => ({ n, global, text, page, juz, translation: '' }));
}
export async function fetchSurah(number, lang) {
  // Offline-pack helpers are a lazy chunk (initial-bundle budget);
  // they are only needed when a surah is actually opened.
  const packed = await import('./offline.js')
    .then((m) => m.readQuranPackSurah(number, lang, editionFor(lang)))
    .catch(() => null);
  if (packed) return packed;
  const key = number + ':' + lang;
  const stored = readSurahCache();
  if (Array.isArray(stored[key]) && stored[key].length) return stored[key];
  const ed = editionFor(lang);
  // Arabic text is local and official; only the meaning translation
  // (where the interface language has one) is fetched, and its
  // failure must not blank the mushaf — the ayahs still show, with
  // no translation, exactly as disclosed for Arabic/Filipino/Nepali.
  const [ayahs, translation] = await Promise.all([
    fetchLocalSurah(number),
    ed
      ? getJson(`https://api.alquran.cloud/v1/surah/${number}/${ed}`)
        .then((j) => j.data?.ayahs ?? [])
        .catch(() => [])
      : Promise.resolve([]),
  ]);
  ayahs.forEach((a, i) => { a.translation = translation[i]?.text ?? ''; });
  stored[key] = ayahs;
  writeDisposableCache(localStorage, SURAH_STORE, stored, 20);
  return ayahs;
}
// Qur'an text search. Arabic queries run ON-DEVICE over the
// Complex's own imla'i spelling (aya_text_emlaey, shipped in
// search-ar.json): the query is tried exactly as typed (minus
// vowel/Uthmani marks and tatweel, which the imla'i text does not
// carry), then with the common alef/ya spellings people type without
// hamza — so «الرحمن» and «ٱلرَّحْمَٰنِ» both find their verses.
// Nothing typed is sent anywhere for an Arabic search. Non-Arabic
// queries still search the meaning-translation edition on AlQuran
// Cloud (unchanged in this step); a 404 there means no matches.
export const stripQuranMarks = (s) => String(s ?? '')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08F2\u0640]/g, '')
  .replace(/\s+/g, ' ')
  .trim();
const arabicSearchCandidates = (query) => {
  const base = stripQuranMarks(query);
  const alef = base.replace(/[إأآٱ]/g, 'ا');
  const alefYa = alef.replace(/ى/g, 'ي');
  return [...new Set([base, alef, alefYa].filter(Boolean))];
};
// Pure matcher over the shipped imla'i index ({ names, emlaey }),
// exported so tests can prove search behaviour without a network.
export function searchArabicIndex(index, query, scope = 'all') {
  const only = scope === 'all' ? 0 : Math.min(114, Math.max(1, Number(scope) || 0));
  for (const candidate of arabicSearchCandidates(query)) {
    const results = [];
    let total = 0;
    (index?.emlaey ?? []).forEach((list, si) => {
      if (only && si + 1 !== only) return;
      list.forEach((text, i) => {
        if (!text.includes(candidate)) return;
        total += 1;
        if (results.length < 50) results.push({ surah: si + 1, surahName: index.names[si][0], ayah: i + 1, text });
      });
    });
    if (total) return { total, queryUsed: candidate, results };
  }
  return { total: 0, queryUsed: arabicSearchCandidates(query)[0] ?? '', results: [] };
}
export async function searchVerses(query, lang, scope = 'all') {
  const isArabicQuery = /[\u0600-\u06FF]/.test(query);
  if (isArabicQuery || lang === 'ar') {
    const index = await getJson('/quran/kfgqpc-hafs-v30/search-ar.json');
    return searchArabicIndex(index, query, scope);
  }
  const ed = editionFor(lang) ?? 'en.sahih';
  const where = scope === 'all' ? 'all' : String(Math.min(114, Math.max(1, Number(scope) || 0)) || 'all');
  const candidate = String(query).trim();
  if (!candidate) return { total: 0, queryUsed: '', results: [] };
  let j;
  try {
    j = await getJson(`https://api.alquran.cloud/v1/search/${encodeURIComponent(candidate)}/${where}/${ed}`);
  } catch (e) {
    if (String(e?.message).includes('404')) return { total: 0, queryUsed: candidate, results: [] };
    throw e;
  }
  const matches = (j.data?.matches ?? []).filter((m) =>
    Number(m?.surah?.number) >= 1 && Number(m?.surah?.number) <= 114 && Number(m?.numberInSurah) >= 1);
  return {
    total: Number(j.data?.count) || matches.length,
    queryUsed: candidate,
    results: matches.slice(0, 50).map((m) => ({
      surah: Number(m.surah.number), surahName: m.surah.name,
      ayah: Number(m.numberInSurah), text: m.text,
    })),
  };
}
export const reciterSurahUrl = (reciter, surah) =>
  `${reciter.server}${String(surah).padStart(3, '0')}.mp3`;

// Ayah tap ("لمسة آية", fifth P0): Tafsir al-Muyassar (edition
// ar.muyassar) plus the meaning translation in the interface language,
// both from AlQuran Cloud (Islamic Network), keyless public API —
// unchanged in the Madinah-mushaf step, which replaced only the
// Arabic mushaf text/font/search source with the Complex's own. The Muyassar
// tafsir is Arabic-only in this source, and Filipino/Nepali have no
// meaning translation there (EDITIONS above is null for them); the UI
// discloses both instead of inventing a translation. Edition names
// shown to the user come from the API response itself, so attribution
// always matches the edition actually served. Only the tapped ayah is
// fetched; results are cached on the device (latest 60) so re-tapping
// works offline.
export const TAFSIR_EDITION = 'ar.muyassar';
const INSIGHT_STORE = 'al-rushd-ayah-insights-v1';
function readInsightCache() { return readDisposableCache(localStorage, INSIGHT_STORE); }
export async function fetchAyahInsight(surah, ayah, lang) {
  const s = Math.min(114, Math.max(1, Number(surah) || 0));
  const a = Math.max(1, Number(ayah) || 0);
  if (!s || !a) throw new Error('bad-ayah');
  const key = `${s}:${a}:${lang}`;
  const stored = readInsightCache();
  if (stored[key]?.tafsir) return stored[key];
  const ed = editionFor(lang);
  const editions = ed ? `${TAFSIR_EDITION},${ed}` : TAFSIR_EDITION;
  const j = await getJson(`https://api.alquran.cloud/v1/ayah/${s}:${a}/editions/${editions}`);
  const rows = Array.isArray(j.data) ? j.data : [];
  const byEdition = (id) => rows.find((r) => r?.edition?.identifier === id) ?? null;
  const tafsirRow = byEdition(TAFSIR_EDITION) ?? rows[0] ?? null;
  const translationRow = ed ? byEdition(ed) : null;
  const insight = {
    surah: s, ayah: a, lang,
    tafsir: String(tafsirRow?.text ?? '').trim(),
    tafsirEdition: tafsirRow?.edition?.identifier ?? TAFSIR_EDITION,
    tafsirEditionName: tafsirRow?.edition?.name ?? tafsirRow?.edition?.englishName ?? '',
    translation: String(translationRow?.text ?? '').trim(),
    translationEdition: translationRow?.edition?.identifier ?? ed ?? '',
    translationEditionName: translationRow?.edition?.englishName ?? translationRow?.edition?.name ?? '',
    translationAvailable: Boolean(ed && translationRow?.text),
  };
  if (!insight.tafsir) throw new Error('no-tafsir');
  stored[key] = insight;
  writeDisposableCache(localStorage, INSIGHT_STORE, stored, 60);
  return insight;
}

// Verse-synced recitation: per-ayah audio files from the AlQuran Cloud CDN,
// addressed by the global ayah number (1-6236), so the player always knows
// exactly which ayah is sounding — no invented timings. Only editions with
// complete per-ayah files are offered for synced playback; the 174-reciter
// MP3Quran library is whole-surah files with no ayah timings.
export const SYNC_RECITERS = [
  { id: 'ar.alafasy', name: 'مشاري راشد العفاسي', nameEn: 'Mishari Rashid al-Afasy' },
  { id: 'ar.husary', name: 'محمود خليل الحصري', nameEn: 'Mahmoud Khalil al-Husary' },
  { id: 'ar.minshawi', name: 'محمد صديق المنشاوي', nameEn: 'Mohamed Siddiq al-Minshawi' },
];
export const ayahAudioUrl = (edition, globalNumber) =>
  `https://cdn.islamic.network/quran/audio/128/${edition}/${globalNumber}.mp3`;

// Juz' and Madinah-mushaf page starts ([surah, ayah] of the first
// ayah on the page / in the juz'), taken from the Complex's own
// data above (first ayah carrying each page/jozz value; generated
// and printed by scripts/build-madinah-mushaf.mjs): 30 ajza',
// 604 pages. Embedded so index navigation works offline; page/juz
// of a loaded ayah still come from the ayah data itself. Note: a
// few starts differ from AlQuran Cloud's meta (e.g. juz' 4 begins
// 3:92, juz' 20 begins 27:60) — the Complex's data governs here.
export const JUZ_STARTS = [
  [1,1],[2,142],[2,253],[3,92],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,94],[11,6],
  [12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,60],[29,45],[33,31],[36,21],[39,32],
  [41,47],[46,1],[51,31],[58,1],[67,1],[78,1],
];
export const PAGE_STARTS = [
  [1,1],[2,1],[2,6],[2,17],[2,25],[2,30],[2,38],[2,49],[2,58],[2,62],[2,70],[2,77],
  [2,84],[2,89],[2,94],[2,102],[2,106],[2,113],[2,120],[2,127],[2,135],[2,142],[2,146],[2,154],
  [2,164],[2,170],[2,177],[2,182],[2,187],[2,191],[2,197],[2,203],[2,211],[2,216],[2,220],[2,225],
  [2,231],[2,234],[2,238],[2,246],[2,249],[2,253],[2,257],[2,260],[2,265],[2,270],[2,275],[2,282],
  [2,283],[3,1],[3,10],[3,16],[3,23],[3,30],[3,38],[3,46],[3,53],[3,62],[3,71],[3,78],
  [3,84],[3,92],[3,101],[3,109],[3,116],[3,122],[3,133],[3,141],[3,149],[3,154],[3,158],[3,166],
  [3,174],[3,181],[3,187],[3,195],[4,1],[4,7],[4,12],[4,15],[4,20],[4,24],[4,27],[4,34],
  [4,38],[4,45],[4,52],[4,60],[4,66],[4,75],[4,80],[4,87],[4,92],[4,95],[4,102],[4,106],
  [4,114],[4,122],[4,128],[4,135],[4,141],[4,148],[4,155],[4,163],[4,171],[4,176],[5,3],[5,6],
  [5,10],[5,14],[5,18],[5,24],[5,32],[5,37],[5,42],[5,46],[5,51],[5,58],[5,65],[5,71],
  [5,78],[5,84],[5,91],[5,96],[5,104],[5,109],[5,114],[6,1],[6,9],[6,19],[6,28],[6,36],
  [6,45],[6,53],[6,60],[6,69],[6,74],[6,82],[6,91],[6,95],[6,102],[6,111],[6,119],[6,125],
  [6,131],[6,138],[6,143],[6,147],[6,152],[6,158],[7,1],[7,12],[7,23],[7,31],[7,38],[7,44],
  [7,52],[7,58],[7,68],[7,74],[7,82],[7,88],[7,96],[7,105],[7,121],[7,131],[7,138],[7,144],
  [7,150],[7,156],[7,160],[7,164],[7,171],[7,179],[7,188],[7,196],[8,1],[8,9],[8,17],[8,26],
  [8,34],[8,41],[8,46],[8,53],[8,62],[8,70],[9,1],[9,7],[9,14],[9,21],[9,27],[9,32],
  [9,37],[9,41],[9,48],[9,55],[9,62],[9,69],[9,73],[9,80],[9,87],[9,94],[9,100],[9,107],
  [9,112],[9,118],[9,123],[10,1],[10,7],[10,15],[10,21],[10,26],[10,34],[10,43],[10,54],[10,62],
  [10,71],[10,79],[10,89],[10,98],[10,107],[11,6],[11,13],[11,20],[11,29],[11,38],[11,46],[11,54],
  [11,63],[11,72],[11,82],[11,89],[11,98],[11,109],[11,118],[12,5],[12,15],[12,23],[12,31],[12,38],
  [12,44],[12,53],[12,64],[12,70],[12,79],[12,87],[12,96],[12,104],[13,1],[13,6],[13,14],[13,19],
  [13,29],[13,35],[13,43],[14,6],[14,11],[14,19],[14,25],[14,34],[14,43],[15,1],[15,16],[15,32],
  [15,52],[15,71],[15,91],[16,7],[16,15],[16,27],[16,35],[16,43],[16,55],[16,65],[16,73],[16,80],
  [16,88],[16,94],[16,103],[16,111],[16,119],[17,1],[17,8],[17,18],[17,28],[17,39],[17,50],[17,59],
  [17,67],[17,76],[17,87],[17,97],[17,105],[18,5],[18,16],[18,21],[18,28],[18,35],[18,46],[18,54],
  [18,62],[18,75],[18,84],[18,98],[19,1],[19,12],[19,26],[19,39],[19,52],[19,65],[19,77],[19,96],
  [20,13],[20,38],[20,52],[20,65],[20,77],[20,88],[20,99],[20,114],[20,126],[21,1],[21,11],[21,25],
  [21,36],[21,45],[21,58],[21,73],[21,82],[21,91],[21,102],[22,1],[22,6],[22,16],[22,24],[22,31],
  [22,39],[22,47],[22,56],[22,65],[22,73],[23,1],[23,18],[23,28],[23,43],[23,60],[23,75],[23,90],
  [23,105],[24,1],[24,11],[24,21],[24,28],[24,32],[24,37],[24,44],[24,54],[24,59],[24,62],[25,3],
  [25,12],[25,21],[25,33],[25,44],[25,56],[25,68],[26,1],[26,20],[26,40],[26,61],[26,84],[26,112],
  [26,137],[26,160],[26,184],[26,207],[27,1],[27,14],[27,23],[27,36],[27,45],[27,56],[27,64],[27,77],
  [27,89],[28,6],[28,14],[28,22],[28,29],[28,36],[28,44],[28,51],[28,60],[28,71],[28,78],[28,85],
  [29,7],[29,15],[29,24],[29,31],[29,39],[29,46],[29,53],[29,64],[30,6],[30,16],[30,25],[30,33],
  [30,42],[30,51],[31,1],[31,12],[31,20],[31,29],[32,1],[32,12],[32,21],[33,1],[33,7],[33,16],
  [33,23],[33,31],[33,36],[33,44],[33,51],[33,55],[33,63],[34,1],[34,8],[34,15],[34,23],[34,32],
  [34,40],[34,49],[35,4],[35,12],[35,19],[35,31],[35,39],[35,45],[36,13],[36,28],[36,41],[36,55],
  [36,71],[37,1],[37,25],[37,52],[37,77],[37,103],[37,127],[37,154],[38,1],[38,17],[38,27],[38,43],
  [38,62],[38,84],[39,6],[39,11],[39,22],[39,32],[39,41],[39,48],[39,57],[39,68],[39,75],[40,8],
  [40,17],[40,26],[40,34],[40,41],[40,50],[40,59],[40,67],[40,78],[41,1],[41,12],[41,21],[41,30],
  [41,39],[41,47],[42,1],[42,11],[42,16],[42,23],[42,32],[42,45],[42,52],[43,11],[43,23],[43,34],
  [43,48],[43,61],[43,74],[44,1],[44,19],[44,40],[45,1],[45,14],[45,23],[45,33],[46,6],[46,15],
  [46,21],[46,29],[47,1],[47,12],[47,20],[47,30],[48,1],[48,10],[48,16],[48,24],[48,29],[49,5],
  [49,12],[50,1],[50,16],[50,36],[51,7],[51,31],[51,52],[52,15],[52,32],[53,1],[53,27],[53,45],
  [54,7],[54,28],[54,50],[55,19],[55,42],[55,70],[56,17],[56,51],[56,77],[57,4],[57,12],[57,19],
  [57,25],[58,1],[58,7],[58,12],[58,22],[59,4],[59,10],[59,17],[60,1],[60,6],[60,12],[61,6],
  [62,1],[62,9],[63,5],[64,1],[64,10],[65,1],[65,6],[66,1],[66,8],[67,1],[67,13],[67,27],
  [68,17],[68,43],[69,9],[69,36],[70,11],[70,41],[71,11],[72,1],[72,14],[73,1],[73,20],[74,19],
  [74,48],[75,20],[76,6],[76,26],[77,20],[78,1],[78,31],[79,17],[80,1],[80,41],[82,1],[83,5],
  [83,34],[84,25],[86,1],[87,11],[88,23],[89,23],[90,19],[92,10],[94,3],[96,13],[98,6],[100,6],
  [103,1],[106,1],[109,1],[112,1],
];
