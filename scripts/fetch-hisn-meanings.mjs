#!/usr/bin/env node
// Fetch the official meanings of Hisn al-Muslim (Indonesian,
// Malay, French, Urdu, Bengali, Filipino, Spanish, Turkish,
// Persian, Swahili, Hindi, Nepali — each gated 267/267) from
// IslamEnc (IslamHouse) at build time and generate the meanings
// module the app imports. Run via `npm run fetch:hisn-meanings`;
// `npm run build` runs it automatically (prebuild), and CI runs it
// before the tests and the build.
//
// Why build-time fetching instead of a committed data file:
// IslamHouse's written permission (2026-12-31, free of charge)
// allows using the Hisn al-Muslim meanings from its book pages
// unchanged, per language, with the author, source and link shown,
// under the condition that NO downloadable data files of these
// texts are committed to the repository — the texts are fetched
// from IslamHouse's own interfaces. So this repository contains
// only this fetcher plus metadata (author, version, source URL);
// the generated module
// (src/data/hisn-meanings-id.generated.js) is listed in
// .gitignore and must never be committed. See NOTICE.
//
// Sources: https://islamenc.com/<lang>/books/24 (Filipino: tl),
// version 5.0 in every adopted language,
//   compiled by Sa'īd bin Ali bin Wahf Al-Qaḥṭāniy
//   (سعيد بن علي بن وهف القحطاني). Source attribution shown in the
//   app wherever these meanings appear: author +
//   «المصدر: IslamHouse.com» + the page link.
//
// What is taken, unchanged: the text of each chapter's paragraphs
// exactly as served (HTML entities decoded, whitespace normalised
// for display — the same rendering a browser shows), including
// the book's own introductions/instructions inside a paragraph
// and its inline footnote spans. Two things are not part of a
// meaning and are therefore not copied into it:
//   - the Latin transliteration spans (phrase-type-naqhara): they
//     are not the meaning, and the app already shows the Arabic
//     original above every meaning;
//   - the side footnote apparatus (the <aside> takhrij list):
//     each dhikr's source is already shown in the app, and the
//     attribution link leads to the full page with its footnotes.
// Chapter headings are not copied either; the app's own chapter
// titles are used. Two non-dhikr paragraphs are excluded and
// documented in OVERRIDES below (chapter 27's preface and the
// book's closing salawat after chapter 132's dhikr).
//
// Matching gate (mandatory): chapters are matched by sequence —
// the page's lessons 4..135 are chapters 1..132 in order (the
// printed chapter numbers in some headings on the page contain
// typos: 50, 61, 67 and 76 each appear twice, 51/62/68/78/81 are
// skipped, and chapter 80's heading is unnumbered; the sequence
// itself matches our 132 chapters title by title). Within a
// chapter, meaning paragraphs are matched to our adhkar in order
// (src/data/hisn.js). The fetch FAILS unless every chapter yields
// exactly as many meanings as we have adhkar in it — 267/267 —
// and unless every non-transliteration paragraph is assigned to
// exactly one dhikr or explicitly excluded below. Chapters whose
// paragraph count differs from our dhikr count were reviewed by
// hand against our Arabic text and are listed in OVERRIDES with
// the reason; any future drift on the source page breaks the
// build loudly instead of silently misaligning meanings.
//
// If the network fetch fails but a previously generated module
// exists, it is kept with a warning (offline rebuilds); with no
// generated module the script fails, so a build can never
// silently ship without the Indonesian meanings.

import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HISN_CHAPTERS } from '../src/data/hisn.js';
import { HISN_MEANINGS_SOURCES } from '../src/lib/hisnMeanings.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const outFor = (lang) => join(ROOT, `src/data/hisn-meanings-${lang}.generated.js`);

export const HISN_ID_META = { lang: 'id', ...HISN_MEANINGS_SOURCES.id };

