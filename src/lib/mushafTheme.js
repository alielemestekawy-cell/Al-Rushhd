// Mushaf page themes + pinch zoom (UI/UX P2-1, 2026-12-28).
// The Madinah cream page stays the default exactly as before; the
// other themes are the reader's own opt-in choice, saved only on
// the device. Pinch zoom does not invent a second zoom system: it
// adjusts the same Mushaf font size as the settings slider, inside
// the same bounds, so the two controls can never disagree.

export const MUSHAF_THEMES = ['madinah', 'night', 'white', 'sepia'];
export const DEFAULT_MUSHAF_THEME = 'madinah';

// Same bounds as the font-size slider in Mushaf settings.
export const MUSHAF_FONT_MIN = 18;
export const MUSHAF_FONT_MAX = 44;
export const MUSHAF_FONT_DEFAULT = 26;

export function normalizeMushafTheme(value) {
  return MUSHAF_THEMES.includes(value) ? value : DEFAULT_MUSHAF_THEME;
}

export function normalizeMushafFont(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return MUSHAF_FONT_DEFAULT;
  return Math.min(MUSHAF_FONT_MAX, Math.max(MUSHAF_FONT_MIN, Math.round(n)));
}

// Distance between the two pinch fingers; 0 for missing/broken input.
export function pinchDistance(a, b) {
  if (!a || !b) return 0;
  const dx = Number(a.x) - Number(b.x);
  const dy = Number(a.y) - Number(b.y);
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return 0;
  return Math.hypot(dx, dy);
}

// Font size for the current pinch: the size when the pinch began,
// scaled by how far the fingers have spread since, clamped to the
// slider bounds. A broken start distance keeps the starting size.
export function pinchFontSize(startFont, startDistance, distance) {
  const base = normalizeMushafFont(startFont);
  const from = Number(startDistance);
  const now = Number(distance);
  if (!Number.isFinite(from) || from <= 0 || !Number.isFinite(now) || now <= 0) return base;
  return normalizeMushafFont(base * (now / from));
}
