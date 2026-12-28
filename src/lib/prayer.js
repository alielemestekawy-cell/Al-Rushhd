// On-device prayer-time calculation (solar position, PrayTimes-style).
// No network, no location tracking: coordinates come from the user's
// manual city choice or explicit geolocation tap.
//
// Calculation methods are the widely used conventions (Fajr/Isha solar
// depression angles, or a fixed Isha interval after Maghrib for
// Umm al-Qura, Qatar and the Gulf). The automatic choice follows the
// country when it is known (quick city / place search), otherwise the
// chosen IANA time zone, otherwise the coordinates. The user can always
// override the method and the Asr madhab manually, and can add or
// subtract minutes per prayer to match a local mosque; all of that is
// stored only on the device by the app.
export const METHODS = [
  { id: 'Makkah', name: 'Umm al-Qura (Makkah)', nameAr: 'أم القرى (مكة)', fajr: 18.5, ishaMinutes: 90, ramadanIshaMinutes: 120 },
  { id: 'MWL', name: 'Muslim World League', nameAr: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
  { id: 'Egypt', name: 'Egyptian General Authority', nameAr: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
  { id: 'Karachi', name: 'Univ. of Islamic Sciences, Karachi', nameAr: 'جامعة العلوم الإسلامية، كراتشي', fajr: 18, isha: 18 },
  { id: 'ISNA', name: 'ISNA (North America)', nameAr: 'الجمعية الإسلامية لأمريكا الشمالية', fajr: 15, isha: 15 },
  { id: 'Dubai', name: 'UAE (Dubai)', nameAr: 'الإمارات (دبي)', fajr: 18.2, isha: 18.2 },
  { id: 'Gulf', name: 'Gulf Region', nameAr: 'منطقة الخليج', fajr: 19.5, ishaMinutes: 90, ramadanIshaMinutes: 120 },
  { id: 'Kuwait', name: 'Kuwait', nameAr: 'الكويت', fajr: 18, isha: 17.5 },
  { id: 'Qatar', name: 'Qatar', nameAr: 'قطر', fajr: 18, ishaMinutes: 90, ramadanIshaMinutes: 120 },
  { id: 'Turkey', name: 'Diyanet (Türkiye)', nameAr: 'الشؤون الدينية (تركيا)', fajr: 18, isha: 17 },
  { id: 'Jordan', name: 'Jordan Awqaf', nameAr: 'أوقاف الأردن', fajr: 18, isha: 18 },
  { id: 'Morocco', name: 'Morocco (Habous)', nameAr: 'المغرب (الأوقاف)', fajr: 19, isha: 17 },
  { id: 'Algeria', name: 'Algeria', nameAr: 'الجزائر', fajr: 18, isha: 17 },
  { id: 'Tunisia', name: 'Tunisia', nameAr: 'تونس', fajr: 18, isha: 18 },
  { id: 'Tehran', name: 'Tehran (Univ. of Tehran)', nameAr: 'طهران (جامعة طهران)', fajr: 17.7, isha: 14, maghribAngle: 4.5 },
  { id: 'Jafari', name: 'Jafari (Leva, Qom)', nameAr: 'الجعفري (قم)', fajr: 16, isha: 14, maghribAngle: 4 },
  { id: 'Singapore', name: 'Singapore (MUIS)', nameAr: 'سنغافورة', fajr: 20, isha: 18 },
  { id: 'Malaysia', name: 'Malaysia (JAKIM)', nameAr: 'ماليزيا (جاكيم)', fajr: 20, isha: 18 },
  { id: 'Indonesia', name: 'Indonesia (Kemenag)', nameAr: 'إندونيسيا (وزارة الشؤون الدينية)', fajr: 20, isha: 18 },
  { id: 'France', name: 'France (UOIF)', nameAr: 'فرنسا (اتحاد المنظمات الإسلامية)', fajr: 12, isha: 12 },
  { id: 'Portugal', name: 'Portugal (Lisbon)', nameAr: 'البرتغال (لشبونة)', fajr: 18, ishaMinutes: 77 },
  { id: 'Russia', name: 'Russia (Spiritual Administration)', nameAr: 'روسيا', fajr: 16, isha: 15 },
];
export const MADHABS = [
  { id: 'standard', asrFactor: 1 },
  { id: 'hanafi', asrFactor: 2 },
];
export const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const DEFAULT_ADJUSTMENTS = Object.fromEntries(PRAYER_KEYS.map((k) => [k, 0]));

/** Clamp a per-prayer minute adjustment to a sane whole-minute range. */
export function clampAdjustment(value) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.max(-30, Math.min(30, n)) : 0;
}
export function normalizeAdjustments(value) {
  const out = { ...DEFAULT_ADJUSTMENTS };
  if (value && typeof value === 'object')
    for (const k of PRAYER_KEYS) out[k] = clampAdjustment(value[k] ?? 0);
  return out;
}

export const CITIES = [
  { name: 'جدة', country: 'السعودية', nameEn: 'Jeddah', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 21.4858, lng: 39.1925, tz: 'Asia/Riyadh' },
  { name: 'مكة المكرمة', country: 'السعودية', nameEn: 'Makkah', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh' },
  { name: 'المدينة المنورة', country: 'السعودية', nameEn: 'Madinah', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 24.4672, lng: 39.6111, tz: 'Asia/Riyadh' },
  { name: 'الرياض', country: 'السعودية', nameEn: 'Riyadh', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh' },
  { name: 'الدمام', country: 'السعودية', nameEn: 'Dammam', countryEn: 'Saudi Arabia', countryCode: 'SA', lat: 26.4207, lng: 50.0888, tz: 'Asia/Riyadh' },
  { name: 'القاهرة', country: 'مصر', nameEn: 'Cairo', countryEn: 'Egypt', countryCode: 'EG', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
  { name: 'دبي', country: 'الإمارات', nameEn: 'Dubai', countryEn: 'UAE', countryCode: 'AE', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai' },
  { name: 'الدوحة', country: 'قطر', nameEn: 'Doha', countryEn: 'Qatar', countryCode: 'QA', lat: 25.2854, lng: 51.531, tz: 'Asia/Qatar' },
  { name: 'الكويت', country: 'الكويت', nameEn: 'Kuwait City', countryEn: 'Kuwait', countryCode: 'KW', lat: 29.3759, lng: 47.9774, tz: 'Asia/Kuwait' },
  { name: 'إسطنبول', country: 'تركيا', nameEn: 'Istanbul', countryEn: 'Türkiye', countryCode: 'TR', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
  { name: 'كراتشي', country: 'باكستان', nameEn: 'Karachi', countryEn: 'Pakistan', countryCode: 'PK', lat: 24.8608, lng: 67.0011, tz: 'Asia/Karachi' },
  { name: 'دكا', country: 'بنغلاديش', nameEn: 'Dhaka', countryEn: 'Bangladesh', countryCode: 'BD', lat: 23.8103, lng: 90.4125, tz: 'Asia/Dhaka' },
  { name: 'جاكرتا', country: 'إندونيسيا', nameEn: 'Jakarta', countryEn: 'Indonesia', countryCode: 'ID', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta' },
  { name: 'كوالالمبور', country: 'ماليزيا', nameEn: 'Kuala Lumpur', countryEn: 'Malaysia', countryCode: 'MY', lat: 3.139, lng: 101.6869, tz: 'Asia/Kuala_Lumpur' },
  { name: 'مانيلا', country: 'الفلبين', nameEn: 'Manila', countryEn: 'Philippines', countryCode: 'PH', lat: 14.5995, lng: 120.9842, tz: 'Asia/Manila' },
  { name: 'نيروبي', country: 'كينيا', nameEn: 'Nairobi', countryEn: 'Kenya', countryCode: 'KE', lat: -1.2921, lng: 36.8219, tz: 'Africa/Nairobi' },
  { name: 'كاتماندو', country: 'نيبال', nameEn: 'Kathmandu', countryEn: 'Nepal', countryCode: 'NP', lat: 27.7172, lng: 85.324, tz: 'Asia/Kathmandu' },
  { name: 'لندن', country: 'بريطانيا', nameEn: 'London', countryEn: 'United Kingdom', countryCode: 'GB', lat: 51.5074, lng: -0.1278, tz: 'Europe/London' },
  { name: 'نيويورك', country: 'أمريكا', nameEn: 'New York', countryEn: 'United States', countryCode: 'US', lat: 40.7128, lng: -74.006, tz: 'America/New_York' },
];

// Automatic convention by country (ISO 3166-1 alpha-2). Countries not
// listed fall back to the Muslim World League convention.
const METHOD_BY_COUNTRY = {
  SA: 'Makkah', YE: 'Makkah',
  EG: 'Egypt', SD: 'Egypt', LY: 'Egypt',
  AE: 'Dubai', OM: 'Gulf', BH: 'Gulf',
  QA: 'Qatar', KW: 'Kuwait',
  TR: 'Turkey',
  JO: 'Jordan', PS: 'Jordan',
  MA: 'Morocco', DZ: 'Algeria', TN: 'Tunisia',
  IR: 'Tehran', AZ: 'Jafari', IQ: 'Jafari',
  PK: 'Karachi', BD: 'Karachi', IN: 'Karachi', NP: 'Karachi', AF: 'Karachi', LK: 'Karachi',
  SG: 'Singapore', MY: 'Malaysia', BN: 'Malaysia', ID: 'Indonesia',
  FR: 'France', PT: 'Portugal',
  RU: 'Russia', KZ: 'Russia', KG: 'Russia', UZ: 'Russia', TJ: 'Russia', TM: 'Russia', BY: 'Russia',
  US: 'ISNA', CA: 'ISNA',
};
// Automatic Asr madhab: Hanafi where it is the predominant school,
// otherwise the majority (Shafi'i/Maliki/Hanbali) shadow factor of 1.
// This is only a starting point — the manual choice always wins.
const HANAFI_COUNTRIES = new Set([
  'PK', 'BD', 'IN', 'NP', 'AF', 'TR', 'IQ', 'SY', 'KZ', 'KG', 'UZ', 'TJ', 'TM',
  'BA', 'XK', 'AL', 'MK', 'BG', 'ZA', 'CN', 'RU', 'BY', 'UA', 'GE',
]);
// IANA zone -> country, for GPS/manual locations where no country code
// is known. Only zones with an unambiguous home country are listed.
const COUNTRY_BY_TZ = {
  'Asia/Riyadh': 'SA', 'Africa/Cairo': 'EG', 'Asia/Dubai': 'AE', 'Asia/Qatar': 'QA',
  'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM', 'Asia/Aden': 'YE',
  'Europe/Istanbul': 'TR', 'Asia/Istanbul': 'TR', 'Asia/Amman': 'JO', 'Asia/Jerusalem': 'PS',
  'Asia/Hebron': 'PS', 'Africa/Casablanca': 'MA', 'Africa/Algiers': 'DZ', 'Africa/Tunis': 'TN',
  'Africa/Tripoli': 'LY', 'Africa/Khartoum': 'SD', 'Asia/Tehran': 'IR', 'Asia/Baku': 'AZ',
  'Asia/Baghdad': 'IQ', 'Asia/Damascus': 'SY', 'Asia/Beirut': 'LB',
  'Asia/Karachi': 'PK', 'Asia/Dhaka': 'BD', 'Asia/Kathmandu': 'NP', 'Asia/Kabul': 'AF',
  'Asia/Colombo': 'LK', 'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Brunei': 'BN',
  'Asia/Jakarta': 'ID', 'Asia/Makassar': 'ID', 'Asia/Jayapura': 'ID', 'Asia/Manila': 'PH',
  'Europe/Paris': 'FR', 'Europe/Lisbon': 'PT', 'Europe/London': 'GB', 'Europe/Dublin': 'IE',
  'Europe/Berlin': 'DE', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE', 'Europe/Vienna': 'AT', 'Europe/Stockholm': 'SE', 'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK', 'Europe/Helsinki': 'FI', 'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ',
  'Europe/Budapest': 'HU', 'Europe/Bucharest': 'RO', 'Europe/Sofia': 'BG', 'Europe/Athens': 'GR',
  'Europe/Sarajevo': 'BA', 'Europe/Tirane': 'AL', 'Europe/Skopje': 'MK', 'Europe/Kyiv': 'UA',
  'Europe/Kiev': 'UA', 'Europe/Moscow': 'RU', 'Europe/Minsk': 'BY', 'Asia/Yekaterinburg': 'RU',
  'Asia/Novosibirsk': 'RU', 'Asia/Vladivostok': 'RU', 'Asia/Almaty': 'KZ', 'Asia/Qyzylorda': 'KZ',
  'Asia/Bishkek': 'KG', 'Asia/Tashkent': 'UZ', 'Asia/Dushanbe': 'TJ', 'Asia/Ashgabat': 'TM',
  'Asia/Tbilisi': 'GE', 'Asia/Yerevan': 'AM', 'Africa/Nairobi': 'KE', 'Africa/Dar_es_Salaam': 'TZ',
  'Africa/Kampala': 'UG', 'Africa/Lagos': 'NG', 'Africa/Dakar': 'SN', 'Africa/Accra': 'GH',
  'Africa/Johannesburg': 'ZA', 'Africa/Addis_Ababa': 'ET', 'Africa/Mogadishu': 'SO',
  'Asia/Bangkok': 'TH', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Phnom_Penh': 'KH',
  'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Shanghai': 'CN', 'Asia/Hong_Kong': 'HK',
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Perth': 'AU',
  'Pacific/Auckland': 'NZ', 'America/Toronto': 'CA', 'America/Vancouver': 'CA',
  'America/Mexico_City': 'MX', 'America/Monterrey': 'MX', 'America/Tijuana': 'MX',
  'America/Sao_Paulo': 'BR', 'America/Argentina/Buenos_Aires': 'AR',
  // Latin America follows the Muslim World League convention (the
  // fallback), never ISNA: name its zones so the American fallback
  // below cannot claim them for the United States.
  'America/Bogota': 'CO', 'America/Lima': 'PE', 'America/Santiago': 'CL',
  'America/La_Paz': 'BO', 'America/Caracas': 'VE', 'America/Guayaquil': 'EC',
  'America/Asuncion': 'PY', 'America/Montevideo': 'UY', 'America/Panama': 'PA',
  'America/Guatemala': 'GT', 'America/Tegucigalpa': 'HN', 'America/Managua': 'NI',
  'America/El_Salvador': 'SV', 'America/Costa_Rica': 'CR', 'America/Santo_Domingo': 'DO',
  'America/Havana': 'CU', 'America/Port-au-Prince': 'HT', 'America/Puerto_Rico': 'PR',
  'America/Manaus': 'BR', 'America/Fortaleza': 'BR', 'America/Recife': 'BR',
  'America/Bahia': 'BR', 'America/Belem': 'BR', 'America/Campo_Grande': 'BR',
  'America/Cuiaba': 'BR', 'America/Porto_Velho': 'BR', 'America/Boa_Vista': 'BR',
  'America/Rio_Branco': 'BR', 'America/Maceio': 'BR', 'America/Araguaina': 'BR',
  'America/Santarem': 'BR', 'America/Noronha': 'BR',
};
// United States / Canadian IANA zones, for the American fallback: only
// these may resolve to US/CA (and thus ISNA). Any other American zone
// is Latin America or the Caribbean and keeps the MWL fallback.
const US_TZ = new Set([
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Phoenix',
  'America/Los_Angeles', 'America/Anchorage', 'America/Detroit', 'America/Boise',
  'America/Indiana/Indianapolis', 'America/Indiana/Knox', 'America/Indiana/Marengo',
  'America/Indiana/Petersburg', 'America/Indiana/Tell_City', 'America/Indiana/Vevay',
  'America/Indiana/Vincennes', 'America/Indiana/Winamac', 'America/Kentucky/Louisville',
  'America/Kentucky/Monticello', 'America/Menominee', 'America/North_Dakota/Beulah',
  'America/North_Dakota/Center', 'America/North_Dakota/New_Salem', 'America/Juneau',
  'America/Sitka', 'America/Yakutat', 'America/Nome', 'America/Adak', 'Pacific/Honolulu',
]);
const CA_TZ = new Set([
  'America/Toronto', 'America/Vancouver', 'America/Montreal', 'America/Winnipeg',
  'America/Halifax', 'America/Edmonton', 'America/Regina', 'America/St_Johns',
  'America/Moncton', 'America/Whitehorse', 'America/Yellowknife', 'America/Iqaluit',
  'America/Rankin_Inlet', 'America/Resolute', 'America/Inuvik', 'America/Dawson',
  'America/Creston', 'America/Fort_Nelson', 'America/Swift_Current', 'America/Atikokan',
  'America/Blanc-Sablon', 'America/Goose_Bay', 'America/Cambridge_Bay',
]);
// Rough coordinate boxes, used only when neither country nor a known
// time zone is available. Smaller countries come first.
const COUNTRY_BOXES = [
  ['QA', 24.4, 26.2, 50.7, 51.7], ['KW', 28.5, 30.1, 46.5, 48.5],
  ['BH', 25.8, 26.4, 50.3, 50.9], ['SG', 1.2, 1.5, 103.6, 104.1],
  ['AE', 22.6, 26.1, 51.0, 56.4], ['JO', 29.2, 33.4, 34.9, 39.3],
  ['EG', 22.0, 31.7, 24.7, 36.9], ['SA', 16.0, 32.2, 34.5, 55.7],
  ['TR', 35.8, 42.3, 25.6, 45.0], ['IR', 25.0, 39.8, 44.0, 63.3],
  ['PK', 23.5, 37.1, 60.9, 77.8], ['BD', 20.6, 26.7, 88.0, 92.7],
  ['NP', 26.3, 30.5, 80.0, 88.2], ['PH', 4.5, 21.3, 116.9, 126.6],
  ['MY', 0.8, 7.4, 99.6, 119.3], ['ID', -11.0, 6.0, 95.0, 141.0],
  ['KE', -5.0, 5.0, 33.9, 41.9], ['FR', 41.3, 51.1, -5.2, 9.6],
  ['GB', 49.9, 58.7, -8.2, 1.8], ['US', 24.4, 49.4, -125.0, -66.9],
];
function countryOf({ countryCode = '', tz = '', lat, lng } = {}) {
  const cc = String(countryCode ?? '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(cc)) return cc;
  if (tz && COUNTRY_BY_TZ[tz]) return COUNTRY_BY_TZ[tz];
  // Indian zones are numerous; every Asia/Kolkata-style zone is India.
  if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'IN';
  if (tz && tz.startsWith('America/Argentina/')) return 'AR';
  if (tz && US_TZ.has(tz)) return 'US';
  if (tz && CA_TZ.has(tz)) return 'CA';
  // Any other American zone is Latin America / the Caribbean: leave the
  // country unknown so the method stays Muslim World League, not ISNA.
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    for (const [code, la1, la2, ln1, ln2] of COUNTRY_BOXES)
      if (lat >= la1 && lat <= la2 && lng >= ln1 && lng <= ln2) return code;
  }
  return '';
}
/** Automatic calculation method for a place. */
export function resolveAutoMethod(place = {}) {
  return METHOD_BY_COUNTRY[countryOf(place)] ?? 'MWL';
}
/** Automatic Asr madhab for a place: 'hanafi' or 'standard'. */
export function resolveAutoMadhab(place = {}) {
  return HANAFI_COUNTRIES.has(countryOf(place)) ? 'hanafi' : 'standard';
}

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
export function calcPrayerTimes({ lat, lng, date = new Date(), method = 'Makkah', tz = null, madhab = 'standard', adjustments = null }) {
  const m = METHODS.find((x) => x.id === method) ?? METHODS[0];
  const asrFactor = MADHABS.find((x) => x.id === madhab)?.asrFactor ?? 1;
  const adj = normalizeAdjustments(adjustments);
  const { y, m: mo, d } = datePartsInTz(tz, date);
  const jd = julian(y, mo, d) - lng / 360;
  const { decl, eqt } = sunPos(jd);
  const noon = fix(12 - eqt, 24);
  // Prayer wall-clock times belong to the chosen city, not the device:
  // use the city's IANA offset (DST-aware), then return absolute instants.
  const offset = tzOffsetHours(tz, new Date(Date.UTC(y, mo - 1, d, 12)));
  const base = noon + offset - lng / 15;
  const t = (key, h) => {
    if (!Number.isFinite(h)) return null;
    return new Date(Date.UTC(y, mo - 1, d) + Math.round((h + adj[key] / 60) * 60) * 60000 - offset * 3600000);
  };
  // Polar day/night: the sun may not rise or set at all. Fall back to
  // the nearest latitude where it does (the common "nearest city"
  // approach), keeping the place's longitude and time zone. Ordinary
  // latitudes are untouched, so existing times do not change.
  let effLat = lat;
  if (!Number.isFinite(hourAngle(0.833, lat, decl))) effLat = Math.sign(lat || 1) * 48.5;
  const sunriseH = base - hourAngle(0.833, effLat, decl);
  const sunsetH = base + hourAngle(0.833, effLat, decl);
  const nightH = 24 - (sunsetH - sunriseH);
  // High latitudes in summer: the sun may never sink to the Fajr/Isha
  // angle. Use the angle-based portion of the night instead of
  // returning no time at all.
  const angleTime = (angle, before) => {
    const ha = hourAngle(angle, effLat, decl);
    if (Number.isFinite(ha)) return before ? base - ha : base + ha;
    return before ? sunriseH - (angle / 60) * nightH : sunsetH + (angle / 60) * nightH;
  };
  const maghribH = m.maghribAngle ? angleTime(m.maghribAngle, false) : sunsetH;
  let asrH = base + hourAngle(-Math.atan(1 / (asrFactor + Math.tan(Math.abs(effLat - decl) * D))) / D, effLat, decl);
  if (!Number.isFinite(asrH)) asrH = base + (sunsetH - base) / 2;
  const ramadan = (() => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', timeZone: tz || undefined }).format(date) === '9'; } catch { return false; } })();
  let ishaH = m.ishaMinutes
    ? maghribH + ((ramadan && m.ramadanIshaMinutes) ? m.ramadanIshaMinutes : m.ishaMinutes) / 60
    : angleTime(m.isha, false);
  // High latitudes with an angle-based Maghrib (Tehran/Jafari): the
  // angle-portion fallback for Isha is measured from sunset and can
  // land before the later angle-based Maghrib. Isha must follow
  // Maghrib, spaced by the same angle-portion rule.
  if (ishaH <= maghribH) {
    const gapAngle = Math.max(1, (m.isha ?? 14) - (m.maghribAngle ?? 0));
    ishaH = maghribH + (gapAngle / 60) * nightH;
  }
  return {
    fajr: t('fajr', angleTime(m.fajr, true)),
    sunrise: t('sunrise', sunriseH),
    dhuhr: t('dhuhr', base),
    asr: t('asr', asrH),
    maghrib: t('maghrib', maghribH),
    isha: t('isha', ishaH),
  };
}
export function qiblaBearing(lat, lng) {
  const dLng = (39.8262 - lng) * D;
  const y = Math.sin(dLng);
  const x = Math.cos(lat * D) * Math.tan(21.4225 * D) - Math.sin(lat * D) * Math.cos(dLng);
  return ((Math.atan2(y, x) / D) % 360 + 360) % 360;
}
