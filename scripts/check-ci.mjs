// Rushd CI guards that are cheap enough for every PR:
// 1) all 15 UI languages expose the same non-empty keys/placeholders,
//    and every non-Arabic language has complete localized long-form
//    content (Greats, Hourly Light, Hisn, surah/reciter names);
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

// 1b) Localized long-form content completeness. Arabic is the original
// in data/content.js + data/hisn.js; the other 14 languages each ship
// one lazy module under data/content-i18n/.
const contentLanguages = ['en', 'ur', 'bn', 'ml', 'hi', 'fil', 'fr', 'es', 'tr', 'fa', 'id', 'ms', 'sw', 'ne'];
const expectedContentCounts = {
  wisdom: 43, greats: 100, chapters: 132, meanings: 285, virtues: 21,
  surahs: 114, reciters: 174, tasbih: 12, sources: 18, syncReciters: 3,
};
const countOf = (value) => (Array.isArray(value) ? value.length : Object.keys(value ?? {}).length);
const hasEmptyString = (value) => {
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.some(hasEmptyString);
  if (value && typeof value === 'object') return Object.values(value).some(hasEmptyString);
  return false;
};
for (const code of contentLanguages) {
  const content = (await import(join(root, 'src/data/content-i18n', `content-${code}.js`))).default ?? {};
  for (const [field, expected] of Object.entries(expectedContentCounts)) {
    check(countOf(content[field]) === expected,
      `content-${code}.${field}: expected ${expected}, found ${countOf(content[field])}`);
  }
  check(content.bahtimi?.links?.length === 4, `content-${code}.bahtimi.links: expected 4`);
  check(!hasEmptyString(content), `content-${code}: empty localized string`);
}
const trust = (await import(join(root, 'src/data/trust.js'))).TRUST ?? {};
check(Object.keys(trust).length === 15, `trust: expected 15 languages, found ${Object.keys(trust).length}`);
for (const [code, page] of Object.entries(trust)) {
  check(page.sections?.length === 7 && page.sections.every(([title, body]) => title?.trim() && body?.trim()),
    `trust.${code}: expected 7 non-empty sections`);
}
const swVersion = read('public/sw.js').match(/const VERSION = "([^"]+)"/)?.[1];
const offlineVersion = read('src/lib/offline.js').match(/OFFLINE_VERSION = '([^']+)'/)?.[1];
check(Boolean(swVersion) && swVersion === offlineVersion,
  `cache version mismatch: sw=${swVersion} offline=${offlineVersion}`);
// Localized long-form content chunks must stay out of the service
// worker install precache: precaching all 14 starves the one chunk
// the user needs and leaves Adhkar/Hisn stuck on "loading".
check(read('public/sw.js').includes('LOCALIZED_CONTENT_CHUNK'),
  'sw.js must exclude localized content chunks from install precache');
check(read('src/App.jsx').includes('contentLocaleSlowLang'),
  'App.jsx must stop gating sections on a slow localized-content chunk');
// A stored non-Arabic language starts in "loading" state before any
// fetch begins; the loader must track the in-flight fetch itself or
// a refresh never loads the chunk and meanings stay in English.
check(read('src/App.jsx').includes('contentLocaleLoadRef'),
  'App.jsx must track the in-flight localized-content load explicitly');
check(!read('src/App.jsx').includes("localizedContent.status !== 'error'"),
  'App.jsx must not treat initial "loading" state as a load in flight');
// Calm home (UI/UX P0-1): compact header after the first home open,
// one next-prayer hero, and Hourly Light / Figure of the Day folded
// closed by default below the goal so they never compete with times.
const appSource = read('src/App.jsx');
check(appSource.includes('headerCompact') && appSource.includes('seenHome'),
  'App.jsx must compact the header after the first home open');
check(appSource.includes('next-hero'), 'App.jsx must keep the single next-prayer hero');
for (const needle of ["homeCardIsOpen('wisdom', false)", "homeCardIsOpen('person', false)"]) {
  check(appSource.includes(needle), `App.jsx calm-home default missing: ${needle}`);
}
// Organized More + global search (UI/UX P0-2): four titled groups
// and one search reaching sections, adhkar, surahs and ayahs.
for (const needle of ['MORE_GROUPS', 'more-group', 'globalSearch', 'searchDhikr', 'parseAyahReference', 'openGlobalDhikr', 'openGlobalAyah']) {
  check(appSource.includes(needle), `App.jsx organized-More/global-search missing: ${needle}`);
}
// Light mode + whole-interface text size (UI/UX P0-3): navy/gold
// dark stays the default identity, light is the user's own choice,
// and interface font sizes stay in rem so the root size scales
// every screen (mushaf/adhkar keep their own px controls).
for (const needle of ['applyAppearance', 'normalizeTheme', 'normalizeUiFontSize', 'themeLight', 'uiFontSize', 'appearance-choices']) {
  check(appSource.includes(needle), `App.jsx appearance missing: ${needle}`);
}
check(read('src/main.jsx').includes('appearanceFromStored'),
  'main.jsx must apply the saved appearance before first render');
