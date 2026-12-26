// On-device prayer-time calculation (solar position, PrayTimes-style).
// No network, no location tracking: coordinates come from the user's
// manual city choice or explicit geolocation tap.
export const METHODS = [
  { id: 'Makkah', name: 'Umm al-Qura (Makkah)', fajr: 18.5, isha: '90min' },
  { id: 'MWL', name: 'Muslim World League', fajr: 18, isha: 17 },
  { id: 'Egypt', name: 'Egyptian General Authority', fajr: 19.5, isha: 17.5 },
  { id: 'Karachi', name: 'Univ. of Islamic Sciences, Karachi', fajr: 18, isha: 18 },
  { id: 'ISNA', name: 'ISNA (North America)', fajr: 15, isha: 15 },
];
export const CITIES = [
  { name: 'جدة', country: 'السعودية', lat: 21.4858, lng: 39.1925 },
  { name: 'مكة المكرمة', country: 'السعودية', lat: 21.4225, lng: 39.8262 },
  { name: 'المدينة المنورة', country: 'السعودية', lat: 24.4672, lng: 39.6111 },
  { name: 'الرياض', country: 'السعودية', lat: 24.7136, lng: 46.6753 },
  { name: 'الدمام', country: 'السعودية', lat: 26.4207, lng: 50.0888 },
  { name: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357 },
  { name: 'دبي', country: 'الإمارات', lat: 25.2048, lng: 55.2708 },
  { name: 'الدوحة', country: 'قطر', lat: 25.2854, lng: 51.531 },
  { name: 'الكويت', country: 'الكويت', lat: 29.3759, lng: 47.9774 },
  { name: 'إسطنبول', country: 'تركيا', lat: 41.0082, lng: 28.9784 },
  { name: 'كراتشي', country: 'باكستان', lat: 24.8608, lng: 67.0011 },
  { name: 'دكا', country: 'بنغلاديش', lat: 23.8103, lng: 90.4125 },
  { name: 'جاكرتا', country: 'إندونيسيا', lat: -6.2088, lng: 106.8456 },
  { name: 'كوالالمبور', country: 'ماليزيا', lat: 3.139, lng: 101.6869 },
  { name: 'مانيلا', country: 'الفلبين', lat: 14.5995, lng: 120.9842 },
  { name: 'نيروبي', country: 'كينيا', lat: -1.2921, lng: 36.8219 },
  { name: 'كاتماندو', country: 'نيبال', lat: 27.7172, lng: 85.324 },
  { name: 'لندن', country: 'بريطانيا', lat: 51.5074, lng: -0.1278 },
  { name: 'نيويورك', country: 'أمريكا', lat: 40.7128, lng: -74.006 },
];
const D = Math.PI / 180;
const fix = (a, b) => a - b * Math.floor(a / b);
function julian(y, m, d) { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + (2 - A + Math.floor(A / 4)) - 1524.5; }
function sunPos(jd) {
  const Dd = jd - 2451545.0, g = fix(357.529 + 0.98560028 * Dd, 360) * D, q = fix(280.459 + 0.98564736 * Dd, 360);
  const L = fix(q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g), 360) * D, e = (23.439 - 0.00000036 * Dd) * D;
  let RA = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / D / 15; RA = fix(RA, 24);
  return { decl: Math.asin(Math.sin(e) * Math.sin(L)) / D, eqt: q / 15 - RA };
}
function hourAngle(angle, lat, decl) {
  const c = (-Math.sin(angle * D) - Math.sin(decl * D) * Math.sin(lat * D)) / (Math.cos(decl * D) * Math.cos(lat * D));
  return c < -1 || c > 1 ? NaN : Math.acos(c) / D / 15;
}
export function calcPrayerTimes({ lat, lng, date = new Date(), method = 'Makkah' }) {
  const m = METHODS.find((x) => x.id === method) ?? METHODS[0];
  const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / 360;
  const { decl, eqt } = sunPos(jd);
  const noon = fix(12 - eqt, 24);
  const tz = -date.getTimezoneOffset() / 60;
  const base = noon + tz - lng / 15;
  const t = (h) => { if (!Number.isFinite(h)) return null; const d = new Date(date); d.setHours(0, 0, 0, 0); d.setMinutes(Math.round(h * 60)); return d; };
  const sunriseH = base - hourAngle(0.833, lat, decl);
  const maghribH = base + hourAngle(0.833, lat, decl);
  const asrAngle = -Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * D))) / D;
  const ramadan = (() => { try { return new Intl.DateTimeFormat('en-u-ca-islamic', { month: 'numeric' }).format(date) === '9'; } catch { return false; } })();
  return {
    fajr: t(base - hourAngle(m.fajr, lat, decl)),
    sunrise: t(sunriseH),
    dhuhr: t(base),
    asr: t(base + hourAngle(asrAngle, lat, decl)),
    maghrib: t(maghribH),
    isha: m.isha === '90min' ? t(maghribH + (ramadan ? 2 : 1.5)) : t(base + hourAngle(m.isha, lat, decl)),
  };
}
export function qiblaBearing(lat, lng) {
  const dLng = (39.8262 - lng) * D;
  const y = Math.sin(dLng);
  const x = Math.cos(lat * D) * Math.tan(21.4225 * D) - Math.sin(lat * D) * Math.cos(dLng);
  return ((Math.atan2(y, x) / D) % 360 + 360) % 360;
}
