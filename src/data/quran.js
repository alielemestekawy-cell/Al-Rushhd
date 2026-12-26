// الرشد — بيانات المصحف والقراء (quran.js)
// - SURAHS: 114 سورة (رقم، اسم عربي، اسم إنجليزي وترجمته، عدد الآيات، مكية/مدنية)
//   من بيانات AlQuran Cloud الوصفية (api.alquran.cloud/v1/meta) عند البناء.
//   تصنيف مكية/مدنية يتبع ذلك المصدر؛ بعض السور مختلف في تصنيفها عند العلماء.
// - RECITERS: 174 قارئا بمصحف كامل (114 سورة) من MP3Quran API
//   (mp3quran.net/api/v3/reciters?language=ar) عند البناء؛ المصدر أعاد 246 قارئا
//   منهم 174 بمصحف كامل فاقتصرنا عليهم. البث من خادم القارئ الخارجي:
//   رابط السورة = server + رقم السورة بثلاث خانات + ".mp3" (مثال: server + "001.mp3").
//   لا ملفات MP3 محلية في المشروع. تحقق من شروط استخدام MP3Quran قبل النشر التجاري.
// - BAHTIMI: الشيخ كامل يوسف البهتيمي غير موجود في قائمة MP3Quran، ولا نعرف له
//   مصحفا مرتلا كاملا متاحا للبث؛ الموجود «ما تيسر» من تسجيلات إذاعية ومحفلية.
//   الروابط خارجية فقط ولا نستضيف صوتا.