// Hand-reviewed paragraph groupings for the chapters where the
// source's paragraph count differs from our dhikr count (checked
// 2026-12-31 against the Arabic text in src/data/hisn.js).
// A group is one dhikr's meaning; an item is a paragraph index
// within the chapter, or "<index>t" for the non-transliteration
// spans trailing that paragraph's transliteration span (the next
// segment of text printed after the transliteration).
// `exclude` lists non-dhikr paragraphs, with the reason.
// The same hand-reviewed groupings hold on every adopted
// language page (identical book template and paragraph layout,
// verified 267/267 per language on 2026-12-31). Malayalam's
// page (version 4.0) has a different structure and is not yet
// adopted.
export const HISN_OVERRIDES = {
  // One dhikr (19) printed as two meaning paragraphs.
  12: { groups: [[0, 2]] },
  // 66 = astaghfirullah + antas-salam; 67 = la ilaha + la mani'a;
  // 69 = subhanallah/hamd/akbar 33x + la ilaha (its first segment
  // trails chapter 68's transliteration paragraph); 70 = the
  // three mu'awwidhat surahs + "after every prayer" (paras 10-13).
  25: {
    groups: [
      [0, '1t'], [3, '4t'], [6], ['7t', '8t'],
      [10, 11, 12, 13], [14], [15, '16t'], [17, '18t'],
    ],
  },
  // Istikharah (74): the dua paragraph plus the closing advice
  // and verse paragraph, both part of our Arabic text.
  26: { groups: [[0, 2]] },
  // Morning/evening (75-98), handled with care: para 0 is the
  // chapter preface (hamdala), not one of our adhkar — excluded.
  // 75 = isti'adha + Ayat al-Kursi; 76 = the three mu'awwidhat
  // surahs in one dhikr; the morning/evening variant pairs
  // (77, 78, 80, 81, 89, 90) are single adhkar in our structure,
  // so both printed variants form that dhikr's meaning, in the
  // source's order; repetition notes trailing transliterations
  // ("Dibaca 3 kali" etc.) stay with their dhikr.
  27: {
    exclude: [0],
    groups: [
      [1, 2], [3, 4, 5], [6, 8], [10, 12], [14],
      [16, '17t', 18, '19t'], [20, 22], [24, '25t'], [26, '27t'],
      [28], [30], [32, '33t'], [34, '35t'], [36], [38, 40],
      [42, 44], [46, '47t'], [48, '49t'], [50, '51t'],
      [52, '53t'], [54, '55t'], [56, '57t'], [58, '59t'], [60, '61t'],
    ],
  },
  // 99 = mu'awwidhat + wiping instruction; 106 = subhanallah 33 /
  // alhamdulillah 33 / Allahu akbar 34 as one dhikr.
  28: {
    groups: [
      [0, 1, 2, 3], [4], [5], [6], [8], [10], [12],
      [14, '15t', '16t', '17t'], [18], [20], [22], [24], [25],
    ],
  },
  // 114 = the four actions on a bad dream; 115 = getting up to pray.
  31: { groups: [[0, 1, 3, 4], [5]] },
  // 133 = seek refuge + desist (paras 0 and 2).
  40: { groups: [[0, 2], [3], [5]] },
  // 143 = adhkar/Qur'an recitation, with the Baqarah hadith and
  // the closing list that our Arabic text includes.
  45: { groups: [[0], [2], [3, 4, 5, '6t']] },
  // 160 = both funeral duas for a child + "that is also good".
  56: { groups: [[0, 2, '3t'], [4]] },
  // 162 = both condolence wordings + "that is also good".
  57: { groups: [[0, 2, '3t']] },
  // 267 is the chapter's only dhikr; para 1 is the book's closing
  // salawat, not part of the dhikr — excluded.
  132: { exclude: [1], groups: [[0]] },
};

export const HISN_ID_OVERRIDES = HISN_OVERRIDES;

const decodeEntities = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&');

const spanText = (inner) => decodeEntities(
  inner
    .replace(/<a class="bkp-fnref"[^>]*>.*?<\/a>/gs, '')
    .replace(/<[^>]+>/g, ''),
).replace(/\s+/g, ' ').trim();

/** Parse the IslamEnc book page into chapters of paragraphs.
 *  Each paragraph is a list of { cls, text } spans. */
export function parseHisnPage(html) {
  const article = html.slice(html.indexOf('<article'));
  if (!article) throw new Error('IslamEnc page: no <article> found');
  const parts = article.split(/<div class="bkp-page" id="lesson-(\d+)"[^>]*>/);
  const lessons = new Map();
  for (let i = 1; i < parts.length; i += 2) lessons.set(Number(parts[i]), parts[i + 1]);
  if (lessons.size !== 135) {
    throw new Error(`IslamEnc page: expected 135 lessons, found ${lessons.size}`);
  }
  const chapters = new Map();
  for (let lesson = 4; lesson <= 135; lesson += 1) {
    const body = lessons.get(lesson)
      .replace(/<aside class="bkp-fns"[\s\S]*?<\/aside>/g, '');
    const paras = [];
    for (const pm of body.matchAll(/<p id="group-\d+"[^>]*>([\s\S]*?)<\/p>/g)) {
      const spans = [];
      for (const sm of pm[1].matchAll(/<span class="([^"]*)">([\s\S]*?)<\/span>/g)) {
        spans.push({ cls: sm[1], text: spanText(sm[2]) });
      }
      paras.push(spans);
    }
    chapters.set(lesson - 3, paras);
  }
  return chapters;
}

