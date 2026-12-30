// QuranEnc meaning translations (2026-12-30): one approved
// translation for each of the 14 non-Arabic languages, Filipino and
// Nepali included, shown unmodified with footnotes, title,
// publisher, version and QuranEnc.com source. Completeness against
// the live source is verified by
// scripts/check-quranenc-translations.mjs (6236 ayahs each).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const LANGS = ['en', 'ur', 'bn', 'ml', 'hi', 'fil', 'fr', 'es', 'tr', 'fa', 'id', 'ms', 'sw', 'ne'];

test('all 14 non-Arabic languages have a documented QuranEnc translation', async () => {
  const { QURANENC_TRANSLATIONS, translationFor } = await import('../src/lib/quranEnc.js');
  assert.deepEqual(Object.keys(QURANENC_TRANSLATIONS).sort(), [...LANGS].sort());
  for (const lang of LANGS) {
    const meta = translationFor(lang);
    assert.ok(meta.key && meta.title && meta.publisher, `${lang} attribution`);
    assert.match(meta.version, /^\d+\.\d+\.\d+$/, `${lang} version`);
    assert.match(meta.updated, /^\d{4}-\d{2}-\d{2}$/, `${lang} updated date`);
  }
  assert.equal(translationFor('ar'), null, 'Arabic is the original, no meaning translation');
  assert.equal(translationFor('fil').key, 'tagalog_rwwad');
  assert.equal(translationFor('ne').key, 'nepali_central');
});

test('meaning translations no longer come from AlQuran Cloud editions', () => {
  const api = read('src/lib/quranApi.js');
  const offline = read('src/lib/offline.js');
  for (const edition of ['en.sahih', 'ur.jalandhry', 'bn.bengali', 'ml.abdulhameed',
    'hi.farooq', 'fr.hamidullah', 'es.cortes', 'tr.diyanet', 'fa.ayati',
    'id.indonesian', 'ms.basmeih', 'sw.barwani']) {
    assert.ok(!api.includes(edition) && !offline.includes(edition),
      `${edition} must not return as a meaning translation`);
  }
  assert.match(api, /quranEncSurahUrl/);
  assert.match(api, /quranEncAyahUrl/);
  assert.match(offline, /quranEncSurahUrl/);
  assert.match(api, /al-rushd-surahs-v5/);
  assert.match(api, /al-rushd-ayah-insights-v2/);
  assert.match(offline, /quran-pack-v3/);
  // Tafsir al-Muyassar and synced recitation intentionally remain.
  assert.match(api, /ar\.muyassar/);
  assert.match(api, /cdn\.islamic\.network/);
});

test('attribution and footnotes render in mushaf and ayah tap', () => {
  const app = read('src/App.jsx');
  assert.match(app, /translationMeta\.title/);
  assert.match(app, /translationMeta\.publisher/);
  assert.match(app, /translationMeta\.version/);
  assert.match(app, /QuranEnc\.com — \$\{translationMeta\.title\}/);
  assert.match(app, /translationFootnotes/);
  assert.match(app, /dir=\{dirOf\(lang\)\}/);
  assert.ok(existsSync(new URL('../scripts/check-quranenc-translations.mjs', import.meta.url)),
    'update-check script must ship');
});

test('QuranEnc CSV parsing and translation search are exact', async () => {
  const { parseQuranEncCsv, searchTranslationRows } = await import('../src/lib/quranEnc.js');
  const csv = '"Translation Info:\n# Source: https://quranenc.com",,,,\n'
    + 'id,sura,aya,translation,footnotes\n'
    + '1,1,1,"In the name of Allah, the Most Merciful.",""\n'
    + '262,2,255,"Allah — there is no deity except Him, the Ever-Living[1].","[1] A note, with ""quotes""\nand a newline."\n';
  const rows = parseQuranEncCsv(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[1].surah, 2);
  assert.equal(rows[1].ayah, 255);
  assert.match(rows[1].footnotes, /"quotes"/);
  const found = searchTranslationRows(rows, 'ever-living', 'all', [['الفاتحة'], ['البقرة']]);
  assert.equal(found.total, 1);
  assert.equal(found.results[0].ayah, 255);
  assert.equal(searchTranslationRows(rows, 'merciful', 2).total, 0);
});

test('Arabic search folds السماوات to السموات and finds 2:255', async () => {
  const { searchArabicIndex, foldArabicSearch } = await import('../src/lib/quranApi.js');
  const index = JSON.parse(read('public/quran/kfgqpc-hafs-v30/search-ar.json'));
  const found = searchArabicIndex(index, 'وسع كرسيه السماوات', 'all');
  assert.ok(found.total >= 1, 'السماوات spelling must match');
  assert.equal(found.results[0].surah, 2);
  assert.equal(found.results[0].ayah, 255);
  assert.equal(foldArabicSearch('السماوات'), 'السموات');
  assert.equal(foldArabicSearch('الرحمان'), 'الرحمن');
  // Verse text itself is untouched by the fold.
  assert.match(index.emlaey[1][254], /وسع كرسيه السموات والأرض/);
});

test('trust page names QuranEnc in all 15 languages', async () => {
  const { TRUST } = await import('../src/data/trust.js');
  for (const [code, page] of Object.entries(TRUST)) {
    assert.match(page.sections[0][1], /QuranEnc\.com/, `trust.${code} must name QuranEnc`);
  }
});