check(read('index.html').includes('data-theme') || read('index.html').includes('dataset.theme'),
  'index.html must apply the saved theme before first paint');
for (const key of ['appearance', 'themeDark', 'themeLight', 'uiFontSize', 'sizeExtraLarge']) {
  check(referenceKeys.includes(key), `missing appearance string ${key}`);
}
// Optional first-run setup (UI/UX P0-4): three skippable steps
// (language, place, notifications), permission reasons first, no
// account, and existing users migrated past it so they never see it.
for (const needle of ['showOnboarding', 'onboardingStep', 'finishOnboarding', 'normalizeOnboardingDone']) {
  check(appSource.includes(needle), `App.jsx onboarding missing: ${needle}`);
}
const onboardingSource = read('src/components/Onboarding.jsx');
for (const needle of ['onboardingSkipSetup', 'onboardingLanguageWhy', 'onboardingLocationWhy', 'onboardingNotificationsWhy']) {
  check(onboardingSource.includes(needle), `Onboarding.jsx onboarding missing: ${needle}`);
}
check(appSource.includes("React.lazy(() => import('./components/Onboarding.jsx'))"),
  'onboarding must stay lazy so returning visits do not parse it');
check(read('src/lib/onboarding.js').includes('ONBOARDING_STEPS'),
  'onboarding lib must define the three setup steps');
check(read('src/main.jsx').includes('detectLanguage'),
  'main.jsx must preload the device language for a new install');
for (const key of ['onboardingTitle', 'onboardingIntro', 'onboardingStepOf', 'onboardingSkipSetup', 'onboardingSkip', 'onboardingNext', 'onboardingStart', 'onboardingLanguageWhy', 'onboardingLocationWhy', 'onboardingLocationChosen', 'onboardingNotificationsWhy']) {
  check(referenceKeys.includes(key), `missing onboarding string ${key}`);
}
// Counting vibration + full-area tap (UI/UX P0-5): light pulse per
// count, clearer at the target, one Settings off switch, reduced
// motion silences it, and card/screen taps never double-count
// controls (src/lib/haptics.js). Android declares VIBRATE or the
// WebView call silently does nothing in the app.
for (const needle of ['vibrateForCount', 'shouldCountTap', 'tapAnywhereToCount', 'tap-count', 'tasbih-screen', 'normalizeVibration']) {
  check(appSource.includes(needle), `App.jsx counting vibration/tap missing: ${needle}`);
}
check(read('src/lib/haptics.js').includes('prefers-reduced-motion'),
  'haptics lib must respect the reduced-motion preference');
check(read('scripts/install-android-haptics.mjs').includes('android.permission.VIBRATE'),
  'android haptics installer must declare the VIBRATE permission');
check(read('.github/workflows/android-build.yml').includes('install-android-haptics.mjs'),
  'android workflow must install counting vibration');
for (const key of ['vibration', 'vibrationHint', 'tapAnywhereToCount']) {
  check(referenceKeys.includes(key), `missing vibration string ${key}`);
}
// Fixed mini audio player (UI/UX P1-1): root audio elements keep
// playing across sections, one track at a time, with seek/speed/
// previous/next for the library and verse stepping for the Mushaf.
for (const needle of ['mini-player', 'libraryNow', 'startLibrary', 'stopLibrary', 'nowPlaying', 'playbackSpeed', 'seekPosition', 'mediaSession']) {
  check(appSource.includes(needle), `App.jsx mini player missing: ${needle}`);
}
check(!appSource.includes("if (tab !== 'quran') stopSync()"),
  'leaving the Mushaf must not stop synced playback (mini player)');
check(read('src/lib/miniPlayer.js').includes('adjacentSurah'),
  'mini player lib must bound previous/next surah');
for (const key of ['nowPlaying', 'playbackSpeed', 'seekPosition']) {
  check(referenceKeys.includes(key), `missing mini-player string ${key}`);
}
check(appSource.indexOf('id="home-goal"') < appSource.indexOf('id="home-wisdom"')
  && appSource.indexOf('id="home-wisdom"') < appSource.indexOf('id="home-person"'),
  'home section definitions must stay in default order (goal, wisdom, person)');
