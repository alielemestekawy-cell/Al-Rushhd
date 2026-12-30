// Local-storage safety for the main store (2026-12-28 review fix).
// Everything stays on the device. Three failure modes are handled:
//  1. Quota full — disposable Qur'an caches (surah text, ayah insights)
//     share the localStorage quota with the user's store, so a failed
//     store write evicts those caches and retries. The store itself is
//     never pruned silently; if it still cannot be written the caller
//     is told, so the UI can warn instead of pretending it saved.
//  2. Two tabs — a three-way merge (last synced base, this tab, the
//     other tab) keeps edits made in both tabs instead of the last
//     writer silently overwriting the whole store.
//  3. Corrupt JSON — the raw bytes are preserved under a backup key
//     before anything overwrites them, so recovery stays possible.
//     If the backup itself cannot be written, the overwrite is refused.
export const STORE_KEY = 'al-rushd-v1';
export const CORRUPT_BACKUP_KEY = 'al-rushd-v1-corrupt-backup';
// Re-downloadable caches only — never user data.
export const DISPOSABLE_CACHE_KEYS = ['al-rushd-surahs-v5', 'al-rushd-ayah-insights-v2', 'al-rushd-surahs-v3', 'al-rushd-ayah-insights-v1'];

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Parse a stored store. Only a plain object is a store; anything else
 *  (broken JSON, array, string, number, null) is corruption. */
export function parseStoredStore(raw) {
  if (raw == null || raw === '') return { status: 'empty', value: null };
  try {
    const value = JSON.parse(raw);
    return isPlainObject(value) ? { status: 'ok', value } : { status: 'corrupt', value: null };
  } catch {
    return { status: 'corrupt', value: null };
  }
}

function safeGet(storage, key) {
  try { return storage.getItem(key); } catch { return null; }
}

export function evictDisposableCaches(storage) {
  for (const key of DISPOSABLE_CACHE_KEYS) {
    try { storage.removeItem(key); } catch { /* unavailable storage: nothing to evict */ }
  }
}

/** Preserve corrupt raw bytes before they are overwritten. An earlier,
 *  different backup is never replaced — it is the oldest unrecovered
 *  data and the most valuable. Returns true when the bytes are safe
 *  (already backed up, or written now, evicting caches if needed). */
export function preserveCorruptRaw(storage, raw) {
  if (!raw) return true;
  const existing = safeGet(storage, CORRUPT_BACKUP_KEY);
  if (existing === raw) return true;
  if (existing) return true; // earlier backup kept; do not destroy it
  try {
    storage.setItem(CORRUPT_BACKUP_KEY, raw);
    return true;
  } catch {
    evictDisposableCaches(storage);
    try {
      storage.setItem(CORRUPT_BACKUP_KEY, raw);
      return true;
    } catch {
      return false;
    }
  }
}

/** Write the main store. Refuses to overwrite corrupt bytes that could
 *  not be preserved first. On quota failure evicts the disposable
 *  caches and retries once. Returns { ok, reason? } — never throws. */
export function writeStore(storage, store) {
  let raw;
  try {
    raw = JSON.stringify(store);
  } catch {
    return { ok: false, reason: 'serialize' };
  }
  const current = safeGet(storage, STORE_KEY);
  if (current && current !== raw && parseStoredStore(current).status === 'corrupt') {
    if (!preserveCorruptRaw(storage, current)) return { ok: false, reason: 'corrupt-unpreserved' };
  }
  try {
    storage.setItem(STORE_KEY, raw);
    return { ok: true, raw };
  } catch {
    evictDisposableCaches(storage);
    try {
      storage.setItem(STORE_KEY, raw);
      return { ok: true, raw, evictedCaches: true };
    } catch {
      return { ok: false, reason: 'quota' };
    }
  }
}

/** Write a disposable cache object, shrinking it (oldest entries first)
 *  until it fits. A cache must yield to the quota instead of filling
 *  it; the main store can still evict it later. Never throws. */
export function writeDisposableCache(storage, key, entries, maxEntries) {
  const trimmed = { ...entries };
  let keys = Object.keys(trimmed);
  while (keys.length > maxEntries) delete trimmed[keys.shift()];
  for (;;) {
    try {
      storage.setItem(key, JSON.stringify(trimmed));
      return true;
    } catch {
      keys = Object.keys(trimmed);
      if (!keys.length) return false;
      const drop = Math.max(1, Math.ceil(keys.length / 2));
      for (let i = 0; i < drop; i++) delete trimmed[keys[i]];
    }
  }
}

/** Read a disposable cache object; corrupt or non-object content is an
 *  empty cache (it is re-downloadable, so no backup is kept). */
export function readDisposableCache(storage, key) {
  const parsed = parseStoredStore(safeGet(storage, key));
  return parsed.status === 'ok' ? parsed.value : {};
}

function deepEqual(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length
      && keys.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}

const MISSING = Symbol('missing');

/** Three-way merge for two open tabs. `base` is the last state both
 *  tabs agreed on, `local` this tab's current state, `remote` the
 *  state the other tab just saved. A field changed on only one side
 *  takes that side's value; plain objects merge key by key (so two
 *  tabs marking different days/prayers both survive); a field changed
 *  on both sides to different values keeps this tab's value, because
 *  its edit is the one not yet saved anywhere. */
export function mergeStores(base, local, remote) {
  if (deepEqual(local, base)) return remote;
  if (deepEqual(remote, base) || deepEqual(local, remote)) return local;
  if (isPlainObject(base) && isPlainObject(local) && isPlainObject(remote)) {
    const out = {};
    const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
    for (const key of keys) {
      const merged = mergeStores(
        Object.prototype.hasOwnProperty.call(base, key) ? base[key] : MISSING,
        Object.prototype.hasOwnProperty.call(local, key) ? local[key] : MISSING,
        Object.prototype.hasOwnProperty.call(remote, key) ? remote[key] : MISSING,
      );
      if (merged !== MISSING) out[key] = merged;
    }
    return out;
  }
  if (local === MISSING) return remote === MISSING ? MISSING : (deepEqual(remote, base) ? MISSING : remote);
  if (remote === MISSING) return deepEqual(local, base) ? MISSING : local;
  return local;
}
