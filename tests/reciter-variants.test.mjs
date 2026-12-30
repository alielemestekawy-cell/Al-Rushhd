import assert from 'node:assert/strict';
import test from 'node:test';
import { RECITERS, BAHTIMI } from '../src/data/quran.js';
import {
  variantKeyOf, variantsOf, variantOf, variantServerOf,
} from '../src/lib/reciterVariants.js';

// Ali named five reciters only (2026-12-30). Four have complete
// MP3Quran versions; al-Bahtimi has no MP3Quran entry and no known
// complete mushaf, so he keeps his external-links card.
const EXPECTED = new Map([
  [112, ['murattal-hafs', 'mujawwad-hafs', 'muallim-hafs', 'archival1967-hafs']],
  [118, ['murattal-hafs', 'mujawwad-hafs', 'muallim-hafs', 'murattal-warsh', 'murattal-qalun', 'murattal-duri']],
  [51, ['murattal-hafs', 'mujawwad-hafs', 'murattal-warsh']],
  [121, ['murattal-hafs', 'mujawwad-hafs']],
]);

test('recitation versions exist for the named reciters only', () => {
  const withVariants = RECITERS.filter((r) => r.variants);
  assert.deepEqual(withVariants.map((r) => r.id).sort((a, b) => a - b),
    [...EXPECTED.keys()].sort((a, b) => a - b));
  assert.equal(RECITERS.length, 174);
  assert.ok(BAHTIMI.links.length >= 4);
  assert.ok(!RECITERS.some((r) => r.name.includes('البهتيمي')));
});

test('default version is Hafs murattal and matches the reciter server', () => {
  for (const [id, keys] of EXPECTED) {
    const reciter = RECITERS.find((r) => r.id === id);
    assert.deepEqual(variantsOf(reciter).map(variantKeyOf), keys);
    assert.equal(variantOf(reciter, '').style, 'murattal');
    assert.equal(variantOf(reciter, '').rewaya, 'hafs');
    assert.equal(variantServerOf(reciter, ''), reciter.server);
    for (const v of reciter.variants) {
      assert.match(v.server, /^https:\/\/cdn\.mp3quran\.net\/audio\/[\w-]+\/r\d+\/$/);
    }
  }
});

test('choosing a version changes the server; others keep theirs', () => {
  const husary = RECITERS.find((r) => r.id === 118);
  assert.match(variantServerOf(husary, 'mujawwad-hafs'), /mahmoud-husary\/r2\/$/);
  assert.match(variantServerOf(husary, 'murattal-warsh'), /mahmoud-husary\/r3\/$/);
  assert.equal(variantServerOf(husary, 'bogus-key'), husary.server);
  const other = RECITERS.find((r) => !r.variants);
  assert.deepEqual(variantsOf(other), []);
  assert.equal(variantServerOf(other, 'mujawwad-hafs'), other.server);
});
