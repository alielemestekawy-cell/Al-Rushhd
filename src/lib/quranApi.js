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
// Meaning translations come from QuranEnc.com (one approved
// translation per non-Arabic language, lib/quranEnc.js, loaded
// lazily so its catalogue stays out of the initial bundle);
// Tafsir al-Muyassar and the verse-synced recitation audio still
// come from AlQuran Cloud; the 174-reciter library streams from MP3Quran URLs in
// data/quran.js. When the user downloaded the offline Qur'an pack
// (lib/offline.js), surahs are read from IndexedDB first.
import { readDisposableCache, writeDisposableCache } from './storage.js';
const mushafSurahUrl = (n) => `/quran/kfgqpc-hafs-v30/surah-${String(n).padStart(3, '0')}.json`;
const loadQuranEnc = () => import('./quranEnc.js');
export async function translationMetaFor(lang) {
  const m = await loadQuranEnc();
  return m.translationFor(lang);
}
const cache = new Map();
async function getJson(url) {
  if (cache.has(url)) return cache.get(url);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  cache.set(url, j);
  return j;
}
const SURAH_STORE = 'al-rushd-surahs-v5'; // v5: QuranEnc meaning translations (v4 held AlQuran Cloud translations)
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
    .then((m) => m.readQuranPackSurah(number, lang))
    .catch(() => null);
  if (packed) return packed;
  const key = number + ':' + lang;
  const stored = readSurahCache();
  if (Array.isArray(stored[key]) && stored[key].length) return stored[key];
  const enc = await loadQuranEnc().catch(() => null);
  const meta = enc?.translationFor(lang) ?? null;
  // Arabic text is local and official; only the meaning translation
  // is fetched (QuranEnc, this surah only), and its failure must not
  // blank the mushaf — the ayahs still show, with no translation.
  const [ayahs, translation] = await Promise.all([
    fetchLocalSurah(number),
    meta
      ? getJson(enc.quranEncSurahUrl(meta.key, number))
        .then((j) => (j.result ?? []).map(enc.quranEncRow))
        .catch(() => [])
      : Promise.resolve([]),
  ]);
  ayahs.forEach((a, i) => {
    const row = translation.find((r) => r.ayah === a.n) ?? translation[i];
    a.translation = row?.translation ?? '';
    a.translationFootnotes = row?.footnotes ?? '';
  });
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
// Nothing typed is sent anywhere for an Arabic search.
export const stripQuranMarks = (s) => String(s ?? '')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08F2\u0640]/g, '')
  .replace(/\s+/g, ' ')
  .trim();
// Fold spellings people type to the Complex's imla'i spelling:
// «السماوات» (with the alef people write) must find «السموات»
// (2:255), «الرحمان» must find «الرحمن», ة/ه and ى/ي likewise.
// Only the search copy is folded — verse text is never touched.
export const foldArabicSearch = (s) => stripQuranMarks(s)
  .replace(/[إأآٱىة]/g, (c) => (c === 'ى' ? 'ي' : c === 'ة' ? 'ه' : 'ا'))
  .replace(/سماوات|رحمان/g, (w) => (w === 'سماوات' ? 'سموات' : 'رحمن'));
const arabicSearchCandidates = (query) => {
  const base = stripQuranMarks(query);
  return [...new Set([base, foldArabicSearch(query)].filter(Boolean))];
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
        if (!foldArabicSearch(text).includes(foldArabicSearch(candidate))) return;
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
    // Arabic results are the original text, not a QuranEnc
    // translation, so they carry no translation attribution.
    return { ...searchArabicIndex(index, query, scope), translationMeta: null };
  }
  // Non-Arabic queries search the QuranEnc meaning translation of
  // the interface language on-device (lazy catalogue module).
  const enc = await loadQuranEnc();
  return enc.searchQuranEncVerses(query, lang, scope, getJson, cache);
}
export const reciterSurahUrl = (reciter, surah) =>
  `${reciter.server}${String(surah).padStart(3, '0')}.mp3`;

