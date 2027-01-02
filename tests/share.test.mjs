import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHARE_URL, shareBody, shareOrCopy } from '../src/lib/share.js';
import { fitShareText, shareImageOrFallback, wrapShareText } from '../src/lib/shareImage.js';
import {
  AUDIO_SHARE_SECONDS, clipByteRange, findMp3FrameOffset, pickVideoMimeType,
  shareVideoFile, videoFileName, plainVideoMime,
} from '../src/lib/shareAudioVideo.js';
import { shouldCountTap } from '../src/lib/haptics.js';

test('shared body is the dhikr, its source and the app tagline', () => {
  assert.equal(
    shareBody({ text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', source: 'صحيح مسلم 2692', app: 'تطبيق رشد - رفيقك في اليوم والليلة' }),
    'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ\nصحيح مسلم 2692\nتطبيق رشد - رفيقك في اليوم والليلة',
  );
  // Missing source/app lines are dropped, never blank lines.
  assert.equal(shareBody({ text: 'ذكر', source: '', app: null }), 'ذكر');
  assert.equal(SHARE_URL, 'https://rushd.day');
});

test('Figure of the Day shares name, summary, Greats source and tagline', async () => {
  const source = 'القائمة والترتيب من الطبعة العاشرة لكتاب «مائة من عظماء أمة الإسلام غيروا مجرى التاريخ» لجهاد الترباني، والملخصات أصلية الصياغة.';
  assert.equal(
    shareBody({ heading: 'أبو يوسف يعقوب المنصور الماريني', text: 'ملخص الشخصية', source, app: 'تطبيق رشد - رفيقك في اليوم والليلة' }),
    `أبو يوسف يعقوب المنصور الماريني\nملخص الشخصية\n${source}\nتطبيق رشد - رفيقك في اليوم والليلة`,
  );
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.ok(app.includes("title={tr('personOfDay')}"), 'Figure of the Day share button missing');
  assert.ok(app.includes('heading={personName} text={personSummary} source={tr(\'greatsSourceNote\')}'),
    'figure share must carry name, summary and the Greats source note');
  // The heading reaches the drawn image and the text fallback alike.
  let got = null;
  let fileArgs = null;
  const file = { name: 'rushd-share.png', type: 'image/png' };
  const nav = { canShare: () => true, share: async (d) => { got = d; } };
  assert.equal(await shareImageOrFallback({
    title: 'شخصية اليوم', heading: 'الاسم', text: 'الملخص', source, app: 'تطبيق رشد - رفيقك في اليوم والليلة',
    nav, makeFile: async (args) => { fileArgs = args; return file; },
  }), 'shared');
  assert.equal(fileArgs.heading, 'الاسم');
  assert.ok(got.text.startsWith('الاسم\nالملخص\n'));
  assert.equal(got.url, undefined);
  assert.ok(got.text.includes('https://rushd.day'));
});

test('native share sheet receives title, text and the rushd.day link', async () => {
  let got = null;
  const nav = { share: async (data) => { got = data; } };
  assert.equal(await shareOrCopy({ title: 'رشد', text: 'ذكر\nمصدر', nav }), 'shared');
  assert.deepEqual(got, { title: 'رشد', text: 'ذكر\nمصدر', url: 'https://rushd.day' });
});

test('without native sharing the text and link are copied instead', async () => {
  let copied = null;
  const nav = { clipboard: { writeText: async (t) => { copied = t; } } };
  assert.equal(await shareOrCopy({ title: 'رشد', text: 'ذكر\nمصدر', nav }), 'copied');
  assert.equal(copied, 'ذكر\nمصدر\nhttps://rushd.day');
});

test('closing the share sheet never falls through to copying', async () => {
  let copied = false;
  const nav = {
    share: async () => { const e = new Error('cancel'); e.name = 'AbortError'; throw e; },
    clipboard: { writeText: async () => { copied = true; } },
  };
  assert.equal(await shareOrCopy({ title: 'رشد', text: 'ذكر', nav }), 'aborted');
  assert.equal(copied, false);
});

test('share button exists on Hourly Light and every dhikr surface, and its press never counts', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  // One button component, one dhikr helper used by morning/evening,
  // feelings, favorites and the Hisn chapter, plus Hourly Light.
  assert.equal((app.match(/\{dhikrShare\((?:a|item)\)\}/g) ?? []).length, 4);
  assert.ok(app.includes("title={tr('lightOfHour')}"), 'Hourly Light share button missing');
  assert.ok(app.includes('className="adhkar-voice-btn share-btn"'), 'share button must be a real button');
  assert.ok(app.includes("import('./lib/shareImage.js')"), 'share image module must lazy-load');
  // A press on any button (the share button included) is a control
  // tap, so the full-area counter must not count it.
  const buttonTarget = { closest: (sel) => (sel.includes('button') ? {} : null) };
  assert.equal(shouldCountTap({ target: buttonTarget, button: 0 }, { getSelection: () => '' }), false);
});

test('long text shrinks to fit the story image with no word cut', () => {
  const long = Array.from({ length: 220 }, (_, i) => `كلمة${i}`).join(' ');
  // Fake measure: 0.5em per character at the given size.
  const fitted = fitShareText(long, (size) => (t) => t.length * size * 0.5,
    { maxWidth: 880, maxHeight: 1100 });
  assert.ok(fitted.fontSize < 84, 'long text must shrink');
  assert.ok(fitted.height <= 1100, 'fitted text must fit its area');
  assert.equal(fitted.lines.join(' '), long, 'no word may be dropped');
  // Short text stays large; an over-long single word is split, not cut.
  const short = fitShareText('سبحان الله', (size) => (t) => t.length * size * 0.5,
    { maxWidth: 880, maxHeight: 1100 });
  assert.equal(short.fontSize, 84);
  const word = 'x'.repeat(300);
  assert.equal(wrapShareText(word, (t) => t.length * 10, 200).join(''), word);
});

test('share sends the drawn image file with text and link', async () => {
  let got = null;
  const file = { name: 'rushd-share.png', type: 'image/png' };
  const nav = {
    canShare: (d) => d.files?.[0] === file,
    share: async (d) => { got = d; },
  };
  const result = await shareImageOrFallback({
    title: 'رشد', text: 'ذكر', source: 'مصدر', app: 'تطبيق رشد - رفيقك في اليوم والليلة',
    nav, makeFile: async () => file,
  });
  assert.equal(result, 'shared');
  assert.deepEqual(got.files, [file]);
  // No url field beside files: some Android Chrome builds reject
  // that payload and silently download instead of sharing.
  assert.equal(got.url, undefined);
  assert.ok(got.text.includes('https://rushd.day'));
  assert.ok(got.text.includes('ذكر') && got.text.includes('مصدر'));
});

test('without file sharing it falls back to text share, then copy', async () => {
  const file = { name: 'rushd-share.png' };
  let got = null;
  const textNav = { canShare: () => false, share: async (d) => { got = d; } };
  assert.equal(await shareImageOrFallback({
    title: 'رشد', text: 'ذكر', source: '', app: 'رشد', nav: textNav, makeFile: async () => file,
  }), 'shared');
  assert.equal(got.files, undefined);
  assert.equal(got.url, 'https://rushd.day');
  // Image generation failing also falls back, to copying here.
  let copied = null;
  const copyNav = { clipboard: { writeText: async (t) => { copied = t; } } };
  assert.equal(await shareImageOrFallback({
    title: 'رشد', text: 'ذكر', source: '', app: 'رشد', nav: copyNav,
    makeFile: async () => { throw new Error('no-canvas'); },
  }), 'copied');
  assert.ok(copied.includes('ذكر') && copied.includes('https://rushd.day'));
});

test('closing the image share sheet never falls through to copying', async () => {
  let copied = false;
  const nav = {
    canShare: () => true,
    share: async () => { const e = new Error('cancel'); e.name = 'AbortError'; throw e; },
    clipboard: { writeText: async () => { copied = true; } },
  };
  assert.equal(await shareImageOrFallback({
    title: 'رشد', text: 'ذكر', source: '', app: 'رشد', nav,
    makeFile: async () => ({ name: 'rushd-share.png' }),
  }), 'aborted');
  assert.equal(copied, false);
});

test('Ramadan countdown shares a story image from home card and Ramadan page', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.equal((app.match(/\{ramadanShareButton\}/g) ?? []).length, 2);
  assert.ok(app.includes("title={tr('ramadanCountdown')} heading={tr('ramadanCountdown')}"));
  assert.ok(app.includes("tr('daysUntilRamadan')"), 'countdown share must name days remaining');
  assert.ok(app.includes("tr('ramadanStartsOn')"), 'countdown share must carry calculated Ramadan start');
  for (const lang of ['ar','en','ur','bn','ml','hi','fil','fr','es','tr','fa','id','ms','sw','ne']) {
    const dict = readFileSync(new URL(`../src/i18n/${lang}.js`, import.meta.url), 'utf8');
    for (const key of ['ramadanCountdown','daysUntilRamadan','ramadanStartsOn','share','tagline']) {
      assert.ok(dict.includes(`"${key}"`), `${lang} missing ${key}`);
    }
  }
});

