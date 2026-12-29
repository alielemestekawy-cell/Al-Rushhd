import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('ibtihalat catalogue is licensed recordings only, with explicit famous limit', () => {
  const section = read('src/components/IbtihalatSection.jsx');
  // Every catalogue entry carries attribution, licence, source and
  // licence links; the one recording found is CC BY 3.0 on Commons.
  for (const needle of ['Jawad Syed (SyedsLife)', 'CC BY 3.0',
    'commons.wikimedia.org/wiki/File:Jawad_Syed_-_Alhamdulilah_(Vocal_Only_Nasheed).flac',
    'creativecommons.org/licenses/by/3.0/',
    'upload.wikimedia.org/wikipedia/commons/transcoded/9/90/']) {
    assert.ok(section.includes(needle), `missing licence/source metadata: ${needle}`);
  }
  assert.equal((section.match(/streamUrl:/g) ?? []).length, 1,
    'only the one clearly licensed recording is catalogued');
  // Famous ibtihalat performers are named only in the exclusion note,
  // never as a stream: no unlicensed host sneaks in.
  assert.doesNotMatch(section, /archive\.org|soundcloud|youtube\.com\/watch|mp3quran/);
  const ar = read('src/i18n/ar.js');
  const en = read('src/i18n/en.js');
  assert.ok(ar.includes('لم نجد محتوى آمنًا كافيًا'));
  assert.ok(en.includes('did not find enough safe content'));
});

test('ibtihalat section is reachable from More and global search, lazy-loaded', () => {
  const app = read('src/App.jsx');
  assert.match(app, /React\.lazy\(\(\) => import\('\.\/components\/IbtihalatSection\.jsx'\)\)/);
  assert.match(app, /\['ibtihalat', 'ibtihalatSection', 'heartHand'\]/);
  assert.match(app, /tab === 'ibtihalat'/);
  assert.match(read('src/lib/moreSearch.js'), /'adhan', 'ibtihalat', 'qibla'/);
  // Streaming disclosure and privacy mention the external source.
  assert.match(read('public/privacy/index.html'), /ibtihal recordings/);
});
