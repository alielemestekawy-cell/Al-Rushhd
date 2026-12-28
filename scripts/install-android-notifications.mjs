// Rushd (رشد) — declare Android exact-alarm access in the generated
// Capacitor android/ project.
//
// @capacitor/local-notifications supplies POST_NOTIFICATIONS,
// RECEIVE_BOOT_COMPLETED, WAKE_LOCK, its timed publisher and its boot
// restore receiver through the plugin manifest. It deliberately does
// not declare SCHEDULE_EXACT_ALARM: that special access is app policy,
// so Rushd declares it here and asks the user in Android settings.
// Without the grant the plugin falls back to a non-exact alarm; with it,
// prayer/reminder alarms fire at the requested minute while closed.
//
// Run after `npx cap add android` / `npx cap sync android`:
//   node scripts/install-android-notifications.mjs
// CI runs it on every Android build. Idempotent and loud on a missing
// generated project or manifest anchor.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const EXACT_ALARM_PERMISSION = 'android.permission.SCHEDULE_EXACT_ALARM';

/** Insert the exact-alarm permission once. Pure, for CI tests. */
export function patchAndroidManifestForExactAlarm(manifest) {
  const source = String(manifest ?? '');
  if (source.includes(EXACT_ALARM_PERMISSION)) return source;
  const permission = `    <uses-permission android:name="${EXACT_ALARM_PERMISSION}" />\n`;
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
    console.error('install-android-notifications: android/ not found — run `npx cap add android` first.');
    process.exit(1);
  }
  if (!existsSync(manifestPath)) {
    console.error(`install-android-notifications: missing ${manifestPath}`);
    process.exit(1);
  }
  const before = readFileSync(manifestPath, 'utf8');
  let after;
  try {
    after = patchAndroidManifestForExactAlarm(before);
  } catch (error) {
    console.error(`install-android-notifications: ${error.message}`);
    process.exit(1);
  }
  if (after !== before) writeFileSync(manifestPath, after);
  console.log('install-android-notifications: exact-alarm permission declared in android/.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