// Ayah tap ("لمسة آية", fifth P0): Tafsir al-Muyassar (edition
// ar.muyassar from AlQuran Cloud, Arabic-only in that source) plus
// the meaning translation in the interface language from QuranEnc
// (all 14 non-Arabic languages, Filipino and Nepali included),
// shown with its title, publisher, version and QuranEnc.com source
// under QuranEnc's republishing terms. Only the tapped ayah is
// fetched; results are cached on the device (latest 60) so
// re-tapping works offline.
export const TAFSIR_EDITION = 'ar.muyassar';
const INSIGHT_STORE = 'al-rushd-ayah-insights-v2'; // v2: QuranEnc translations
function readInsightCache() { return readDisposableCache(localStorage, INSIGHT_STORE); }
export async function fetchAyahInsight(surah, ayah, lang) {
  const s = Math.min(114, Math.max(1, Number(surah) || 0));
  const a = Math.max(1, Number(ayah) || 0);
  if (!s || !a) throw new Error('bad-ayah');
  const key = `${s}:${a}:${lang}`;
  const stored = readInsightCache();
  if (stored[key]?.tafsir) return stored[key];
  const enc = await loadQuranEnc().catch(() => null);
  const meta = enc?.translationFor(lang) ?? null;
  const [j, translationRow] = await Promise.all([
    getJson(`https://api.alquran.cloud/v1/ayah/${s}:${a}/editions/${TAFSIR_EDITION}`),
    meta
      ? getJson(enc.quranEncAyahUrl(meta.key, s, a))
        .then((r) => enc.quranEncRow(r.result))
        .catch(() => null)
      : Promise.resolve(null),
  ]);
  const rows = Array.isArray(j.data) ? j.data : [];
  const tafsirRow = rows.find((r) => r?.edition?.identifier === TAFSIR_EDITION) ?? rows[0] ?? null;
  const insight = {
    surah: s, ayah: a, lang,
    tafsir: String(tafsirRow?.text ?? '').trim(),
    tafsirEdition: tafsirRow?.edition?.identifier ?? TAFSIR_EDITION,
    tafsirEditionName: tafsirRow?.edition?.name ?? tafsirRow?.edition?.englishName ?? '',
    translation: translationRow?.translation ?? '',
    translationFootnotes: translationRow?.footnotes ?? '',
    translationEdition: meta?.key ?? '',
    translationEditionName: meta?.title ?? '',
    translationPublisher: meta?.publisher ?? '',
    translationVersion: meta?.version ?? '',
    translationAvailable: Boolean(meta && translationRow?.translation),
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
export const AYAH_COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
export const PAGE_STARTS = (() => {
  // One char per page: (global ayah of the page start) minus the
  // previous page's, plus 34. Decodes to exactly the array
  // scripts/build-madinah-mushaf.mjs prints (deep-equalled against
  // the KFGQPC data in tests/madinah-mushaf.test.mjs); packed only
  // to keep the initial bundle within its gzip budget.
  const packed =
    "#)'-*'*-+&*))''*&)))*)&*,()''&((*'&'(%&*%&&%''')#&+())**)++)(*+*)(-**'&**)(*(('%'&%)&))*(+')'%)&**()" +
    "())**'%%&&&(*''&'))()()'*'')*,+*+*)+'*+&)+*(()'&'(*--*)(*(,(*(*+2,)(((&&)*+*-**+*)')+*(())(''&))))&)" +
    "))()'(')(*('*+-*+*,++*))++**++,)+-+,,**)(+-(+*+**'*',(*('*(++,126561*.**.,*)*(+**,),,--+*+-,*--'))-*" +
    "*/+0/-0///.51;0/.--1.,,0-+/1++--',*)**++*(3,131110,,)&'),'%'++.-..,5679>;9:97/+/+-*/.,**))*)+-)),*+)" +
    "*))--,+*++,-*+(-+,(+)*'*)&*-))*+*++*).*(/1/02/:=;<:=?2,258,'-,+)+-)*++*)++*-*-+++**,')+/)..-0//2476/" +
    "+,,+(*)-*,++(*''))162:7934<4:78:9>;D<9*)('(',&()*'()+*))++'))'.06<4==@04/155?><6;A@<@JA9?=9=A<<<;<32" +
    ";300";
  const starts = [];
  let global = 0;
  for (const ch of packed) {
    global += ch.charCodeAt(0) - 34;
    let rest = global;
    let surah = 1;
    while (rest > AYAH_COUNTS[surah - 1]) { rest -= AYAH_COUNTS[surah - 1]; surah += 1; }
    starts.push([surah, rest]);
  }
  return starts;
})();
