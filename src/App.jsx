// Rushd (رشد) — free, open-source Islamic companion.
// No donations, no ads, no accounts, no tracking. All state lives in
// localStorage on the user's device. Data modules are imported as
// namespaces and every field is normalized defensively, so partial or
// evolving data files never crash the UI.
import React, { useEffect, useMemo, useRef, useState } from 'react';
// Heavy data modules (Hisn, content, Qur'an metadata, trust texts) are
// loaded lazily below, after the home screen is up, instead of being
// parsed before first paint (2026-12-28 performance fix). The service
// worker precaches every chunk, so they still work offline.
import * as prayerLib from './lib/prayer.js';
import * as quranApi from './lib/quranApi.js';
import * as notifLib from './lib/notifications.js';
import * as adhanLib from './lib/adhan.js';
import * as locationLib from './lib/location.js';
import * as adhkarVoice from './lib/adhkarVoice.js';
import * as dailyGoal from './lib/dailyGoal.js';
import * as prayerTrackerLib from './lib/prayerTracker.js';
import * as khatmahLib from './lib/khatmah.js';
import * as ramadanLib from './lib/ramadan.js';
import * as familyLib from './lib/familyKhatmah.js';
import * as widgetLib from './lib/widgetSnapshot.js';
import * as storageLib from './lib/storage.js';
import * as homeLayoutLib from './lib/homeLayout.js';
import * as moreSearchLib from './lib/moreSearch.js';
import * as appearanceLib from './lib/appearance.js';
import * as onboardingLib from './lib/onboarding.js';
import * as hapticsLib from './lib/haptics.js';
import * as miniPlayerLib from './lib/miniPlayer.js';
import * as ayahMenuLib from './lib/ayahMenu.js';
import * as feedbackLib from './lib/feedbackStates.js';
import { feedbackMailto } from './lib/feedback.js';
import * as mushafThemeLib from './lib/mushafTheme.js';
import * as qiblaVoiceLib from './lib/qiblaVoice.js';
import * as hifzTestLib from './lib/hifzTest.js';
import * as shareLib from './lib/share.js';
import { hisnMeaningSource } from './lib/hisnMeanings.js';
import { LANGUAGES, dirOf, loadStringBundle, translateFrom } from './i18n.js';
import { loadContentLocale } from './data/content-i18n/index.js';

// The adhan catalogue (source/licence metadata for every recording)
// and the Android notification bridge are lazy chunks: neither is
// needed for the first screen, and keeping both out of the initial
// bundle is what leaves room for the adhan section under the 150KB
// gzip budget without raising it.
const AdhanSection = React.lazy(() => import('./components/AdhanSection.jsx'));
const ReciterPicker = React.lazy(() => import('./components/ReciterPicker.jsx'));
const LecturesSection = React.lazy(() => import('./components/LecturesSection.jsx'));
const Onboarding = React.lazy(() => import('./components/Onboarding.jsx'));
const AudioShare = React.lazy(() => import('./components/AudioShareButton.jsx'));
const DlCard = React.lazy(() => import('./components/DlCard.jsx'));
let nativeNotifPromise = null;
let offlinePromise = null;
const loadOffline = () => {
  if (!offlinePromise) offlinePromise = import('./lib/offline.js');
  return offlinePromise;
};
const nativeCall = (method, ...args) => {
  if (!nativeNotifPromise) nativeNotifPromise = import('./lib/nativeNotifications.js');
  return nativeNotifPromise.then((m) => m[method](...args)).catch(() => null);
};

/* ------------------------------------------------------------------ */
/* Defensive data normalization                                        */
/* ------------------------------------------------------------------ */
const asArray = (v) => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []);
const pick = (obj, keys, fallback = '') => {
  if (obj == null) return fallback;
  if (typeof obj === 'string') return obj;
  for (const k of keys) if (obj[k] != null && obj[k] !== '') return obj[k];
  return fallback;
};
const textOf = (item) =>
  typeof item === 'string' ? item : pick(item, ['text', 'arabic', 'content', 'title', 'name', 'dhikr', 'quote'], '');
const numOf = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

// Lazy data loaders: each resolves to the same normalized shapes the
// UI used when these modules were static imports. A failed load
// resolves to null and the section shows the error notice with a
// retry on the next visit to the tab (see ensureLazy in App).
const loadHisnData = () => Promise.all([
  import('./data/hisn.js'),
  import('./data/adhkar-extra.js'),
  import('./data/adhkar-virtues.js'),
  import('./lib/feelings.js'),
]).then(([hisnData, adhkarExtra, virtues, feelings]) => ({
  sabah: [...asArray(hisnData.ADHKAR_SABAH), ...asArray(adhkarExtra.ADHKAR_SABAH_EXTRA)],
  masa: [...asArray(hisnData.ADHKAR_MASA), ...asArray(adhkarExtra.ADHKAR_MASA_EXTRA)],
  chapters: asArray(hisnData.HISN_CHAPTERS),
  virtues: virtues.ADHKAR_VIRTUES ?? {},
  feelings,
}));
const loadContentData = () => import('./data/content.js').then((contentData) => ({
  wisdom: asArray(contentData.WISDOM),
  greats: asArray(contentData.GREATS),
  library: asArray(contentData.LIBRARY),
  tasbih: asArray(contentData.TASBIH_LIST).length
    ? asArray(contentData.TASBIH_LIST)
    : ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله', 'أستغفر الله', 'اللهم صلِّ على محمد ﷺ'],
}));
const loadTrustData = () => import('./data/trust.js').then((m) => m.TRUST ?? {});

// Surah names from the source carry Uthmani marks (e.g. U+06E1 in
// عِمۡرَانَ / الأَعۡلَىٰ / الفَجۡرِ / الشَّمۡسِ). Outside the mushaf page the
// device UI font mishandles U+06E1 and the letter bearing it disappears
// (Ali's screenshot, 2026-12-27). Strip vowel/Uthmani marks for display
// names so every letter shows in any font; mushaf ayah text is untouched.
const cleanSurahName = (name) => String(name ?? '')
  .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '')
  .replace(/\u0671/g, 'ا').replace(/\u06CC/g, 'ي').replace(/\u0640/g, '')
  .trim();
const normalizeSurahs = (raw) => Array.from({ length: 114 }, (_, i) => {
  const s = asArray(raw)[i] ?? {};
  const n = numOf(pick(s, ['number', 'n', 'id', 'index'], i + 1), i + 1);
  return {
    n,
    name: cleanSurahName(pick(s, ['nameAr', 'arabicName', 'name', 'title'], `سورة ${n}`)),
    englishName: pick(s, ['englishName', 'nameEn', 'transliteration', 'english'], ''),
    englishNameTranslation: pick(s, ['englishNameTranslation', 'translationEn'], ''),
    ayahs: pick(s, ['ayahs', 'verses', 'ayahCount', 'numberOfAyahs', 'count'], ''),
    revelation: pick(s, ['revelation', 'revelationType', 'type'], ''),
  };
});
// Ayah count per surah (114 surahs, 6,236 ayahs — same source data as
// data/quran.js SURAHS). Kept in the initial bundle, a few hundred
// bytes, so saved reading positions/bookmarks can be validated at
// startup before the Qur'an metadata chunk is loaded.
const AYAH_COUNTS = quranApi.AYAH_COUNTS;
const loadQuranData = () => import('./data/quran.js').then((quranData) => ({
  surahs: normalizeSurahs(quranData.SURAHS),
  reciters: asArray(quranData.RECITERS),
  bahtimi: quranData.BAHTIMI ?? {},
}));

