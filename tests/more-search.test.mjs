import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  MORE_GROUPS,
  MORE_ITEM_IDS,
  matchesSearch,
  normalizeSearchText,
  parseAyahReference,
  searchDhikr,
  searchSections,
  searchSurahs,
  filterReciters,
} from '../src/lib/moreSearch.js';
import { RECITERS } from '../src/data/quran.js';
import reciterNamesAll from '../src/data/reciter-names-i18n.js';
import {
  chooseReciterSearch, clearReciterSearch, reciterSearchText,
} from '../src/lib/reciterPicker.js';

test('More is four titled groups holding the nineteen destinations once', () => {
  assert.deepEqual(MORE_GROUPS.map((g) => g.id), ['quran', 'trackers', 'tools', 'settings']);
  assert.deepEqual(MORE_GROUPS.map((g) => g.labelKey), [
    'moreGroupQuranWird', 'moreGroupTrackers', 'moreGroupTools', 'moreGroupSettingsTrust',
  ]);
  assert.equal(MORE_ITEM_IDS.length, 19);
  assert.equal(new Set(MORE_ITEM_IDS).size, 19);
  assert.deepEqual([...MORE_ITEM_IDS].sort(), [
    'adhan', 'audio', 'duas', 'family', 'feedback', 'greats', 'hisn', 'khatmah', 'lectures', 'library',
    'notifications', 'offline', 'qibla', 'quran', 'ramadan', 'settings',
    'todos', 'tracker', 'trust',
  ]);
});

test('bottom bar holds Tasbih beside Adhkar; Hisn lives inside More', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  // Ali, 2026-12-30: Tasbih in the bottom bar, Hisn inside More.
  assert.ok(app.includes("['adhkar', 'adhkar', 'adhkar'], ['tasbih', 'tasbih', 'beads'], ['more', 'more', 'more']"),
    'bottom bar must be home/wird/adhkar/tasbih/more');
  assert.ok(!app.includes("['hisn', 'hisn', 'hisn'], ['more'"), 'Hisn must leave the bottom bar');
  assert.ok(app.includes("['hisn', 'hisn', 'hisn']"), 'Hisn tile must exist in More');
  assert.ok(!MORE_ITEM_IDS.includes('tasbih') && MORE_ITEM_IDS.includes('hisn'));
  // Global search still reaches both, once each.
  assert.equal((app.match(/\{ id: 'tasbih', label: tr\('tasbih'\)/g) ?? []).length, 1);
  assert.ok(app.includes("hisn: ['chapter']"), 'Hisn search aliases must stay');
});

test('search folding ignores tashkeel and common Arabic variants', () => {
  assert.equal(normalizeSearchText('ٱلرَّحْمَٰنِ'), 'الرحمن');
  assert.equal(matchesSearch('الرحمن', 'بسم الله الرحمن الرحيم'), true);
  assert.equal(matchesSearch('صلاه', 'الصلاة'), true);
  assert.equal(matchesSearch('QIBLA', 'Qibla direction'), true);
  assert.equal(matchesSearch('زكاة', 'الصلاة'), false);
  assert.equal(matchesSearch('دخول المنزل', 'الذكر عند دخول المنزل'), true);
  assert.equal(matchesSearch('دخول المسجد', 'الذكر عند دخول المنزل'), false);
});

test('section search ranks exact and prefix labels first', () => {
  const sections = [
    { id: 'audio', label: 'Qur’an Audio Library', aliases: ['المكتبة الصوتية'] },
    { id: 'quran', label: 'Qur’an & Wird', aliases: ['القرآن الكريم والورد'] },
    { id: 'library', label: 'Islamic Library', aliases: ['المكتبة الإسلامية'] },
    { id: 'tasbih', label: 'Tasbih', aliases: ['السبحة'] },
  ];
  assert.deepEqual(searchSections('library', sections).map((s) => s.id), ['library', 'audio']);
  assert.deepEqual(searchSections('السبحة', sections).map((s) => s.id), ['tasbih']);
  assert.deepEqual(searchSections('قرآن', sections).map((s) => s.id), ['quran']);
  assert.deepEqual(searchSections('', sections), []);
  assert.deepEqual(searchSections('زكاة', sections), []);
});

const dhikrFixture = {
  sabah: [
    { id: 1, text: 'أعوذ بكلمات الله التامات من شر ما خلق' },
    { id: 2, text: 'سبحان الله وبحمده' },
  ],
  masa: [
    { id: 1, text: 'أعوذ بكلمات الله التامات من شر ما خلق' },
    { id: 3, text: 'أمسينا وأمسى الملك لله' },
  ],
  chapters: [
    {
      id: 27, title: 'أذكار الصباح والمساء', titleEn: 'Morning and evening',
      adhkar: [
        { id: 1, text: 'أعوذ بكلمات الله التامات من شر ما خلق' },
        { id: 4, text: 'اللهم بك أصبحنا وبك أمسينا' },
      ],
    },
    {
      id: 11, title: 'الذكر عند دخول المنزل', titleEn: 'Entering the home',
      adhkar: [{ id: 5, text: 'بسم الله ولجنا وبسم الله خرجنا' }],
    },
  ],
};

