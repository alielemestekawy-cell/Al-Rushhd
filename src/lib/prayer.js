// On-device prayer-time calculation (solar position, PrayTimes-style).
// No network, no location tracking: coordinates come from the user's
// manual city choice or explicit geolocation tap.
export const METHODS = [
  { id: 'Makkah', name: 'Umm al-Qura (Makkah)', nameAr: 'أم القرى (مكة)', fajr: 18.5, isha: '90min' },
  { id: 'MWL', name: 'Muslim World League', nameAr: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
  { id: 'Egypt', name: 'Egyptian General Authority', nameAr: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
  { id: 'Karachi', name: 'Univ. of Islamic Sciences, Karachi', nameAr: 'جامعة العلوم الإسلامية، كراتشي', fajr: 18, isha: 18 },
  { id: 'ISNA', name: 'ISNA (North America)', nameAr: 'الجمعية الإسلامية لأمريكا الشمالية', fajr: 15, isha: 15 },
];
export const CITIES = [
  { name: 'جدة', country: 'السعودية', nameEn: 'Jeddah', countryEn: 'Saudi Arabia', lat: 21.4858, lng: 39.1925, tz: 'Asia/Riyadh' },
  { name: 'مكة المكرمة', country: 'السعودية', nameEn: 'Makkah', countryEn: 'Saudi Arabia', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh' },
  { name: 'المدينة المنورة', country: 'السعودية', nameEn: 'Madinah', countryEn: 'Saudi Arabia', lat: 24.4672, lng: 39.6111, tz: 'Asia/Riyadh' },
  { name: 'الرياض', country: 'السعودية', nameEn: 'Riyadh', countryEn: 'Saudi Arabia', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh' },
  { name: 'الدمام', country: 'السعودية', nameEn: 'Dammam', countryEn: 'Saudi Arabia', lat: 26.4207, lng: 50.0888, tz: 'Asia/Riyadh' },
  { name: 'القاهرة', country: 'مصر', nameEn: 'Cairo', countryEn: 'Egypt', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
  { name: 'دبي', country: 'الإمارات', nameEn: 'Dubai', countryEn: 'UAE', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai' },
  { name: 'الدوحة', country: 'قطر', nameEn: 'Doha', countryEn: 'Qatar', lat: 25.2854, lng: 51.531, tz: 'Asia/Qatar' },
  { name: 'الكويت', country: 'الكويت', nameEn: 'Kuwait City', countryEn: 'Kuwait', lat: 29.3759, lng: 47.9774, tz: 'Asia/Kuwait' },
  { name: 'إسطنبول', country: 'تركيا', nameEn: 'Istanbul', countryEn: 'Türkiye', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
  { name: 'كراتشي', country: 'باكستان', nameEn: 'Karachi', countryEn: 'Pakistan', lat: 24.8608, lng: 67.0011, tz: 'Asia/Karachi' },
  { name: 'دكا', country: 'بنغلاديش', nameEn: 'Dhaka', countryEn: 'Bangladesh', lat: 23.8103, lng: 90.4125, tz: 'Asia/Dhaka' },
  { name: 'جاكرتا', country: 'إندونيسيا', nameEn: 'Jakarta', countryEn: 'Indonesia', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta' },
  { name: 'كوالالمبور', country: 'ماليزيا', nameEn: 'Kuala Lumpur', countryEn: 'Malaysia', lat: 3.139, lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
  { name: 'مانيلا', country: 'الفلبين', nameEn: 'Manila', countryEn: 'Philippines', lat: 14.5995, lng: 120.9842, tz: 'Asia/Manila' },
  { name: 'نيروبي', country: 'كينيا', nameEn: 'Nairobi', countryEn: 'Kenya', lat: -1.2921, lng: 36.8219, tz: 'Africa/Nairobi' },
  { name: 'كاتماندو', country: 'نيبال', nameEn: 'Kathmandu', countryEn: 'Nepal', lat: 27.7172, lng: 85.324, tz: 'Asia/Kathmandu' },
  { name: 'لندن', country: 'بريطانيا', nameEn: 'London', countryEn: 'United Kingdom', lat: 51.5074, lng: -0.1278, tz: 'Europe/London' },
  { name: 'نيويورك', country: 'أمريكا', nameEn: 'New York', countryEn: 'United States', lat: 40.7128, lng: -74.006, tz: 'America/New_York' },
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
/** UTC offset (hours) of an IANA zone at an instant — DST-aware via Intl. */
export function tzOffsetHours(tz, date = new Date()) {
  if (!tz) return -date.getTimezoneOffset() / 60;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    }).formatToParts(date);
    const v = Object.fromEntries(parts.map((x) => [x.type, Number(x.value)]));
    const asUTC = Date.UTC(v.year, v.month - 1, v.day, v.hour % 24, v.minute, v.second);
    return (asUTC - date.getTime()) / 3600000;
  } catch {
    return -date.getTimezoneOffset() / 60;
  }
}
function datePartsInTz(tz, date) {
  if (!tz) return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
    const v = Object.fromEntries(parts.map((x) => [x.type, Number(x.value)]));
    return { y: v.year, m: v.month, d: v.day };
  } catch {
    return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
  }
}
export function calcPrayerTimes({ lat, lng, date = new Date(), method = 'Makkah', tz = null }) {
  const m = METHODS.find((x) => x.id === method) ?? METHODS[0];
  const { y, m: mo, d } = datePartsInTz(tz, date);
  const jd = julian(y, mo, d) - lng / 360;
  const { decl, eqt } = sunPos(jd);
  const noon = fix(12 - eqt, 24);
  // Prayer wall-clock times belong to the chosen city, not the device:
  // use the city's IANA offset (DST-aware), then return absolute instants.
  const offset = tzOffsetHours(tz, new Date(Date.UTC(y, mo - 1, d, 12)));
  const base = noon + offset - lng / 15;
  const t = (h) => {
    if (!Number.isFinite(h)) return null;
    return new Date(Date.UTC(y, mo - 1, d) + Math.round(h * 60) * 60000 - offset * 3600000);
  };
  const sunriseH = base - hourAngle(0.833, lat, decl);
  const maghribH = base + hourAngle(0.833, lat, decl);
  const asrAngle = -Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl) * D))) / D;
  const ramadan = (() => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', timeZone: tz || undefined }).format(date) === '9'; } catch { return false; } })();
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
