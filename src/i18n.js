// Rushd UI translations — 15 languages, one file per language under
// src/i18n/ so startup parses only the chosen language plus the
// English/Arabic fallbacks instead of all fifteen (2026-12-28
// performance fix; the strings themselves are unchanged).
//
// IMPORTANT: these interface translations were drafted with machine
// assistance and have NOT yet been reviewed by a specialist translator.
// The app shows a notice about this (see `translationNotice`). Original
// religious texts (Qur'an, adhkar, Hisn al-Muslim) remain in Arabic;
// localized long-form content lives in src/data/content-i18n/ and ayah
// meaning translations come from the documented API source.
//
// Missing keys fall back to English, then Arabic, then the key itself.

export const LANGUAGES = [
  { code: 'ar', name: 'Arabic', native: 'العربية', dir: 'rtl' },
  { code: 'en', name: 'English', native: 'English', dir: 'ltr' },
  { code: 'ur', name: 'Urdu', native: 'اردو', dir: 'rtl' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', dir: 'ltr' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', dir: 'ltr' },
  { code: 'fil', name: 'Filipino', native: 'Filipino', dir: 'ltr' },
  { code: 'fr', name: 'French', native: 'Français', dir: 'ltr' },
  { code: 'es', name: 'Spanish', native: 'Español', dir: 'ltr' },
  { code: 'tr', name: 'Turkish', native: 'Türkçe', dir: 'ltr' },
  { code: 'fa', name: 'Persian', native: 'فارسی', dir: 'rtl' },
  { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia', dir: 'ltr' },
  { code: 'ms', name: 'Malay', native: 'Bahasa Melayu', dir: 'ltr' },
  { code: 'sw', name: 'Swahili', native: 'Kiswahili', dir: 'ltr' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली', dir: 'ltr' },
];

export const RTL_LANGS = LANGUAGES.filter((l) => l.dir === 'rtl').map((l) => l.code);

/** Direction for a language code ('rtl' | 'ltr'). */
export function dirOf(lang) {
  return LANGUAGES.find((l) => l.code === lang)?.dir ?? 'ltr';
}

// Explicit dynamic imports (not a template path) so the bundler emits
// one chunk per language and the service worker precache manifest can
// list every chunk for offline language switching.
const LOADERS = {
  ar: () => import('./i18n/ar.js'),
  en: () => import('./i18n/en.js'),
  ur: () => import('./i18n/ur.js'),
  bn: () => import('./i18n/bn.js'),
  ml: () => import('./i18n/ml.js'),
  hi: () => import('./i18n/hi.js'),
  fil: () => import('./i18n/fil.js'),
  fr: () => import('./i18n/fr.js'),
  es: () => import('./i18n/es.js'),
  tr: () => import('./i18n/tr.js'),
  fa: () => import('./i18n/fa.js'),
  id: () => import('./i18n/id.js'),
  ms: () => import('./i18n/ms.js'),
  sw: () => import('./i18n/sw.js'),
  ne: () => import('./i18n/ne.js'),
};

const cache = new Map();

/** Load one language's strings (cached after the first load). */
export function loadStrings(lang) {
  const code = LOADERS[lang] ? lang : 'ar';
  if (!cache.has(code)) {
    cache.set(code, LOADERS[code]().then((m) => m.default ?? {}).catch((err) => {
      cache.delete(code); // a failed chunk load may succeed on retry
      throw err;
    }));
  }
  return cache.get(code);
}

/**
 * Load the bundle the UI translates from: the chosen language plus the
 * English and Arabic fallbacks, exactly as the old synchronous `t()`
 * consulted them. Returns { [code]: strings }.
 */
export async function loadStringBundle(lang) {
  const codes = [...new Set([LOADERS[lang] ? lang : 'ar', 'en', 'ar'])];
  const loaded = await Promise.all(codes.map(async (code) => [code, await loadStrings(code)]));
  return Object.fromEntries(loaded);
}

/** Translate `key` from a loaded bundle, falling back en → ar → key. */
export function translateFrom(bundle, lang, key) {
  return bundle?.[lang]?.[key] ?? bundle?.en?.[key] ?? bundle?.ar?.[key] ?? key;
}
