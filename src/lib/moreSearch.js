// Organized "More" + one global search (UI/UX P0-2, 2026-12-28).
//
// The seventeen More destinations used to be one flat 15-tile grid —
// the heaviest navigation point in the app. They now sit in four
// titled groups, and one search at the top of More reaches any
// section, any dhikr (morning/evening or Hisn chapter), any surah,
// and any ayah (by text through the existing verse search, or by a
// direct reference such as 2:255). Pure helpers only: App.jsx owns
// state, lazy data and navigation, so this logic is unit-tested.

export const MORE_GROUPS = [
  {
    id: 'quran',
    labelKey: 'moreGroupQuranWird',
    items: ['quran', 'audio', 'lectures', 'khatmah', 'family', 'library'],
  },
  {
    id: 'trackers',
    labelKey: 'moreGroupTrackers',
    items: ['tracker', 'ramadan', 'todos'],
  },
  {
    id: 'tools',
    labelKey: 'moreGroupTools',
    items: ['hisn', 'duas', 'adhan', 'qibla', 'greats'],
  },
  {
    id: 'settings',
    labelKey: 'moreGroupSettingsTrust',
    items: ['notifications', 'offline', 'trust', 'feedback', 'settings'],
  },
];

export const MORE_ITEM_IDS = MORE_GROUPS.flatMap((group) => group.items);

// Search ignores Arabic vowel/Uthmani marks and common letter
// variants, so a section or dhikr is found whether typed with
// tashkeel or without it. Same folding the adhkar search already
// used; kept here so global search and its tests share one rule.
export const normalizeSearchText = (value) => String(value ?? '')
  .normalize('NFKD')
  .replace(/[\u0300-\u036F\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '')
  .replace(/[إأآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/ؤ/g, 'و')
  .replace(/ئ/g, 'ي')
  .toLowerCase()
  .replace(/\s+/g, ' ')
  .trim();

export const matchesSearch = (query, ...fields) => {
  const needle = normalizeSearchText(query);
  if (!needle) return true;
  const haystack = normalizeSearchText(fields.flat(Infinity).join(' '));
  // Every typed word must appear, in any order: "دعاء دخول المنزل"
  // finds the chapter "الذكر عند دخول المنزل" instead of demanding
  // the exact phrase.
  return needle.split(' ').every((word) => haystack.includes(word));
};

const rankOf = (needle, fields) => {
  let best = Infinity;
  for (const field of fields.flat(Infinity)) {
    const text = normalizeSearchText(field);
    if (!text) continue;
    if (text === needle) best = Math.min(best, 0);
    else if (text.startsWith(needle)) best = Math.min(best, 1);
    else if (text.split(' ').some((word) => word.startsWith(needle))) best = Math.min(best, 2);
    else if (text.includes(needle)) best = Math.min(best, 3);
  }
  return best;
};

// Sections: [{ id, label, icon, aliases? }] in display order.
// Exact and prefix label matches come first; original order breaks
// ties so the result list is stable while typing.
export function searchSections(query, sections, limit = 8) {
  const needle = normalizeSearchText(query);
  if (!needle) return [];
  return (Array.isArray(sections) ? sections : [])
    .map((section, index) => ({
      section,
      index,
      rank: rankOf(needle, [section?.label ?? '', section?.aliases ?? [], section?.id ?? '']),
    }))
    .filter(({ rank }) => rank !== Infinity)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, Math.max(0, limit))
    .map(({ section }) => section);
}

// Dhikr results across morning/evening adhkar and every Hisn
// chapter. The same dhikr id appears in several lists; it is one
// result, opening where it was first found (morning, then evening,
// then Hisn). A chapter whose title matches is its own result.
// `fieldsFor(item)` supplies the searchable fields (text, meaning,
// transliteration, source, virtue — localized by the caller);
// `chapterTitleFor(chapter)` the localized chapter title.
export function searchDhikr(query, {
  sabah = [], masa = [], chapters = [], fieldsFor, chapterTitleFor, limit = 12,
} = {}) {
  const needle = normalizeSearchText(query);
  if (!needle) return { results: [], total: 0 };
  const fields = typeof fieldsFor === 'function' ? fieldsFor : (item) => [item?.text ?? ''];
  const chapterTitle = typeof chapterTitleFor === 'function'
    ? chapterTitleFor
    : (chapter) => chapter?.title ?? '';
  const seen = new Set();
  const all = [];
  const pushItem = (item, destination) => {
    if (!item || !matchesSearch(needle, fields(item))) return;
    const key = item.id != null ? `id:${item.id}` : `text:${normalizeSearchText(item.text)}`;
    if (seen.has(key)) return;
    seen.add(key);
    all.push({ kind: 'dhikr', item, ...destination });
  };
  (Array.isArray(sabah) ? sabah : []).forEach((item, index) =>
    pushItem(item, { surface: 'adhkar', adhkarKind: 'sabah', index }));
  (Array.isArray(masa) ? masa : []).forEach((item, index) =>
    pushItem(item, { surface: 'adhkar', adhkarKind: 'masa', index }));
  (Array.isArray(chapters) ? chapters : []).forEach((chapter, chapterIdx) => {
    // Chapter titles say "الذكر عند…" where users type "دعاء…"
    // (and vice versa); search both wordings of the title.
    const titleVariants = [chapter?.title ?? '', chapterTitle(chapter) ?? '']
      .flatMap((title) => [title,
        String(title).replace(/الذكر/g, 'الدعاء').replace(/أذكار/g, 'أدعية'),
        String(title).replace(/الدعاء/g, 'الذكر').replace(/أدعية/g, 'أذكار')]);
    if (matchesSearch(needle, ...titleVariants, chapter?.titleEn ?? '')) {
      all.push({ kind: 'chapter', chapter, chapterIdx, surface: 'hisn' });
    }
    (Array.isArray(chapter?.adhkar) ? chapter.adhkar : []).forEach((item, index) =>
      pushItem(item, { surface: 'hisn', chapter, chapterIdx, index }));
  });
  return { results: all.slice(0, Math.max(0, limit)), total: all.length };
}

// Surahs by number, Arabic name, transliteration or localized
// meaning (`fieldsFor(surah)`), exact/prefix first.
export function searchSurahs(query, surahs, fieldsFor, limit = 8) {
  const needle = normalizeSearchText(query);
  if (!needle) return [];
  const fields = typeof fieldsFor === 'function'
    ? fieldsFor
    : (surah) => [surah?.name ?? '', surah?.englishName ?? '', String(surah?.n ?? '')];
  return (Array.isArray(surahs) ? surahs : [])
    .map((surah, index) => ({ surah, index, rank: rankOf(needle, fields(surah)) }))
    .filter(({ rank }) => rank !== Infinity)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, Math.max(0, limit))
    .map(({ surah }) => surah);
}

