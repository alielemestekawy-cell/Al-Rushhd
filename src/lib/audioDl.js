// Offline audio downloads (Ali, 2027-01-02): the user downloads a
// surah from the audio library, the recorded adhkar pack, or the
// meaning-voice pack of their language, and it then plays with no
// internet. Everything stays on the device only — Cache Storage for
// the audio files, localStorage for the small list (title/size/date).
// No account, no server, no tracking; the download itself is a plain
// request to the same documented source that already streams it.
//
// The cache name deliberately does NOT start with the versioned
// "ar-rushd-vNN" prefix, so app updates (service-worker activate and
// the core-pack delete) never wipe the user's downloads. The service
// worker exempts it by name as a second guard.
//
// Honest limits: a full surah can be tens of MB and the adhkar pack
// is 267 files, so downloads need internet and free space; the
// browser may still evict stored data under storage pressure
// (especially iOS / Android WebView), and persistent storage is the
// browser's decision. Lectures are not downloadable (the Ibn Baz
// foundation's permission is streaming complete from their source).

export const AUDIO_CACHE = 'rushd-audio-downloads-v1';
const META_KEY = 'rushd-audio-downloads-meta-v1';

// Only the documented audio sources may ever be downloaded, so a
// corrupted value can never turn this into an arbitrary fetch.
const ALLOWED = [
  /^https:\/\/cdn\.mp3quran\.net\/.+\.mp3$/i,
  /^https:\/\/www\.hisnmuslim\.com\/audio\/ar\/\d+\.mp3$/i,
  /^(?:https:\/\/(?:rushd\.day|al-rushd\.pages\.dev))?\/audio\/meaning\/(?:en|ur|bn|ml|hi|fil|fr|es|tr|fa|id|ms|sw|ne)\/(?:\d{1,3}|[xy]\d{1,2})\.mp3$/i,
];
export const isDownloadableAudioUrl = (url) =>
  typeof url === 'string' && ALLOWED.some((re) => re.test(url));

// The 267 recorded Hisn al-Muslim files (ids verified in the data).
export const adhkarPackUrls = () =>
  Array.from({ length: 267 }, (_, i) => `https://www.hisnmuslim.com/audio/ar/${i + 1}.mp3`);

// Unique canonical meaning-voice files for one language, from the
// duplicate map (several keys share one file).
export function meaningPackUrls(lang, map) {
  const ids = [...new Set(Object.values(map?.[lang] ?? {}))];
  return ids
    .filter((id) => /^(?:\d{1,3}|[xy]\d{1,2})$/.test(String(id)))
    .map((id) => `/audio/meaning/${lang}/${id}.mp3`);
}

const defaultCaches = () => (typeof caches !== 'undefined' ? caches : null);
const defaultStorage = () => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};

export function readMeta(storage = defaultStorage()) {
  try {
    const list = JSON.parse(storage?.getItem(META_KEY) || '[]');
    return Array.isArray(list) ? list.filter((e) => e && typeof e.id === 'string') : [];
  } catch { return []; }
}
function writeMeta(list, storage = defaultStorage()) {
  try { storage?.setItem(META_KEY, JSON.stringify(list)); } catch { /* list is a nicety */ }
}
const upsertMeta = (entry, storage) => {
  const list = readMeta(storage).filter((e) => e.id !== entry.id);
  list.push(entry);
  writeMeta(list, storage);
  return list;
};

export const listDownloads = (storage = defaultStorage()) => readMeta(storage);
export const totalDownloadBytes = (storage = defaultStorage()) =>
  readMeta(storage).reduce((sum, e) => sum + (Number(e.bytes) || 0), 0);

export async function isDownloaded(url, { cachesImpl = defaultCaches() } = {}) {
  if (!cachesImpl || !isDownloadableAudioUrl(url)) return false;
  try {
    const cache = await cachesImpl.open(AUDIO_CACHE);
    return Boolean(await cache.match(url));
  } catch { return false; }
}

// Object URL for a downloaded file, or null (stream as usual).
// The caller revokes it when playback moves on.
export async function cachedBlobUrl(url, { cachesImpl = defaultCaches() } = {}) {
  if (!cachesImpl || !isDownloadableAudioUrl(url)) return null;
  try {
    const cache = await cachesImpl.open(AUDIO_CACHE);
    const hit = await cache.match(url);
    if (!hit) return null;
    const blob = await hit.blob();
    return blob && blob.size > 0 ? URL.createObjectURL(blob) : null;
  } catch { return null; }
}