test('dhikr search dedupes by id and opens the first surface', () => {
  const { results, total } = searchDhikr('كلمات الله', dhikrFixture);
  assert.equal(total, 1);
  assert.equal(results[0].kind, 'dhikr');
  assert.equal(results[0].surface, 'adhkar');
  assert.equal(results[0].adhkarKind, 'sabah');
  assert.equal(results[0].index, 0);
});

test('dhikr search reaches Hisn-only items and matching chapters', () => {
  const item = searchDhikr('ولجنا', dhikrFixture);
  assert.equal(item.total, 1);
  assert.deepEqual(
    [item.results[0].surface, item.results[0].chapterIdx, item.results[0].index],
    ['hisn', 1, 0],
  );
  const chapter = searchDhikr('دعاء دخول المنزل', dhikrFixture);
  assert.equal(chapter.results[0].kind, 'chapter');
  assert.equal(chapter.results[0].chapterIdx, 1);
  const limited = searchDhikr('الله', { ...dhikrFixture, limit: 2 });
  assert.equal(limited.results.length, 2);
  assert.ok(limited.total > 2);
});

test('surah search matches name, transliteration and number', () => {
  const surahs = [
    { n: 1, name: 'الفاتحة', englishName: 'Al-Fatiha' },
    { n: 2, name: 'البقرة', englishName: 'Al-Baqara' },
    { n: 18, name: 'الكهف', englishName: 'Al-Kahf' },
  ];
  const fields = (s) => [s.name, s.englishName, String(s.n)];
  assert.deepEqual(searchSurahs('الكهف', surahs, fields).map((s) => s.n), [18]);
  assert.deepEqual(searchSurahs('kahf', surahs, fields).map((s) => s.n), [18]);
  assert.deepEqual(searchSurahs('2', surahs, fields).map((s) => s.n), [2]);
});

test('ayah references parse numeric, Arabic digits and surah names', () => {
  const counts = [7, 286, 200];
  counts[17] = 110;
  const surahs = [
    { n: 2, name: 'البقرة', englishName: 'Al-Baqara' },
    { n: 18, name: 'الكهف', englishName: 'Al-Kahf' },
  ];
  assert.deepEqual(parseAyahReference('2:255', counts, surahs), { surah: 2, ayah: 255 });
  assert.deepEqual(parseAyahReference('٢:٢٥٥', counts, surahs), { surah: 2, ayah: 255 });
  assert.deepEqual(parseAyahReference('البقرة 255', counts, surahs), { surah: 2, ayah: 255 });
  assert.deepEqual(parseAyahReference('سورة الكهف 10', counts, surahs), { surah: 18, ayah: 10 });
  assert.deepEqual(parseAyahReference('Al-Kahf 10', counts, surahs), { surah: 18, ayah: 10 });
  assert.equal(parseAyahReference('2:999', counts, surahs), null);
  assert.equal(parseAyahReference('999:1', counts, surahs), null);
  assert.equal(parseAyahReference('الرحمن', counts, surahs), null);
  assert.equal(parseAyahReference('', counts, surahs), null);
});

test('reciter search filters by Arabic, English and folded spellings', () => {
  const items = RECITERS.map((r, i) => ({ value: i, reciter: r }));
  const fields = ({ reciter }) => [reciter.name, reciter.nameEn];
  assert.equal(items.length, 174);
  assert.ok(items.every(({ reciter }) => reciter.nameEn), 'every reciter search in English');
  // Arabic without hamza finds أحمد names; English finds the same people.
  const arabic = filterReciters(items, 'احمد الحواشي', fields, items[0]);
  assert.deepEqual(arabic.matches.map((x) => x.reciter.name), ['أحمد الحواشي']);
  const english = filterReciters(items, 'hawashi', fields, items[0]);
  assert.deepEqual(english.matches.map((x) => x.reciter.name), ['أحمد الحواشي']);
  // Tashkeel in the query does not matter.
  assert.equal(filterReciters(items, 'أَحْمَد', fields, items[0]).matches.length,
    filterReciters(items, 'احمد', fields, items[0]).matches.length);
});

