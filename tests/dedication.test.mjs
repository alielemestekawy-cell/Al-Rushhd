import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Dedication (Ali, 2027-01-02): sadaqah jariyah for his father
// Rushdi Ali Elmestekawy, his wife, children, their descendants,
// his family and the people of his village — the dua in the plural for them all,
// in all 15 languages, with the mercy section for all Muslims kept,
// and a story-image share button on the dedication page.
const LANGS = ['ar', 'en', 'ur', 'bn', 'ml', 'hi', 'fil', 'fr', 'es', 'tr', 'fa', 'id', 'ms', 'sw', 'ne'];
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const dedicationOf = (lang) => {
  const m = read(`src/i18n/${lang}.js`).match(/"dedication": "((?:[^"\\]|\\.)*)"/);
  assert.ok(m, `${lang} dedication present`);
  return m[1];
};

test('Arabic dedication names father, wife, children, descendants, family and village, dua in plural', () => {
  const ar = dedicationOf('ar');
  for (const part of ['والدي رشدي علي المستكاوي', 'وزوجه', 'وأولاده', 'وذرياتهم', 'وعائلته', 'عن أرواح والدي', 'وأهل قريته',
    'رحمهم الله', 'اغفر لهم وارحمهم', 'واعف عنهم', 'نزلهم', 'مدخلهم', 'قبورهم', 'لدرجاتهم', 'واجمعنا بهم']) {
    assert.ok(ar.includes(part), `ar dedication includes ${part}`);
  }
  assert.ok(!ar.includes('اغفر له وارحمه'), 'no singular dua left');
});

test('every language carries the widened dedication and keeps the mercy section', () => {
  for (const lang of LANGS) {
    const text = dedicationOf(lang);
    assert.ok(text.length > 200, `${lang} dedication is the full widened text`);
    const src = read(`src/i18n/${lang}.js`);
    assert.ok(src.includes('"mercyTitle"') && src.includes('"mercyText"'), `${lang} mercy section kept`);
  }
  assert.ok(dedicationOf('en').includes('his wife, his children, their descendants, his family and the people of his village'));
  assert.ok(dedicationOf('en').includes('forgive them'));
});

test('dedication page has a story-image share button like adhkar', () => {
  const app = read('src/App.jsx');
  const section = app.slice(app.indexOf("tab === 'dedication'"), app.indexOf("tab === 'home'"));
  assert.ok(section.includes('<ShareButton'), 'share button on dedication page');
  assert.ok(section.includes("tr('dedication')") && section.includes("tr('mercyText')"),
    'shared image carries dedication and mercy dua');
  assert.ok(section.includes("heading={tr('dedicationTitle')}"), 'heading is the dedication title');
});
