// Localized long-form content for Rushd (Great Hundred, Hourly Light,
// Hisn chapter titles/meanings/virtues/sources, surah-name meanings,
// reciter names and tasbih labels). One lazy chunk per non-Arabic
// language so startup still parses only the interface language; the
// service worker precaches every chunk for offline use.
//
// These translations were prepared with machine assistance for this
// app and have not yet been reviewed by a native specialist. The
// original religious texts remain in Arabic in the app.

const LOADERS = {
  en: () => import('./content-en.js'),
  ur: () => import('./content-ur.js'),
  bn: () => import('./content-bn.js'),
  ml: () => import('./content-ml.js'),
  hi: () => import('./content-hi.js'),
  fil: () => import('./content-fil.js'),
  fr: () => import('./content-fr.js'),
  es: () => import('./content-es.js'),
  tr: () => import('./content-tr.js'),
  fa: () => import('./content-fa.js'),
  id: () => import('./content-id.js'),
  ms: () => import('./content-ms.js'),
  sw: () => import('./content-sw.js'),
  ne: () => import('./content-ne.js'),
};

const cache = new Map();

/** Load one language's localized content (cached after first load). */
export function loadContentLocale(lang) {
  if (!LOADERS[lang]) return Promise.resolve(null);
  if (!cache.has(lang)) {
    cache.set(lang, LOADERS[lang]().then((m) => m.default ?? null).catch((err) => {
      cache.delete(lang); // a failed chunk load may succeed on retry
      throw err;
    }));
  }
  return cache.get(lang);
}