async function fetchToCache(url, { fetchImpl, cache, onProgress }) {
  const response = await fetchImpl(url);
  if (!response || !response.ok) throw new Error(`HTTP ${response?.status ?? '?'}`);
  const total = Number(response.headers?.get?.('content-length')) || 0;
  let blob;
  if (response.body?.getReader && typeof Blob !== 'undefined') {
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) { chunks.push(value); received += value.length; }
      onProgress?.(received, total);
    }
    blob = new Blob(chunks, { type: response.headers?.get?.('content-type') || 'audio/mpeg' });
  } else {
    blob = await response.blob();
    onProgress?.(blob.size, total || blob.size);
  }
  if (!blob || blob.size === 0) throw new Error('empty-audio');
  await cache.put(url, new Response(blob, {
    headers: { 'Content-Type': blob.type || 'audio/mpeg', 'Content-Length': String(blob.size) },
  }));
  return blob.size;
}

// Download one surah (or any single allowed file).
export async function downloadAudio(url, {
  title = '', subtitle = '', onProgress,
  fetchImpl = fetch, cachesImpl = defaultCaches(), storage = defaultStorage(),
} = {}) {
  if (!cachesImpl) throw new Error('no-cache-storage');
  if (!isDownloadableAudioUrl(url)) throw new Error('bad-audio-url');
  const cache = await cachesImpl.open(AUDIO_CACHE);
  const bytes = await fetchToCache(url, { fetchImpl, cache, onProgress });
  const entry = { id: url, kind: 'surah', title, subtitle, bytes, at: Date.now(), urls: [url] };
  upsertMeta(entry, storage);
  return entry;
}

// Download a pack of small files (adhkar / meaning voice). Files
// already downloaded are skipped, so re-running resumes honestly;
// the pack is only recorded when every file is present.
export async function downloadPack(id, urls, {
  title = '', onProgress,
  fetchImpl = fetch, cachesImpl = defaultCaches(), storage = defaultStorage(),
} = {}) {
  if (!cachesImpl) throw new Error('no-cache-storage');
  const list = [...new Set((urls ?? []).filter(isDownloadableAudioUrl))];
  if (!list.length) throw new Error('bad-audio-url');
  const cache = await cachesImpl.open(AUDIO_CACHE);
  let bytes = 0;
  let done = 0;
  const queue = [...list];
  const worker = async () => {
    while (queue.length) {
      const url = queue.shift();
      const hit = await cache.match(url).catch(() => null);
      const size = hit
        ? (await hit.blob().catch(() => null))?.size ?? 0
        : await fetchToCache(url, { fetchImpl, cache });
      bytes += size;
      done += 1;
      onProgress?.(done, list.length, bytes);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, list.length) }, worker));
  const entry = { id, kind: 'pack', title, subtitle: '', bytes, at: Date.now(), urls: list };
  upsertMeta(entry, storage);
  return entry;
}

export async function deleteDownload(id, {
  cachesImpl = defaultCaches(), storage = defaultStorage(),
} = {}) {
  const list = readMeta(storage);
  const entry = list.find((e) => e.id === id);
  if (cachesImpl && entry) {
    const cache = await cachesImpl.open(AUDIO_CACHE);
    // A file shared with another kept entry (e.g. a surah also in a
    // pack — not possible today, but cheap to respect) stays.
    const kept = new Set(list.filter((e) => e.id !== id).flatMap((e) => e.urls ?? []));
    await Promise.all((entry.urls ?? [entry.id])
      .filter((url) => !kept.has(url))
      .map((url) => cache.delete(url).catch(() => false)));
  }
  writeMeta(list.filter((e) => e.id !== id), storage);
  return true;
}

export const formatBytes = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return null;
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

// Play a library surah from its downloaded copy when present,
// else stream. Revokes the previous blob URL so long listening
// does not hold every surah in memory.
export async function playDownloaded(el, streamUrl, setPaused) {
  const blobUrl = await cachedBlobUrl(streamUrl).catch(() => null);
  URL.revokeObjectURL(el.dataset.b || '');
  el.dataset.b = blobUrl ?? '';
  el.src = blobUrl ?? streamUrl;
  el.play().then(() => setPaused(false)).catch(() => setPaused(true));
}
