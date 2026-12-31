// Hisn al-Muslim meanings taken from IslamHouse's book pages
// under its written permission (2026-12-31, free of charge):
// reproduced unchanged, per language, with the author, source and
// link shown wherever a meaning appears, and no downloadable data
// files of the texts committed to this repository — the texts are
// fetched from IslamHouse's interfaces at build time
// (scripts/fetch-hisn-meanings.mjs). This module therefore holds
// metadata only. See NOTICE.
//
// Languages adopted (all version 5.0, gate 267/267 each):
// Indonesian first, then Malay, French, Urdu, Bengali, Filipino,
// Spanish, Turkish, Persian, Swahili, Hindi and Nepali.
// Malayalam (version 4.0, different page structure) is not yet
// adopted and still shows the app's own translation.
export const HISN_MEANINGS_SOURCES = {
  id: {
    author: "Sa'īd bin Ali bin Wahf Al-Qaḥṭāniy",
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/id/books/24',
    version: '5.0',
  },
  ms: {
    author: 'Saʿīd bin ʿAlī bin Wahf al-Qaḥṭānī',
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/ms/books/24',
    version: '5.0',
  },
  fr: {
    author: "Sa'îd ibn 'Alî ibn Wahf Al Qaḥṭânî",
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/fr/books/24',
    version: '5.0',
  },
  ur: {
    author: 'سعید بن علی بن وہف قحطانی',
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/ur/books/24',
    version: '5.0',
  },
  bn: {
    author: 'সাঈদ ইবন আলী ইবন ওয়াহফ আল-কাহতানী',
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/bn/books/24',
    version: '5.0',
  },
  fil: {
    author: 'Sa`īd bin `Alīy bin Wahaf Al-Qaḥṭānīy',
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/tl/books/24',
    version: '5.0',
  },
  es: {
    author: "Sa'īd ibn 'Ali ibn Wahf Al-Qahtāni",
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/es/books/24',
    version: '5.0',
  },
  tr: {
    author: 'Saîd b. Ali b. Vehf el-Kahtânî',
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/tr/books/24',
    version: '5.0',
  },
  fa: {
    author: 'سعید بن علی بن وهف القحطانی',
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/fa/books/24',
    version: '5.0',
  },
  sw: {
    author: "Sa'id bin Ali bin Wahf Al-Qahtwaani",
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/sw/books/24',
    version: '5.0',
  },
  hi: {
    author: 'सईद बिन अली बिन वह्फ़ क़हत़ानी',
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/hi/books/24',
    version: '5.0',
  },
  ne: {
    author: 'डा. सईद बिन अली बिन वह्फ अल-कह्तानी',
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/ne/books/24',
    version: '5.0',
  },
};

/** Attribution metadata when `lang`'s meaning for dhikr `id` is an
 *  IslamHouse text (Hisn ids 1-267), else null. The x/y morning/
 *  evening additions are the app's own translation, not IslamHouse. */
export function hisnMeaningSource(lang, id) {
  const meta = HISN_MEANINGS_SOURCES[lang];
  if (!meta) return null;
  const n = Number(id);
  return Number.isInteger(n) && n >= 1 && n <= 267 ? meta : null;
}