const westernDigits = (value) => String(value ?? '')
  .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
  .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0));

// Direct ayah reference: "2:255", "2/255", "2 255", Arabic-Indic
// digits, or a surah name plus ayah number ("البقرة 255",
// "Al-Baqara 255", "سورة الكهف 10"). Validated against the real
// ayah counts; anything else returns null and falls through to the
// text search. `surahFields(surah)` supplies searchable names.
export function parseAyahReference(query, ayahCounts, surahs = [], surahFields) {
  const raw = westernDigits(query).trim();
  if (!raw || !Array.isArray(ayahCounts)) return null;
  const valid = (surah, ayah) => (
    Number.isInteger(surah) && surah >= 1 && surah <= 114
    && Number.isInteger(ayah) && ayah >= 1 && ayah <= (ayahCounts[surah - 1] || 0)
      ? { surah, ayah }
      : null
  );
  const numeric = raw.match(/^(\d{1,3})\s*[:/\- ]\s*(\d{1,3})$/);
  if (numeric) return valid(Number(numeric[1]), Number(numeric[2]));
  const named = raw.match(/^(.+?)\s+(\d{1,3})$/);
  if (!named) return null;
  const namePart = normalizeSearchText(named[1])
    .replace(/^(سورة|سوره|surah|surat|sura)\s+/, '')
    .replace(/^ال/, '');
  if (!namePart) return null;
  const fields = typeof surahFields === 'function'
    ? surahFields
    : (surah) => [surah?.name ?? '', surah?.englishName ?? ''];
  for (const surah of Array.isArray(surahs) ? surahs : []) {
    const names = fields(surah).flat(Infinity).map((name) =>
      normalizeSearchText(name).replace(/^(سورة|سوره|surah|surat|sura)\s+/, '').replace(/^ال/, ''));
    if (names.includes(namePart)) return valid(Number(surah?.n), Number(named[2]));
  }
  return null;
}

// Reciter picker search (Ali, 2026-12-29): typing a favourite
// reciter's name filters the 174-name audio-library list (and the
// synced-recitation lists) instead of scrolling it. `fieldsFor(item)`
// supplies the searchable names — interface language, Arabic and
// English — folded by the same rule above, so hamza/tashkeel and
// Latin accents never matter. The current selection always stays in
// `options` (first, when it does not match) so the picker never
// loses or silently changes it; clearing the query returns the full
// list. `matches` excludes that pinned current item, so an empty
// `matches` with a query means a calm "no results".
export function filterReciters(items, query, fieldsFor, current) {
  const list = Array.isArray(items) ? items : [];
  const needle = normalizeSearchText(query);
  if (!needle) return { matches: list, options: list };
  const matches = list.filter((item) => matchesSearch(query, fieldsFor(item)));
  const options = current != null && list.includes(current) && !matches.includes(current)
    ? [current, ...matches]
    : matches;
  return { matches, options };
}