// Home-card customization (UI/UX P1-2): show/hide + reorder the
// secondary sections from Settings; the prayer hero always stays
// first and the default is the existing calm-home order.
for (const needle of ['visibleHomeCards', 'toggleHomeCardVisibility', 'moveHomeCard', 'home-cards-editor', 'resetHomeCards']) {
  check(appSource.includes(needle), `App.jsx home-card customization missing: ${needle}`);
}
check(read('src/lib/homeLayout.js').includes('HOME_CUSTOM_KEYS'),
  'home layout lib must define the customizable home sections');
for (const key of ['homeCards', 'homeCardsHint', 'moveUp', 'moveDown', 'resetHomeCards']) {
  check(referenceKeys.includes(key), `missing home-card string ${key}`);
}
// Unified ayah menu + hide-other-ayahs focus (UI/UX P1-3): one menu
// per tapped ayah (play/pause/resume, bookmark, copy, share) above
// the tafsir, and an opt-in fade of the other ayahs that only ever
// applies during a synced recitation session.
for (const needle of ['ayah-menu', 'ayah-menu-actions', 'ayahMenuPlay', 'copyAyah', 'shareAyah', 'hideOtherAyahs', 'isAyahDimmed', 'dimmed']) {
  check(appSource.includes(needle), `App.jsx ayah menu/focus missing: ${needle}`);
}
check(read('src/lib/ayahMenu.js').includes('normalizeHideOtherAyahs'),
  'ayah menu lib must keep hide-other-ayahs opt-in');
for (const key of ['ayahMenu', 'copyAyah', 'shareAyah', 'hideOtherAyahs', 'hideOtherAyahsHint']) {
  check(referenceKeys.includes(key), `missing ayah-menu string ${key}`);
}
// Mushaf page themes + pinch zoom (UI/UX P2-1): Madinah cream
// stays the default, other themes are opt-in, and pinch adjusts
// the same font size as the slider inside the same bounds.
for (const needle of ['mushafTheme', 'mushaf-theme-', 'pinchZoomHint', 'pinchFontSize', 'normalizeMushafTheme', 'mushafPointersRef']) {
  check(appSource.includes(needle), `App.jsx mushaf themes/pinch missing: ${needle}`);
}
check(read('src/lib/mushafTheme.js').includes('MUSHAF_THEMES'),
  'mushaf theme lib must define the page themes');
for (const key of ['mushafTheme', 'mushafThemeMadinah', 'mushafThemeNight', 'mushafThemeWhite', 'mushafThemeSepia', 'pinchZoomHint']) {
  check(referenceKeys.includes(key), `missing mushaf-theme string ${key}`);
}
// "I feel…" entry (UI/UX P2-2): feelings only open existing Hisn
// chapters; the lib holds no dua text and entries are the shipped
// items with their own sources.
for (const needle of ['feelings-card', 'feeling-chip', 'iFeel', 'iFeelHint', 'feelingEntries']) {
  check(appSource.includes(needle), `App.jsx I-feel entry missing: ${needle}`);
}
check(read('src/lib/feelings.js').includes('FEELINGS')
  && !/اللهم|يا رب|أعوذ|بسم الله/.test(read('src/lib/feelings.js')),
  'feelings lib must map feelings to chapters without any dua text');
for (const needle of ['duas-card', 'duas-section', 'DUA_CATEGORIES', 'openDuas']) {
  check(appSource.includes(needle), `App.jsx supplications section missing: ${needle}`);
}
check(read('src/lib/feelings.js').includes('DUA_CATEGORIES'),
  'supplications categories must map to Hisn chapters without dua text');
for (const key of ['duas', 'duasHint', 'duaCatDaily', 'duaCatPrayer', 'duaCatMorningNight',
  'duaCatHardship', 'duaCatRepentance', 'duaCatFamily', 'duaCatNature', 'duaCatTravel',
  'duaCatHajj', 'duaCatRemembrance']) {
  check(referenceKeys.includes(key), `missing supplications string ${key}`);
}
for (const key of ['iFeel', 'iFeelHint', 'feelingWorry', 'feelingDistress', 'feelingFear',
  'feelingAnger', 'feelingDebt', 'feelingDifficult', 'feelingRepentance', 'feelingWhispers',
  'feelingPain', 'feelingCalamity', 'feelingLonely', 'feelingDecision', 'feelingInjustice',
  'feelingJoy']) {
  check(referenceKeys.includes(key), `missing I-feel string ${key}`);
}
// Spoken qibla guidance (UI/UX P2-3): local device voice only,
// compass heading session-only and never stored.
for (const needle of ['qibla-voice', 'qiblaSpoken', 'startQiblaGuidance',
  'stopQiblaGuidance', 'deviceorientationabsolute']) {
  check(appSource.includes(needle), `App.jsx spoken qibla guidance missing: ${needle}`);
}
check(read('src/lib/qiblaVoice.js').includes('localService === true'),
  'qibla voice must only use a local device voice');
