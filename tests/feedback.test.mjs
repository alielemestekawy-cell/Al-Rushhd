import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { FEEDBACK_EMAIL, feedbackMailto } from '../src/lib/feedback.js';
import { MORE_ITEM_IDS } from '../src/lib/moreSearch.js';

test('feedback tile opens a mailto to the dedicated Rushd alias, no in-app account', () => {
  assert.equal(FEEDBACK_EMAIL, 'alielemestekawy+rushd@gmail.com');
  const href = feedbackMailto({
    appName: 'رشد', label: 'ملاحظات واقتراحات',
    body: 'اكتب هنا:\n\n\nلغة التطبيق: {language}', language: 'ar',
  });
  assert.ok(href.startsWith(`mailto:${FEEDBACK_EMAIL}?subject=`));
  const url = new URL(href);
  assert.equal(url.searchParams.get('subject'), 'رشد — ملاحظات واقتراحات');
  assert.match(url.searchParams.get('body'), /لغة التطبيق: ar$/);
  assert.ok(MORE_ITEM_IDS.includes('feedback'));
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.ok(app.includes("['feedback', 'feedback', 'mail']"), 'feedback tile must exist in More');
  assert.ok(app.includes("if (id === 'feedback')"), 'feedback must open mail, not a tab');
  assert.ok(!app.includes("tab === 'feedback'"), 'no feedback page/account surface');
});

test('feedback label and body exist in all 15 languages', async () => {
  const files = readdirSync(new URL('../src/i18n/', import.meta.url))
    .filter((name) => name.endsWith('.js')).sort();
  assert.equal(files.length, 15);
  for (const file of files) {
    const bundle = (await import(new URL(`../src/i18n/${file}`, import.meta.url))).default;
    assert.ok(bundle.feedback?.trim(), `${file} feedback label`);
    assert.ok(bundle.feedbackBody?.includes('{language}'), `${file} feedback body`);
  }
});
