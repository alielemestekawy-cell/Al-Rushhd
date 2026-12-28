// Rushd CI guards that are cheap enough for every PR:
// 1) all 15 UI languages expose the same non-empty keys/placeholders;
// 2) Android native-notification wiring stays declared in package,
//    Capacitor config, installer and workflows;
// 3) basic accessibility invariants (visible focus, 44px buttons);
// 4) initial bundle gzip budget after `npm run build`.
//
// This complements, and does not replace, device acceptance testing on
// Android (closed-app notification, reboot restore, exact-alarm grant,
// battery saver) documented in ANDROID-NOTIFICATIONS.md.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const check = (ok, message) => { if (!ok) failures.push(message); };
const read = (path) => readFileSync(join(root, path), 'utf8');

// 1) Translation parity.
const languageFiles = readdirSync(join(root, 'src/i18n'))
  .filter((name) => name.endsWith('.js'))
  .sort();
check(languageFiles.length === 15, `expected 15 language files, found ${languageFiles.length}`);
const bundles = {};
for (const file of languageFiles) {
  const code = file.replace(/\.js$/, '');
  bundles[code] = (await import(join(root, 'src/i18n', file))).default ?? {};
}
const referenceKeys = Object.keys(bundles.ar ?? {}).sort();
const placeholders = (value) => [...String(value).matchAll(/\{[a-zA-Z0-9_]+\}/g)]
  .map((match) => match[0])
  .sort()
  .join(',');
for (const [code, bundle] of Object.entries(bundles)) {
  const keys = Object.keys(bundle).sort();
  check(
    JSON.stringify(keys) === JSON.stringify(referenceKeys),
    `${code}: translation keys differ from ar (${keys.length} vs ${referenceKeys.length})`,
  );
  for (const key of referenceKeys) {
    check(
      typeof bundle[key] === 'string' && bundle[key].trim().length > 0,
      `${code}.${key}: empty translation`,
    );
    check(
      placeholders(bundle[key]) === placeholders(bundles.en?.[key]),
      `${code}.${key}: placeholders differ from en`,
    );
  }
}
for (const key of ['nativePermissionDenied', 'nativeNotifLimits', 'exactAlarmNotice', 'exactAlarmButton']) {
  check(referenceKeys.includes(key), `missing native-notification string ${key}`);
}

// 2) Native Android wiring.
const pkg = JSON.parse(read('package.json'));
check(
  /^\^7\./.test(pkg.dependencies?.['@capacitor/local-notifications'] ?? ''),
  '@capacitor/local-notifications must stay on the Capacitor 7 line',
);
check(pkg.scripts?.test?.includes('node --test'), 'package.json must expose npm test');
check(
  pkg.scripts?.['android:notifications']?.includes('install-android-notifications'),
  'package.json must expose android:notifications',
);
const capacitor = JSON.parse(read('capacitor.config.json'));
check(
  capacitor.plugins?.LocalNotifications?.iconColor === '#C9A227',
  'capacitor.config.json must configure the LocalNotifications icon colour',
);
const androidWorkflow = read('.github/workflows/android-build.yml');
for (const needle of [
  'pull_request:',
  'npm test',
  'install-android-notifications.mjs',
  'testReleaseUnitTest',
]) {
  check(androidWorkflow.includes(needle), `android workflow missing ${needle}`);
}
const ciWorkflowPath = join(root, '.github/workflows/ci.yml');
check(existsSync(ciWorkflowPath), '.github/workflows/ci.yml is missing');
if (existsSync(ciWorkflowPath)) {
  const ciWorkflow = read('.github/workflows/ci.yml');
  for (const needle of ['pull_request:', 'npm test', 'npm run build', 'check-ci.mjs']) {
    check(ciWorkflow.includes(needle), `CI workflow missing ${needle}`);
  }
}

// 3) Accessibility invariants already established by the a11y fix.
const css = read('src/index.css');
check(css.includes(':focus-visible'), 'visible focus style is missing');
check(/button\{[^}]*min-height:44px/.test(css), 'buttons must keep a 44px minimum height');
const smallTargets = [...css.matchAll(/min-height:(\d+(?:\.\d+)?)px/g)]
  .map((match) => Number(match[1]))
  .filter((value) => value > 0 && value < 44);
check(smallTargets.length === 0, `CSS min-height below 44px found: ${smallTargets.join(', ')}`);

// 4) Initial bundle budget. Lazy Hisn/content/trust/language chunks are
// excluded; index + React + Arabic + English + CSS are what a first
// Arabic visit parses. Budget leaves headroom over the 2026-12-28
// measured ~130 KB gzip while catching a return to the old ~350 KB.
const distAssets = join(root, 'dist/assets');
check(existsSync(distAssets), 'dist/assets missing — run npm run build before check-ci');
if (existsSync(distAssets)) {
  const initial = readdirSync(distAssets).filter((name) =>
    /^index-.*\.js$/.test(name)
    || /^react-.*\.js$/.test(name)
    || /^ar-.*\.js$/.test(name)
    || /^en-.*\.js$/.test(name)
    || /^index-.*\.css$/.test(name));
  check(initial.length === 5, `expected 5 initial assets, found ${initial.join(', ')}`);
  const gzipBytes = initial.reduce(
    (sum, name) => sum + gzipSync(readFileSync(join(distAssets, name))).length,
    0,
  );
  const budget = 150 * 1024;
  console.log(`check-ci: initial bundle ${(gzipBytes / 1024).toFixed(1)} KB gzip / ${(budget / 1024).toFixed(0)} KB budget`);
  check(gzipBytes <= budget, `initial bundle ${(gzipBytes / 1024).toFixed(1)} KB gzip exceeds 150 KB budget`);
}

if (failures.length) {
  console.error(`check-ci: ${failures.length} failure(s)`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`check-ci: ${languageFiles.length} languages × ${referenceKeys.length} keys, Android wiring, a11y invariants and bundle budget OK.`);
