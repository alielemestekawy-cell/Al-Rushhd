// Free location choice for prayer times & qibla (2026-12-27).
// Three routes, all user-initiated, nothing tracked:
// 1. GPS (browser geolocation, only on explicit tap).
// 2. City/town search via Open-Meteo Geocoding (free, no key) — only the typed
//    place name is sent; the user's own position never leaves the device.
// 3. Manual latitude/longitude entry.
// The chosen coordinates + label + IANA time zone are stored only in
// localStorage by the app. Place search returns the place's own time
// zone; GPS/manual entry default to the device zone, changeable in
// the picker.

export const validCoords = (lat, lng) =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

/** Search places by name. Returns [{ name, lat, lng, tz, country, countryCode }] (max 5).
 *  The country code lets the app pick the local prayer calculation
 *  method automatically; it is stored only on the device. */
export async function searchPlaces(query, lang = 'en') {
  const q = String(query ?? '').trim();
  if (q.length < 2) return [];
  const url = 'https://geocoding-api.open-meteo.com/v1/search?count=5&format=json'
    + `&language=${encodeURIComponent(lang)}&name=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  return (Array.isArray(j.results) ? j.results : [])
    .map((row) => ({
      name: [row.name, row.admin1, row.country].filter(Boolean).join(', '),
      lat: Number(row.latitude),
      lng: Number(row.longitude),
      tz: row.timezone || '',
      country: row.country || '',
      countryCode: String(row.country_code || '').toUpperCase(),
    }))
    .filter((p) => p.name && validCoords(p.lat, p.lng));
}

/** All IANA zones the browser knows (for the manual picker). */
export function timeZones() {
  try {
    const zones = Intl.supportedValuesOf?.('timeZone');
    if (Array.isArray(zones) && zones.length) return zones;
  } catch { /* fall through */ }
  return ['Asia/Riyadh', 'Africa/Cairo', 'Europe/London', 'America/New_York', 'Asia/Karachi', 'Asia/Dhaka', 'Asia/Jakarta'];
}

export const deviceTimeZone = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh'; }
  catch { return 'Asia/Riyadh'; }
};