// A saved Qur'an position (last read / bookmark) is only trusted when it
// points at a real surah and ayah; anything else from an older or damaged
// store is dropped instead of breaking the reader. Page/juz/timestamps
// and a short text snippet ride along when known.
const normalizeQuranPosition = (p, { withText = false } = {}) => {
  const surah = Number(p?.surah);
  const ayah = Number(p?.ayah);
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) return null;
  const maxAyah = AYAH_COUNTS[surah - 1] || 0;
  if (!Number.isInteger(ayah) || ayah < 1 || (maxAyah && ayah > maxAyah)) return null;
  const out = { surah, ayah };
  const page = Number(p?.page);
  if (Number.isInteger(page) && page >= 1 && page <= 604) out.page = page;
  const juz = Number(p?.juz);
  if (Number.isInteger(juz) && juz >= 1 && juz <= 30) out.juz = juz;
  const stamp = Number(p?.updatedAt ?? p?.createdAt);
  if (Number.isFinite(stamp) && stamp > 0) out[withText ? 'createdAt' : 'updatedAt'] = stamp;
  if (withText && typeof p?.text === 'string' && p.text.trim()) out.text = p.text.trim().slice(0, 180);
  // A snippet saved from translation search results keeps its
  // QuranEnc attribution (name/version/source) with it, so the
  // bookmarks list never shows translation text unattributed
  // (IslamHouse written permission, 2026-12-31).
  if (withText && out.text && p?.textAttribution?.trim?.()) out.textAttribution = p.textAttribution.trim().slice(0, 300);
  return out;
};
const normalizeBookmarks = (list) => {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .map((b) => normalizeQuranPosition(b, { withText: true }))
    .filter((b) => {
      if (!b) return false;
      const key = `${b.surah}:${b.ayah}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const METHODS = (() => {
  const raw = prayerLib.METHODS;
  if (Array.isArray(raw))
    return raw.map((m) =>
      typeof m === 'string'
        ? { id: m, name: m }
        : { id: pick(m, ['id', 'key', 'value', 'name'], 'MWL'), name: pick(m, ['name', 'label', 'title', 'id'], 'MWL'), nameAr: pick(m, ['nameAr'], '') },
    );
  if (raw && typeof raw === 'object')
    return Object.entries(raw).map(([id, v]) => ({
      id,
      name: typeof v === 'string' ? v : pick(v, ['name', 'label'], id),
    }));
  return [{ id: 'MWL', name: 'Muslim World League' }];
})();

const CITIES = asArray(prayerLib.CITIES).map((c) => ({
  name: pick(c, ['name', 'city', 'label'], ''),
  country: pick(c, ['country'], ''),
  nameEn: pick(c, ['nameEn'], ''),
  countryEn: pick(c, ['countryEn'], ''),
  countryCode: pick(c, ['countryCode'], ''),
  tz: pick(c, ['tz', 'timeZone'], ''),
  lat: Number(pick(c, ['lat', 'latitude'], NaN)),
  lng: Number(pick(c, ['lng', 'lon', 'longitude'], NaN)),
})).filter((c) => c.name && Number.isFinite(c.lat) && Number.isFinite(c.lng));
const cityLabel = (c, lang) => (['ar', 'ur', 'fa'].includes(lang) || !c.nameEn ? c.name : c.nameEn);

const cleanSource = (s) => String(s ?? '').replace(/\s*[—-]\s*\S+\.json\s*$/, '');
const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const FIVE_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

/** Normalize whatever calcPrayerTimes returns into {key: Date}. */
function prayerTimesFor({ lat, lng, date, method, tz, madhab, adjustments }) {
  let raw = null;
  try {
    raw = prayerLib.calcPrayerTimes?.({ lat, lng, date, method, tz, madhab, adjustments });
  } catch {
    raw = null;
  }
  const out = {};
  if (!raw) return out;
  const aliases = {
    fajr: ['fajr', 'Fajr', 'FAJR'],
    sunrise: ['sunrise', 'Sunrise', 'shurooq', 'Shurooq'],
    dhuhr: ['dhuhr', 'Dhuhr', 'zuhr', 'Zuhr', 'noon'],
    asr: ['asr', 'Asr', 'ASR'],
    maghrib: ['maghrib', 'Maghrib', 'sunset'],
    isha: ['isha', 'Isha', 'ISHA'],
  };
  for (const key of PRAYER_KEYS) {
    let v = Array.isArray(raw) ? raw[PRAYER_KEYS.indexOf(key)] : undefined;
    if (v === undefined) for (const a of aliases[key]) if (raw[a] !== undefined) { v = raw[a]; break; }
    if (v && typeof v === 'object' && !(v instanceof Date)) v = pick(v, ['time', 'date', 'value'], null);
    if (v instanceof Date && !Number.isNaN(v)) out[key] = v;
    else if (typeof v === 'number') out[key] = new Date(v);
    else if (typeof v === 'string') {
      const m = v.match(/(\d{1,2}):(\d{2})/);
      if (m) {
        const d = new Date(date);
        d.setHours(Number(m[1]), Number(m[2]), 0, 0);
        out[key] = d;
      }
    }
  }
  return out;
}

/** Qibla bearing in degrees from north; falls back to the great-circle formula. */
function qiblaDegrees(lat, lng) {
  try {
    const v = prayerLib.qiblaBearing?.(lat, lng);
    if (Number.isFinite(Number(v))) return ((Number(v) % 360) + 360) % 360;
  } catch { /* fall through */ }
  const rad = Math.PI / 180;
  const kaaba = { lat: 21.4225, lng: 39.8262 };
  const dLng = (kaaba.lng - lng) * rad;
  const y = Math.sin(dLng);
  const x = Math.cos(lat * rad) * Math.tan(kaaba.lat * rad) - Math.sin(lat * rad) * Math.cos(dLng);
  return ((Math.atan2(y, x) / rad) % 360 + 360) % 360;
}

/* ------------------------------------------------------------------ */
/* Storage (localStorage only — nothing ever leaves the device)        */
/* ------------------------------------------------------------------ */
const STORE_KEY = storageLib.STORE_KEY;
const todayKey = (d = new Date()) => prayerTrackerLib.dateKeyOf(d);

const DEFAULT_STORE = {
  // A new install opens in the device language when Rushd supports
  // it, so first-run setup starts in the user's own language.
  lang: onboardingLib.detectLanguage(
    globalThis.navigator?.languages ?? [globalThis.navigator?.language],
    LANGUAGES.map((l) => l.code),
  ),
  cityName: CITIES[0]?.name ?? 'مكة المكرمة',
  lat: CITIES[0]?.lat ?? 21.4225,
  lng: CITIES[0]?.lng ?? 39.8262,
  method: METHODS[0]?.id ?? 'MWL',
  methodMode: 'auto', // 'auto' = by country/location, 'manual' = method above
  madhab: 'auto', // 'auto' | 'standard' | 'hanafi' (Asr shadow factor)
  prayerAdjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  countryCode: CITIES[0]?.countryCode ?? '',
  tz: CITIES[0]?.tz ?? 'Asia/Riyadh',
  hisnFavs: [], // favorite Hisn chapter indexes
  adhkarFavs: [], // favorite individual dhikr ids (string form), device only
  autoCounterInterval: 2, // seconds per automatic count
  adhkarVoiceRate: 0.9, // local device speech rate, device only
  showTranslit: null, // null = shown for non-Arabic UI until the user chooses; device only
  adhkarFontSize: 'm', // 's' | 'm' | 'l' adhkar text size, device only
  adhan: false,
  adhanVoice: adhanLib.DEFAULT_ADHAN_VOICE_ID, // selected licensed muezzin/field recording — device only
  goals: { pages: 5, ayahs: 5 },
  wird: {}, // { 'YYYY-MM-DD': { prayers:[bool×5], sabah, masa, pages, ayahs } }
  prayerTracker: prayerTrackerLib.emptyTracker(), // { days:{date:{prayer:status}}, qadaBase, qadaDone } — device only
  khatmah: null, // adaptive khatmah plan { startDate, targetDays, startPage, currentPage, log, completions } — device only
  fastingTracker: ramadanLib.emptyFastingTracker(), // { days:{date:status}, qadaBase, qadaDone } — device only
  familyKhatmahs: [], // family khatmahs shared by code; no accounts/server — device only
  imsakMinutes: 10, // precaution minutes before Fajr in the imsakia, device only
  adhkar: {}, // { 'YYYY-MM-DD': { sabah:{i:count}, masa:{i:count} } }
  hisnCounts: {}, // { 'chapterIdx:itemIdx': count } for hisnCountsDate only
  hisnCountsDate: '', // civil day hisnCounts belongs to; a new day resets them
  tasbih: { idx: 0, counts: {}, targets: {}, total: 0, date: '', custom: [] }, // custom: user-added adhkar, device only
  notifications: notifLib.normalizeNotifications(),
  bookmarks: [], // [{ surah, ayah, text?, page?, juz?, createdAt? }] — many, device only
  lastRead: null, // { surah, ayah, page?, juz?, updatedAt? } — resume point, device only
  quranSearchHistory: [], // recent verse searches, device only, newest first
  quranFont: 26, // Mushaf reader font size (px)
  quranBrightness: 100, // Mushaf page brightness % (page only, not device)
  mushafBookmark: null, // { surah, ayah } — the screenshot's save/go-to bookmark
  todos: [], // [{ id, text, date, time, priority:'high'|'normal'|'low', repeat:'once'|'daily'|'weekly'|'monthly', anchorDay, spawnedNextId, done, remind, createdAt }]
  seenHome: false, // full header on first open, compact after — device only
  homeOpen: {}, // { goal|ramadan|wisdom|person: bool } saved card choices — device only
  homeCards: { order: ['quick', 'goal', 'ramadan', 'wisdom', 'person'], hidden: [] }, // home show/hide + order — device only
  onboardingDone: false, // optional 3-step first-run setup; existing stores migrate to true — device only
  theme: 'dark', // 'dark' (navy/gold identity, default) | 'light' — device only
  uiFontSize: 'm', // 's' | 'm' | 'l' | 'xl' whole-interface text size — device only
  vibration: true, // counting vibration (tasbih/adhkar); off in Settings, device only
  hideOtherAyahs: false, // focus: fade other ayahs during synced recitation — opt-in, device only
  mushafTheme: 'madinah', // Mushaf page theme; Madinah cream is the default — device only
  hifzMarks: {}, // { 'surah:ayah': 'known'|'review' } memorization self-test marks — device only, no cloud
};

function normalizeStore(parsed) {
    // Migration (2026-12-28): existing users keep exactly the method
    // and Asr calculation they already had — their stored method
    // becomes a manual choice and the madhab stays 'standard' — until
    // they themselves switch to automatic. New installs start on auto.
    const knownCity = CITIES.find((c) => c.name === parsed.cityName);
    const prayerMigration = {
      methodMode: parsed.methodMode === 'auto' || parsed.methodMode === 'manual' ? parsed.methodMode : 'manual',
      method: METHODS.some((m) => m.id === parsed.method) ? parsed.method : DEFAULT_STORE.method,
      madhab: ['auto', 'standard', 'hanafi'].includes(parsed.madhab) ? parsed.madhab : 'standard',
      prayerAdjustments: prayerLib.normalizeAdjustments?.(parsed.prayerAdjustments) ?? { ...DEFAULT_STORE.prayerAdjustments },
      countryCode: typeof parsed.countryCode === 'string' && parsed.countryCode ? parsed.countryCode : (knownCity?.countryCode ?? ''),
    };
    const wirdNorm = dailyGoal.normalizeWird(parsed.wird);
    return { ...DEFAULT_STORE, ...parsed, ...prayerMigration, prayerTracker: prayerTrackerLib.seedFromWird(parsed.prayerTracker, wirdNorm), tasbih: { ...DEFAULT_STORE.tasbih, ...(parsed.tasbih ?? {}), custom: Array.isArray(parsed.tasbih?.custom) ? parsed.tasbih.custom.filter((x) => typeof x === 'string' && x.trim()) : [] }, todos: Array.isArray(parsed.todos) ? parsed.todos : [], bookmarks: normalizeBookmarks(parsed.bookmarks), lastRead: normalizeQuranPosition(parsed.lastRead), mushafBookmark: normalizeQuranPosition(parsed.mushafBookmark, { withText: true }), quranSearchHistory: Array.isArray(parsed.quranSearchHistory) ? [...new Set(parsed.quranSearchHistory.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()))].slice(0, 8) : [], adhkarFavs: Array.isArray(parsed.adhkarFavs) ? [...new Set(parsed.adhkarFavs.map((x) => String(x)).filter(Boolean))] : [], autoCounterInterval: [1, 2, 3, 5, 10].includes(Number(parsed.autoCounterInterval)) ? Number(parsed.autoCounterInterval) : 2, adhkarVoiceRate: adhkarVoice.normalizeVoiceRate(parsed.adhkarVoiceRate), showTranslit: typeof parsed.showTranslit === 'boolean' ? parsed.showTranslit : null, adhkarFontSize: ['s', 'm', 'l'].includes(parsed.adhkarFontSize) ? parsed.adhkarFontSize : 'm', goals: dailyGoal.normalizeGoals(parsed.goals), wird: wirdNorm, khatmah: khatmahLib.normalizeKhatmah(parsed.khatmah), familyKhatmahs: familyLib.normalizeFamilies(parsed.familyKhatmahs), fastingTracker: ramadanLib.normalizeFastingTracker(parsed.fastingTracker), imsakMinutes: ramadanLib.normalizeImsakMinutes(parsed.imsakMinutes), notifications: notifLib.normalizeNotifications(parsed.notifications), seenHome: parsed.seenHome === true, homeOpen: homeLayoutLib.normalizeHomeOpen(parsed.homeOpen), homeCards: homeLayoutLib.normalizeHomeCards(parsed.homeCards), theme: appearanceLib.normalizeTheme(parsed.theme), uiFontSize: appearanceLib.normalizeUiFontSize(parsed.uiFontSize), onboardingDone: onboardingLib.normalizeOnboardingDone(parsed.onboardingDone), vibration: hapticsLib.normalizeVibration(parsed.vibration), hideOtherAyahs: ayahMenuLib.normalizeHideOtherAyahs(parsed.hideOtherAyahs), mushafTheme: mushafThemeLib.normalizeMushafTheme(parsed.mushafTheme), hifzMarks: hifzTestLib.normalizeHifzMarks(parsed.hifzMarks), adhanVoice: adhanLib.normalizeAdhanVoiceId(parsed.adhanVoice), quranFont: mushafThemeLib.normalizeMushafFont(parsed.quranFont) };
}

// Corrupt bytes are preserved under a backup key before the default
// store can overwrite them (src/lib/storage.js); a store that parses
// but cannot be normalized is treated the same way.
function loadStore() {
  let raw = null;
  try { raw = localStorage.getItem(STORE_KEY); } catch { raw = null; }
  const parsed = storageLib.parseStoredStore(raw);
  if (parsed.status === 'empty') return DEFAULT_STORE;
  if (parsed.status === 'corrupt') {
    storageLib.preserveCorruptRaw(localStorage, raw);
    return DEFAULT_STORE;
  }
  try {
    return normalizeStore(parsed.value);
  } catch {
    storageLib.preserveCorruptRaw(localStorage, raw);
    return DEFAULT_STORE;
  }
}

const emptyWirdDay = dailyGoal.emptyDay;
// Unified daily goal: three equal pillars (prayers, adhkar, Qur'an)
// with a forgiving streak — see src/lib/dailyGoal.js.
/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */
const ICONS = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9h13v-9',
  wird: 'M5 4h14v16H5zM9 9l2 2 4-4M9 15h6',
  adhkar: 'M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  hisn: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  more: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z',
  book: 'M5 4h13v16H5zM5 4c2 0 3 1 3 3v13M8 8h7',
  beads: 'M12 3a9 9 0 1 0 9 9M12 3v4M9 7h6M12 12h.01',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5 13 13l-4.5 2.5L11 11z',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M4.5 4.5l2 2M17.5 17.5l2 2M19.5 4.5l-2 2M6.5 17.5l-2 2',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z',
  library: 'M4 20V6a2 2 0 0 1 2-2h2v16M10 20V4h4v16M16 20l3-15 3 1-3 14M3 20h18',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.5 16.5 21 21',
  back: 'M14 5l-7 7 7 7',
  bookmark: 'M6 3h12v18l-6-4-6 4z',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 4h3.5v16H7zM13.5 4H17v16h-3.5z',
  close: 'M5 5l14 14M19 5L5 19',
  prevTrack: 'M6 5v14M19 5l-9 7 9 7z',
  nextTrack: 'M18 5v14M5 5l9 7-9 7z',
  external: 'M14 4h6v6M20 4 11 13M19 13v7H4V5h7',
  check: 'M4 12.5 9.5 18 20 6.5',
  reset: 'M4 10a8 8 0 1 1-1 6M3 4v6h6',
  pin: 'M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15zM10 21a2 2 0 0 0 4 0',
  todo: 'M5 4h14v16H5zM8.5 12.5l2.5 2.5 4.5-5',
  headphones: 'M4 15v-2.5a8 8 0 0 1 16 0V15M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1zM17 20a3 3 0 0 1-3 2h-2',
  share: 'M12 3v13M7 8l5-5 5 5M5 13v8h14v-8',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 2v2M12 20v2M2 12h2M20 12h2M4.5 4.5l1.5 1.5M18 18l1.5 1.5M19.5 4.5 18 6M6 18l-1.5 1.5',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  pages: 'M7 3h10v18H7zM4 6v15h10',
  tracker: 'M12 21a9 9 0 1 1 9-9M12 7v5l3.5 2M8.5 12.5 11 15l4.5-5',
  download: 'M12 3v12M6.5 10.5 12 16l5.5-5.5M4 20h16',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 1 0 10.5 10.5z',
  heartHand: 'M12 8.2c-.9-1.7-3-2.4-4.6-1.5C5.7 7.6 5.2 9.8 6.3 11.6c1 1.7 3.2 3.2 5.7 4.7 2.5-1.5 4.7-3 5.7-4.7 1.1-1.8.6-4-1.1-4.9-1.6-.9-3.7-.2-4.6 1.5zM3.5 17.5c2.8 2 5.6 3 8.5 3s5.7-1 8.5-3',
  family: 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5M16 11.5a3 3 0 1 0-1.5-5.6M17.5 15.3c2 .4 3.5 2 4 4.7',
  minaret: 'M10 21V9l2-5 2 5v12M7 21h10M8.5 13h7M12 4V2M5 21c1-2 2.5-3 4-3M19 21c-1-2-2.5-3-4-3',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
};
function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] ?? ICONS.home} />
    </svg>
  );
}
function ProgressBar({ value }) {
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin="0" aria-valuemax="100">
      <div className="progress-fill" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}
/* Collapsible secondary home card (UI/UX P0-1, 2026-12-28): the
   next prayer is the single hero, so Ramadan / Hourly Light /
   Figure of the Day / daily goal fold behind a clear header with a
   quiet preview. The toggle is a real button inside the heading,
   with aria-expanded/aria-controls; the body stays in the DOM
   hidden while closed so aria-controls always resolves. */
function CollapsibleCard({ id, title, icon, preview, previewLang, previewDir, open, onToggle, className = '', children }) {
  return (
    <section className={`card collapsible${open ? ' open' : ''} ${className}`.trim()}>
      <h2 className="collapsible-head">
        <button type="button" className="collapsible-toggle" aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <span className="collapsible-title">
            {icon && <Icon name={icon} size={22} />}
            {title}
            {!open && preview && (
              <small className="collapsible-preview" lang={previewLang} dir={previewDir}>{preview}</small>
            )}
          </span>
          <span className="collapsible-chevron" aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
      </h2>
      <div id={id} className="collapsible-body" role="region" aria-label={title} hidden={!open}>{children}</div>
    </section>
  );
}
/* Unified daily goal summary: three equal pillars (prayers, adhkar,
   Qur'an) and the forgiving streak. Counts come from the wird record
   stored on this device only. */
function DailyGoalSummary({ tr, lang, day, goals, streak, onOpen }) {
  const pillars = dailyGoal.pillarProgress(day, goals);
  const percent = dailyGoal.dayPercent(day, goals);
  const rows = [
    ['prayers', pillars.prayers, `${fmtNum(lang, pillars.prayersDone)} / ${fmtNum(lang, 5)}`],
    ['adhkar', pillars.adhkar, `${fmtNum(lang, pillars.adhkarDone)} / ${fmtNum(lang, 2)}`],
    ['quran', pillars.quran, `${fmtNum(lang, pillars.pages)} / ${fmtNum(lang, goals.pages)} ${tr('pages')} · ${fmtNum(lang, pillars.ayahs)} / ${fmtNum(lang, goals.ayahs)} ${tr('ayahs')}`],
  ];
  return (
    <>
      <div className="row spread daily-goal-head">
        <strong>{fmtNum(lang, percent)}%</strong>
        <span>{tr('streak')}: {fmtNum(lang, streak.current)} {tr('days')} · {tr('bestStreak')}: {fmtNum(lang, streak.best)} {tr('days')}</span>
      </div>
      <ProgressBar value={percent} />
      {streak.todayQualifies && <CompletionNote text={tr('goalDoneToday')} />}
      <div className="daily-pillars">
        {rows.map(([label, fraction, count]) => (
          <div key={label} className="daily-pillar">
            <div className="row spread"><span>{tr(label)}</span><span dir="auto">{count}</span></div>
            <ProgressBar value={fraction * 100} />
          </div>
        ))}
      </div>
      {onOpen && <button className="primary" onClick={onOpen}>{tr('dailyGoal')}</button>}
    </>
  );
}
/* Adaptive khatmah plan (fourth P1, 2026-12-28): duration in days and
   mushaf pages; today's quota is recomputed daily from the pages left
   over the days left, so it rises gently when behind and falls when
   ahead. Stored on this device only (src/lib/khatmah.js). */
function KhatmahCard({ tr, lang, plan, lastReadPage, onCreate, onLog, onUndo, onExtend, onDelete, onOpenPage }) {
  const info = khatmahLib.planInfo(plan);
  const [duration, setDuration] = useState(30);
  const [customDays, setCustomDays] = useState('');
  const [startPage, setStartPage] = useState(() => lastReadPage ?? 1);
  const [logCount, setLogCount] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => { setLogCount(info?.quota ?? 0); }, [plan?.currentPage, plan?.targetDays]); // eslint-disable-line react-hooks/exhaustive-deps
  const fmtDate = (key) => {
    if (!key) return '';
    const [y, m, d] = key.split('-').map(Number);
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang,
        { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(y, m - 1, d));
    } catch { return key; }
  };
  if (!info || info.complete) {
    const completions = info?.plan.completions ?? 0;
    return (
      <>
        {info?.complete && <CompletionNote text={tr('khatmahComplete')} />}
        {completions > 0 && (
          <p className="notice">{tr('khatmahCompletions')}: {fmtNum(lang, completions)}</p>
        )}
        <p className="notice">{tr('khatmahNote')}</p>
        <h3>{tr('khatmahDuration')}</h3>
        <div className="khatmah-durations" role="group" aria-label={tr('khatmahDuration')}>
          {khatmahLib.DURATION_PRESETS.map((d) => (
            <button key={d} className={duration === d && !customDays ? 'primary' : 'back'}
              aria-pressed={duration === d && !customDays}
              onClick={() => { setDuration(d); setCustomDays(''); }}>
              {fmtNum(lang, d)} {tr('days')}
            </button>
          ))}
        </div>
        <div className="row spread khatmah-form">
          <label>{tr('khatmahCustom')} ({tr('days')})
            <input type="number" min="1" max="365" dir="ltr" value={customDays}
              onChange={(e) => setCustomDays(e.target.value)} />
          </label>
          <label>{tr('khatmahStartPage')} (1–{fmtNum(lang, khatmahLib.TOTAL_PAGES)})
            <input type="number" min="1" max={khatmahLib.TOTAL_PAGES} dir="ltr" value={startPage}
              onChange={(e) => setStartPage(e.target.value)} />
          </label>
        </div>
        <p className="notice">
          {tr('khatmahTodayQuota')}: {fmtNum(lang, Math.ceil(
            (khatmahLib.TOTAL_PAGES + 1 - Math.min(khatmahLib.TOTAL_PAGES, Math.max(1, Number(startPage) || 1)))
            / Math.max(1, Number(customDays) || duration),
          ))} {tr('pages')}
        </p>
        <button className="primary" onClick={() => onCreate({
          targetDays: Number(customDays) || duration,
          startPage: Number(startPage) || 1,
          completions,
        })}>{info?.complete ? tr('khatmahNew') : tr('khatmahStart')}</button>
      </>
    );
  }
  const statusLabel = {
    ahead: tr('khatmahAhead'), behind: tr('khatmahBehind'),
    onTrack: tr('khatmahOnTrack'), overdue: tr('khatmahOverdue'),
  }[info.status];
  return (
    <>
      <div className="row spread daily-goal-head">
        <strong>{fmtNum(lang, info.percent)}%</strong>
        <span>{fmtNum(lang, info.done)} / {fmtNum(lang, info.total)} {tr('pages')}</span>
      </div>
      <ProgressBar value={info.percent} />
      <p className="khatmah-quota">
        {tr('khatmahTodayQuota')}: <strong>{fmtNum(lang, info.quota)} {tr('pages')}</strong>
        {info.quota > 0 && <>{' '}({tr('page')} {fmtNum(lang, info.quotaFrom)}–{fmtNum(lang, info.quotaTo)})</>}
        {info.todayLogged > 0 && <> · {tr('today')}: {fmtNum(lang, info.todayLogged)} {tr('pages')}</>}
      </p>
      <div className="khatmah-stats">
        <span>{tr('remaining')}: {fmtNum(lang, info.remaining)} {tr('pages')}</span>
        <span>{tr('khatmahDaysLeft')}: {fmtNum(lang, info.daysLeft)} {tr('days')}</span>
        <span>{statusLabel}{info.diff !== 0 && !info.overdue ? ` (${info.diff > 0 ? '+' : ''}${fmtNum(lang, info.diff)})` : ''}</span>
        <span>{tr('khatmahTargetDate')}: {fmtDate(info.targetDate)}</span>
        <span>{tr('khatmahProjected')}: {fmtDate(info.projectedDate)}</span>
        {info.plan.completions > 0 && (
          <span>{tr('khatmahCompletions')}: {fmtNum(lang, info.plan.completions)}</span>
        )}
      </div>
      <div className="row khatmah-actions">
        <button className="primary" onClick={() => onOpenPage(info.plan.currentPage)}>
          <Icon name="book" size={18} /> {tr('khatmahOpen')} · {tr('page')} {fmtNum(lang, info.plan.currentPage)}
        </button>
      </div>
      <div className="row spread khatmah-form">
        <label>{tr('pages')}
          <input type="number" min="1" max={info.remaining} dir="ltr" value={logCount}
            onChange={(e) => setLogCount(e.target.value)} />
        </label>
        <button className="primary" disabled={!(Number(logCount) > 0)}
          onClick={() => onLog(Number(logCount) || 0)}>{tr('khatmahLog')}</button>
      </div>
      <div className="row khatmah-actions">
        {info.plan.log.length > 0 && (
          <button onClick={onUndo}>↺ {tr('khatmahUndo')}</button>
        )}
        <button onClick={() => onExtend(7)}>{tr('khatmahExtend')}</button>
        {confirmDelete ? (
          <span role="alertdialog" aria-label={tr('khatmahDelete')}
            onKeyDown={(e) => { if (e.key === 'Escape') { setConfirmDelete(false); setTimeout(() => document.getElementById('khatmah-delete')?.focus(), 0); } }}>
            <button onClick={() => { setConfirmDelete(false); onDelete(); }}>{tr('khatmahDelete')}؟</button>
            <button autoFocus onClick={() => { setConfirmDelete(false); setTimeout(() => document.getElementById('khatmah-delete')?.focus(), 0); }}>{tr('cancel')}</button>
          </span>
        ) : (
          <button id="khatmah-delete" aria-expanded={confirmDelete} onClick={() => setConfirmDelete(true)}>{tr('khatmahDelete')}</button>
        )}
      </div>
      <p className="notice">{tr('khatmahNote')}</p>
    </>
  );
}
/* Family khatmah by code (second P2, 2026-12-28): 30 ajza' shared
   between relatives through one copyable code — no accounts, no
   server, no live sync. Importing a relative's updated code merges
   their progress here (src/lib/familyKhatmah.js). */
function FamilyKhatmahCard({ tr, lang, families, onChange, onOpenJuz }) {
  const [selectedId, setSelectedId] = useState(() => families[0]?.id ?? null);
  const [selectedJuz, setSelectedJuz] = useState(1);
  const [createTitle, setCreateTitle] = useState('');
  const [createName, setCreateName] = useState('');
  const [importText, setImportText] = useState('');
  const [joinName, setJoinName] = useState('');
  const [message, setMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const family = families.find((f) => f.id === selectedId) ?? families[0] ?? null;
  const summary = family ? familyLib.familySummary(family) : null;
  const code = useMemo(() => (family ? familyLib.encodeFamilyCode(family) : ''), [family]);
  useEffect(() => {
    if (family && family.id !== selectedId) setSelectedId(family.id);
  }, [family, selectedId]);
  const update = (next) => { if (next) onChange(familyLib.replaceFamily(families, next)); };
  const create = () => {
    const created = familyLib.createFamily({
      title: createTitle.trim() || tr('familyKhatmah'),
      name: createName,
    });
    if (!created) return;
    if (families.length >= familyLib.MAX_FAMILIES) { setMessage(tr('familyLimitReached')); return; }
    onChange([created, ...families]);
    setSelectedId(created.id);
    setCreateTitle(''); setCreateName(''); setMessage('');
  };
  const importCode = () => {
    const incoming = familyLib.decodeFamilyCode(importText);
    if (!incoming) { setMessage(tr('familyInvalidCode')); return; }
    const merged = familyLib.mergeFamily(families, incoming);
    if (!merged.family) { setMessage(tr('familyLimitReached')); return; }
    onChange(merged.list);
    setSelectedId(merged.family.id);
    setImportText('');
    setMessage(tr('familyImported'));
  };
  const copyText = async (text, doneMessage) => {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(doneMessage);
    } catch {
      setMessage(text);
    }
  };
  const shareCode = async () => {
    const text = `${tr('familyShareText')}\n${code}`;
    try {
      if (navigator.share) { await navigator.share({ title: family?.title || tr('familyKhatmah'), text }); return; }
      throw new Error('no-share');
    } catch (e) {
      if (e?.name === 'AbortError') return;
      await copyText(text, tr('familyCodeCopied'));
    }
  };
  const juzInfo = summary?.ajza[selectedJuz - 1] ?? null;
  const mine = family?.participants.find((p) => p.id === family.selfId) ?? null;
  const myClaimed = Boolean(mine?.claimed.includes(selectedJuz));
  const myDone = Boolean(mine?.done.includes(selectedJuz));
  const names = (people) => people.map((p) => p.name).join('، ');
  return (
    <>
      <p className="notice">{tr('familyKhatmahNote')}</p>
      {message && <p className="notice family-message" role="status">{message}</p>}
      {families.length > 1 && (
        <div className="family-switch" role="group" aria-label={tr('familyKhatmah')}>
          {families.map((f) => (
            <button key={f.id} className={family?.id === f.id ? 'primary' : 'back'}
              aria-pressed={family?.id === f.id}
              onClick={() => { setSelectedId(f.id); setConfirmDelete(false); }}>
              {f.title || tr('familyKhatmah')}
            </button>
          ))}
        </div>
      )}
      {family && summary && (
        <section className="family-detail">
          <h3>{family.title || tr('familyKhatmah')}</h3>
          <div className="row spread daily-goal-head">
            <strong>{fmtNum(lang, summary.percent)}%</strong>
            <span dir="ltr">{fmtNum(lang, summary.doneCount)} / {fmtNum(lang, familyLib.TOTAL_AJZA)}</span>
          </div>
          <ProgressBar value={summary.percent} />
          {summary.complete && <CompletionNote text={tr('familyComplete')} />}
          <div className="khatmah-stats">
            <span>{tr('familyDoneAjza')}: {fmtNum(lang, summary.doneCount)}</span>
            <span>{tr('familyClaimedAjza')}: {fmtNum(lang, summary.claimedCount)}</span>
            <span>{tr('familyRemainingAjza')}: {fmtNum(lang, summary.remainingCount)}</span>
            <span>{tr('familyParticipants')}: {fmtNum(lang, family.participants.length)}</span>
          </div>
          {summary.conflicts.length > 0 && (
            <p className="notice family-conflict" role="alert">
              {tr('familyConflict').replace('{list}', summary.conflicts.map((j) => fmtNum(lang, j)).join('، '))}
            </p>
          )}
          {!mine && (
            <div className="family-join">
              <h4>{tr('familyJoinAs')}</h4>
              <p className="notice">{tr('familyNoSelf')}</p>
              <div className="row family-actions">
                {family.participants.map((p) => (
                  <button key={p.id} onClick={() => update(familyLib.setSelf(family, p.id))}>
                    {p.name} · {tr('familyThisIsMe')}
                  </button>
                ))}
              </div>
              <div className="row family-form">
                <label>{tr('yourName')}
                  <input type="text" value={joinName} maxLength={60}
                    onChange={(e) => setJoinName(e.target.value)} />
                </label>
                <button className="primary" disabled={!joinName.trim()}
                  onClick={() => { update(familyLib.addParticipant(family, joinName)); setJoinName(''); }}>
                  {tr('familyAddMe')}
                </button>
              </div>
            </div>
          )}
          <h4>{tr('ajza')}</h4>
          <div className="family-grid" role="group" aria-label={tr('ajza')}>
            {summary.ajza.map((a) => {
              const state = a.done ? 'done' : a.claimed ? 'claimed' : 'available';
              const owner = a.doneBy[0] ?? a.claimedBy[0] ?? null;
              const label = `${tr('juz')} ${fmtNum(lang, a.juz)} · ${a.done
                ? tr('familyJuzDoneBy').replace('{name}', names(a.doneBy))
                : a.claimed
                  ? tr('familyJuzClaimedBy').replace('{name}', names(a.claimedBy))
                  : tr('familyJuzAvailable')}`;
              return (
                <button key={a.juz} type="button"
                  className={`family-juz ${state}${selectedJuz === a.juz ? ' selected' : ''}${owner?.id === family.selfId ? ' mine' : ''}`}
                  aria-pressed={selectedJuz === a.juz} aria-label={label} title={label}
                  onClick={() => setSelectedJuz(a.juz)}>
                  <strong>{a.done ? '✓ ' : ''}{fmtNum(lang, a.juz)}</strong>
                  {owner && <small>{owner.name}</small>}
                </button>
              );
            })}
          </div>
          {juzInfo && (
            <div className="family-juz-detail">
              <strong>{tr('juz')} {fmtNum(lang, selectedJuz)}</strong>
              <span>{juzInfo.done
                ? tr('familyJuzDoneBy').replace('{name}', names(juzInfo.doneBy))
                : juzInfo.claimed
                  ? tr('familyJuzClaimedBy').replace('{name}', names(juzInfo.claimedBy))
                  : tr('familyJuzAvailable')}</span>
              <div className="row family-actions">
                <button onClick={() => onOpenJuz(selectedJuz)}>
                  <Icon name="book" size={18} /> {tr('familyOpenJuz')}
                </button>
                {mine && !myClaimed && (
                  <button className="primary" onClick={() => update(familyLib.claimJuz(family, selectedJuz))}>
                    {tr('familyClaimJuz')}
                  </button>
                )}
                {mine && myClaimed && !myDone && (
                  <>
                    <button className="primary" onClick={() => update(familyLib.setJuzDone(family, selectedJuz, true))}>
                      ✓ {tr('familyMarkDone')}
                    </button>
                    <button onClick={() => update(familyLib.releaseJuz(family, selectedJuz))}>
                      {tr('familyReleaseJuz')}
                    </button>
                  </>
                )}
                {mine && myDone && (
                  <button onClick={() => update(familyLib.setJuzDone(family, selectedJuz, false))}>
                    ↺ {tr('familyUndoDone')}
                  </button>
                )}
              </div>
            </div>
          )}
          <h4>{tr('familyParticipants')}</h4>
          <ul className="family-participants">
            {family.participants.map((p) => (
              <li key={p.id}>
                <strong>{p.name}{p.id === family.selfId ? ` (${tr('familyMine')})` : ''}</strong>
                <span>{tr('familyDoneAjza')}: {fmtNum(lang, p.done.length)} · {tr('familyClaimedAjza')}: {fmtNum(lang, p.claimed.length - p.done.length)}</span>
              </li>
            ))}
          </ul>
          <h4>{tr('familyShareCode')}</h4>
          <p className="notice">{tr('familyShareNote')}</p>
          <textarea className="family-code" dir="ltr" readOnly rows={4} value={code}
            aria-label={tr('familyShareCode')} onFocus={(e) => e.target.select()} />
          <div className="row family-actions">
            <button className="primary" onClick={shareCode}>
              <Icon name="share" size={18} /> {tr('share')}
            </button>
            <button onClick={() => copyText(code, tr('familyCodeCopied'))}>{tr('familyCopyCode')}</button>
          </div>
          <div className="row family-actions">
            {confirmDelete ? (
              <span role="alertdialog" aria-label={tr('familyDelete')}
                onKeyDown={(e) => { if (e.key === 'Escape') { setConfirmDelete(false); setTimeout(() => document.getElementById('family-delete')?.focus(), 0); } }}>
                <button onClick={() => {
                  onChange(familyLib.removeFamily(families, family.id));
                  setConfirmDelete(false); setSelectedId(null);
                }}>{tr('familyDeleteConfirm')}</button>
                <button autoFocus onClick={() => { setConfirmDelete(false); setTimeout(() => document.getElementById('family-delete')?.focus(), 0); }}>{tr('cancel')}</button>
              </span>
            ) : (
              <button id="family-delete" aria-expanded={confirmDelete} onClick={() => setConfirmDelete(true)}>{tr('familyDelete')}</button>
            )}
          </div>
        </section>
      )}
      <section className="family-create">
        <h3>{tr('familyCreate')}</h3>
        <div className="family-form">
          <label>{tr('familyTitle')}
            <input type="text" value={createTitle} maxLength={90}
              placeholder={tr('familyTitlePlaceholder')}
              onChange={(e) => setCreateTitle(e.target.value)} />
          </label>
          <label>{tr('yourName')}
            <input type="text" value={createName} maxLength={60}
              onChange={(e) => setCreateName(e.target.value)} />
          </label>
          <button className="primary" disabled={!createName.trim()} onClick={create}>
            {tr('familyCreateButton')}
          </button>
        </div>
      </section>
      <section className="family-import">
        <h3>{tr('familyImport')}</h3>
        <textarea className="family-code" dir="ltr" rows={4} value={importText}
          placeholder={tr('familyImportPlaceholder')} aria-label={tr('familyImport')}
          onChange={(e) => setImportText(e.target.value)} />
        <div className="row family-actions">
          <button className="primary" disabled={!importText.trim()} onClick={importCode}>
            {tr('familyImportButton')}
          </button>
        </div>
      </section>
    </>
  );
}
function SearchBox({ value, onChange, placeholder, onEnter }) {
  return (
    <label className="searchbox">
      <Icon name="search" size={18} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} type="search"
        onKeyDown={onEnter ? (e) => { if (e.key === 'Enter') { e.preventDefault(); onEnter(); } } : undefined} />
    </label>
  );
}
// Highlight the matched words inside a search result, as plain React
// text (never HTML), case-insensitively for translation searches.
function HighlightedText({ text, query }) {
  const q = String(query ?? '').trim();
  if (!q) return text;
  const lower = String(text).toLowerCase();
  const needle = q.toLowerCase();
  const parts = [];
  let from = 0;
  for (;;) {
    const at = lower.indexOf(needle, from);
    if (at === -1) { parts.push(String(text).slice(from)); break; }
    if (at > from) parts.push(String(text).slice(from, at));
    parts.push(<mark key={at}>{String(text).slice(at, at + needle.length)}</mark>);
    from = at + needle.length;
  }
  return parts;
}
/* Empty / loading / calm completion (UI/UX P1-5, 2026-12-28):
   one quiet component for each state, navy/gold identity in both
   themes. Loading announces itself and holds the shape of what is
   coming with skeleton bars; completion is a soft golden medallion
   and the existing words of praise — no loud celebration —
   and every animation stops with the reduced-motion preference. */
function Empty({ text, hint }) {
  return (
    <div className="empty-state">
      <span className="empty-mark" aria-hidden="true"><Icon name="moon" size={26} /></span>
      <p className="empty">{text}</p>
      {hint && <p className="empty-hint">{hint}</p>}
    </div>
  );
}
function LoadingState({ text, kind = 'card' }) {
  return (
    <div className="loading-state" role="status" aria-busy="true">
      <span className="loading-spinner" aria-hidden="true" />
      <p className="notice">{text}</p>
      <div className="skeleton" aria-hidden="true">
        {Array.from({ length: feedbackLib.skeletonRows(kind) }, (_, i) => (
          <span key={i} className="skeleton-bar" style={{ width: `${92 - i * 14}%` }} />
        ))}
      </div>
    </div>
  );
}
/* A section that throws while rendering must never blank the whole
   app (Ali, 2026-12-29: the prayer tracker opened to an empty page).
   The fallback keeps an error notice and a retry. */
class SectionErrorBoundary extends React.Component {
  state = {};

  componentDidCatch() { this.setState({ f: 1 }); }

  render() {
    return this.state.f
      ? this.props.fb(() => this.setState({ f: 0 }))
      : this.props.children;
  }
}
function CompletionNote({ text }) {
  return (
    <p className="completion-note" role="status">
      <span className="completion-medallion" aria-hidden="true"><Icon name="check" size={18} /></span>
      <span>{text}</span>
    </p>
  );
}
const fmtNum = (lang, n) => Number(n ?? 0).toLocaleString(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang);
// A damaged stored time zone must never blank a page.
const fmtTime = (lang, d, tz) => {
  try { return d ? d.toLocaleTimeString(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang, { hour: '2-digit', minute: '2-digit', ...(tz ? { timeZone: tz } : {}) }) : '—'; }
  catch { return d.toLocaleTimeString(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang, { hour: '2-digit', minute: '2-digit' }); }
};
const fmtMinuteDuration = (lang, minutes) => {
  try {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang, {
      style: 'unit', unit: 'minute', unitDisplay: 'long',
    }).format(minutes);
  } catch {
    return `${minutes}`;
  }
};
const fmtSavedDate = (lang, stamp) => {
  if (!stamp) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(stamp));
  } catch { return ''; }
};
function hijriDate(lang, date = new Date(), tz) {
  for (const loc of [`${lang}-u-ca-islamic-umalqura`, 'ar-SA-u-ca-islamic-umalqura', 'en-u-ca-islamic-umalqura']) {
    try {
      return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'long', year: 'numeric', ...(tz ? { timeZone: tz } : {}) }).format(date);
    } catch { /* try next */ }
  }
  return '';
}

/* Hijri calendar + Ramadan (first P2): Umm al-Qura dates on-device,
   imsakia from the chosen place/method, fasting marks local only. */
const fmtGregorianKey = (lang, key, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  if (!key) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang,
      { ...options, timeZone: 'UTC' }).format(ramadanLib.dateKeyToUTCNoon(key));
  } catch { return key; }
};
const hijriMonthTitle = (lang, year, month, nearKey) => {
  const start = ramadanLib.hijriMonthStart(year, month, nearKey);
  if (!start) return `${month} / ${year}`;
  const locale = lang === 'ar' ? 'ar-SA-u-ca-islamic-umalqura-nu-latn' : `${lang}-u-ca-islamic-umalqura`;
  try {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(ramadanLib.dateKeyToUTCNoon(start));
  } catch { return `${month} / ${year}`; }
};
const weekdayNames = (lang) => {
  // 2026-12-27 was a Sunday; generate Sunday-first narrow names.
  return Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(
    lang === 'ar' ? 'ar-SA-u-nu-latn' : lang, { weekday: 'short', timeZone: 'UTC' },
  ).format(new Date(Date.UTC(2026, 11, 27 + i, 12))));
};
/** An instant that is noon on a date key in the chosen time zone. */
const dateAtNoonInTz = (key, tz) => {
  const { y, m, d } = ramadanLib.parseDateKey(key);
  let instant = Date.UTC(y, m - 1, d, 12);
  for (let i = 0; i < 2; i += 1) {
    const offset = prayerLib.tzOffsetHours?.(tz, new Date(instant)) ?? 0;
    instant = Date.UTC(y, m - 1, d, 12) - offset * 3600000;
  }
  return new Date(instant);
};
/**
 * Noon `days` civil days after `base` in the chosen place's time zone.
 * Calendar arithmetic on the civil date, never `+ days * 86400000` ms:
 * a DST day is 23 or 25 hours, so adding fixed milliseconds from late
 * evening lands two civil days ahead at spring-forward (skipping a
 * whole day's Fajr) and on the same civil day again at fall-back
 * (duplicating a day of prayer notifications).
 */
const prayerDateAfterDays = (base, days, tz) =>
  dateAtNoonInTz(ramadanLib.addDaysKey(ramadanLib.dateKeyInTimeZone(base, tz), days), tz);

const dayOfYear = (d = new Date()) =>
  Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
// Search ignores Arabic vowel/Uthmani marks and common letter variants,
// so a dhikr is found whether typed with tashkeel or without it.
const normalizeSearchText = moreSearchLib.normalizeSearchText;
const matches = (q, ...fields) => moreSearchLib.matchesSearch(q, ...fields);
const virtueOf = (item, virtues) => virtues?.[item?.id] ?? null;
const dhikrSearchFields = (item, virtues, contentLocale = null) => {
  const virtue = virtueOf(item, virtues);
  const localVirtue = contentLocale?.virtues?.[String(item?.id)];
  return [textOf(item), item?.meaningEn ?? '', contentLocale?.meanings?.[String(item?.id)] ?? '',
    item?.translitEn ?? '', item?.source ?? '', contentLocale?.sources?.[String(item?.id)] ?? '',
    virtue?.ar ?? '', virtue?.en ?? '', localVirtue?.text ?? '',
    virtue?.source ?? '', virtue?.sourceEn ?? '', localVirtue?.source ?? ''];
};

/* Documented virtue + source for one dhikr. A virtue appears only where
   adhkar-virtues.js records a checked hadith text and its source; the
   dhikr's own source is always shown when present. */
function VirtueSource({ item, tr, lang, virtues, contentLocale = null }) {
  const virtue = virtueOf(item, virtues);
  const localVirtue = lang === 'ar' ? null : contentLocale?.virtues?.[String(item?.id)];
  const ownSource = cleanSource(item?.source);
  const localOwnSource = lang === 'ar' ? '' : (contentLocale?.sources?.[String(item?.id)] ?? '');
  const hisnChapterNo = ownSource.match(/باب\s+(\d+)\s*:/)?.[1];
  const localChapterTitle = hisnChapterNo ? contentLocale?.chapters?.[hisnChapterNo] : '';
  const shownOwnSource = localOwnSource || (localChapterTitle
    ? `${tr('hisn')} · ${tr('chapter')} ${fmtNum(lang, Number(hisnChapterNo))}: ${localChapterTitle}`
    : ownSource);
  const ownSourceLang = shownOwnSource === ownSource ? 'ar' : lang;
  const ownSourceDir = shownOwnSource === ownSource ? 'rtl' : dirOf(lang);
  if (!virtue && !item?.virtue && !ownSource) return null;
  const showOwn = ownSource && !(virtue && ownSource.includes('كفتاه'));
  return (
    <div className="adhkar-virtue-source">
      {(virtue || item?.virtue) && (
        <p className="adhkar-virtue">
          <strong>{tr('virtue')}: </strong>
          <span {...(lang === 'ar' || !virtue ? { lang: 'ar', dir: 'rtl' } : localVirtue ? { lang, dir: dirOf(lang) } : { lang: 'en', dir: 'ltr' })}>
            {virtue ? (lang === 'ar' ? virtue.ar : (localVirtue?.text || virtue.en)) : item.virtue}
          </span>
        </p>
      )}
      {virtue && (
        <p className="adhkar-source">
          <strong>{tr('sourceLabel')}: </strong>
          <span {...(lang === 'ar' ? { lang: 'ar', dir: 'rtl' } : localVirtue ? { lang, dir: dirOf(lang) } : { lang: 'en', dir: 'ltr' })}>
            {lang === 'ar' ? virtue.source : (localVirtue?.source || virtue.sourceEn)}
          </span>
        </p>
      )}
      {showOwn && (
        <p className="adhkar-source">
          {!virtue && <strong>{tr('sourceLabel')}: </strong>}
          <span lang={ownSourceLang} dir={ownSourceDir}>{shownOwnSource}</span>
        </p>
      )}
    </div>
  );
}
function FavoriteStar({ active, tr, onToggle }) {
  return (
    <button type="button" className={'adhkar-fav-btn' + (active ? ' active' : '')}
      aria-pressed={active} aria-label={active ? tr('removeFavorite') : tr('addFavorite')}
      title={active ? tr('removeFavorite') : tr('addFavorite')} onClick={onToggle}>
      {active ? '★' : '☆'}
    </button>
  );
}
/* Timed auto counter controls. It counts at the chosen interval while
   the user recites; it does not listen to or verify recitation. */
function AutoCounterControls({ tr, lang, running, intervalSec, onInterval, onToggle, disabled }) {
  return (
    <div className="adhkar-auto">
      <span className="adhkar-auto-label">{tr('autoCounter')}</span>
      <label className="adhkar-auto-interval">
        <span>{tr('autoInterval')}</span>
        <select value={intervalSec} onChange={(e) => onInterval(Number(e.target.value))} aria-label={tr('autoInterval')}>
          {[1, 2, 3, 5, 10].map((sec) => (
            <option key={sec} value={sec}>{fmtNum(lang, sec)} {tr('secondsUnit')}</option>
          ))}
        </select>
      </label>
      <button type="button" className={'adhkar-auto-btn' + (running ? ' running' : '')}
        aria-pressed={running} disabled={disabled} onClick={onToggle}>
        {running ? `⏸ ${tr('stopAutoCounter')}` : `▶ ${tr('startAutoCounter')}`}
      </button>
    </div>
  );
}

/* Voice for one dhikr: the recorded Hisn al-Muslim file streamed
   from hisnmuslim.com on tap, or — only for additions with no
   recorded file — a browser-reported local Arabic device voice.
   Network speech voices are never selected. */
function DhikrVoiceButton({ tr, active, available, onToggle, labelKey = 'listenDhikr' }) {
  return (
    <button type="button" className={'adhkar-voice-btn' + (active ? ' active' : '')}
      aria-pressed={active} disabled={!available && !active}
      aria-label={active ? tr('stopListening') : tr(labelKey)}
      title={available || active ? (active ? tr('stopListening') : tr(labelKey)) : tr('adhkarVoiceUnavailable')}
      onClick={onToggle}>
      {active ? '■' : '▶'} {active ? tr('stopListening') : tr(labelKey)}
    </button>
  );
}
/* Share one dhikr / Hourly Light piece as a drawn story image
   (text, source, logo, tagline, rushd.day) through the device's
   native share sheet — a story keeps only the link card and drops
   shared text (Ali, 2026-12-30). The image module lazy-loads on
   first press; where file sharing is missing it falls back to
   sharing/copying the text. A real <button>, so the full-area
   counting tap never counts its press. */
function ShareButton({ tr, title, heading, text, source, dir }) {
  const [copied, setCopied] = useState(false);
  const onShare = async () => {
    setCopied(false);
    const app = tr('tagline');
    let result;
    try {
      const m = await import('./lib/shareImage.js');
      result = await m.shareImageOrFallback({ title, heading, text, source, app, dir });
    } catch {
      result = await shareLib.shareOrCopy({ title, text: shareLib.shareBody({ heading, text, source, app }) });
    }
    setCopied(result === 'copied');
  };
  return (
    <>
      <button className="adhkar-voice-btn share-btn"
        aria-label={tr('share')} onClick={onShare}>
        <Icon name="share" size={16} /> {tr('share')}
      </button>
      {copied && <span className="notice" role="status">{tr('copied')}</span>}
    </>
  );
}
function AdhkarVoiceControls({ tr, lang, rate, onRate, error }) {
  return (
    <div className="adhkar-voice-controls">
      <strong>{tr('adhkarVoice')}</strong>
      <label>
        <span>{tr('voiceRate')}</span>
        <select value={rate} onChange={(e) => onRate(Number(e.target.value))} aria-label={tr('voiceRate')}>
          {adhkarVoice.VOICE_RATES.map((value) => (
            <option key={value} value={value}>{fmtNum(lang, value)}×</option>
          ))}
        </select>
      </label>
      <p className="notice">{tr('adhkarVoiceNote')}</p>
      {error && <p className="notice" role="alert">{tr('error')}</p>}
    </div>
  );
}

/* Latin transliteration for one dhikr: the published Hisn text where
   the source has it, otherwise derived on-device from the vocalised
   Arabic (see lib/transliterate.js). Pronunciation aid only. */
let translitModule = null;
function DhikrTranslit({ item, tr, show }) {
  const [, setLoaded] = useState(Boolean(translitModule));
  useEffect(() => {
    if (!show || translitModule) return undefined;
    let live = true;
    import('./lib/transliterate.js').then((m) => { translitModule = m; if (live) setLoaded(true); }).catch(() => {});
    return () => { live = false; };
  }, [show]);
  if (!show || !translitModule) return null;
  const result = translitModule.dhikrTransliteration(item);
  if (!result) return null;
  return (
    <p className="translit" lang="en" dir="ltr">
      <span className="sr-only">{tr('translitToggle')}: </span>
      {result.text}
    </p>
  );
}
/* Accessibility controls shared by adhkar, Hisn and favorites:
   Latin transliteration on/off and adhkar text size. */
function AdhkarAccessControls({ tr, showTranslit, onToggleTranslit, fontSize, onFontSize }) {
  return (
    <div className="adhkar-access" role="group" aria-label={tr('accessibility')}>
      <button type="button" className={'adhkar-access-btn' + (showTranslit ? ' active' : '')}
        aria-pressed={showTranslit} onClick={onToggleTranslit}>
        Aa {tr('translitToggle')}
      </button>
      <span className="adhkar-access-size" role="group" aria-label={tr('adhkarTextSize')}>
        <span aria-hidden="true">{tr('adhkarTextSize')}</span>
        {[['s', 'sizeSmall'], ['m', 'sizeMedium'], ['l', 'sizeLarge']].map(([value, label]) => (
          <button key={value} type="button" className={fontSize === value ? 'active' : ''}
            aria-pressed={fontSize === value} aria-label={`${tr('adhkarTextSize')}: ${tr(label)}`}
            onClick={() => onFontSize(value)}>
            {tr(label)}
          </button>
        ))}
      </span>
      {showTranslit && <p className="notice">{tr('translitNote')}</p>}
    </div>
  );
}

function Countdown({ target, label }) {
  // The countdown shows seconds, so it ticks every second — but only
  // this small component re-renders, not the whole app.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) setNow(new Date()); }, 1000);
    return () => clearInterval(id);
  }, []);
  const sec = target ? Math.max(0, Math.floor((target - now) / 1000)) : 0;
  const text = [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60]
    .map((n) => String(n).padStart(2, '0')).join(' : ');
  return <p className="countdown" dir="ltr" aria-label={`${label} ${text}`}>{text}</p>;
}

/* ------------------------------------------------------------------ */
/* Main app                                                            */
/* ------------------------------------------------------------------ */
// Selected licensed recording (src/lib/adhan.js). The old Aladhan
// unidentified stream was removed: its muezzin/licence were not
// documented and famous recordings there carry no express permission.
const ADHAN_PLAYED_KEY = 'al-rushd-adhan-played'; // last adhan instance played, device only
const ADHAN_WINDOW_MS = 60000; // fire at the prayer time, or within a minute after it — never before
export default function App({ initialStrings = null } = {}) {
  // Cross-tab sync bookkeeping: the last state both tabs agreed on,
  // this tab's current state, and the last raw value written/seen, so
  // two tabs merge instead of overwriting each other (lib/storage.js).
  const syncedStoreRef = useRef(null);
  const storeRef = useRef(null);
  const lastRawRef = useRef(null);
  const [storageFailed, setStorageFailed] = useState(false);
  const [store, setStore] = useState(() => {
    const initial = loadStore();
    syncedStoreRef.current = initial;
    storeRef.current = initial;
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw && JSON.stringify(initial) === raw) lastRawRef.current = raw;
    } catch { /* storage unavailable: the save effect will warn */ }
    return initial;
  });
  const [tab, setTab] = useState(() => {
    try {
      const wanted = new URLSearchParams(window.location.search).get('tab');
      return ['adhkar', 'quran', 'hisn', 'tasbih', 'wird', 'more', 'adhan', 'notifications'].includes(wanted) ? wanted : 'home';
    } catch { return 'home'; }
  });
  const [now, setNow] = useState(new Date());
  // Calm home (UI/UX P0-1): capture whether the app was already
  // opened before this session, so the first open keeps the full
  // header for that whole session and every later open is compact.
  // Marking seenHome below must not collapse it mid-first-view.
  const [headerCompact] = useState(() => homeLayoutLib.isHeaderCompact(store.seenHome));
  useEffect(() => {
    setStore((st) => (st.seenHome ? st : { ...st, seenHome: true }));
  }, []);
  // UI strings for the chosen language (+ en/ar fallbacks), preloaded
  // by main.jsx before first render; switching language loads that
  // language's chunk on demand (src/i18n.js).
  const [stringBundle, setStringBundle] = useState(initialStrings ?? {});
  // Lazily loaded data sections: null = not loaded yet, 'error' =
  // chunk failed (retried on next tab visit), otherwise the data.
  const [lazyData, setLazyData] = useState({});
  const lazyPending = useRef({});
  // Long-form content in the chosen language (Greats, Hourly Light,
  // Hisn meanings/chapters/virtues, surah/reciter names): one lazy
  // chunk per language, loaded on switch and precached offline.
  const [localizedContent, setLocalizedContent] = useState(() => (store.lang === 'ar' ? null : { lang: store.lang, status: 'loading', data: null })); // { lang, status, data }
  // Language whose localized-content chunk is actually being fetched
  // right now. The initial state above already says "loading" for a
  // stored non-Arabic language, so status alone must never be read
  // as "a load is in flight" — that is what left Bengali meanings in
  // English after every refresh: the effect below saw "loading",
  // assumed someone else was fetching, and never fetched at all.
  const contentLocaleLoadRef = useRef(null);
  const chooseLanguageSeqRef = useRef(0);
  // Language whose localized-content chunk has been loading long
  // enough that sections stop waiting for it (see contentLocalePending).
  const [contentLocaleSlowLang, setContentLocaleSlowLang] = useState(null);
  const ensureLazy = (key, loader) => {
    if (lazyData[key] && lazyData[key] !== 'error') return;
    if (lazyPending.current[key]) return;
    lazyPending.current[key] = loader()
      .then((data) => setLazyData((st) => ({ ...st, [key]: data })))
      .catch(() => setLazyData((st) => ({ ...st, [key]: 'error' })))
      .finally(() => { lazyPending.current[key] = null; });
  };
  const [langOpen, setLangOpen] = useState(false);
  // Optional first-run setup (UI/UX P0-4): shown only until finished
  // or skipped; existing users were migrated to done (lib/onboarding).
  const [onboardingStep, setOnboardingStep] = useState(0);
  const onboardingHeadingRef = useRef(null);
  const showOnboarding = onboardingLib.shouldShowOnboarding(store);
  const finishOnboarding = () => {
    setStore((st) => (st.onboardingDone ? st : { ...st, onboardingDone: true }));
    setTimeout(() => mainRef.current?.focus({ preventScroll: true }), 60);
  };
  const mainRef = useRef(null);
  const langBtnRef = useRef(null);
  const prevTabRef = useRef(tab);
  const panelTriggerRef = useRef(null);
  const [adhkarKind, setAdhkarKind] = useState('sabah');
  const [hisnChapter, setHisnChapter] = useState(null);
  const [hisnQuery, setHisnQuery] = useState('');
  const [greatsQuery, setGreatsQuery] = useState('');
  const [personOpen, setPersonOpen] = useState(false);
  const [openGreat, setOpenGreat] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [offlineState, setOfflineState] = useState(null); // { core, quran, storage, sw, online, standalone }
  const [offlineBusy, setOfflineBusy] = useState(''); // '' | 'core' | 'quran'
  const [offlineError, setOfflineError] = useState(false);
  const [surah, setSurah] = useState(null);
  const [ayahs, setAyahs] = useState([]);
  const [translationMeta, setTranslationMeta] = useState(null); // QuranEnc title/publisher/version for attribution
  const [quranState, setQuranState] = useState('');
  const [verseQuery, setVerseQuery] = useState('');
  const [verseResults, setVerseResults] = useState([]);
  const [verseSearchTotal, setVerseSearchTotal] = useState(0);
  const [verseSearchState, setVerseSearchState] = useState(''); // '' | 'loading' | 'error' — separate from surah loading
  const [verseSearchScope, setVerseSearchScope] = useState('all'); // 'all' | 'surah'
  const [verseQueryUsed, setVerseQueryUsed] = useState(''); // spelling that matched, for highlighting
  const [searchMeta, setSearchMeta] = useState({}); // QuranEnc attribution: { v: mushaf search, g: global search }
  const [reciterIdx, setReciterIdx] = useState(0);
  const [reciterQuery, setReciterQuery] = useState('');
  const [variantKey, setVariantKey] = useState(''); // recitation version, five reciters only
  // Reciter names in all 15 languages (Ali, 2026-12-29): a small lazy
  // index loaded on the first reciter search, so searching matches a
  // name written in any language without loading every language's
  // full content at startup.
  const [reciterNamesAll, setReciterNamesAll] = useState(null);
  const reciterNamesLoadRef = useRef(false);
  useEffect(() => {
    if (!reciterQuery.trim() || reciterNamesAll || reciterNamesLoadRef.current) return;
    reciterNamesLoadRef.current = true;
    import('./data/reciter-names-i18n.js')
      .then((m) => setReciterNamesAll(m.default ?? null))
      .catch(() => { reciterNamesLoadRef.current = false; });
  }, [reciterQuery, reciterNamesAll]);
  const [adhkarQuery, setAdhkarQuery] = useState('');
  const [adhkarFavsOnly, setAdhkarFavsOnly] = useState(false);
  const [hisnFavsOnly, setHisnFavsOnly] = useState(false);
  const [feelingId, setFeelingId] = useState(null); // "I feel…" doorway into Hisn chapters
  const [duaCategoryId, setDuaCategoryId] = useState(null); // supplications section category
  const [hisnItemQuery, setHisnItemQuery] = useState('');
  // One global search at the top of More (UI/UX P0-2): sections and
  // adhkar/surahs are searched on-device from lazy data; ayahs use
  // the existing verse search (debounced, stale replies dropped).
  const [globalQuery, setGlobalQuery] = useState('');
  const [globalVerseResults, setGlobalVerseResults] = useState([]);
  const [globalVerseTotal, setGlobalVerseTotal] = useState(0);
  const [globalVerseState, setGlobalVerseState] = useState(''); // '' | 'loading' | 'error'
  const [globalVerseQuery, setGlobalVerseQuery] = useState(''); // query the shown ayahs belong to
  const [globalVerseQueryUsed, setGlobalVerseQueryUsed] = useState('');
  const globalVerseReqRef = useRef(0);
  const globalScrollTimerRef = useRef(null);
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const [autoAdhkar, setAutoAdhkar] = useState(null); // { kind, index } | null
  const [autoHisn, setAutoHisn] = useState(null); // { chapter, index } | null
  const [speakingDhikr, setSpeakingDhikr] = useState(null); // surface-specific dhikr key | null
  const [countAnnounce, setCountAnnounce] = useState(''); // screen-reader completion announcement
  const [adhkarVoiceAvailable, setAdhkarVoiceAvailable] = useState(() => adhkarVoice.hasLocalArabicVoice());
  const [dhikrAudioError, setDhikrAudioError] = useState(false);
  // Meaning-voice duplicate map: lazy chunk, loaded when an adhkar
  // surface opens in a non-Arabic language (never at startup).
  const [meaningVoiceMap, setMeaningVoiceMap] = useState(null);
  const meaningVoiceLoadRef = useRef(false);
  useEffect(() => {
    if (store.lang === 'ar' || (tab !== 'adhkar' && tab !== 'hisn')
      || meaningVoiceMap || meaningVoiceLoadRef.current) return;
    meaningVoiceLoadRef.current = true;
    import('./data/meaning-voice-map.js')
      .then((m) => setMeaningVoiceMap(m ?? null))
      .catch(() => { meaningVoiceLoadRef.current = false; });
  }, [tab, store.lang, meaningVoiceMap]);
  const dhikrAudioRef = useRef(null);
  const [offlineLibState, setOfflineLibState] = useState(null); // lazy offline-pack helpers
  const [adhanPreviewId, setAdhanPreviewId] = useState(null);
  const [adhanPreviewError, setAdhanPreviewError] = useState(false);
  const adhanAudioRef = useRef(null);
  // Spoken qibla guidance (UI/UX P2-3): live session only — heading
  // is never stored, and only a local device voice ever speaks.
  const [qiblaGuidanceOn, setQiblaGuidanceOn] = useState(false);
  const [qiblaHeading, setQiblaHeading] = useState(null);
  const [qiblaCompassMissing, setQiblaCompassMissing] = useState(false);
  const [qiblaVoiceAvailable, setQiblaVoiceAvailable] = useState(false);
  const qiblaHandlerRef = useRef(null);
  const qiblaTimerRef = useRef(null);
  const qiblaSpokenRef = useRef(null);
  const qiblaHeadingRef = useRef(null);
  const qiblaAbsoluteRef = useRef(false);
  const [gpsError, setGpsError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [searched, setSearched] = useState(false);
  const [audioSurah, setAudioSurah] = useState(1);
  const [syncEdition, setSyncEdition] = useState(quranApi.SYNC_RECITERS[0].id);
  const [playingAyah, setPlayingAyah] = useState(null); // ayah number sounding now, null = stopped
  const [syncPaused, setSyncPaused] = useState(false);
  const [syncSurah, setSyncSurah] = useState(null); // surah of the synced recitation, for the mini player
  // Fixed mini audio player (UI/UX P1-1): the audio-library track
  // keeps playing above the bottom navigation in every section.
  const [libraryNow, setLibraryNow] = useState(null); // { reciterIdx, surah } | null
  const [libraryPaused, setLibraryPaused] = useState(false);
  const [libraryError, setLibraryError] = useState(false);
  const [libraryTime, setLibraryTime] = useState({ current: 0, duration: 0 });
  const [libraryRate, setLibraryRate] = useState(1);
  const syncAudioRef = useRef(null);
  const syncRef = useRef({ surah: null, ayah: null, edition: quranApi.SYNC_RECITERS[0].id, errors: 0 });
  const [notifPerm, setNotifPerm] = useState(() => notifLib.notifPermission());
  const [nativeNotif, setNativeNotif] = useState(null); // Android state; null on web/PWA
  const [surahQuery, setSurahQuery] = useState('');
  const [targetAyah, setTargetAyah] = useState(1);
  const [mushafGroup, setMushafGroup] = useState(0); // 15-ayah group shown in the Mushaf (Ali's strip/pages request)
  const [pageTurn, setPageTurn] = useState('');
  const [mushafDrag, setMushafDrag] = useState(null); // { x, ready, dir, can } while finger-dragging the page
  const mushafDragRef = useRef(null);
  const mushafPointersRef = useRef(new Map()); // active pointers on the page, for pinch zoom
  const mushafPinchRef = useRef(null); // { startDistance, startFont } while pinching
  const [pinchFont, setPinchFont] = useState(null); // live pinch font size, committed on release
  const suppressAyahClickRef = useRef(0);
  const [mushafPanel, setMushafPanel] = useState('index'); // index|juz|pages|search|settings|null
  const [pageInput, setPageInput] = useState('');
  const [ayahInsight, setAyahInsight] = useState(null); // { surah, ayah, text, status, data } — unified ayah menu (actions + tafsir/translation)
  const [ayahMenuMsg, setAyahMenuMsg] = useState(''); // copy/share feedback inside the ayah menu
  const [hifzSession, setHifzSession] = useState(false); // memorization self-test running — memory only, never stored
  const [hifzRevealed, setHifzRevealed] = useState(() => new Set()); // ayahs revealed this session
  const insightReqRef = useRef(0);
  const surahReqRef = useRef(0); // drops stale surah loads when a newer open wins
  const [shareMsg, setShareMsg] = useState(''); // 'next' | 'prev' — Madinah-mushaf page-turn animation direction
  const [todoForm, setTodoForm] = useState({ text: '', date: todayKey(), time: '09:00', priority: 'normal', repeat: 'once', remind: true });
  const [todoFilter, setTodoFilter] = useState('active');
  const [newDhikr, setNewDhikr] = useState('');
  const [trackerDate, setTrackerDate] = useState(() => todayKey());
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const h = ramadanLib.hijriParts(ramadanLib.dateKeyInTimeZone(new Date(), store.tz));
    return h ? { year: h.year, month: h.month } : { year: 1448, month: 7 };
  });
  const [calendarDate, setCalendarDate] = useState(() => ramadanLib.dateKeyInTimeZone(new Date(), store.tz));
  const [placeQuery, setPlaceQuery] = useState('');
  const [placeResults, setPlaceResults] = useState([]);
  const [placeState, setPlaceState] = useState('');
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [manualTz, setManualTz] = useState(''); // '' = follow current place until picked for manual coords
  const [customForm, setCustomForm] = useState({ text: '', time: '08:00', date: todayKey(), repeat: 'daily', weekday: new Date().getDay() });
  const firedNotifs = useRef(null);
  const audioRef = useRef(null);
  const adhanPlayed = useRef('');
  const adhanAttempted = useRef('');
  const lang = store.lang;
  const langRef = useRef(lang);
  langRef.current = lang;
  const tr = (k) => translateFrom(stringBundle, lang, k);
  // Attribution shown wherever QuranEnc translation text itself
  // appears (search results, offline pack), not only on the Trust
  // page: translation name, publisher, version and
  // «المصدر: QuranEnc.com» in the interface language (IslamHouse
  // written permission, 2026-12-31). The mushaf and ayah tap render
  // the same line from their own metadata.
  const attributionText = (m) => (m
    ? `QuranEnc.com — ${m.title}${m.publisher ? ` · ${m.publisher}` : ''}${m.version ? ` · v${m.version}` : ''}` : '');
  const attributionLine = (m) => m && (
    <p className="source">{tr('meaningTranslation')} · {tr('insightSource').replace('{edition}', attributionText(m))}</p>
  );
  // Load the chosen language's strings if they are not here yet
  // (language switch, or a stored language main.jsx did not preload).
  useEffect(() => {
    if (stringBundle[lang]) return undefined;
    let live = true;
    loadStringBundle(lang)
      .then((bundle) => { if (live) setStringBundle((st) => ({ ...st, ...bundle })); })
      .catch(() => { /* fallbacks stay; next switch retries */ });
    return () => { live = false; };
  }, [lang, stringBundle]);
  useEffect(() => {
    if (lang === 'ar') { setLocalizedContent(null); return undefined; }
    if (localizedContent?.lang === lang && localizedContent.status === 'ready') return undefined;
    if (contentLocaleLoadRef.current === lang) return undefined;
    contentLocaleLoadRef.current = lang;
    setLocalizedContent((st) => (st?.lang === lang && st.status === 'loading'
      ? st
      : { lang, status: 'loading', data: null }));
    loadContentLocale(lang)
      .then((data) => {
        if (langRef.current === lang) {
          setLocalizedContent({ lang, status: data ? 'ready' : 'error', data });
        }
      })
      .catch(() => {
        if (langRef.current === lang) setLocalizedContent({ lang, status: 'error', data: null });
      })
      .finally(() => {
        if (contentLocaleLoadRef.current === lang) contentLocaleLoadRef.current = null;
      });
    return undefined;
    // Tab is a dependency only so a failed chunk load is retried
    // when the user next opens a section, not in a tight loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, tab]);
  // A localized-content chunk is several hundred KB; on a slow phone
  // connection (or while a new service worker precaches) it can take
  // far longer than opening Adhkar/Hisn should wait. Sections show
  // the loading card only briefly, then render with the existing
  // Arabic-original/English fallbacks and swap to the chosen
  // language automatically when the chunk arrives — never a section
  // stuck on "loading" (Ali's Bengali screenshots, 2026-12-28).
  useEffect(() => {
    if (lang === 'ar' || localizedContent?.lang !== lang || localizedContent.status !== 'loading') {
      setContentLocaleSlowLang(null);
      return undefined;
    }
    const timer = setTimeout(() => setContentLocaleSlowLang(lang), 6000);
    return () => clearTimeout(timer);
  }, [lang, localizedContent]);
  const chooseLanguage = async (code) => {
    setLangOpen(false);
    langBtnRef.current?.focus();
    if (code === lang) return;
    const seq = ++chooseLanguageSeqRef.current;
    // Load first so the UI never flashes fallback text mid-switch;
    // if the chunk cannot load, still switch — the effect above
    // retries and en/ar fallbacks cover the gap. A slower earlier
    // choice must not overwrite a newer one when it finally lands.
    try {
      const [bundle, content] = await Promise.all([
        loadStringBundle(code),
        code === 'ar' ? Promise.resolve(null) : loadContentLocale(code),
      ]);
      if (seq !== chooseLanguageSeqRef.current) return;
      setStringBundle((st) => ({ ...st, ...bundle }));
      setLocalizedContent(code === 'ar' ? null : { lang: code, status: content ? 'ready' : 'error', data: content });
    } catch { /* effects retry after the switch */ }
    if (seq !== chooseLanguageSeqRef.current) return;
    setStore((st) => ({ ...st, lang: code }));
  };
  // Accessibility focus management: a tab change moves keyboard /
  // screen-reader focus to the new main region (not on first load),
  // and opening the language list focuses the current language.
  useEffect(() => {
    if (prevTabRef.current === tab) return;
    prevTabRef.current = tab;
    mainRef.current?.focus({ preventScroll: true });
  }, [tab]);
  useEffect(() => {
    if (!langOpen) return;
    document.querySelector('#langmenu [aria-current="true"]')?.focus();
  }, [langOpen]);
  // First-run setup: move keyboard/screen-reader focus to the step
  // heading when the setup opens and on every step change, so the
  // new step is announced instead of silently swapped.
  useEffect(() => {
    if (showOnboarding) onboardingHeadingRef.current?.focus({ preventScroll: true });
  }, [showOnboarding, onboardingStep]);
  // Data sections load when their tab is first opened; content loads
  // right after mount because the home screen shows Hourly Light and
  // Figure of the Day from it.
  useEffect(() => { ensureLazy('content', loadContentData); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (tab === 'adhkar' || tab === 'hisn') ensureLazy('hisn', loadHisnData);
    else if (tab === 'quran' || tab === 'audio') ensureLazy('quran', loadQuranData);
    else if (tab === 'trust') ensureLazy('trust', loadTrustData);
  }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (tab !== 'more') return undefined;
    const q = globalQuery.trim();
    if (!q) {
      globalVerseReqRef.current += 1;
      setGlobalVerseResults([]); setGlobalVerseTotal(0);
      setGlobalVerseState(''); setGlobalVerseQuery(''); setGlobalVerseQueryUsed('');
      return undefined;
    }
    // Local corpora load only once the user actually searches, so
    // opening More stays instant; both chunks are precached offline.
    if (lazyData.hisn === undefined) ensureLazy('hisn', loadHisnData);
    if (lazyData.quran === undefined) ensureLazy('quran', loadQuranData);
    const reference = moreSearchLib.parseAyahReference(
      q, AYAH_COUNTS, lazyData.quran?.surahs ?? [],
      (surah) => [surah.name, surah.englishName, surah.englishNameTranslation],
    );
    if (reference || normalizeSearchText(q).length < 2) {
      globalVerseReqRef.current += 1;
      setGlobalVerseResults([]); setGlobalVerseTotal(0);
      setGlobalVerseState(''); setGlobalVerseQuery(q); setGlobalVerseQueryUsed('');
      return undefined;
    }
    setGlobalVerseState('loading');
    const req = globalVerseReqRef.current + 1;
    globalVerseReqRef.current = req;
    const timer = setTimeout(async () => {
      try {
        const { results, total, queryUsed, translationMeta: meta } = await quranApi.searchVerses(q, lang, 'all');
        if (globalVerseReqRef.current !== req) return;
        setGlobalVerseResults(results); setGlobalVerseTotal(total);
        setGlobalVerseQuery(q); setGlobalVerseQueryUsed(queryUsed); setSearchMeta((m) => ({ ...m, g: meta }));
        setGlobalVerseState('');
      } catch {
        if (globalVerseReqRef.current !== req) return;
        setGlobalVerseResults([]); setGlobalVerseTotal(0);
        setGlobalVerseQuery(q); setGlobalVerseQueryUsed('');
        setGlobalVerseState('error');
      }
    }, 700);
    return () => clearTimeout(timer);
    // lazyData.quran: rerun once surah metadata lands so a named
    // reference ("سورة الكهف 10") is recognised instead of sent to
    // the text search. ensureLazy is intentionally not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, globalQuery, lang, lazyData.quran]);
  const ADHKAR_SABAH = lazyData.hisn?.sabah ?? [];
  const ADHKAR_MASA = lazyData.hisn?.masa ?? [];
  const HISN_CHAPTERS = lazyData.hisn?.chapters ?? [];
  const ADHKAR_VIRTUES = lazyData.hisn?.virtues ?? {};
  const WISDOM = lazyData.content?.wisdom ?? [];
  const GREATS = lazyData.content?.greats ?? [];
  const LIBRARY = lazyData.content?.library ?? [];
  const TASBIH_LIST = lazyData.content?.tasbih ?? [];
  const SURAHS = lazyData.quran?.surahs ?? [];
  const RECITERS = lazyData.quran?.reciters ?? [];
  const BAHTIMI = lazyData.quran?.bahtimi ?? {};
  const contentLocale = lang !== 'ar' && localizedContent?.lang === lang && localizedContent.status === 'ready'
    ? localizedContent.data : null;
  const contentLocalePending = lang !== 'ar' && localizedContent?.lang === lang
    && localizedContent.status === 'loading' && contentLocaleSlowLang !== lang;
  const contentDir = dirOf(lang);
  const chapterTitleOf = (chapter) => (lang === 'ar'
    ? chapter?.title
    : (contentLocale?.chapters?.[String(chapter?.id)] || chapter?.titleEn || chapter?.title));
  const surahMeaningOf = (surah) => (lang === 'ar'
    ? surah?.englishName
    : (contentLocale?.surahs?.[String(surah?.n)] || surah?.englishNameTranslation || surah?.englishName));
  const reciterNameOf = (reciter) => (lang === 'ar'
    ? reciter?.name
    : (contentLocale?.reciters?.[String(reciter?.id)] || reciter?.name));
  const syncReciterNameOf = (reciter) => (lang === 'ar'
    ? reciter?.name
    : (contentLocale?.syncReciters?.[reciter?.id] || reciter?.name));
  const reciterPickerLabels = {
    search: tr('reciterSearch'), clear: tr('clearSearch'), reciters: tr('reciters'),
    results: tr('searchResults'), noResults: tr('noResults'),
    count: (n) => fmtNum(lang, n),
  };
  const backToMore = <button className="back" onClick={() => setTab('more')}>← {tr('back')}</button>;
  const syncedPicker = () => (
    <React.Suspense fallback={null}><ReciterPicker
      items={quranApi.SYNC_RECITERS.map((r) => ({ value: r.id, reciter: r }))}
      value={syncEdition}
      onChange={(v) => { setSyncEdition(v); if (playingAyah !== null) playAyah(playingAyah, v); }}
      nameOf={syncReciterNameOf} fieldsOf={reciterFieldsOf(syncReciterNameOf)}
      search={false} labels={reciterPickerLabels} /></React.Suspense>
  );
  const reciterFieldsOf = (nameOf) => ({ reciter }) => [
    nameOf(reciter), reciter?.name, reciter?.nameEn,
    ...(reciterNamesAll?.reciters?.[String(reciter?.id)] ?? []),
    ...(reciterNamesAll?.sync?.[reciter?.id] ?? []),
  ];
  // The language of the meaning actually displayed (English fallback
  // while the interface language's content chunk is still loading);
  // the meaning voice reads that same displayed text.
  const meaningVoiceUrlOf = (item) => meaningVoiceMap?.meaningAudioUrl(
    lang === 'ar' ? null
      : (contentLocale?.meanings?.[String(item?.id)] ? lang : 'en'),
    item?.id,
    import.meta.env.VITE_RUSHD_ANDROID ? 'https://al-rushd.pages.dev' : '') ?? null;
  const renderMeaning = (item) => {
    if (lang === 'ar') return null;
    const local = contentLocale?.meanings?.[String(item?.id)];
    const text = local || item?.meaningEn;
    if (!text) return null;
    // IslamHouse written permission (2026-12-31): where an adopted
    // language's Hisn meaning itself appears, its author, source
    // and page link appear with it — not on a credits page alone.
    const hisnSource = local ? hisnMeaningSource(lang, item?.id) : null;
    return (<>
      <p lang={local ? lang : 'en'} dir={local ? contentDir : 'ltr'}>{text}</p>
      {hisnSource && (
        <p className="source" lang={lang} dir={contentDir}>
          {hisnSource.author} ({hisnSource.authorAr}) · {tr('insightSource').replace('{edition}', hisnSource.source)} ·{' '}
          <a href={hisnSource.url} target="_blank" rel="noreferrer">{hisnSource.url.replace('https://', '')}</a>
          {' '}· v{hisnSource.version}
        </p>
      )}
    </>);
  };
  // Share button for one dhikr on every adhkar/Hisn surface: the
  // dhikr itself, its source, the app tagline and rushd.day.
  const dhikrShare = (item) => (
    <ShareButton tr={tr} title={tr('tagline')} dir="rtl"
      text={textOf(item)} source={cleanSource(item?.source)} />
  );
  // Latin transliteration: shown by default for a non-Arabic UI (as
  // before), hidden for Arabic, until the user chooses either way.
  const showTranslit = store.showTranslit ?? (lang !== 'ar');
  const adhkarFontSize = ['s', 'm', 'l'].includes(store.adhkarFontSize) ? store.adhkarFontSize : 'm';
  const adhkarStyle = { '--adhkar-font': { s: '19px', m: '22px', l: '27px' }[adhkarFontSize] };
  const accessControls = (
    <AdhkarAccessControls tr={tr} showTranslit={showTranslit}
      onToggleTranslit={() => setStore((st) => ({ ...st, showTranslit: !showTranslit }))}
      fontSize={adhkarFontSize}
      onFontSize={(value) => setStore((st) => ({ ...st, adhkarFontSize: value }))} />
  );

  useEffect(() => { storeRef.current = store; }, [store]);
  useEffect(() => {
    let raw = null;
    try { raw = JSON.stringify(store); } catch { raw = null; }
    if (raw && raw === lastRawRef.current) return;
    const result = storageLib.writeStore(localStorage, store);
    if (result.ok) {
      syncedStoreRef.current = store;
      lastRawRef.current = result.raw;
      setStorageFailed(false);
    } else {
      // Quota full even after evicting disposable caches, or corrupt
      // bytes that could not be preserved: keep the changes in memory
      // and warn instead of crashing or pretending they saved.
      setStorageFailed(true);
    }
  }, [store]);
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORE_KEY || !e.newValue || e.newValue === lastRawRef.current) return;
      const parsed = storageLib.parseStoredStore(e.newValue);
      if (parsed.status !== 'ok') {
        // Another tab left corrupt bytes: preserve them, keep ours.
        storageLib.preserveCorruptRaw(localStorage, e.newValue);
        return;
      }
      let remote;
      try { remote = normalizeStore(parsed.value); } catch {
        storageLib.preserveCorruptRaw(localStorage, e.newValue);
        return;
      }
      const merged = storageLib.mergeStores(syncedStoreRef.current, storeRef.current, remote);
      syncedStoreRef.current = remote;
      lastRawRef.current = e.newValue;
      if (merged !== storeRef.current) setStore(merged);
    };
    const retrySave = () => {
      if (!storeRef.current) return;
      let raw = null;
      try { raw = JSON.stringify(storeRef.current); } catch { raw = null; }
      if (!raw || raw === lastRawRef.current) return;
      const result = storageLib.writeStore(localStorage, storeRef.current);
      if (result.ok) {
        syncedStoreRef.current = storeRef.current;
        lastRawRef.current = result.raw;
        setStorageFailed(false);
      }
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', retrySave);
    document.addEventListener('visibilitychange', retrySave);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', retrySave);
      document.removeEventListener('visibilitychange', retrySave);
    };
  }, []);
  // Appearance (UI/UX P0-3): optional light mode + whole-interface
  // text size. main.jsx already applied the saved choice before the
  // first render; this keeps it in step with Settings and with a
  // choice made in another tab (storage merge above).
  const theme = appearanceLib.normalizeTheme(store.theme);
  const uiFontSize = appearanceLib.normalizeUiFontSize(store.uiFontSize);
  useEffect(() => {
    appearanceLib.applyAppearance(document, theme, uiFontSize);
  }, [theme, uiFontSize]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dirOf(lang);
    document.title = lang === 'ar' ? 'رشد | Rushd — أذكار ومواقيت وقرآن' : `${tr('appName')} | رشد — Qur'an, Adhkar & Prayer Times`;
  }, [lang]);
  // `now` drives the next-prayer card, adhan check, Hijri date and
  // overdue marks — all minute-granular (prayer times are whole
  // minutes). Tick once per minute, aligned to the wall-clock minute
  // so the adhan check still runs within a fraction of a second of
  // the prayer time, instead of re-rendering the whole app every
  // second. Returning to the app refreshes immediately.
  useEffect(() => {
    let id = null;
    const schedule = () => {
      const ms = 60000 - (Date.now() % 60000) + 50;
      id = setTimeout(() => { setNow(new Date()); schedule(); }, ms);
    };
    schedule();
    const refresh = () => { if (!document.hidden) setNow(new Date()); };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setInstallPrompt(e); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);
  const refreshOffline = async () => {
    const offlineLib = await loadOffline().catch(() => null);
    if (!offlineLib) { setOfflineError(true); return; }
    setOfflineLibState(offlineLib);
    const [core, quran, storage, sw] = await Promise.all([
      offlineLib.corePackStatus().catch(() => null),
      offlineLib.getQuranPackMeta().catch(() => null),
      offlineLib.storageStatus().catch(() => null),
      offlineLib.serviceWorkerStatus().catch(() => null),
    ]);
    setOfflineState({ core, quran, storage, sw, online: navigator.onLine, standalone: offlineLib.isStandalone() });
  };
  useEffect(() => {
    if (tab !== 'offline') return;
    refreshOffline();
    quranApi.translationMetaFor(lang).then(setTranslationMeta).catch(() => {});
  }, [tab, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const sync = () => setOfflineState((st) => (st ? { ...st, online: navigator.onLine } : st));
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);
  const runOffline = async (kind, action) => {
    setOfflineBusy(kind);
    setOfflineError(false);
    try {
      await action();
      await refreshOffline();
    } catch {
      setOfflineError(true);
      await refreshOffline().catch(() => {});
    } finally {
      setOfflineBusy('');
    }
  };
  useEffect(() => {
    if (tab === 'greats' && openGreat !== null)
      document.getElementById(`great-${openGreat}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [tab, openGreat]);

  // Effective prayer calculation: automatic by country/location unless
  // the user picked a method/madhab manually. Minute adjustments are
  // applied inside calcPrayerTimes, so home, adhan and notifications
  // all agree.
  const place = { countryCode: store.countryCode, tz: store.tz, lat: store.lat, lng: store.lng };
  const autoMethodId = prayerLib.resolveAutoMethod?.(place) ?? store.method;
  const effectiveMethod = store.methodMode === 'auto' ? autoMethodId : store.method;
  const autoMadhab = prayerLib.resolveAutoMadhab?.(place) ?? 'standard';
  const effectiveMadhab = store.madhab === 'auto' ? autoMadhab : (store.madhab ?? 'standard');
  const prayerArgs = { lat: store.lat, lng: store.lng, method: effectiveMethod, tz: store.tz, madhab: effectiveMadhab, adjustments: store.prayerAdjustments };
  const prayerDayKey = ramadanLib.dateKeyInTimeZone(now, store.tz);
  const times = useMemo(
    () => prayerTimesFor({ ...prayerArgs, date: dateAtNoonInTz(prayerDayKey, store.tz) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store.lat, store.lng, effectiveMethod, effectiveMadhab, store.prayerAdjustments, store.tz, prayerDayKey],
  );
  const next = useMemo(() => {
    for (const k of FIVE_PRAYERS) if (times[k] && times[k] > now) return { key: k, at: times[k] };
    const tomorrow = prayerTimesFor({ ...prayerArgs, date: prayerDateAfterDays(now, 1, store.tz) });
    return { key: 'fajr', at: tomorrow.fajr };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [times, now, store.lat, store.lng, effectiveMethod, effectiveMadhab, store.prayerAdjustments, store.tz]);
  useEffect(() => {
    if (!store.adhan) return;
    // Fire at/after the prayer time, never before it: `next` already
    // points past a due prayer, so scan today's five for one that has
    // just become due instead of measuring distance to the next one.
    const dueKey = FIVE_PRAYERS.find((k) => times[k] && now - times[k] >= 0 && now - times[k] < ADHAN_WINDOW_MS);
    if (!dueKey) return;
    // Instance id from the prayer's own civil date in the place's time
    // zone: stable across midnight and reloads, so the same prayer can
    // never sound twice.
    const instance = `${ramadanLib.dateKeyInTimeZone(times[dueKey], store.tz)}-${dueKey}`;
    if (adhanPlayed.current === instance || adhanAttempted.current === instance) return;
    let alreadyPlayed = '';
    try { alreadyPlayed = localStorage.getItem(ADHAN_PLAYED_KEY) ?? ''; } catch { alreadyPlayed = ''; }
    if (alreadyPlayed === instance) { adhanPlayed.current = instance; return; }
    adhanAttempted.current = instance;
    const markPlayed = () => {
      adhanPlayed.current = instance;
      try { localStorage.setItem(ADHAN_PLAYED_KEY, instance); } catch { /* ref still guards this session */ }
    };    
    playAdhanVoice(store.adhanVoice).then(markPlayed).catch(() => {
      // Playback blocked (e.g. autoplay policy): do not mark it played.
      // Retry once on the next interaction while the prayer is still
      // recent, instead of failing silently forever.
      const retry = () => {
        window.removeEventListener('pointerdown', retry);
        window.removeEventListener('keydown', retry);
        if (adhanPlayed.current === instance) return;
        if (Date.now() - times[dueKey].getTime() > 5 * 60000) return;
        playAdhanVoice(store.adhanVoice).then(markPlayed).catch(() => {});
      };
      window.addEventListener('pointerdown', retry);
      window.addEventListener('keydown', retry);
    });
  }, [now, times, store.adhan, store.adhanVoice, store.tz]);

  // Memoized: `now` ticks every second and re-renders the app, so a
  // fresh normalized object each render would re-run the schedule
  // effect below (SW sync + IndexedDB write + timer re-arm) every
  // second even with notifications off.
  const notifSettings = useMemo(
    () => notifLib.normalizeNotifications(store.notifications),
    [store.notifications],
  );
  const setNotif = (patch) => setStore((s) => ({
    ...s,
    notifications: notifLib.normalizeNotifications({ ...(s.notifications ?? {}), ...patch }),
  }));
  const applyNativeNotifState = (state) => {
    if (!state) return null;
    setNativeNotif(state);
    setNotifPerm(state.permission);
    return state;
  };
  const refreshNativeNotif = async () => applyNativeNotifState(
    await nativeCall('getNativeNotificationState',),
  );
  // Android permission/exact-alarm grants can change in system settings
  // while Rushd is backgrounded; refresh on return so the schedule
  // effect re-arms alarms with the new grant instead of stale state.
  useEffect(() => {
    refreshNativeNotif();
    const refresh = () => { if (!document.hidden) refreshNativeNotif(); };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ensureNotifPermission = async () => {
    const native = applyNativeNotifState(
      await nativeCall('requestNativeNotificationPermission',),
    );
    if (native) return native.permission;
    if (notifLib.notifPermission() === 'default') {
      const permission = await notifLib.requestNotifPermission();
      setNotifPerm(permission);
      return permission;
    }
    return notifLib.notifPermission();
  };
  const requestNotifIfNeeded = async (value) => {
    if (value) await ensureNotifPermission();
  };
  const toggleNotif = async (key, value) => {
    await requestNotifIfNeeded(value);
    setNotif({ [key]: value });
  };
  const setPrayerMaster = async (value) => {
    await requestNotifIfNeeded(value);
    setStore((s) => {
      const current = notifLib.normalizeNotifications(s.notifications);
      const prayers = value && !FIVE_PRAYERS.some((key) => current.prayers[key].enabled)
        ? Object.fromEntries(FIVE_PRAYERS.map((key) => [key, { ...current.prayers[key], enabled: true }]))
        : current.prayers;
      return { ...s, notifications: { ...current, prayer: value, prayers } };
    });
  };
  const setPrayerNotification = (key, patch) => setStore((s) => {
    const current = notifLib.normalizeNotifications(s.notifications);
    const prayers = {
      ...current.prayers,
      [key]: { ...current.prayers[key], ...patch },
    };
    const anyEnabled = FIVE_PRAYERS.some((prayer) => prayers[prayer].enabled);
    return {
      ...s,
      notifications: {
        ...current,
        prayer: patch.enabled === true ? true : (anyEnabled ? current.prayer : false),
        prayers,
      },
    };
  });
  const togglePrayerNotification = async (key, value) => {
    await requestNotifIfNeeded(value);
    setPrayerNotification(key, { enabled: value });
  };
  // Local notification schedule: in the Android shell the 7-day events
  // go to native AlarmManager (closed-app + boot restore); on web/PWA
  // page timers while open + the same schedule in the Service Worker.
  const dayStamp = todayKey(now);
  useEffect(() => {
    let cancelled = false;
    let timers = [];
    const anyOn = (notifSettings.prayer && FIVE_PRAYERS.some((key) => notifSettings.prayers[key].enabled))
      || notifSettings.adhkar || notifSettings.wisdom
      || (notifSettings.custom ?? []).some((r) => r.enabled)
      || (store.todos ?? []).some((t) => t.remind && !t.done);
    if (!anyOn) {
      notifLib.syncScheduleToSW([]);
      nativeCall('syncNativeNotifications',[]);
      return () => { cancelled = true; };
    }
    const base = new Date();
    const prayerDays = Array.from({ length: 7 }, (_, i) => {
      const t = prayerTimesFor({ ...prayerArgs, date: prayerDateAfterDays(base, i, store.tz) });
      return Object.fromEntries(FIVE_PRAYERS.map((k) => [k, t[k]]));
    });
    const events = notifLib.buildEvents({
      settings: notifSettings, now: base, prayerDays, todos: store.todos ?? [],
      labels: {
        prayerTitle: (k) => tr(k),
        prayerBody: (k, at, before = 0) => (before > 0
          ? tr('prayerBeforeNotifBody')
            .replace('{name}', tr(k))
            .replace('{duration}', fmtMinuteDuration(lang, before))
            .replace('{time}', fmtTime(lang, at, store.tz))
          : tr('prayerNotifBody').replace('{name}', tr(k)).replace('{time}', fmtTime(lang, at, store.tz))),
        adhkarTitle: (k) => tr(k),
        adhkarBody: () => tr('adhkarNotifBody'),
        wisdomTitle: tr('lightOfHour'),
        wisdomBody: (when) => {
          const idx = WISDOM.length ? (dayOfYear(when) * 24 + when.getHours()) % WISDOM.length : -1;
          const w = idx >= 0 ? (contentLocale?.wisdom?.[idx] ?? WISDOM[idx]) : null;
          return w ? `${textOf(w)}${w.author ? ` — ${w.author}` : ''}` : tr('lightOfHour');
        },
        customTitle: tr('notifications'),
        todoTitle: tr('todos'),
        todoBody: (text) => tr('todoNotifBody').replace('{text}', text),
      },
    });
    (async () => {
      const native = await nativeCall('syncNativeNotifications',events, {
        channelName: tr('notifications'),
        channelDescription: tr('nativeNotifLimits'),
        // Android notification sound itself: only when the licensed
        // recordings were bundled as raw resources at build time
        // (scripts/install-android-adhan-sounds.mjs sets this flag in
        // the Android workflow). Without the files, no channel may
        // reference a missing sound.
        adhanVoiceId: adhanLib.normalizeAdhanVoiceId(store.adhanVoice),
        adhanSoundResource: import.meta.env.VITE_RUSHD_ANDROID_ADHAN_SOUNDS === '1'
          ? adhanLib.adhanVoiceById(store.adhanVoice).androidResource
          : '',
        adhanChannelName: tr('adhanNotificationVoice'),
      });
      if (cancelled) return;
      if (native) {
        // Native alarms own delivery in Android; clear any web schedule
        // and do not arm page timers, or the same alert would fire twice.
        applyNativeNotifState(native);
        notifLib.syncScheduleToSW([]);
        return;
      }
      if (notifLib.notifPermission() !== 'granted') {
        notifLib.syncScheduleToSW([]);
        return;
      }
      notifLib.syncScheduleToSW(events);
    if (!firedNotifs.current) {
      try { firedNotifs.current = new Set(JSON.parse(localStorage.getItem('al-rushd-notif-fired') ?? '[]')); }
      catch { firedNotifs.current = new Set(); }
    }
    timers = events
      .filter((e) => e.at - Date.now() < 48 * 3600000)
      .map((e) => setTimeout(() => {
        if (firedNotifs.current.has(e.key)) return;
        firedNotifs.current.add(e.key);
        const recent = [...firedNotifs.current].slice(-300);
        firedNotifs.current = new Set(recent);
        try { localStorage.setItem('al-rushd-notif-fired', JSON.stringify(recent)); } catch { /* quota: the notification still shows */ }
        notifLib.showNotification(e.title, e.body, e.key, e.url);
      }, Math.max(0, e.at - Date.now())));
    })();
    return () => { cancelled = true; timers.forEach(clearTimeout); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifSettings, lang, contentLocale, store.lat, store.lng, effectiveMethod, effectiveMadhab, store.prayerAdjustments, store.tz, store.todos, dayStamp, store.adhanVoice, nativeNotif?.permission, nativeNotif?.exactAlarm]);

  const day = store.wird[todayKey()] ?? emptyWirdDay();
  const goalStreak = useMemo(
    () => dailyGoal.streakInfo(store.wird, store.goals),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store.wird, store.goals, todayKey()],
  );
  const setGoal = (field, value) => setStore((s) => ({
    ...s, goals: dailyGoal.normalizeGoals({ ...s.goals, [field]: value }),
  }));
  const setDay = (patch) => setStore((s) => ({ ...s, wird: { ...s.wird, [todayKey()]: { ...(s.wird[todayKey()] ?? emptyWirdDay()), ...patch } } }));
  // Prayer tracker + qada (third P1): statuses and the qada balance
  // live on this device only and stay in sync with the wird prayer
  // checkboxes, so the daily goal and the tracker never disagree.
  const prayerTracker = useMemo(
    () => prayerTrackerLib.normalizeTracker(store.prayerTracker),
    [store.prayerTracker],
  );
  const setPrayerMark = (date, prayer, status) => setStore((s) => {
    const nextTracker = prayerTrackerLib.setPrayerStatus(s.prayerTracker, date, prayer, status);
    const wirdDay = { ...emptyWirdDay(), ...(s.wird[date] ?? {}), prayers: prayerTrackerLib.wirdPrayersForDay(nextTracker, date) };
    return { ...s, prayerTracker: nextTracker, wird: { ...s.wird, [date]: wirdDay } };
  });
  const toggleWirdPrayer = (i, checked) => {
    const prayer = FIVE_PRAYERS[i];
    const current = prayerTracker.days[todayKey()]?.[prayer];
    if (checked && !prayerTrackerLib.isDoneStatus(current)) setPrayerMark(todayKey(), prayer, 'prayed');
    else if (!checked && prayerTrackerLib.isDoneStatus(current)) setPrayerMark(todayKey(), prayer, null);
    else { const p = [...day.prayers]; p[i] = checked; setDay({ prayers: p }); }
  };
  const setQadaField = (field, prayer, value) => setStore((s) => ({
    ...s, prayerTracker: prayerTrackerLib.setQadaCount(s.prayerTracker, field, prayer, value),
  }));
  const trackerBalances = useMemo(() => prayerTrackerLib.qadaBalances(prayerTracker), [prayerTracker]);
  const trackerStats30 = useMemo(
    () => prayerTrackerLib.trackerStats(prayerTracker, now, 30),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prayerTracker, dayStamp],
  );
  // The tracker Date object is always defined (Ali, 2026-12-29: it
  // was used but never defined, so the tracker blanked the page).
  // Local noon avoids DST/midnight edges shifting the shown day;
  // trackerDate only ever holds today or an addDaysKey result.
  const trackerDateObj = new Date(`${trackerDate}T12:00:00`);
  const trackerSummary = useMemo(
    () => prayerTrackerLib.daySummary(prayerTracker, trackerDate),
    [prayerTracker, trackerDate],
  );
  const trackerTimes = useMemo(
    () => prayerTimesFor({ ...prayerArgs, date: trackerDateObj }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [trackerDate, store.lat, store.lng, effectiveMethod, effectiveMadhab, store.prayerAdjustments, store.tz],
  );
  // Hijri calendar + Ramadan (first P2): the civil day follows the
  // chosen prayer place's time zone; imsakia rows reuse exactly the
  // same prayer calculation (method, madhab, minute adjustments).
  const ramadanTodayKey = ramadanLib.dateKeyInTimeZone(now, store.tz);
  const ramadanInfo = useMemo(
    () => ramadanLib.ramadanInfo(ramadanTodayKey),
    [ramadanTodayKey],
  );
  // Ramadan countdown story-image share (Ali, 2027-01-02): logo,
  // countdown, days left, calculated start, tagline, rushd.day.
  const ramadanShareButton = ramadanInfo ? (
    <ShareButton tr={tr} title={tr('ramadanCountdown')} heading={tr('ramadanCountdown')} dir={contentDir}
      text={ramadanInfo.inRamadan ? tr('ramadanTodayDay').replace('{day}', fmtNum(lang, ramadanInfo.dayOfRamadan)) : `${fmtNum(lang, ramadanInfo.daysUntil)} ${tr('days')}`}
      source={ramadanInfo.inRamadan ? `${tr('ramadanDaysLeft')}: ${fmtNum(lang, ramadanInfo.daysLeft)} ${tr('days')} · ${tr('eidAlFitrOn')}: ${fmtGregorianKey(lang, ramadanInfo.eid)}` : `${tr('daysUntilRamadan')} · ${tr('ramadanStartsOn')}: ${fmtGregorianKey(lang, ramadanInfo.start)}`} />
  ) : null;
  const calendar = useMemo(
    () => ramadanLib.hijriMonthDays(calendarMonth.year, calendarMonth.month, ramadanTodayKey),
    [calendarMonth, ramadanTodayKey],
  );
  const fastingTracker = useMemo(
    () => ramadanLib.normalizeFastingTracker(store.fastingTracker),
    [store.fastingTracker],
  );
  const fastingSummary = useMemo(
    () => ramadanLib.fastingSummary(
      fastingTracker,
      (ramadanInfo?.summaryDays ?? ramadanInfo?.days ?? []).map((d) => d.dateKey),
    ),
    [fastingTracker, ramadanInfo],
  );
  const imsakMinutes = ramadanLib.normalizeImsakMinutes(store.imsakMinutes);
  const imsakiaRows = useMemo(() => {
    if (tab !== 'ramadan' || !ramadanInfo) return [];
    return ramadanInfo.days.map((day) => {
      const dayTimes = prayerTimesFor({ ...prayerArgs, date: dateAtNoonInTz(day.dateKey, store.tz) });
      return {
        ...day,
        times: dayTimes,
        imsak: dayTimes.fajr ? new Date(dayTimes.fajr.getTime() - imsakMinutes * 60000) : null,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, ramadanInfo?.start, store.lat, store.lng, effectiveMethod, effectiveMadhab, store.prayerAdjustments, store.tz, imsakMinutes]);
  const setFastMark = (date, status) => setStore((st) => ({
    ...st, fastingTracker: ramadanLib.setFastStatus(st.fastingTracker, date, status),
  }));
  const setFastingQada = (field, value) => setStore((st) => ({
    ...st, fastingTracker: ramadanLib.setFastingQada(st.fastingTracker, field, value),
  }));
  const goCalendarToday = () => {
    const h = ramadanLib.hijriParts(ramadanTodayKey);
    if (h) setCalendarMonth({ year: h.year, month: h.month });
    setCalendarDate(ramadanTodayKey);
  };
  // Adaptive khatmah plan (fourth P1): stored on this device only.
  // Logging reading mirrors the applied pages into today's wird page
  // counter, and undoing today's log mirrors them back, so the daily
  // goal and the plan never disagree.
  const createKhatmah = ({ targetDays, startPage, completions }) => setStore((s) => ({
    ...s,
    khatmah: khatmahLib.createPlan({ startDate: todayKey(), targetDays, startPage, completions }),
  }));
  const logKhatmah = (pages) => setStore((s) => {
    const { plan, applied } = khatmahLib.logPages(s.khatmah, pages, todayKey());
    if (!applied) return s;
    const wirdDay = { ...emptyWirdDay(), ...(s.wird[todayKey()] ?? {}) };
    wirdDay.pages = Math.max(0, (wirdDay.pages ?? 0) + applied);
    return { ...s, khatmah: plan, wird: { ...s.wird, [todayKey()]: wirdDay } };
  });
  const undoKhatmah = () => setStore((s) => {
    const { plan, undone, date } = khatmahLib.undoLastLog(s.khatmah);
    if (!undone || date !== todayKey()) return { ...s, khatmah: plan };
    const wirdDay = { ...emptyWirdDay(), ...(s.wird[todayKey()] ?? {}) };
    wirdDay.pages = Math.max(0, (wirdDay.pages ?? 0) - undone);
    return { ...s, khatmah: plan, wird: { ...s.wird, [todayKey()]: wirdDay } };
  });
  const openKhatmahPage = (page) => {
    const start = quranApi.PAGE_STARTS[Math.min(khatmahLib.TOTAL_PAGES, Math.max(1, page)) - 1];
    setTab('quran');
    if (start) openStart(start);
  };
  // Family khatmah by code (second P2): state lives on this device;
  // relatives exchange snapshot codes and imports merge them.
  const openFamilyJuz = (juz) => {
    const start = quranApi.JUZ_STARTS[Math.min(30, Math.max(1, juz)) - 1];
    setTab('quran');
    if (start) openStart(start);
  };
  // Completing a recurring task spawns its next occurrence (same text,
  // time, priority, repeat and reminder). spawnedNextId guards against
  // duplicates if the task is unchecked and completed again; unchecking
  // removes the spawned copy while it is still unfinished.
  const toggleTodo = (task, done) => setStore((s) => {
    let todos = s.todos ?? [];
    if (done) {
      const nextDate = task.spawnedNextId ? null : notifLib.nextTaskDate(task, todayKey());
      const nextId = nextDate ? `t${Date.now()}-${Math.random().toString(36).slice(2, 8)}` : null;
      todos = todos.map((x) => (x.id === task.id ? { ...x, done: true, spawnedNextId: nextId ?? x.spawnedNextId ?? null } : x));
      if (nextDate) {
        todos = [...todos, {
          id: nextId, text: task.text, date: nextDate, time: task.time || '09:00',
          priority: task.priority, repeat: task.repeat, anchorDay: task.anchorDay,
          remind: task.remind, done: false, createdAt: Date.now(),
        }];
      }
    } else {
      const spawned = todos.find((x) => x.id === task.spawnedNextId);
      if (spawned && !spawned.done) todos = todos.filter((x) => x.id !== spawned.id);
      todos = todos.map((x) => (x.id === task.id ? { ...x, done: false, spawnedNextId: spawned && !spawned.done ? null : x.spawnedNextId ?? null } : x));
    }
    return { ...s, todos };
  });
  const wisdomIndex = WISDOM.length ? (dayOfYear() * 24 + now.getHours()) % WISDOM.length : -1;
  const wisdom = wisdomIndex >= 0 ? WISDOM[wisdomIndex] : null;
  const wisdomLocal = wisdomIndex >= 0 ? contentLocale?.wisdom?.[wisdomIndex] : null;
  const personIndex = GREATS.length ? dayOfYear() % GREATS.length : -1;
  const person = personIndex >= 0 ? GREATS[personIndex] : null;
  const personLocal = personIndex >= 0 ? contentLocale?.greats?.[personIndex] : null;
  const personName = pick(personLocal ?? person, ['name', 'title']);
  const personSummary = pick(personLocal ?? person, ['summary', 'bio', 'text']);
  const [personLang, personDir] = personLocal ? [lang, contentDir] : ['ar', 'rtl'];
  const methodObj = METHODS.find((m) => m.id === effectiveMethod);
  const methodName = (lang === 'ar' && methodObj?.nameAr) ? methodObj.nameAr : (methodObj?.name ?? '');
  const autoMethodObj = METHODS.find((m) => m.id === autoMethodId);
  const autoMethodName = (lang === 'ar' && autoMethodObj?.nameAr) ? autoMethodObj.nameAr : (autoMethodObj?.name ?? '');
  const currentCity = CITIES.find((c) => c.name === store.cityName);
  const cityDisplay = currentCity ? cityLabel(currentCity, lang) : store.cityName;
  // Android home-screen widgets (third P2): publish one pre-localized
  // snapshot to the native shell whenever what the widgets show changes.
  // No-op on web/PWA; stored only in the app's private storage on-device
  // (see src/lib/widgetSnapshot.js and android-widgets/).
  const widgetGoalPercent = dailyGoal.dayPercent(day, store.goals);
  // Depend on primitive values, not the `next.at` Date object: prayer
  // times are recomputed on the one-second tick, so a fresh Date with
  // the same instant would otherwise republish the snapshot (and force
  // a native widget redraw) every second.
  const nextPrayerAt = next.at ? next.at.getTime() : 0;
  const widgetHijri = hijriDate(lang, now, store.tz);
  useEffect(() => {
    widgetLib.publishWidgetSnapshot({
      appName: tr('appName'),
      nextPrayerLabel: tr('nextPrayer'),
      nextPrayerName: next.key ? tr(next.key) : '',
      nextPrayerTime: next.at ? fmtTime(lang, next.at, store.tz) : '',
      nextPrayerAt,
      city: cityDisplay,
      hijri: widgetHijri,
      goalLabel: tr('dailyGoal'),
      goalPercent: widgetGoalPercent,
      streakText: `${tr('streak')}: ${fmtNum(lang, goalStreak.current)} ${tr('days')}`,
      openAppLabel: tr('widgetOpenApp'),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, next.key, nextPrayerAt, cityDisplay, store.tz, widgetHijri, widgetGoalPercent, goalStreak.current]);
  const chooseCity = (name) => { const c = CITIES.find((x) => x.name === name); if (c) setStore((s) => ({ ...s, cityName: c.name, lat: c.lat, lng: c.lng, tz: c.tz || s.tz, countryCode: c.countryCode ?? '' })); };
  const applyLocation = (name, lat, lng, tz, countryCode = '') => {
    if (!locationLib.validCoords(lat, lng)) { setGpsError(tr('invalidCoords')); return; }
    setGpsError(''); setPlaceResults([]);
    setStore((s) => ({ ...s, cityName: name, lat, lng, tz: tz || s.tz, countryCode: countryCode || '' }));
  };
  const useGps = () => {
    if (!navigator.geolocation) { setGpsError(tr('gpsError')); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => applyLocation(tr('currentLocation'), pos.coords.latitude, pos.coords.longitude, locationLib.deviceTimeZone()),
      () => setGpsError(tr('gpsError')),
      { timeout: 10000 },
    );
  };
  async function doPlaceSearch() {
    if (placeQuery.trim().length < 2) return;
    setPlaceState('loading'); setPlaceResults([]);
    try {
      const rows = await locationLib.searchPlaces(placeQuery, lang);
      setPlaceResults(rows); setPlaceState(rows.length ? '' : 'empty');
    } catch { setPlaceState('error'); }
  }
  const locationPicker = (
    <div className="locationpicker">
      <h3>{tr('locationSection')}</h3>
      <p>{cityDisplay} · <span dir="ltr">{store.lat.toFixed(4)}, {store.lng.toFixed(4)}</span> · {store.tz}</p>
      <button className="primary" onClick={useGps}><Icon name="pin" size={18} /> {tr('useMyLocation')}</button>
      <h4>{tr('searchCity')}</h4>
      <div className="row">
        <SearchBox value={placeQuery} onChange={setPlaceQuery} placeholder={tr('citySearchPlaceholder')} />
        <button className="primary" onClick={doPlaceSearch}>{tr('search')}</button>
      </div>
      {placeState === 'loading' && <LoadingState text={tr('loading')} />}
      {placeState === 'error' && <p className="notice" role="alert">{tr('error')}</p>}
      {placeState === 'empty' && <Empty text={tr('noPlaceResults')} hint={tr('emptySearchHint')} />}
      {placeResults.map((r, i) => (
        <button key={i} className="listitem" onClick={() => applyLocation(r.name, r.lat, r.lng, r.tz || locationLib.deviceTimeZone(), r.countryCode)}>
          <Icon name="pin" size={16} /> {r.name}
        </button>
      ))}
      <p className="notice">{tr('placeSearchNote')}</p>
      <h4>{tr('manualCoords')}</h4>
      <div className="row">
        <input type="number" step="any" inputMode="decimal" value={manualLat} onChange={(e) => setManualLat(e.target.value)} placeholder={tr('latitude')} aria-label={tr('latitude')} dir="ltr" />
        <input type="number" step="any" inputMode="decimal" value={manualLng} onChange={(e) => setManualLng(e.target.value)} placeholder={tr('longitude')} aria-label={tr('longitude')} dir="ltr" />
      </div>
      <label className="row spread">{tr('timezone')}
        <select value={manualTz || store.tz} onChange={(e) => setManualTz(e.target.value)} aria-label={tr('timezone')}>
          {[...new Set([manualTz || store.tz, store.tz, ...locationLib.timeZones()])].map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
      </label>
      <button className="primary" disabled={manualLat === '' || manualLng === ''}
        onClick={() => applyLocation(tr('manualLocation'), Number(manualLat), Number(manualLng), manualTz || store.tz)}>
        {tr('applyLocation')}
      </button>
      {gpsError && <p className="notice" role="alert">{gpsError}</p>}
    </div>
  );

  const MUSHAF_GROUP_SIZE = 15;
  const groupOfAyah = (n) => Math.floor((Math.max(1, n) - 1) / MUSHAF_GROUP_SIZE);
  // Resume point: saved locally with page/juz and time whenever the
  // reader actually lands on an ayah (open, flip, tap, go-to, recite).
  const saveLastRead = (surahNum, ayahNum, list = ayahs) => {
    const meta = list.find((a) => a.n === ayahNum);
    const pos = normalizeQuranPosition({ surah: surahNum, ayah: ayahNum, page: meta?.page, juz: meta?.juz, updatedAt: Date.now() });
    if (pos) setStore((st) => ({ ...st, lastRead: pos }));
  };
  const goToGroup = (g, { scroll = true } = {}) => {
    const total = Math.max(1, Math.ceil(ayahs.length / MUSHAF_GROUP_SIZE));
    const next = Math.max(0, Math.min(total - 1, g));
    const first = next * MUSHAF_GROUP_SIZE + 1;
    setPageTurn(next > mushafGroup ? 'next' : next < mushafGroup ? 'prev' : '');
    setMushafGroup(next); setTargetAyah(first); closeAyahInsight();
    saveLastRead(surah, first);
    if (scroll) setTimeout(() => document.getElementById('mushaf-article')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };
  // Ayah tap (fifth P0): tapping an ayah keeps saving the reading place
  // and now also opens its Tafsir al-Muyassar + meaning translation
  // (quranApi.fetchAyahInsight). A request counter drops stale replies
  // when the reader taps another ayah or navigates away mid-fetch.
  const closeAyahInsight = () => { insightReqRef.current += 1; setAyahInsight(null); setAyahMenuMsg(''); };
  async function openAyahInsight(a) {
    if (surah === null || !a) return;
    setTargetAyah(a.n); saveLastRead(surah, a.n); setAyahMenuMsg('');
    const req = insightReqRef.current + 1;
    insightReqRef.current = req;
    setAyahInsight({ surah, ayah: a.n, text: a.text, status: 'loading', data: null });
    setTimeout(() => document.getElementById('ayah-menu')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80);
    try {
      const data = await quranApi.fetchAyahInsight(surah, a.n, lang);
      if (insightReqRef.current === req) setAyahInsight({ surah, ayah: a.n, text: a.text, status: '', data });
    } catch {
      if (insightReqRef.current === req) setAyahInsight({ surah, ayah: a.n, text: a.text, status: 'error', data: null });
    }
  }
  // Unified ayah menu (UI/UX P1-3): every per-ayah action in one
  // place — play/pause/resume the synced recitation from this ayah,
  // bookmark, copy, share, hide-other-ayahs focus — above the
  // Tafsir/translation that tapping already opened. Playing closes
  // the menu so the recitation (and the focus fade) owns the page;
  // pausing keeps it open.
  const ayahMenuPlay = (a) => {
    const action = ayahMenuLib.ayahPlayAction({ playingAyah, syncPaused, ayah: a.n });
    if (action === 'pause') { syncAudioRef.current?.pause(); setSyncPaused(true); return; }
    if (action === 'resume') { syncAudioRef.current?.play().catch(() => {}); setSyncPaused(false); closeAyahInsight(); return; }
    playAyah(a.n); // closes the menu itself
  };
  const ayahMenuText = (a) => ayahMenuLib.ayahShareText({
    text: a.text, surahName: SURAHS[surah - 1]?.name, verseLabel: tr('verse'), ayah: a.n,
  });
  const copyAyah = async (a) => {
    const text = ayahMenuText(a);
    try { await navigator.clipboard.writeText(text); setAyahMenuMsg(tr('copied')); }
    catch { setAyahMenuMsg(text); }
  };
  const shareAyah = async (a) => {
    const text = ayahMenuText(a);
    const url = 'https://al-rushd.pages.dev/';
    try {
      if (navigator.share) { await navigator.share({ title: `${SURAHS[surah - 1]?.name} · ${tr('verse')} ${a.n}`, text, url }); return; }
      throw new Error('no-share');
    } catch (e) {
      if (e?.name === 'AbortError') return; // user closed the share sheet
      try { await navigator.clipboard.writeText(`${text}\n${url}`); setAyahMenuMsg(tr('copied')); }
      catch { setAyahMenuMsg(url); }
    }
  };
  const hideOtherAyahsToggle = () => (
    <label className="row spread ayah-focus-toggle">
      <span>{tr('hideOtherAyahs')}</span>
      <input type="checkbox" checked={store.hideOtherAyahs === true}
        onChange={(e) => setStore((st) => ({ ...st, hideOtherAyahs: e.target.checked }))} />
    </label>
  );
  // Memorization self-test (UI/UX P2-4): ayahs hide behind their
  // first-word cue; tapping reveals instead of opening the menu.
  // Marks (known / needs review) are the only stored part, on the
  // device only — the session itself is never saved or sent.
  const hifzHidden = (a) => hifzTestLib.isAyahHidden({ session: hifzSession, revealed: hifzRevealed, ayah: a.n });
  const revealAyah = (a) => { setTargetAyah(a.n); setHifzRevealed((r) => new Set(r).add(a.n)); };
  const hifzStats = hifzTestLib.hifzStats(store.hifzMarks, surah);
  // Finger swipe + pinch zoom on the mushaf page. Swipe (Ali's
  // request): drag horizontally and the page follows the finger with
  // a 3D turn; releasing past a clear threshold (or a quick flick)
  // flips to the next/previous 15-ayah group, otherwise it settles
  // back. RTL mushaf convention: swipe right = next group, swipe
  // left = previous. Vertical movement is left to the browser
  // (touch-action: pan-y) so page scrolling still works, a plain tap
  // still selects an ayah (clicks after a real drag are suppressed),
  // and the synced recitation/highlighting are untouched. Arrows
  // stay as they are. Pinch (UI/UX P2-1): a second finger cancels
  // any swipe and starts a pinch that adjusts the same Mushaf font
  // size as the settings slider (18-44), live while pinching and
  // saved on release, so the two controls never disagree.
  const mushafSwipe = {
    onPointerDown: (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      mushafPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mushafPointersRef.current.size === 2) {
        // Second finger: cancel the swipe, start the pinch.
        mushafDragRef.current = null; setMushafDrag(null);
        const [a, b] = [...mushafPointersRef.current.values()];
        mushafPinchRef.current = {
          startDistance: mushafThemeLib.pinchDistance(a, b),
          startFont: mushafThemeLib.normalizeMushafFont(store.quranFont),
        };
        suppressAyahClickRef.current = Date.now();
        return;
      }
      if (!e.isPrimary) return;
      mushafDragRef.current = {
        id: e.pointerId, startX: e.clientX, startY: e.clientY,
        lastX: e.clientX, lastT: performance.now(), velocity: 0,
        width: e.currentTarget.getBoundingClientRect().width || 320, locked: false,
      };
    },
    onPointerMove: (e) => {
      if (mushafPointersRef.current.has(e.pointerId)) {
        mushafPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (mushafPinchRef.current && mushafPointersRef.current.size >= 2) {
        e.preventDefault();
        const [a, b] = [...mushafPointersRef.current.values()];
        setPinchFont(mushafThemeLib.pinchFontSize(
          mushafPinchRef.current.startFont,
          mushafPinchRef.current.startDistance,
          mushafThemeLib.pinchDistance(a, b),
        ));
        return;
      }
      const d = mushafDragRef.current;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (!d.locked) {
        if (Math.hypot(dx, dy) < 10) return;
        if (Math.abs(dy) >= Math.abs(dx)) { mushafDragRef.current = null; return; } // vertical: let it scroll
        d.locked = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* capture is best-effort */ }
      }
      e.preventDefault();
      const now = performance.now();
      if (now > d.lastT) d.velocity = (e.clientX - d.lastX) / (now - d.lastT);
      d.lastX = e.clientX; d.lastT = now;
      const total = Math.max(1, Math.ceil(ayahs.length / MUSHAF_GROUP_SIZE));
      const dir = dx > 0 ? 'next' : 'prev';
      const can = dir === 'next' ? mushafGroup < total - 1 : mushafGroup > 0;
      const clamped = Math.max(-d.width * 0.6, Math.min(d.width * 0.6, dx));
      const threshold = Math.max(56, Math.min(110, d.width * 0.22));
      setMushafDrag({ x: can ? clamped : clamped * 0.3, ready: can && Math.abs(dx) >= threshold, dir, can });
    },
    onPointerUp: (e) => {
      mushafPointersRef.current.delete(e.pointerId);
      if (mushafPinchRef.current) {
        // Commit the pinched size once a finger lifts; the remaining
        // finger does not become a swipe or a tap.
        if (pinchFont !== null) {
          setStore((st) => ({ ...st, quranFont: mushafThemeLib.normalizeMushafFont(pinchFont) }));
        }
        mushafPinchRef.current = null; setPinchFont(null);
        mushafDragRef.current = null; setMushafDrag(null);
        suppressAyahClickRef.current = Date.now();
        return;
      }
      const d = mushafDragRef.current;
      if (!d || e.pointerId !== d.id) return;
      mushafDragRef.current = null;
      if (!d.locked) return; // plain tap: ayah click proceeds as before
      suppressAyahClickRef.current = Date.now();
      const dx = e.clientX - d.startX;
      const threshold = Math.max(56, Math.min(110, d.width * 0.22));
      const flick = Math.abs(dx) >= 36 && Math.abs(d.velocity) >= 0.45 && Math.sign(d.velocity) === Math.sign(dx);
      setMushafDrag(null);
      const total = Math.max(1, Math.ceil(ayahs.length / MUSHAF_GROUP_SIZE));
      const target = mushafGroup + (dx > 0 ? 1 : -1);
      if ((Math.abs(dx) >= threshold || flick) && target >= 0 && target < total) goToGroup(target, { scroll: false });
    },
    onPointerCancel: (e) => {
      mushafPointersRef.current.delete(e.pointerId);
      if (mushafPinchRef.current && mushafPointersRef.current.size < 2) {
        // Cancelled pinch (browser took the gesture): keep the size
        // reached so far rather than snapping back.
        if (pinchFont !== null) {
          setStore((st) => ({ ...st, quranFont: mushafThemeLib.normalizeMushafFont(pinchFont) }));
        }
        mushafPinchRef.current = null; setPinchFont(null);
        suppressAyahClickRef.current = Date.now();
      }
      mushafDragRef.current = null; setMushafDrag(null);
    },
    onClickCapture: (e) => {
      if (Date.now() - suppressAyahClickRef.current < 400) { e.preventDefault(); e.stopPropagation(); }
    },
  };
  async function openSurah(n, ayah = 1) {
    const maxAyah = AYAH_COUNTS[n - 1] || ayah;
    const target = Math.max(1, Math.min(maxAyah, Number(ayah) || 1));
    const req = surahReqRef.current + 1;
    surahReqRef.current = req;
    stopSync(); closeAyahInsight();
    setSurah(n); setTargetAyah(target); setMushafGroup(groupOfAyah(target)); setPageTurn(''); setQuranState('loading'); setAyahs([]);
    try {
      const [list, meta] = await Promise.all([
        quranApi.fetchSurah(n, lang),
        quranApi.translationMetaFor(lang).catch(() => null),
      ]);
      if (surahReqRef.current !== req) return; // a newer surah open won
      setAyahs(list); setTranslationMeta(meta); setQuranState('');
      // Only a surah that actually loaded becomes the resume point; a
      // failed open never overwrites where the reader left off.
      saveLastRead(n, target, list);
    } catch { if (surahReqRef.current === req) setQuranState('error'); }
  }
  async function doVerseSearch(queryOverride) {
    const q = String(queryOverride ?? verseQuery).trim();
    if (!q || verseSearchState === 'loading') return;
    if (queryOverride !== undefined) setVerseQuery(q);
    setVerseSearchState('loading'); setSearched(false);
    try {
      const scope = verseSearchScope === 'surah' && surah !== null ? surah : 'all';
      const { results, total, queryUsed, translationMeta: meta } = await quranApi.searchVerses(q, lang, scope);
      setVerseResults(results); setVerseSearchTotal(total); setVerseQueryUsed(queryUsed); setSearchMeta((m) => ({ ...m, v: meta }));
      setVerseSearchState(''); setSearched(true);
      setStore((st) => ({
        ...st,
        quranSearchHistory: [q, ...(st.quranSearchHistory ?? []).filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 8),
      }));
    } catch { setVerseSearchState('error'); }
  }
  useEffect(() => {
    if (surah !== null && ayahs.length && targetAyah > 1 && groupOfAyah(targetAyah) === mushafGroup) {
      const id = setTimeout(() => document.getElementById(`ayah-${targetAyah}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      return () => clearTimeout(id);
    }
  }, [surah, ayahs, targetAyah, mushafGroup]);
  const isBookmarked = (surahNum, ayahNum) =>
    store.bookmarks.some((x) => x.surah === surahNum && x.ayah === ayahNum);
  const toggleBookmark = (b) => setStore((s) => {
    const exists = s.bookmarks.some((x) => x.surah === b.surah && x.ayah === b.ayah);
    if (exists) {
      return {
        ...s,
        bookmarks: s.bookmarks.filter((x) => !(x.surah === b.surah && x.ayah === b.ayah)),
        mushafBookmark: s.mushafBookmark?.surah === b.surah && s.mushafBookmark?.ayah === b.ayah ? null : s.mushafBookmark,
      };
    }
    const entry = normalizeQuranPosition({ ...b, createdAt: Date.now() }, { withText: true });
    return entry ? { ...s, bookmarks: [...s.bookmarks, entry], mushafBookmark: entry } : s;
  });
  const deleteBookmark = (b) => setStore((s) => ({
    ...s,
    bookmarks: s.bookmarks.filter((x) => !(x.surah === b.surah && x.ayah === b.ayah)),
    mushafBookmark: s.mushafBookmark?.surah === b.surah && s.mushafBookmark?.ayah === b.ayah ? null : s.mushafBookmark,
  }));

  // Verse-synced recitation: per-ayah audio files (see quranApi.js), so the
  // highlighted ayah is exactly the one sounding. Auto-advances ayah by ayah
  // and scrolls the Mushaf with it; stops at the end of the surah.
  const stopSync = () => {
    syncRef.current = { ...syncRef.current, surah: null, ayah: null, errors: 0 };
    if (syncAudioRef.current) { syncAudioRef.current.pause(); syncAudioRef.current.removeAttribute('src'); }
    setPlayingAyah(null); setSyncPaused(false); setSyncSurah(null);
  };
  const playAyah = (n, edition = syncEdition, surahNum = surah, list = ayahs) => {
    const a = list.find((x) => x.n === n);
    const el = syncAudioRef.current;
    if (!a?.global || !el) return;
    stopLibrary(); // one recitation at a time: the mini player shows one track
    stopSpeakingDhikr(); stopAdhanPreview();
    syncRef.current = { surah: surahNum, ayah: n, edition, errors: syncRef.current.errors ?? 0 };
    setSyncSurah(surahNum);
    el.src = quranApi.ayahAudioUrl(edition, a.global);
    el.play().catch(() => {});
    setPlayingAyah(n); setSyncPaused(false); setTargetAyah(n); closeAyahInsight(); if (groupOfAyah(n) !== mushafGroup) setPageTurn(groupOfAyah(n) > mushafGroup ? 'next' : 'prev'); setMushafGroup(groupOfAyah(n));
    saveLastRead(surahNum, n, list);
    setTimeout(() => document.getElementById(`ayah-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    const nextA = list.find((x) => x.n === n + 1); // preload the next ayah for a gapless step
    if (nextA?.global) { const pre = new Audio(); pre.preload = 'auto'; pre.src = quranApi.ayahAudioUrl(edition, nextA.global); }
  };
  const onSyncEnded = () => {
    const { surah: sNum, ayah: n, edition } = syncRef.current;
    if (sNum === null || n === null) return;
    syncRef.current.errors = 0;
    if (ayahs.some((x) => x.n === n + 1)) playAyah(n + 1, edition, sNum, ayahs);
    else stopSync();
  };
  const onSyncError = () => {
    // A missing per-ayah file (rare in some editions): skip to the next ayah,
    // but never loop forever on a broken connection.
    const { surah: sNum, ayah: n, edition } = syncRef.current;
    if (sNum === null || n === null) return;
    syncRef.current.errors = (syncRef.current.errors ?? 0) + 1;
    if (syncRef.current.errors > 3 || !ayahs.some((x) => x.n === n + 1)) { stopSync(); return; }
    playAyah(n + 1, edition, sNum, ayahs);
  };

  // Leaving the Mushaf no longer stops synced playback: the fixed
  // mini player (UI/UX P1-1) keeps it controllable in every section,
  // and the highlight is waiting when the reader returns.

  // Audio-library playback for the fixed mini player. The <audio>
  // element lives at the app root (below), so changing sections
  // never unmounts it or interrupts the recitation.
  const stopLibrary = () => {
    saveLecturePos();
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.removeAttribute('src'); }
    setLibraryNow(null); setLibraryPaused(false); setLibraryError(false);
    setLibraryTime({ current: 0, duration: 0 });
  };
  const startLibrary = (reciterIndex, surahNum, vKey = variantKey) => {
    const el = audioRef.current;
    const reciter = RECITERS[reciterIndex];
    if (!el || !reciter || !surahNum) return;
    const variant = reciter.variants?.find((v) => v.style + '-' + v.rewaya === vKey) ?? reciter.variants?.[0];
    const effKey = variant ? variant.style + '-' + variant.rewaya : '';
    if (libraryNow?.reciterIdx === reciterIndex && libraryNow?.surah === surahNum
      && (libraryNow.vk ?? '') === effKey && el.src) {
      el.play().then(() => setLibraryPaused(false)).catch(() => setLibraryPaused(true));
      return;
    }
    saveLecturePos();
    stopSync(); // one recitation at a time
    stopSpeakingDhikr(); stopAdhanPreview();
    el.onloadedmetadata = null;
    setLibraryNow({ reciterIdx: reciterIndex, surah: surahNum, vk: effKey });
    setAudioSurah(surahNum);
    setLibraryError(false);
    setLibraryTime({ current: 0, duration: 0 });
    const u = quranApi.reciterSurahUrl(variant ?? reciter, surahNum);
    el.playbackRate = miniPlayerLib.normalizeRate(libraryRate);
    import('./lib/audioDl.js').then((m) => m.playDownloaded(el, u, setLibraryPaused))
      .catch(() => { el.src = u; el.play().catch(() => setLibraryPaused(true)); });
  };
  // Sermons & lectures share the library element/mini player: one
  // sound at a time, resume position kept locally per lecture.
  const lecturePosRef = useRef(0);
  const LPOS = 'rushd-lecture-positions-v1';
  const saveLecturePos = () => {
    const item = libraryNow?.lecture; const el = audioRef.current;
    if (!item || !el) return;
    try {
      const all = JSON.parse(localStorage.getItem(LPOS) || '{}');
      if (el.currentTime > 5 && !(el.duration && el.currentTime >= el.duration - 10)) all[item.id] = Math.floor(el.currentTime);
      else delete all[item.id];
      localStorage.setItem(LPOS, JSON.stringify(all));
    } catch { /* resume is a nicety */ }
  };
  const startLecture = (item, queue) => {
    const el = audioRef.current;
    if (!el || !item) return;
    saveLecturePos();
    stopSync(); stopSpeakingDhikr(); stopAdhanPreview();
    setLibraryNow({ lecture: item, queue: queue?.length ? queue : [item] });
    setLibraryError(false); setLibraryTime({ current: 0, duration: 0 });
    el.src = item.audio;
    el.playbackRate = miniPlayerLib.normalizeRate(libraryRate);
    el.onloadedmetadata = () => {
      try {
        const sec = JSON.parse(localStorage.getItem(LPOS) || '{}')[item.id] || 0;
        if (sec > 5 && sec < el.duration - 10) el.currentTime = sec;
      } catch { /* start from the beginning */ }
      onLibraryTime();
    };
    el.play().then(() => setLibraryPaused(false)).catch(() => setLibraryPaused(true));
  };
  const toggleLibrary = () => {
    const el = audioRef.current;
    if (!el || !libraryNow) return;
    if (libraryPaused || el.paused) {
      el.play().then(() => setLibraryPaused(false)).catch(() => setLibraryPaused(true));
    } else {
      el.pause(); setLibraryPaused(true);
    }
  };
  const stepLibrary = (delta) => {
    if (!libraryNow) return;
    if (libraryNow.lecture) {
      const q = libraryNow.queue ?? [];
      const next = q[q.findIndex((x) => x.id === libraryNow.lecture.id) + delta];
      if (next) startLecture(next, q);
      return;
    }
    const next = miniPlayerLib.adjacentSurah(libraryNow.surah, delta);
    if (next) startLibrary(libraryNow.reciterIdx, next, libraryNow.vk ?? '');
  };
  const onLibraryEnded = () => {
    if (libraryNow?.lecture) {
      saveLecturePos();
      const q = libraryNow.queue ?? [];
      const next = q[q.findIndex((x) => x.id === libraryNow.lecture.id) + 1];
      if (next) startLecture(next, q); else stopLibrary();
      return;
    }
    const next = libraryNow ? miniPlayerLib.adjacentSurah(libraryNow.surah, 1) : null;
    if (next) startLibrary(libraryNow.reciterIdx, next, libraryNow.vk ?? '');
    else stopLibrary(); // end of the mushaf: stop calmly, no wrap
  };
  const onLibraryTime = () => {
    const el = audioRef.current;
    if (libraryNow?.lecture && el && Math.abs(el.currentTime - lecturePosRef.current) > 5) {
      lecturePosRef.current = el.currentTime; saveLecturePos();
    }
    if (!el) return;
    const current = Math.floor(el.currentTime || 0);
    const duration = Math.floor(el.duration || 0);
    setLibraryTime((prev) => (prev.current === current && prev.duration === duration
      ? prev : { current, duration }));
  };
  const cycleLibraryRate = () => {
    const rate = miniPlayerLib.nextRate(libraryRate);
    setLibraryRate(rate);
    if (audioRef.current) audioRef.current.playbackRate = rate;
  };

  // Lock-screen / headset controls where the platform offers them
  // (Media Session): same play/pause/skip as the mini player, no
  // account, no tracking, nothing leaves the device.
  useEffect(() => {
    const session = globalThis.navigator?.mediaSession;
    if (!session || typeof globalThis.MediaMetadata !== 'function') return undefined;
    const setHandler = (action, handler) => {
      try { session.setActionHandler(action, handler); } catch { /* unsupported action */ }
    };
    if (libraryNow) {
      const lec = libraryNow.lecture;
      try {
        session.metadata = new globalThis.MediaMetadata({
          title: lec ? lec.title : SURAHS[libraryNow.surah - 1]?.name ?? '',
          artist: lec ? lec.seriesTitle ?? '' : reciterNameOf(RECITERS[libraryNow.reciterIdx]) ?? '',
          album: tr(lec ? 'lectures' : 'audioLibrary'),
        });
      } catch { /* metadata is a nicety, never a blocker */ }
      session.playbackState = libraryPaused ? 'paused' : 'playing';
      setHandler('play', toggleLibrary);
      setHandler('pause', toggleLibrary);
      setHandler('previoustrack', () => stepLibrary(-1));
      setHandler('nexttrack', () => stepLibrary(1));
      setHandler('seekto', (details) => {
        if (audioRef.current && details?.seekTime != null) {
          audioRef.current.currentTime = miniPlayerLib.clampSeek(details.seekTime, audioRef.current.duration);
        }
      });
    } else if (playingAyah !== null) {
      const surahMeta = SURAHS[(syncSurah ?? surah) - 1];
      try {
        session.metadata = new globalThis.MediaMetadata({
          title: `${surahMeta?.name ?? ''} · ${tr('verse')} ${playingAyah}`,
          artist: syncReciterNameOf(quranApi.SYNC_RECITERS.find((r) => r.id === syncEdition)) ?? '',
          album: tr('syncedRecitation'),
        });
      } catch { /* metadata is a nicety, never a blocker */ }
      session.playbackState = syncPaused ? 'paused' : 'playing';
      const toggleSync = () => {
        if (syncPaused) { syncAudioRef.current?.play().catch(() => {}); setSyncPaused(false); }
        else { syncAudioRef.current?.pause(); setSyncPaused(true); }
      };
      setHandler('play', toggleSync);
      setHandler('pause', toggleSync);
      setHandler('previoustrack', () => { if (playingAyah > 1) playAyah(playingAyah - 1); });
      setHandler('nexttrack', () => playAyah(playingAyah + 1));
      setHandler('seekto', null);
    } else {
      session.playbackState = 'none';
      for (const action of ['play', 'pause', 'previoustrack', 'nexttrack', 'seekto']) setHandler(action, null);
    }
    return undefined;
    // Titles follow the interface language; handlers read live refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryNow, libraryPaused, playingAyah, syncPaused, syncSurah, syncEdition, lang]);

  // Counting vibration (UI/UX P0-5): light per count, clearer at
  // the target; the Settings switch and the reduced-motion
  // preference both silence it (src/lib/haptics.js).
  const vibrateForCount = (count, target) =>
    hapticsLib.vibrateForCount({ enabled: store.vibration, count, target });
  const adhkarList = adhkarKind === 'sabah' ? ADHKAR_SABAH : ADHKAR_MASA;
  const adhkarCounts = store.adhkar[todayKey()]?.[adhkarKind] ?? {};
  const bumpAdhkar = (i, target) => {
    const cur = adhkarCounts[i] ?? 0;
    if (cur >= target) return;
    const nextCounts = { ...adhkarCounts, [i]: cur + 1 };
    setStore((s) => ({ ...s, adhkar: { ...s.adhkar, [todayKey()]: { ...(s.adhkar[todayKey()] ?? {}), [adhkarKind]: nextCounts } } }));
    vibrateForCount(cur + 1, target);
    if (cur + 1 >= target) setCountAnnounce(tr('completed'));
    if (adhkarList.every((a, j) => (nextCounts[j] ?? 0) >= numOf(a.count ?? a.repeat, 1))) setDay({ [adhkarKind]: true });
  };
  const resetAdhkar = (i) => {
    const nextCounts = { ...adhkarCounts, [i]: 0 };
    setStore((s) => ({ ...s, adhkar: { ...s.adhkar, [todayKey()]: { ...(s.adhkar[todayKey()] ?? {}), [adhkarKind]: nextCounts } } }));
    setDay({ [adhkarKind]: false });
  };
  // Hisn counters belong to one civil day (like morning/evening adhkar):
  // yesterday's counts never carry into today.
  const hisnToday = todayKey();
  const hisnCounts = store.hisnCountsDate === hisnToday && store.hisnCounts && typeof store.hisnCounts === 'object'
    ? store.hisnCounts : {};
  const bumpHisn = (chapter, i, target) => {
    const key = `${chapter}:${i}`;
    if ((hisnCounts[key] ?? 0) >= target) return;
    vibrateForCount((hisnCounts[key] ?? 0) + 1, target);
    if ((hisnCounts[key] ?? 0) + 1 === target) setCountAnnounce(tr('completed'));
    setStore((s) => {
      const base = s.hisnCountsDate === hisnToday && s.hisnCounts ? s.hisnCounts : {};
      const cur = base[key] ?? 0;
      if (cur >= target) return s;
      return { ...s, hisnCountsDate: hisnToday, hisnCounts: { ...base, [key]: cur + 1 } };
    });
  };
  const resetHisn = (chapter, i) => {
    const key = `${chapter}:${i}`;
    setStore((s) => {
      const base = s.hisnCountsDate === hisnToday && s.hisnCounts ? s.hisnCounts : {};
      return { ...s, hisnCountsDate: hisnToday, hisnCounts: { ...base, [key]: 0 } };
    });
  };

  /* Individual-dhikr favorites, by dhikr id, stored only on this device.
     The same dhikr in morning/evening/Hisn shares one favorite. */
  const adhkarFavSet = new Set((store.adhkarFavs ?? []).map(String));
  const toggleAdhkarFav = (item) => {
    if (item?.id == null) return;
    const id = String(item.id);
    setStore((s) => {
      const favs = (s.adhkarFavs ?? []).map(String);
      return { ...s, adhkarFavs: favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id] };
    });
  };
  // Search/favorite derivations scan the whole Hisn corpus; memoize
  // them and skip entirely outside their tab so the minute tick (and
  // every other render) does not redo that work.
  const favoriteDhikrEntries = useMemo(() => {
    if (tab !== 'hisn') return [];
    const seen = new Set();
    const out = [];
    HISN_CHAPTERS.forEach((chapter, chapterIdx) => {
      (chapter.adhkar ?? []).forEach((item, itemIdx) => {
        const id = String(item.id);
        if (adhkarFavSet.has(id) && !seen.has(id)) {
          seen.add(id);
          out.push({ item, chapter, chapterIdx, itemIdx });
        }
      });
    });
    // Morning/evening additions that are not Hisn items (x*/y* ids).
    [...ADHKAR_SABAH, ...ADHKAR_MASA].forEach((item) => {
      const id = String(item.id);
      if (adhkarFavSet.has(id) && !seen.has(id)) {
        seen.add(id);
        out.push({ item, chapter: null, chapterIdx: null, itemIdx: null });
      }
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, lazyData.hisn, store.adhkarFavs]);
  // "I feel…" (UI/UX P2-2): the chosen feeling only opens existing
  // Hisn chapters; entries are the shipped items themselves, with
  // their own sources — no dua text is added anywhere here.
  const feelingEntries = useMemo(() => (tab !== 'hisn' ? []
    : lazyData.hisn?.feelings?.feelingEntries(feelingId, HISN_CHAPTERS) ?? []),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [tab, lazyData.hisn, feelingId]);
  const duaChapterList = useMemo(() => (tab !== 'hisn' ? []
    : lazyData.hisn?.feelings?.duaChapters(duaCategoryId, HISN_CHAPTERS) ?? []),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [tab, lazyData.hisn, duaCategoryId]);
  const visibleAdhkar = useMemo(() => (tab !== 'adhkar' ? [] : adhkarList
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => matches(adhkarQuery, ...dhikrSearchFields(item, ADHKAR_VIRTUES, contentLocale)))
    .filter(({ item }) => !adhkarFavsOnly || adhkarFavSet.has(String(item.id)))),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [tab, lazyData.hisn, adhkarKind, adhkarQuery, adhkarFavsOnly, store.adhkarFavs, contentLocale]);
  const visibleHisnChapters = useMemo(() => (tab !== 'hisn' ? [] : HISN_CHAPTERS
    .map((chapter, index) => ({ chapter, index }))
    .filter(({ chapter, index }) => (!hisnFavsOnly || (store.hisnFavs ?? []).includes(index))
      && (matches(hisnQuery, chapter.title, chapter.titleEn ?? '', chapterTitleOf(chapter) ?? '')
        || (chapter.adhkar ?? []).some((item) => matches(hisnQuery, ...dhikrSearchFields(item, ADHKAR_VIRTUES, contentLocale)))))),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [tab, lazyData.hisn, hisnQuery, hisnFavsOnly, store.hisnFavs, contentLocale]);
  const currentHisnItems = useMemo(() => (tab !== 'hisn' || hisnChapter === null || !HISN_CHAPTERS[hisnChapter]
    ? [] : (HISN_CHAPTERS[hisnChapter].adhkar ?? [])
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => matches(hisnItemQuery, ...dhikrSearchFields(item, ADHKAR_VIRTUES, contentLocale)))),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [tab, lazyData.hisn, hisnChapter, hisnItemQuery, contentLocale]);

  /* Auto counter: counts one step per chosen interval for one dhikr,
     stops at its target, then moves to the next unfinished dhikr in
     the same list/chapter. Leaving the tab or switching list/chapter
     stops it. It never listens to recitation. */
  const autoIntervalMs = ([1, 2, 3, 5, 10].includes(Number(store.autoCounterInterval))
    ? Number(store.autoCounterInterval) : 2) * 1000;
  const setAutoInterval = (sec) => setStore((s) => ({ ...s, autoCounterInterval: sec }));
  const stopSpeakingDhikr = () => {
    adhkarVoice.stopDhikrVoice();
    if (dhikrAudioRef.current) { dhikrAudioRef.current.pause(); dhikrAudioRef.current.removeAttribute('src'); }
    setSpeakingDhikr(null);
  };
  // Licensed adhan voice: preview and scheduled adhan share one root
  // audio element; starting it stops every other recitation/voice.
  const stopAdhanPreview = () => {
    if (adhanAudioRef.current) { adhanAudioRef.current.pause(); adhanAudioRef.current.removeAttribute('src'); }
    setAdhanPreviewId(null);
  };
  const playAdhanVoice = (voiceId, preview = false) => {
    const el = adhanAudioRef.current;
    if (!el) return Promise.reject(new Error('adhan audio unavailable'));
    stopSync(); stopLibrary(); stopSpeakingDhikr();
    el.src = adhanLib.adhanVoiceById(voiceId).url;
    setAdhanPreviewId(preview ? adhanLib.normalizeAdhanVoiceId(voiceId) : null);
    return el.play();
  };
  const toggleAdhanPreview = (voiceId) => {
    if (adhanPreviewId === voiceId) { stopAdhanPreview(); return; }
    setAdhanPreviewError(false);
    playAdhanVoice(voiceId, true).catch(() => {
      setAdhanPreviewId(null);
      setAdhanPreviewError(true);
    });
  };
  const selectAdhanVoice = (voiceId) => {
    setStore((st) => ({ ...st, adhanVoice: adhanLib.normalizeAdhanVoiceId(voiceId) }));
  };
  const toggleDhikrVoice = (key, item) => {
    if (speakingDhikr === key) { stopSpeakingDhikr(); return; }
    stopAdhanPreview();
    stopSpeakingDhikr();
    setDhikrAudioError(false);
    const recorded = adhkarVoice.recordedAudioUrl(item) ?? adhkarVoice.generatedAudioUrl(item);
    if (recorded && dhikrAudioRef.current) { playDhikrAudio(key, recorded); return; }
    const started = adhkarVoice.speakDhikr(textOf(item), {
      rate: store.adhkarVoiceRate,
      onEnd: () => setSpeakingDhikr((current) => current === key ? null : current),
      onError: () => setSpeakingDhikr((current) => current === key ? null : current),
    });
    if (!started) setAdhkarVoiceAvailable(false);
    setSpeakingDhikr(started ? key : null);
  };
  // One root audio element and one-voice rule for dhikr and meaning
  // voice alike; both stream on tap (meaning voice is then cached by
  // the service worker after playing).
  const playDhikrAudio = (key, url) => {
    stopSync(); stopLibrary();
    const el = dhikrAudioRef.current;
    el.src = url;
    el.playbackRate = adhkarVoice.normalizeVoiceRate(store.adhkarVoiceRate);
    setSpeakingDhikr(key);
    el.play().catch(() => {
      setSpeakingDhikr((current) => current === key ? null : current);
      setDhikrAudioError(true);
    });
  };
  const toggleMeaningVoice = (key, item) => {
    if (speakingDhikr === key) { stopSpeakingDhikr(); return; }
    const url = meaningVoiceUrlOf(item);
    if (!url || !dhikrAudioRef.current) return;
    stopAdhanPreview();
    stopSpeakingDhikr();
    setDhikrAudioError(false);
    playDhikrAudio(key, url);
  };
  const setAdhkarVoiceRate = (rate) => {
    // A playing recording just changes speed; device speech restarts
    // at the new rate on the next tap, as before.
    if (dhikrAudioRef.current?.src) dhikrAudioRef.current.playbackRate = adhkarVoice.normalizeVoiceRate(rate);
    else stopSpeakingDhikr();
    setStore((s) => ({ ...s, adhkarVoiceRate: adhkarVoice.normalizeVoiceRate(rate) }));
  };
  useEffect(() => {
    const synth = globalThis.speechSynthesis;
    if (!synth) { setAdhkarVoiceAvailable(false); return undefined; }
    const refresh = () => setAdhkarVoiceAvailable(adhkarVoice.hasLocalArabicVoice(synth));
    refresh();
    synth.addEventListener?.('voiceschanged', refresh);
    return () => synth.removeEventListener?.('voiceschanged', refresh);
  }, []);
  useEffect(() => {
    if (tab !== 'adhkar' && tab !== 'hisn') stopSpeakingDhikr();
    if (tab !== 'adhan' && adhanPreviewId) stopAdhanPreview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  useEffect(() => () => { adhkarVoice.stopDhikrVoice(); dhikrAudioRef.current?.pause(); }, []);

  /* Spoken qibla guidance: one-shot direction plus live turn
     guidance from the device compass, spoken only by a local voice
     in the interface language (lib/qiblaVoice). Heading lives in
     memory for the session only. */
  const qiblaBearing = qiblaDegrees(store.lat, store.lng);
  const qiblaBearingText = () => tr('qiblaBearing')
    .replace('{deg}', fmtNum(lang, Math.round(qiblaBearing)))
    .replace('{dir}', tr(qiblaVoiceLib.cardinalKey(qiblaBearing)));
  const qiblaGuidanceText = (guidance) => {
    if (!guidance) return '';
    if (guidance.status === 'aligned') return tr('qiblaFacing');
    const deg = Math.max(5, Math.round(guidance.degrees / 5) * 5);
    return tr(guidance.status === 'right' ? 'qiblaTurnRight' : 'qiblaTurnLeft')
      .replace('{deg}', fmtNum(lang, deg));
  };
  const stopQiblaGuidance = () => {
    if (qiblaHandlerRef.current) {
      window.removeEventListener('deviceorientationabsolute', qiblaHandlerRef.current);
      window.removeEventListener('deviceorientation', qiblaHandlerRef.current);
      qiblaHandlerRef.current = null;
    }
    if (qiblaTimerRef.current) { clearTimeout(qiblaTimerRef.current); qiblaTimerRef.current = null; }
    if (qiblaHandlerRef.current || qiblaGuidanceOn) qiblaVoiceLib.stopQiblaVoice();
    qiblaSpokenRef.current = null;
    qiblaHeadingRef.current = null;
    qiblaAbsoluteRef.current = false;
    setQiblaGuidanceOn(false);
    setQiblaHeading(null);
    setQiblaCompassMissing(false);
  };
  const speakQiblaDirection = () => {
    stopSpeakingDhikr();
    setQiblaVoiceAvailable(qiblaVoiceLib.speakQibla(qiblaBearingText(), lang));
  };
  const startQiblaGuidance = async () => {
    stopSpeakingDhikr();
    if (!qiblaVoiceLib.hasLocalVoice(lang)) { setQiblaVoiceAvailable(false); return; }
    try {
      const request = window.DeviceOrientationEvent?.requestPermission;
      if (typeof request === 'function' && await request.call(window.DeviceOrientationEvent) !== 'granted') {
        setQiblaCompassMissing(true);
        qiblaVoiceLib.speakQibla(`${tr('qiblaCompassUnavailable')} ${qiblaBearingText()}`, lang);
        return;
      }
    } catch { /* fall through: the missing-compass timer reports honestly */ }
    setQiblaGuidanceOn(true);
    setQiblaCompassMissing(false);
    qiblaVoiceLib.speakQibla(qiblaBearingText(), lang);
    const handler = (event) => {
      if (event.type === 'deviceorientationabsolute') qiblaAbsoluteRef.current = true;
      else if (qiblaAbsoluteRef.current && event.webkitCompassHeading == null) return;
      const heading = qiblaVoiceLib.headingFromEvent(event);
      if (heading === null) return;
      qiblaHeadingRef.current = heading;
      setQiblaHeading(heading);
      setQiblaCompassMissing(false);
      if (qiblaTimerRef.current) { clearTimeout(qiblaTimerRef.current); qiblaTimerRef.current = null; }
    };
    qiblaHandlerRef.current = handler;
    window.addEventListener('deviceorientationabsolute', handler);
    window.addEventListener('deviceorientation', handler);
    qiblaTimerRef.current = setTimeout(() => {
      if (qiblaHeadingRef.current !== null) return;
      setQiblaCompassMissing(true);
      qiblaVoiceLib.speakQibla(tr('qiblaCompassUnavailable'), lang);
    }, 4000);
  };
  useEffect(() => {
    const synth = globalThis.speechSynthesis;
    if (!synth) { setQiblaVoiceAvailable(false); return undefined; }
    const refresh = () => setQiblaVoiceAvailable(qiblaVoiceLib.hasLocalVoice(lang, synth));
    refresh();
    synth.addEventListener?.('voiceschanged', refresh);
    return () => synth.removeEventListener?.('voiceschanged', refresh);
  }, [lang]);
  useEffect(() => {
    if (!qiblaGuidanceOn || qiblaHeading === null) return;
    const guidance = qiblaVoiceLib.turnGuidance(qiblaBearing, qiblaHeading);
    if (!qiblaVoiceLib.shouldSpeakGuidance(qiblaSpokenRef.current, guidance, Date.now())) return;
    if (qiblaVoiceLib.speakQibla(qiblaGuidanceText(guidance), lang)) {
      qiblaSpokenRef.current = { guidance, at: Date.now() };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qiblaGuidanceOn, qiblaHeading, qiblaBearing, lang]);
  useEffect(() => { if (tab !== 'qibla' && qiblaGuidanceOn) stopQiblaGuidance(); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { stopQiblaGuidance(); }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stopQiblaGuidance(), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (tab !== 'adhkar') setAutoAdhkar(null); }, [tab]);
  useEffect(() => { if (tab !== 'hisn') setAutoHisn(null); }, [tab]);
  useEffect(() => {
    if (!autoAdhkar) return undefined;
    if (autoAdhkar.kind !== adhkarKind) { setAutoAdhkar(null); return undefined; }
    const list = autoAdhkar.kind === 'sabah' ? ADHKAR_SABAH : ADHKAR_MASA;
    const item = list[autoAdhkar.index];
    if (!item) { setAutoAdhkar(null); return undefined; }
    const target = numOf(item.count ?? item.repeat, 1);
    const cur = store.adhkar[todayKey()]?.[autoAdhkar.kind]?.[autoAdhkar.index] ?? 0;
    if (cur >= target) {
      const counts = store.adhkar[todayKey()]?.[autoAdhkar.kind] ?? {};
      const nextIndex = list.findIndex((a, j) => j > autoAdhkar.index
        && (counts[j] ?? 0) < numOf(a.count ?? a.repeat, 1));
      const id = setTimeout(() => {
        if (nextIndex === -1) { setAutoAdhkar(null); return; }
        setAdhkarQuery('');
        setAdhkarFavsOnly(false);
        setAutoAdhkar({ kind: autoAdhkar.kind, index: nextIndex });
        setTimeout(() => document.getElementById(`adhkar-${autoAdhkar.kind}-${nextIndex}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      }, 700);
      return () => clearTimeout(id);
    }
    if (target === 1) return undefined; // single-count dhikr: wait for the user's tap
    const id = setInterval(() => bumpAdhkar(autoAdhkar.index, target), autoIntervalMs);
    return () => clearInterval(id);
  }, [autoAdhkar, adhkarKind, store.adhkar, autoIntervalMs]);
  useEffect(() => {
    if (!autoHisn) return undefined;
    if (autoHisn.chapter !== hisnChapter) { setAutoHisn(null); return undefined; }
    const list = HISN_CHAPTERS[autoHisn.chapter]?.adhkar ?? [];
    const item = list[autoHisn.index];
    if (!item) { setAutoHisn(null); return undefined; }
    const target = numOf(item.count, 1);
    const cur = hisnCounts[`${autoHisn.chapter}:${autoHisn.index}`] ?? 0;
    if (cur >= target) {
      const nextIndex = list.findIndex((a, j) => j > autoHisn.index
        && (hisnCounts[`${autoHisn.chapter}:${j}`] ?? 0) < numOf(a.count, 1));
      const id = setTimeout(() => {
        if (nextIndex === -1) { setAutoHisn(null); return; }
        setHisnItemQuery('');
        setAutoHisn({ chapter: autoHisn.chapter, index: nextIndex });
        setTimeout(() => document.getElementById(`hisn-${autoHisn.chapter}-${nextIndex}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
      }, 700);
      return () => clearTimeout(id);
    }
    if (target === 1) return undefined; // single-count dhikr: wait for the user's tap
    const id = setInterval(() => bumpHisn(autoHisn.chapter, autoHisn.index, target), autoIntervalMs);
    return () => clearInterval(id);
  }, [autoHisn, hisnChapter, hisnCounts, autoIntervalMs]); // eslint-disable-line react-hooks/exhaustive-deps

  const tasbih = store.tasbih;
  const tasbihCustom = Array.isArray(tasbih.custom) ? tasbih.custom : [];
  const tasbihAll = [...TASBIH_LIST.map(textOf), ...tasbihCustom];
  const tasbihIdx = tasbihAll.length ? ((tasbih.idx % tasbihAll.length) + tasbihAll.length) % tasbihAll.length : 0;
  const tasbihName = tasbihAll[tasbihIdx];
  const tasbihIsCustom = tasbihIdx >= TASBIH_LIST.length;
  const addDhikr = () => {
    const name = newDhikr.trim().replace(/\s+/g, ' ');
    if (!name) return;
    const existing = tasbihAll.indexOf(name);
    if (existing >= 0) {
      setStore((st) => ({ ...st, tasbih: { ...st.tasbih, idx: existing } }));
    } else {
      setStore((st) => ({ ...st, tasbih: { ...st.tasbih, custom: [...(st.tasbih.custom ?? []), name], idx: TASBIH_LIST.length + (st.tasbih.custom ?? []).length } }));
    }
    setNewDhikr('');
  };
  const deleteDhikr = () => {
    if (!tasbihIsCustom) return;
    setStore((st) => {
      const counts = { ...st.tasbih.counts }; delete counts[tasbihName];
      const targets = { ...st.tasbih.targets }; delete targets[tasbihName];
      return { ...st, tasbih: { ...st.tasbih, custom: (st.tasbih.custom ?? []).filter((x) => x !== tasbihName), idx: 0, counts, targets } };
    });
  };
  const tasbihCount = tasbih.counts[tasbihName] ?? 0;
  const tasbihTarget = tasbih.targets[tasbihName] ?? 33;
  const bumpTasbih = () => {
    const next = tasbihCount + 1;
    setStore((s) => ({ ...s, tasbih: { ...s.tasbih, counts: { ...s.tasbih.counts, [tasbihName]: next }, total: s.tasbih.total + 1 } }));
    vibrateForCount(next, tasbihTarget);
    if (hapticsLib.isCompletionCount(next, tasbihTarget)) setCountAnnounce(tr('completed'));
  };

  // Calm-home card choices: a saved choice wins; defaults keep the
  // goal open, Ramadan open only inside Ramadan, and Hourly Light /
  // Figure of the Day closed so they never compete with the times.
  const homeCardIsOpen = (key, fallback) => homeLayoutLib.homeCardOpen(store.homeOpen, key, fallback);
  const toggleHomeCard = (key, fallback) =>
    setStore((st) => ({ ...st, homeOpen: homeLayoutLib.toggleHomeCard(st.homeOpen, key, fallback) }));
  // Home-card customization (UI/UX P1-2): show/hide + order for the
  // secondary sections; the prayer hero always stays first.
  const homeCards = homeLayoutLib.normalizeHomeCards(store.homeCards);
  const homeCardLabels = { quick: tr('quickAccess'), goal: tr('dailyGoal'), ramadan: tr('ramadanCountdown'), wisdom: tr('lightOfHour'), person: tr('personOfDay') };
  // Bottom bar (Ali, 2026-12-30): Tasbih sits beside Adhkar where
  // it is used most; Hisn al-Muslim moved inside More.
  const nav = [['home', 'navHome', 'home'], ['wird', 'navWird', 'wird'], ['adhkar', 'adhkar', 'adhkar'], ['tasbih', 'tasbih', 'beads'], ['more', 'more', 'more']];
  const moreItems = [['quran', 'quranWird', 'book'], ['khatmah', 'khatmahPlan', 'pages'], ['family', 'familyKhatmah', 'family'], ['tracker', 'prayerTracker', 'tracker'], ['ramadan', 'ramadanCalendar', 'moon'], ['audio', 'audioLibrary', 'headphones'], ['lectures', 'lectures', 'headphones'], ['todos', 'todos', 'todo'], ['hisn', 'hisn', 'hisn'], ['duas', 'duas', 'heartHand'], ['adhan', 'adhanSection', 'minaret'], ['qibla', 'qibla', 'compass'], ['library', 'library', 'library'], ['greats', 'greats', 'star'], ['notifications', 'notifications', 'bell'], ['offline', 'offlinePacks', 'download'], ['trust', 'trustSources', 'hisn'], ['feedback', 'feedback', 'mail'], ['settings', 'settings', 'gear']];
  const trust = lazyData.trust?.[lang] ?? lazyData.trust?.en ?? null;
  // Placeholder while a lazily loaded data section is on its way (or
  // failed): sections must never render their empty state — "no
  // results", zero reciters — just because data has not arrived yet.
  const lazyLoaders = { hisn: loadHisnData, content: loadContentData, quran: loadQuranData, trust: loadTrustData };
  const lazyGate = (key) => (contentLocalePending && (key === 'hisn' || key === 'content') ? (
    <section className="card"><LoadingState text={tr('loading')} kind="page" /></section>
  ) : lazyData[key] && lazyData[key] !== 'error' ? null : (
    <section className="card">
      {lazyData[key] === 'error'
        ? <p className="notice" role="alert">{tr('error')}</p>
        : <LoadingState text={tr('loading')} kind="page" />}
      {lazyData[key] === 'error' && (
        <button className="primary" onClick={() => ensureLazy(key, lazyLoaders[key])}>{tr('retry')}</button>
      )}
    </section>
  ));

  /* Organized More + global search (UI/UX P0-2, 2026-12-28): the
     fifteen destinations in four titled groups (src/lib/moreSearch.js),
     and one search reaching any section, dhikr, surah or ayah.
     Section aliases include the Arabic/English labels whatever the
     interface language, so a Bengali user typing the Arabic name of
     a section still lands on it. */
  const moreItemById = Object.fromEntries(moreItems.map(([id, label, icon]) => [id, { id, label, icon }]));
  const labelAliases = (labelKey, extraKeys = []) => [labelKey, ...extraKeys]
    .flatMap((key) => [tr(key), stringBundle.ar?.[key], stringBundle.en?.[key]]);
  const globalSections = [
    { id: 'home', label: tr('navHome'), icon: 'home', aliases: labelAliases('navHome', ['prayerTimes', 'nextPrayer']) },
    { id: 'wird', label: tr('navWird'), icon: 'wird', aliases: labelAliases('navWird', ['wirdTitle', 'dailyGoal']) },
    { id: 'adhkar', label: tr('adhkar'), icon: 'adhkar', aliases: labelAliases('adhkar', ['sabah', 'masa']) },
    { id: 'tasbih', label: tr('tasbih'), icon: 'beads', aliases: labelAliases('tasbih', ['addDhikr']) },
    { id: 'dedication', label: tr('dedicationTitle'), icon: 'heartHand', aliases: labelAliases('dedicationTitle', ['mercyTitle']) },
    ...moreItems.map(([id, label, icon]) => ({
      id, label: tr(label), icon,
      aliases: labelAliases(label, {
        quran: ['mushaf', 'surahs', 'verseSearch', 'bookmarks'],
        audio: ['reciters', 'listen'],
        lectures: ['audioLibrary', 'listen'],
        khatmah: ['khatmahTodayQuota'],
        family: ['familyParticipants'],
        tracker: ['qadaTitle', 'last30Days'],
        ramadan: ['hijriCalendar', 'imsakia', 'fastingTracker'],
        todos: ['addTask'],
        hisn: ['chapter'],
        qibla: ['degrees'],
        library: ['bahtimi'],
        greats: ['personOfDay'],
        adhan: ['adhan', 'adhanChoose', 'adhanNotificationVoice'],
        notifications: ['notifPrayer', 'notifAdhkar', 'notifCustom'],
        offline: ['offlineCore', 'offlineQuran'],
        trust: ['aboutPrivacy', 'noDonations'],
        settings: ['language', 'method', 'city', 'locationSection', 'appearance', 'themeDark', 'themeLight', 'uiFontSize', 'vibration', 'homeCards'],
      }[id] ?? []),
    })),
  ];
  const globalQueryTrim = globalQuery.trim();
  const globalSectionResults = tab === 'more' && globalQueryTrim
    ? moreSearchLib.searchSections(globalQueryTrim, globalSections)
    : [];
  const globalDhikr = useMemo(() => (tab !== 'more' || !globalQueryTrim || !lazyData.hisn || lazyData.hisn === 'error'
    ? { results: [], total: 0 }
    : moreSearchLib.searchDhikr(globalQueryTrim, {
      sabah: ADHKAR_SABAH, masa: ADHKAR_MASA, chapters: HISN_CHAPTERS,
      // Ayat al-Kursi is searched by its well-known name, which is
      // not part of the dhikr text itself (id 75, morning/evening).
      fieldsFor: (item) => [...dhikrSearchFields(item, ADHKAR_VIRTUES, contentLocale),
        ...(String(item?.id) === '75' ? ['آية الكرسي', 'Ayat al-Kursi', 'Ayatul Kursi'] : [])],
      chapterTitleFor: chapterTitleOf,
    })),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [tab, globalQueryTrim, lazyData.hisn, contentLocale, lang]);
  const globalSurahResults = tab === 'more' && globalQueryTrim
    ? moreSearchLib.searchSurahs(globalQueryTrim, SURAHS,
      (surah) => [surah.name, surah.englishName, surah.englishNameTranslation, surahMeaningOf(surah) ?? '', String(surah.n)])
    : [];
  const globalAyahReference = tab === 'more' && globalQueryTrim
    ? moreSearchLib.parseAyahReference(globalQueryTrim, AYAH_COUNTS, SURAHS,
      (surah) => [surah.name, surah.englishName, surah.englishNameTranslation, surahMeaningOf(surah) ?? ''])
    : null;
  const globalLocalLoading = Boolean(globalQueryTrim)
    && (lazyData.hisn === undefined || lazyData.quran === undefined);
  const globalLocalError = Boolean(globalQueryTrim)
    && (lazyData.hisn === 'error' || lazyData.quran === 'error');
  const globalVerseShown = globalVerseQuery === globalQueryTrim ? globalVerseResults.slice(0, 10) : [];
  const globalHasResults = globalSectionResults.length > 0 || globalDhikr.total > 0
    || globalSurahResults.length > 0 || Boolean(globalAyahReference) || globalVerseShown.length > 0;
  // A dhikr destination may sit behind a lazy chunk or the brief
  // localized-content gate; keep trying until it is in the DOM
  // (bounded, and a newer jump replaces the older one).
  const scrollToElementSoon = (id, expectedTab) => {
    if (globalScrollTimerRef.current) clearTimeout(globalScrollTimerRef.current);
    let tries = 0;
    const attempt = () => {
      if (tabRef.current !== expectedTab) return; // user moved on
      const el = document.getElementById(id);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      tries += 1;
      if (tries < 80) globalScrollTimerRef.current = setTimeout(attempt, 100);
    };
    globalScrollTimerRef.current = setTimeout(attempt, 80);
  };
  const openDuas = () => {
    setHisnChapter(null); setHisnFavsOnly(false); setTab('hisn');
    scrollToElementSoon('duas-section', 'hisn');
  };
  const openGlobalSection = (id) => {
    if (id === 'feedback') {
      window.location.href = feedbackMailto({ appName: tr('appName'), label: tr('feedback'), body: tr('feedbackBody'), language: lang });
      return;
    }
    if (id === 'duas') { openDuas(); return; }
    if (id === 'hisn') setHisnChapter(null);
    setTab(id);
  };
  const openGlobalDhikr = (result) => {
    stopSpeakingDhikr();
    if (result.kind === 'chapter' || result.surface === 'hisn') {
      setAutoHisn(null); setHisnFavsOnly(false);
      setHisnQuery(''); setHisnItemQuery('');
      setHisnChapter(result.chapterIdx); setTab('hisn');
      if (result.kind === 'dhikr') scrollToElementSoon(`hisn-${result.chapterIdx}-${result.index}`, 'hisn');
      return;
    }
    setAutoAdhkar(null);
    setAdhkarKind(result.adhkarKind); setAdhkarQuery(''); setAdhkarFavsOnly(false);
    setTab('adhkar');
    scrollToElementSoon(`adhkar-${result.adhkarKind}-${result.index}`, 'adhkar');
  };
  const openGlobalAyah = (surahNum, ayahNum) => {
    ensureLazy('quran', loadQuranData);
    setTab('quran'); setMushafPanel(null);
    openSurah(surahNum, ayahNum);
  };

  /* Mushaf as an app-in-the-app (Ali's screenshot, 2026-12-27): top bar
     (juz' · page · surah), index / ajza' / pages, save & go-to bookmark,
     verse search, page brightness + font size, share — with the three
     verse-synced reciters and highlighting in the reader below.
     Juz'/page starts are embedded from AlQuran Cloud meta (quranApi.js). */
  const curAyahMeta = ayahs.find((a) => a.n === (playingAyah ?? targetAyah)) ?? ayahs[0] ?? null;
  const togglePanel = (name, event) => {
    const trigger = event?.currentTarget ?? null;
    if (mushafPanel === name) {
      setMushafPanel(null);
      setTimeout(() => trigger?.focus(), 0);
      return;
    }
    panelTriggerRef.current = trigger;
    setMushafPanel(name);
    setTimeout(() => {
      const panel = document.getElementById('mushaf-panel');
      (panel?.querySelector('input, select, textarea, button:not([disabled])') ?? panel)?.focus();
    }, 0);
  };
  const closePanelToTrigger = () => {
    setMushafPanel(null);
    setTimeout(() => panelTriggerRef.current?.focus(), 0);
  };
  const openStart = ([sn, an]) => { setMushafPanel(null); openSurah(sn, an); };
  const saveMushafBookmark = () => {
    if (surah === null) return;
    const a = ayahs.find((x) => x.n === targetAyah);
    const b = normalizeQuranPosition(
      { surah, ayah: targetAyah, text: a?.text, page: a?.page, juz: a?.juz, createdAt: Date.now() },
      { withText: true },
    );
    if (!b) return;
    // Saving an already-bookmarked ayah refreshes its snippet/date and
    // moves it to the top of the list instead of duplicating it.
    setStore((st) => ({
      ...st,
      mushafBookmark: b,
      bookmarks: [...st.bookmarks.filter((x) => !(x.surah === b.surah && x.ayah === b.ayah)), b],
    }));
    setShareMsg(tr('bookmarkSaved'));
  };
  const sortedBookmarks = store.bookmarks
    .map((b, i) => ({ ...b, _order: i }))
    .sort((x, y) => (y.createdAt ?? 0) - (x.createdAt ?? 0) || y._order - x._order);
  const shareMushaf = async () => {
    const a = ayahs.find((x) => x.n === targetAyah);
    const title = surah !== null ? `${SURAHS[surah - 1]?.name} · ${tr('verse')} ${targetAyah}` : tr('quranWird');
    const text = a ? `${a.text}\n${title}` : title;
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title, text, url }); return; }
      throw new Error('no-share');
    } catch (e) {
      if (e?.name === 'AbortError') return; // user closed the share sheet
      try { await navigator.clipboard.writeText(`${text}\n${url}`); setShareMsg(tr('copied')); }
      catch { setShareMsg(url); }
    }
  };
  const panelButton = (id, icon, label) => (
    <button aria-pressed={mushafPanel === id} aria-expanded={mushafPanel === id} aria-controls="mushaf-panel" onClick={(e) => togglePanel(id, e)}><Icon name={icon} size={20} />{label}</button>
  );
  const mushafTools = (
    <div className="mushaf-app" onKeyDown={(e) => { if (e.key === 'Escape' && mushafPanel) closePanelToTrigger(); }}>
      {surah !== null && (
        <div className="mushaf-topbar" aria-label={`${tr('juz')} ${curAyahMeta?.juz ?? '—'} · ${tr('page')} ${curAyahMeta?.page ?? '—'} · ${SURAHS[surah - 1]?.name}`}>
          <span>{tr('juz')} {fmtNum(lang, curAyahMeta?.juz ?? '—')}</span>
          <strong dir="ltr">{fmtNum(lang, curAyahMeta?.page ?? '—')}</strong>
          <span className="surah-name">{SURAHS[surah - 1]?.name}</span>
        </div>
      )}
      <div className="mushaf-toolbar" role="toolbar" aria-label={tr('mushafTools')}>
        {panelButton('search', 'search', tr('search'))}
        <button disabled={surah === null} onClick={saveMushafBookmark}><Icon name="bookmark" size={20} />{tr('saveBookmark')}</button>
        {panelButton('bookmarks', 'bookmark', <>{tr('bookmarks')}{store.bookmarks.length ? ` (${fmtNum(lang, store.bookmarks.length)})` : ''}</>)}
        {panelButton('index', 'list', tr('mushafIndex'))}
        {panelButton('juz', 'book', tr('ajza'))}
        {panelButton('pages', 'pages', tr('mushafPages'))}
        {panelButton('settings', 'sun', <>{tr('brightness')} · {tr('fontSize')}</>)}
        <button onClick={shareMushaf}><Icon name="share" size={20} />{tr('share')}</button>
        {panelButton('settings', 'gear', tr('settings'))}
      </div>
      {shareMsg && <p className="notice" role="status">{shareMsg}</p>}
      {mushafPanel === 'index' && (
        <div id="mushaf-panel" className="mushaf-panel" role="region" aria-label={tr('mushafIndex')} tabIndex={-1}>
          <SearchBox value={surahQuery} onChange={setSurahQuery} placeholder={tr('surahSearch')} />
          <div className="mushaf-scroll">
            {SURAHS.filter((x) => matches(surahQuery, x.name, x.englishName, surahMeaningOf(x) ?? '', String(x.n))).map((x) => (
              <button key={x.n} className="listitem" onClick={() => openStart([x.n, 1])}>{fmtNum(lang, x.n)}. <span className="surah-name">{x.name}</span> <span lang={lang === 'ar' ? 'en' : lang} dir={lang === 'ar' ? 'ltr' : contentDir}>{surahMeaningOf(x)}</span> · {fmtNum(lang, x.ayahs)} {lang === 'ar' ? (Number(x.ayahs) >= 3 && Number(x.ayahs) <= 10 ? 'آيات' : 'آية') : tr('ayahs')}</button>
            ))}
          </div>
        </div>
      )}
      {mushafPanel === 'juz' && (
        <div id="mushaf-panel" className="mushaf-panel mushaf-grid" role="region" aria-label={tr('ajza')} tabIndex={-1}>
          {quranApi.JUZ_STARTS.map(([sn, an], i) => (
            <button key={i} onClick={() => openStart([sn, an])}>{tr('juz')} {fmtNum(lang, i + 1)}<small><span className="surah-name">{SURAHS[sn - 1]?.name}</span> · {fmtNum(lang, an)}</small></button>
          ))}
        </div>
      )}
      {mushafPanel === 'pages' && (
        <div id="mushaf-panel" className="mushaf-panel" role="region" aria-label={tr('mushafPages')} tabIndex={-1}>
          <div className="row">
            <input type="number" min="1" max="604" value={pageInput} dir="ltr" aria-label={tr('goToPage')}
              placeholder="1–604" onChange={(e) => setPageInput(e.target.value)} />
            <button className="primary" disabled={!quranApi.PAGE_STARTS[Number(pageInput) - 1]}
              onClick={() => openStart(quranApi.PAGE_STARTS[Number(pageInput) - 1])}>{tr('goToPage')}</button>
          </div>
          <div className="mushaf-scroll mushaf-grid pages-grid">
            {quranApi.PAGE_STARTS.map(([sn, an], i) => (
              <button key={i} title={`${SURAHS[sn - 1]?.name} · ${an}`} onClick={() => openStart([sn, an])}>{fmtNum(lang, i + 1)}</button>
            ))}
          </div>
        </div>
      )}
      {mushafPanel === 'search' && (
        <div id="mushaf-panel" className="mushaf-panel" role="region" aria-label={tr('search')} tabIndex={-1}>
          <p className="notice search-hint">{tr('searchTextHint')}</p>
          <div className="row">
            <SearchBox value={verseQuery} onChange={(v) => { setVerseQuery(v); setSearched(false); setVerseResults([]); setVerseSearchTotal(0); }} placeholder={tr('verseSearch')} onEnter={() => doVerseSearch()} />
            <button className="primary" disabled={!verseQuery.trim() || verseSearchState === 'loading'} onClick={() => doVerseSearch()}>{tr('search')}</button>
          </div>
          <div className="segmented search-scope" role="group" aria-label={tr('verseSearch')}>
            <button aria-pressed={verseSearchScope === 'all'} className={verseSearchScope === 'all' ? 'active' : ''} onClick={() => { setVerseSearchScope('all'); setSearched(false); setVerseResults([]); }}>{tr('searchAllQuran')}</button>
            <button aria-pressed={verseSearchScope === 'surah'} className={verseSearchScope === 'surah' ? 'active' : ''} disabled={surah === null} onClick={() => { setVerseSearchScope('surah'); setSearched(false); setVerseResults([]); }}>{tr('searchThisSurah')}</button>
          </div>
          {(store.quranSearchHistory ?? []).length > 0 && (
            <div className="search-history">
              <span>{tr('recentSearches')}</span>
              {store.quranSearchHistory.map((q) => (
                <button key={q} className="chip" onClick={() => doVerseSearch(q)}>{q}</button>
              ))}
              <button className="chip clear" onClick={() => setStore((st) => ({ ...st, quranSearchHistory: [] }))}>{tr('clearSearchHistory')}</button>
            </div>
          )}
          {verseSearchState === 'loading' && <LoadingState text={tr('loading')} kind="list" />}
          {verseSearchState === 'error' && <p className="notice" role="alert">{tr('error')}</p>}
          {searched && verseSearchState === '' && verseResults.length === 0 && <Empty text={tr('noResults')} hint={tr('emptySearchHint')} />}
          {searched && verseResults.length > 0 && (
            <p className="notice" role="status">
              {fmtNum(lang, verseSearchTotal)} {tr('searchResults')}
              {verseSearchTotal > verseResults.length ? ` · ${tr('showingFirstResults').replace('{count}', fmtNum(lang, verseResults.length))}` : ''}
            </p>
          )}
          {verseResults.length > 0 && attributionLine(searchMeta.v)}
          <div className="mushaf-scroll">
            {verseResults.map((r) => (
              <div key={`${r.surah}:${r.ayah}`} className="verse-result">
                <button className="listitem grow" onClick={() => openStart([r.surah, r.ayah])}>
                  <span className="surah-name">{cleanSurahName(r.surahName)}</span> · {tr('verse')} {fmtNum(lang, r.ayah)} — <HighlightedText text={r.text} query={verseQueryUsed} />
                </button>
                <button className="favbtn" aria-pressed={isBookmarked(r.surah, r.ayah)}
                  aria-label={`${isBookmarked(r.surah, r.ayah) ? tr('removeBookmark') : tr('saveBookmark')} — ${cleanSurahName(r.surahName)} ${fmtNum(lang, r.ayah)}`}
                  onClick={() => toggleBookmark({ surah: r.surah, ayah: r.ayah, text: r.text, textAttribution: attributionText(searchMeta.v) || undefined })}>
                  <Icon name="bookmark" size={20} />{isBookmarked(r.surah, r.ayah) ? '✓' : ''}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      {mushafPanel === 'bookmarks' && (
        <div id="mushaf-panel" className="mushaf-panel" role="region" aria-label={tr('bookmarks')} tabIndex={-1}>
          <div className="row spread">
            <h3 className="panel-title">{tr('bookmarks')}{store.bookmarks.length ? ` (${fmtNum(lang, store.bookmarks.length)})` : ''}</h3>
            {store.bookmarks.length > 0 && (
              <button className="chip clear" onClick={() => setStore((st) => ({ ...st, bookmarks: [], mushafBookmark: null }))}>{tr('clearBookmarks')}</button>
            )}
          </div>
          {store.bookmarks.length === 0 && <p className="notice">{tr('noBookmark')}</p>}
          <div className="mushaf-scroll">
            {sortedBookmarks.map((b) => (
              <div key={`${b.surah}:${b.ayah}`} className="verse-result">
                <button className="listitem grow" onClick={() => openStart([b.surah, b.ayah])}>
                  <span className="surah-name">{SURAHS[b.surah - 1]?.name}</span> · {tr('verse')} {fmtNum(lang, b.ayah)}
                  {b.page ? ` · ${tr('page')} ${fmtNum(lang, b.page)}` : ''}
                  {b.juz ? ` · ${tr('juz')} ${fmtNum(lang, b.juz)}` : ''}
                  {b.createdAt ? <small className="bookmark-date">{fmtSavedDate(lang, b.createdAt)}</small> : null}
                  {b.text ? <span className="bookmark-snippet">{b.text}</span> : null}
                  {b.textAttribution && <small className="source">{tr('meaningTranslation')} · {tr('insightSource').replace('{edition}', b.textAttribution)}</small>}
                </button>
                <button className="favbtn" aria-label={`${tr('removeBookmark')} — ${SURAHS[b.surah - 1]?.name} ${fmtNum(lang, b.ayah)}`}
                  onClick={() => deleteBookmark(b)}>✕</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {mushafPanel === 'settings' && (
        <div id="mushaf-panel" className="mushaf-panel" role="region" aria-label={tr('settings')} tabIndex={-1}>
          <label className="row spread">{tr('brightness')} {fmtNum(lang, store.quranBrightness ?? 100)}%
            <input type="range" min="60" max="130" step="5" value={store.quranBrightness ?? 100} aria-label={tr('brightness')}
              onChange={(e) => setStore((st) => ({ ...st, quranBrightness: Number(e.target.value) }))} />
          </label>
          <p className="notice">{tr('brightnessNote')}</p>
          <label className="row spread">{tr('fontSize')} {fmtNum(lang, pinchFont ?? store.quranFont ?? 26)}
            <input type="range" min="18" max="44" step="2" value={pinchFont ?? store.quranFont ?? 26} aria-label={tr('fontSize')}
              onChange={(e) => setStore((st) => ({ ...st, quranFont: mushafThemeLib.normalizeMushafFont(e.target.value) }))} />
          </label>
          <p className="notice">{tr('pinchZoomHint')}</p>
          <div className="row spread mushaf-theme-row">
            <span id="mushaf-theme-label">{tr('mushafTheme')}</span>
            <span className="mushaf-theme-choices" role="group" aria-labelledby="mushaf-theme-label">
              {mushafThemeLib.MUSHAF_THEMES.map((name) => (
                <button key={name} type="button"
                  className={`mushaf-theme-choice theme-swatch-${name}${(store.mushafTheme ?? 'madinah') === name ? ' active' : ''}`}
                  aria-pressed={(store.mushafTheme ?? 'madinah') === name}
                  onClick={() => setStore((st) => ({ ...st, mushafTheme: name }))}>
                  {tr(`mushafTheme${name[0].toUpperCase()}${name.slice(1)}`)}
                </button>
              ))}
            </span>
          </div>
          <div className="row spread"><span>{tr('syncedRecitation')}</span>
            {syncedPicker()}
          </div>
        </div>
      )}
    </div>
  );

  // Optional first-run setup (UI/UX P0-4): three skippable steps —
  // language, place, notifications — each explaining why a
  // permission is asked before it is asked. No account anywhere;
  // every choice writes the same local settings used later, and
  // skipping the whole setup is always one tap away.
  if (showOnboarding) {
    const step = onboardingLib.clampOnboardingStep(onboardingStep);
    const advance = () => (onboardingLib.isLastOnboardingStep(step)
      ? finishOnboarding()
      : setOnboardingStep(onboardingLib.nextOnboardingStep(step)));
    return (
      <React.Suspense fallback={<div className="app"><p className="notice">{tr('loading')}</p></div>}>
        <Onboarding ctx={{
          tr, lang, fmtNum, step, advance, finishOnboarding,
          back: () => setOnboardingStep(onboardingLib.prevOnboardingStep(step)),
          headingRef: onboardingHeadingRef, LANGUAGES, chooseLanguage, cityDisplay,
          useGps, placeQuery, setPlaceQuery, doPlaceSearch, placeState, placeResults,
          applyLocation, cityName: store.cityName, currentCity, CITIES, cityLabel,
          chooseCity, gpsError, nativeNotif, notifPerm, notifSettings, setPrayerMaster,
          toggleNotif, applyNativeNotifState, nativeCall, Icon, SearchBox, LoadingState, Empty,
        }} />
      </React.Suspense>
    );
  }

  // Fixed mini audio player (UI/UX P1-1): one calm bar above the
  // bottom navigation for whichever recitation is sounding — the
  // audio library's full surah (seek, speed, previous/next) or the
  // Mushaf's verse-synced recitation (previous/next verse). Tapping
  // the title returns to its section; the close button stops it.
  const recShare = (idx, surahNum, vk, compact = false) => {
    const r = RECITERS[idx];
    if (!r) return null;
    const v = r.variants?.find((x) => x.style + '-' + x.rewaya === vk) ?? r.variants?.[0];
    const now = libraryNow?.reciterIdx === idx && libraryNow?.surah === surahNum && !libraryNow.lecture;
    return (
      <React.Suspense fallback={null}>
        <AudioShare key={idx + '-' + surahNum + '-' + vk} d={[tr, lang, compact,
          `${fmtNum(lang, surahNum)}. ${SURAHS[surahNum - 1]?.name ?? ''}`,
          reciterNameOf(r) ?? '', quranApi.reciterSurahUrl(v ?? r, surahNum),
          now ? (audioRef.current?.currentTime ?? 0) : 0,
          now ? libraryTime.duration : 0]} />
      </React.Suspense>
    );
  };

  const miniPlayer = (() => {
    if (libraryNow) {
      const lec = libraryNow.lecture;
      const surahMeta = lec ? null : SURAHS[libraryNow.surah - 1];
      const title = lec ? lec.title : surahMeta ? `${fmtNum(lang, libraryNow.surah)}. ${surahMeta.name}` : '';
      const subtitle = lec ? `${lec.seriesTitle} · binbaz.org.sa` : reciterNameOf(RECITERS[libraryNow.reciterIdx]) ?? '';
      const q = lec ? (libraryNow.queue ?? []) : [];
      const qi = lec ? q.findIndex((x) => x.id === lec.id) : -1;
      return (
        <section className="mini-player" aria-label={`${tr('nowPlaying')}: ${title} — ${subtitle}`}>
          <button type="button" className="mini-player-title" onClick={() => setTab(lec ? 'lectures' : 'audio')}>
            <span className="mini-player-name">{title}</span>
            <span className="mini-player-sub">{subtitle}</span>
          </button>
          <div className="mini-player-seek" dir="ltr">
            <span>{miniPlayerLib.formatAudioTime(libraryTime.current)}</span>
            <input type="range" min="0" max={Math.max(libraryTime.duration, 0)} step="1"
              value={miniPlayerLib.clampSeek(libraryTime.current, libraryTime.duration)}
              aria-label={tr('seekPosition')}
              onChange={(e) => {
                const target = miniPlayerLib.clampSeek(e.target.value, libraryTime.duration);
                if (audioRef.current) audioRef.current.currentTime = target;
                setLibraryTime((prev) => ({ ...prev, current: Math.floor(target) }));
              }} />
            <span>{miniPlayerLib.formatAudioTime(libraryTime.duration)}</span>
          </div>
          <div className="mini-player-controls" dir="ltr">
            <button type="button" aria-label={lec ? (q[qi - 1]?.title ?? tr('back')) : tr('previousSurah')}
              disabled={lec ? qi <= 0 : !miniPlayerLib.adjacentSurah(libraryNow.surah, -1)}
              onClick={() => stepLibrary(-1)}><Icon name="prevTrack" size={20} /></button>
            <button type="button" className="mini-player-main" aria-label={libraryPaused ? tr('resume') : tr('pause')}
              onClick={toggleLibrary}><Icon name={libraryPaused ? 'play' : 'pause'} size={22} /></button>
            <button type="button" aria-label={lec ? (q[qi + 1]?.title ?? tr('back')) : tr('nextSurah')}
              disabled={lec ? qi < 0 || qi >= q.length - 1 : !miniPlayerLib.adjacentSurah(libraryNow.surah, 1)}
              onClick={() => stepLibrary(1)}><Icon name="nextTrack" size={20} /></button>
            <button type="button" className="mini-player-rate" dir="ltr"
              aria-label={`${tr('playbackSpeed')}: ${libraryRate}×`}
              onClick={cycleLibraryRate}>{libraryRate}×</button>
            {!lec && recShare(libraryNow.reciterIdx, libraryNow.surah, libraryNow.vk ?? '', true)}
            <button type="button" aria-label={tr('stop')} onClick={stopLibrary}>
              <Icon name="close" size={20} /></button>
          </div>
          {libraryError && <p className="mini-player-error" role="alert">{tr('error')}</p>}
        </section>
      );
    }
    if (playingAyah !== null) {
      const surahMeta = SURAHS[(syncSurah ?? surah) - 1];
      const title = surahMeta ? `${fmtNum(lang, surahMeta.n)}. ${surahMeta.name}` : '';
      const subtitle = `${syncReciterNameOf(quranApi.SYNC_RECITERS.find((r) => r.id === syncEdition)) ?? ''} · ${tr('verse')} ${fmtNum(lang, playingAyah)}`;
      const toggleSync = () => {
        if (syncPaused) { syncAudioRef.current?.play().catch(() => {}); setSyncPaused(false); }
        else { syncAudioRef.current?.pause(); setSyncPaused(true); }
      };
      return (
        <section className="mini-player" aria-label={`${tr('nowPlaying')}: ${title} — ${subtitle}`}>
          <button type="button" className="mini-player-title" onClick={() => setTab('quran')}>
            <span className="mini-player-name">{title}</span>
            <span className="mini-player-sub">{subtitle}</span>
          </button>
          <div className="mini-player-controls" dir="ltr">
            <button type="button" aria-label={`${tr('verse')} ${fmtNum(lang, Math.max(playingAyah - 1, 1))}`}
              disabled={playingAyah <= 1}
              onClick={() => playAyah(playingAyah - 1)}><Icon name="prevTrack" size={20} /></button>
            <button type="button" className="mini-player-main" aria-label={syncPaused ? tr('resume') : tr('pause')}
              onClick={toggleSync}><Icon name={syncPaused ? 'play' : 'pause'} size={22} /></button>
            <button type="button" aria-label={`${tr('verse')} ${fmtNum(lang, playingAyah + 1)}`}
              onClick={() => playAyah(playingAyah + 1)}><Icon name="nextTrack" size={20} /></button>
            <button type="button" aria-label={tr('stop')} onClick={stopSync}>
              <Icon name="close" size={20} /></button>
          </div>
        </section>
      );
    }
    return null;
  })();

  return (
    <div className={`app${miniPlayer ? ' has-mini-player' : ''}`}>
      <header className={`topbar${headerCompact ? ' compact' : ''}`}>
        <div className="langrow">
          <button ref={langBtnRef} className="langbtn" onClick={() => setLangOpen(!langOpen)} aria-label={tr('language')} aria-haspopup="true" aria-expanded={langOpen} aria-controls="langmenu">
            <Icon name="globe" size={18} /> {LANGUAGES.find((l) => l.code === lang)?.native}
          </button>
          <button className={`dedbtn${tab === 'dedication' ? ' active' : ''}`} onClick={() => { setLangOpen(false); setTab('dedication'); }}
            aria-label={tr('dedicationTitle')} title={tr('dedicationTitle')} aria-current={tab === 'dedication' ? 'page' : undefined}>
            <Icon name="heartHand" size={22} />
          </button>
        </div>
        <h1>{tr('appName')}</h1>
        <p className="motto">﴿وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا﴾</p>
        <p className="tagline">{tr('tagline')}</p>
      </header>
      {langOpen && (
        <div id="langmenu" className="langmenu" role="group" aria-label={tr('language')}
          onKeyDown={(e) => { if (e.key === 'Escape') { setLangOpen(false); langBtnRef.current?.focus(); } }}>
          {LANGUAGES.map((l) => (
            <button key={l.code} className={l.code === lang ? 'active' : ''} aria-current={l.code === lang ? 'true' : undefined} onClick={() => chooseLanguage(l.code)}>
              {l.native}{l.code === lang ? ' ✓' : ''}
            </button>
          ))}
        </div>
      )}
      <main ref={mainRef} tabIndex={-1}>
        {storageFailed && <p className="notice" role="alert">{tr('storageSaveFailed')}</p>}
        {tab === 'dedication' && (<section>
          <button className="back" onClick={() => setTab('home')}>← {tr('back')}</button>
          <section className="card hero" aria-label={tr('dedicationTitle')}>
            <div className="ded-icon" aria-hidden="true"><Icon name="heartHand" size={42} /></div>
            <h2>{tr('dedicationTitle')}</h2>
            <p className="dedication">{tr('dedication')}</p>
            <div className="ornament" aria-hidden="true">✦ ✦ ✦</div>
            <h3 className="mercy-title">{tr('mercyTitle')}</h3>
            <p className="dedication">{tr('mercyText')}</p>
            <ShareButton tr={tr} title={tr('dedicationTitle')} heading={tr('dedicationTitle')} dir={contentDir}
              text={`${tr('dedication')}\n${tr('mercyTitle')}\n${tr('mercyText')}`} />
          </section>
        </section>)}
        {tab === 'home' && (<div className="home-layout">
          {/* Single hero (UI/UX P0-1): next prayer + countdown first,
              today's times quiet below, city change folded away. */}
          <section className="card prayer-card" aria-label={tr('prayerTimes')}>
            <p className="hijri"><span {...(currentCity && cityDisplay === currentCity.name ? { lang: 'ar', dir: 'rtl' } : {})}>{cityDisplay}</span> — {hijriDate(lang, now, store.tz)}</p>
            <div className="next-hero">
              <p className="next-label">{tr('nextPrayer')}</p>
              <h2 className="next-name">{tr(next.key)}</h2>
              <p className="next-time nowrap" dir="ltr">{fmtTime(lang, next.at, store.tz)}</p>
              <Countdown target={next.at} label={tr('remainingAdhan')} />
              <p className="remaining-note">{tr('remainingAdhan')} — {effectiveMethod === 'Makkah' ? tr('ummAlQura') : methodName}</p>
            </div>
            <div className="times">
              {FIVE_PRAYERS.map((k) => <div key={k} className={next.key === k ? 'time active' : 'time'} aria-current={next.key === k ? 'true' : undefined}><span>{tr(k)}</span><strong className="nowrap" dir="ltr">{fmtTime(lang, times[k], store.tz)}</strong></div>)}
            </div>
            <details className="citychange-details">
              <summary>{tr('changeCity')}</summary>
              <div className="row center citychange">
                <select value={store.cityName} onChange={(e) => chooseCity(e.target.value)} aria-label={tr('changeCity')}>
                  {!currentCity && <option value={store.cityName}>{store.cityName}</option>}
                  {CITIES.map((c) => <option key={c.name} value={c.name}>{cityLabel(c, lang)}</option>)}
                </select>
                <button onClick={useGps} aria-label={tr('useMyLocation')}><Icon name="pin" size={18} /></button>
              </div>
            </details>
          </section>
          <div className="home-secondary">
          {/* Secondary home sections in the user's own order
              (UI/UX P1-2); hidden ones are left out entirely.
              Definitions stay in default order below. */}
          {(() => {
            const homeSections = {
              quick: (
<section className="quickaccess" aria-label={tr('quickAccess')}>
            <button onClick={() => setTab('quran')}><Icon name="book" size={20} /> {tr('quranWird')}</button>
            <button onClick={() => setTab('audio')}><Icon name="headphones" size={20} /> {tr('audioLibrary')}</button>
            <button onClick={() => setTab('adhkar')}><Icon name="adhkar" size={20} /> {tr('adhkar')}</button>
            <button onClick={() => setTab('tasbih')}><Icon name="beads" size={20} /> {tr('tasbih')}</button>
            <button onClick={() => setTab('todos')}><Icon name="todo" size={20} /> {tr('todos')}</button>
          </section>
              ),
              goal: (
<CollapsibleCard id="home-goal" title={tr('dailyGoal')} icon="wird"
            preview={`${fmtNum(lang, dailyGoal.dayPercent(day, store.goals))}%`}
            open={homeCardIsOpen('goal', true)} onToggle={() => toggleHomeCard('goal', true)}>
            <DailyGoalSummary tr={tr} lang={lang} day={day} goals={store.goals} streak={goalStreak} onOpen={() => setTab('wird')} />
          </CollapsibleCard>
              ),
              ramadan: ramadanInfo ? (
            <CollapsibleCard id="home-ramadan" title={tr('ramadanCountdown')} icon="moon" className="ramadan-home"
              preview={ramadanInfo.inRamadan
                ? tr('ramadanTodayDay').replace('{day}', fmtNum(lang, ramadanInfo.dayOfRamadan))
                : `${fmtNum(lang, ramadanInfo.daysUntil)} ${tr('days')} · ${tr('daysUntilRamadan')}`}
              open={homeCardIsOpen('ramadan', ramadanInfo.inRamadan)}
              onToggle={() => toggleHomeCard('ramadan', ramadanInfo.inRamadan)}>
              {ramadanInfo.inRamadan ? (
                <>
                  <p className="ramadan-big">{tr('ramadanTodayDay').replace('{day}', fmtNum(lang, ramadanInfo.dayOfRamadan))}</p>
                  <p className="ramadan-meta">
                    {tr('imsak')}: <strong className="nowrap" dir="ltr">{fmtTime(lang, times.fajr ? new Date(times.fajr.getTime() - imsakMinutes * 60000) : null, store.tz)}</strong>
                    {' · '}{tr('fajr')}: <strong className="nowrap" dir="ltr">{fmtTime(lang, times.fajr, store.tz)}</strong>
                    {' · '}{tr('iftar')}: <strong className="nowrap" dir="ltr">{fmtTime(lang, times.maghrib, store.tz)}</strong>
                  </p>
                  <p className="ramadan-meta">{tr('ramadanDaysLeft')}: {fmtNum(lang, ramadanInfo.daysLeft)} {tr('days')} · {tr('eidAlFitrOn')}: {fmtGregorianKey(lang, ramadanInfo.eid)}</p>
                </>
              ) : (
                <>
                  <p className="ramadan-big">{fmtNum(lang, ramadanInfo.daysUntil)} {tr('days')}</p>
                  <p className="ramadan-meta">{tr('daysUntilRamadan')} · {tr('ramadanStartsOn')}: {fmtGregorianKey(lang, ramadanInfo.start)}</p>
                </>
              )}
              {ramadanShareButton}
              <button className="primary" onClick={() => setTab('ramadan')}>{tr('openRamadan')}</button>
            </CollapsibleCard>
          
              ) : null,
              // Hourly Light / Figure of the Day start closed, so
              // they never compete with the times; their loading
              // state lives inside the folded card too.
              wisdom: (
          <CollapsibleCard id="home-wisdom" title={tr('lightOfHour')} icon="sun"
            open={homeCardIsOpen('wisdom', false)} onToggle={() => toggleHomeCard('wisdom', false)}>
            {contentLocalePending || (!wisdom && lazyData.content !== 'error') ? (
              <LoadingState text={tr('loading')} />
            ) : !wisdom ? (
              <><p className="notice" role="alert">{tr('error')}</p>
              <button className="primary" onClick={() => ensureLazy('content', loadContentData)}>{tr('retry')}</button></>
            ) : (
              <><p className="quote" lang={wisdomLocal ? lang : 'ar'} dir={wisdomLocal ? contentDir : 'rtl'}>{textOf(wisdomLocal ?? wisdom)}</p>
              <p className="source" lang={wisdomLocal ? lang : 'ar'} dir={wisdomLocal ? contentDir : 'rtl'}>{pick(wisdomLocal ?? wisdom, ['author'], '')}{(wisdomLocal ?? wisdom).source ? ` · ${(wisdomLocal ?? wisdom).source}` : ''}</p>
              <ShareButton tr={tr} title={tr('lightOfHour')} dir={wisdomLocal ? contentDir : 'rtl'}
                text={textOf(wisdomLocal ?? wisdom)} source={[pick(wisdomLocal ?? wisdom, ['author'], ''), (wisdomLocal ?? wisdom).source].filter(Boolean).join(' · ')} /></>
            )}
          </CollapsibleCard>
              ),
              person: (
<CollapsibleCard id="home-person" title={tr('personOfDay')} icon="star"
            preview={person && !contentLocalePending ? personName : ''}
            previewLang={personLang} previewDir={personDir}
            open={homeCardIsOpen('person', false)} onToggle={() => toggleHomeCard('person', false)}>
            {contentLocalePending || (!person && lazyData.content !== 'error') ? (
              <LoadingState text={tr('loading')} />
            ) : !person ? (
              <><p className="notice" role="alert">{tr('error')}</p>
              <button className="primary" onClick={() => ensureLazy('content', loadContentData)}>{tr('retry')}</button></>
            ) : (
              <>
                <button className="personbtn" onClick={() => setPersonOpen(!personOpen)} aria-expanded={personOpen}>
                  <h3 lang={personLang} dir={personDir}>{personName}</h3>
                  <span>{personOpen ? tr('hide') : tr('readMore')} {personOpen ? '▴' : '▾'}</span>
                </button>
                {personOpen && <p className="summary" lang={personLang} dir={personDir}>{personSummary}</p>}
                <ShareButton tr={tr} title={tr('personOfDay')} dir={personDir}
                  heading={personName} text={personSummary} source={tr('greatsSourceNote')} />
                <button className="primary" onClick={() => { setOpenGreat(GREATS.indexOf(person)); setGreatsQuery(''); setTab('greats'); }}>{tr('greats')}</button>
              </>
            )}
          </CollapsibleCard>
              ),
            };
            return homeLayoutLib.visibleHomeCards(store.homeCards).map((key) => (
              <React.Fragment key={key}>{homeSections[key]}</React.Fragment>
            ));
          })()}
          <p className="notice">{tr('translationNotice')}</p>
          <p className="notice">{tr('noDonations')}</p>
          </div>
        </div>)}
        {tab === 'wird' && (<section className="card">
          <h2>{tr('dailyGoal')}</h2>
          <DailyGoalSummary tr={tr} lang={lang} day={day} goals={store.goals} streak={goalStreak} />
          <div className="daily-week" role="img" aria-label={tr('last7Days')}>
            <span>{tr('last7Days')}</span>
            <span className="daily-week-dots">
              {goalStreak.last7.map((d) => (
                <span key={d.key} title={`${d.key} · ${fmtNum(lang, d.percent)}%${d.grace ? ` · ${tr('graceDay')}` : ''}`}
                  className={'daily-dot' + (d.qualifies ? ' done' : d.grace ? ' grace' : '') + (d.isToday ? ' today' : '')}>
                  {d.qualifies ? '✓' : d.grace ? '◐' : '·'}
                </span>
              ))}
            </span>
          </div>
          <p className="notice">{tr('dailyGoalNote')}</p>
          <h3>{tr('prayers')}</h3>
          {FIVE_PRAYERS.map((k, i) => (
            <label key={k} className="row"><input type="checkbox" checked={!!day.prayers[i]} onChange={(e) => toggleWirdPrayer(i, e.target.checked)} /> {tr(k)}</label>
          ))}
          <button className="primary" onClick={() => { setTrackerDate(todayKey()); setTab('tracker'); }}>{tr('prayerTracker')}</button>
          <h3>{tr('adhkar')}</h3>
          <label className="row"><input type="checkbox" checked={!!day.sabah} onChange={(e) => setDay({ sabah: e.target.checked })} /> {tr('sabah')}</label>
          <label className="row"><input type="checkbox" checked={!!day.masa} onChange={(e) => setDay({ masa: e.target.checked })} /> {tr('masa')}</label>
          <h3>{tr('quran')}</h3>
          {[['pages', 'readingGoal', 'pages'], ['ayahs', 'hifzGoal', 'ayahs']].map(([field, label, unit]) => (
            <div key={field} className="row spread daily-counter-row">
              <span>{tr(label)}: <span dir="ltr">{fmtNum(lang, day[field])} / {fmtNum(lang, store.goals[field])}</span> {tr(unit)}</span>
              <span>
                <button aria-label="-" onClick={() => setDay({ [field]: Math.max(0, day[field] - 1) })}>−</button>
                <button aria-label="+" onClick={() => setDay({ [field]: day[field] + 1 })}>+</button>
              </span>
              <span className="daily-goal-target">
                {tr('target')}: {fmtNum(lang, store.goals[field])} {tr(unit)}
                <button aria-label={`${tr('target')} -`} onClick={() => setGoal(field, store.goals[field] - 1)}>−</button>
                <button aria-label={`${tr('target')} +`} onClick={() => setGoal(field, store.goals[field] + 1)}>+</button>
              </span>
            </div>
          ))}
          <button className="primary" onClick={() => setTab('khatmah')}>{tr('khatmahPlan')}</button>
        </section>)}
        {tab === 'adhkar' && (lazyGate('hisn') ?? (<section className="adhkar-page" style={adhkarStyle}>
          <div className="segmented" role="group" aria-label={tr('adhkar')}>
            <button className={adhkarKind === 'sabah' ? 'active' : ''} aria-pressed={adhkarKind === 'sabah'} onClick={() => { setAutoAdhkar(null); stopSpeakingDhikr(); setAdhkarKind('sabah'); }}>{tr('sabah')}</button>
            <button className={adhkarKind === 'masa' ? 'active' : ''} aria-pressed={adhkarKind === 'masa'} onClick={() => { setAutoAdhkar(null); stopSpeakingDhikr(); setAdhkarKind('masa'); }}>{tr('masa')}</button>
          </div>
          <p className="sr-only" role="status" aria-live="polite">{countAnnounce}</p>
          <SearchBox value={adhkarQuery} onChange={setAdhkarQuery} placeholder={tr('adhkarSearch')} />
          <div className="adhkar-tools">
            <button className={adhkarFavsOnly ? 'primary' : 'back'} aria-pressed={adhkarFavsOnly}
              onClick={() => setAdhkarFavsOnly(!adhkarFavsOnly)}>★ {tr('favoriteAdhkar')}</button>
          </div>
          <AdhkarVoiceControls tr={tr} lang={lang} rate={adhkarVoice.normalizeVoiceRate(store.adhkarVoiceRate)} onRate={setAdhkarVoiceRate} error={dhikrAudioError} />
          {accessControls}
          <p className="notice">{tr('tapAnywhereToCount')}</p>
          <p className="notice">{tr('autoCounterHint')}</p>
          <p className="notice">{tr('virtueNote')}</p>
          {feedbackLib.isCompleteSet(adhkarList.map((a, i) => ({ count: adhkarCounts[i] ?? 0, target: numOf(a.count ?? a.repeat, 1) })))
            && <CompletionNote text={tr('completed')} />}
          {visibleAdhkar.length === 0 && <Empty text={adhkarFavsOnly && !adhkarQuery ? tr('noFavoriteAdhkar') : tr('noResults')} hint={adhkarFavsOnly && !adhkarQuery ? undefined : tr('emptySearchHint')} />}
          {visibleAdhkar.map(({ item: a, index: i }) => {
            const target = numOf(a.count ?? a.repeat, 1); const cur = adhkarCounts[i] ?? 0;
            const running = autoAdhkar?.kind === adhkarKind && autoAdhkar?.index === i;
            return (
              <article key={`${adhkarKind}-${a.id}-${i}`} id={`adhkar-${adhkarKind}-${i}`} className={'card dhikr tap-count' + (running ? ' auto-running' : '')}
                onClick={(e) => { if (hapticsLib.shouldCountTap(e)) bumpAdhkar(i, target); }}>
                <div className="dhikr-head">
                  <FavoriteStar active={adhkarFavSet.has(String(a.id))} tr={tr} onToggle={() => toggleAdhkarFav(a)} />
                  <DhikrVoiceButton tr={tr} active={speakingDhikr === `adhkar-${adhkarKind}-${i}`}
                    available={adhkarVoice.dhikrVoiceAvailable(a, adhkarVoiceAvailable)}
                    onToggle={() => toggleDhikrVoice(`adhkar-${adhkarKind}-${i}`, a)} />
                  {lang !== 'ar' && <DhikrVoiceButton labelKey="listenMeaning" tr={tr} active={speakingDhikr === `meaning-adhkar-${adhkarKind}-${i}`}
                    available={Boolean(meaningVoiceUrlOf(a))}
                    onToggle={() => toggleMeaningVoice(`meaning-adhkar-${adhkarKind}-${i}`, a)} />}
                  {dhikrShare(a)}
                </div>
                <p className="arabic" lang="ar" dir="rtl">{textOf(a)}</p>
                {renderMeaning(a)}
                <DhikrTranslit item={a} tr={tr} show={showTranslit} />
                <VirtueSource item={a} tr={tr} lang={lang} virtues={ADHKAR_VIRTUES} contentLocale={contentLocale} />
                <button className="counter" disabled={cur >= target} onClick={() => bumpAdhkar(i, target)}
                  aria-label={cur >= target ? tr('completed') : `${tr('tapToCount')}: ${tr('countProgress').replace('{count}', fmtNum(lang, cur)).replace('{target}', fmtNum(lang, target))}`}>
                  {cur >= target ? tr('completed') : <span dir="ltr">{fmtNum(lang, cur)} / {fmtNum(lang, target)}</span>}
                </button>
                {target > 1 && (
                  <AutoCounterControls tr={tr} lang={lang} running={running}
                    intervalSec={Number(store.autoCounterInterval) || 2}
                    onInterval={setAutoInterval}
                    disabled={cur >= target && !running}
                    onToggle={() => setAutoAdhkar(running ? null : { kind: adhkarKind, index: i })} />
                )}
                {cur > 0 && (
                  <button type="button" className="adhkar-reset" onClick={() => { if (running) setAutoAdhkar(null); resetAdhkar(i); }}>
                    ↺ {tr('resetCount')}
                  </button>
                )}
              </article>
            );
          })}
        </section>))}
        {tab === 'hisn' && (lazyGate('hisn') ?? (hisnChapter === null ? (<section className="hisn-page" style={adhkarStyle}>
          {backToMore}
          <section className="card feelings-card duas-card" id="duas-section" aria-label={tr('duas')}>
            <h2>{tr('duas')}</h2>
            <p className="notice">{tr('duasHint')}</p>
            <div className="feelings-chips" role="group" aria-label={tr('duas')}>
              {lazyData.hisn.feelings.DUA_CATEGORIES.map((category) => (
                <button key={category.id} type="button" className={'chip feeling-chip' + (duaCategoryId === category.id ? ' active' : '')}
                  aria-pressed={duaCategoryId === category.id}
                  onClick={() => setDuaCategoryId(duaCategoryId === category.id ? null : category.id)}>
                  {tr(category.labelKey)}
                </button>
              ))}
            </div>
            {duaCategoryId && duaChapterList.map(({ chapter: c, chapterIdx: i }) => (
              <div key={i} className="row hisnrow">
                <button className="listitem grow" onClick={() => { setAutoHisn(null); stopSpeakingDhikr(); setHisnItemQuery(''); setHisnChapter(i); }}>{fmtNum(lang, c.id ?? i + 1)}. {chapterTitleOf(c)}</button>
                <button className="favbtn" aria-label={tr('favorites')} aria-pressed={(store.hisnFavs ?? []).includes(i)}
                  onClick={() => setStore((st) => ({ ...st, hisnFavs: (st.hisnFavs ?? []).includes(i) ? st.hisnFavs.filter((x) => x !== i) : [...(st.hisnFavs ?? []), i] }))}>
                  {(store.hisnFavs ?? []).includes(i) ? '★' : '☆'}
                </button>
              </div>
            ))}
          </section>
          <section className="card feelings-card" aria-label={tr('iFeel')}>
            <h2>{tr('iFeel')}</h2>
            <p className="notice">{tr('iFeelHint')}</p>
            <div className="feelings-chips" role="group" aria-label={tr('iFeel')}>
              {lazyData.hisn.feelings.FEELINGS.map((feeling) => (
                <button key={feeling.id} type="button" className={'chip feeling-chip' + (feelingId === feeling.id ? ' active' : '')}
                  aria-pressed={feelingId === feeling.id}
                  onClick={() => { stopSpeakingDhikr(); setFeelingId(feelingId === feeling.id ? null : feeling.id); }}>
                  {tr(feeling.labelKey)}
                </button>
              ))}
            </div>
          </section>
          {feelingId && (<>
            <AdhkarVoiceControls tr={tr} lang={lang} rate={adhkarVoice.normalizeVoiceRate(store.adhkarVoiceRate)} onRate={setAdhkarVoiceRate} error={dhikrAudioError} />
            {accessControls}
            <p className="notice">{tr('tapAnywhereToCount')}</p>
            {feelingEntries.map(({ item, chapter, chapterIdx, itemIdx }) => {
              const target = numOf(item.count, 1);
              const cur = hisnCounts[`${chapterIdx}:${itemIdx}`] ?? 0;
              return (
                <article key={`feeling-${item.id}`} className="card dhikr tap-count"
                  onClick={(e) => { if (hapticsLib.shouldCountTap(e)) bumpHisn(chapterIdx, itemIdx, target); }}>
                  <div className="dhikr-head">
                    <FavoriteStar active={adhkarFavSet.has(String(item.id))} tr={tr} onToggle={() => toggleAdhkarFav(item)} />
                    <span className="source">{chapterTitleOf(chapter)}</span>
                    <DhikrVoiceButton tr={tr} active={speakingDhikr === `hisn-feeling-${item.id}`}
                      available={adhkarVoice.dhikrVoiceAvailable(item, adhkarVoiceAvailable)}
                      onToggle={() => toggleDhikrVoice(`hisn-feeling-${item.id}`, item)} />
                  {lang !== 'ar' && <DhikrVoiceButton labelKey="listenMeaning" tr={tr} active={speakingDhikr === `meaning-hisn-feeling-${item.id}`}
                    available={Boolean(meaningVoiceUrlOf(item))}
                    onToggle={() => toggleMeaningVoice(`meaning-hisn-feeling-${item.id}`, item)} />}
                    {dhikrShare(item)}
                  </div>
                  <p className="arabic" lang="ar" dir="rtl">{textOf(item)}</p>
                  {renderMeaning(item)}
                  <DhikrTranslit item={item} tr={tr} show={showTranslit} />
                  <VirtueSource item={item} tr={tr} lang={lang} virtues={ADHKAR_VIRTUES} contentLocale={contentLocale} />
                  <button className="counter" disabled={cur >= target} onClick={() => bumpHisn(chapterIdx, itemIdx, target)}
                    aria-label={cur >= target ? tr('completed') : `${tr('tapToCount')}: ${tr('countProgress').replace('{count}', fmtNum(lang, cur)).replace('{target}', fmtNum(lang, target))}`}>
                    {cur >= target ? tr('completed') : <span dir="ltr">{fmtNum(lang, cur)} / {fmtNum(lang, target)}</span>}
                  </button>
                  {cur > 0 && (
                    <button type="button" className="adhkar-reset" onClick={() => resetHisn(chapterIdx, itemIdx)}>
                      ↺ {tr('resetCount')}
                    </button>
                  )}
                  <button className="primary" onClick={() => {
                    setHisnItemQuery('');
                    setHisnChapter(chapterIdx);
                    setTimeout(() => document.getElementById(`hisn-${chapterIdx}-${itemIdx}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
                  }}>{chapterTitleOf(chapter)}</button>
                </article>
              );
            })}
          </>)}
          <SearchBox value={hisnQuery} onChange={setHisnQuery} placeholder={tr('adhkarSearch')} />
          <button className={hisnFavsOnly ? 'primary' : 'back'} aria-pressed={hisnFavsOnly} onClick={() => setHisnFavsOnly(!hisnFavsOnly)}>★ {tr('favorites')}</button>
          {hisnFavsOnly && (<>
            <h3>{tr('favoriteAdhkar')}</h3>
            <AdhkarVoiceControls tr={tr} lang={lang} rate={adhkarVoice.normalizeVoiceRate(store.adhkarVoiceRate)} onRate={setAdhkarVoiceRate} error={dhikrAudioError} />
          {accessControls}
            {favoriteDhikrEntries.length === 0 && <Empty text={tr('noFavoriteAdhkar')} />}
            {favoriteDhikrEntries.map(({ item, chapter, chapterIdx, itemIdx }) => (
              <article key={`fav-${item.id}`} className="card dhikr">
                <div className="dhikr-head">
                  <FavoriteStar active tr={tr} onToggle={() => toggleAdhkarFav(item)} />
                  {chapter && <span className="source">{chapterTitleOf(chapter)}</span>}
                  <DhikrVoiceButton tr={tr} active={speakingDhikr === `hisn-fav-${item.id}`}
                    available={adhkarVoice.dhikrVoiceAvailable(item, adhkarVoiceAvailable)}
                    onToggle={() => toggleDhikrVoice(`hisn-fav-${item.id}`, item)} />
                  {lang !== 'ar' && <DhikrVoiceButton labelKey="listenMeaning" tr={tr} active={speakingDhikr === `meaning-hisn-fav-${item.id}`}
                    available={Boolean(meaningVoiceUrlOf(item))}
                    onToggle={() => toggleMeaningVoice(`meaning-hisn-fav-${item.id}`, item)} />}
                  {dhikrShare(item)}
                </div>
                <p className="arabic" lang="ar" dir="rtl">{textOf(item)}</p>
                {renderMeaning(item)}
                <DhikrTranslit item={item} tr={tr} show={showTranslit} />
                <VirtueSource item={item} tr={tr} lang={lang} virtues={ADHKAR_VIRTUES} contentLocale={contentLocale} />
                {chapterIdx !== null && (
                  <button className="primary" onClick={() => {
                    setHisnItemQuery('');
                    setHisnChapter(chapterIdx);
                    setTimeout(() => document.getElementById(`hisn-${chapterIdx}-${itemIdx}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
                  }}>{chapterTitleOf(chapter)}</button>
                )}
              </article>
            ))}
          </>)}
          {visibleHisnChapters.length === 0 && <Empty text={tr('noResults')} hint={tr('emptySearchHint')} />}
          {visibleHisnChapters.map(({ chapter: c, index: i }) => (
            <div key={i} className="row hisnrow">
              <button className="listitem grow" onClick={() => { setAutoHisn(null); stopSpeakingDhikr(); setHisnItemQuery(hisnQuery); setHisnChapter(i); }}>{fmtNum(lang, c.id ?? i + 1)}. {chapterTitleOf(c)}</button>
              <button className="favbtn" aria-label={tr('favorites')} aria-pressed={(store.hisnFavs ?? []).includes(i)}
                onClick={() => setStore((s) => ({ ...s, hisnFavs: (s.hisnFavs ?? []).includes(i) ? s.hisnFavs.filter((x) => x !== i) : [...(s.hisnFavs ?? []), i] }))}>
                {(store.hisnFavs ?? []).includes(i) ? '★' : '☆'}
              </button>
            </div>
          ))}
        </section>) : (<section className="hisn-page" style={adhkarStyle}>
          <p className="sr-only" role="status" aria-live="polite">{countAnnounce}</p>
          <button className="back" onClick={() => { setAutoHisn(null); stopSpeakingDhikr(); setHisnChapter(null); }}>← {tr('back')}</button>
          <h2>{chapterTitleOf(HISN_CHAPTERS[hisnChapter])}</h2>
          <SearchBox value={hisnItemQuery} onChange={setHisnItemQuery} placeholder={tr('searchInChapter')} />
          <AdhkarVoiceControls tr={tr} lang={lang} rate={adhkarVoice.normalizeVoiceRate(store.adhkarVoiceRate)} onRate={setAdhkarVoiceRate} error={dhikrAudioError} />
          {accessControls}
          <p className="notice">{tr('tapAnywhereToCount')}</p>
          <p className="notice">{tr('autoCounterHint')}</p>
          <p className="notice">{tr('virtueNote')}</p>
          {!hisnItemQuery && feedbackLib.isCompleteSet(currentHisnItems.map(({ item: a, index: i }) => ({ count: hisnCounts[`${hisnChapter}:${i}`] ?? 0, target: numOf(a.count, 1) })))
            && <CompletionNote text={tr('completed')} />}
          {currentHisnItems.length === 0 && <Empty text={tr('noResults')} hint={tr('emptySearchHint')} />}
          {currentHisnItems.map(({ item: a, index: i }) => {
            const key = `${hisnChapter}:${i}`; const target = numOf(a.count, 1); const cur = hisnCounts[key] ?? 0;
            const running = autoHisn?.chapter === hisnChapter && autoHisn?.index === i;
            return (
              <article key={`${hisnChapter}-${a.id}-${i}`} id={`hisn-${hisnChapter}-${i}`} className={'card dhikr tap-count' + (running ? ' auto-running' : '')}
                onClick={(e) => { if (hapticsLib.shouldCountTap(e)) bumpHisn(hisnChapter, i, target); }}>
                <div className="dhikr-head">
                  <FavoriteStar active={adhkarFavSet.has(String(a.id))} tr={tr} onToggle={() => toggleAdhkarFav(a)} />
                  <DhikrVoiceButton tr={tr} active={speakingDhikr === `hisn-${hisnChapter}-${i}`}
                    available={adhkarVoice.dhikrVoiceAvailable(a, adhkarVoiceAvailable)}
                    onToggle={() => toggleDhikrVoice(`hisn-${hisnChapter}-${i}`, a)} />
                  {lang !== 'ar' && <DhikrVoiceButton labelKey="listenMeaning" tr={tr} active={speakingDhikr === `meaning-hisn-${hisnChapter}-${i}`}
                    available={Boolean(meaningVoiceUrlOf(a))}
                    onToggle={() => toggleMeaningVoice(`meaning-hisn-${hisnChapter}-${i}`, a)} />}
                  {dhikrShare(a)}
                </div>
                <p className="arabic" lang="ar" dir="rtl">{textOf(a)}</p>
                {renderMeaning(a)}
                <DhikrTranslit item={a} tr={tr} show={showTranslit} />
                <VirtueSource item={a} tr={tr} lang={lang} virtues={ADHKAR_VIRTUES} contentLocale={contentLocale} />
                <button className="counter" disabled={cur >= target} onClick={() => bumpHisn(hisnChapter, i, target)}
                  aria-label={cur >= target ? tr('completed') : `${tr('tapToCount')}: ${tr('countProgress').replace('{count}', fmtNum(lang, cur)).replace('{target}', fmtNum(lang, target))}`}>
                  {cur >= target ? tr('completed') : <span dir="ltr">{fmtNum(lang, cur)} / {fmtNum(lang, target)}</span>}
                </button>
                {target > 1 && (
                  <AutoCounterControls tr={tr} lang={lang} running={running}
                    intervalSec={Number(store.autoCounterInterval) || 2}
                    onInterval={setAutoInterval}
                    disabled={cur >= target && !running}
                    onToggle={() => setAutoHisn(running ? null : { chapter: hisnChapter, index: i })} />
                )}
                {cur > 0 && (
                  <button type="button" className="adhkar-reset" onClick={() => { if (running) setAutoHisn(null); resetHisn(hisnChapter, i); }}>
                    ↺ {tr('resetCount')}
                  </button>
                )}
              </article>
            );
          })}
        </section>)))}
        {tab === 'more' && (<section className="more-page">
          <section className="card more-search-card">
            <h2>{tr('search')}</h2>
            <div className="row more-search-row">
              <SearchBox value={globalQuery} onChange={setGlobalQuery} placeholder={tr('globalSearch')}
                onEnter={() => { if (globalAyahReference) openGlobalAyah(globalAyahReference.surah, globalAyahReference.ayah); }} />
              {globalQuery && (
                <button type="button" className="back" onClick={() => setGlobalQuery('')}>{tr('cancel')}</button>
              )}
            </div>
            <p className="notice">{tr('globalSearchHint')}</p>
            {globalQueryTrim && (
              <div className="global-results" aria-live="polite">
                {globalSectionResults.length > 0 && (<>
                  <h3>{tr('searchSections')}</h3>
                  {globalSectionResults.map((section) => (
                    <button key={section.id} className="listitem global-result" onClick={() => openGlobalSection(section.id)}>
                      <Icon name={section.icon} size={20} />
                      <span className="global-result-body"><strong>{section.label}</strong></span>
                    </button>
                  ))}
                </>)}
                {globalDhikr.results.length > 0 && (<>
                  <h3>{tr('adhkar')}{globalDhikr.total > globalDhikr.results.length
                    ? ` · ${tr('showingFirstResults').replace('{count}', fmtNum(lang, globalDhikr.results.length))} / ${fmtNum(lang, globalDhikr.total)}` : ''}</h3>
                  {globalDhikr.results.map((result) => (
                    <button key={result.kind === 'chapter'
                      ? `chapter-${result.chapterIdx}`
                      : `dhikr-${result.surface}-${result.adhkarKind ?? result.chapterIdx}-${result.index}-${result.item.id}`}
                      className="listitem global-result" onClick={() => openGlobalDhikr(result)}>
                      <Icon name={result.surface === 'hisn' ? 'hisn' : 'adhkar'} size={20} />
                      <span className="global-result-body">
                        {result.kind === 'chapter' ? (
                          <strong>{fmtNum(lang, result.chapter.id ?? result.chapterIdx + 1)}. {chapterTitleOf(result.chapter)}</strong>
                        ) : (<>
                          <span className="global-result-snippet" lang="ar" dir="rtl">{textOf(result.item)}</span>
                          <small>{result.surface === 'adhkar'
                            ? tr(result.adhkarKind)
                            : `${tr('hisn')} · ${chapterTitleOf(result.chapter)}`}</small>
                        </>)}
                      </span>
                    </button>
                  ))}
                </>)}
                {globalSurahResults.length > 0 && (<>
                  <h3>{tr('surahs')}</h3>
                  {globalSurahResults.map((surah) => (
                    <button key={surah.n} className="listitem global-result" onClick={() => openGlobalAyah(surah.n, 1)}>
                      <Icon name="book" size={20} />
                      <span className="global-result-body">
                        <strong>{fmtNum(lang, surah.n)}. <span className="surah-name">{surah.name}</span></strong>
                        <small lang={lang === 'ar' ? 'en' : lang} dir={lang === 'ar' ? 'ltr' : contentDir}>{surahMeaningOf(surah)}</small>
                      </span>
                    </button>
                  ))}
                </>)}
                {(globalAyahReference || globalVerseShown.length > 0 || globalVerseState) && (<>
                  <h3>{tr('verseSearch')}</h3>
                  {globalAyahReference && (
                    <button className="listitem global-result"
                      onClick={() => openGlobalAyah(globalAyahReference.surah, globalAyahReference.ayah)}>
                      <Icon name="book" size={20} />
                      <span className="global-result-body">
                        <strong><span className="surah-name">{SURAHS[globalAyahReference.surah - 1]?.name}</span>
                          {' · '}{tr('verse')} {fmtNum(lang, globalAyahReference.ayah)}</strong>
                      </span>
                    </button>
                  )}
                  {globalVerseShown.length > 0 && attributionLine(searchMeta.g)}
                  {globalVerseShown.map((r) => (
                    <button key={`${r.surah}:${r.ayah}`} className="listitem global-result"
                      onClick={() => openGlobalAyah(r.surah, r.ayah)}>
                      <Icon name="book" size={20} />
                      <span className="global-result-body">
                        <strong><span className="surah-name">{cleanSurahName(r.surahName)}</span>
                          {' · '}{tr('verse')} {fmtNum(lang, r.ayah)}</strong>
                        <span className="global-result-snippet" dir="auto">
                          <HighlightedText text={r.text} query={globalVerseQueryUsed} />
                        </span>
                      </span>
                    </button>
                  ))}
                  {globalVerseTotal > globalVerseShown.length && globalVerseShown.length > 0 && (
                    <p className="notice">{fmtNum(lang, globalVerseTotal)} {tr('searchResults')}
                      {' · '}{tr('showingFirstResults').replace('{count}', fmtNum(lang, globalVerseShown.length))}</p>
                  )}
                  {globalVerseState === 'loading' && <LoadingState text={tr('loading')} kind="list" />}
                  {globalVerseState === 'error' && <p className="notice" role="alert">{tr('error')}</p>}
                </>)}
                {globalLocalLoading && <LoadingState text={tr('loading')} kind="list" />}
                {globalLocalError && (
                  <p className="notice" role="alert">{tr('error')}{' '}
                    <button type="button" className="back"
                      onClick={() => { ensureLazy('hisn', loadHisnData); ensureLazy('quran', loadQuranData); }}>
                      {tr('retry')}
                    </button>
                  </p>
                )}
                {!globalHasResults && !globalLocalLoading && !globalLocalError
                  && globalVerseState === '' && globalVerseQuery === globalQueryTrim && (
                    <Empty text={tr('noResults')} hint={tr('emptySearchHint')} />
                  )}
              </div>
            )}
          </section>
          {moreSearchLib.MORE_GROUPS.map((group) => (
            <section key={group.id} className="more-group" aria-labelledby={`more-group-${group.id}`}>
              <h2 id={`more-group-${group.id}`} className="more-group-title">{tr(group.labelKey)}</h2>
              <div className="grid more-grid">
                {group.items.map((id) => {
                  const item = moreItemById[id];
                  return item ? (
                    <button key={id} className="tile" onClick={() => openGlobalSection(id)}>
                      <Icon name={item.icon} size={28} /><span>{tr(item.label)}</span>
                    </button>
                  ) : null;
                })}
              </div>
            </section>
          ))}
        </section>)}
        {tab === 'adhan' && (<>
          {backToMore}
          <React.Suspense fallback={<section className="card"><LoadingState text={tr('loading')} kind="page" /></section>}>
            <AdhanSection
              tr={tr}
              enabled={store.adhan}
              onEnabledChange={(value) => setStore((st) => ({ ...st, adhan: value }))}
              selectedId={adhanLib.normalizeAdhanVoiceId(store.adhanVoice)}
              onSelect={selectAdhanVoice}
              previewId={adhanPreviewId}
              onPreview={toggleAdhanPreview}
              previewError={adhanPreviewError}
              onOpenNotifications={() => setTab('notifications')}
            />
          </React.Suspense>
        </>)}
        {tab === 'quran' && (lazyGate('quran') ?? (<section className="quran-page">
          {backToMore}
          <h2>{tr('quranWird')}</h2>
          {store.lastRead && (
            <section className="card resume-card">
              <div>
                <p className="resume-label">{tr('continueReading')}</p>
                <p className="resume-place">
                  <span className="surah-name">{SURAHS[store.lastRead.surah - 1]?.name}</span> · {tr('verse')} {fmtNum(lang, store.lastRead.ayah)}
                  {store.lastRead.page ? ` · ${tr('page')} ${fmtNum(lang, store.lastRead.page)}` : ''}
                  {store.lastRead.juz ? ` · ${tr('juz')} ${fmtNum(lang, store.lastRead.juz)}` : ''}
                </p>
                <p className="resume-meta">{tr('lastRead')}{store.lastRead.updatedAt ? ` · ${fmtSavedDate(lang, store.lastRead.updatedAt)}` : ''}</p>
              </div>
              <button className="primary" onClick={() => { setMushafPanel(null); openSurah(store.lastRead.surah, store.lastRead.ayah); }}>
                <Icon name="book" size={18} /> {tr('resume')}
              </button>
            </section>
          )}
          {mushafTools}
          {quranState === 'loading' && <LoadingState text={tr('loading')} kind="page" />}
          {quranState === 'error' && <p className="notice">{tr('error')}</p>}
          {surah === null ? null : (<>
            <button className="back" onClick={() => { surahReqRef.current += 1; setSurah(null); setMushafPanel('index'); }}>← {tr('mushafIndex')}</button>
            <h3><span className="surah-name">{SURAHS[surah - 1]?.name}</span> · <span lang={lang === 'ar' ? 'en' : lang} dir={lang === 'ar' ? 'ltr' : contentDir}>{surahMeaningOf(SURAHS[surah - 1])}</span></h3>
            <div className="row mushafbar">
              <button disabled={surah <= 1} onClick={() => openSurah(surah - 1)}>{tr('previousSurah')}</button>
              <button disabled={surah >= 114} onClick={() => openSurah(surah + 1)}>{tr('nextSurah')}</button>
            </div>
            <div className="row mushafbar">
              <label>{tr('goToAyah')}
                <input type="number" min="1" max={SURAHS[surah - 1]?.ayahs} value={targetAyah} dir="ltr"
                  onChange={(e) => setTargetAyah(Math.max(1, Math.min(Number(SURAHS[surah - 1]?.ayahs) || 1, Number(e.target.value) || 1)))} />
              </label>
              <button className="primary" onClick={() => { setPageTurn(groupOfAyah(targetAyah) > mushafGroup ? 'next' : groupOfAyah(targetAyah) < mushafGroup ? 'prev' : ''); setMushafGroup(groupOfAyah(targetAyah)); saveLastRead(surah, targetAyah); setTimeout(() => document.getElementById(`ayah-${targetAyah}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60); }}>{tr('goToAyah')}</button>
              <button aria-label={`${isBookmarked(surah, targetAyah) ? tr('removeBookmark') : tr('saveBookmark')} — ${tr('verse')} ${targetAyah}`} aria-pressed={isBookmarked(surah, targetAyah)} onClick={() => { const a = ayahs.find((x) => x.n === targetAyah); toggleBookmark({ surah, ayah: targetAyah, text: a?.text, page: a?.page, juz: a?.juz }); }}>
                <Icon name="bookmark" size={16} /> {isBookmarked(surah, targetAyah) ? '✓' : ''}
              </button>
            </div>
            {ayahs.length > 0 && <p className="notice">{tr('ayahTapHint')}</p>}
            <div className="card">
              <h3>{tr('syncedRecitation')}</h3>
              <div className="row syncbar">
                {syncedPicker()}
                {playingAyah === null ? (
                  <button className="primary" disabled={!ayahs.length} onClick={() => playAyah(targetAyah)}>
                    <Icon name="play" size={16} /> {tr('playFromHere')} · {tr('verse')} {fmtNum(lang, targetAyah)}
                  </button>
                ) : (<>
                  <button className="primary" onClick={() => {
                    if (syncPaused) { syncAudioRef.current?.play().catch(() => {}); setSyncPaused(false); }
                    else { syncAudioRef.current?.pause(); setSyncPaused(true); }
                  }}>{syncPaused ? tr('resume') : tr('pause')}</button>
                  <button onClick={stopSync}>{tr('stop')}</button>
                  <span>{tr('verse')} {fmtNum(lang, playingAyah)}</span>
                </>)}
              </div>
              <p className="notice">{tr('syncedNote')}</p>
              {hideOtherAyahsToggle()}
              <p className="notice">{tr('hideOtherAyahsHint')}</p>
            </div>
            <div className="card hifz-test-card">
              <div className="row spread">
                <h3>{tr('hifzTest')}</h3>
                <button className={hifzSession ? '' : 'primary'} aria-pressed={hifzSession} disabled={!ayahs.length}
                  onClick={() => { setHifzSession((v) => !v); setHifzRevealed(new Set()); closeAyahInsight(); }}>
                  {hifzSession ? tr('stop') : tr('hifzTest')}
                </button>
              </div>
              <p className="notice">{tr('hifzHint')}</p>
              <p className="notice" aria-live="polite">{tr('hifzProgress').replace('{known}', fmtNum(lang, hifzStats.known)).replace('{review}', fmtNum(lang, hifzStats.review))}</p>
              {hifzSession && (
                <div className="row syncbar">
                  <button onClick={() => setHifzRevealed(new Set(ayahs.slice(mushafGroup * MUSHAF_GROUP_SIZE, mushafGroup * MUSHAF_GROUP_SIZE + MUSHAF_GROUP_SIZE).map((a) => a.n)))}>{tr('hifzRevealAll')}</button>
                  <button onClick={() => setHifzRevealed(new Set())}>{tr('hifzHideAll')}</button>
                  {(hifzStats.known + hifzStats.review) > 0 && (
                    <button onClick={() => setStore((st) => ({ ...st, hifzMarks: hifzTestLib.clearHifzSurah(st.hifzMarks, surah) }))}>{tr('reset')}</button>
                  )}
                </div>
              )}
            </div>
            {ayahs.length > 0 && (() => {
              const totalGroups = Math.ceil(ayahs.length / MUSHAF_GROUP_SIZE);
              const g = Math.min(mushafGroup, totalGroups - 1);
              const start = g * MUSHAF_GROUP_SIZE + 1;
              const end = Math.min(ayahs.length, start + MUSHAF_GROUP_SIZE - 1);
              return (
                <div className="row mushafbar mushafnav">
                  <button disabled={g <= 0} onClick={() => goToGroup(g - 1)}>← {tr('previousAyahs')}</button>
                  <span aria-live="polite">{tr('ayahGroup')} {fmtNum(lang, g + 1)} / {fmtNum(lang, totalGroups)} · {tr('verse')} {fmtNum(lang, start)}–{fmtNum(lang, end)}</span>
                  <button disabled={g >= totalGroups - 1} onClick={() => goToGroup(g + 1)}>{tr('nextAyahs')} →</button>
                </div>
              );
            })()}
            <div className="mushaf-shell" style={{ filter: `brightness(${(store.quranBrightness ?? 100) / 100})` }}>
            {mushafDrag && Math.abs(mushafDrag.x) > 14 && (
              <div className={`mushaf-swipe-hint${mushafDrag.ready ? ' ready' : ''}`} aria-hidden="true">
                {mushafDrag.dir === 'next' ? `→ ${tr('nextAyahs')}` : `${tr('previousAyahs')} ←`}
              </div>
            )}
            <article key={`${surah}-${mushafGroup}`} id="mushaf-article" className={`mushaf mushaf-page mushaf-theme-${store.mushafTheme ?? 'madinah'}${pageTurn ? ` turn-${pageTurn}` : ''}${mushafDrag ? ' dragging' : ''}${pinchFont !== null ? ' pinching' : ''}`} lang="ar" dir="rtl"
              {...mushafSwipe}
              style={{
                fontSize: `${pinchFont ?? store.quranFont ?? 26}px`,
                ...(mushafDrag ? {
                  transform: `translateX(${mushafDrag.x}px) rotateY(${Math.max(-24, Math.min(24, -mushafDrag.x * 0.06))}deg)`,
                  transformOrigin: mushafDrag.x > 0 ? 'right center' : 'left center',
                } : {}),
              }}>
              <header className="surah-banner" aria-label={`${SURAHS[surah - 1]?.name} · ${tr('surahOrder')} ${fmtNum(lang, surah)} · ${fmtNum(lang, SURAHS[surah - 1]?.ayahs)} ${tr('ayahsCount')}`}>
                <span className="banner-medallion"><small>{tr('surahOrder')}</small><strong>{fmtNum(lang, surah)}</strong></span>
                <span className="banner-ornament" aria-hidden="true"><svg viewBox="0 0 40 40" width="30" height="30"><path d="M20 2 L24 14 L36 8 L28 18 L38 20 L28 22 L36 32 L24 26 L20 38 L16 26 L4 32 L12 22 L2 20 L12 18 L4 8 L16 14 Z" fill="none" stroke="currentColor" strokeWidth="1.6"/><circle cx="20" cy="20" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></span>
                <span className="banner-name surah-name">{SURAHS[surah - 1]?.name}</span>
                <span className="banner-ornament" aria-hidden="true"><svg viewBox="0 0 40 40" width="30" height="30"><path d="M20 2 L24 14 L36 8 L28 18 L38 20 L28 22 L36 32 L24 26 L20 38 L16 26 L4 32 L12 22 L2 20 L12 18 L4 8 L16 14 Z" fill="none" stroke="currentColor" strokeWidth="1.6"/><circle cx="20" cy="20" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></span>
                <span className="banner-medallion"><small>{tr('ayahsCount')}</small><strong>{fmtNum(lang, SURAHS[surah - 1]?.ayahs)}</strong></span>
              </header>
              {mushafGroup === 0 && surah !== 1 && surah !== 9 && ayahs[0] && !ayahs[0].text.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '').startsWith('بسم') && (
                <p className="mushaf-basmala">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</p>
              )}
              <div className="mushaf-text">
              {ayahs.slice(mushafGroup * MUSHAF_GROUP_SIZE, mushafGroup * MUSHAF_GROUP_SIZE + MUSHAF_GROUP_SIZE).map((a, i, group) => {
                // One Tab stop for the whole 15-ayah group (roving
                // tabindex); ArrowLeft/Right move in RTL reading order.
                const roving = group.some((x) => x.n === targetAyah) ? targetAyah : group[0]?.n;
                return (
                <span key={a.n} id={`ayah-${a.n}`} className={`mushaf-ayah${a.n === playingAyah ? ' playing' : a.n === targetAyah ? ' current' : ''}${isBookmarked(surah, a.n) ? ' bookmarked' : ''}${ayahMenuLib.isAyahDimmed({ enabled: store.hideOtherAyahs, playingAyah, ayah: a.n }) ? ' dimmed' : ''}${hifzHidden(a) ? ' hifz-hidden' : ''}${hifzSession && hifzTestLib.hifzMarkOf(store.hifzMarks, surah, a.n) ? ` hifz-${hifzTestLib.hifzMarkOf(store.hifzMarks, surah, a.n)}` : ''}`}
                  role="button" tabIndex={a.n === roving ? 0 : -1} lang="ar"
                  aria-label={hifzHidden(a) ? `${tr('verse')} ${a.n}: ${tr('hifzHidden')}` : `${tr('verse')} ${a.n}: ${a.text}${isBookmarked(surah, a.n) ? ` — ${tr('bookmarks')}` : ''}`}
                  onClick={() => (hifzHidden(a) ? revealAyah(a) : openAyahInsight(a))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (hifzHidden(a)) revealAyah(a); else openAyahInsight(a); return; }
                    const dest = e.key === 'ArrowLeft' ? group[i + 1]
                      : e.key === 'ArrowRight' ? group[i - 1]
                      : e.key === 'Home' ? group[0]
                      : e.key === 'End' ? group[group.length - 1] : null;
                    if (dest) { e.preventDefault(); document.getElementById(`ayah-${dest.n}`)?.focus(); }
                  }}>
                  {hifzHidden(a) ? (<>{hifzTestLib.ayahCue(a.text).cue && <span className="hifz-cue">{hifzTestLib.ayahCue(a.text).cue} </span>}<span className="hifz-rest" aria-hidden="true">{hifzTestLib.ayahCue(a.text).rest}</span></>) : a.text}{' '}
                </span>
                );
              })}
              </div>
              {ayahs.length > 0 && (
                <footer className="mushaf-footer">
                  <span>{tr('juz')} {fmtNum(lang, ayahs[mushafGroup * MUSHAF_GROUP_SIZE]?.juz ?? '—')}</span>
                  <span aria-hidden="true">۞</span>
                  <span>{tr('page')} {fmtNum(lang, ayahs[mushafGroup * MUSHAF_GROUP_SIZE]?.page ?? '—')}</span>
                </footer>
              )}
            </article>
            </div>
            {ayahInsight && ayahInsight.surah === surah && (
              <section id="ayah-menu" className="card ayah-insight ayah-menu" aria-live="polite"
                aria-label={`${tr('ayahMenu')} · ${SURAHS[surah - 1]?.name} · ${tr('verse')} ${ayahInsight.ayah}`}
                onKeyDown={(e) => { if (e.key === 'Escape') { closeAyahInsight(); document.getElementById(`ayah-${ayahInsight.ayah}`)?.focus(); } }}>
                <div className="row spread">
                  <h3>{tr('ayahMenu')} · <span className="surah-name">{SURAHS[surah - 1]?.name}</span> · {tr('verse')} {fmtNum(lang, ayahInsight.ayah)}</h3>
                  <button onClick={closeAyahInsight}>{tr('hide')}</button>
                </div>
                <p className="arabic" lang="ar" dir="rtl">{ayahInsight.text}</p>
                {(() => {
                  const a = ayahs.find((x) => x.n === ayahInsight.ayah) ?? { n: ayahInsight.ayah, text: ayahInsight.text };
                  const playAction = ayahMenuLib.ayahPlayAction({ playingAyah, syncPaused, ayah: a.n });
                  const marked = isBookmarked(surah, a.n);
                  return (<>
                    <div className="ayah-menu-actions">
                      <button className="primary" onClick={() => ayahMenuPlay(a)}>
                        <Icon name={playAction === 'pause' ? 'pause' : 'play'} size={16} />{' '}
                        {playAction === 'pause' ? tr('pause') : playAction === 'resume' ? tr('resume') : `${tr('playFromHere')} · ${tr('verse')} ${fmtNum(lang, a.n)}`}
                      </button>
                      <button aria-pressed={marked}
                        onClick={() => toggleBookmark({ surah, ayah: a.n, text: a.text, page: a.page, juz: a.juz })}>
                        <Icon name="bookmark" size={16} /> {marked ? tr('removeBookmark') : tr('saveBookmark')}{marked ? ' ✓' : ''}
                      </button>
                      <button onClick={() => copyAyah(a)}>{tr('copyAyah')}</button>
                      <button onClick={() => shareAyah(a)}><Icon name="share" size={16} /> {tr('shareAyah')}</button>
                      {hifzSession && hifzTestLib.HIFZ_MARKS.map((mark) => (
                        <button key={mark} aria-pressed={hifzTestLib.hifzMarkOf(store.hifzMarks, surah, a.n) === mark}
                          onClick={() => setStore((st) => ({ ...st, hifzMarks: hifzTestLib.toggleHifzMark(st.hifzMarks, surah, a.n, mark) }))}>
                          {mark === 'known' ? tr('hifzKnown') : tr('hifzReview')}{hifzTestLib.hifzMarkOf(store.hifzMarks, surah, a.n) === mark ? ' ✓' : ''}
                        </button>
                      ))}
                    </div>
                    {hideOtherAyahsToggle()}
                    {ayahMenuMsg && <p className="notice" role="status">{ayahMenuMsg}</p>}
                  </>);
                })()}
                {ayahInsight.status === 'loading' && <LoadingState text={tr('loading')} />}
                {ayahInsight.status === 'error' && (<>
                  <p className="notice" role="alert">{tr('error')}</p>
                  <button className="primary" onClick={() => openAyahInsight(ayahs.find((x) => x.n === ayahInsight.ayah))}>{tr('retry')}</button>
                </>)}
                {ayahInsight.data && (<>
                  <h4>{tr('tafsirMuyassar')}</h4>
                  {lang !== 'ar' && <p className="notice">{tr('tafsirArabicOnly')}</p>}
                  <p className="insight-tafsir" lang="ar" dir="rtl">{ayahInsight.data.tafsir}</p>
                  <p className="source">{tr('insightSource').replace('{edition}', `AlQuran Cloud — ${ayahInsight.data.tafsirEditionName ? `${ayahInsight.data.tafsirEditionName} (${ayahInsight.data.tafsirEdition})` : ayahInsight.data.tafsirEdition}`)}</p>
                  <h4>{tr('meaningTranslation')}</h4>
                  {lang === 'ar' ? <p className="notice">{tr('translationArabicOriginal')}</p>
                    : ayahInsight.data.translationAvailable ? (<>
                      <p className="translation" dir={dirOf(lang)}>{ayahInsight.data.translation}</p>
                      {ayahInsight.data.translationFootnotes && <p className="source translation-footnotes" dir={dirOf(lang)}>{ayahInsight.data.translationFootnotes}</p>}
                      <p className="source">{tr('insightSource').replace('{edition}', `QuranEnc.com — ${ayahInsight.data.translationEditionName} · ${ayahInsight.data.translationPublisher} · v${ayahInsight.data.translationVersion}`)}</p>
                    </>)
                    : <p className="notice">{tr('translationUnavailable')}</p>}
                </>)}
              </section>
            )}
            {ayahs.slice(mushafGroup * MUSHAF_GROUP_SIZE, mushafGroup * MUSHAF_GROUP_SIZE + MUSHAF_GROUP_SIZE).some((a) => a.translation) && (<>
              {attributionLine(translationMeta)}
              {ayahs.slice(mushafGroup * MUSHAF_GROUP_SIZE, mushafGroup * MUSHAF_GROUP_SIZE + MUSHAF_GROUP_SIZE).map((a) => a.translation && (
              <div key={a.n}>
                <p className={`translation${ayahMenuLib.isAyahDimmed({ enabled: store.hideOtherAyahs, playingAyah, ayah: a.n }) ? ' dimmed' : ''}${hifzHidden(a) ? ' hifz-hidden' : ''}`} dir={dirOf(lang)} aria-hidden={hifzHidden(a) || undefined}><strong>{fmtNum(lang, a.n)}.</strong> {a.translation}</p>
                {a.translationFootnotes && <p className={`source translation-footnotes${hifzHidden(a) ? ' hifz-hidden' : ''}`} dir={dirOf(lang)} aria-hidden={hifzHidden(a) || undefined}>{a.translationFootnotes}</p>}
              </div>
              ))}
            </>)}
            {ayahs.length > MUSHAF_GROUP_SIZE && (() => {
              const totalGroups = Math.ceil(ayahs.length / MUSHAF_GROUP_SIZE);
              const g = Math.min(mushafGroup, totalGroups - 1);
              const start = g * MUSHAF_GROUP_SIZE + 1;
              const end = Math.min(ayahs.length, start + MUSHAF_GROUP_SIZE - 1);
              return (
                <div className="row mushafbar mushafnav">
                  <button disabled={g <= 0} onClick={() => goToGroup(g - 1)}>← {tr('previousAyahs')}</button>
                  <span aria-live="polite">{tr('ayahGroup')} {fmtNum(lang, g + 1)} / {fmtNum(lang, totalGroups)} · {tr('verse')} {fmtNum(lang, start)}–{fmtNum(lang, end)}</span>
                  <button disabled={g >= totalGroups - 1} onClick={() => goToGroup(g + 1)}>{tr('nextAyahs')} →</button>
                </div>
              );
            })()}
          </>)}
        </section>))}
        {tab === 'khatmah' && (<section className="card">
          {backToMore}
          <h2>{tr('khatmahPlan')}</h2>
          <KhatmahCard tr={tr} lang={lang} plan={store.khatmah}
            lastReadPage={store.lastRead?.page ?? null}
            onCreate={createKhatmah} onLog={logKhatmah} onUndo={undoKhatmah}
            onExtend={(d) => setStore((s) => ({ ...s, khatmah: khatmahLib.extendPlan(s.khatmah, d) }))}
            onDelete={() => setStore((s) => ({ ...s, khatmah: null }))}
            onOpenPage={openKhatmahPage} />
        </section>)}
        {tab === 'family' && (<section className="card">
          {backToMore}
          <h2>{tr('familyKhatmah')}</h2>
          <FamilyKhatmahCard tr={tr} lang={lang} families={store.familyKhatmahs}
            onChange={(familyKhatmahs) => setStore((s) => ({ ...s, familyKhatmahs }))}
            onOpenJuz={openFamilyJuz} />
        </section>)}
        {tab === 'tracker' && (
        <SectionErrorBoundary fb={(retry) => (
          <section className="card">
            <p className="notice" role="alert">{tr('error')}</p>
            <button onClick={retry}>{tr('retry')}</button>
          </section>
        )}>
        <section className="card">
          {backToMore}
          <h2>{tr('prayerTracker')}</h2>
          <div className="tracker-datenav">
            <button aria-label={tr('previousDay')} title={tr('previousDay')} onClick={() => setTrackerDate(prayerTrackerLib.addDaysKey(trackerDate, -1))}>‹</button>
            <span className="tracker-date">
              <strong>{trackerDate === todayKey() ? tr('today') : fmtSavedDate(lang, trackerDateObj.getTime())}</strong>
              <span>{hijriDate(lang, trackerDateObj)}</span>
            </span>
            <button aria-label={tr('nextDay')} title={tr('nextDay')} disabled={trackerDate >= todayKey()} onClick={() => setTrackerDate(prayerTrackerLib.addDaysKey(trackerDate, 1))}>›</button>
            {trackerDate !== todayKey() && <button onClick={() => setTrackerDate(todayKey())}>{tr('today')}</button>}
          </div>
          <p className="tracker-summary">
            <span dir="ltr">{fmtNum(lang, trackerSummary.done)} / {fmtNum(lang, trackerSummary.due)}</span>
            {' · '}{tr('last30Days')}: {trackerStats30.percent === null ? '—' : `${fmtNum(lang, trackerStats30.percent)}%`}
            {trackerStats30.marked > 0 && <span dir="ltr"> ({fmtNum(lang, trackerStats30.done)}/{fmtNum(lang, trackerStats30.marked)})</span>}
          </p>
          {FIVE_PRAYERS.map((k) => {
            const status = prayerTracker.days[trackerDate]?.[k];
            return (
              <div key={k} className="tracker-prayer">
                <div className="row spread">
                  <strong>{tr(k)}</strong>
                  <span className="nowrap" dir="ltr">{fmtTime(lang, trackerTimes[k], store.tz)}</span>
                </div>
                <div className="tracker-statuses" role="group" aria-label={tr(k)}>
                  {[['prayed', 'statusPrayed', '✓'], ['late', 'statusLate', '◐'], ['missed', 'statusMissed', '✕'], ['qada', 'statusQada', '↩'], ['excused', 'statusExcused', '—']].map(([value, label, mark]) => (
                    <button key={value} type="button" aria-pressed={status === value}
                      className={'tracker-status' + (status === value ? ` active ${value}` : '')}
                      onClick={() => setPrayerMark(trackerDate, k, status === value ? null : value)}>
                      <span aria-hidden="true">{mark}</span> {tr(label)}
                    </button>
                  ))}
                  {status && (
                    <button type="button" className="tracker-clear" aria-label={tr('clearMark')} title={tr('clearMark')}
                      onClick={() => setPrayerMark(trackerDate, k, null)}>×</button>
                  )}
                </div>
              </div>
            );
          })}
          <h3>{tr('qadaTitle')}: <span dir="ltr">{fmtNum(lang, trackerBalances.total)}</span></h3>
          {FIVE_PRAYERS.map((k) => (
            <div key={k} className="tracker-qada-row">
              <span className="tracker-qada-name">{tr(k)}</span>
              <span className="tracker-qada-balance">{tr('qadaBalance')}: <strong dir="ltr">{fmtNum(lang, trackerBalances.balances[k])}</strong></span>
              <label className="tracker-qada-base">
                <span>{tr('qadaStarting')}</span>
                <input type="number" inputMode="numeric" min="0" max="100000" dir="ltr"
                  value={prayerTracker.qadaBase[k]}
                  aria-label={`${tr('qadaStarting')} — ${tr(k)}`}
                  onChange={(e) => setQadaField('qadaBase', k, e.target.value)} />
              </label>
              <span className="tracker-qada-actions">
                <button disabled={trackerBalances.balances[k] <= 0}
                  onClick={() => setQadaField('qadaDone', k, prayerTracker.qadaDone[k] + 1)}>✓ {tr('qadaMadeUp')}</button>
                {prayerTracker.qadaDone[k] > 0 && (
                  <button aria-label={`${tr('qadaMadeUp')} −1`} title={`${tr('qadaMadeUp')} −1`}
                    onClick={() => setQadaField('qadaDone', k, prayerTracker.qadaDone[k] - 1)}>↩</button>
                )}
              </span>
            </div>
          ))}
          <p className="notice">{tr('trackerNote')}</p>
        </section>
        </SectionErrorBoundary>)}
        {tab === 'ramadan' && ramadanInfo && (<section className="ramadan-page">
          {backToMore}
          <h2 className="ramadan-title"><Icon name="moon" size={26} /> {tr('ramadanCalendar')}</h2>

          <section className="card ramadan-home" aria-label={tr('ramadanCountdown')}>
            <h2>{tr('ramadanCountdown')}</h2>
            {ramadanInfo.inRamadan ? (
              <>
                <p className="ramadan-big">{tr('ramadanTodayDay').replace('{day}', fmtNum(lang, ramadanInfo.dayOfRamadan))}</p>
                <p className="ramadan-meta">
                  {tr('imsak')}: <strong className="nowrap" dir="ltr">{fmtTime(lang, times.fajr ? new Date(times.fajr.getTime() - imsakMinutes * 60000) : null, store.tz)}</strong>
                  {' · '}{tr('fajr')}: <strong className="nowrap" dir="ltr">{fmtTime(lang, times.fajr, store.tz)}</strong>
                  {' · '}{tr('iftar')}: <strong className="nowrap" dir="ltr">{fmtTime(lang, times.maghrib, store.tz)}</strong>
                </p>
                <p className="ramadan-meta">{tr('ramadanDaysLeft')}: {fmtNum(lang, ramadanInfo.daysLeft)} {tr('days')}</p>
              </>
            ) : (
              <>
                <p className="ramadan-big">{fmtNum(lang, ramadanInfo.daysUntil)} {tr('days')}</p>
                <p className="ramadan-meta">{tr('daysUntilRamadan')}</p>
              </>
            )}
            <div className="ramadan-stats">
              <span>{tr('ramadanStartsOn')}: {fmtGregorianKey(lang, ramadanInfo.start)}</span>
              <span>{tr('eidAlFitrOn')}: {fmtGregorianKey(lang, ramadanInfo.eid)}</span>
              <span>{tr('ramadanLength')}: {fmtNum(lang, ramadanInfo.length)} {tr('days')}</span>
              <span>{cityDisplay} · {methodName}</span>
            </div>
            {ramadanShareButton}
            <p className="notice">{tr('hijriCalendarNote')}</p>
          </section>

          <section className="card" aria-label={tr('hijriCalendar')}>
            <h2>{tr('hijriCalendar')}</h2>
            <div className="tracker-datenav">
              <button aria-label={tr('previousMonth')} title={tr('previousMonth')}
                onClick={() => { const m = ramadanLib.shiftHijriMonth(calendarMonth.year, calendarMonth.month, -1); setCalendarMonth(m); const start = ramadanLib.hijriMonthStart(m.year, m.month, ramadanTodayKey); if (start) setCalendarDate(start); }}>‹</button>
              <span className="tracker-date">
                <strong>{hijriMonthTitle(lang, calendarMonth.year, calendarMonth.month, ramadanTodayKey)}</strong>
                <span>{calendar.start ? `${fmtGregorianKey(lang, calendar.start)} — ${fmtGregorianKey(lang, calendar.days[calendar.days.length - 1]?.dateKey)}` : ''}</span>
              </span>
              <button aria-label={tr('nextMonth')} title={tr('nextMonth')}
                onClick={() => { const m = ramadanLib.shiftHijriMonth(calendarMonth.year, calendarMonth.month, 1); setCalendarMonth(m); const start = ramadanLib.hijriMonthStart(m.year, m.month, ramadanTodayKey); if (start) setCalendarDate(start); }}>›</button>
              <button onClick={goCalendarToday}>{tr('calendarToday')}</button>
            </div>
            <div className="hijri-grid" aria-label={hijriMonthTitle(lang, calendarMonth.year, calendarMonth.month, ramadanTodayKey)}>
              {weekdayNames(lang).map((name, i) => (
                <span key={i} className="hijri-weekday" aria-hidden="true">{name}</span>
              ))}
              {calendar.start && Array.from(
                { length: ramadanLib.dateKeyToUTCNoon(calendar.start).getUTCDay() },
                (_, i) => <span key={`blank-${i}`} className="hijri-blank" aria-hidden="true" />,
              )}
              {calendar.days.map((day) => {
                const event = ramadanLib.eventForHijri(calendarMonth.month, day.hijriDay);
                const status = fastingTracker.days[day.dateKey];
                const greg = ramadanLib.parseDateKey(day.dateKey);
                return (
                  <button key={day.dateKey} type="button"
                    aria-pressed={calendarDate === day.dateKey}
                    aria-current={day.dateKey === ramadanTodayKey ? 'date' : undefined}
                    aria-label={`${fmtNum(lang, day.hijriDay)} · ${fmtGregorianKey(lang, day.dateKey)}${event ? ` · ${tr(event)}` : ''}${status ? ` · ${tr(status === 'fasted' ? 'fasted' : status === 'missed' ? 'fastMissed' : 'fastExcused')}` : ''}`}
                    className={'hijri-day'
                      + (day.dateKey === ramadanTodayKey ? ' today' : '')
                      + (calendarDate === day.dateKey ? ' selected' : '')
                      + (event ? ' event' : '')
                      + (status ? ` fast-${status}` : '')}
                    onClick={() => setCalendarDate(day.dateKey)}>
                    <strong>{fmtNum(lang, day.hijriDay)}</strong>
                    <small>{fmtNum(lang, greg.d)}/{fmtNum(lang, greg.m)}</small>
                    {event && <span className="hijri-event-dot" aria-hidden="true">✦</span>}
                    {status && <span className="hijri-fast-mark" aria-hidden="true">{status === 'fasted' ? '✓' : status === 'missed' ? '✕' : '—'}</span>}
                  </button>
                );
              })}
            </div>
            {calendar.days.some((day) => ramadanLib.eventForHijri(calendarMonth.month, day.hijriDay)) && (
              <ul className="hijri-events">
                {calendar.days
                  .filter((day) => ramadanLib.eventForHijri(calendarMonth.month, day.hijriDay))
                  .map((day) => (
                    <li key={day.dateKey}>
                      ✦ {tr(ramadanLib.eventForHijri(calendarMonth.month, day.hijriDay))}
                      {' · '}{fmtNum(lang, day.hijriDay)} · {fmtGregorianKey(lang, day.dateKey)}
                    </li>
                  ))}
              </ul>
            )}
            <p className="notice">{tr('hijriCalendarNote')}</p>
          </section>

          <section className="card" aria-label={tr('fastingTracker')}>
            <h2>{tr('fastingTracker')}</h2>
            <p className="tracker-summary">
              {tr('selectedDay')}: {fmtGregorianKey(lang, calendarDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              {(() => {
                const h = ramadanLib.hijriParts(calendarDate);
                const event = h ? ramadanLib.eventForHijri(h.month, h.day) : null;
                return h ? <> · {tr('hijriDateLabel')}: {fmtNum(lang, h.day)} {hijriMonthTitle(lang, h.year, h.month, calendarDate)}{event ? ` · ✦ ${tr(event)}` : ''}</> : null;
              })()}
            </p>
            <div className="tracker-statuses" role="group" aria-label={tr('fastingTracker')}>
              {[['fasted', 'fasted', '✓'], ['missed', 'fastMissed', '✕'], ['excused', 'fastExcused', '—']].map(([value, label, mark]) => {
                const active = fastingTracker.days[calendarDate] === value;
                return (
                  <button key={value} type="button" aria-pressed={active}
                    disabled={calendarDate > ramadanTodayKey}
                    className={'tracker-status' + (active ? ` active ${value === 'fasted' ? 'prayed' : value}` : '')}
                    onClick={() => setFastMark(calendarDate, active ? null : value)}>
                    <span aria-hidden="true">{mark}</span> {tr(label)}
                  </button>
                );
              })}
              {fastingTracker.days[calendarDate] && (
                <button type="button" className="tracker-clear" aria-label={tr('clearMark')} title={tr('clearMark')}
                  onClick={() => setFastMark(calendarDate, null)}>×</button>
              )}
            </div>
            <p className="tracker-summary">
              {tr('fastingSummary')}: {tr('fasted')} {fmtNum(lang, fastingSummary.fasted)}
              {' · '}{tr('fastMissed')} {fmtNum(lang, fastingSummary.missed)}
              {' · '}{tr('fastExcused')} {fmtNum(lang, fastingSummary.excused)}
              {' · '}{tr('qadaBalance')}: {fmtNum(lang, fastingSummary.qadaBalance)}
            </p>
            <div className="tracker-qada-row">
              <span className="tracker-qada-balance">{tr('qadaBalance')}: <strong dir="ltr">{fmtNum(lang, fastingSummary.qadaBalance)}</strong></span>
              <label className="tracker-qada-base">
                <span>{tr('qadaStarting')}</span>
                <input type="number" inputMode="numeric" min="0" max="100000" dir="ltr"
                  value={fastingTracker.qadaBase}
                  aria-label={`${tr('qadaStarting')} — ${tr('fastingTracker')}`}
                  onChange={(e) => setFastingQada('qadaBase', e.target.value)} />
              </label>
              <span className="tracker-qada-actions">
                <button disabled={fastingSummary.qadaBalance <= 0}
                  onClick={() => setFastingQada('qadaDone', fastingTracker.qadaDone + 1)}>✓ {tr('qadaMadeUp')}</button>
                {fastingTracker.qadaDone > 0 && (
                  <button aria-label={`${tr('qadaMadeUp')} −1`} title={`${tr('qadaMadeUp')} −1`}
                    onClick={() => setFastingQada('qadaDone', fastingTracker.qadaDone - 1)}>↩</button>
                )}
              </span>
            </div>
            <p className="notice">{tr('fastingQadaNote')}</p>
          </section>

          <section className="card" aria-label={tr('imsakia')}>
            <h2>{tr('imsakia')} · {fmtNum(lang, ramadanInfo.year)}</h2>
            <div className="row spread imsak-offset">
              <span>{tr('imsakOffset')}</span>
              <span className="imsak-offset-btns" role="group" aria-label={tr('imsakOffset')}>
                {ramadanLib.IMSAK_MINUTES.map((minutes) => (
                  <button key={minutes} type="button" aria-pressed={imsakMinutes === minutes}
                    className={imsakMinutes === minutes ? 'primary' : 'back'}
                    onClick={() => setStore((st) => ({ ...st, imsakMinutes: minutes }))}>
                    {fmtNum(lang, minutes)} {tr('minutes')}
                  </button>
                ))}
              </span>
            </div>
            <div className="imsakia-wrap">
              <table className="imsakia">
                <thead>
                  <tr>
                    <th>{tr('hijriDateLabel')}</th>
                    <th>{tr('gregorianDate')}</th>
                    <th>{tr('imsak')}</th>
                    <th>{tr('fajr')}</th>
                    <th>{tr('sunrise')}</th>
                    <th>{tr('dhuhr')}</th>
                    <th>{tr('asr')}</th>
                    <th>{tr('maghrib')} · {tr('iftar')}</th>
                    <th>{tr('isha')}</th>
                  </tr>
                </thead>
                <tbody>
                  {imsakiaRows.map((row) => (
                    <tr key={row.dateKey} className={row.dateKey === ramadanTodayKey ? 'today' : ''}>
                      <td>{fmtNum(lang, row.hijriDay)}{fastingTracker.days[row.dateKey] ? ` ${fastingTracker.days[row.dateKey] === 'fasted' ? '✓' : fastingTracker.days[row.dateKey] === 'missed' ? '✕' : '—'}` : ''}</td>
                      <td>{fmtGregorianKey(lang, row.dateKey, { weekday: 'short', day: 'numeric', month: 'short' })}</td>
                      <td dir="ltr">{fmtTime(lang, row.imsak, store.tz)}</td>
                      <td dir="ltr">{fmtTime(lang, row.times.fajr, store.tz)}</td>
                      <td dir="ltr">{fmtTime(lang, row.times.sunrise, store.tz)}</td>
                      <td dir="ltr">{fmtTime(lang, row.times.dhuhr, store.tz)}</td>
                      <td dir="ltr">{fmtTime(lang, row.times.asr, store.tz)}</td>
                      <td dir="ltr">{fmtTime(lang, row.times.maghrib, store.tz)}</td>
                      <td dir="ltr">{fmtTime(lang, row.times.isha, store.tz)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="notice">{tr('imsakiaNote')}</p>
          </section>
        </section>)}
        {tab === 'audio' && (lazyGate('quran') ?? (<section className="audio-page">
          {backToMore}
          <h2>{tr('audioLibrary')}</h2>
          <h3>{tr('reciters')} ({fmtNum(lang, RECITERS.length)})</h3>
          <React.Suspense fallback={null}><ReciterPicker
            items={RECITERS.map((r, i) => ({ value: i, reciter: r }))}
            value={reciterIdx} onChange={(v) => { setReciterIdx(Number(v)); setVariantKey(''); }}
            nameOf={reciterNameOf} fieldsOf={reciterFieldsOf(reciterNameOf)}
            query={reciterQuery} setQuery={setReciterQuery} labels={reciterPickerLabels}
            vs={RECITERS[reciterIdx]?.variants} vk={variantKey} onVk={setVariantKey} lang={lang} /></React.Suspense>
          <div className="row">
            <select value={audioSurah} onChange={(e) => setAudioSurah(Number(e.target.value))} aria-label={tr('surahs')}>
              {SURAHS.map((s) => <option key={s.n} value={s.n}>{fmtNum(lang, s.n)}. {s.name}{lang !== 'ar' && surahMeaningOf(s) ? ` — ${surahMeaningOf(s)}` : ''}</option>)}
            </select>
            <button className="primary" onClick={() => startLibrary(reciterIdx, audioSurah)}>
              <Icon name="play" size={16} /> {tr('listen')}
            </button>
            {recShare(reciterIdx, audioSurah, variantKey)}
          </div>
          {libraryError && <p className="notice" role="alert">{tr('error')}</p>}
          <div className="card">
            <h3>{tr('bahtimi')}</h3>
            <p lang={contentLocale?.bahtimi?.note ? lang : 'ar'} dir={contentLocale?.bahtimi?.note ? contentDir : 'rtl'}>{contentLocale?.bahtimi?.note || pick(BAHTIMI, ['note'], '')}</p>
            {asArray(BAHTIMI.links).map((l, i) => <p key={i}><a href={l.url} target="_blank" rel="noreferrer">{contentLocale?.bahtimi?.links?.[i] || l.title}</a></p>)}
          </div>
        </section>))}
        {tab === 'lectures' && (<>
          {backToMore}
          <React.Suspense fallback={<section className="card"><p className="notice">{tr('loading')}</p></section>}>
            <LecturesSection lang={lang} tr={tr} fmtNum={fmtNum}
              nowId={libraryNow?.lecture?.id ?? null} paused={libraryPaused}
              onPlay={startLecture} onToggle={toggleLibrary} />
          </React.Suspense>
          {libraryError && libraryNow?.lecture && <p className="notice" role="alert">{tr('error')}</p>}
        </>)}
        {tab === 'todos' && (<section className="card">
          {backToMore}
          <h2>{tr('todos')}</h2>
          <p>{fmtNum(lang, (store.todos ?? []).filter((t) => !t.done).length)} {tr('tasksLeft')}</p>
          <div className="reminderform">
            <input type="text" value={todoForm.text} maxLength={200} placeholder={tr('taskPlaceholder')}
              aria-label={tr('todos')} onChange={(e) => setTodoForm({ ...todoForm, text: e.target.value })} />
            <label className="row spread">{tr('dueDate')}
              <input type="date" value={todoForm.date} onChange={(e) => setTodoForm({ ...todoForm, date: e.target.value })} aria-label={tr('dueDate')} />
            </label>
            <label className="row spread">{tr('dueTime')}
              <input type="time" value={todoForm.time} onChange={(e) => setTodoForm({ ...todoForm, time: e.target.value })} aria-label={tr('dueTime')} />
            </label>
            <label className="row spread">{tr('priority')}
              <select value={todoForm.priority} onChange={(e) => setTodoForm({ ...todoForm, priority: e.target.value })} aria-label={tr('priority')}>
                <option value="high">{tr('priorityHigh')}</option>
                <option value="normal">{tr('priorityNormal')}</option>
                <option value="low">{tr('priorityLow')}</option>
              </select>
            </label>
            <label className="row spread">{tr('repeat')}
              <select value={todoForm.repeat} onChange={(e) => setTodoForm({ ...todoForm, repeat: e.target.value })} aria-label={tr('repeat')}>
                <option value="once">{tr('repeatOnce')}</option>
                <option value="daily">{tr('repeatDaily')}</option>
                <option value="weekly">{tr('repeatWeekly')}</option>
                <option value="monthly">{tr('repeatMonthly')}</option>
              </select>
            </label>
            <label className="row"><input type="checkbox" checked={todoForm.remind} onChange={(e) => setTodoForm({ ...todoForm, remind: e.target.checked })} /> {tr('remindMe')}</label>
            <button className="primary" disabled={!todoForm.text.trim() || !todoForm.date}
              onClick={async () => {
                if (todoForm.remind) await ensureNotifPermission();
                setStore((s) => ({ ...s, todos: [...(s.todos ?? []), { id: `t${Date.now()}`, text: todoForm.text.trim(), date: todoForm.date, time: todoForm.time || '09:00', priority: todoForm.priority, repeat: todoForm.repeat, anchorDay: todoForm.repeat === 'monthly' ? Number(todoForm.date.slice(8, 10)) : undefined, remind: todoForm.remind, done: false, createdAt: Date.now() }] }));
                setTodoForm({ ...todoForm, text: '' });
              }}>{tr('addTask')}</button>
          </div>
          <div className="segmented todo-filter">
            {[['all', 'filterAll'], ['active', 'filterActive'], ['done', 'filterDone']].map(([id, label]) => (
              <button key={id} className={todoFilter === id ? 'active' : ''} aria-pressed={todoFilter === id} onClick={() => setTodoFilter(id)}>{tr(label)}</button>
            ))}
          </div>
          {(() => {
            const rank = { high: 0, normal: 1, low: 2 };
            const rows = [...(store.todos ?? [])]
              .filter((t) => todoFilter === 'all' || (todoFilter === 'done' ? t.done : !t.done))
              .sort((a, b) => (a.done - b.done) || `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`) || (rank[a.priority] ?? 1) - (rank[b.priority] ?? 1));
            if (!rows.length) return <Empty text={tr('noTasks')} />;
            return rows.map((t) => {
              const overdue = !t.done && new Date(`${t.date}T${t.time || '09:00'}:00`) < now;
              return (
                <div key={t.id} className={overdue ? 'row spread reminderrow overdue' : 'row spread reminderrow'}>
                  <label className="row">
                    <input type="checkbox" checked={!!t.done} aria-label={t.text}
                      onChange={(e) => toggleTodo(t, e.target.checked)} />
                    <span className={t.done ? 'taskdone' : ''}>
                      {t.text} · <span dir="ltr">{t.date} {t.time}</span> · {tr(t.priority === 'high' ? 'priorityHigh' : t.priority === 'low' ? 'priorityLow' : 'priorityNormal')}
                      {' · '}{t.repeat && t.repeat !== 'once' ? '🔁 ' : ''}{tr(t.repeat === 'daily' ? 'repeatDaily' : t.repeat === 'weekly' ? 'repeatWeekly' : t.repeat === 'monthly' ? 'repeatMonthly' : 'repeatOnce')}
                      {overdue ? ` · ${tr('overdue')}` : ''}{t.remind && !t.done ? ' 🔔' : ''}
                    </span>
                  </label>
                  <button aria-label={`${tr('deleteTask')}: ${t.text}`}
                    onClick={() => setStore((s) => ({ ...s, todos: s.todos.filter((x) => x.id !== t.id) }))}>{tr('deleteTask')}</button>
                </div>
              );
            });
          })()}
          {(store.todos ?? []).some((t) => t.done) && (
            <button onClick={() => setStore((s) => ({ ...s, todos: s.todos.filter((t) => !t.done) }))}>{tr('clearDone')}</button>
          )}
          <p className="notice">{tr(nativeNotif ? 'nativeNotifLimits' : 'notifLimits')}</p>
        </section>)}
        {tab === 'tasbih' && (lazyGate('content') ?? (<section className="card center tasbih-screen tap-count"
          onClick={(e) => { if (hapticsLib.shouldCountTap(e)) bumpTasbih(); }}>
          <p className="sr-only" role="status" aria-live="polite">{countAnnounce}</p>
          <h2>{tr('tasbih')}</h2>
          <select aria-label={tr('tasbih')} value={tasbihIdx} onChange={(e) => setStore((s) => ({ ...s, tasbih: { ...s.tasbih, idx: Number(e.target.value) } }))}>
            {tasbihAll.map((x, i) => <option key={`${i}-${x}`} value={i}>{x}{i < TASBIH_LIST.length && contentLocale?.tasbih?.[i] ? ` — ${contentLocale.tasbih[i]}` : ''}</option>)}
          </select>
          {!tasbihIsCustom && contentLocale?.tasbih?.[tasbihIdx] && <p className="notice" lang={lang} dir={contentDir}>{contentLocale.tasbih[tasbihIdx]}</p>}
          <div className="row dhikrform">
            <input type="text" value={newDhikr} maxLength={120} placeholder={tr('dhikrPlaceholder')} aria-label={tr('dhikrPlaceholder')}
              onChange={(e) => setNewDhikr(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') addDhikr(); }} />
            <button className="primary" onClick={addDhikr} disabled={!newDhikr.trim()}>{tr('addDhikr')}</button>
          </div>
          {tasbihIsCustom && (
            <div className="row center">
              <button onClick={deleteDhikr}>{tr('deleteDhikr')}</button>
            </div>
          )}
          <button className="tasbihbtn" onClick={bumpTasbih}
            aria-label={`${tr('tapToCount')}: ${tr('countProgress').replace('{count}', fmtNum(lang, tasbihCount)).replace('{target}', fmtNum(lang, tasbihTarget))}`}>
            <span dir="ltr">{fmtNum(lang, tasbihCount)} / {fmtNum(lang, tasbihTarget)}</span>
          </button>
          {feedbackLib.isExactCompletion(tasbihCount, tasbihTarget) && <CompletionNote text={tr('completed')} />}
          <p>{tr('tapAnywhereToCount')} · {tr('total')}: {fmtNum(lang, tasbih.total)}</p>
          <div className="row center">
            {[33, 99, 100].map((n) => <button key={n} className={tasbihTarget === n ? 'primary' : ''} onClick={() => setStore((s) => ({ ...s, tasbih: { ...s.tasbih, targets: { ...s.tasbih.targets, [tasbihName]: n } } }))}>{fmtNum(lang, n)}</button>)}
            <button id="tasbih-reset" aria-expanded={confirmReset} onClick={() => setConfirmReset(true)}>{tr('reset')}</button>
          </div>
          {confirmReset && (
            <div className="row center" role="alertdialog" aria-label={tr('confirmReset')}
              onKeyDown={(e) => { if (e.key === 'Escape') { setConfirmReset(false); setTimeout(() => document.getElementById('tasbih-reset')?.focus(), 0); } }}>
              <span>{tr('confirmReset')}</span>
              <button className="primary" onClick={() => { setStore((s) => ({ ...s, tasbih: { ...s.tasbih, counts: { ...s.tasbih.counts, [tasbihName]: 0 } } })); setConfirmReset(false); setTimeout(() => document.getElementById('tasbih-reset')?.focus(), 0); }}>{tr('reset')}</button>
              <button autoFocus onClick={() => { setConfirmReset(false); setTimeout(() => document.getElementById('tasbih-reset')?.focus(), 0); }}>{tr('cancel')}</button>
            </div>
          )}
        </section>))}
        {tab === 'qibla' && (<section className="card center">
          {backToMore}
          <h2>{tr('qibla')}</h2>
          <div className="compassdial" role="img"
            aria-label={`${tr('qibla')} ${Math.round(qiblaBearing)}°${qiblaHeading !== null ? ` · ${qiblaGuidanceText(qiblaVoiceLib.turnGuidance(qiblaBearing, qiblaHeading))}` : ''}`}
            style={qiblaHeading !== null ? { transform: `rotate(${-qiblaHeading}deg)` } : undefined}>
            <span className="dir n">N</span><span className="dir e">E</span><span className="dir s">S</span><span className="dir w">W</span>
            <div className="compass" style={{ transform: `rotate(${qiblaBearing}deg)` }}>↑</div>
          </div>
          <p><span dir="ltr">{fmtNum(lang, Math.round(qiblaBearing))}°</span> · {cityDisplay}</p>
          <p className="notice">{tr('qiblaHint')}</p>
          <div className="qibla-voice">
            <h3>{tr('qiblaSpoken')}</h3>
            <div className="row center qibla-voice-actions">
              <button type="button" disabled={!qiblaVoiceAvailable} onClick={speakQiblaDirection}>{tr('qiblaSpeakDirection')}</button>
              <button type="button" className={qiblaGuidanceOn ? 'primary' : ''} aria-pressed={qiblaGuidanceOn}
                disabled={!qiblaVoiceAvailable && !qiblaGuidanceOn}
                onClick={() => (qiblaGuidanceOn ? stopQiblaGuidance() : startQiblaGuidance())}>
                {qiblaGuidanceOn ? tr('qiblaStopGuidance') : tr('qiblaStartGuidance')}
              </button>
            </div>
            <p className="qibla-guidance" aria-live="polite">
              {qiblaGuidanceOn && qiblaHeading !== null
                ? qiblaGuidanceText(qiblaVoiceLib.turnGuidance(qiblaBearing, qiblaHeading))
                : qiblaCompassMissing ? tr('qiblaCompassUnavailable') : ''}
            </p>
            <p className="notice">{qiblaVoiceAvailable ? tr('qiblaVoiceNote') : tr('qiblaVoiceUnavailable')}</p>
          </div>
          {locationPicker}
        </section>)}
        {tab === 'library' && (lazyGate('content') ?? (<section className="library-page">
          {backToMore}
          <h2>{tr('library')}</h2>
          {[...LIBRARY].sort((a, b) => (b.lang === lang) - (a.lang === lang)).map((shelf) => (
            <div key={shelf.lang} className="card">
              <h3>{pick(shelf, ['name', 'lang'], '')}</h3>
              {shelf.url && <p><a href={shelf.url} target="_blank" rel="noreferrer">{tr('libraryGateway').replace('{name}', pick(shelf, ['name', 'lang'], ''))}</a></p>}
            </div>
          ))}
        </section>))}
        {tab === 'greats' && (lazyGate('content') ?? (<section className="greats-page">
          {backToMore}
          <h2>{tr('greats')}</h2>
          <p className="notice">{tr('greatsSourceNote')}</p>
          <SearchBox value={greatsQuery} onChange={setGreatsQuery} placeholder={tr('search')} />
          {GREATS.map((g, i) => {
            const local = contentLocale?.greats?.[i];
            return matches(greatsQuery, g.name, g.summary, local?.name ?? '', local?.summary ?? '') && (
            <article key={i} id={`great-${i}`} className={openGreat === i ? 'card great open' : 'card great'}>
              <button className="personbtn" onClick={() => setOpenGreat(openGreat === i ? null : i)} aria-expanded={openGreat === i}>
                <h3 lang={local ? lang : 'ar'} dir={local ? contentDir : 'rtl'}>{fmtNum(lang, g.rank ?? i + 1)}. {local?.name || g.name}</h3>
                <span>{openGreat === i ? tr('hide') : tr('readMore')} {openGreat === i ? '▴' : '▾'}</span>
              </button>
              {openGreat === i && <p className="summary" lang={local ? lang : 'ar'} dir={local ? contentDir : 'rtl'}>{local?.summary || g.summary}</p>}
            </article>
            );
          })}
        </section>))}
        {tab === 'notifications' && (<section className="card">
          {backToMore}
          <h2>{tr('notifications')}</h2>
          {!nativeNotif && notifPerm === 'unsupported' && <p className="notice" role="alert">{tr('notifUnsupported')}</p>}
          {notifPerm === 'denied' && <p className="notice" role="alert">{tr(nativeNotif ? 'nativePermissionDenied' : 'permissionDenied')}</p>}
          {notifPerm === 'granted' && <p className="notice">{tr('permissionGranted')}</p>}
          {notifPerm === 'default' && (
            <button className="primary" onClick={ensureNotifPermission}>
              <Icon name="bell" size={18} /> {tr('enableNotifications')}
            </button>
          )}
          {notifPerm === 'granted' && (
            <button onClick={async () => {
              const key = `test-${Date.now()}`;
              const native = await nativeCall('showNativeNotification',
                tr('notifications'), tr('testNotifBody'), key,
                { channelName: tr('notifications'), channelDescription: tr('nativeNotifLimits') },
              );
              if (!native) notifLib.showNotification(tr('notifications'), tr('testNotifBody'), key);
            }}>
              {tr('testNotification')}
            </button>
          )}
          {nativeNotif && notifPerm === 'granted' && nativeNotif.exactAlarm !== 'granted' && (
            <>
              <p className="notice">{tr('exactAlarmNotice')}</p>
              <button onClick={async () => applyNativeNotifState(
                await nativeCall('openNativeExactAlarmSettings',),
              )}>
                <Icon name="bell" size={18} /> {tr('exactAlarmButton')}
              </button>
            </>
          )}
          <h3>{tr('notifPrayer')}</h3>
          <label className="row"><input type="checkbox" checked={!!notifSettings.prayer} onChange={(e) => setPrayerMaster(e.target.checked)} /> {tr('notifPrayer')}</label>
          <p className="notice prayer-notif-note">{tr('notifPrayerEach')}</p>
          {FIVE_PRAYERS.map((key) => {
            const prayerSetting = notifSettings.prayers[key];
            const rowDisabled = !notifSettings.prayer || !prayerSetting.enabled;
            return (
              <div key={key} className={`row spread reminderrow prayer-notif-row${rowDisabled ? ' disabled' : ''}`}>
                <label className="row prayer-notif-name">
                  <input type="checkbox" checked={prayerSetting.enabled} disabled={!notifSettings.prayer}
                    aria-label={`${tr('notifPrayer')}: ${tr(key)}`}
                    onChange={(e) => togglePrayerNotification(key, e.target.checked)} />
                  <span>{tr(key)}</span>
                </label>
                <select value={prayerSetting.before} disabled={rowDisabled}
                  onChange={(e) => setPrayerNotification(key, { before: Number(e.target.value) })}
                  aria-label={`${tr(key)} — ${tr('notifBefore')}`}>
                  {notifLib.PRAYER_BEFORE_OPTIONS.map((n) => (
                    <option key={n} value={n}>{fmtNum(lang, n)} {tr('minutes')}</option>
                  ))}
                </select>
              </div>
            );
          })}
          <div className="row spread adhan-notif-voice">
            <span>{tr('adhanNotificationVoice')}: {tr({ 'aaqib-azeez': 'adhanVoiceAaqib', 'prophets-mosque': 'adhanVoiceProphetsMosque', 'adam-synagda': 'adhanVoiceAdam', 'galata-istanbul': 'adhanVoiceGalata' }[adhanLib.normalizeAdhanVoiceId(store.adhanVoice)])}</span>
            <button type="button" onClick={() => setTab('adhan')}>{tr('adhanChoose')}</button>
          </div>
          <p className="notice">{tr('adhanNotificationNote')}</p>
          <h3>{tr('notifAdhkar')}</h3>
          <label className="row"><input type="checkbox" checked={!!notifSettings.adhkar} onChange={(e) => toggleNotif('adhkar', e.target.checked)} /> {tr('notifAdhkar')}</label>
          <label className="row spread">{tr('sabahTime')}
            <input type="time" value={notifSettings.sabahTime} disabled={!notifSettings.adhkar} onChange={(e) => setNotif({ sabahTime: e.target.value })} aria-label={tr('sabahTime')} />
          </label>
          <label className="row spread">{tr('masaTime')}
            <input type="time" value={notifSettings.masaTime} disabled={!notifSettings.adhkar} onChange={(e) => setNotif({ masaTime: e.target.value })} aria-label={tr('masaTime')} />
          </label>
          <h3>{tr('notifWisdom')}</h3>
          <label className="row"><input type="checkbox" checked={!!notifSettings.wisdom} onChange={(e) => toggleNotif('wisdom', e.target.checked)} /> {tr('notifWisdom')}</label>
          <label className="row spread">{tr('wisdomTime')}
            <input type="time" value={notifSettings.wisdomTime} disabled={!notifSettings.wisdom} onChange={(e) => setNotif({ wisdomTime: e.target.value })} aria-label={tr('wisdomTime')} />
          </label>
          <h3>{tr('notifCustom')}</h3>
          {(notifSettings.custom ?? []).length === 0 && <Empty text={tr('noReminders')} />}
          {(notifSettings.custom ?? []).map((r) => (
            <div key={r.id} className="row spread reminderrow">
              <label className="row">
                <input type="checkbox" checked={!!r.enabled} aria-label={`${tr('customEnabled')}: ${r.text}`}
                  onChange={(e) => { if (e.target.checked) ensureNotifPermission(); setNotif({ custom: notifSettings.custom.map((x) => (x.id === r.id ? { ...x, enabled: e.target.checked } : x)) }); }} />
                <span>{r.text} · <span dir="ltr">{r.time}</span> · {tr(r.repeat === 'once' ? 'repeatOnce' : r.repeat === 'weekly' ? 'repeatWeekly' : 'repeatDaily')}{r.repeat === 'once' && r.date ? ` · ${r.date}` : ''}{r.repeat === 'weekly' ? ` · ${new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(new Date(2024, 0, 7 + Number(r.weekday)))}` : ''}</span>
              </label>
              <button aria-label={`${tr('deleteReminder')}: ${r.text}`}
                onClick={() => setNotif({ custom: notifSettings.custom.filter((x) => x.id !== r.id) })}>{tr('deleteReminder')}</button>
            </div>
          ))}
          <div className="reminderform">
            <input type="text" value={customForm.text} maxLength={200} placeholder={tr('customPlaceholder')}
              aria-label={tr('notifCustom')} onChange={(e) => setCustomForm({ ...customForm, text: e.target.value })} />
            <label className="row spread">{tr('reminderTime')}
              <input type="time" value={customForm.time} onChange={(e) => setCustomForm({ ...customForm, time: e.target.value })} aria-label={tr('reminderTime')} />
            </label>
            <label className="row spread">{tr('repeat')}
              <select value={customForm.repeat} onChange={(e) => setCustomForm({ ...customForm, repeat: e.target.value })} aria-label={tr('repeat')}>
                <option value="once">{tr('repeatOnce')}</option>
                <option value="daily">{tr('repeatDaily')}</option>
                <option value="weekly">{tr('repeatWeekly')}</option>
              </select>
            </label>
            {customForm.repeat === 'once' && (
              <label className="row spread">{tr('reminderDate')}
                <input type="date" value={customForm.date} min={todayKey()} onChange={(e) => setCustomForm({ ...customForm, date: e.target.value })} aria-label={tr('reminderDate')} />
              </label>
            )}
            {customForm.repeat === 'weekly' && (
              <label className="row spread">{tr('repeatWeekly')}
                <select value={customForm.weekday} onChange={(e) => setCustomForm({ ...customForm, weekday: Number(e.target.value) })} aria-label={tr('repeatWeekly')}>
                  {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                    <option key={d} value={d}>{new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(new Date(2024, 0, 7 + d))}</option>
                  ))}
                </select>
              </label>
            )}
            <button className="primary" disabled={!customForm.text.trim() || !customForm.time}
              onClick={async () => {
                await ensureNotifPermission();
                setNotif({ custom: [...(notifSettings.custom ?? []), { id: `r${Date.now()}`, text: customForm.text.trim(), time: customForm.time, date: customForm.date, repeat: customForm.repeat, weekday: customForm.weekday, enabled: true }] });
                setCustomForm({ ...customForm, text: '' });
              }}>{tr('addReminder')}</button>
          </div>
          <p className="notice">{tr(nativeNotif ? 'nativeNotifLimits' : 'notifLimits')}</p>
        </section>)}
        {tab === 'offline' && (<section>
          {backToMore}
          <h2>{tr('offlinePacks')}</h2>
          <p className="notice">{tr('offlineIntro')}</p>
          <p className="notice" role="status">
            {offlineState?.online === false ? tr('offlineOffline') : tr('offlineOnline')}
            {offlineState?.standalone ? ` · ${tr('offlineInstalled')}` : ''}
          </p>
          {offlineError && <p className="notice" role="alert">{tr('offlineFailed')}</p>}
          <article className="card offline-card">
            <h3>{tr('offlineCore')}</h3>
            <p>{tr('offlineCoreDesc')}</p>
            <p className="offline-status">{offlineState?.core?.ready ? `✓ ${tr('offlineReady')}` : tr('offlineNotReady')}</p>
            <div className="row offline-actions">
              <button className="primary" disabled={offlineBusy !== '' || offlineState?.online === false}
                onClick={() => runOffline('core', () => loadOffline().then((m) => m.downloadCorePack()))}>
                {offlineBusy === 'core' ? tr('offlineDownloading') : tr('offlineDownload')}
              </button>
              {offlineState?.core?.entries > 0 && (
                <button disabled={offlineBusy !== ''}
                  onClick={() => runOffline('core', () => loadOffline().then((m) => m.deleteCorePack()))}>{tr('offlineDelete')}</button>
              )}
            </div>
          </article>
          <article className="card offline-card">
            <h3>{tr('offlineQuran')}</h3>
            <p>{tr('offlineQuranDesc')}</p>
            <p className="offline-status">
              {offlineState?.quran && offlineLibState?.packServes(offlineState.quran, lang)
                ? `✓ ${tr('offlineReady')} · ${fmtNum(lang, offlineState.quran.surahCount)} ${tr('surahs')} · ${fmtNum(lang, offlineState.quran.ayahCount)} ${tr('ayahs')}`
                : offlineState?.quran
                  ? tr('offlineOtherLanguage')
                  : tr('offlineNotReady')}
            </p>
            {attributionLine(offlineState?.quran?.translationTitle
              ? { title: offlineState.quran.translationTitle, publisher: offlineState.quran.translationPublisher, version: offlineState.quran.translationVersion }
              : translationMeta)}
            {offlineState?.quran?.bytes ? (
              <p className="notice">{tr('offlineSize')}: <span dir="ltr">{(offlineLibState?.formatBytes ?? ((n) => `${n} B`))(offlineState.quran.bytes)}</span>
                {offlineState.quran.downloadedAt ? ` · ${tr('offlineUpdated')}: ${fmtSavedDate(lang, offlineState.quran.downloadedAt)}` : ''}</p>
            ) : null}
            <div className="row offline-actions">
              <button className="primary" disabled={offlineBusy !== '' || offlineState?.online === false}
                onClick={() => runOffline('quran', () => loadOffline().then((m) => m.downloadQuranPack({ lang })))}>
                {offlineBusy === 'quran' ? tr('offlineDownloading') : tr('offlineDownload')}
              </button>
              {offlineState?.quran && (
                <button disabled={offlineBusy !== ''}
                  onClick={() => runOffline('quran', () => loadOffline().then((m) => m.deleteQuranPack()))}>{tr('offlineDelete')}</button>
              )}
            </div>
          </article>
          <React.Suspense fallback={''}><DlCard d={[tr, lang]} /></React.Suspense>
          <article className="card offline-card">
            <h3>{tr('installApp')}</h3>
            {installPrompt
              ? <button className="primary" onClick={async () => { installPrompt.prompt(); await installPrompt.userChoice.catch(() => {}); setInstallPrompt(null); }}>{tr('installApp')}</button>
              : <p className="notice">{offlineState?.standalone ? tr('offlineInstalled') : tr('installHint')}</p>}
            {offlineState?.storage?.usage != null && (
              <p className="notice">{tr('offlineStorageUsed')}: <span dir="ltr">{(offlineLibState?.formatBytes ?? ((n) => `${n} B`))(offlineState.storage.usage)}</span>
                {offlineState.storage.quota ? <> / <span dir="ltr">{(offlineLibState?.formatBytes ?? ((n) => `${n} B`))(offlineState.storage.quota)}</span></> : null}</p>
            )}
            {offlineState?.storage?.persisted
              ? <p className="notice">✓ {tr('offlinePersisted')}</p>
              : <button disabled={offlineBusy !== ''}
                  onClick={() => runOffline('core', () => loadOffline().then((m) => m.requestPersistentStorage()))}>{tr('offlinePersist')}</button>}
          </article>
          <p className="notice">{tr('offlineLimits')}</p>
        </section>)}
        {tab === 'trust' && (lazyGate('trust') ?? (<section className="trust-page">
          {backToMore}
          <h2>{trust.title}</h2>
          <p className="notice">{trust.intro}</p>
          {trust.sections.map(([heading, body]) => (
            <article key={heading} className="card trust-card">
              <h3>{heading}</h3>
              <p>{body}</p>
            </article>
          ))}
          <p className="trust-links">
            <a href="https://github.com/alielemestekawy-cell/Al-Rushhd/issues" target="_blank" rel="noreferrer">{trust.report}</a>
            {' · '}<a href="privacy/">{tr('aboutPrivacy')}</a>
            {' · '}<a href="https://github.com/alielemestekawy-cell/Al-Rushhd" target="_blank" rel="noreferrer">GitHub</a>
          </p>
        </section>))}
        {tab === 'settings' && (<section className="card">
          {backToMore}
          <h2>{tr('settings')}</h2>
          <h3>{tr('appearance')}</h3>
          <div className="row spread appearance-row">
            <span id="theme-label">{tr('appearance')}</span>
            <span className="appearance-choices" role="group" aria-labelledby="theme-label">
              {[['dark', 'themeDark'], ['light', 'themeLight']].map(([value, label]) => (
                <button key={value} type="button" className={theme === value ? 'active' : ''}
                  aria-pressed={theme === value} aria-label={`${tr('appearance')}: ${tr(label)}`}
                  onClick={() => setStore((st) => ({ ...st, theme: value }))}>
                  {tr(label)}
                </button>
              ))}
            </span>
          </div>
          <div className="row spread appearance-row">
            <span id="ui-font-label">{tr('uiFontSize')}</span>
            <span className="appearance-choices" role="group" aria-labelledby="ui-font-label">
              {[['s', 'sizeSmall'], ['m', 'sizeMedium'], ['l', 'sizeLarge'], ['xl', 'sizeExtraLarge']].map(([value, label]) => (
                <button key={value} type="button" className={uiFontSize === value ? 'active' : ''}
                  aria-pressed={uiFontSize === value} aria-label={`${tr('uiFontSize')}: ${tr(label)}`}
                  onClick={() => setStore((st) => ({ ...st, uiFontSize: value }))}>
                  {tr(label)}
                </button>
              ))}
            </span>
          </div>
          <label className="row"><input type="checkbox" checked={hapticsLib.normalizeVibration(store.vibration)}
            onChange={(e) => setStore((st) => ({ ...st, vibration: e.target.checked }))} /> {tr('vibration')}</label>
          <p className="notice">{tr('vibrationHint')}</p>
          <h3>{tr('homeCards')}</h3>
          <p className="notice">{tr('homeCardsHint')}</p>
          <div className="home-cards-editor">
            {homeCards.order.map((key, idx) => (
              <div key={key} className="row spread home-card-row">
                <label className="row home-card-toggle">
                  <input type="checkbox" checked={!homeCards.hidden.includes(key)}
                    onChange={() => setStore((st) => ({ ...st, homeCards: homeLayoutLib.toggleHomeCardVisibility(st.homeCards, key) }))} />
                  {homeCardLabels[key]}
                </label>
                <span className="home-card-move">
                  <button type="button" disabled={idx === 0}
                    aria-label={`${tr('moveUp')}: ${homeCardLabels[key]}`}
                    onClick={() => setStore((st) => ({ ...st, homeCards: homeLayoutLib.moveHomeCard(st.homeCards, key, -1) }))}>↑</button>
                  <button type="button" disabled={idx === homeCards.order.length - 1}
                    aria-label={`${tr('moveDown')}: ${homeCardLabels[key]}`}
                    onClick={() => setStore((st) => ({ ...st, homeCards: homeLayoutLib.moveHomeCard(st.homeCards, key, 1) }))}>↓</button>
                </span>
              </div>
            ))}
          </div>
          {!homeLayoutLib.isDefaultHomeCards(store.homeCards) && (
            <button className="primary" onClick={() => setStore((st) => ({ ...st, homeCards: homeLayoutLib.defaultHomeCards() }))}>{tr('resetHomeCards')}</button>
          )}
          <label className="row spread">{tr('city')}
            <select value={store.cityName} onChange={(e) => chooseCity(e.target.value)} aria-label={tr('city')}>
              {!currentCity && <option value={store.cityName}>{store.cityName}</option>}
              {CITIES.map((c) => <option key={c.name} value={c.name}>{cityLabel(c, lang)} — {['ar', 'ur', 'fa'].includes(lang) || !c.countryEn ? c.country : c.countryEn}</option>)}
            </select>
          </label>
          <label className="row spread">{tr('method')}
            <select value={store.methodMode === 'auto' ? 'auto' : store.method} aria-label={tr('method')}
              onChange={(e) => setStore((s) => (e.target.value === 'auto' ? { ...s, methodMode: 'auto' } : { ...s, methodMode: 'manual', method: e.target.value }))}>
              <option value="auto">{tr('autoMethod')} — {autoMethodName}</option>
              {METHODS.map((m) => <option key={m.id} value={m.id}>{lang === 'ar' && m.nameAr ? m.nameAr : m.name}</option>)}
            </select>
          </label>
          {store.methodMode === 'auto' && <p className="notice">{tr('autoMethodNote').replace('{method}', autoMethodName)}</p>}
          <label className="row spread">{tr('madhab')}
            <select value={store.madhab ?? 'standard'} aria-label={tr('madhab')}
              onChange={(e) => setStore((s) => ({ ...s, madhab: e.target.value }))}>
              <option value="auto">{tr('autoMethod')} — {tr(autoMadhab === 'hanafi' ? 'madhabHanafi' : 'madhabStandard')}</option>
              <option value="standard">{tr('madhabStandard')}</option>
              <option value="hanafi">{tr('madhabHanafi')}</option>
            </select>
          </label>
          <p className="notice">{tr('madhabNote')}</p>
          <h3>{tr('prayerAdjustments')}</h3>
          <p className="notice">{tr('adjustmentsNote')}</p>
          <div className="adjustgrid">
            {PRAYER_KEYS.map((k) => (
              <label key={k} className="adjustrow">
                <span>{tr(k)}</span>
                <span className="adjustinput">
                  <input type="number" min="-30" max="30" step="1" inputMode="numeric" dir="ltr"
                    value={store.prayerAdjustments?.[k] ?? 0} aria-label={`${tr('prayerAdjustments')} — ${tr(k)}`}
                    onChange={(e) => setStore((s) => ({ ...s, prayerAdjustments: { ...DEFAULT_STORE.prayerAdjustments, ...(s.prayerAdjustments ?? {}), [k]: prayerLib.clampAdjustment?.(e.target.value) ?? 0 } }))} />
                  <span>{tr('minutes')}</span>
                </span>
              </label>
            ))}
          </div>
          {PRAYER_KEYS.some((k) => (store.prayerAdjustments?.[k] ?? 0) !== 0) && (
            <button className="primary" onClick={() => setStore((s) => ({ ...s, prayerAdjustments: { ...DEFAULT_STORE.prayerAdjustments } }))}>{tr('resetAdjustments')}</button>
          )}
          <label className="row"><input type="checkbox" checked={store.adhan} onChange={(e) => setStore((s) => ({ ...s, adhan: e.target.checked }))} /> {tr('adhan')}</label>
          <button type="button" onClick={() => setTab('adhan')}>{tr('adhanChoose')}</button>
          {locationPicker}
          <p className="notice">{tr('noDonations')}</p>
          {installPrompt
            ? <button className="primary" onClick={async () => { installPrompt.prompt(); await installPrompt.userChoice.catch(() => {}); setInstallPrompt(null); }}>{tr('installApp')}</button>
            : <p className="notice">{tr('installApp')}: {tr('installHint')}</p>}
          <p><a href="privacy/">{tr('aboutPrivacy')}</a> · <a href="https://github.com/alielemestekawy-cell/Al-Rushhd" target="_blank" rel="noreferrer">GitHub</a></p>
        </section>)}
      </main>
      {/* Root audio elements: mounted once, so the mini player keeps
          playing across sections instead of unmounting with a tab. */}
      <audio ref={syncAudioRef} preload="none" onEnded={onSyncEnded} onError={onSyncError} />
      <audio ref={dhikrAudioRef} preload="none"
        onEnded={() => setSpeakingDhikr(null)}
        onError={() => { if (speakingDhikr) { setSpeakingDhikr(null); setDhikrAudioError(true); } }} />
      <audio ref={adhanAudioRef} preload="none"
        onEnded={() => setAdhanPreviewId(null)}
        onError={() => { if (adhanPreviewId) { setAdhanPreviewId(null); setAdhanPreviewError(true); } }} />
      <audio ref={audioRef} preload="none" onEnded={onLibraryEnded}
        onTimeUpdate={onLibraryTime} onLoadedMetadata={onLibraryTime}
        onPlay={() => setLibraryPaused(false)} onPause={() => setLibraryPaused(true)}
        onError={() => { if (libraryNow) { setLibraryError(true); setLibraryPaused(true); } }} />
      {miniPlayer}
      <nav className="bottomnav">
        {nav.map(([id, label, icon]) => (
          <button key={id} aria-label={tr(label)} aria-current={tab === id || (id === 'more' && moreItems.some(([m]) => m === tab)) ? 'page' : undefined} className={tab === id || (id === 'more' && moreItems.some(([m]) => m === tab)) ? 'active' : ''} onClick={() => setTab(id)}>
            <Icon name={icon} /><span className="navlabel">{tr(label)}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
