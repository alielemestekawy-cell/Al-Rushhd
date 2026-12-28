// "I feel…" entry (UI/UX P2-2): a feeling is only a doorway into
// existing Hisn al-Muslim chapters. This module holds no dua text of
// its own — every entry it returns is an item object taken verbatim
// from the Hisn data the app already ships, with its own source,
// repeat count and meaning, so nothing is invented or reworded here.
// Chapter numbers are Hisn chapter ids (data/hisn.js HISN_CHAPTERS).
export const FEELINGS = [
  { id: 'worry', labelKey: 'feelingWorry', chapters: [34] }, // دعاء الهم والحزن
  { id: 'distress', labelKey: 'feelingDistress', chapters: [35, 46] }, // الكرب / ما لا يرضاه
  { id: 'fear', labelKey: 'feelingFear', chapters: [126, 39] }, // الفزع / خاف قومًا
  { id: 'anger', labelKey: 'feelingAnger', chapters: [82] }, // الغضب
  { id: 'debt', labelKey: 'feelingDebt', chapters: [41] }, // قضاء الدين
  { id: 'difficult', labelKey: 'feelingDifficult', chapters: [43] }, // استصعب عليه أمر
  { id: 'repentance', labelKey: 'feelingRepentance', chapters: [44, 129] }, // أذنب / الاستغفار والتوبة
  { id: 'whispers', labelKey: 'feelingWhispers', chapters: [40, 42, 45] }, // الوسوسة وطرد الشيطان
  { id: 'pain', labelKey: 'feelingPain', chapters: [124] }, // وجع في الجسد
  { id: 'calamity', labelKey: 'feelingCalamity', chapters: [53] }, // أصيب بمصيبة
  { id: 'lonely', labelKey: 'feelingLonely', chapters: [30, 31] }, // الفزع في النوم والوحشة / الرؤيا
  { id: 'decision', labelKey: 'feelingDecision', chapters: [26] }, // الاستخارة
  { id: 'injustice', labelKey: 'feelingInjustice', chapters: [37, 36] }, // ظلم السلطان / لقاء العدو
  { id: 'joy', labelKey: 'feelingJoy', chapters: [123, 106] }, // أمر يسره
];

export const feelingById = (id) => FEELINGS.find((feeling) => feeling.id === id) ?? null;

// Unknown or corrupt selection means "no feeling chosen", never a
// guessed one.
export const normalizeFeeling = (id) => (feelingById(id) ? id : null);

// Entries for one feeling, in chapter order, each pointing back to
// its exact chapter/item so counters, favorites and the chapter
// button all act on the same Hisn item. A dhikr that appears in two
// mapped chapters is shown once. Missing chapters/items are skipped
// rather than replaced with anything invented.
export function feelingEntries(feelingId, chapters) {
  const feeling = feelingById(feelingId);
  if (!feeling || !Array.isArray(chapters)) return [];
  const seen = new Set();
  const out = [];
  for (const chapterId of feeling.chapters) {
    const chapterIdx = chapters.findIndex(
      (chapter, index) => Number(chapter?.id ?? index + 1) === chapterId,
    );
    if (chapterIdx === -1) continue;
    const chapter = chapters[chapterIdx];
    (chapter.adhkar ?? []).forEach((item, itemIdx) => {
      const key = String(item?.id ?? `${chapterIdx}:${itemIdx}`);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ item, chapter, chapterIdx, itemIdx });
    });
  }
  return out;
}
