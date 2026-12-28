// Appearance (UI/UX P0-3, 2026-12-28): an optional light mode and a
// whole-interface text size. The navy/gold dark theme stays the
// default identity for new and existing users alike — light mode is
// only ever entered by the user's own choice in Settings, and both
// choices live on the device only, like every other setting.
//
// The interface text size scales the root font size, and the
// stylesheet expresses interface font sizes in rem, so every screen
// grows or shrinks together. The mushaf reader and the adhkar text
// keep their own dedicated size controls (quranFont / adhkarFontSize)
// and are deliberately not double-scaled by this setting.

export const THEMES = ['dark', 'light'];
export const UI_FONT_SIZES = ['s', 'm', 'l', 'xl'];

// Root font size per choice, as a percentage of the browser/device
// base so a user's own system text preference is respected rather
// than overridden with fixed pixels.
export const UI_FONT_SCALE = { s: '93.75%', m: '100%', l: '112.5%', xl: '125%' };

// Browser chrome colour per theme (meta theme-color).
export const THEME_COLORS = { dark: '#0b1d33', light: '#f7f1df' };

/** Only an explicit 'light' leaves the navy/gold identity. */
export function normalizeTheme(value) {
  return value === 'light' ? 'light' : 'dark';
}

/** Unknown or damaged values fall back to the current medium size. */
export function normalizeUiFontSize(value) {
  return UI_FONT_SIZES.includes(value) ? value : 'm';
}

/** The attributes/styles that realize a (possibly untrusted) choice. */
export function appearanceState(theme, uiFontSize) {
  const safeTheme = normalizeTheme(theme);
  const safeSize = normalizeUiFontSize(uiFontSize);
  return {
    theme: safeTheme,
    uiFontSize: safeSize,
    colorScheme: safeTheme,
    rootFontSize: UI_FONT_SCALE[safeSize],
    themeColor: THEME_COLORS[safeTheme],
  };
}

/** Apply a choice to a document (the real one, or a test double). */
export function applyAppearance(doc, theme, uiFontSize) {
  const state = appearanceState(theme, uiFontSize);
  const root = doc?.documentElement;
  if (root) {
    root.dataset.theme = state.theme;
    root.dataset.uiFont = state.uiFontSize;
    root.style.colorScheme = state.colorScheme;
    root.style.fontSize = state.rootFontSize;
  }
  const meta = doc?.querySelector?.('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.themeColor);
  const schemeMeta = doc?.querySelector?.('meta[name="color-scheme"]');
  if (schemeMeta) schemeMeta.setAttribute('content', state.colorScheme);
  return state;
}

/** Read a saved choice from raw stored JSON without trusting it. */
export function appearanceFromStored(raw) {
  try {
    const parsed = JSON.parse(raw ?? 'null');
    return appearanceState(parsed?.theme, parsed?.uiFontSize);
  } catch {
    return appearanceState(undefined, undefined);
  }
}
