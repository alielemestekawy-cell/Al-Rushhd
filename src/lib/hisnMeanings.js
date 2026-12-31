// Hisn al-Muslim meanings taken from IslamHouse's book pages
// under its written permission (2026-12-31, free of charge):
// reproduced unchanged, per language, with the author, source and
// link shown wherever a meaning appears, and no downloadable data
// files of the texts committed to this repository — the texts are
// fetched from IslamHouse's interfaces at build time
// (scripts/fetch-hisn-meanings.mjs). This module therefore holds
// metadata only. See NOTICE.
//
// First language adopted: Indonesian (id), version 5.0. The other
// languages still show the app's own translations until their
// IslamHouse pages are adopted the same way.
export const HISN_MEANINGS_SOURCES = {
  id: {
    author: "Sa'īd bin Ali bin Wahf Al-Qaḥṭāniy",
    authorAr: 'سعيد بن علي بن وهف القحطاني',
    source: 'IslamHouse.com',
    url: 'https://islamenc.com/id/books/24',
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
