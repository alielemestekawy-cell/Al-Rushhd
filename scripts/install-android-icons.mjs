// Rushd (رشد) — install the approved full-logo launcher icons into
// the generated Capacitor android/ project.
//
// Ali approved the complete logo image as the site/app identity on
// 2026-12-29 (the full picture, not the star alone). The android/
// project is generated in CI (`npx cap add android`) and starts with
// Capacitor's default icons, so the Rushd icons live in the repo
// under android-icons/ at every density and this script copies them
// over the generated ones: legacy ic_launcher / ic_launcher_round
// PNGs, the adaptive-icon foreground (full logo inside the safe
// zone so no mask clips it) and its navy background colour.
//
// Run after `npx cap add android` / `npx cap sync android`:
//   node scripts/install-android-icons.mjs
// CI runs it on every Android build. Idempotent and loud on a
// missing generated project or missing source icon.

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ANDROID_ICON_FILES = [
  'mipmap-mdpi/ic_launcher.png',
  'mipmap-mdpi/ic_launcher_round.png',
  'mipmap-mdpi/ic_launcher_foreground.png',
  'mipmap-hdpi/ic_launcher.png',
  'mipmap-hdpi/ic_launcher_round.png',
  'mipmap-hdpi/ic_launcher_foreground.png',
  'mipmap-xhdpi/ic_launcher.png',
  'mipmap-xhdpi/ic_launcher_round.png',
  'mipmap-xhdpi/ic_launcher_foreground.png',
  'mipmap-xxhdpi/ic_launcher.png',
  'mipmap-xxhdpi/ic_launcher_round.png',
  'mipmap-xxhdpi/ic_launcher_foreground.png',
  'mipmap-xxxhdpi/ic_launcher.png',
  'mipmap-xxxhdpi/ic_launcher_round.png',
  'mipmap-xxxhdpi/ic_launcher_foreground.png',
  'mipmap-anydpi-v26/ic_launcher.xml',
  'mipmap-anydpi-v26/ic_launcher_round.xml',
  'values/ic_launcher_background.xml',
];

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const sourceDir = join(root, 'android-icons');
  const resDir = join(root, 'android', 'app', 'src', 'main', 'res');
  if (!existsSync(join(root, 'android'))) {
    console.error('install-android-icons: android/ not found — run `npx cap add android` first.');
    process.exit(1);
  }
  for (const file of ANDROID_ICON_FILES) {
    const from = join(sourceDir, file);
    if (!existsSync(from)) {
      console.error(`install-android-icons: missing source icon ${from}`);
      process.exit(1);
    }
    const to = join(resDir, file);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(from, to);
  }
  console.log(`install-android-icons: ${ANDROID_ICON_FILES.length} Rushd launcher icon files installed into android/.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
