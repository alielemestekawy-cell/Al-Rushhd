// Qur'an meaning translations from QuranEnc.com (Ali, 2026-12-30).
//
// One approved translation per non-Arabic interface language, chosen
// from QuranEnc's catalogue (Rowwad/Noor/institutional editions where
// available) and verified complete at 6,236 ayahs on 2026-12-30 by
// scripts/check-quranenc-translations.mjs — rerun that script to
// detect a newer version; the live API text below is always the
// source's current text, and the version label here must be updated
// in the same release that adopts a new version.
//
// QuranEnc republishing terms, honoured here: no modification,
// addition or deletion of the translation (footnotes are shown with
// it), the publisher and QuranEnc.com are named with the version
// number in the mushaf, the ayah tap and the Trust page, updates are
// followed from the source, and the app carries no advertisements.
// The Arabic text remains the original; these are translations of
// the meanings, never machine-translated in this app.
//
// IslamHouse written permission (2026-12-31, free of charge) and its
// conditions, implemented here: wherever a translation itself is
// shown — mushaf, ayah tap, verse search (mushaf panel and global
// search), the offline pack, and a bookmark snippet saved from
// search results — the translation's name and version are shown
// with «المصدر: QuranEnc.com» (the source label in the interface
// language). The translation texts are NOT under this project's
// MIT licence and no QuranEnc data files are committed to the
// repository: this catalogue holds metadata only (key, title,
// publisher, version, source URLs), and the texts are fetched from
// QuranEnc's own API/CSV endpoints at runtime (or, for the offline
// pack, downloaded by the user onto their own device). See NOTICE.
export const QURANENC_TRANSLATIONS = {
  en: { key: 'english_rwwad', title: 'English Translation - Rowwad Translation Center', publisher: 'Rowwad Translation Center', version: '1.0.22', updated: '2026-12-09', csv: 'https://quranenc.com/downloads/csv/english_rwwad_v1.0.22-csv.1.csv' },
  ur: { key: 'urdu_junagarhi', title: 'Urdu Translation - Muhammad Junagarhi', publisher: 'Muhammad Ibrahim Junagarhi, developed under the supervision of the Rowwad Translation Center', version: '1.1.3', updated: '2025-08-13', csv: 'https://quranenc.com/downloads/csv/urdu_junagarhi_v1.1.3-csv.1.csv' },
  bn: { key: 'bengali_rwwad', title: 'Bengali Translation - Rowwad Translation Center', publisher: 'Rowwad Translation Center', version: '1.1.4', updated: '2026-11-23', csv: 'https://quranenc.com/downloads/csv/bengali_rwwad_v1.1.4-csv.1.csv' },
  ml: { key: 'malayalam_kunhi', title: 'Malayalam Translation - Abdul Hamid Haidar and Kunhi Muhammad', publisher: 'Abdul Hamid Haidar Al-Madani and Kunhi Muhammad', version: '1.0.3', updated: '2021-05-29', csv: 'https://quranenc.com/downloads/csv/malayalam_kunhi_v1.0.3-csv.1.csv' },
  hi: { key: 'hindi_omari', title: 'Hindi Translation - Azizul Haq Al-Omari', publisher: 'Azizul Haq Al-Omari', version: '1.1.5', updated: '2025-08-05', csv: 'https://quranenc.com/downloads/csv/hindi_omari_v1.1.5-csv.1.csv' },
  fil: { key: 'tagalog_rwwad', title: 'Filipino Translation (Tagalog) - Rowwad Translation Center', publisher: 'Rowwad Translation Center', version: '1.1.4', updated: '2025-02-04', csv: 'https://quranenc.com/downloads/csv/tagalog_rwwad_v1.1.4-csv.1.csv' },
  fr: { key: 'french_montada', title: 'French translation - Noor International Center', publisher: 'Dr. Nabil Rudwan, issued by Noor International Center', version: '1.0.0', updated: '2025-06-24', csv: 'https://quranenc.com/downloads/csv/french_montada_v1.0.0-csv.1.csv' },
  es: { key: 'spanish_montada_eu', title: 'Spanish Translation - Noor International Center', publisher: 'Noor International Center', version: '1.0.1', updated: '2025-06-25', csv: 'https://quranenc.com/downloads/csv/spanish_montada_eu_v1.0.1-csv.1.csv' },
  tr: { key: 'turkish_rwwad', title: 'Turkish Translation - Rowwad Translation Center', publisher: 'Rowwad Translation Center', version: '1.0.4', updated: '2025-09-28', csv: 'https://quranenc.com/downloads/csv/turkish_rwwad_v1.0.4-csv.1.csv' },
  fa: { key: 'persian_ih', title: 'Persian Translation - Rowwad Translation Center', publisher: 'Rowwad Translation Center', version: '1.1.3', updated: '2026-02-23', csv: 'https://quranenc.com/downloads/csv/persian_ih_v1.1.3-csv.1.csv' },
  id: { key: 'indonesian_affairs', title: 'Indonesian Translation - Ministry of Religious Affairs', publisher: 'Indonesian Ministry of Religious Affairs, developed under the supervision of the Rowwad Translation Center', version: '1.0.1', updated: '2025-06-23', csv: 'https://quranenc.com/downloads/csv/indonesian_affairs_v1.0.1-csv.1.csv' },
  // QuranEnc's list endpoint returns no Malay/Nepali rows for the
  // ms/ne codes, so title/version/date are from each translation's
  // own QuranEnc page and its CSV header (checked 2026-12-30). No
  // Malay CSV download exists at the usual address, so whole-Qur'an
  // search/offline for Malay use the per-surah API instead.
  ms: { key: 'malay_basumayyah', title: 'Malay Translation - Abdullah Basumayyah', publisher: 'Abdullah Basumayyah', version: '1.0.2', updated: '2026-12-24', csv: null },
  sw: { key: 'swahili_rwwad', title: 'Swahili Translation - Rowad Translation Center', publisher: 'Islamic Content Service Association in Languages', version: '1.0.6', updated: '2026-12-09', csv: 'https://quranenc.com/downloads/csv/swahili_rwwad_v1.0.6-csv.1.csv' },
  ne: { key: 'nepali_central', title: 'Nepali Translation - Ahlul-Hadith Association', publisher: 'Central Association of Ahlul-Hadith in Nepal', version: '1.0.4', updated: '2026-12-14', csv: 'https://quranenc.com/downloads/csv/nepali_central_v1.0.4-csv.1.csv' },
};