export const SURAHS = [
  {
    "number": 1,
    "name": "ٱلْفَاتِحَةِ",
    "englishName": "Al-Faatiha",
    "englishNameTranslation": "The Opening",
    "ayahs": 7,
    "revelation": "مكية"
  },
  {
    "number": 2,
    "name": "البَقَرَةِ",
    "englishName": "Al-Baqara",
    "englishNameTranslation": "The Cow",
    "ayahs": 286,
    "revelation": "مدنية"
  },
  {
    "number": 3,
    "name": "آلِ عِمۡرَانَ",
    "englishName": "Aal-i-Imraan",
    "englishNameTranslation": "The Family of Imraan",
    "ayahs": 200,
    "revelation": "مدنية"
  },
  {
    "number": 4,
    "name": "النِّسَاءِ",
    "englishName": "An-Nisaa",
    "englishNameTranslation": "The Women",
    "ayahs": 176,
    "revelation": "مدنية"
  },
  {
    "number": 5,
    "name": "المَائـِدَةِ",
    "englishName": "Al-Maaida",
    "englishNameTranslation": "The Table",
    "ayahs": 120,
    "revelation": "مدنية"
  },
  {
    "number": 6,
    "name": "الأَنۡعَامِ",
    "englishName": "Al-An'aam",
    "englishNameTranslation": "The Cattle",
    "ayahs": 165,
    "revelation": "مكية"
  },
  {
    "number": 7,
    "name": "الأَعۡرَافِ",
    "englishName": "Al-A'raaf",
    "englishNameTranslation": "The Heights",
    "ayahs": 206,
    "revelation": "مكية"
  },
  {
    "number": 8,
    "name": "الأَنفَالِ",
    "englishName": "Al-Anfaal",
    "englishNameTranslation": "The Spoils of War",
    "ayahs": 75,
    "revelation": "مدنية"
  },
  {
    "number": 9,
    "name": "التَّوۡبَةِ",
    "englishName": "At-Tawba",
    "englishNameTranslation": "The Repentance",
    "ayahs": 129,
    "revelation": "مدنية"
  },
  {
    "number": 10,
    "name": "يُونُسَ",
    "englishName": "Yunus",
    "englishNameTranslation": "Jonas",
    "ayahs": 109,
    "revelation": "مكية"
  },
  {
    "number": 11,
    "name": "هُودٍ",
    "englishName": "Hud",
    "englishNameTranslation": "Hud",
    "ayahs": 123,
    "revelation": "مكية"
  },
  {
    "number": 12,
    "name": "يُوسُفَ",
    "englishName": "Yusuf",
    "englishNameTranslation": "Joseph",
    "ayahs": 111,
    "revelation": "مكية"
  },
  {
    "number": 13,
    "name": "الرَّعۡدِ",
    "englishName": "Ar-Ra'd",
    "englishNameTranslation": "The Thunder",
    "ayahs": 43,
    "revelation": "مدنية"
  },
  {
    "number": 14,
    "name": "إِبۡرَاهِيمَ",
    "englishName": "Ibrahim",
    "englishNameTranslation": "Abraham",
    "ayahs": 52,
    "revelation": "مكية"
  },
  {
    "number": 15,
    "name": "الحِجۡرِ",
    "englishName": "Al-Hijr",
    "englishNameTranslation": "The Rock",
    "ayahs": 99,
    "revelation": "مكية"
  },
  {
    "number": 16,
    "name": "النَّحۡلِ",
    "englishName": "An-Nahl",
    "englishNameTranslation": "The Bee",
    "ayahs": 128,
    "revelation": "مكية"
  },
  {
    "number": 17,
    "name": "الإِسۡرَاءِ",
    "englishName": "Al-Israa",
    "englishNameTranslation": "The Night Journey",
    "ayahs": 111,
    "revelation": "مكية"
  },
  {
    "number": 18,
    "name": "الكَهۡفِ",
    "englishName": "Al-Kahf",
    "englishNameTranslation": "The Cave",
    "ayahs": 110,
    "revelation": "مكية"
  },
  {
    "number": 19,
    "name": "مَرۡيَمَ",
    "englishName": "Maryam",
    "englishNameTranslation": "Mary",
    "ayahs": 98,
    "revelation": "مكية"
  },
  {
    "number": 20,
    "name": "طه",
    "englishName": "Taa-Haa",
    "englishNameTranslation": "Taa-Haa",
    "ayahs": 135,
    "revelation": "مكية"
  },
  {
    "number": 21,
    "name": "الأَنبِيَاءِ",
    "englishName": "Al-Anbiyaa",
    "englishNameTranslation": "The Prophets",
    "ayahs": 112,
    "revelation": "مكية"
  },
  {
    "number": 22,
    "name": "الحَجِّ",
    "englishName": "Al-Hajj",
    "englishNameTranslation": "The Pilgrimage",
    "ayahs": 78,
    "revelation": "مدنية"
  },
  {
    "number": 23,
    "name": "المُؤۡمِنُونَ",
    "englishName": "Al-Muminoon",
    "englishNameTranslation": "The Believers",
    "ayahs": 118,
    "revelation": "مكية"
  },
  {
    "number": 24,
    "name": "النُّورِ",
    "englishName": "An-Noor",
    "englishNameTranslation": "The Light",
    "ayahs": 64,
    "revelation": "مدنية"
  },
  {
    "number": 25,
    "name": "الفُرۡقَانِ",
    "englishName": "Al-Furqaan",
    "englishNameTranslation": "The Criterion",
    "ayahs": 77,
    "revelation": "مكية"
  },
  {
    "number": 26,
    "name": "الشُّعَرَاءِ",
    "englishName": "Ash-Shu'araa",
    "englishNameTranslation": "The Poets",
    "ayahs": 227,
    "revelation": "مكية"
  },
  {
    "number": 27,
    "name": "النَّمۡلِ",
    "englishName": "An-Naml",
    "englishNameTranslation": "The Ant",
    "ayahs": 93,
    "revelation": "مكية"
  },
  {
    "number": 28,
    "name": "القَصَصِ",
    "englishName": "Al-Qasas",
    "englishNameTranslation": "The Stories",
    "ayahs": 88,
    "revelation": "مكية"
  },
  {
    "number": 29,
    "name": "العَنكَبُوتِ",
    "englishName": "Al-Ankaboot",
    "englishNameTranslation": "The Spider",
    "ayahs": 69,
    "revelation": "مكية"
  },
  {
    "number": 30,
    "name": "الرُّومِ",
    "englishName": "Ar-Room",
    "englishNameTranslation": "The Romans",
    "ayahs": 60,
    "revelation": "مكية"
  },
  {
    "number": 31,
    "name": "لُقۡمَانَ",
    "englishName": "Luqman",
    "englishNameTranslation": "Luqman",
    "ayahs": 34,
    "revelation": "مكية"
  },
  {
    "number": 32,
    "name": "السَّجۡدَةِ",
    "englishName": "As-Sajda",
    "englishNameTranslation": "The Prostration",
    "ayahs": 30,
    "revelation": "مكية"
  },
  {
    "number": 33,
    "name": "الأَحۡزَابِ",
    "englishName": "Al-Ahzaab",
    "englishNameTranslation": "The Clans",
    "ayahs": 73,
    "revelation": "مدنية"
  },
  {
    "number": 34,
    "name": "سَبَإٍ",
    "englishName": "Saba",
    "englishNameTranslation": "Sheba",
    "ayahs": 54,
    "revelation": "مكية"
  },
  {
    "number": 35,
    "name": "فَاطِرٍ",
    "englishName": "Faatir",
    "englishNameTranslation": "The Originator",
    "ayahs": 45,
    "revelation": "مكية"
  },
  {
    "number": 36,
    "name": "يسٓ",
    "englishName": "Yaseen",
    "englishNameTranslation": "Yaseen",
    "ayahs": 83,
    "revelation": "مكية"
  },
  {
    "number": 37,
    "name": "الصَّافَّاتِ",
    "englishName": "As-Saaffaat",
    "englishNameTranslation": "Those drawn up in Ranks",
    "ayahs": 182,
    "revelation": "مكية"
  },
  {
    "number": 38,
    "name": "صٓ",
    "englishName": "Saad",
    "englishNameTranslation": "The letter Saad",
    "ayahs": 88,
    "revelation": "مكية"
  },
  {
    "number": 39,
    "name": "الزُّمَرِ",
    "englishName": "Az-Zumar",
    "englishNameTranslation": "The Groups",
    "ayahs": 75,
    "revelation": "مكية"
  },
  {
    "number": 40,
    "name": "غَافِرٍ",
    "englishName": "Ghafir",
    "englishNameTranslation": "The Forgiver",
    "ayahs": 85,
    "revelation": "مكية"
  },
  {
    "number": 41,
    "name": "فُصِّلَتۡ",
    "englishName": "Fussilat",
    "englishNameTranslation": "Explained in detail",
    "ayahs": 54,
    "revelation": "مكية"
  },
  {
    "number": 42,
    "name": "الشُّورَىٰ",
    "englishName": "Ash-Shura",
    "englishNameTranslation": "Consultation",
    "ayahs": 53,
    "revelation": "مكية"
  },
  {
    "number": 43,
    "name": "الزُّخۡرُفِ",
    "englishName": "Az-Zukhruf",
    "englishNameTranslation": "Ornaments of gold",
    "ayahs": 89,
    "revelation": "مكية"
  },
  {
    "number": 44,
    "name": "الدُّخَانِ",
    "englishName": "Ad-Dukhaan",
    "englishNameTranslation": "The Smoke",
    "ayahs": 59,
    "revelation": "مكية"
  },
  {
    "number": 45,
    "name": "الجَاثِيَةِ",
    "englishName": "Al-Jaathiya",
    "englishNameTranslation": "Crouching",
    "ayahs": 37,
    "revelation": "مكية"
  },
  {
    "number": 46,
    "name": "الأَحۡقَافِ",
    "englishName": "Al-Ahqaf",
    "englishNameTranslation": "The Dunes",
    "ayahs": 35,
    "revelation": "مكية"
  },
  {
    "number": 47,
    "name": "مُحَمَّدٍ",
    "englishName": "Muhammad",
    "englishNameTranslation": "Muhammad",
    "ayahs": 38,
    "revelation": "مدنية"
  },
  {
    "number": 48,
    "name": "الفَتۡحِ",
    "englishName": "Al-Fath",
    "englishNameTranslation": "The Victory",
    "ayahs": 29,
    "revelation": "مدنية"
  },
  {
    "number": 49,
    "name": "الحُجُرَاتِ",
    "englishName": "Al-Hujuraat",
    "englishNameTranslation": "The Inner Apartments",
    "ayahs": 18,
    "revelation": "مدنية"
  },
  {
    "number": 50,
    "name": "قٓ",
    "englishName": "Qaaf",
    "englishNameTranslation": "The letter Qaaf",
    "ayahs": 45,
    "revelation": "مكية"
  },
  {
    "number": 51,
    "name": "الذَّارِيَاتِ",
    "englishName": "Adh-Dhaariyat",
    "englishNameTranslation": "The Winnowing Winds",
    "ayahs": 60,
    "revelation": "مكية"
  },
  {
    "number": 52,
    "name": "الطُّورِ",
    "englishName": "At-Tur",
    "englishNameTranslation": "The Mount",
    "ayahs": 49,
    "revelation": "مكية"
  },
  {
    "number": 53,
    "name": "النَّجۡمِ",
    "englishName": "An-Najm",
    "englishNameTranslation": "The Star",
    "ayahs": 62,
    "revelation": "مكية"
  },
  {
    "number": 54,
    "name": "القَمَرِ",
    "englishName": "Al-Qamar",
    "englishNameTranslation": "The Moon",
    "ayahs": 55,
    "revelation": "مكية"
  },
  {
    "number": 55,
    "name": "الرَّحۡمَٰن",
    "englishName": "Ar-Rahmaan",
    "englishNameTranslation": "The Beneficent",
    "ayahs": 78,
    "revelation": "مدنية"
  },
  {
    "number": 56,
    "name": "الوَاقِعَةِ",
    "englishName": "Al-Waaqia",
    "englishNameTranslation": "The Inevitable",
    "ayahs": 96,
    "revelation": "مكية"
  },
  {
    "number": 57,
    "name": "الحَدِيدِ",
    "englishName": "Al-Hadid",
    "englishNameTranslation": "The Iron",
    "ayahs": 29,
    "revelation": "مدنية"
  },
  {
    "number": 58,
    "name": "المُجَادلَةِ",
    "englishName": "Al-Mujaadila",
    "englishNameTranslation": "The Pleading Woman",
    "ayahs": 22,
    "revelation": "مدنية"
  },
  {
    "number": 59,
    "name": "الحَشۡرِ",
    "englishName": "Al-Hashr",
    "englishNameTranslation": "The Exile",
    "ayahs": 24,
    "revelation": "مدنية"
  },
  {
    "number": 60,
    "name": "المُمۡتَحنَةِ",
    "englishName": "Al-Mumtahana",
    "englishNameTranslation": "She that is to be examined",
    "ayahs": 13,
    "revelation": "مدنية"
  },
  {
    "number": 61,
    "name": "الصَّفِّ",
    "englishName": "As-Saff",
    "englishNameTranslation": "The Ranks",
    "ayahs": 14,
    "revelation": "مدنية"
  },
  {
    "number": 62,
    "name": "الجُمُعَةِ",
    "englishName": "Al-Jumu'a",
    "englishNameTranslation": "Friday",
    "ayahs": 11,
    "revelation": "مدنية"
  },
  {
    "number": 63,
    "name": "المُنَافِقُونَ",
    "englishName": "Al-Munaafiqoon",
    "englishNameTranslation": "The Hypocrites",
    "ayahs": 11,
    "revelation": "مدنية"
  },
  {
    "number": 64,
    "name": "التَّغَابُنِ",
    "englishName": "At-Taghaabun",
    "englishNameTranslation": "Mutual Disillusion",
    "ayahs": 18,
    "revelation": "مدنية"
  },
  {
    "number": 65,
    "name": "الطَّلَاقِ",
    "englishName": "At-Talaaq",
    "englishNameTranslation": "Divorce",
    "ayahs": 12,
    "revelation": "مدنية"
  },
  {
    "number": 66,
    "name": "التَّحۡرِيمِ",
    "englishName": "At-Tahrim",
    "englishNameTranslation": "The Prohibition",
    "ayahs": 12,
    "revelation": "مدنية"
  },
  {
    "number": 67,
    "name": "المُلۡكِ",
    "englishName": "Al-Mulk",
    "englishNameTranslation": "The Sovereignty",
    "ayahs": 30,
    "revelation": "مكية"
  },
  {
    "number": 68,
    "name": "القَلَمِ",
    "englishName": "Al-Qalam",
    "englishNameTranslation": "The Pen",
    "ayahs": 52,
    "revelation": "مكية"
  },
  {
    "number": 69,
    "name": "الحَاقَّةِ",
    "englishName": "Al-Haaqqa",
    "englishNameTranslation": "The Reality",
    "ayahs": 52,
    "revelation": "مكية"
  },
  {
    "number": 70,
    "name": "المَعَارِجِ",
    "englishName": "Al-Ma'aarij",
    "englishNameTranslation": "The Ascending Stairways",
    "ayahs": 44,
    "revelation": "مكية"
  },
  {
    "number": 71,
    "name": "نُوحٍ",
    "englishName": "Nooh",
    "englishNameTranslation": "Noah",
    "ayahs": 28,
    "revelation": "مكية"
  },
  {
    "number": 72,
    "name": "الجِنِّ",
    "englishName": "Al-Jinn",
    "englishNameTranslation": "The Jinn",
    "ayahs": 28,
    "revelation": "مكية"
  },
  {
    "number": 73,
    "name": "المُزَّمِّلِ",
    "englishName": "Al-Muzzammil",
    "englishNameTranslation": "The Enshrouded One",
    "ayahs": 20,
    "revelation": "مكية"
  },
  {
    "number": 74,
    "name": "المُدَّثِّرِ",
    "englishName": "Al-Muddaththir",
    "englishNameTranslation": "The Cloaked One",
    "ayahs": 56,
    "revelation": "مكية"
  },
  {
    "number": 75,
    "name": "القِيَامَةِ",
    "englishName": "Al-Qiyaama",
    "englishNameTranslation": "The Resurrection",
    "ayahs": 40,
    "revelation": "مكية"
  },
  {
    "number": 76,
    "name": "الإِنسَانِ",
    "englishName": "Al-Insaan",
    "englishNameTranslation": "Man",
    "ayahs": 31,
    "revelation": "مدنية"
  },
  {
    "number": 77,
    "name": "المُرۡسَلَاتِ",
    "englishName": "Al-Mursalaat",
    "englishNameTranslation": "The Emissaries",
    "ayahs": 50,
    "revelation": "مكية"
  },
  {
    "number": 78,
    "name": "النَّبَإِ",
    "englishName": "An-Naba",
    "englishNameTranslation": "The Announcement",
    "ayahs": 40,
    "revelation": "مكية"
  },
  {
    "number": 79,
    "name": "النَّازِعَاتِ",
    "englishName": "An-Naazi'aat",
    "englishNameTranslation": "Those who drag forth",
    "ayahs": 46,
    "revelation": "مكية"
  },
  {
    "number": 80,
    "name": "عَبَسَ",
    "englishName": "Abasa",
    "englishNameTranslation": "He frowned",
    "ayahs": 42,
    "revelation": "مكية"
  },
  {
    "number": 81,
    "name": "التَّكۡوِيرِ",
    "englishName": "At-Takwir",
    "englishNameTranslation": "The Overthrowing",
    "ayahs": 29,
    "revelation": "مكية"
  },
  {
    "number": 82,
    "name": "الانفِطَارِ",
    "englishName": "Al-Infitaar",
    "englishNameTranslation": "The Cleaving",
    "ayahs": 19,
    "revelation": "مكية"
  },
  {
    "number": 83,
    "name": "المُطَفِّفِينَ",
    "englishName": "Al-Mutaffifin",
    "englishNameTranslation": "Defrauding",
    "ayahs": 36,
    "revelation": "مكية"
  },
  {
    "number": 84,
    "name": "الانشِقَاقِ",
    "englishName": "Al-Inshiqaaq",
    "englishNameTranslation": "The Splitting Open",
    "ayahs": 25,
    "revelation": "مكية"
  },
  {
    "number": 85,
    "name": "البُرُوجِ",
    "englishName": "Al-Burooj",
    "englishNameTranslation": "The Constellations",
    "ayahs": 22,
    "revelation": "مكية"
  },
  {
    "number": 86,
    "name": "الطَّارِقِ",
    "englishName": "At-Taariq",
    "englishNameTranslation": "The Morning Star",
    "ayahs": 17,
    "revelation": "مكية"
  },
  {
    "number": 87,
    "name": "الأَعۡلَىٰ",
    "englishName": "Al-A'laa",
    "englishNameTranslation": "The Most High",
    "ayahs": 19,
    "revelation": "مكية"
  },
  {
    "number": 88,
    "name": "الغَاشِيَةِ",
    "englishName": "Al-Ghaashiya",
    "englishNameTranslation": "The Overwhelming",
    "ayahs": 26,
    "revelation": "مكية"
  },
  {
    "number": 89,
    "name": "الفَجۡرِ",
    "englishName": "Al-Fajr",
    "englishNameTranslation": "The Dawn",
    "ayahs": 30,
    "revelation": "مكية"
  },
  {
    "number": 90,
    "name": "البَلَدِ",
    "englishName": "Al-Balad",
    "englishNameTranslation": "The City",
    "ayahs": 20,
    "revelation": "مكية"
  },
  {
    "number": 91,
    "name": "الشَّمۡسِ",
    "englishName": "Ash-Shams",
    "englishNameTranslation": "The Sun",
    "ayahs": 15,
    "revelation": "مكية"
  },
  {
    "number": 92,
    "name": "اللَّيۡلِ",
    "englishName": "Al-Lail",
    "englishNameTranslation": "The Night",
    "ayahs": 21,
    "revelation": "مكية"
  },
  {
    "number": 93,
    "name": "الضُّحَىٰ",
    "englishName": "Ad-Dhuhaa",
    "englishNameTranslation": "The Morning Hours",
    "ayahs": 11,
    "revelation": "مكية"
  },
  {
    "number": 94,
    "name": "الشَّرۡحِ",
    "englishName": "Ash-Sharh",
    "englishNameTranslation": "The Consolation",
    "ayahs": 8,
    "revelation": "مكية"
  },
  {
    "number": 95,
    "name": "التِّينِ",
    "englishName": "At-Tin",
    "englishNameTranslation": "The Fig",
    "ayahs": 8,
    "revelation": "مكية"
  },
  {
    "number": 96,
    "name": "العَلَقِ",
    "englishName": "Al-Alaq",
    "englishNameTranslation": "The Clot",
    "ayahs": 19,
    "revelation": "مكية"
  },
  {
    "number": 97,
    "name": "القَدۡرِ",
    "englishName": "Al-Qadr",
    "englishNameTranslation": "The Power, Fate",
    "ayahs": 5,
    "revelation": "مكية"
  },
  {
    "number": 98,
    "name": "البَيِّنَةِ",
    "englishName": "Al-Bayyina",
    "englishNameTranslation": "The Evidence",
    "ayahs": 8,
    "revelation": "مدنية"
  },
  {
    "number": 99,
    "name": "الزَّلۡزَلَةِ",
    "englishName": "Az-Zalzala",
    "englishNameTranslation": "The Earthquake",
    "ayahs": 8,
    "revelation": "مدنية"
  },
  {
    "number": 100,
    "name": "العَادِيَاتِ",
    "englishName": "Al-Aadiyaat",
    "englishNameTranslation": "The Chargers",
    "ayahs": 11,
    "revelation": "مكية"
  },
  {
    "number": 101,
    "name": "القَارِعَةِ",
    "englishName": "Al-Qaari'a",
    "englishNameTranslation": "The Calamity",
    "ayahs": 11,
    "revelation": "مكية"
  },
  {
    "number": 102,
    "name": "التَّكَاثُرِ",
    "englishName": "At-Takaathur",
    "englishNameTranslation": "Competition",
    "ayahs": 8,
    "revelation": "مكية"
  },
  {
    "number": 103,
    "name": "العَصۡرِ",
    "englishName": "Al-Asr",
    "englishNameTranslation": "The Declining Day, Epoch",
    "ayahs": 3,
    "revelation": "مكية"
  },
  {
    "number": 104,
    "name": "الهُمَزَةِ",
    "englishName": "Al-Humaza",
    "englishNameTranslation": "The Traducer",
    "ayahs": 9,
    "revelation": "مكية"
  },
  {
    "number": 105,
    "name": "الفِيلِ",
    "englishName": "Al-Fil",
    "englishNameTranslation": "The Elephant",
    "ayahs": 5,
    "revelation": "مكية"
  },
  {
    "number": 106,
    "name": "قُرَيۡشٍ",
    "englishName": "Quraish",
    "englishNameTranslation": "Quraysh",
    "ayahs": 4,
    "revelation": "مكية"
  },
  {
    "number": 107,
    "name": "المَاعُونِ",
    "englishName": "Al-Maa'un",
    "englishNameTranslation": "Almsgiving",
    "ayahs": 7,
    "revelation": "مكية"
  },
  {
    "number": 108,
    "name": "الكَوۡثَرِ",
    "englishName": "Al-Kawthar",
    "englishNameTranslation": "Abundance",
    "ayahs": 3,
    "revelation": "مكية"
  },
  {
    "number": 109,
    "name": "الكَافِرُونَ",
    "englishName": "Al-Kaafiroon",
    "englishNameTranslation": "The Disbelievers",
    "ayahs": 6,
    "revelation": "مكية"
  },
  {
    "number": 110,
    "name": "النَّصۡرِ",
    "englishName": "An-Nasr",
    "englishNameTranslation": "Divine Support",
    "ayahs": 3,
    "revelation": "مدنية"
  },
  {
    "number": 111,
    "name": "المَسَدِ",
    "englishName": "Al-Masad",
    "englishNameTranslation": "The Palm Fibre",
    "ayahs": 5,
    "revelation": "مكية"
  },
  {
    "number": 112,
    "name": "الإِخۡلَاصِ",
    "englishName": "Al-Ikhlaas",
    "englishNameTranslation": "Sincerity",
    "ayahs": 4,
    "revelation": "مكية"
  },
  {
    "number": 113,
    "name": "الفَلَقِ",
    "englishName": "Al-Falaq",
    "englishNameTranslation": "The Dawn",
    "ayahs": 5,
    "revelation": "مكية"
  },
  {
    "number": 114,
    "name": "النَّاسِ",
    "englishName": "An-Naas",
    "englishNameTranslation": "Mankind",
    "ayahs": 6,
    "revelation": "مكية"
  }
];

