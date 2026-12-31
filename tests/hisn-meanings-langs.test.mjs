// Hisn al-Muslim meanings from IslamEnc/IslamHouse in the eleven
// languages adopted after Indonesian (2026-12-31): Malay, French,
// Urdu, Bengali, Filipino, Spanish, Turkish, Persian, Swahili,
// Hindi, Nepali — each official text version 5.0, fetched at
// build time under IslamHouse's written permission, gate 267/267,
// shown unchanged with author, source, link and version.
// Malayalam (v4.0, different structure) is not yet adopted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { HISN_MEANINGS_SOURCES, hisnMeaningSource } from '../src/lib/hisnMeanings.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const LANGS = ['ms', 'fr', 'ur', 'bn', 'fil', 'es', 'tr', 'fa', 'sw', 'hi', 'ne'];

test('eleven adopted languages: source metadata complete', () => {
  for (const lang of LANGS) {
    const meta = HISN_MEANINGS_SOURCES[lang];
    assert.ok(meta, `${lang} source missing`);
    assert.equal(meta.source, 'IslamHouse.com');
    assert.equal(meta.version, '5.0');
    assert.equal(meta.authorAr, 'سعيد بن علي بن وهف القحطاني');
    assert.match(meta.url, /^https:\/\/islamenc\.com\/[a-z]+\/books\/24$/);
    assert.equal(hisnMeaningSource(lang, 267)?.url, meta.url);
    assert.equal(hisnMeaningSource(lang, 'x1'), null);
  }
  assert.equal(HISN_MEANINGS_SOURCES.fil.url, 'https://islamenc.com/tl/books/24');
  assert.equal(hisnMeaningSource('ml', 1), null, 'Malayalam not yet adopted');
});

for (const lang of LANGS) {
  test(`${lang}: generated module 267/267 wired into content`, async () => {
    const up = lang.toUpperCase();
    const path = new URL(`../src/data/hisn-meanings-${lang}.generated.js`, import.meta.url);
    assert.ok(existsSync(path), `run: npm run fetch:hisn-meanings`);
    const mod = await import(path);
    assert.equal(Object.keys(mod[`HISN_MEANINGS_${up}`]).length, 267);
    assert.equal(mod[`HISN_MEANINGS_${up}_META`].version, '5.0');
    assert.equal(mod[`HISN_MEANINGS_${up}_META`].source, 'IslamHouse.com');
    const content = (await import(`../src/data/content-i18n/content-${lang}.js`)).default;
    assert.equal(Object.keys(content.meanings).length, 285);
    assert.equal(content.meanings['1'], mod[`HISN_MEANINGS_${up}`]['1']);
    assert.equal(content.meanings['267'], mod[`HISN_MEANINGS_${up}`]['267']);
    assert.ok(content.meanings.x1 && content.meanings.y10, 'x/y additions remain ours');
    const src = read(`src/data/content-i18n/content-${lang}.js`);
    assert.ok(src.includes(`from '../hisn-meanings-${lang}.generated.js'`));
    assert.ok(src.includes(`...HISN_MEANINGS_${up}`));
  });
}
