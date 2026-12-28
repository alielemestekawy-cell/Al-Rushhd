// Rushd — Latin transliteration for adhkar (accessibility aid).
//
// The published Hisn al-Muslim data already carries a Latin
// transliteration (`translitEn`) for most adhkar; that published text
// is always preferred. For adhkar where the source has none (or only
// an instruction such as "Recite Ayat-Al-Kursiy"), this module derives
// a readable Latin pronunciation from the fully-vocalised Arabic text
// on the device. It is a pronunciation aid only — the Arabic original
// remains the reference, and the UI says so in every language.
//
// The scheme is plain readable Latin (aa/ee/oo for long vowels, th/kh/
// dh/sh/gh for the dotted letters, ' for hamza/'ayn), close to the
// style of the published transliterations already in the data.

const SUN_LETTERS = new Set(['ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن']);
const CONSONANTS = {
  'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
  'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh',
  'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': "'", 'غ': 'gh',
  'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n',
  'ه': 'h', 'ؤ': "'", 'ئ': "'", 'ء': "'",
};
const SHORT_VOWELS = { 'َ': 'a', 'ُ': 'u', 'ِ': 'i' }; // fatha, damma, kasra
const TANWIN = { 'ً': 'an', 'ٌ': 'un', 'ٍ': 'in' };
const SHADDA = 'ّ';
const SUKUN = 'ْ';
const DAGGER_ALIF = 'ٰ';
const MARKS = new Set([...Object.keys(SHORT_VOWELS), ...Object.keys(TANWIN), SHADDA, SUKUN, DAGGER_ALIF, 'ٓ', 'ٔ', 'ٕ']);
const ARABIC_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' };

// Split a word into graphemes: one base letter plus its vowel marks.
function graphemes(word) {
  const out = [];
  for (const ch of word) {
    if (MARKS.has(ch) && out.length) out[out.length - 1].marks.push(ch);
    else out.push({ base: ch, marks: [] });
  }
  return out;
}
const vowelOf = (g) => {
  for (const m of g.marks) {
    if (SHORT_VOWELS[m]) return SHORT_VOWELS[m];
    if (TANWIN[m]) return TANWIN[m];
    if (m === DAGGER_ALIF) return 'aa';
  }
  return '';
};
const hasShadda = (g) => g.marks.includes(SHADDA);

// Whole-word special cases whose conventional spelling differs from a
// letter-by-letter reading (the divine name and its common forms).
const WORD_SPECIALS = new Map([
  ['الله', 'Allah'], ['لله', 'lillah'], ['بالله', 'billah'],
  ['والله', 'wallah'], ['فالله', 'fallah'], ['تالله', 'tallah'],
  ['اللهم', 'Allahumma'], ['لِلَّهِ', 'lillah'], ['الم', 'alif-laam-meem'],
]);
const stripMarks = (word) => [...word].filter((ch) => !MARKS.has(ch)).join('');

