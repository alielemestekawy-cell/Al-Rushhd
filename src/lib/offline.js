// Offline packs (fifth P1, 2026-12-28): PWA core pack + full Qur'an
// text pack, stored on the device only. No accounts, no tracking.
//
// Two packs, honestly scoped:
// 1. Core pack — the app shell and everything bundled inside it:
//    adhkar, Hisn al-Muslim, tasbih, prayer/qibla calculation, Greats,
//    Hourly Light, the KFGQPC Hafs mushaf font and icons. Cached through the
//    Cache Storage API into the same versioned cache the service
//    worker (public/sw.js) precaches on install, so the two agree.
// 2. Qur'an text pack — all 114 surahs (6,236 ayahs) of the official
//    KFGQPC Unicode Hafs text (the same local files the mushaf reader
//    uses, public/quran/kfgqpc-hafs-v30/) plus the QuranEnc meaning
//    translation of the interface language (all 14 non-Arabic
//    languages). Stored in IndexedDB because localStorage quotas cannot
//    hold the full text reliably.
//
// Honest limits (also shown in the UI): recitation/adhan audio is
// streamed and is NOT in these packs — explicitly downloaded audio
// (lib/audioDl.js) lives in its own cache these packs never
// touch; verse search, ayah tafsir and city
// search need the internet unless already cached by use; the browser
// may evict stored data under storage pressure, especially on iOS —
// requesting persistent storage helps but is the browser's decision.

export const OFFLINE_VERSION = 'ar-rushd-v33';
export const STATIC_CACHE = `${OFFLINE_VERSION}-static`;
export const RUNTIME_CACHE = `${OFFLINE_VERSION}-runtime`;

export const CORE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest?v=3',
  '/privacy/',
  '/favicon.svg?v=2',
  '/fonts/kfgqpc_hafs_v30.ttf',
  '/og-image.png?v=2',
  '/icons/icon-192.png?v=2',
  '/icons/icon-512.png?v=2',
  '/icons/maskable-512.png?v=2',
  '/icons/apple-touch-icon.png?v=2',
];

// Hashed build assets (assets/index-*.js|css) are only discoverable
// from the built index.html, so both the service worker install and
// the core-pack download parse it instead of guessing file names.
// Lazy chunks (Hisn, content, Qur'an metadata, trust, languages) are
// not in index.html; the build's asset-manifest.json lists every
// chunk, and the core pack includes them all so every section works
// offline even though chunks are only parsed when needed.
export function parseManifestAssetUrls(manifest) {
  const urls = new Set();
  for (const entry of Object.values(manifest ?? {})) {
    if (!entry || typeof entry !== 'object') continue;
    if (typeof entry.file === 'string') urls.add(`/${entry.file.replace(/^\//, '')}`);
    for (const css of entry.css ?? []) urls.add(`/${String(css).replace(/^\//, '')}`);
  }
  return [...urls].filter((u) => /\.(?:js|css)$/i.test(u));
}
export function parseAssetUrls(html, base = '/') {
  const urls = new Set();
  const re = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(String(html ?? ''))) !== null) {
    const raw = m[1].trim();
    if (!raw || raw.startsWith('data:') || raw.startsWith('#')) continue;
    let url;
    try { url = new URL(raw, new URL(base, 'https://offline.invalid')); } catch { continue; }
    if (url.origin !== 'https://offline.invalid') continue; // same-origin only
    if (/\.(?:js|css|woff2|png|svg|webmanifest)$/i.test(url.pathname)) urls.add(url.pathname + url.search);
  }
  return [...urls];
}

const hasCaches = () => typeof caches !== 'undefined';

async function cacheUrls(cache, urls, fetchImpl) {
  let cached = 0;
  const failed = [];
  for (const url of urls) {
    try {
      const response = await fetchImpl(url, { cache: 'reload' });
      if (!response || !response.ok) throw new Error(`HTTP ${response?.status ?? '?'}`);
      await cache.put(url, response.clone ? response.clone() : response);
      cached += 1;
    } catch {
      failed.push(url);
    }
  }
  return { cached, failed };
}

