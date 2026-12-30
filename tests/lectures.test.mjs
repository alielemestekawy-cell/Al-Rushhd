import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  normalizeLectures, searchLectures, adjacentLecture,
  parseLecturePositions, withLecturePosition, resumeSecond,
  isLecturePageUrl, isLectureAudioUrl,
} from '../src/lib/lectures.js';
import rawIndex from '../src/data/binbaz-lectures.js';

const series = normalizeLectures(rawIndex);

test('Bin Baz index: lecture/misc/meeting series only, official links only', () => {
  assert.equal(series.length, 7);
  const total = series.reduce((n, s) => n + s.items.length, 0);
  assert.equal(total, 499);
  const titles = series.map((s) => s.title);
  for (const t of ['محاضرات عبر الهاتف', 'منوعات', 'التعليقات على ندوات الجامع الكبير']) {
    assert.ok(titles.includes(t), t);
  }
  for (const s of series) {
    assert.ok(!/شرح|فتاوى|تفسير/.test(s.title), `book/fatwa series leaked: ${s.title}`);
    for (const item of s.items) {
      assert.ok(isLecturePageUrl(item.page), item.page);
      assert.ok(isLectureAudioUrl(item.audio), item.audio);
      assert.equal(item.seriesTitle, s.title);
    }
  }
  const ids = series.flatMap((s) => s.items.map((i) => i.id));
  assert.equal(new Set(ids).size, ids.length);
});

test('malformed or off-source items are dropped, never played', () => {
  const bad = normalizeLectures([[1, 'سلسلة', [
    [1, 'جيد', 'https://binbaz.org.sa/audios/1/x', 'https://files.zadapps.info/binbaz.org.sa/a.mp3'],
    [2, 'خارجي', 'https://example.com/audios/2/x', 'https://files.zadapps.info/binbaz.org.sa/a.mp3'],
    [3, 'ملف خارجي', 'https://binbaz.org.sa/audios/3/x', 'https://example.com/a.mp3'],
    [4, '', 'https://binbaz.org.sa/audios/4/x', 'https://files.zadapps.info/binbaz.org.sa/a.mp3'],
  ]]]);
  assert.deepEqual(bad[0].items.map((i) => i.id), [1]);
  assert.equal(isLectureAudioUrl('http://files.zadapps.info/binbaz.org.sa/a.mp3'), false);
});

test('title search folds Arabic variants and matches every word', () => {
  assert.ok(searchLectures(series, 'احكام الحج').some((i) => i.title === 'أحكام الحج'));
  assert.ok(searchLectures(series, 'مجاهدة النفس').length >= 1);
  assert.equal(searchLectures(series, 'عنوان غير موجود إطلاقا').length, 0);
  assert.equal(searchLectures(series, '').length, 499);
});

test('adjacent lecture stays inside the queue', () => {
  const q = series[0].items;
  assert.equal(adjacentLecture(q, q[0].id, 1).id, q[1].id);
  assert.equal(adjacentLecture(q, q[0].id, -1), null);
  assert.equal(adjacentLecture(q, q[q.length - 1].id, 1), null);
  assert.equal(adjacentLecture(q, 999999, 1), null);
});

test('resume positions are local, validated, and cleared near the end', () => {
  assert.deepEqual(parseLecturePositions('{"5":120,"x":9,"6":2}'), { 5: 120 });
  assert.deepEqual(parseLecturePositions('not json'), {});
  assert.deepEqual(withLecturePosition({}, 5, 120.7, 600), { 5: 120 });
  assert.deepEqual(withLecturePosition({ 5: 120 }, 5, 595, 600), {});
  assert.equal(resumeSecond({ 5: 120 }, 5, 600), 120);
  assert.equal(resumeSecond({ 5: 595 }, 5, 600), 0);
  assert.equal(resumeSecond({}, 5, 600), 0);
});

test('section names the source and discloses Arabic lectures in 15 languages', () => {
  const src = readFileSync(new URL('../src/components/LecturesSection.jsx', import.meta.url), 'utf8');
  for (const code of ['ar', 'en', 'ur', 'bn', 'ml', 'hi', 'fil', 'fr', 'es', 'tr', 'fa', 'id', 'ms', 'sw', 'ne']) {
    assert.ok(src.includes(`  ${code}: {`), code);
  }
  assert.ok(src.includes('binbaz.org.sa'));
  assert.ok(src.includes('LECTURE_SOURCE_NAME'));
  assert.ok(src.includes('item.page'));
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.ok(app.includes("React.lazy(() => import('./components/LecturesSection.jsx'))"));
  assert.ok(app.includes('startLecture'));
  assert.ok(!app.includes("from './data/binbaz-lectures.js'"), 'index must stay out of the initial bundle');
});