function transliterateWord(rawWord) {
  const bare = stripMarks(rawWord).replace(/ٱ/g, 'ا');
  if (WORD_SPECIALS.has(bare)) {
    // Keep a trailing case vowel when the text marks one (اللَّهِ etc.)
    // only for the bare name; prefixed forms already read complete.
    return WORD_SPECIALS.get(bare);
  }
  const gs = graphemes(rawWord);
  let out = '';
  let i = 0;
  // Definite article: al- before moon letters, assimilated before sun
  // letters (ar-rahmaan, ash-shams). The shadda on the sun letter is
  // the assimilation itself, so it is not doubled again below.
  let assimilated = -1;
  // Optional one-letter prefix (wa-, fa-, bi-, ka-) before the article:
  // وَالْحَمْدُ -> wal-hamdu, بِالإِسْلَامِ -> bil-islaami. The laam must
  // carry no vowel of its own, so وَالِد (waalid) is not an article.
  let prefixLen = 0;
  while (prefixLen < 2 && gs.length > prefixLen + 3
      && ['و', 'ف', 'ب', 'ك', 'ل'].includes(gs[prefixLen].base) && vowelOf(gs[prefixLen])
      && (gs[prefixLen + 1].base === 'ا' || gs[prefixLen + 1].base === 'ٱ'
        || ['ب', 'ك', 'ل'].includes(gs[prefixLen + 1].base))) prefixLen += 1;
  if (!(gs.length > prefixLen + 2 && (gs[prefixLen].base === 'ا' || gs[prefixLen].base === 'ٱ')
      && gs[prefixLen + 1].base === 'ل' && !vowelOf(gs[prefixLen + 1]))) prefixLen = 0;
  const articleAt = prefixLen;
  if (gs.length > articleAt + 2 && (gs[articleAt].base === 'ا' || gs[articleAt].base === 'ٱ')
      && gs[articleAt + 1].base === 'ل' && !vowelOf(gs[articleAt + 1])
      && (CONSONANTS[gs[articleAt + 2].base] !== undefined || 'ويأإآؤئءةى'.includes(gs[articleAt + 2].base))) {
    for (let p = 0; p < prefixLen; p += 1) {
      out += (CONSONANTS[gs[p].base] ?? (gs[p].base === 'و' ? 'w' : gs[p].base === 'ي' ? 'y' : 'f')) + vowelOf(gs[p]);
    }
    const after = gs[articleAt + 2];
    if (SUN_LETTERS.has(after.base)) {
      out += `${prefixLen ? '' : 'a'}${CONSONANTS[after.base]}-`;
      assimilated = articleAt + 2;
    } else {
      out += prefixLen ? 'l-' : 'al-';
    }
    i = articleAt + 2;
  }
  for (; i < gs.length; i += 1) {
    const g = gs[i];
    const vowel = vowelOf(g);
    const next = gs[i + 1];
    if (g.base === 'ا' || g.base === 'ٱ') {
      // Alif after a fatha was consumed as a long vowel by the previous
      // letter; a word-initial or standalone alif carries its vowel.
      if (i === 0) out += vowel || 'a';
      else if (out.endsWith('oo') || out.endsWith('ee')) { /* silent alif, e.g. قَالُوا */ }
      else if (!out.endsWith('a')) out += vowel || 'a';
      continue;
    }
    if (g.base === 'آ') { out += 'aa'; continue; }
    if (g.base === 'أ' || g.base === 'إ') { out += vowel || (g.base === 'إ' ? 'i' : 'a'); continue; }
    if (g.base === 'ى') { out = out.endsWith('a') ? `${out}a` : `${out}aa`; continue; }
    if (g.base === 'ة') {
      // Ta marbuta: "t" when vowelled in construct, "h" in pause.
      out += vowel ? `t${vowel}` : 'h';
      continue;
    }
    if (g.base === 'و' || g.base === 'ي') {
      const isLong = !vowel && !hasShadda(g)
        && ((g.base === 'و' && out.endsWith('u')) || (g.base === 'ي' && out.endsWith('i')));
      if (isLong) { out = `${out.slice(0, -1)}${g.base === 'و' ? 'oo' : 'ee'}`; continue; }
      const letter = g.base === 'و' ? 'w' : 'y';
      let v = vowel;
      if (next && (next.base === 'ا' || next.base === 'ٱ')
          && (v === 'a' || v === 'an') && ['', 'a'].includes(vowelOf(next))) {
        v = v === 'an' ? 'an' : 'aa';
        i += 1;
      }
      out += (hasShadda(g) && i !== assimilated ? letter + letter : letter) + v;
      continue;
    }
    const consonant = CONSONANTS[g.base];
    if (consonant === undefined) { out += g.base; continue; }
    let piece = hasShadda(g) && i !== assimilated ? consonant + consonant : consonant;
    // Long vowel written with a following alif (fatha + alif); the
    // alif may itself carry the fatha or a shadda (إِلاَّ -> illaa).
    // After tanwin the written alif is silent (رَبًّا -> rabban).
    if (next && (next.base === 'ا' || next.base === 'ٱ')
        && (vowel === 'a' || vowel === 'an' || (vowel === '' && hasShadda(next))) && ['', 'a'].includes(vowelOf(next))) {
      if (hasShadda(next) && !hasShadda(g)) piece += consonant;
      piece += vowel === 'an' ? 'an' : 'aa';
      i += 1;
    } else {
      piece += vowel;
    }
    out += piece;
  }
  return out;
}

export function transliterateArabic(text) {
  const cleaned = String(text ?? '')
    .replace(/ﷺ/g, ' sallallaahu alayhi wa sallam ')
    .replace(/(?:بِسْمِ|بسم)\s+(?:اللَّهِ|الله)\s+(?:الرَّحْمَٰنِ|الرحمن)\s+(?:الرَّحِيمِ|الرحيم)/g, 'bismillaahir-rahmaanir-raheem')
    .replace(/صلى الله عليه وسلم/g, 'sallallaahu alayhi wa sallam')
    .replace(/[﴿﴾()[\]{}«»"“”\u06D6-\u06ED]/g, ' ')
    .replace(/ـ/g, '')
    .replace(/([^\u0621-\u064A])[\u064B-\u0652\u0670]+/g, '$1')
    .replace(/[٠-٩]/g, (d) => ARABIC_DIGITS[d] ?? d)
    .replace(/،/g, ',').replace(/؛/g, ';').replace(/؟/g, '?');
  return cleaned
    .split(/(\s+)/)
    .map((part) => {
      if (!part || /^\s+$/.test(part)) return part ? ' ' : '';
      const match = part.match(/^([^\u0600-\u06FF]*)([\u0600-\u06FF][\u0600-\u06FF\u064B-\u0652\u0670]*)([^\u0600-\u06FF]*)$/);
      if (!match) return part;
      return match[1] + transliterateWord(match[2]) + match[3];
    })
    .join('')
    .replace(/\s+([,.;:?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

// Published transliteration wins. An instruction-only field ("Recite
// Ayat-Al-Kursiy…") is not a transliteration, so those adhkar fall
// back to the derived reading of the Arabic text itself.
const INSTRUCTION_ONLY = /^(recite|then recite)\b/i;
export function dhikrTransliteration(item) {
  const published = typeof item?.translitEn === 'string' ? item.translitEn.trim() : '';
  if (published && !INSTRUCTION_ONLY.test(published)) {
    return { text: published, generated: false };
  }
  const arabic = typeof item?.text === 'string' ? item.text : '';
  const derived = arabic ? transliterateArabic(arabic) : '';
  return derived ? { text: derived, generated: true } : null;
}

export const ADHKAR_FONT_SIZES = ['s', 'm', 'l'];
export const normalizeAdhkarFontSize = (value) =>
  (ADHKAR_FONT_SIZES.includes(value) ? value : 'm');