export const RECITERS = [
  {
    "id": 6,
    "name": "أحمد الحواشي",
    "server": "https://cdn.mp3quran.net/audio/ahmad-hawashi/r1/"
  },
  {
    "id": 252,
    "name": "أحمد السويلم",
    "server": "https://cdn.mp3quran.net/audio/ahmad-suwailem/r1/"
  },
  {
    "id": 201,
    "name": "أحمد الطرابلسي",
    "server": "https://cdn.mp3quran.net/audio/ahmad-tarabulsi/r2/"
  },
  {
    "id": 259,
    "name": "أحمد النفيس",
    "server": "https://cdn.mp3quran.net/audio/ahmad-nufais/r1/"
  },
  {
    "id": 5,
    "name": "أحمد بن علي العجمي",
    "server": "https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/"
  },
  {
    "id": 256,
    "name": "أحمد خليل شاهين",
    "server": "https://cdn.mp3quran.net/audio/ahmad-shaheen/r1/"
  },
  {
    "id": 265,
    "name": "أحمد ديبان",
    "server": "https://cdn.mp3quran.net/audio/ahmad-deeban/r7/"
  },
  {
    "id": 8,
    "name": "أحمد صابر",
    "server": "https://cdn.mp3quran.net/audio/ahmad-saber/r1/"
  },
  {
    "id": 203,
    "name": "أحمد عامر",
    "server": "https://cdn.mp3quran.net/audio/ahmad-amer/r1/"
  },
  {
    "id": 278,
    "name": "أحمد عيسى المعصراوي",
    "server": "https://cdn.mp3quran.net/audio/ahmad-masarawi/r1/"
  },
  {
    "id": 9,
    "name": "أحمد نعينع",
    "server": "https://cdn.mp3quran.net/audio/ahmad-naina/r1/"
  },
  {
    "id": 10,
    "name": "أكرم العلاقمي",
    "server": "https://cdn.mp3quran.net/audio/akram-alaqmi/r1/"
  },
  {
    "id": 302,
    "name": "أنس العمادي",
    "server": "https://cdn.mp3quran.net/audio/anas-emadi/r1/"
  },
  {
    "id": 21203,
    "name": "أيمن رشدي سويد",
    "server": "https://cdn.mp3quran.net/audio/ayman-rushdi-swaid/r1/"
  },
  {
    "id": 1,
    "name": "إبراهيم الأخضر",
    "server": "https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/"
  },
  {
    "id": 164,
    "name": "إبراهيم الجرمي",
    "server": "https://cdn.mp3quran.net/audio/ibrahim-jormy/r1/"
  },
  {
    "id": 178,
    "name": "إبراهيم الدوسري",
    "server": "https://cdn.mp3quran.net/audio/ibrahim-dosari/r2/"
  },
  {
    "id": 21191,
    "name": "إبراهيم الشهري",
    "server": "https://cdn.mp3quran.net/audio/ibrahim-shahri/r1/"
  },
  {
    "id": 3,
    "name": "إبراهيم العسيري",
    "server": "https://cdn.mp3quran.net/audio/ibrahim-asiri/r1/"
  },
  {
    "id": 279,
    "name": "إبراهيم كشيدان",
    "server": "https://cdn.mp3quran.net/audio/ibrahim-kshidan/r1/"
  },
  {
    "id": 12,
    "name": "إدريس أبكر",
    "server": "https://cdn.mp3quran.net/audio/idrees-abkar/r1/"
  },
  {
    "id": 208,
    "name": "الدوكالي محمد العالم",
    "server": "https://cdn.mp3quran.net/audio/dokali-alim/r1/"
  },
  {
    "id": 13,
    "name": "الزين محمد أحمد",
    "server": "https://cdn.mp3quran.net/audio/zain-ahmad/r1/"
  },
  {
    "id": 16,
    "name": "العيون الكوشي",
    "server": "https://cdn.mp3quran.net/audio/laayoun-kouchi/r1/"
  },
  {
    "id": 211,
    "name": "الفاتح محمد الزبير",
    "server": "https://cdn.mp3quran.net/audio/fateh-zubair/r1/"
  },
  {
    "id": 14,
    "name": "القارئ ياسين",
    "server": "https://cdn.mp3quran.net/audio/yassen-jazairi/r1/"
  },
  {
    "id": 254,
    "name": "بدر التركي",
    "server": "https://cdn.mp3quran.net/audio/badr-turki/r1/"
  },
  {
    "id": 217,
    "name": "بندر بليله",
    "server": "https://cdn.mp3quran.net/audio/bandar-baleela/r1/"
  },
  {
    "id": 268,
    "name": "بيشه وا قادر الكردي",
    "server": "https://cdn.mp3quran.net/audio/peshawa-kurdi/r1/"
  },
  {
    "id": 17,
    "name": "توفيق الصايغ",
    "server": "https://cdn.mp3quran.net/audio/tawfeeq-sayegh/r1/"
  },
  {
    "id": 18,
    "name": "جمال شاكر عبدالله",
    "server": "https://cdn.mp3quran.net/audio/jamal-abdullah/r1/"
  },
  {
    "id": 181,
    "name": "جمعان العصيمي",
    "server": "https://cdn.mp3quran.net/audio/jamaan-osaimi/r1/"
  },
  {
    "id": 21186,
    "name": "جنيد آدم عبدالله",
    "server": "https://cdn.mp3quran.net/audio/junaid-abdullah/r1/"
  },
  {
    "id": 163,
    "name": "حاتم فريد الواعر",
    "server": "https://cdn.mp3quran.net/audio/hatem-waer/r1/"
  },
  {
    "id": 21183,
    "name": "حسن الدغريري",
    "server": "https://cdn.mp3quran.net/audio/hassan-daghriri/r1/"
  },
  {
    "id": 286,
    "name": "حسن صالح",
    "server": "https://cdn.mp3quran.net/audio/hassan-saleh/r1/"
  },
  {
    "id": 20,
    "name": "خالد الجليل",
    "server": "https://cdn.mp3quran.net/audio/khalid-jalil/r1/"
  },
  {
    "id": 21187,
    "name": "خالد الزيادي",
    "server": "https://cdn.mp3quran.net/audio/khalid-ziyadi/r1/"
  },
  {
    "id": 21,
    "name": "خالد القحطاني",
    "server": "https://cdn.mp3quran.net/audio/khalid-qahtani/r1/"
  },
  {
    "id": 159,
    "name": "خالد المهنا",
    "server": "https://cdn.mp3quran.net/audio/khalid-mohanna/r1/"
  },
  {
    "id": 22,
    "name": "خالد عبدالكافي",
    "server": "https://cdn.mp3quran.net/audio/khalid-abdulkafi/r1/"
  },
  {
    "id": 283,
    "name": "خالد كريم محمدي",
    "server": "https://cdn.mp3quran.net/audio/khalid-mohammadi/r1/"
  },
  {
    "id": 24,
    "name": "خليفة الطنيجي",
    "server": "https://cdn.mp3quran.net/audio/khalifa-tunaiji/r1/"
  },
  {
    "id": 25,
    "name": "داود حمزة",
    "server": "https://cdn.mp3quran.net/audio/dawood-hamza/r1/"
  },
  {
    "id": 230,
    "name": "رامي الدعيس",
    "server": "https://cdn.mp3quran.net/audio/rami-duais/r1/"
  },
  {
    "id": 27,
    "name": "رشيد بلعالية",
    "server": "https://cdn.mp3quran.net/audio/rachid-belalia/r1/"
  },
  {
    "id": 221,
    "name": "رعد محمد الكردي",
    "server": "https://cdn.mp3quran.net/audio/raad-kurdi/r1/"
  },
  {
    "id": 33,
    "name": "زكي داغستاني",
    "server": "https://cdn.mp3quran.net/audio/zaki-daghistani/r1/"
  },
  {
    "id": 30,
    "name": "سعد الغامدي",
    "server": "https://cdn.mp3quran.net/audio/saad-ghamdi/r1/"
  },
  {
    "id": 257,
    "name": "سعد المقرن",
    "server": "https://cdn.mp3quran.net/audio/saad-muqrin/r1/"
  },
  {
    "id": 31,
    "name": "سعود الشريم",
    "server": "https://cdn.mp3quran.net/audio/saud-shuraim/r1/"
  },
  {
    "id": 32,
    "name": "سهل ياسين",
    "server": "https://cdn.mp3quran.net/audio/sahl-yassin/r1/"
  },
  {
    "id": 282,
    "name": "سيد أحمد هاشمي",
    "server": "https://cdn.mp3quran.net/audio/sayed-hashemi/r1/"
  },
  {
    "id": 36,
    "name": "سيد رمضان",
    "server": "https://cdn.mp3quran.net/audio/sayed-ramadan/r1/"
  },
  {
    "id": 4,
    "name": "شيخ أبو بكر الشاطري",
    "server": "https://cdn.mp3quran.net/audio/abubakr-shatri/r1/"
  },
  {
    "id": 38,
    "name": "شيرزاد عبدالرحمن طاهر",
    "server": "https://cdn.mp3quran.net/audio/shirzad-taher/r1/"
  },
  {
    "id": 39,
    "name": "صابر عبدالحكم",
    "server": "https://cdn.mp3quran.net/audio/saber-abdulhakam/r10/"
  },
  {
    "id": 40,
    "name": "صالح الصاهود",
    "server": "https://cdn.mp3quran.net/audio/saleh-sahood/r1/"
  },
  {
    "id": 290,
    "name": "صالح القريشي",
    "server": "https://cdn.mp3quran.net/audio/saleh-quraishi/r1/"
  },
  {
    "id": 42,
    "name": "صالح الهبدان",
    "server": "https://cdn.mp3quran.net/audio/saleh-habdan/r1/"
  },
  {
    "id": 43,
    "name": "صلاح البدير",
    "server": "https://cdn.mp3quran.net/audio/salah-budair/r1/"
  },
  {
    "id": 44,
    "name": "صلاح الهاشم",
    "server": "https://cdn.mp3quran.net/audio/salah-hashim/r1/"
  },
  {
    "id": 46,
    "name": "صلاح بو خاطر",
    "server": "https://cdn.mp3quran.net/audio/salah-bukhatir/r1/"
  },
  {
    "id": 212,
    "name": "طارق عبدالغني دعوب",
    "server": "https://cdn.mp3quran.net/audio/tareq-daawob/r1/"
  },
  {
    "id": 160,
    "name": "عادل الكلباني",
    "server": "https://cdn.mp3quran.net/audio/adel-kalbani/r1/"
  },
  {
    "id": 48,
    "name": "عادل ريان",
    "server": "https://cdn.mp3quran.net/audio/adel-rayyan/r1/"
  },
  {
    "id": 21201,
    "name": "عاصم اللحیدان",
    "server": "https://cdn.mp3quran.net/audio/asim-luhaidan/r1/"
  },
  {
    "id": 21199,
    "name": "عبد المجيب بنكيران",
    "server": "https://cdn.mp3quran.net/audio/abdelmoujib-benkirane/r1/"
  },
  {
    "id": 136,
    "name": "عبدالإله بن عون",
    "server": "https://cdn.mp3quran.net/audio/abdulelah-aoun/r1/"
  },
  {
    "id": 49,
    "name": "عبدالبارئ الثبيتي",
    "server": "https://cdn.mp3quran.net/audio/abdulbari-thubaiti/r1/"
  },
  {
    "id": 50,
    "name": "عبدالبارئ محمد",
    "server": "https://cdn.mp3quran.net/audio/abdulbari-muhammad/r1/"
  },
  {
    "id": 51,
    "name": "عبدالباسط عبدالصمد",
    "server": "https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/"
  },
  {
    "id": 21148,
    "name": "عبدالبديع غيلان",
    "server": "https://cdn.mp3quran.net/audio/abdulbadi-ghailan/r1/"
  },
  {
    "id": 54,
    "name": "عبدالرحمن السديس",
    "server": "https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/"
  },
  {
    "id": 287,
    "name": "عبدالرحمن الشحات",
    "server": "https://cdn.mp3quran.net/audio/abdulrahman-shahat/r1/"
  },
  {
    "id": 225,
    "name": "عبدالرحمن العوسي",
    "server": "https://cdn.mp3quran.net/audio/abdulrahman-oosi/r1/"
  },
  {
    "id": 236,
    "name": "عبدالرحمن الماجد",
    "server": "https://cdn.mp3quran.net/audio/abdulrahman-majed/r1/"
  },
  {
    "id": 21193,
    "name": "عبدالرحمن بن عبدالرزاق البدر",
    "server": "https://cdn.mp3quran.net/audio/abdulrahman-badr/r1/"
  },
  {
    "id": 64,
    "name": "عبدالرشيد صوفي",
    "server": "https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r3/"
  },
  {
    "id": 55,
    "name": "عبدالعزيز الأحمد",
    "server": "https://cdn.mp3quran.net/audio/abdulaziz-ahmad/r1/"
  },
  {
    "id": 79,
    "name": "عبدالعزيز التركي",
    "server": "https://cdn.mp3quran.net/audio/abdulaziz-turki/r1/"
  },
  {
    "id": 56,
    "name": "عبدالعزيز الزهراني",
    "server": "https://cdn.mp3quran.net/audio/abdulaziz-zahrani/r1/"
  },
  {
    "id": 304,
    "name": "عبدالكريم الحازمي",
    "server": "https://cdn.mp3quran.net/audio/abdulkareem-hazmi/r1/"
  },
  {
    "id": 58,
    "name": "عبدالله البعيجان",
    "server": "https://cdn.mp3quran.net/audio/abdullah-buaijan/r1/"
  },
  {
    "id": 244,
    "name": "عبدالله الخلف",
    "server": "https://cdn.mp3quran.net/audio/abdullah-khalaf/r1/"
  },
  {
    "id": 21136,
    "name": "عبدالله القرافي",
    "server": "https://cdn.mp3quran.net/audio/abdullah-qarafi/r1/"
  },
  {
    "id": 202,
    "name": "عبدالله الكندري",
    "server": "https://cdn.mp3quran.net/audio/abdullah-kandari/r1/"
  },
  {
    "id": 59,
    "name": "عبدالله المطرود",
    "server": "https://cdn.mp3quran.net/audio/abdullah-matrood/r1/"
  },
  {
    "id": 243,
    "name": "عبدالله الموسى",
    "server": "https://cdn.mp3quran.net/audio/abdullah-mousa/r1/"
  },
  {
    "id": 60,
    "name": "عبدالله بصفر",
    "server": "https://cdn.mp3quran.net/audio/abdullah-basfar/r1/"
  },
  {
    "id": 61,
    "name": "عبدالله خياط",
    "server": "https://cdn.mp3quran.net/audio/abdullah-khayyat/r1/"
  },
  {
    "id": 98,
    "name": "عبدالله عبدل",
    "server": "https://cdn.mp3quran.net/audio/abdullah-abdal/r1/"
  },
  {
    "id": 62,
    "name": "عبدالله عواد الجهني",
    "server": "https://cdn.mp3quran.net/audio/abdullah-juhani/r1/"
  },
  {
    "id": 63,
    "name": "عبدالله غيلان",
    "server": "https://cdn.mp3quran.net/audio/abdullah-ghailan/r1/"
  },
  {
    "id": 267,
    "name": "عبدالله كامل",
    "server": "https://cdn.mp3quran.net/audio/abdullah-kamel/r1/"
  },
  {
    "id": 66,
    "name": "عبدالمحسن الحارثي",
    "server": "https://cdn.mp3quran.net/audio/abdulmohsen-harthi/r1/"
  },
  {
    "id": 69,
    "name": "عبدالمحسن العبيكان",
    "server": "https://cdn.mp3quran.net/audio/abdulmohsen-obaikan/r1/"
  },
  {
    "id": 67,
    "name": "عبدالمحسن القاسم",
    "server": "https://cdn.mp3quran.net/audio/abdulmohsen-qasim/r1/"
  },
  {
    "id": 70,
    "name": "عبدالهادي أحمد كناكري",
    "server": "https://cdn.mp3quran.net/audio/abdulhadi-kanakeri/r1/"
  },
  {
    "id": 71,
    "name": "عبدالودود حنيف",
    "server": "https://cdn.mp3quran.net/audio/abdulwadood-haneef/r1/"
  },
  {
    "id": 72,
    "name": "عبدالولي الأركاني",
    "server": "https://cdn.mp3quran.net/audio/abdulwali-arkani/r1/"
  },
  {
    "id": 272,
    "name": "عكاشة كميني",
    "server": "https://cdn.mp3quran.net/audio/okasha-kameny/r2/"
  },
  {
    "id": 74,
    "name": "علي بن عبدالرحمن الحذيفي",
    "server": "https://cdn.mp3quran.net/audio/ali-hudhaifi/r3/"
  },
  {
    "id": 76,
    "name": "علي جابر",
    "server": "https://cdn.mp3quran.net/audio/ali-jaber/r1/"
  },
  {
    "id": 77,
    "name": "علي حجاج السويسي",
    "server": "https://cdn.mp3quran.net/audio/ali-souissi/r1/"
  },
  {
    "id": 21196,
    "name": "عليجان قوري حمدان",
    "server": "https://cdn.mp3quran.net/audio/alijon-hamdan/r1/"
  },
  {
    "id": 78,
    "name": "عماد زهير حافظ",
    "server": "https://cdn.mp3quran.net/audio/imad-hafez/r1/"
  },
  {
    "id": 260,
    "name": "عمر الدريويز",
    "server": "https://cdn.mp3quran.net/audio/omar-duraiwiz/r1/"
  },
  {
    "id": 80,
    "name": "عمر القزابري",
    "server": "https://cdn.mp3quran.net/audio/omar-kazabri/r1/"
  },
  {
    "id": 288,
    "name": "عيسى عمر سناكو",
    "server": "https://cdn.mp3quran.net/audio/issa-sanankoua/r1/"
  },
  {
    "id": 281,
    "name": "فؤاد الخامري",
    "server": "https://cdn.mp3quran.net/audio/fouad-khamiri/r1/"
  },
  {
    "id": 81,
    "name": "فارس عباد",
    "server": "https://cdn.mp3quran.net/audio/fares-abbad/r1/"
  },
  {
    "id": 301,
    "name": "فيصل الهاجري",
    "server": "https://cdn.mp3quran.net/audio/faisal-hajri/r1/"
  },
  {
    "id": 139,
    "name": "ماجد الزامل",
    "server": "https://cdn.mp3quran.net/audio/majed-zamil/r1/"
  },
  {
    "id": 284,
    "name": "مال الله عبدالرحمن الجابر",
    "server": "https://cdn.mp3quran.net/audio/malallah-jaber/r1/"
  },
  {
    "id": 102,
    "name": "ماهر المعيقلي",
    "server": "https://cdn.mp3quran.net/audio/maher-muaiqly/r3/"
  },
  {
    "id": 149,
    "name": "ماهر شخاشيرو",
    "server": "https://cdn.mp3quran.net/audio/maher-shakhashiro/r1/"
  },
  {
    "id": 274,
    "name": "محمد أبو سنينة",
    "server": "https://cdn.mp3quran.net/audio/muhammad-abusnaina/r1/"
  },
  {
    "id": 109,
    "name": "محمد أيوب",
    "server": "https://cdn.mp3quran.net/audio/muhammad-ayyub/r2/"
  },
  {
    "id": 275,
    "name": "محمد الأمين قنيوة",
    "server": "https://cdn.mp3quran.net/audio/muhammad-qeniwa/r1/"
  },
  {
    "id": 250,
    "name": "محمد البخيت",
    "server": "https://cdn.mp3quran.net/audio/muhammad-bukhait/r1/"
  },
  {
    "id": 21197,
    "name": "محمد الزبيدي",
    "server": "https://cdn.mp3quran.net/audio/muhammad-zubaidi/r1/"
  },
  {
    "id": 106,
    "name": "محمد الطبلاوي",
    "server": "https://cdn.mp3quran.net/audio/muhammad-tablawi/r2/"
  },
  {
    "id": 21184,
    "name": "محمد الفقيه",
    "server": "https://cdn.mp3quran.net/audio/muhammad-faqih/r1/"
  },
  {
    "id": 107,
    "name": "محمد اللحيدان",
    "server": "https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/"
  },
  {
    "id": 108,
    "name": "محمد المحيسني",
    "server": "https://cdn.mp3quran.net/audio/muhammad-muhaisni/r1/"
  },
  {
    "id": 21181,
    "name": "محمد برهجي",
    "server": "https://cdn.mp3quran.net/audio/muhammad-burhaji/r1/"
  },
  {
    "id": 111,
    "name": "محمد جبريل",
    "server": "https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/"
  },
  {
    "id": 229,
    "name": "محمد خليل القارئ",
    "server": "https://cdn.mp3quran.net/audio/muhammad-khalil/r1/"
  },
  {
    "id": 198,
    "name": "محمد رشاد الشريف",
    "server": "https://cdn.mp3quran.net/audio/muhammad-shareef/r1/"
  },
  {
    "id": 134,
    "name": "محمد سايد",
    "server": "https://cdn.mp3quran.net/audio/muhammad-saayed/r1/"
  },
  {
    "id": 110,
    "name": "محمد صالح عالم شاه",
    "server": "https://cdn.mp3quran.net/audio/muhammad-shah/r1/"
  },
  {
    "id": 112,
    "name": "محمد صديق المنشاوي",
    "server": "https://cdn.mp3quran.net/audio/muhammad-minshawi/r4/"
  },
  {
    "id": 116,
    "name": "محمد عبدالحكيم سعيد العبدالله",
    "server": "https://cdn.mp3quran.net/audio/muhammad-abdullah/r2/"
  },
  {
    "id": 115,
    "name": "محمد عبدالكريم",
    "server": "https://cdn.mp3quran.net/audio/muhammad-abdulkareem/r2/"
  },
  {
    "id": 206,
    "name": "محمد عثمان خان",
    "server": "https://cdn.mp3quran.net/audio/muhammad-khan/r1/"
  },
  {
    "id": 165,
    "name": "محمود الرفاعي",
    "server": "https://cdn.mp3quran.net/audio/mahmoud-rifai/r1/"
  },
  {
    "id": 151,
    "name": "محمود الشيمي",
    "server": "https://cdn.mp3quran.net/audio/mahmoud-sheimy/r1/"
  },
  {
    "id": 21202,
    "name": "محمود حرفوش",
    "server": "https://cdn.mp3quran.net/audio/mahmoud-harfoush/r1/"
  },
  {
    "id": 118,
    "name": "محمود خليل الحصري",
    "server": "https://cdn.mp3quran.net/audio/mahmoud-husary/r6/"
  },
  {
    "id": 277,
    "name": "محمود عبدالحكم",
    "server": "https://cdn.mp3quran.net/audio/mahmoud-abdulhakam/r1/"
  },
  {
    "id": 121,
    "name": "محمود علي البنا",
    "server": "https://cdn.mp3quran.net/audio/mahmoud-banna/r2/"
  },
  {
    "id": 47,
    "name": "مختار الحاج",
    "server": "https://cdn.mp3quran.net/audio/mukhtar-haj/r1/"
  },
  {
    "id": 237,
    "name": "مروان العكري",
    "server": "https://cdn.mp3quran.net/audio/marwan-akri/r1/"
  },
  {
    "id": 123,
    "name": "مشاري العفاسي",
    "server": "https://cdn.mp3quran.net/audio/mishary-alafasy/r1/"
  },
  {
    "id": 125,
    "name": "مصطفى إسماعيل",
    "server": "https://cdn.mp3quran.net/audio/mustafa-ismail/r2/"
  },
  {
    "id": 126,
    "name": "مصطفى اللاهوني",
    "server": "https://cdn.mp3quran.net/audio/mustafa-lahouni/r1/"
  },
  {
    "id": 127,
    "name": "مصطفى رعد العزاوي",
    "server": "https://cdn.mp3quran.net/audio/mustafa-azzawi/r1/"
  },
  {
    "id": 21204,
    "name": "مصطفى غربي",
    "server": "https://cdn.mp3quran.net/audio/mustapha-gharbi/r1/"
  },
  {
    "id": 197,
    "name": "معيض الحارثي",
    "server": "https://cdn.mp3quran.net/audio/moeedh-harthi/r1/"
  },
  {
    "id": 129,
    "name": "مفتاح السلطني",
    "server": "https://cdn.mp3quran.net/audio/muftah-saltani/r5/"
  },
  {
    "id": 245,
    "name": "منصور السالمي",
    "server": "https://cdn.mp3quran.net/audio/mansour-salimi/r1/"
  },
  {
    "id": 161,
    "name": "موسى بلال",
    "server": "https://cdn.mp3quran.net/audio/musa-bilal/r1/"
  },
  {
    "id": 248,
    "name": "ناصر العصفور",
    "server": "https://cdn.mp3quran.net/audio/nasser-asfour/r1/"
  },
  {
    "id": 86,
    "name": "ناصر القطامي",
    "server": "https://cdn.mp3quran.net/audio/nasser-qatami/r1/"
  },
  {
    "id": 251,
    "name": "ناصر الماجد",
    "server": "https://cdn.mp3quran.net/audio/nasser-majed/r1/"
  },
  {
    "id": 87,
    "name": "نبيل الرفاعي",
    "server": "https://cdn.mp3quran.net/audio/nabil-rifai/r1/"
  },
  {
    "id": 271,
    "name": "نذير المالكي",
    "server": "https://cdn.mp3quran.net/audio/nadhir-maliki/r1/"
  },
  {
    "id": 88,
    "name": "نعمة الحسان",
    "server": "https://cdn.mp3quran.net/audio/neama-hassan/r1/"
  },
  {
    "id": 21207,
    "name": "نور الدين المسلاتي",
    "server": "https://cdn.mp3quran.net/audio/nour-al-din-al-maslati/r1/"
  },
  {
    "id": 138,
    "name": "نورين محمد صديق",
    "server": "https://cdn.mp3quran.net/audio/noreen-siddiq/r1/"
  },
  {
    "id": 280,
    "name": "هاشم أبو دلال",
    "server": "https://cdn.mp3quran.net/audio/hashim-abudalal/r1/"
  },
  {
    "id": 89,
    "name": "هاني الرفاعي",
    "server": "https://cdn.mp3quran.net/audio/hani-rifai/r1/"
  },
  {
    "id": 273,
    "name": "هيثم الدخين",
    "server": "https://cdn.mp3quran.net/audio/haitham-dukhain/r1/"
  },
  {
    "id": 219,
    "name": "وديع اليمني",
    "server": "https://cdn.mp3quran.net/audio/wadee-yamani/r1/"
  },
  {
    "id": 91,
    "name": "وليد النائحي",
    "server": "https://cdn.mp3quran.net/audio/waleed-naehi/r1/"
  },
  {
    "id": 92,
    "name": "ياسر الدوسري",
    "server": "https://cdn.mp3quran.net/audio/yasser-dosari/r1/"
  },
  {
    "id": 93,
    "name": "ياسر القرشي",
    "server": "https://cdn.mp3quran.net/audio/yasser-qurashi/r1/"
  },
  {
    "id": 95,
    "name": "ياسر المزروعي ",
    "server": "https://cdn.mp3quran.net/audio/yasser-mazrouei/r1/"
  },
  {
    "id": 152,
    "name": "ياسر سلامة",
    "server": "https://cdn.mp3quran.net/audio/yasser-salama/r1/"
  },
  {
    "id": 96,
    "name": "يحيى حوا",
    "server": "https://cdn.mp3quran.net/audio/yahya-hawwa/r1/"
  },
  {
    "id": 97,
    "name": "يوسف الشويعي",
    "server": "https://cdn.mp3quran.net/audio/yousef-shoaey/r1/"
  },
  {
    "id": 21182,
    "name": "يوسف العيدروس",
    "server": "https://cdn.mp3quran.net/audio/yousef-aidarous/r1/"
  },
  {
    "id": 193,
    "name": "يوسف بن نوح أحمد",
    "server": "https://cdn.mp3quran.net/audio/yousef-ahmad/r1/"
  }
];

export function reciterSurahUrl(reciter, surahNumber) {
  const n = String(surahNumber).padStart(3, '0');
  return reciter.server.replace(/\/?$/, '/') + n + '.mp3';
}

export const BAHTIMI = {
  name: 'الشيخ كامل يوسف البهتيمي',
  note: 'تلاوات «ما تيسر» من تسجيلات إذاعية ومحفلية — ليس مصحفا كاملا، ولا يُقدَّم على أنه كذلك.',
  links: [
    { title: 'تسجيلات إذاعة القرآن الكريم (قائمة تشغيل يوتيوب)', url: 'https://www.youtube.com/playlist?list=PLCIZO2oJI-EAVJ283-ezx9YPYijCfL_hd' },
    { title: 'القناة الرسمية على يوتيوب', url: 'https://www.youtube.com/channel/UCXi7006Kr5ja6BqgdX7P4jw' },
    { title: 'مجموعة تلاوات على أرشيف الإنترنت', url: 'https://archive.org/details/KamilYusufAl-Bahtimi' },
    { title: 'مجموعة تلاوات أخرى على أرشيف الإنترنت', url: 'https://archive.org/details/20230814_20230814_1559' },
  ],
};
