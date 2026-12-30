// Sermons & lectures (خطب ومحاضرات) — one section per sheikh, added
// only with written permission from the rights holder. First section
// (2026-12-30): Sheikh Abdulaziz ibn Baz, by permission of his
// foundation: transfer from binbaz.org.sa is allowed for every Muslim
// provided the source is named and the content is kept whole, without
// alteration or harmful excerpting. So Rushd streams the complete
// recording from the official files host, names the source in the
// section and on every item, and links each item's original page.
// Nothing is copied or re-hosted. Pure helpers only; App.jsx owns
// playback state and the lazy section component owns browsing.

export const LECTURE_SOURCE_NAME = 'موقع الإمام ابن باز';
export const LECTURE_SOURCE_HOST = 'binbaz.org.sa';
export const LECTURE_FILES_HOST = 'files.zadapps.info';
export const LECTURE_POSITIONS_KEY = 'rushd-lecture-positions-v1';

// Only the official item page and the official files host may ever be
// linked/played; anything else in the index is dropped, never played.
export const isLecturePageUrl = (url) => {
  try {
    const u = new URL(String(url ?? ''));
    return u.protocol === 'https:' && u.hostname === LECTURE_SOURCE_HOST
      && /^\/audios\/\d+\//.test(u.pathname);
  } catch { return false; }
};
export const isLectureAudioUrl = (url) => {
  try {
    const u = new URL(String(url ?? ''));
    return u.protocol === 'https:' && u.hostname === LECTURE_FILES_HOST
      && u.pathname.startsWith('/binbaz.org.sa/')
      && /\.mp3$/i.test(decodeURIComponent(u.pathname));
  } catch { return false; }
};

const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim();

/** Normalize the lazy index; malformed items are dropped, not shown.
    Accepts the compact tuple form shipped in data/binbaz-lectures.js
    and plain objects (tests, future sheikhs). */
export function normalizeLectures(raw) {
  const series = (Array.isArray(raw) ? raw : [])
    .map((entry) => {
      const s = Array.isArray(entry)
        ? { id: entry[0], title: entry[1], items: entry[2] }
        : entry;
      return {
        id: Number(s?.id) || 0,
        title: clean(s?.title),
        items: (Array.isArray(s?.items) ? s.items : [])
          .map((rawItem) => {
            const it = Array.isArray(rawItem)
              ? { id: rawItem[0], title: rawItem[1], page: rawItem[2], audio: rawItem[3] }
              : rawItem;
            return {
              id: Number(it?.id) || 0,
              title: clean(it?.title),
              page: clean(it?.page),
              audio: clean(it?.audio),
              seriesId: Number(s?.id) || 0,
              seriesTitle: clean(s?.title),
            };
          })
          .filter((it) => it.id > 0 && it.title && isLecturePageUrl(it.page) && isLectureAudioUrl(it.audio)),
      };
    })
    .filter((s) => s.id > 0 && s.title && s.items.length > 0);
  return series;
}

const fold = (value) => String(value ?? '')
  .normalize('NFKD')
  .replace(/[\u0300-\u036F\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .toLowerCase().replace(/\s+/g, ' ').trim();

/** Title search across the sheikh's series; every word must match. */
export function searchLectures(series, query) {
  const needle = fold(query);
  const all = (Array.isArray(series) ? series : []).flatMap((s) => s.items ?? []);
  if (!needle) return all;
  const words = needle.split(' ');
  return all.filter((it) => {
    const hay = fold(`${it.title} ${it.seriesTitle ?? ''}`);
    return words.every((w) => hay.includes(w));
  });
}

/** Previous/next item inside the playing queue (a series or results). */
export function adjacentLecture(queue, currentId, delta) {
  const list = Array.isArray(queue) ? queue : [];
  const i = list.findIndex((it) => it?.id === currentId);
  if (i < 0) return null;
  return list[i + delta] ?? null;
}

// Resume positions, local only: { [lectureId]: seconds }. A position
// near the start or the end is not worth resuming.
export function parseLecturePositions(raw) {
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      const id = Number(k); const sec = Number(v);
      if (Number.isInteger(id) && id > 0 && Number.isFinite(sec) && sec > 5) out[id] = Math.floor(sec);
    }
    return out;
  } catch { return {}; }
}
export function withLecturePosition(positions, id, seconds, duration) {
  const out = { ...parseLecturePositions(positions) };
  const sec = Number(seconds); const dur = Number(duration);
  if (!Number.isInteger(Number(id)) || Number(id) <= 0) return out;
  if (Number.isFinite(sec) && sec > 5 && !(Number.isFinite(dur) && dur > 0 && sec >= dur - 10)) {
    out[Number(id)] = Math.floor(sec);
  } else {
    delete out[Number(id)];
  }
  return out;
}
export function resumeSecond(positions, id, duration) {
  const sec = parseLecturePositions(positions)[Number(id)] ?? 0;
  const dur = Number(duration);
  if (!sec) return 0;
  if (Number.isFinite(dur) && dur > 0 && sec >= dur - 10) return 0;
  return sec;
}