test('reciter search keeps the current selection visible and clears to the full list', () => {
  const items = RECITERS.map((r, i) => ({ value: i, reciter: r }));
  const fields = ({ reciter }) => [reciter.name, reciter.nameEn];
  const current = items[0];
  const filtered = filterReciters(items, 'العفاسي', fields, current);
  assert.ok(filtered.matches.length >= 1);
  assert.equal(filtered.options[0], current, 'current pinned first when it does not match');
  assert.equal(filtered.options.length, filtered.matches.length + 1);
  const none = filterReciters(items, 'اسم غير موجود أبدًا', fields, current);
  assert.deepEqual(none.matches, []);
  assert.deepEqual(none.options, [current], 'no results still shows the current selection');
  const cleared = filterReciters(items, '', fields, current);
  assert.equal(cleared.options.length, 174);
  assert.equal(filterReciters(items, '   ', fields, current).options.length, 174);
});

test('search folding ignores Latin accents too', () => {
  assert.equal(matchesSearch('recitateur', 'Récitateur'), true);
  assert.equal(normalizeSearchText('Qâri'), 'qari');
});

test('reciter search matches names in all 15 languages', () => {
  const items = RECITERS.map((r, i) => ({ value: i, reciter: r }));
  const fields = ({ reciter }) => [reciter.name, reciter.nameEn,
    ...(reciterNamesAll.reciters[String(reciter.id)] ?? [])];
  assert.equal(Object.keys(reciterNamesAll.reciters).length, 174);
  assert.equal(Object.keys(reciterNamesAll.sync).length, 3);
  // Malayalam, Urdu and Filipino spellings find Ahmad al-Hawashi.
  for (const query of ['അഹ്മദ് അൽ-ഹവാശി', 'احمد الحواشی', 'Ahmed al-Hawachi']) {
    assert.deepEqual(
      filterReciters(items, query, fields, items[0]).matches.map((x) => x.reciter.name),
      ['أحمد الحواشي'], query);
  }
  // Synced reciters carry every language too.
  const syncFields = ({ reciter }) => [reciter.name, ...(reciterNamesAll.sync[reciter.id] ?? [])];
  const syncItems = [{ value: 'ar.alafasy', reciter: { id: 'ar.alafasy', name: 'مشاري راشد العفاسي' } }];
  assert.equal(filterReciters(syncItems, 'മിശാരി റാശിദ്', syncFields, syncItems[0]).matches.length, 1);
});

test('mobile reciter list clears the name and choosing a result changes the reciter', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const picker = await readFile(new URL('../src/components/ReciterPicker.jsx', import.meta.url), 'utf8');
  // Android Chrome (browser and installed PWA) broke the native
  // <datalist>: the arrow opened nothing and the current name could
  // not be cleared. The library list is app-built instead.
  assert.ok(!/<datalist[\s>]/.test(picker));
  assert.ok(picker.includes('role="listbox"'));
  assert.ok(picker.includes('role="option"'));
  assert.ok(picker.includes('onClick={() => choose(item)}'));
  assert.ok(picker.includes('onClick={clear}'));
  assert.ok(picker.includes('aria-expanded={open}'));
  assert.ok(picker.includes("e.key === 'Enter'"));
  // Quran section: both synced pickers (one shared syncedPicker
  // element, rendered in both places) have no search at all.
  assert.equal((app.match(/search=\{false\}/g) ?? []).length, 1);
  assert.equal((app.match(/\{syncedPicker\(\)\}/g) ?? []).length, 2);
  assert.ok(!app.includes('syncReciterQuery'));
  // Clearing really empties the box (it must not fall back to the
  // current name) and opens the full list for a fresh name.
  const items = RECITERS.map((r, i) => ({ value: i, reciter: r }));
  const fields = ({ reciter }) => [reciter.name, reciter.nameEn];
  const cleared = clearReciterSearch();
  assert.deepEqual(cleared, { draft: '', query: '', open: true });
  assert.equal(reciterSearchText(cleared.draft, items[0].reciter.name), '');
  assert.equal(filterReciters(items, cleared.query, fields, items[0]).matches.length, 174);
  // Typing after the clear resolves to al-Minshawi, and choosing
  // that result selects him — not the previously current reciter —
  // then the box shows his name with the list closed.
  const found = filterReciters(items, 'المنشاوي', fields, items[0]).matches;
  assert.ok(found.length >= 1 && found.every((x) => x.reciter.name.includes('المنشاوي')));
  const chosen = chooseReciterSearch(found[0]);
  assert.equal(chosen.value, found[0].value);
  assert.notEqual(chosen.value, items[0].value);
  assert.deepEqual(
    { draft: chosen.draft, query: chosen.query, open: chosen.open },
    { draft: null, query: '', open: false },
  );
  assert.equal(reciterSearchText(chosen.draft, found[0].reciter.name), found[0].reciter.name);
});
