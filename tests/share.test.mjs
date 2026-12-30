import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHARE_URL, shareBody, shareOrCopy } from '../src/lib/share.js';
import { shouldCountTap } from '../src/lib/haptics.js';

test('shared body is the dhikr, its source and the app tagline', () => {
  assert.equal(
    shareBody({ text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', source: 'صحيح مسلم 2692', app: 'تطبيق رشد - رفيقك في اليوم والليلة' }),
    'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ\nصحيح مسلم 2692\nتطبيق رشد - رفيقك في اليوم والليلة',
  );
  // Missing source/app lines are dropped, never blank lines.
  assert.equal(shareBody({ text: 'ذكر', source: '', app: null }), 'ذكر');
  assert.equal(SHARE_URL, 'https://rushd.day');
});

test('native share sheet receives title, text and the rushd.day link', async () => {
  let got = null;
  const nav = { share: async (data) => { got = data; } };
  assert.equal(await shareOrCopy({ title: 'رشد', text: 'ذكر\nمصدر', nav }), 'shared');
  assert.deepEqual(got, { title: 'رشد', text: 'ذكر\nمصدر', url: 'https://rushd.day' });
});

test('without native sharing the text and link are copied instead', async () => {
  let copied = null;
  const nav = { clipboard: { writeText: async (t) => { copied = t; } } };
  assert.equal(await shareOrCopy({ title: 'رشد', text: 'ذكر\nمصدر', nav }), 'copied');
  assert.equal(copied, 'ذكر\nمصدر\nhttps://rushd.day');
});

test('closing the share sheet never falls through to copying', async () => {
  let copied = false;
  const nav = {
    share: async () => { const e = new Error('cancel'); e.name = 'AbortError'; throw e; },
    clipboard: { writeText: async () => { copied = true; } },
  };
  assert.equal(await shareOrCopy({ title: 'رشد', text: 'ذكر', nav }), 'aborted');
  assert.equal(copied, false);
});

test('share button exists on Hourly Light and every dhikr surface, and its press never counts', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  // One button component, one dhikr helper used by morning/evening,
  // feelings, favorites and the Hisn chapter, plus Hourly Light.
  assert.equal((app.match(/\{dhikrShare\((?:a|item)\)\}/g) ?? []).length, 4);
  assert.ok(app.includes("title={tr('lightOfHour')}"), 'Hourly Light share button missing');
  assert.ok(app.includes('className="adhkar-voice-btn share-btn"'), 'share button must be a real button');
  // A press on any button (the share button included) is a control
  // tap, so the full-area counter must not count it.
  const buttonTarget = { closest: (sel) => (sel.includes('button') ? {} : null) };
  assert.equal(shouldCountTap({ target: buttonTarget, button: 0 }, { getSelection: () => '' }), false);
});
