import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { ANDROID_ICON_FILES } from '../scripts/install-android-icons.mjs';

// Ali approved the complete logo image as the Rushd identity on
// 2026-12-29. Every icon surface must carry that full picture at
// its required size; this guards the files and their references.

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function pngSize(path) {
  const buf = readFileSync(path);
  assert.equal(buf.subarray(1, 4).toString(), 'PNG', `${path} is not a PNG`);
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

test('PWA, apple-touch and share icons exist at their required sizes', () => {
  assert.deepEqual(pngSize(join(root, 'public/icons/icon-192.png')), [192, 192]);
  assert.deepEqual(pngSize(join(root, 'public/icons/icon-512.png')), [512, 512]);
  assert.deepEqual(pngSize(join(root, 'public/icons/maskable-512.png')), [512, 512]);
  assert.deepEqual(pngSize(join(root, 'public/icons/apple-touch-icon.png')), [180, 180]);
  assert.deepEqual(pngSize(join(root, 'public/og-image.png')), [1200, 630]);
  for (const file of ['public/icons/icon-192.png', 'public/icons/icon-512.png',
    'public/icons/maskable-512.png', 'public/icons/apple-touch-icon.png',
    'public/og-image.png', 'public/favicon.svg']) {
    assert.ok(statSync(join(root, file)).size > 1000, `${file} looks empty`);
  }
});

test('favicon carries the logo and index references the apple-touch icon', () => {
  const favicon = readFileSync(join(root, 'public/favicon.svg'), 'utf8');
  assert.ok(favicon.includes('data:image/png;base64,'), 'favicon must embed the logo');
  const index = readFileSync(join(root, 'index.html'), 'utf8');
  // Cache-busting ?v=2 (2026-12-29): installed PWAs kept showing the
  // old crescent because icon URLs never changed; every icon/manifest
  // reference carries the version so browsers fetch the new logo.
  assert.ok(index.includes('rel="apple-touch-icon" href="/icons/apple-touch-icon.png?v=2"'));
  assert.ok(index.includes('rel="icon" type="image/svg+xml" href="/favicon.svg?v=2"'));
  assert.ok(index.includes('rel="manifest" href="/manifest.webmanifest?v=3"'));
  assert.ok(index.includes('/og-image.png?v=2'));
  const manifest = readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8');
  for (const src of ['/icons/icon-192.png?v=2', '/icons/icon-512.png?v=2',
    '/icons/maskable-512.png?v=2']) {
    assert.ok(manifest.includes(`"src":"${src}"`), `manifest icon not versioned: ${src}`);
  }
  for (const file of ['public/sw.js', 'src/lib/offline.js']) {
    const source = readFileSync(join(root, file), 'utf8');
    assert.ok(source.includes('ar-rushd-v33'), `${file} cache version must bump`);
    for (const url of ['/manifest.webmanifest?v=3', '/favicon.svg?v=2',
      '/og-image.png?v=2', '/icons/icon-192.png?v=2', '/icons/icon-512.png?v=2',
      '/icons/maskable-512.png?v=2', '/icons/apple-touch-icon.png?v=2']) {
      assert.ok(source.includes(url), `${file} precache not versioned: ${url}`);
    }
  }
});

test('Android launcher icons are committed for every density', () => {
  const expected = {
    'mipmap-mdpi/ic_launcher.png': [48, 48],
    'mipmap-hdpi/ic_launcher.png': [72, 72],
    'mipmap-xhdpi/ic_launcher.png': [96, 96],
    'mipmap-xxhdpi/ic_launcher.png': [144, 144],
    'mipmap-xxxhdpi/ic_launcher.png': [192, 192],
    'mipmap-mdpi/ic_launcher_foreground.png': [108, 108],
    'mipmap-xxxhdpi/ic_launcher_foreground.png': [432, 432],
  };
  for (const file of ANDROID_ICON_FILES) {
    const path = join(root, 'android-icons', file);
    assert.ok(existsSync(path) && statSync(path).size > 100, `missing android icon ${file}`);
    if (expected[file]) assert.deepEqual(pngSize(path), expected[file], file);
  }
  const workflow = readFileSync(join(root, '.github/workflows/android-build.yml'), 'utf8');
  assert.ok(workflow.includes('node scripts/install-android-icons.mjs'),
    'Android build must install the Rushd launcher icons');
});

test('external app name is the Arabic رشد on every install surface', () => {
  // Ali, 2026-12-30: the external icon/app name returns from the
  // English "Rushd" to the Arabic «رشد» to match the visual
  // identity. The in-app name still follows the user's language.
  const manifest = JSON.parse(
    readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.name, 'رشد');
  assert.equal(manifest.short_name, 'رشد');
  const index = readFileSync(join(root, 'index.html'), 'utf8');
  assert.ok(index.includes('<meta name="apple-mobile-web-app-title" content="رشد" />'));
  assert.ok(index.includes('<meta name="application-name" content="رشد" />'));
  assert.ok(index.includes('<meta property="og:site_name" content="رشد" />'));
  const capacitor = JSON.parse(
    readFileSync(join(root, 'capacitor.config.json'), 'utf8'));
  assert.equal(capacitor.appName, 'رشد');
});
