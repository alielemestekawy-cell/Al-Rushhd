// Regenerate Rushd's local Madinah-mushaf data from the OFFICIAL
// King Fahd Glorious Quran Printing Complex (KFGQPC) developer
// package — and from nothing else.
//
// Source (downloaded 2026-12-30 from the Complex's own site):
//   https://qurancomplex.gov.sa/quran-developer-platform
//   «الخط الحاسوبي يونيكود (رواية حفص)» version 3.0
//   https://qurancomplex.gov.sa/files/quran-data-hafs-3.0.zip
//   Official SHA-256 published on that page:
//   6D4B6B2B6A290BDA1D8E3179BC6AAB7D49F6FAEDD3F2D31F7D589D5E6E99F8F4
//   (verified byte-for-byte against the downloaded zip before use)
//
// Usage:
//   1. Download the zip above from qurancomplex.gov.sa and check its
//      SHA-256 against the value published on the platform page.
//   2. Unzip it, then run:
//        node scripts/build-madinah-mushaf.mjs <extracted-dir>
//      where <extracted-dir> contains kfgqpc_hafs_v30/.
//
// What it writes (ayah strings copied EXACTLY, never edited — the
// font licence forbids modifying the font, and the text is not ours
// to alter; only the container shape changes so the app can lazy-load
// one surah at a time instead of the whole 3.6 MB official JSON):
//   public/quran/kfgqpc-hafs-v30/surah-001.json … surah-114.json
//     { surah, nameAr, nameEn, ayahs: [[global, aya, jozz, page, text], …] }
//   public/quran/kfgqpc-hafs-v30/search-ar.json
//     { names: [[nameAr, nameEn], …], emlaey: [[text, …], …] }
//     (the Complex's own imla'i spelling, for on-device Arabic search)
//   public/fonts/kfgqpc_hafs_v30.ttf  (byte-identical copy, no
//     subsetting, no WOFF2 conversion — both would modify the font)
//
// It also prints the PAGE_STARTS / JUZ_STARTS arrays embedded in
// src/lib/quranApi.js so they can be re-checked against the data.

import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const extracted = process.argv[2];
if (!extracted) {
  console.error('usage: node scripts/build-madinah-mushaf.mjs <extracted-official-dir>');
  process.exit(1);
}
const dataPath = join(extracted, 'kfgqpc_hafs_v30/kfgqpc_hafs_v30-data/kfgqpc_hafs_v30.json');
const fontPath = join(extracted, 'kfgqpc_hafs_v30/kfgqpc_hafs_v30-font/kfgqpc_hafs_v30.ttf');
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const rows = JSON.parse(readFileSync(dataPath, 'utf8'));
if (!Array.isArray(rows) || rows.length !== 6236) throw new Error(`expected 6236 ayahs, got ${rows?.length}`);
const surahs = new Map();
for (const r of rows) {
  if (!surahs.has(r.sura_no)) surahs.set(r.sura_no, []);
  surahs.get(r.sura_no).push(r);
}
if (surahs.size !== 114) throw new Error(`expected 114 surahs, got ${surahs.size}`);
for (const [n, list] of surahs) {
  list.forEach((r, i) => {
    if (r.aya_no !== i + 1) throw new Error(`surah ${n}: ayah numbering breaks at ${r.aya_no}`);
    if (!(r.page >= 1 && r.page <= 604)) throw new Error(`surah ${n} ayah ${r.aya_no}: page ${r.page}`);
    if (!(r.jozz >= 1 && r.jozz <= 30)) throw new Error(`surah ${n} ayah ${r.aya_no}: jozz ${r.jozz}`);
    if (!r.aya_text_unicode?.trim() || !r.aya_text_emlaey?.trim()) throw new Error(`surah ${n} ayah ${r.aya_no}: empty text`);
  });
}
const pages = new Set(rows.map((r) => r.page));
const ajza = new Set(rows.map((r) => r.jozz));
if (pages.size !== 604 || ajza.size !== 30) throw new Error(`pages=${pages.size} ajza=${ajza.size}`);

const outDir = join(root, 'public/quran/kfgqpc-hafs-v30');
mkdirSync(outDir, { recursive: true });
const names = [];
const emlaey = [];
for (let n = 1; n <= 114; n += 1) {
  const list = surahs.get(n);
  names.push([list[0].sura_name_ar, list[0].sura_name_en]);
  emlaey.push(list.map((r) => r.aya_text_emlaey));
  const payload = {
    surah: n,
    nameAr: list[0].sura_name_ar,
    nameEn: list[0].sura_name_en,
    ayahs: list.map((r) => [r.id, r.aya_no, r.jozz, r.page, r.aya_text_unicode]),
  };
  writeFileSync(join(outDir, `surah-${String(n).padStart(3, '0')}.json`), JSON.stringify(payload));
}
writeFileSync(join(outDir, 'search-ar.json'), JSON.stringify({ names, emlaey }));

const fontDest = join(root, 'public/fonts/kfgqpc_hafs_v30.ttf');
copyFileSync(fontPath, fontDest);
const fontSha = sha256(readFileSync(fontDest));
if (fontSha !== sha256(readFileSync(fontPath))) throw new Error('font copy is not byte-identical');

const starts = (key, count) => Array.from({ length: count }, (_, i) => {
  const r = rows.find((x) => x[key] === i + 1);
  return [r.sura_no, r.aya_no];
});
console.log(`official data json sha256: ${sha256(readFileSync(dataPath))}`);
console.log(`official font ttf  sha256: ${fontSha}`);
console.log(`surahs=114 ayahs=6236 pages=604 ajza=30`);
console.log(`JUZ_STARTS = ${JSON.stringify(starts('jozz', 30))}`);
console.log(`PAGE_STARTS = ${JSON.stringify(starts('page', 604))}`);
