// Recitation versions (Ali, 2026-12-30): only the five reciters he
// named carry complete 114-surah MP3Quran versions in the data
// (al-Minshawi, al-Husary, Abd al-Basit, al-Banna; al-Bahtimi has no
// MP3Quran entry, so he keeps his external-links card). The first
// variant is the default: Hafs murattal. Everyone else keeps their
// single server, untouched.
export const variantKeyOf = (variant) => `${variant.style}-${variant.rewaya}`;
export const variantsOf = (reciter) =>
  (Array.isArray(reciter?.variants) && reciter.variants.length > 1 ? reciter.variants : []);
export const variantOf = (reciter, key) =>
  variantsOf(reciter).find((v) => variantKeyOf(v) === key) ?? variantsOf(reciter)[0] ?? null;
export const variantServerOf = (reciter, key) => variantOf(reciter, key)?.server ?? reciter?.server;