check(!/localStorage[^\n]*[Hh]eading/.test(appSource),
  'compass heading must never be stored');
for (const key of ['qiblaSpoken', 'qiblaSpeakDirection', 'qiblaStartGuidance',
  'qiblaStopGuidance', 'qiblaVoiceNote', 'qiblaVoiceUnavailable', 'qiblaBearing',
  'qiblaTurnRight', 'qiblaTurnLeft', 'qiblaFacing', 'qiblaCompassUnavailable',
  'dirNorth', 'dirNorthEast', 'dirEast', 'dirSouthEast', 'dirSouth',
  'dirSouthWest', 'dirWest', 'dirNorthWest']) {
  check(referenceKeys.includes(key), `missing spoken-qibla string ${key}`);
}
for (const key of ['hifzTest', 'hifzHint', 'hifzRevealAll', 'hifzHideAll',
  'hifzKnown', 'hifzReview', 'hifzHidden', 'hifzProgress']) {
  check(referenceKeys.includes(key), `missing memorization-test string ${key}`);
}
// Recorded adhkar voice: streamed from the Hisn source on tap only.
// Additions with no Hisn recording in their wording carry the
// app-generated voice files (disclosed as generated, 2026-12-29);
// device speech remains a local-voice-only last fallback.
for (const needle of ['recordedAudioUrl(item)', 'generatedAudioUrl(item)', 'dhikrAudioRef',
  'dhikrVoiceAvailable(a, adhkarVoiceAvailable)',
  'dhikrVoiceAvailable(item, adhkarVoiceAvailable)']) {
  check(appSource.includes(needle), `App.jsx recorded adhkar voice missing: ${needle}`);
}
const adhkarVoiceLib = read('src/lib/adhkarVoice.js');
check(adhkarVoiceLib.includes('hisnmuslim') && adhkarVoiceLib.includes('localService === true'),
  'adhkar voice must keep the Hisn source pattern and local-voice fallback rule');
check(bundles.ar.adhkarVoiceNote.includes('hisnmuslim.com')
  && bundles.en.adhkarVoiceNote.includes('hisnmuslim.com')
  && bundles.ar.adhkarVoiceNote.includes('مولّد')
  && bundles.en.adhkarVoiceNote.includes('generated'),
  'adhkar voice note must disclose Hisn streaming and the generated voice');
for (const file of ['x2', 'x3', 'x4', 'x5', 'x6', 'x7', 'x8', 'y1', 'y7']) {
  check(existsSync(`public/audio/adhkar-extra/${file}.mp3`),
    `generated adhkar voice file missing: ${file}.mp3`);
}
// Meaning voice (Ali, 2026-12-29): free app-generated voice in the
// 14 non-Arabic languages with honest disclosure; button on all four
// adhkar surfaces, lazy duplicate map, cache-on-play in the service
// worker, and the ~292MB folder excluded from the Android bundle
// (streamed from the live site instead).
check((appSource.match(/labelKey="listenMeaning"/g) ?? []).length === 4
  && referenceKeys.includes('listenMeaning')
  && appSource.includes("import('./data/meaning-voice-map.js')")
  && existsSync(join(root, 'src/data/meaning-voice-map.js'))
  && read('src/data/meaning-voice-map.js').includes('meaningAudioUrl'),
  'meaning voice must stay on all four adhkar surfaces in all 15 languages');
check(bundles.ar.adhkarVoiceNote.includes('استمع للمعنى')
  && bundles.en.adhkarVoiceNote.includes('Listen to meaning'),
  'adhkar voice note must disclose the generated meaning voice');
const swSource = read('public/sw.js');
check(swSource.includes('audio\\/meaning') && swSource.includes('ar-rushd-v35'),
  'service worker must cache meaning voice on play (never precache)');
// Approved full-logo identity (Ali, 2026-12-29): PWA/favicon/
// apple-touch/share icons carry the complete logo picture, and the
// Android build installs the committed launcher icons over the
// generated defaults.
for (const file of ['public/icons/icon-192.png', 'public/icons/icon-512.png',
  'public/icons/maskable-512.png', 'public/icons/apple-touch-icon.png',
  'public/og-image.png', 'android-icons/mipmap-xxxhdpi/ic_launcher.png',
  'android-icons/mipmap-anydpi-v26/ic_launcher.xml',
  'scripts/install-android-icons.mjs']) {
  check(existsSync(join(root, file)), `logo icon file missing: ${file}`);
}
check(read('public/favicon.svg').includes('data:image/png;base64,'),
  'favicon must embed the approved logo');
