// Family khatmah by code (second P2, 2026-12-28).
//
// A family khatmah is 30 ajza' shared between relatives without any
// account or server. The whole state travels inside one copyable
// code (a compact JSON snapshot, UTF-8 + base64url, with a checksum):
// whoever creates the khatmah shares the code, relatives paste it to
// join on their own devices, claim ajza' and mark them done, then
// share a fresh code back. Importing a code merges it participant by
// participant (newest update per participant wins), so progress
// gathers on every device that imports the latest codes.
//
// Honest limit, stated in the UI: there is no live sync — without a
// server nothing can update by itself. Two relatives can claim the
// same juz' while offline; the summary surfaces that conflict
// instead of hiding it. Everything is stored on the device only.

export const TOTAL_AJZA = 30;
export const MAX_FAMILIES = 20;
export const MAX_PARTICIPANTS = 100;
const CODE_PREFIX = 'FK1.';
const MAX_CODE_LENGTH = 30000;

const cleanText = (value, max) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

const cleanId = (value) =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{4,40}$/.test(value) ? value : '';

const cleanStamp = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n < 4102444800000 ? Math.round(n) : 0;
};

function cleanAjza(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(
    list.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= TOTAL_AJZA),
  )].sort((a, b) => a - b);
}

export function newId() {
  try {
    const bytes = new Uint8Array(9);
    globalThis.crypto.getRandomValues(bytes);
    return [...bytes].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, 14);
  } catch {
    return `id${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  }
}

function normalizeParticipant(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = cleanId(raw.id);
  const name = cleanText(raw.name, 60);
  if (!id || !name) return null;
  const done = cleanAjza(raw.done);
  const claimed = cleanAjza([...(Array.isArray(raw.claimed) ? raw.claimed : []), ...done]);
  return { id, name, claimed, done, updatedAt: cleanStamp(raw.updatedAt) };
}

// A stored/imported family is only trusted when its shape is sane;
// anything else becomes "no family" instead of breaking the section.
export function normalizeFamily(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = cleanId(raw.id);
  if (!id) return null;
  const seen = new Set();
  const participants = (Array.isArray(raw.participants) ? raw.participants : [])
    .map(normalizeParticipant)
    .filter((p) => {
      if (!p || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    })
    .slice(0, MAX_PARTICIPANTS);
  const selfId = cleanId(raw.selfId);
  return {
    id,
    title: cleanText(raw.title, 90),
    createdAt: cleanStamp(raw.createdAt),
    updatedAt: cleanStamp(raw.updatedAt),
    selfId: participants.some((p) => p.id === selfId) ? selfId : null,
    participants,
  };
}

export function normalizeFamilies(list) {
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .map(normalizeFamily)
    .filter((f) => {
      if (!f || seen.has(f.id)) return false;
      seen.add(f.id);
      return true;
    })
    .slice(0, MAX_FAMILIES);
}

export function createFamily({ title, name, now = Date.now() }) {
  const self = normalizeParticipant({
    id: newId(), name, claimed: [], done: [], updatedAt: now,
  });
  if (!self) return null;
  return normalizeFamily({
    id: newId(),
    title,
    createdAt: now,
    updatedAt: now,
    selfId: self.id,
    participants: [self],
  });
}

export function addParticipant(familyInput, name, now = Date.now()) {
  const family = normalizeFamily(familyInput);
  const participant = normalizeParticipant({
    id: newId(), name, claimed: [], done: [], updatedAt: now,
  });
  if (!family || !participant || family.participants.length >= MAX_PARTICIPANTS) return family;
  return {
    ...family,
    updatedAt: now,
    selfId: participant.id,
    participants: [...family.participants, participant],
  };
}

export function setSelf(familyInput, participantId) {
  const family = normalizeFamily(familyInput);
  if (!family || !family.participants.some((p) => p.id === participantId)) return family;
  return { ...family, selfId: participantId };
}

function updateSelf(familyInput, now, change) {
  const family = normalizeFamily(familyInput);
  if (!family || !family.selfId) return family;
  return {
    ...family,
    updatedAt: now,
    participants: family.participants.map((p) => {
      if (p.id !== family.selfId) return p;
      const next = change(p);
      return { ...next, claimed: cleanAjza([...next.claimed, ...next.done]), done: cleanAjza(next.done), updatedAt: now };
    }),
  };
}

const validJuz = (juz) => Number.isInteger(juz) && juz >= 1 && juz <= TOTAL_AJZA;

export function claimJuz(family, juz, now = Date.now()) {
  if (!validJuz(juz)) return normalizeFamily(family);
  return updateSelf(family, now, (p) => ({ ...p, claimed: [...p.claimed, juz] }));
}

export function releaseJuz(family, juz, now = Date.now()) {
  if (!validJuz(juz)) return normalizeFamily(family);
  return updateSelf(family, now, (p) => ({
    ...p,
    claimed: p.claimed.filter((j) => j !== juz),
    done: p.done.filter((j) => j !== juz),
  }));
}

export function setJuzDone(family, juz, done, now = Date.now()) {
  if (!validJuz(juz)) return normalizeFamily(family);
  return updateSelf(family, now, (p) => ({
    ...p,
    claimed: done ? [...p.claimed, juz] : p.claimed,
    done: done ? [...p.done, juz] : p.done.filter((j) => j !== juz),
  }));
}

// Collective picture across every participant known on this device.
// A juz' claimed or finished by more than one person (possible while
// everyone is offline) is reported as a conflict, never silently
// resolved.
export function familySummary(familyInput) {
  const family = normalizeFamily(familyInput);
  if (!family) return null;
  const ajza = Array.from({ length: TOTAL_AJZA }, (_, i) => {
    const juz = i + 1;
    const claimedBy = family.participants.filter((p) => p.claimed.includes(juz));
    const doneBy = family.participants.filter((p) => p.done.includes(juz));
    return { juz, claimedBy, doneBy, done: doneBy.length > 0, claimed: claimedBy.length > 0 };
  });
  const doneCount = ajza.filter((a) => a.done).length;
  const claimedCount = ajza.filter((a) => a.claimed && !a.done).length;
  return {
    family,
    ajza,
    doneCount,
    claimedCount,
    remainingCount: TOTAL_AJZA - doneCount - claimedCount,
    percent: Math.round((doneCount / TOTAL_AJZA) * 100),
    complete: doneCount === TOTAL_AJZA,
    conflicts: ajza.filter((a) => a.claimedBy.length > 1).map((a) => a.juz),
  };
}

/* ------------------------------------------------------------------ */
/* The shareable code: snapshot JSON -> UTF-8 -> base64url + checksum */
/* ------------------------------------------------------------------ */

function checksum(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(text) {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/')
    + '='.repeat((4 - (text.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

// The code deliberately carries no selfId: who "I" am is a choice
// each device makes for itself after importing.
export function encodeFamilyCode(familyInput) {
  const family = normalizeFamily(familyInput);
  if (!family) return '';
  const snapshot = {
    v: 1,
    i: family.id,
    t: family.title,
    c: family.createdAt,
    u: family.updatedAt,
    p: family.participants.map((p) => [p.id, p.name, p.claimed, p.done, p.updatedAt]),
  };
  const body = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(snapshot)));
  return `${CODE_PREFIX}${body}.${checksum(body)}`;
}

// Accepts the bare code or a whole shared message containing it.
export function decodeFamilyCode(text) {
  if (typeof text !== 'string' || text.length > MAX_CODE_LENGTH + 5000) return null;
  const match = text.match(/FK1\.([A-Za-z0-9_-]+)\.([a-z0-9]+)/);
  if (!match || match[1].length > MAX_CODE_LENGTH) return null;
  const [, body, sum] = match;
  if (checksum(body) !== sum) return null;
  try {
    const snapshot = JSON.parse(new TextDecoder().decode(base64UrlToBytes(body)));
    if (!snapshot || snapshot.v !== 1 || !Array.isArray(snapshot.p)) return null;
    return normalizeFamily({
      id: snapshot.i,
      title: snapshot.t,
      createdAt: snapshot.c,
      updatedAt: snapshot.u,
      selfId: null,
      participants: snapshot.p.map((row) => (Array.isArray(row) ? {
        id: row[0], name: row[1], claimed: row[2], done: row[3], updatedAt: row[4],
      } : null)),
    });
  } catch {
    return null;
  }
}

function mergeParticipant(local, incoming, now = Date.now()) {
  if (!local) return incoming;
  if (!incoming) return local;
  // A device clock set far in the future must not freeze a participant
  // against every later real update. When either stamp is implausibly
  // ahead, merge by union (progress is never lost) and restamp to now,
  // so the next genuine update wins normally again.
  if (local.updatedAt > now + 5 * 60000 || incoming.updatedAt > now + 5 * 60000) {
    const done = cleanAjza([...local.done, ...incoming.done]);
    return {
      ...incoming,
      claimed: cleanAjza([...local.claimed, ...incoming.claimed, ...done]),
      done,
      updatedAt: now,
    };
  }
  if (incoming.updatedAt > local.updatedAt) return incoming;
  if (local.updatedAt > incoming.updatedAt) return local;
  // Same moment: union, so neither device's marks are lost.
  const done = cleanAjza([...local.done, ...incoming.done]);
  return {
    ...local,
    claimed: cleanAjza([...local.claimed, ...incoming.claimed, ...done]),
    done,
  };
}

// Merge an imported snapshot into the device list. Returns the new
// list and the merged family (null when the code was not a family).
export function mergeFamily(listInput, incomingInput) {
  const list = normalizeFamilies(listInput);
  const incoming = normalizeFamily(incomingInput);
  if (!incoming) return { list, family: null, created: false };
  const index = list.findIndex((f) => f.id === incoming.id);
  if (index === -1) {
    // Never evict the oldest khatmah silently to make room: the caller
    // tells the user to delete one first.
    if (list.length >= MAX_FAMILIES) return { list, family: null, created: false, limitReached: true };
    const family = { ...incoming, selfId: null };
    return { list: [family, ...list], family, created: true };
  }
  const local = list[index];
  const byId = new Map(local.participants.map((p) => [p.id, p]));
  for (const p of incoming.participants) {
    byId.set(p.id, mergeParticipant(byId.get(p.id), p));
  }
  const family = normalizeFamily({
    ...local,
    title: local.title || incoming.title,
    createdAt: local.createdAt || incoming.createdAt,
    updatedAt: Math.min(Math.max(local.updatedAt, incoming.updatedAt), Date.now()),
    selfId: local.selfId,
    participants: [...byId.values()].slice(0, MAX_PARTICIPANTS),
  });
  const next = [...list];
  next[index] = family;
  return { list: next, family, created: false };
}

export function replaceFamily(listInput, familyInput) {
  const list = normalizeFamilies(listInput);
  const family = normalizeFamily(familyInput);
  if (!family) return list;
  const index = list.findIndex((f) => f.id === family.id);
  if (index === -1) return list.length >= MAX_FAMILIES ? list : [family, ...list];
  const next = [...list];
  next[index] = family;
  return next;
}

export function removeFamily(listInput, familyId) {
  return normalizeFamilies(listInput).filter((f) => f.id !== familyId);
}