// Download/refresh the core pack. Returns counts; throws only when
// Cache Storage itself is unavailable.
export async function downloadCorePack({ fetchImpl = fetch, cachesImpl = hasCaches() ? caches : null } = {}) {
  if (!cachesImpl) throw new Error('no-cache-storage');
  const cache = await cachesImpl.open(STATIC_CACHE);
  let assetUrls = [];
  let shellCached = 0;
  try {
    const index = await fetchImpl('/index.html', { cache: 'reload' });
    if (index?.ok) {
      const html = await index.clone().text();
      assetUrls = parseAssetUrls(html);
      await cache.put('/index.html', index.clone());
      await cache.put('/', index.clone());
      shellCached = 2;
    }
  } catch { /* core urls below are still attempted */ }
  try {
    const manifest = await fetchImpl('/asset-manifest.json', { cache: 'reload' });
    if (manifest?.ok) assetUrls = [...new Set([...assetUrls, ...parseManifestAssetUrls(await manifest.json())])];
  } catch { /* shell assets above are still attempted */ }
  const urls = [...new Set([...CORE_URLS, ...assetUrls])];
  const { cached, failed } = await cacheUrls(cache, urls.filter((u) => u !== '/' && u !== '/index.html'), fetchImpl);
  return {
    total: urls.length,
    cached: cached + shellCached,
    failed: shellCached ? failed : ['/index.html', ...failed],
    downloadedAt: Date.now(),
  };
}

export async function corePackStatus({ cachesImpl = hasCaches() ? caches : null } = {}) {
  if (!cachesImpl) return { supported: false, ready: false, entries: 0 };
  try {
    const names = await cachesImpl.keys();
    let entries = 0;
    let hasShell = false;
    let hasBundle = false;
    for (const name of names.filter((n) => n.startsWith('ar-rushd-'))) {
      const cache = await cachesImpl.open(name);
      const keys = await cache.keys();
      entries += keys.length;
      for (const req of keys) {
        const path = new URL(req.url).pathname;
        if (path === '/' || path === '/index.html') hasShell = true;
        if (/\/assets\/.+\.js$/i.test(path)) hasBundle = true;
      }
    }
    return { supported: true, ready: hasShell && hasBundle, entries };
  } catch {
    return { supported: false, ready: false, entries: 0 };
  }
}

export async function deleteCorePack({ cachesImpl = hasCaches() ? caches : null } = {}) {
  if (!cachesImpl) return false;
  const names = await cachesImpl.keys();
  await Promise.all(names.filter((n) => n.startsWith('ar-rushd-')).map((n) => cachesImpl.delete(n)));
  return true;
}

/* ------------------------------------------------------------------ */
/* Qur'an text pack (IndexedDB)                                        */
/* ------------------------------------------------------------------ */
const QURAN_DB = 'al-rushd-offline';
const QURAN_KEY = 'quran-pack-v3'; // v3: QuranEnc translations (v2 held AlQuran Cloud translations)
import { translationFor, quranEncSurahUrl, quranEncRow } from './quranEnc.js';