// Icon cache-busting (2026-12-29): installed PWAs kept the old
// crescent because icon URLs never changed, so every manifest/index/
// precache icon reference carries ?v=2 and the SW cache version bumped.
for (const [name, source] of [['index.html', read('index.html')],
  ['manifest', read('public/manifest.webmanifest')],
  ['sw.js', swSource], ['offline.js', read('src/lib/offline.js')]]) {
  check(!/\/(?:icons\/(?:icon-192|icon-512|maskable-512|apple-touch-icon)\.png|favicon\.svg|og-image\.png|manifest\.webmanifest)["']/.test(source),
    `${name} has an unversioned icon/manifest reference (needs ?v=2)`);
}
check(read('src/lib/offline.js').includes('ar-rushd-v35'),
  'offline cache version must match the service worker');
// Offline audio downloads (Ali, 2027-01-02): explicit downloads live
// in their own cache that updates/core-pack delete never wipe, only
// documented sources are downloadable, lectures stay streaming-only.
check(swSource.includes('rushd-audio-downloads-v1')
  && read('src/lib/audioDl.js').includes('rushd-audio-downloads-v1')
  && read('src/lib/audioDl.js').includes('cdn\\.mp3quran\\.net')
  && read('src/lib/audioDl.js').includes('hisnmuslim\\.com')
  && read('src/components/AudioShareButton.jsx').includes('DownloadButton') && appSource.includes('DlCard')
  && referenceKeys.includes('downloadAudio') && referenceKeys.includes('offlineAudio'),
  'offline audio downloads must stay wired with their own protected cache');
// Prayer tracker blank page (Ali, 2026-12-29): trackerDateObj was
// used but never defined, so opening the tracker threw and blanked
// the app. The date object must stay defined from the safe date,
// and the section stays behind an error boundary.
check(appSource.includes('const trackerDateObj = new Date(`${trackerDate}T12:00:00`);')
  && appSource.includes('<SectionErrorBoundary'),
  'prayer tracker must define its date object and keep its error boundary');
const androidBuildWorkflow = read('.github/workflows/android-build.yml');
check(androidBuildWorkflow.includes('node scripts/install-android-icons.mjs'),
  'Android build must install the Rushd launcher icons');
check(androidBuildWorkflow.includes('rm -rf dist/audio/meaning')
  && androidBuildWorkflow.includes('VITE_RUSHD_ANDROID'),
  'Android build must exclude meaning-voice MP3s and stream them');
// Adhan voices (2026-12-29): licensed recordings only, with source
// and licence in the lazy section; famous recordings without express
// permission and the old unidentified stream stay out. The selected
// voice is device-saved and tied to prayer notifications; Android
// bundles the same recordings as raw channel sounds at build time.
for (const needle of ['AdhanSection', 'adhanVoice', 'playAdhanVoice',
  'adhanNotificationVoice', 'VITE_RUSHD_ANDROID_ADHAN_SOUNDS']) {
  check(appSource.includes(needle), `App.jsx adhan voices missing: ${needle}`);
}
const adhanSection = read('src/components/AdhanSection.jsx');
for (const needle of ['CC0 1.0', 'CC BY 3.0', 'CC BY 4.0',
  'commons.wikimedia.org/wiki/File:', 'freesound.org/people/RTB45/sounds/705292',
  'creativecommons.org']) {
  check(adhanSection.includes(needle), `AdhanSection licence/source missing: ${needle}`);
}
for (const [name, source] of [['App.jsx', appSource], ['lib/adhan.js', read('src/lib/adhan.js')],
  ['AdhanSection.jsx', adhanSection], ['privacy', read('public/privacy/index.html')]]) {
  check(!source.includes('cdn.aladhan.com'), `${name} must not use the unlicensed adhan CDN`);
}
check(read('src/lib/nativeNotifications.js').includes('prayerAdhanChannelId'),
  'native notifications must give each adhan voice its own prayer channel');
check(read('scripts/install-android-adhan-sounds.mjs').includes('ADHAN_SOUND_FILES'),
  'android adhan sound installer is missing');
for (const key of ['adhanSection', 'adhanHint', 'adhanFamousLimit', 'adhanChoose',
  'adhanChooseVoice', 'adhanSelected', 'adhanLicense', 'adhanVoiceAaqib',
  'adhanVoiceProphetsMosque', 'adhanVoiceAdam', 'adhanVoiceGalata',
  'adhanVoiceMecca', 'adhanVoiceMalmoFajr', 'adhanVoiceMarrakech',
  'adhanUnnamedMuezzin', 'adhanPreviewError', 'adhanNotificationVoice',
  'adhanNotificationNote', 'adhanOpenNotifications']) {
  check(referenceKeys.includes(key), `missing adhan string ${key}`);
}
check(bundles.ar.adhanFamousLimit.includes('إذنًا صريحًا')
  && bundles.en.adhanFamousLimit.includes('express permission'),
  'adhan famous-voice limit must be explicit in Arabic and English');
// Ibtihalat was removed at Ali's request (2026-12-29): the section,
// its component, More/search destination and its strings stay out.
// Reciter search (Ali, 2026-12-29/30): the 174-name audio library
// searches by name in all 15 languages through an app-built list —
// Android Chrome (browser and installed PWA) broke <datalist>, so it
// must not return. The two synced-recitation pickers choose between
// only three reciters, so Ali asked for no search box there.
const reciterPickerSource = read('src/components/ReciterPicker.jsx');
check((appSource.match(/<ReciterPicker/g) ?? []).length === 2
  && (appSource.match(/\{syncedPicker\(\)\}/g) ?? []).length === 2
  && (appSource.match(/search=\{false\}/g) ?? []).length === 1
  && !/<datalist[\s>]/.test(reciterPickerSource)
  && reciterPickerSource.includes('role="listbox"')
  && reciterPickerSource.includes('onClick={() => choose(item)}')
  && reciterPickerSource.includes('onClick={clear}')
  && reciterPickerSource.includes('clearReciterSearch')
  && existsSync(join(root, 'src/lib/reciterPicker.js'))
  && !appSource.includes('syncReciterQuery')
  && referenceKeys.includes('reciterSearch') && referenceKeys.includes('clearSearch')
  && read('src/lib/moreSearch.js').includes('filterReciters')
  && appSource.includes("import('./data/reciter-names-i18n.js')")
  && existsSync(join(root, 'src/data/reciter-names-i18n.js')),
  'reciter combobox must stay in the audio library only, in all 15 languages');
// Recitation versions (Ali, 2026-12-30): only his five named
// reciters — four with complete MP3Quran versions, al-Bahtimi with
// no complete mushaf — get a version list, in the audio library
// only; the synced pickers and the other 170 reciters stay untouched.
check(reciterPickerSource.includes('VARIANT_NAMES')
  && reciterPickerSource.includes('vs?.length > 1')
  && appSource.includes('vs={RECITERS[reciterIdx]?.variants}')
  && existsSync(join(root, 'src/lib/reciterVariants.js'))
  && reciterPickerSource.includes('archival1967'),
  'recitation version list must stay for the named reciters in the audio library');
// Share a dhikr / Hourly Light / Figure of the Day (Ali,
// 2026-12-30): drawn story image (heading, text, source, logo,
// tagline, rushd.day) through the native share sheet — stories
// drop shared text — with text share/copy fallback, on Hourly
// Light, Figure of the Day (name + summary + Greats source note)
// and all four dhikr surfaces. The image module stays lazy so the
// initial bundle does not carry it.
check((appSource.match(/\{dhikrShare\((?:a|item)\)\}/g) ?? []).length === 4
  && appSource.includes("title={tr('lightOfHour')}")
  && appSource.includes("title={tr('personOfDay')}")
  && appSource.includes("heading={personName} text={personSummary} source={tr('greatsSourceNote')}")
  && read('src/lib/shareImage.js').includes('headingFitted')
  && appSource.includes('shareLib.shareBody')
  && appSource.includes("import('./lib/shareImage.js')")
  && existsSync(join(root, 'src/lib/share.js'))
  && existsSync(join(root, 'src/lib/shareImage.js'))
  && read('src/lib/share.js').includes("SHARE_URL = 'https://rushd.day'")
  && read('src/lib/share.js').includes('nav.share')
  && read('src/lib/share.js').includes('clipboard.writeText')
  && read('src/lib/shareImage.js').includes('canShare')
  && read('src/lib/shareImage.js').includes('files: [file]')
  && read('src/lib/shareImage.js').includes('rushd.day')
  && read('src/lib/shareImage.js').includes('icon-512.png')
  && referenceKeys.includes('share') && referenceKeys.includes('copied'),
  'share image button must stay on Hourly Light, Figure of the Day and all dhikr surfaces, in all 15 languages');
// Bottom bar (Ali, 2026-12-30): Tasbih beside Adhkar in the bottom
// bar; Hisn al-Muslim inside More (tools group), still reachable
// by global search and with a back button to More.
check(appSource.includes("['adhkar', 'adhkar', 'adhkar'], ['tasbih', 'tasbih', 'beads'], ['more', 'more', 'more']")
  && !appSource.includes("['hisn', 'hisn', 'hisn'], ['more'")
  && appSource.includes("['hisn', 'hisn', 'hisn']")
  && read('src/lib/moreSearch.js').includes("items: ['hisn', 'duas', 'adhan', 'qibla', 'greats']")
  && appSource.includes("{ id: 'tasbih', label: tr('tasbih')"),
  'Tasbih must stay in the bottom bar and Hisn inside More');
// Sermons & lectures (Ali, 2026-12-30): Sheikh ibn Baz alone, by his
// foundation's written permission — source named in the section and
// on every item, complete recordings streamed from the official
// files host, original page linked, index lazy (never initial).
check(appSource.includes("React.lazy(() => import('./components/LecturesSection.jsx'))")
  && appSource.includes('startLecture')
  && !appSource.includes("from './data/binbaz-lectures.js'")
  && existsSync(join(root, 'src/components/LecturesSection.jsx'))
  && existsSync(join(root, 'src/data/binbaz-lectures.js'))
  && existsSync(join(root, 'src/lib/lectures.js'))
  && read('src/components/LecturesSection.jsx').includes('binbaz.org.sa')
  && read('src/lib/lectures.js').includes('files.zadapps.info')
  && referenceKeys.includes('lectures'),
  'lectures section must stay lazy, sourced, and streamed from the official host');
check(!appSource.includes('IbtihalatSection') && !appSource.includes("'ibtihalat'")
  && !read('src/lib/moreSearch.js').includes("'ibtihalat'")
  && !existsSync(join(root, 'src/components/IbtihalatSection.jsx'))
  && !referenceKeys.some((key) => key.startsWith('ibtihalat')),
  'removed ibtihalat section must stay removed');
// Tablet + landscape two-column layout (UI/UX P1-4): wide screens
// split home and card lists into two columns, short landscape
// reclaims height, and the Mushaf stays one readable column.
for (const needle of ['home-layout', 'home-secondary', 'adhkar-page', 'hisn-page', 'greats-page', 'library-page', 'trust-page', 'quran-page']) {
  check(appSource.includes(needle), `App.jsx two-column layout missing: ${needle}`);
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
  'install-android-adhan-sounds.mjs',
  'VITE_RUSHD_ANDROID_ADHAN_SOUNDS',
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
check(css.includes('.more-group-title') && css.includes('.global-result'),
  'organized-More group / global-search styles are missing');
check(css.includes('html[data-theme="light"]') && css.includes('.appearance-choices'),
  'light-mode / appearance-control styles are missing');
check(read('src/components/Onboarding.css').includes('.onboarding-card') && read('src/components/Onboarding.css').includes('.onboarding-dots'),
  'first-run setup styles are missing');
check(css.includes('.tap-count') && css.includes('.tasbih-screen'),
  'full-area counting tap styles are missing');
check(css.includes('.mini-player') && css.includes('.has-mini-player'),
  'fixed mini audio player styles are missing');
check(css.includes('.home-cards-editor') && css.includes('.home-card-move'),
  'home-card customization editor styles are missing');
check(css.includes('.ayah-menu-actions') && css.includes('.mushaf-ayah.dimmed'),
  'unified ayah menu / hide-other-ayahs styles are missing');
check(css.includes('@media (min-width:820px)') && css.includes('.home-layout{display:grid')
  && css.includes('.quran-page{max-width:860px'),
  'tablet/landscape two-column layout styles are missing');
check(css.includes('.mushaf-theme-night') && css.includes('.mushaf-theme-white')
  && css.includes('.mushaf-theme-sepia') && css.includes('.mushaf-theme-choice'),
  'mushaf page theme styles are missing');
check(css.includes('.feelings-chips') && css.includes('.feeling-chip.active'),
  'I-feel chip styles are missing');
const adhanCss = read('src/components/AdhanSection.css');
check(adhanCss.includes('.adhan-card.selected') && adhanCss.includes('.adhan-limit'),
  'adhan voice styles are missing');
check(css.includes('.qibla-voice') && css.includes('.qibla-guidance'),
  'spoken qibla guidance styles are missing');
check(css.includes('.hifz-test-card') && css.includes('.mushaf-ayah.hifz-hidden .hifz-rest')
  && css.includes('.translation.hifz-hidden'),
  'memorization self-test styles are missing');
check(css.includes('.empty-state') && css.includes('.loading-state')
  && css.includes('.completion-note') && css.includes('.skeleton-bar'),
  'empty / loading / calm-completion state styles are missing');
const pxFontSizes = [...css.matchAll(/font-size:[^;}]+/g)]
  .map((match) => match[0])
  .filter((decl) => decl.includes('px') && !decl.includes('--adhkar-font'));
check(pxFontSizes.length === 0,
  `interface font-size must stay in rem for whole-interface scaling: ${pxFontSizes.join(', ')}`);
check(css.includes('.topbar.compact') && css.includes('.collapsible-toggle'),
  'calm-home compact header / collapsible card styles are missing');
check(/button\{[^}]*min-height:44px/.test(css), 'buttons must keep a 44px minimum height');
const smallTargets = [...css.matchAll(/min-height:(\d+(?:\.\d+)?)px/g)]
  .map((match) => Number(match[1]))
  .filter((value) => value > 0 && value < 44);
check(smallTargets.length === 0, `CSS min-height below 44px found: ${smallTargets.join(', ')}`);


// Madinah mushaf (2026-12-30): Arabic mushaf text/font/search are the
// official KFGQPC Unicode Hafs v3.0 data/font shipped locally; the
// old AlQuran Cloud Arabic editions must not return. Meaning
// translations are QuranEnc (below); tafsir and synced recitation
// still use AlQuran Cloud.
{
  const quranApi = read('src/lib/quranApi.js');
  const offline = read('src/lib/offline.js');
  check(!quranApi.includes('quran-uthmani') && !quranApi.includes('quran-simple')
    && !offline.includes('quran-uthmani'),
  'Arabic mushaf text/search must stay on the official KFGQPC local data');
  check(quranApi.includes('kfgqpc-hafs-v30') && offline.includes('kfgqpc-hafs-v30')
    && read('src/index.css').includes("font-family:'kfgqpc_hafs_v3'")
    && existsSync(join(root, 'public/fonts/kfgqpc_hafs_v30.ttf'))
    && existsSync(join(root, 'public/fonts/KFGQPC-HAFS-LICENSE.txt'))
    && existsSync(join(root, 'public/quran/kfgqpc-hafs-v30/search-ar.json'))
    && existsSync(join(root, 'public/quran/kfgqpc-hafs-v30/surah-001.json'))
    && existsSync(join(root, 'public/quran/kfgqpc-hafs-v30/surah-114.json')),
  'KFGQPC font, licence and local mushaf data must ship');
  check(swSource.includes('/fonts/kfgqpc_hafs_v30.ttf')
    && offline.includes('/fonts/kfgqpc_hafs_v30.ttf'),
  'service worker and offline core pack must precache the KFGQPC font');
}

// QuranEnc meaning translations (2026-12-30): one approved
// translation per non-Arabic language (Filipino/Nepali included),
// unmodified with footnotes and title/publisher/version attribution;
// the catalogue stays lazy, the service worker is network-first for
// QuranEnc so updates arrive, and the version-check script ships.
{
  const quranApi = read('src/lib/quranApi.js');
  check(existsSync(join(root, 'src/lib/quranEnc.js'))
    && existsSync(join(root, 'scripts/check-quranenc-translations.mjs'))
    && quranApi.includes("import('./quranEnc.js')")
    && !quranApi.includes("from './quranEnc.js'")
    && appSource.includes('attributionLine(translationMeta)')
    && appSource.includes('translationFootnotes')
    && swSource.includes('quranenc.com'),
  'QuranEnc translations must stay lazy, attributed, and network-first');
  for (const edition of ['en.sahih', 'ur.jalandhry', 'sw.barwani']) {
    check(!quranApi.includes(edition), `${edition} must not return as a meaning translation`);
  }
  // IslamHouse written permission (2026-12-31): attribution wherever
  // the translation itself appears (search results, offline pack —
  // not the Trust page alone), texts not under MIT, and no QuranEnc
  // data files committed (fetched from QuranEnc's APIs instead).
  check(appSource.includes('attributionLine(searchMeta.v)')
    && appSource.includes('attributionLine(searchMeta.g)')
    && appSource.includes('offlineState.quran.translationTitle')
    && quranApi.includes('translationMeta: null')
    && existsSync(join(root, 'NOTICE'))
    && read('NOTICE').includes('المصدر: QuranEnc.com')
    && read('LICENSE').includes('NOT covered by the MIT licence')
    && read('.gitignore').includes('*quranenc*.csv'),
  'IslamHouse permission conditions must stay implemented and documented');
  const repoFiles = [];
  const walkRepo = (dir) => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (['node_modules', 'dist', '.git'].includes(entry.name)) continue;
      if (entry.isDirectory()) walkRepo(`${dir}${entry.name}/`);
      else repoFiles.push(`${dir}${entry.name}`);
    }
  };
  walkRepo('');
  check(!repoFiles.some((f) => /\.csv$/i.test(f)),
    'no CSV data files may be committed (QuranEnc texts are fetched from its APIs)');
}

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
console.log(`check-ci: ${languageFiles.length} languages × ${referenceKeys.length} keys, ${contentLanguages.length} localized content modules, trust/cache versions, Android wiring, a11y invariants and bundle budget OK.`);