const isTranslit = (span) => span.cls.includes('naqhara');
// Non-transliteration text of a paragraph. For a transliteration
// paragraph this is the segment trailing the transliteration.
const paraText = (spans) => spans
  .filter((s) => !isTranslit(s) && s.text)
  .map((s) => s.text)
  .join(' ');

/** Group a chapter's paragraphs into one meaning per dhikr,
 *  applying the hand-reviewed override when one exists. */
export function chapterMeanings(chapterId, paras) {
  const override = HISN_OVERRIDES[chapterId];
  const assigned = new Set();
  let groups;
  if (override) {
    const excluded = new Set(override.exclude ?? []);
    groups = override.groups.map((items) => items.map((item) => {
      const idx = Number(String(item).replace(/t$/, ''));
      if (assigned.has(idx) || excluded.has(idx)) {
        throw new Error(`chapter ${chapterId}: paragraph ${idx} assigned twice`);
      }
      assigned.add(idx);
      return paraText(paras[idx]);
    }).filter(Boolean).join(' '));
    paras.forEach((spans, idx) => {
      if (paraText(spans) && !assigned.has(idx) && !excluded.has(idx)) {
        throw new Error(
          `chapter ${chapterId}: paragraph ${idx} is neither assigned nor excluded — manual review needed`,
        );
      }
    });
  } else {
    // Default: a meaning paragraph starts a new dhikr; text
    // trailing a transliteration paragraph belongs to the dhikr
    // in progress (continuation, reply, or repetition note).
    groups = [];
    for (const spans of paras) {
      const text = paraText(spans);
      if (!text) continue;
      if (!spans.some(isTranslit)) groups.push(text);
      else if (groups.length) groups[groups.length - 1] += ` ${text}`;
      else throw new Error(`chapter ${chapterId}: transliteration text before any meaning`);
    }
  }
  return groups;
}

/** Build the id -> meaning map, enforcing the 267/267 gate. */
export function buildMeanings(chapters) {
  const meanings = {};
  for (const chapter of HISN_CHAPTERS) {
    const paras = chapters.get(chapter.id);
    if (!paras) throw new Error(`chapter ${chapter.id} missing from source page`);
    const groups = chapterMeanings(chapter.id, paras);
    if (groups.length !== chapter.adhkar.length) {
      throw new Error(
        `chapter ${chapter.id}: source yields ${groups.length} meanings `
        + `but we have ${chapter.adhkar.length} adhkar — manual review needed, `
        + 'do not ship a misaligned mapping',
      );
    }
    chapter.adhkar.forEach((dhikr, i) => {
      if (!groups[i]) throw new Error(`dhikr ${dhikr.id}: empty meaning`);
      meanings[String(dhikr.id)] = groups[i];
    });
  }
  const total = Object.keys(meanings).length;
  if (total !== 267) throw new Error(`expected 267 meanings, built ${total}`);
  return meanings;
}

async function fetchLanguage(lang, meta) {
  const out = outFor(lang);
  let html;
  try {
    const res = await fetch(meta.url, {
      headers: { 'user-agent': 'Rushd build (fetch-hisn-meanings)' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    html = await res.text();
  } catch (err) {
    if (existsSync(out)) {
      console.warn(`fetch-hisn-meanings[${lang}]: fetch failed (${err.message}); keeping existing generated module.`);
      return;
    }
    throw new Error(`fetch-hisn-meanings[${lang}]: cannot fetch ${meta.url} (${err.message}) and no generated module exists`);
  }
  if (!html.includes(`>${meta.version}</dd>`)) {
    throw new Error(`IslamEnc ${lang} page no longer shows version ${meta.version} — review the new version before adopting it`);
  }
  const meanings = buildMeanings(parseHisnPage(html));
  const up = lang.toUpperCase();
  const fullMeta = { lang, ...meta };
  const body = `// GENERATED at build time by scripts/fetch-hisn-meanings.mjs —
// do not edit, do not commit (listed in .gitignore).
// ${lang} meanings of Hisn al-Muslim by ${meta.author}
// (${meta.authorAr}), version ${meta.version}, fetched unchanged from
// ${meta.url} under IslamHouse's written
// permission (2026-12-31). Source: ${meta.source}. See NOTICE.
export const HISN_MEANINGS_${up}_META = ${JSON.stringify(fullMeta, null, 1)};
export const HISN_MEANINGS_${up} = ${JSON.stringify(meanings, null, 1)};
`;
  writeFileSync(out, body);
  console.log(`fetch-hisn-meanings: 267/267 ${lang} meanings (v${meta.version}) -> src/data/hisn-meanings-${lang}.generated.js`);
}

async function main() {
  const only = process.argv[2]?.split(',').filter(Boolean);
  for (const [lang, meta] of Object.entries(HISN_MEANINGS_SOURCES)) {
    if (only && !only.includes(lang)) continue;
    await fetchLanguage(lang, meta);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
