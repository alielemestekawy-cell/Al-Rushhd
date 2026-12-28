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

// Home-card customization (UI/UX P1-2, 2026-12-28): the user may
// show/hide and reorder the secondary home sections. The prayer
// hero is never customizable — it always stays first — and the
// default below is exactly the calm-home order existing users
// already have, so nobody's home changes until they choose.
export const HOME_CUSTOM_KEYS = ['quick', 'goal', 'ramadan', 'wisdom', 'person'];

export function defaultHomeCards() {
  return { order: [...HOME_CUSTOM_KEYS], hidden: [] };
}

/** Keep only known keys, each once; missing keys return in their
 *  default place at the end, so a damaged or older store can never
 *  lose a card forever or invent one. */
export function normalizeHomeCards(value) {
  const out = defaultHomeCards();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  const seen = new Set();
  const order = [];
  for (const key of Array.isArray(value.order) ? value.order : []) {
    if (HOME_CUSTOM_KEYS.includes(key) && !seen.has(key)) { seen.add(key); order.push(key); }
  }
  for (const key of HOME_CUSTOM_KEYS) if (!seen.has(key)) order.push(key);
  const hidden = [...new Set((Array.isArray(value.hidden) ? value.hidden : [])
    .filter((key) => HOME_CUSTOM_KEYS.includes(key)))];
  return { order, hidden };
}

/** The sections to render, in the user's order, hidden ones out. */
export function visibleHomeCards(value) {
  const { order, hidden } = normalizeHomeCards(value);
  return order.filter((key) => !hidden.includes(key));
}

export function toggleHomeCardVisibility(value, key) {
  const cards = normalizeHomeCards(value);
  if (!HOME_CUSTOM_KEYS.includes(key)) return cards;
  return {
    ...cards,
    hidden: cards.hidden.includes(key)
      ? cards.hidden.filter((k) => k !== key)
      : [...cards.hidden, key],
  };
}

/** Move one section one step up (-1) or down (+1); at either end,
 *  or for an unknown key, the order is returned unchanged. */
export function moveHomeCard(value, key, direction) {
  const cards = normalizeHomeCards(value);
  const from = cards.order.indexOf(key);
  const to = from + (direction < 0 ? -1 : 1);
  if (from < 0 || to < 0 || to >= cards.order.length) return cards;
  const order = [...cards.order];
  [order[from], order[to]] = [order[to], order[from]];
  return { ...cards, order };
}

export function isDefaultHomeCards(value) {
  const cards = normalizeHomeCards(value);
  return cards.hidden.length === 0
    && cards.order.every((key, i) => key === HOME_CUSTOM_KEYS[i]);
}

/** The full header shows on the first open only; every later
 *  open uses the compact header. Only an explicit true counts, so a
 *  damaged store shows the full header once rather than forever. */
export function isHeaderCompact(seenHome) {
  return seenHome === true;
}