test('recitation share video prefers MP4 and caps the fetched bytes', () => {
  assert.equal(AUDIO_SHARE_SECONDS, 30);
  const mp4 = pickVideoMimeType((t) => t === 'video/mp4' || t.includes('webm'));
  assert.equal(mp4, 'video/mp4');
  assert.equal(videoFileName(mp4), 'rushd-recitation.mp4');
  const webm = pickVideoMimeType((t) => t.includes('vp8'));
  assert.equal(webm, 'video/webm;codecs=vp8,opus');
  assert.equal(videoFileName(webm), 'rushd-recitation.webm');
  assert.equal(pickVideoMimeType(null), '');
  // Mid-surah clip: range starts near the position, never whole file.
  const range = clipByteRange({ startAt: 1800, duration: 3600, totalBytes: 60_000_000 });
  assert.equal(range.startByte, 30_000_000);
  assert.ok(range.endByte - range.startByte <= 2_500_000);
  assert.deepEqual(clipByteRange({ startAt: 0 }), { startByte: 0, endByte: 2_499_999 });
});

test('mp3 frame scan resyncs a mid-file range', () => {
  const bytes = new Uint8Array([0x00, 0x11, 0xff, 0xfb, 0x90, 0x00, 0x01]);
  assert.equal(findMp3FrameOffset(bytes), 2);
  assert.equal(findMp3FrameOffset(new Uint8Array([1, 2, 3, 4])), -1);
});

