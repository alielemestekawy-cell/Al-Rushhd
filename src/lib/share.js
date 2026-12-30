// Sharing one dhikr / Hourly Light piece (Ali, 2026-12-30): the
// device's native share sheet (Web Share API) opens WhatsApp,
// Facebook and every other installed app, status included, so a
// liked dhikr can spread the app. Where native sharing is missing
// (most desktop browsers) the same text is copied instead. Nothing
// is sent anywhere by Rushd itself; the user picks the destination
// in the system sheet, or pastes the copied text where they like.

export const SHARE_URL = 'https://rushd.day';

/** Body lines for one shared piece: an optional heading (Figure of
 *  the Day name), the text itself, its source, then the app
 *  tagline. The link travels as the share `url` (and is appended
 *  to the copied fallback), so targets that show both fields never
 *  print the link twice. Empty lines are dropped. */
export function shareBody({ heading, text, source, app } = {}) {
  return [heading, text, source, app]
    .map((line) => String(line ?? '').trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Share via the native sheet, else copy `text` + link.
 * Returns 'shared' | 'copied' | 'aborted' (user closed the sheet —
 * not an error, and never falls through to copying) | 'failed'.
 * Injectable navigator for tests.
 */
export async function shareOrCopy({ title, text, url = SHARE_URL, nav = globalThis.navigator } = {}) {
  try {
    if (typeof nav?.share !== 'function') throw new Error('no-share');
    await nav.share({ title, text, url });
    return 'shared';
  } catch (e) {
    if (e?.name === 'AbortError') return 'aborted';
    try {
      await nav.clipboard.writeText(url ? `${text}\n${url}` : text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }
}