export const translationFor = (lang) => QURANENC_TRANSLATIONS[lang] ?? null;
// The attribution line shown wherever the translation itself appears
// (IslamHouse written permission, 2026-12-31): source, translation
// name, publisher and version — never the Trust page alone.
export const quranEncAttribution = (meta) => (meta
  ? `QuranEnc.com — ${meta.title} · ${meta.publisher} · v${meta.version}`
  : '');
export const quranEncSurahUrl = (key, surah) =>
  `https://quranenc.com/api/v1/translation/sura/${key}/${surah}`;
export const quranEncAyahUrl = (key, surah, ayah) =>
  `https://quranenc.com/api/v1/translation/aya/${key}/${surah}/${ayah}`;

// Normalise one QuranEnc API result row without touching its text:
// translation and footnotes are carried exactly as served (only
// surrounding whitespace is trimmed for display).
export const quranEncRow = (row) => ({
  surah: Number(row?.sura) || 0,
  ayah: Number(row?.aya) || 0,
  translation: String(row?.translation ?? '').trim(),
  footnotes: String(row?.footnotes ?? '').trim(),
});

// Parse a QuranEnc CSV download (info header row, then
// id,sura,aya,translation,footnotes). Quoted fields may contain
// commas, quotes and newlines; nothing is altered.
export function parseQuranEncCsv(text) {
  const rows = [];
  let field = '';
  let record = [];
  let quoted = false;
  const src = String(text ?? '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i += 1; } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { record.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      record.push(field); field = '';
      if (record.some((v) => v.trim())) rows.push(record);
      record = [];
    } else field += ch;
  }
  if (field || record.length) { record.push(field); if (record.some((v) => v.trim())) rows.push(record); }
  return rows
    .filter((r) => /^\d+$/.test(String(r[0]).trim()) && /^\d+$/.test(String(r[1]).trim()))
    .map((r) => ({
      surah: Number(r[1]),
      ayah: Number(r[2]),
      translation: String(r[3] ?? '').trim(),
      footnotes: String(r[4] ?? '').trim(),
    }));
}

// Pure meaning-translation search over parsed rows, exported so
// tests can prove it without a network. Case-insensitive substring
// over translation + footnotes; first 50 shown, total counted.
export function searchTranslationRows(rows, query, scope = 'all', names = []) {
  const needle = String(query ?? '').trim().toLowerCase();
  if (!needle) return { total: 0, queryUsed: '', results: [] };
  const only = scope === 'all' ? 0 : Math.min(114, Math.max(1, Number(scope) || 0));
  const results = [];
  let total = 0;
  for (const row of rows ?? []) {
    if (only && row.surah !== only) continue;
    if (!`${row.translation} ${row.footnotes}`.toLowerCase().includes(needle)) continue;
    total += 1;
    if (results.length < 50) {
      results.push({
        surah: row.surah,
        surahName: names[row.surah - 1]?.[0] ?? '',
        ayah: row.ayah,
        text: row.translation,
      });
    }
  }
  return { total, queryUsed: String(query).trim(), results };
}

// Whole-translation / single-surah meaning search, loaded lazily
// with this catalogue so the initial bundle stays within budget.
// `getJson` and `cache` are the caller's, so repeated searches
// reuse the downloaded CSV. Nothing typed is sent anywhere.
export async function searchQuranEncVerses(query, lang, scope, getJson, cache) {
  const candidate = String(query).trim();
  const meta = translationFor(lang) ?? translationFor('en');
  // Results are translation text, so they carry their attribution
  // metadata with them (name/version/source shown beside results).
  if (!candidate) return { total: 0, queryUsed: '', results: [], translationMeta: meta };
  const index = await getJson('/quran/kfgqpc-hafs-v30/search-ar.json').catch(() => null);
  const names = index?.names ?? [];
  let rows;
  if (scope !== 'all') {
    const n = Math.min(114, Math.max(1, Number(scope) || 0));
    const j = await getJson(quranEncSurahUrl(meta.key, n));
    rows = (j.result ?? []).map(quranEncRow);
  } else if (meta.csv) {
    if (!cache.has(meta.csv)) {
      const r = await fetch(meta.csv);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      cache.set(meta.csv, parseQuranEncCsv(await r.text()));
    }
    rows = cache.get(meta.csv);
  } else {
    // Malay has no CSV download; its 114 surahs come from the API.
    rows = [];
    for (let first = 1; first <= 114; first += 8) {
      const batch = await Promise.all(
        Array.from({ length: Math.min(8, 115 - first) }, (_, i) =>
          getJson(quranEncSurahUrl(meta.key, first + i))
            .then((j) => (j.result ?? []).map(quranEncRow))),
      );
      rows.push(...batch.flat());
    }
  }
  return { ...searchTranslationRows(rows, candidate, scope, names), translationMeta: meta };
}
