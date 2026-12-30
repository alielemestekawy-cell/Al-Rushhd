// Madinah mushaf (2026-12-30): the Arabic mushaf text/font/search
// source is the official King Fahd Glorious Quran Printing Complex
// (KFGQPC) Unicode Hafs data/font v3.0, shipped locally. These tests
// pin the shipped data's completeness and stop the old AlQuran Cloud
// Arabic-text source from creeping back. Meaning translations come
// from QuranEnc (tests/quranenc.test.mjs); tafsir and synced
// recitation intentionally still use AlQuran Cloud.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const readJson = (p) => JSON.parse(read(p));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

test('shipped KFGQPC data is complete: 114 surahs, 6236 ayahs, 604 pages, 30 ajza', () => {
  let ayahs = 0;
  const pages = new Set();
  const ajza = new Set();
  let lastGlobal = 0;
  for (let n = 1; n <= 114; n += 1) {
    const file = `public/quran/kfgqpc-hafs-v30/surah-${String(n).padStart(3, '0')}.json`;
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${file} missing`);
    const data = readJson(file);
    assert.equal(data.surah, n);
    assert.ok(data.ayahs.length > 0, `surah ${n} empty`);
    data.ayahs.forEach(([global, aya, jozz, page, text], i) => {
      assert.equal(aya, i + 1, `surah ${n} ayah numbering`);
      assert.equal(global, lastGlobal + 1, 'global ayah numbering must be continuous');
      lastGlobal = global;
      assert.ok(page >= 1 && page <= 604, `surah ${n} ayah ${aya} page ${page}`);
      assert.ok(jozz >= 1 && jozz <= 30, `surah ${n} ayah ${aya} jozz ${jozz}`);
      assert.ok(typeof text === 'string' && text.trim().length > 0);
      // Official text ends every ayah with its end marker + number.
      assert.match(text, /۝[٠-٩]+$/, `surah ${n} ayah ${aya} must keep the official end marker`);
      pages.add(page);
      ajza.add(jozz);
      ayahs += 1;
    });
  }
  assert.equal(ayahs, 6236);
  assert.equal(pages.size, 604);
  assert.equal(ajza.size, 30);
});

test('page/juz starts embedded in quranApi match the shipped official data', async () => {
  const { PAGE_STARTS, JUZ_STARTS } = await import('../src/lib/quranApi.js');
  assert.equal(PAGE_STARTS.length, 604);
  assert.equal(JUZ_STARTS.length, 30);
  const firstOf = (index) => {
    const seen = new Map();
    for (let n = 1; n <= 114; n += 1) {
      const data = readJson(`public/quran/kfgqpc-hafs-v30/surah-${String(n).padStart(3, '0')}.json`);
      for (const row of data.ayahs) {
        const key = row[index];
        if (!seen.has(key)) seen.set(key, [n, row[1]]);
      }
    }
    return [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  };
  assert.deepEqual(PAGE_STARTS, firstOf(3));
  assert.deepEqual(JUZ_STARTS, firstOf(2));
  // Spot-check starts where the Complex differs from AlQuran Cloud meta.
  assert.deepEqual(JUZ_STARTS[3], [3, 92]);
  assert.deepEqual(JUZ_STARTS[19], [27, 60]);
  assert.deepEqual(PAGE_STARTS[603], [112, 1]);
});

test('official font ships byte-identical with its licence', () => {
  const font = readFileSync(new URL('../public/fonts/kfgqpc_hafs_v30.ttf', import.meta.url));
  assert.equal(
    sha256(font),
    '9ccd82324319bfe9e57efd34c830770ce86655f01661ca06b50e3b0c20073c57',
    'KFGQPC font must not be modified/subset/converted (licence forbids it)',
  );
  const licence = read('public/fonts/KFGQPC-HAFS-LICENSE.txt');
  assert.match(licence, /King Fahd Glorious Quran Printing Complex/);
  assert.match(licence, /cannot be Sold, Modified/);
  assert.match(read('src/index.css'), /font-family:'kfgqpc_hafs_v3'/);
  assert.match(read('src/index.css'), /--quran:'kfgqpc_hafs_v3'/);
});

test('Arabic text/search no longer come from AlQuran Cloud', () => {
  const api = read('src/lib/quranApi.js');
  const offline = read('src/lib/offline.js');
  for (const [name, source] of [['quranApi.js', api], ['offline.js', offline]]) {
    assert.ok(!source.includes('quran-uthmani'), `${name} must not fetch the old Arabic edition`);
    assert.ok(!source.includes('quran-simple'), `${name} must not search the old Arabic edition`);
  }
  assert.match(api, /kfgqpc-hafs-v30\/surah-/);
  assert.match(api, /searchArabicIndex/);
  assert.match(offline, /kfgqpc-hafs-v30\/surah-/);
  // Cache stores bumped so devices drop the old text/pack.
  assert.match(api, /al-rushd-surahs-v5/);
  assert.match(offline, /quran-pack-v3/);
  assert.match(offline, /source !== 'kfgqpc-hafs-v30'|source: 'kfgqpc-hafs-v30'/);
});

test('on-device Arabic search finds verses by imla\'i and Uthmani spelling', async () => {
  const { searchArabicIndex } = await import('../src/lib/quranApi.js');
  const index = readJson('public/quran/kfgqpc-hafs-v30/search-ar.json');
  assert.equal(index.names.length, 114);
  assert.equal(index.emlaey.flat().length, 6236);
  const plain = searchArabicIndex(index, 'الرحمن الرحيم', 'all');
  assert.ok(plain.total >= 1);
  assert.equal(plain.results[0].surah, 1);
  assert.equal(plain.results[0].ayah, 1);
  const uthmani = searchArabicIndex(index, 'ٱلرَّحْمَٰنِ', 'all');
  assert.ok(uthmani.total >= 1, 'Uthmani-spelled query must match');
  const scoped = searchArabicIndex(index, 'الرحمن', 2);
  assert.ok(scoped.results.every((r) => r.surah === 2));
  assert.equal(searchArabicIndex(index, 'كلمةغيرموجودةابدا', 'all').total, 0);
});

test('trust page names the Complex source and its limit in all 15 languages', async () => {
  const { TRUST } = await import('../src/data/trust.js');
  assert.equal(Object.keys(TRUST).length, 15);
  for (const [code, page] of Object.entries(TRUST)) {
    const body = page.sections[0][1];
    assert.match(body, /3\.0/, `trust.${code} must name the KFGQPC version`);
    assert.match(body, /604/, `trust.${code} must state the app's own 604-page layout`);
    assert.match(body, /QuranEnc\.com/, `trust.${code} must name the QuranEnc translation source`);
    assert.match(body, /AlQuran Cloud/, `trust.${code} must keep disclosing tafsir/recitation source`);
  }
});
