// Indonesian Hisn al-Muslim meanings from IslamEnc/IslamHouse
// (2026-12-31): official text, version 5.0, fetched at build time
// under IslamHouse's written permission — never committed as a
// data file, shown unchanged with author, source and link.
// These tests pin the matching gate (267/267, chapter by chapter),
// the permission wiring (.gitignore, CI fetch step, attribution),
// and that our own Indonesian translation no longer ships.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { HISN_CHAPTERS } from '../src/data/hisn.js';
import { hisnMeaningSource } from '../src/lib/hisnMeanings.js';
import {
  parseHisnPage, chapterMeanings, buildMeanings, HISN_ID_META, HISN_ID_OVERRIDES,
} from '../scripts/fetch-hisn-meanings.mjs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

// Synthetic page with the same structure as IslamEnc's (lessons
// 4..135 = chapters 1..132), placeholder text only — never the
// source's own words. Default chapters: one meaning paragraph +
// one transliteration paragraph per dhikr. Override chapters get
// enough paragraphs for their hand-reviewed groupings.
function syntheticPage() {
  const overrideParas = { 12: 4, 25: 19, 26: 3, 27: 62, 28: 27, 31: 6, 40: 6, 45: 7, 56: 6, 57: 4, 132: 2 };
  let html = '<article>';
  for (let lesson = 1; lesson <= 135; lesson += 1) {
    html += `<div class="bkp-page" id="lesson-${lesson}" data-n="${lesson}">`;
    if (lesson >= 4) {
      const chapter = HISN_CHAPTERS[lesson - 4];
      const count = overrideParas[chapter.id] ?? chapter.adhkar.length * 2;
      const override = HISN_ID_OVERRIDES[chapter.id];
      const referenced = new Set();
      const trailing = new Set();
      if (override) {
        for (const group of override.groups) {
          for (const item of group) {
            const idx = Number(String(item).replace(/t$/, ''));
            referenced.add(idx);
            if (String(item).endsWith('t')) trailing.add(idx);
          }
        }
        for (const idx of override.exclude ?? []) referenced.add(idx);
      }
      for (let i = 0; i < count; i += 1) {
        if (trailing.has(i)) {
          html += `<p id="group-${i}" dir="auto"><span class="phrase-type-naqhara content-type-2">translit ${chapter.id}-${i}</span> <span class="phrase-type-p content-type-2">meaning ${chapter.id}-${i}</span></p>`;
        } else if (override ? !referenced.has(i) : i % 2 === 1) {
          html += `<p id="group-${i}" dir="auto"><span class="phrase-type-p"></span> <span class="phrase-type-naqhara content-type-2">translit ${chapter.id}-${i}</span></p>`;
        } else {
          html += `<p id="group-${i}" dir="auto"><span class="phrase-type-p content-type-2">meaning ${chapter.id}-${i}</span></p>`;
        }
      }
    }
    html += '</div>';
  }
  return `${html}</article>`;
}

test('matching gate: synthetic source yields exactly 267/267 meanings', () => {
  const meanings = buildMeanings(parseHisnPage(syntheticPage()));
  assert.equal(Object.keys(meanings).length, 267);
  for (const chapter of HISN_CHAPTERS) {
    for (const dhikr of chapter.adhkar) {
      assert.ok(meanings[String(dhikr.id)], `dhikr ${dhikr.id} missing`);
      assert.ok(!meanings[String(dhikr.id)].includes('translit'),
        `dhikr ${dhikr.id} must not contain transliteration`);
    }
  }
});

test('matching gate fails loudly on a paragraph-count drift', () => {
  const chapters = parseHisnPage(syntheticPage());
  chapters.get(2).splice(0, 2); // drop chapter 2's only dhikr
  assert.throws(() => buildMeanings(chapters), /chapter 2: source yields 0 meanings/);
  // An unassigned paragraph in an override chapter also fails.
  const paras = Array.from({ length: 5 }, (_, i) => [
    { cls: 'phrase-type-p content-type-2', text: `m${i}` },
  ]);
  assert.throws(() => chapterMeanings(132, paras), /neither assigned nor excluded/);
});

test('generated module present with 267 meanings and attribution metadata', async () => {
  const path = new URL('../src/data/hisn-meanings-id.generated.js', import.meta.url);
  assert.ok(existsSync(path),
    'generated meanings missing — run: npm run fetch:hisn-meanings');
  const mod = await import(path);
  assert.equal(Object.keys(mod.HISN_MEANINGS_ID).length, 267);
  assert.equal(mod.HISN_MEANINGS_ID_META.version, '5.0');
  assert.equal(mod.HISN_MEANINGS_ID_META.source, 'IslamHouse.com');
  assert.equal(mod.HISN_MEANINGS_ID_META.url, 'https://islamenc.com/id/books/24');
  assert.equal(HISN_ID_META.authorAr, 'سعيد بن علي بن وهف القحطاني');
  const content = (await import('../src/data/content-i18n/content-id.js')).default;
  assert.equal(Object.keys(content.meanings).length, 285); // 267 Hisn + x/y additions
  assert.equal(content.meanings['1'], mod.HISN_MEANINGS_ID['1']);
  assert.ok(content.meanings.x1 && content.meanings.y10, 'x/y additions remain ours');
});

test('permission wiring: no committed data file, CI fetches before tests', () => {
  assert.ok(read('.gitignore').includes('src/data/hisn-meanings-*.generated.js'));
  const contentId = read('src/data/content-i18n/content-id.js');
  assert.ok(contentId.includes("from '../hisn-meanings-id.generated.js'"));
  assert.ok(contentId.includes('...HISN_MEANINGS_ID'));
  for (const wf of ['.github/workflows/ci.yml', '.github/workflows/android-build.yml']) {
    const yml = read(wf);
    const fetchAt = yml.indexOf('npm run fetch:hisn-meanings');
    const testAt = yml.indexOf('npm test');
    assert.ok(fetchAt !== -1 && testAt !== -1 && fetchAt < testAt,
      `${wf}: fetch step must run before tests/build`);
  }
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['fetch:hisn-meanings'], 'node scripts/fetch-hisn-meanings.mjs');
  assert.equal(pkg.scripts.prebuild, 'node scripts/fetch-hisn-meanings.mjs');
});

test('attribution shown wherever an Indonesian Hisn meaning appears', () => {
  assert.equal(hisnMeaningSource('id', 1)?.source, 'IslamHouse.com');
  assert.equal(hisnMeaningSource('id', 267)?.url, 'https://islamenc.com/id/books/24');
  assert.equal(hisnMeaningSource('id', 'x1'), null, 'x/y additions are not IslamHouse');
  assert.equal(hisnMeaningSource('ms', 1), null, 'other languages not yet adopted');
  const app = read('src/App.jsx');
  assert.ok(app.includes('hisnMeaningSource(lang, item?.id)'));
  assert.ok(app.includes('hisnSource.authorAr'));
  assert.ok(app.includes('hisnSource.url'));
});
