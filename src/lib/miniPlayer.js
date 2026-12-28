// Fixed mini audio player (UI/UX P1-1, 2026-12-28): pure helpers
// for the player that stays above the bottom navigation while a
// recitation plays, whichever section the user moves to. Playback
// itself stays in App.jsx; everything here is testable without a
// browser or an audio element.

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5];

export function normalizeRate(rate) {
  const value = Number(rate);
  return PLAYBACK_RATES.includes(value) ? value : 1;
}

export function nextRate(rate) {
  const current = normalizeRate(rate);
  const index = PLAYBACK_RATES.indexOf(current);
  return PLAYBACK_RATES[(index + 1) % PLAYBACK_RATES.length];
}

// Seconds -> "m:ss" (or "h:mm:ss" past an hour). Unknown or broken
// durations render as 0:00 instead of NaN in the player.
export function formatAudioTime(seconds) {
  const total = Number.isFinite(Number(seconds)) && Number(seconds) > 0
    ? Math.floor(Number(seconds))
    : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mm = hours > 0 ? String(minutes).padStart(2, '0') : String(minutes);
  const ss = String(secs).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

// A seek target the audio element can actually accept: inside
// [0, duration], or 0 while the duration is still unknown.
export function clampSeek(seconds, duration) {
  const target = Number(seconds);
  const total = Number(duration);
  if (!Number.isFinite(target) || target <= 0) return 0;
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.min(target, total);
}

export function progressPercent(current, duration) {
  const total = Number(duration);
  if (!Number.isFinite(total) || total <= 0) return 0;
  const done = clampSeek(current, total);
  return Math.round((done / total) * 1000) / 10;
}

// Neighbouring surah for the previous/next buttons and for
// auto-advance when a surah ends: null at either end of the mushaf,
// so playback stops calmly instead of wrapping around.
export function adjacentSurah(surah, delta) {
  const current = Number(surah);
  const step = Number(delta);
  if (!Number.isInteger(current) || current < 1 || current > 114) return null;
  if (!Number.isInteger(step) || step === 0) return null;
  const next = current + step;
  return next >= 1 && next <= 114 ? next : null;
}
