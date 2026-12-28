// Calm home layout (UI/UX P0-1, 2026-12-28): the next prayer and its
// countdown are the single hero; secondary cards collapse, and the
// user's open/closed choices persist on this device only. Hourly
// Light and Figure of the Day start closed so they never compete
// with the prayer times; Ramadan starts open only inside Ramadan,
// when imsak/iftar are daily information.

export const HOME_CARD_KEYS = ['goal', 'ramadan', 'wisdom', 'person'];

/** Keep only known card keys with boolean values; drop anything else
 *  from an older or damaged store instead of trusting it. */
export function normalizeHomeOpen(value) {
  const out = {};
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  for (const key of HOME_CARD_KEYS) {
    if (typeof value[key] === 'boolean') out[key] = value[key];
  }
  return out;
}

/** A saved choice always wins; otherwise the calm default applies. */
export function homeCardOpen(homeOpen, key, fallback) {
  const saved = normalizeHomeOpen(homeOpen)[key];
  return typeof saved === 'boolean' ? saved : Boolean(fallback);
}

export function toggleHomeCard(homeOpen, key, fallback) {
  return { ...normalizeHomeOpen(homeOpen), [key]: !homeCardOpen(homeOpen, key, fallback) };
}

/** The full header shows on the first open only; every later
 *  open uses the compact header. Only an explicit true counts, so a
 *  damaged store shows the full header once rather than forever. */
export function isHeaderCompact(seenHome) {
  return seenHome === true;
}