test('prepared recitation video shares as a file, else downloads', async () => {
  const file = { name: 'rushd-recitation.mp4', type: 'video/mp4' };
  let got = null;
  const nav = { canShare: (d) => d.files?.[0] === file, share: async (d) => { got = d; } };
  assert.equal(await shareVideoFile(file, {
    title: 'مشاركة التلاوة', heading: '10. يونس', text: 'محمود خليل الحصري',
    source: 'المكتبة الصوتية للقرآن', app: 'تطبيق رشد - رفيقك في اليوم والليلة', nav,
  }), 'shared');
  assert.deepEqual(got.files, [file]);
  // No url field beside files: some Android Chrome builds reject
  // that payload and silently download instead of sharing.
  assert.equal(got.url, undefined);
  assert.ok(got.text.includes('https://rushd.day'));
  assert.ok(got.text.includes('يونس') && got.text.includes('الحصري'));
  // Closing the sheet is not a failure and downloads nothing.
  const abortNav = {
    canShare: () => true,
    share: async () => { const e = new Error('cancel'); e.name = 'AbortError'; throw e; },
  };
  assert.equal(await shareVideoFile(file, { title: 'x', nav: abortNav }), 'aborted');
});

test('audio library drops the synced note and gains recitation share', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  // The note survives only in the mushaf synced-recitation card.
  assert.equal((app.match(/tr\('syncedNote'\)/g) ?? []).length, 1);
  const audioPage = app.slice(app.indexOf('className="audio-page"'), app.indexOf("tab === 'lectures'"));
  assert.ok(!audioPage.includes('syncedNote'), 'audio library must not show the synced note');
  assert.ok(audioPage.includes('recShare(reciterIdx, audioSurah, variantKey)'), 'audio page share button missing');
  assert.ok(app.includes('recShare(libraryNow.reciterIdx'), 'mini player share button missing');
  assert.ok(app.includes("React.lazy(() => import('./components/AudioShareButton.jsx'))"),
    'audio share button must lazy-load out of the initial bundle');
  const btn = readFileSync(new URL('../src/components/AudioShareButton.jsx', import.meta.url), 'utf8');
  assert.ok(btn.includes("import('../lib/shareAudioVideo.js')"), 'audio share module must lazy-load');
  for (const lang of ['ar','en','ur','bn','ml','hi','fil','fr','es','tr','fa','id','ms','sw','ne']) {
    const dict = readFileSync(new URL(`../src/i18n/${lang}.js`, import.meta.url), 'utf8');
    for (const key of ['shareRecitation','preparingShareVideo']) {
      assert.ok(dict.includes(`"${key}"`), `${lang} missing ${key}`);
    }
    assert.ok(dict.includes('{seconds}'), `${lang} preparing label needs {seconds}`);
  }
});

test('share falls back to simpler payloads before any download', async () => {
  assert.equal(plainVideoMime('video/mp4;codecs=avc1.42E01E,mp4a.40.2'), 'video/mp4');
  assert.equal(plainVideoMime('video/webm;codecs=vp9,opus'), 'video/webm');
  const file = new File(['x'], 'rushd-recitation.mp4', { type: 'video/mp4;codecs=avc1' });
  const seen = [];
  const nav = {
    canShare: (d) => { seen.push(d); return !d.text; }, // rejects files+text
    share: async (d) => { seen.push(d); },
  };
  assert.equal(await shareVideoFile(file, { title: 't', heading: 'h', nav }), 'shared');
  const shared = seen[seen.length - 1];
  assert.equal(shared.files[0].type, 'video/mp4', 'codec parameter must be stripped');
  assert.equal(shared.text, undefined);
  // Button never shows the raw file name (it broke the phone layout).
  const btn = readFileSync(new URL('../src/components/AudioShareButton.jsx', import.meta.url), 'utf8');
  assert.ok(!btn.includes('setNote(fileRef.current.name)'));
  assert.ok(btn.includes("tr('shareVideoDownloaded')"));
  const dl = readFileSync(new URL('../src/components/DlCard.jsx', import.meta.url), 'utf8');
  assert.ok(dl.includes("tr('offlineAudio')") && !dl.includes("tr('audioDl')"));
  for (const lang of ['ar','en','ur','bn','ml','hi','fil','fr','es','tr','fa','id','ms','sw','ne']) {
    const dict = readFileSync(new URL(`../src/i18n/${lang}.js`, import.meta.url), 'utf8');
    assert.ok(dict.includes('"shareVideoDownloaded"'), `${lang} missing shareVideoDownloaded`);
  }
});
