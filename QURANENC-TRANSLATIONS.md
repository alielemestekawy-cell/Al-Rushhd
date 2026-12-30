# ترجمات معاني القرآن من QuranEnc | QuranEnc meaning translations

قرار علي (2026-12-30): ترجمات معاني القرآن في «رشد» من مصدر معتمد
(QuranEnc.com) بدل أي ترجمة آلية، للغات الأربع عشرة غير العربية كلها،
ومنها الفلبينية والنيبالية. النص العربي (مجمع الملك فهد) هو الأصل،
والترجمة ترجمة معانٍ.

## الترجمات المختارة | Chosen translations

ترجمة واحدة لكل لغة، اختيرت من كتالوج QuranEnc (إصدارات رواد/نور/
جهات رسمية حيث توفرت)، وتُعرض بلا تعديل أو إضافة أو حذف مع حواشيها،
واسمها وناشرها/مترجمها ورقم إصدارها ومصدرها (QuranEnc.com) ظاهر في
المصحف ولمسة الآية وصفحة الثقة والمصادر باللغات الـ15، وفق شروط
إعادة النشر لدى QuranEnc. التطبيق بلا إعلانات.

| اللغة | المفتاح | الترجمة | الناشر/المترجم | الإصدار | آخر تحديث | الآيات |
|---|---|---|---|---|---|---|
| en | english_rwwad | English Translation - Rowwad Translation Center | Rowwad Translation Center | 1.0.22 | 2026-12-09 | 6236 |
| ur | urdu_junagarhi | Urdu Translation - Muhammad Junagarhi | Muhammad Ibrahim Junagarhi, developed under the supervision of the Rowwad Translation Center | 1.1.3 | 2025-08-13 | 6236 |
| bn | bengali_rwwad | Bengali Translation - Rowwad Translation Center | Rowwad Translation Center | 1.1.4 | 2026-11-23 | 6236 |
| ml | malayalam_kunhi | Malayalam Translation - Abdul Hamid Haidar and Kunhi Muhammad | Abdul Hamid Haidar Al-Madani and Kunhi Muhammad | 1.0.3 | 2021-05-29 | 6236 |
| hi | hindi_omari | Hindi Translation - Azizul Haq Al-Omari | Azizul Haq Al-Omari | 1.1.5 | 2025-08-05 | 6236 |
| fil | tagalog_rwwad | Filipino Translation (Tagalog) - Rowwad Translation Center | Rowwad Translation Center | 1.1.4 | 2025-02-04 | 6236 |
| fr | french_montada | French translation - Noor International Center | Dr. Nabil Rudwan, issued by Noor International Center | 1.0.0 | 2025-06-24 | 6236 |
| es | spanish_montada_eu | Spanish Translation - Noor International Center | Noor International Center | 1.0.1 | 2025-06-25 | 6236 |
| tr | turkish_rwwad | Turkish Translation - Rowwad Translation Center | Rowwad Translation Center | 1.0.4 | 2025-09-28 | 6236 |
| fa | persian_ih | Persian Translation - Rowwad Translation Center | Rowwad Translation Center | 1.1.3 | 2026-02-23 | 6236 |
| id | indonesian_affairs | Indonesian Translation - Ministry of Religious Affairs | Indonesian Ministry of Religious Affairs, developed under the supervision of the Rowwad Translation Center | 1.0.1 | 2025-06-23 | 6236 |
| ms | malay_basumayyah | Malay Translation - Abdullah Basumayyah | Abdullah Basumayyah | 1.0.2 | 2026-12-24 | 6236 |
| sw | swahili_rwwad | Swahili Translation - Rowad Translation Center | Islamic Content Service Association in Languages | 1.0.6 | 2026-12-09 | 6236 |
| ne | nepali_central | Nepali Translation - Ahlul-Hadith Association | Central Association of Ahlul-Hadith in Nepal | 1.0.4 | 2026-12-14 | 6236 |

التحقق (2026-12-30): `node scripts/check-quranenc-translations.mjs`
نزّل كل ترجمة من مصدرها (CSV، والمالاوية من API سورةً سورة لعدم وجود
CSV لها) وأثبت 6,236 آية لكل لغة، صفر آيات فارغة، وعدد آيات كل سورة
مطابق، والإصدارات حية ومطابقة للمعروض. الحواشي محفوظة معروضة
(مثال: الإنجليزية 2,217 حاشية، الأردية 4,813).

## كيف تعمل | How it works

- فتح سورة يجلب ترجمة تلك السورة فقط من QuranEnc API بلغة الواجهة،
  وتُحفظ على الجهاز (آخر 20 سورة)؛ عامل الخدمة شبكة-أولًا لـQuranEnc
  حتى تصل أحدث نسخة، والكاش عند انقطاع الاتصال.
- لمسة الآية تجلب ترجمة الآية وحدها مع التفسير الميسر (AlQuran Cloud
  ar.muyassar، بالعربية) كما كان.
- بحث الآيات بغير العربية يبحث في ترجمة المعاني على الجهاز (CSV
  الترجمة كاملة عند بحث القرآن كله، أو سورة واحدة من API)؛ لا يُرسل
  ما يكتبه المستخدم لأي جهة.
- حزمة دون اتصال تشمل ترجمة لغة الواجهة كاملة (6,236 آية بحواشيها)
  مع النص العربي الرسمي في IndexedDB.
- كتالوج الترجمات (`src/lib/quranEnc.js`) كسول التحميل، فلا يثقل
  الحزمة الأولى.

## آلية التحديث | Update mechanism

النص المعروض يأتي حيًا من QuranEnc API فهو أحدث نسخة من المصدر
دائمًا. رقم الإصدار المعروض في `src/lib/quranEnc.js` يُراجع بتشغيل
`node scripts/check-quranenc-translations.mjs` دوريًا (شهريًا مثلًا)؛
إن ظهر إصدار أحدث فشل الفحص عمدًا حتى يُحدَّث الرقم والعنوان في
إصدار التطبيق نفسه. ملاحظة: قائمة QuranEnc API لا تعيد صفوفًا
للمالاوية والنيبالية برمزي ms/ne، فإصداراهما موثقان من صفحة كل
ترجمة وترويسة CSV النيبالية.
