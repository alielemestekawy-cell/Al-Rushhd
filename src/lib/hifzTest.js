// Hide-ayah memorization self-test (UI/UX P2-4, 2026-12-28).
// Pure logic only: the session (which ayahs are revealed) lives in
// App.jsx memory and is never stored; only the reader's own
// known / needs-review marks persist, on the device only. No cloud,
// no account, nothing is sent anywhere.

export const HIFZ_MARKS = ['known', 'review'];

const validRef = (surah, ayah) =>
  Number.isInteger(surah) && surah >= 1 && surah <= 114
  && Number.isInteger(ayah) && ayah >= 1 && ayah <= 286;

export const hifzKey = (surah, ayah) => `${surah}:${ayah}`;

// Stored marks: { "surah:ayah": "known" | "review" }. Anything else
// (old store, damaged value, invented reference) is dropped, so a
// corrupt store can never invent progress the reader did not make.
export const normalizeHifzMarks = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  for (const [key, mark] of Object.entries(value)) {
    const [surah, ayah] = String(key).split(':').map(Number);
    if (validRef(surah, ayah) && HIFZ_MARKS.includes(mark)) out[hifzKey(surah, ayah)] = mark;
    if (Object.keys(out).length >= 6236) break;
  }
  return out;
};

// Tapping the same mark again clears it; the other mark replaces it.
export const toggleHifzMark = (marks, surah, ayah, mark) => {
  const clean = normalizeHifzMarks(marks);
  if (!validRef(surah, ayah) || !HIFZ_MARKS.includes(mark)) return clean;
  const key = hifzKey(surah, ayah);
  if (clean[key] === mark) delete clean[key];
  else clean[key] = mark;
  return clean;
};

export const hifzMarkOf = (marks, surah, ayah) =>
  (validRef(surah, ayah) ? normalizeHifzMarks(marks)[hifzKey(surah, ayah)] ?? null : null);

// Counts for one surah (or the whole Qur'an when surah is omitted).
export const hifzStats = (marks, surah = null) => {
  const clean = normalizeHifzMarks(marks);
  let known = 0; let review = 0;
  for (const [key, mark] of Object.entries(clean)) {
    if (surah !== null && Number(key.split(':')[0]) !== surah) continue;
    if (mark === 'known') known += 1; else review += 1;
  }
  return { known, review };
};

// Clear only this surah's marks; other surahs keep theirs.
export const clearHifzSurah = (marks, surah) => {
  const clean = normalizeHifzMarks(marks);
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) return clean;
  return Object.fromEntries(Object.entries(clean)
    .filter(([key]) => Number(key.split(':')[0]) !== surah));
};

// Cue shown while an ayah is hidden: its first word only, so the
// reader recalls the rest. The remainder is what gets blurred.
export const ayahCue = (text) => {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return { cue: '', rest: words.join(' ') };
  return { cue: words[0], rest: words.slice(1).join(' ') };
};

// An ayah is hidden only inside a self-test session the reader
// started, until they reveal that ayah (or reveal the whole group).
// Outside the session nothing is ever hidden.
export const isAyahHidden = ({ session, revealed, ayah }) =>
  session === true && Number.isInteger(ayah) && !(revealed instanceof Set && revealed.has(ayah));
