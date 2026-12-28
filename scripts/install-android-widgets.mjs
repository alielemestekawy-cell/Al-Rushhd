// Rushd (رشد) — install the original Android home-screen widgets into
// the generated Capacitor android/ project.
//
// The android/ project is generated (`npx cap add android`), not
// committed, so the widget sources live in android-widgets/ and this
// script copies them in and registers them:
//   1. Java sources  -> android/app/src/main/java/.../widget/
//   2. Resources     -> android/app/src/main/res/{layout,drawable,xml,values}/
//   3. AndroidManifest.xml: one <receiver> per widget (idempotent).
//   4. MainActivity.java: registerPlugin(RushdWidgetPlugin.class)
//      before super.onCreate (idempotent).
//
// Run after `npx cap add android` / `npx cap sync android`:
//   node scripts/install-android-widgets.mjs
// CI (.github/workflows/android-build.yml) runs it on every build.
// Safe to re-run: files are overwritten with the committed versions and
// the manifest/MainActivity patches are applied only when missing.
// Exits non-zero with a clear message when android/ is absent or a
// patch anchor is not found, so a build never silently ships without
// the widgets it claims to include.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcRoot = join(root, 'android-widgets');
const androidMain = join(root, 'android', 'app', 'src', 'main');
const appIdPath = join('com', 'alielmestekawy', 'alrushd');

function fail(message) {
  console.error(`install-android-widgets: ${message}`);
  process.exit(1);
}

if (!existsSync(join(root, 'android'))) {
  fail('android/ not found — run `npx cap add android` first.');
}
if (!existsSync(srcRoot)) {
  fail('android-widgets/ not found next to this script.');
}

// 1) Java sources.
const javaDest = join(androidMain, 'java', appIdPath, 'widget');
mkdirSync(javaDest, { recursive: true });
cpSync(join(srcRoot, 'java', appIdPath, 'widget'), javaDest, { recursive: true });

// 2) Resources (layout/drawable/xml/values), merged into res/.
cpSync(join(srcRoot, 'res'), join(androidMain, 'res'), { recursive: true });

// 3) AndroidManifest.xml receivers.
const manifestPath = join(androidMain, 'AndroidManifest.xml');
if (!existsSync(manifestPath)) fail(`missing ${manifestPath}`);
let manifest = readFileSync(manifestPath, 'utf8');

const receivers = [
  {
    name: '.widget.NextPrayerWidgetProvider',
    label: '@string/widget_next_prayer_label',
    info: '@xml/widget_next_prayer_info',
  },
  {
    name: '.widget.TodayWidgetProvider',
    label: '@string/widget_today_label',
    info: '@xml/widget_today_info',
  },
];

let manifestChanged = false;
for (const receiver of receivers) {
  if (manifest.includes(receiver.name)) continue;
  const block = [
    `        <receiver`,
    `            android:name="${receiver.name}"`,
    `            android:exported="true"`,
    `            android:label="${receiver.label}">`,
    `            <intent-filter>`,
    `                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />`,
    `            </intent-filter>`,
    `            <meta-data`,
    `                android:name="android.appwidget.provider"`,
    `                android:resource="${receiver.info}" />`,
    `        </receiver>`,
  ].join('\n');
  if (!manifest.includes('</application>')) {
    fail('AndroidManifest.xml has no </application> anchor.');
  }
  manifest = manifest.replace('</application>', `${block}\n    </application>`);
  manifestChanged = true;
}
if (manifestChanged) writeFileSync(manifestPath, manifest);

// 4) MainActivity plugin registration.
const mainActivityPath = join(androidMain, 'java', appIdPath, 'MainActivity.java');
if (!existsSync(mainActivityPath)) fail(`missing ${mainActivityPath}`);
let mainActivity = readFileSync(mainActivityPath, 'utf8');

if (!mainActivity.includes('RushdWidgetPlugin')) {
  const importLine =
    'import com.alielmestekawy.alrushd.widget.RushdWidgetPlugin;';
  if (!mainActivity.includes('import com.getcapacitor.BridgeActivity;')) {
    fail('MainActivity.java does not import BridgeActivity as expected.');
  }
  mainActivity = mainActivity.replace(
    'import com.getcapacitor.BridgeActivity;',
    `import com.getcapacitor.BridgeActivity;\n\nimport android.os.Bundle;\n\n${importLine}`,
  );

  if (/public class MainActivity extends BridgeActivity \{\s*\}/.test(mainActivity)) {
    // The generated stub: expand it with onCreate.
    mainActivity = mainActivity.replace(
      /public class MainActivity extends BridgeActivity \{\s*\}/,
      [
        'public class MainActivity extends BridgeActivity {',
        '',
        '    @Override',
        '    public void onCreate(Bundle savedInstanceState) {',
        '        // Rushd home-screen widgets: snapshot bridge plugin.',
        '        registerPlugin(RushdWidgetPlugin.class);',
        '        super.onCreate(savedInstanceState);',
        '    }',
        '}',
      ].join('\n'),
    );
  } else if (mainActivity.includes('super.onCreate(')) {
    mainActivity = mainActivity.replace(
      /(\s*)super\.onCreate\(/,
      '$1registerPlugin(RushdWidgetPlugin.class);$1super.onCreate(',
    );
  } else {
    fail('MainActivity.java has no onCreate anchor to register the plugin.');
  }
  writeFileSync(mainActivityPath, mainActivity);
}

console.log('install-android-widgets: widgets installed into android/.');
