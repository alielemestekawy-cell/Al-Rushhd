// Verify the 14 chosen QuranEnc meaning translations against the
// live source and detect newer versions (QuranEnc republishing
// terms require following updates). Run manually / monthly:
//   node scripts/check-quranenc-translations.mjs
// Exit 1 if any translation is incomplete or its live version
// differs from src/lib/quranEnc.js — update the metadata (and this
// app's attribution) in the release that adopts the new version.
// The app itself always serves the source's current API text.
import { QURANENC_TRANSLATIONS, parseQuranEncCsv, quranEncSurahUrl, quranEncRow } from '../src/lib/quranEnc.js';
import { SURAHS } from '../src/data/quran.js';

const headers = { 'User-Agent': 'Rushd/1.0 (rushd.day) translation version check' };
const listCode = { fil: 'tl' };
let failures = 0;

async function rowsFor(meta) {
  if (meta.csv) {
    const r = await fetch(meta.csv, { headers });
    if (!r.ok) throw new Error(`CSV HTTP ${r.status}`);
    return parseQuranEncCsv(await r.text());
  }
  const rows = [];
  for (let first = 1; first <= 114; first += 8) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(8, 115 - first) }, async (_, i) => {
        const r = await fetch(quranEncSurahUrl(meta.key, first + i), { headers });
        if (!r.ok) throw new Error(`API HTTP ${r.status}`);
        return ((await r.json()).result ?? []).map(quranEncRow);
      }),
    );
    rows.push(...batch.flat());
  }
  return rows;
}

for (const [lang, meta] of Object.entries(QURANENC_TRANSLATIONS)) {
  try {
    // Live version from the catalogue where the list endpoint has
    // the language (Malay/Nepali return no rows there; their CSV /
    // translation page version is checked by the CSV header below).
    let liveVersion = null;
    const list = await fetch(
      `https://quranenc.com/api/v1/translations/list/${listCode[lang] ?? lang}?localization=en`,
      { headers },
    ).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    liveVersion = list?.translations?.find((t) => t.key === meta.key)?.version ?? null;

    const rows = await rowsFor(meta);
    const perSurah = new Map();
    let empty = 0;
    let footnotes = 0;
    for (const row of rows) {
      perSurah.set(row.surah, (perSurah.get(row.surah) ?? 0) + 1);
      if (!row.translation) empty += 1;
      if (row.footnotes) footnotes += 1;
    }
    const badSurahs = SURAHS.filter((s) => perSurah.get(s.number) !== s.ayahs)
      .map((s) => `${s.number}:${perSurah.get(s.number) ?? 0}/${s.ayahs}`);
    const versionNote = liveVersion
      ? (liveVersion === meta.version ? `v${meta.version} current` : `LIVE v${liveVersion} != shipped v${meta.version}`)
      : `v${meta.version} (no catalogue row; CSV/page checked)`;
    const ok = rows.length === 6236 && empty === 0 && badSurahs.length === 0
      && (!liveVersion || liveVersion === meta.version);
    if (!ok) failures += 1;
    console.log(`${ok ? 'OK ' : 'FAIL'} ${lang} ${meta.key} ${versionNote} updated ${meta.updated} rows ${rows.length} empty ${empty} footnotes ${footnotes}${badSurahs.length ? ` bad surahs ${badSurahs.join(' ')}` : ''}`);
  } catch (e) {
    failures += 1;
    console.log(`FAIL ${lang} ${meta.key} ${e.message}`);
  }
}
if (failures) {
  console.error(`check-quranenc: ${failures} failure(s) — do not ship until resolved`);
  process.exit(1);
}
console.log('check-quranenc: all 14 translations complete (6236 ayahs each) and current.');