function idbOpen(indexedDBImpl) {
  return new Promise((resolve, reject) => {
    const req = indexedDBImpl.open(QURAN_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbGet(indexedDBImpl, key) {
  const db = await idbOpen(indexedDBImpl);
  return new Promise((resolve, reject) => {
    const req = db.transaction('kv').objectStore('kv').get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}
async function idbPut(indexedDBImpl, key, value) {
  const db = await idbOpen(indexedDBImpl);
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(value, key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
async function idbDelete(indexedDBImpl, key) {
  const db = await idbOpen(indexedDBImpl);
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').delete(key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
const defaultIdb = () => (typeof indexedDB !== 'undefined' ? indexedDB : null);

// Merge the Arabic edition with an optional translation edition into
// the exact ayah shape the mushaf reader already consumes.
export function buildQuranPack(arabicData, translationData, { lang, edition } = {}) {
  const arSurahs = arabicData?.surahs;
  if (!Array.isArray(arSurahs) || arSurahs.length !== 114) throw new Error('bad-quran-data');
  const trSurahs = Array.isArray(translationData?.surahs) ? translationData.surahs : [];
  const trRows = Array.isArray(translationData) ? translationData : null;
  const surahs = {};
  let ayahCount = 0;
  for (const s of arSurahs) {
    const number = Number(s?.number);
    if (!Number.isInteger(number) || number < 1 || number > 114 || !Array.isArray(s.ayahs)) {
      throw new Error('bad-quran-data');
    }
    const trAyahs = trSurahs.find((x) => Number(x?.number) === number)?.ayahs ?? [];
    surahs[number] = s.ayahs.map((a, i) => {
      const row = trRows
        ? trRows.find((r) => r.surah === number && r.ayah === Number(a.numberInSurah))
        : null;
      return {
        n: Number(a.numberInSurah),
        global: Number(a.number),
        text: String(a.text ?? ''),
        page: a.page ?? null,
        juz: a.juz ?? null,
        translation: String(row?.translation ?? trAyahs[i]?.text ?? ''),
        translationFootnotes: String(row?.footnotes ?? ''),
      };
    });
    ayahCount += surahs[number].length;
  }
  if (ayahCount !== 6236) throw new Error('bad-quran-data');
  return {
    version: 3,
    source: 'kfgqpc-hafs-v30',
    translationSource: edition ? 'QuranEnc.com' : null,
    lang: lang ?? 'ar',
    edition: edition ?? null,
    downloadedAt: Date.now(),
    surahCount: 114,
    ayahCount,
    surahs,
  };
}

// Actual counts, never assumed: from the surahs themselves when the
// full pack is in hand, else from the stored counts (meta objects).
// A truncated/corrupt pack must not report itself as complete.
function packCounts(pack) {
  if (pack?.surahs && typeof pack.surahs === 'object') {
    const lists = Object.values(pack.surahs).filter(Array.isArray);
    return {
      surahCount: lists.length,
      ayahCount: lists.reduce((sum, ayahs) => sum + ayahs.length, 0),
    };
  }
  return {
    surahCount: Number(pack?.surahCount) || 0,
    ayahCount: Number(pack?.ayahCount) || 0,
  };
}

export const quranPackMeta = (pack) => (pack ? {
  lang: pack.lang,
  edition: pack.edition ?? null,
  source: pack.source ?? null,
  translationSource: pack.translationSource ?? null,
  translationTitle: pack.translationTitle ?? null,
  translationPublisher: pack.translationPublisher ?? null,
  translationVersion: pack.translationVersion ?? null,
  downloadedAt: pack.downloadedAt ?? null,
  ...packCounts(pack),
  bytes: pack.bytes ?? null,
} : null);

// Download the full text with the QuranEnc meaning translation of
// the interface language (Arabic needs none). The translation is
// fetched surah by surah from QuranEnc and stored unmodified with
// its footnotes, title and version.
export async function downloadQuranPack({ lang = 'ar', onProgress, fetchImpl = fetch, indexedDBImpl = defaultIdb() } = {}) {
  if (!indexedDBImpl) throw new Error('no-indexeddb');
  const meta = translationFor(lang);
  const edition = meta?.key ?? null;
  onProgress?.('arabic');
  // Arabic text: the app's own official KFGQPC per-surah files
  // (same origin), fetched in small batches — never AlQuran Cloud.
  const surahs = [];
  for (let first = 1; first <= 114; first += 8) {
    const batch = await Promise.all(
      Array.from({ length: Math.min(8, 115 - first) }, async (_, i) => {
        const n = first + i;
        const r = await fetchImpl(`/quran/kfgqpc-hafs-v30/surah-${String(n).padStart(3, '0')}.json`);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = await r.json();
        return {
          number: n,
          ayahs: (j.ayahs ?? []).map(([global, aya, jozz, page, text]) => ({
            number: global, numberInSurah: aya, text, page, juz: jozz,
          })),
        };
      }),
    );
    surahs.push(...batch);
  }
  const arabic = { surahs };
  let translation = null;
  if (meta) {
    onProgress?.('translation');
    translation = [];
    for (let first = 1; first <= 114; first += 8) {
      const batch = await Promise.all(
        Array.from({ length: Math.min(8, 115 - first) }, async (_, i) => {
          const r = await fetchImpl(quranEncSurahUrl(meta.key, first + i));
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          const j = await r.json();
          return (j.result ?? []).map(quranEncRow);
        }),
      );
      translation.push(...batch.flat());
    }
    if (translation.length !== 6236 || translation.some((r) => !r.translation)) {
      throw new Error('bad-translation-data');
    }
  }
  onProgress?.('saving');
  const pack = buildQuranPack(arabic, translation, { lang, edition });
  pack.translationTitle = meta?.title ?? null;
  pack.translationPublisher = meta?.publisher ?? null;
  pack.translationVersion = meta?.version ?? null;
  pack.bytes = new Blob([JSON.stringify(pack)]).size;
  await idbPut(indexedDBImpl, QURAN_KEY, pack);
  return quranPackMeta(pack);
}

export async function getQuranPack({ indexedDBImpl = defaultIdb() } = {}) {
  if (!indexedDBImpl) return null;
  try {
    const pack = await idbGet(indexedDBImpl, QURAN_KEY);
    return pack && pack.surahs ? pack : null;
  } catch {
    return null;
  }
}

export async function getQuranPackMeta(options = {}) {
  return quranPackMeta(await getQuranPack(options));
}

// A pack serves a request when it is complete (114 surahs / 6,236
// ayahs, counted — not assumed), carries the official KFGQPC text,
// and either no translation is asked for (Arabic) or it carries
// that language's QuranEnc translation. Works for a full pack and
// for its meta object, so the offline screen's "ready" state is
// the same test the reader applies.
export function packServes(pack, lang) {
  if (!pack || pack.source !== 'kfgqpc-hafs-v30') return false;
  const { surahCount, ayahCount } = packCounts(pack);
  if (surahCount !== 114 || ayahCount !== 6236) return false;
  const meta = translationFor(lang);
  if (!meta) return true;
  return pack.edition === meta.key && pack.translationSource === 'QuranEnc.com';
}

export async function readQuranPackSurah(number, lang, options = {}) {
  const pack = await getQuranPack(options);
  if (!packServes(pack, lang)) return null;
  const ayahs = pack.surahs?.[Number(number)];
  if (!Array.isArray(ayahs) || !ayahs.length) return null;
  // Arabic-only request: never leak another language's translation
  // that happens to be stored in the pack.
  return translationFor(lang)
    ? ayahs
    : ayahs.map((a) => ({ ...a, translation: '', translationFootnotes: '' }));
}

export async function deleteQuranPack({ indexedDBImpl = defaultIdb() } = {}) {
  if (!indexedDBImpl) return false;
  await idbDelete(indexedDBImpl, QURAN_KEY);
  return true;
}

/* ------------------------------------------------------------------ */
/* Device storage / install state                                      */
/* ------------------------------------------------------------------ */
export async function storageStatus() {
  const out = { supported: false, usage: null, quota: null, persisted: null };
  try {
    if (navigator?.storage?.estimate) {
      const est = await navigator.storage.estimate();
      out.supported = true;
      out.usage = est.usage ?? null;
      out.quota = est.quota ?? null;
    }
    if (navigator?.storage?.persisted) out.persisted = await navigator.storage.persisted();
  } catch { /* status stays unsupported */ }
  return out;
}

export async function requestPersistentStorage() {
  try {
    if (!navigator?.storage?.persist) return false;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export const isStandalone = () => {
  try {
    return Boolean(
      window.matchMedia?.('(display-mode: standalone)')?.matches
      || window.navigator?.standalone,
    );
  } catch {
    return false;
  }
};

export async function serviceWorkerStatus() {
  try {
    if (!('serviceWorker' in navigator)) return { supported: false, active: false };
    const reg = await navigator.serviceWorker.getRegistration();
    return { supported: true, active: Boolean(reg?.active), scope: reg?.scope ?? null };
  } catch {
    return { supported: false, active: false };
  }
}

export const formatBytes = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return null;
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};
