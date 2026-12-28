// Empty / loading / calm-completion states (UI/UX P1-5, 2026-12-28).
// Pure helpers so the completion rules are testable without a browser:
// a set is complete only when it is non-empty and every entry reached
// a positive target; a single counter celebrates only at an exact
// completed cycle, so counting past the target stays quiet again.

export function isCompleteSet(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return false;
  return entries.every((entry) => {
    const count = Number(entry?.count);
    const target = Number(entry?.target);
    return Number.isFinite(count) && Number.isFinite(target)
      && target > 0 && count >= target;
  });
}

export function isExactCompletion(count, target) {
  const c = Number(count);
  const t = Number(target);
  return Number.isFinite(c) && Number.isFinite(t)
    && t > 0 && c > 0 && c % t === 0;
}

// Skeleton placeholder rows per loading surface: enough to hold the
// shape of what is coming, never so many that the page jumps.
export function skeletonRows(kind) {
  if (kind === 'page') return 5;
  if (kind === 'list') return 3;
  return 2;
}
