// Rushd (رشد) — declare the Android VIBRATE permission in the
// generated Capacitor android/ project.
//
// Counting vibration (UI/UX P0-5) uses the Web Vibration API
// (navigator.vibrate). In an Android WebView that only works when
// the app declares android.permission.VIBRATE; without it the call
// silently does nothing inside the app while working in a mobile
// browser. VIBRATE is a normal permission: no runtime prompt, and
// the in-app Settings switch plus the reduced-motion preference
// still govern every vibration.
//
// Run after `npx cap add android` / `npx cap sync android`:
//   node scripts/install-android-haptics.mjs
// CI runs it on every Android build. Idempotent and loud on a
// missing generated project or manifest anchor.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const VIBRATE_PERMISSION = 'android.permission.VIBRATE';

/** Insert the vibrate permission once. Pure, for CI tests. */
export function patchAndroidManifestForVibrate(manifest) {
  const source = String(manifest ?? '');
  if (source.includes(VIBRATE_PERMISSION)) return source;
  const permission = `    <uses-permission android:name="${VIBRATE_PERMISSION}" />\n`;
  if (source.includes('<application')) {
    return source.replace(/(\s*)<application\b/, `\n${permission}$1<application`);
  }
  if (source.includes('</manifest>')) {
    return source.replace('</manifest>', `${permission}</manifest>`);
  }
  throw new Error('AndroidManifest.xml has no <application> or </manifest> anchor.');
}

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const manifestPath = join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  if (!existsSync(join(root, 'android'))) {
    console.error('install-android-haptics: android/ not found — run `npx cap add android` first.');
    process.exit(1);
  }
  if (!existsSync(manifestPath)) {
    console.error(`install-android-haptics: missing ${manifestPath}`);
    process.exit(1);
  }
  const before = readFileSync(manifestPath, 'utf8');
  let after;
  try {
    after = patchAndroidManifestForVibrate(before);
  } catch (error) {
    console.error(`install-android-haptics: ${error.message}`);
    process.exit(1);
  }
  if (after !== before) writeFileSync(manifestPath, after);
  console.log('install-android-haptics: vibrate permission declared in android/.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
