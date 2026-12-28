// Unified ayah menu + hide-other-ayahs focus (UI/UX P1-3,
// 2026-12-28). Pure logic only: the menu itself and the audio live
// in App.jsx, so every rule here is unit-testable without a browser.

// The focus choice is opt-in and stored on the device only. Anything
// but an explicit true (old store, damaged value) means off, so an
// existing reader's mushaf never changes until they choose it.
export const normalizeHideOtherAyahs = (value) => value === true;

// An ayah is dimmed only while a synced recitation session is active
// (playing or paused on an ayah) and the reader opted in. The ayah
// being recited always stays fully visible; with no session, or the
// choice off, nothing is ever dimmed.
export const isAyahDimmed = ({ enabled, playingAyah, ayah }) =>
  normalizeHideOtherAyahs(enabled)
  && Number.isInteger(playingAyah)
  && Number.isInteger(ayah)
  && ayah !== playingAyah;

// What the menu's play button does for the tapped ayah: start the
// synced recitation from it, pause it if it is sounding now, or
// resume it if the session is paused on it.
export const ayahPlayAction = ({ playingAyah, syncPaused, ayah }) => {
  if (!Number.isInteger(ayah) || ayah < 1) return 'play';
  if (playingAyah !== ayah) return 'play';
  return syncPaused ? 'resume' : 'pause';
};

// Copy/share payload: the ayah text exactly as shown, then its
// reference. Missing pieces are dropped rather than invented.
export const ayahShareText = ({ text, surahName, verseLabel, ayah }) => {
  const body = String(text ?? '').trim();
  const reference = [String(surahName ?? '').trim(),
    Number.isInteger(ayah) && ayah > 0
      ? `${String(verseLabel ?? '').trim()} ${ayah}`.trim()
      : '']
    .filter(Boolean)
    .join(' · ');
  return [body, reference ? `— ${reference}` : ''].filter(Boolean).join('\n');
};
