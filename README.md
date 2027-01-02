# رشد | Rushd

﴿وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا﴾ — سورة الكهف، الآية 10

تطبيق إسلامي متعدد اللغات (15 لغة)، صدقة جارية عن أرواح **رشدي علي المستكاوي** وزوجه وأولاده وذرياتهم وعائلته وأهل قريته رحمهم الله، وعلى جميع المسلمين والمؤمنين، وبخاصة من لم يكن لديهم من يتصدق عنهم أو يدعو لهم.

هذا المستودع يحتوي **كود التطبيق نفسه مفتوح المصدر** — الواجهة والبيانات والأصول والوثائق — لتعم الفائدة ويستطيع أي مسلم مراجعته وتحسينه وترجمته.

**الرابط العام الحالي:** https://muse.ai/s/lrshd-xgw6xoxw3xoc8xfxw/qtTm6j_63wuLBQiyttphBNXNawZdikSgs08Mq2OUQ5g

> **ملاحظة مهمة:** لا يجمع التطبيق أي تبرعات، ولا يعرض روابط تبرع، ولا يحتوي على إعلانات أو حسابات مستخدمين أو تتبعًا للموقع. انظر [public/privacy.html](public/privacy.html).

## الميزات

- **المكتبة القرآنية:** القرآن الكريم كاملًا، 114 سورة من الفاتحة إلى الناس، بالرسم العثماني، مع ترجمة معاني الآيات حيثما توفرت في المصدر المستخدم.
- **174 قارئًا** لكلٍّ منهم مصحف كامل، على رأسهم كبار قرّاء الإذاعة المصرية: الحصري، والمنشاوي، وعبد الباسط عبد الصمد، ومصطفى إسماعيل، والطبلاوي، والبنا، ثم قرّاء معروفون من العالم مثل السديس والشريم والمعيقلي والعفاسي.
- الشيخ **كامل يوسف البهتيمي** مبرز معهم، وبصدق: لم يُسجَّل له مصحف كامل، فتلاواته الإذاعية «ما تيسّر» مربوطة للاستماع.
- **أذكار الصباح والمساء** بعدّاد وحفظ التقدم على جهاز المستخدم.
- **حصن المسلم:** 132 بابًا، مع بحث ومفضلة، وذكر المصدر وعدد التكرار لكل ذكر.
- **سبحة إلكترونية** بأهداف وحفظ التقدم على الجهاز.
- **مواقيت الصلوات الخمس والأذان**، مع اختيار المدينة يدويًا وطريقة الحساب (أم القرى وغيرها)، وتنبيه قبل الصلاة. الحساب يتم على الجهاز.
- **اتجاه القبلة** بزاوية بالدرجات من الشمال وبوصلة ثابتة، من غير الاعتماد فقط على GPS.
- **نور هذه الساعة:** شعر وحكمة ومواعظ تتجدد كل ساعة مع المؤلف والمصدر.
- **المكتبة الإسلامية:** كتب مجانية لكل لغة من باب «ما لا يسع المسلم جهله»، خاصة للمسلمين الجدد ومن يفكر في الإسلام ومن يريد الاقتراب من دينه.
- **العظماء المئة في الإسلام:** ملخص أصلي لكل شخصية وشخصية اليوم، مع تنبيه دوري أثناء فتح التطبيق.
- **الخصوصية:** لا تبرعات، لا حسابات، لا تتبع موقع، لا إعلانات. البيانات الشخصية (تقدم الأذكار والسبحة والمفضلة والإعدادات) تُحفظ على جهاز المستخدم.

## اللغات (15)

العربية، English، اردو (الأردية)، বাংলা (البنغالية)، മലയാളം (المالايالامية)، हिन्दी (الهندية)، Filipino (الفلبينية)، Français (الفرنسية)، Español (الإسبانية)، Türkçe (التركية)، فارسی (الفارسية)، Indonesia (الإندونيسية)، Melayu (الماليزية)، Kiswahili (السواحلية)، नेपाली (النيبالية).

الواجهة والأقسام تظهر بلغة المستخدم (مع دعم RTL للعربية والأردية والفارسية)، والنص العربي الأصلي للأذكار يبقى ظاهرًا تحت الترجمة. ترجمة معاني القرآن بالفلبينية والنيبالية غير متاحة في مصدر القرآن المستخدم حاليًا، فيظهر النص العربي العثماني مع التلاوة الصوتية.

> الترجمة مُعدّة بعناية لكنها لم تُراجع بعد من مختص ناطق بكل لغة، والتطبيق يصرّح بذلك ويدعو للإبلاغ عن أي خطأ. انظر [CONTRIBUTING.md](CONTRIBUTING.md) و[REVIEW-NOTES.md](REVIEW-NOTES.md).

## العمل دون إنترنت وحدود المنصة (بصدق)

التطبيق PWA: بعد أول زيارة يخزّن عامل الخدمة ([public/sw.js](public/sw.js)) أصول التطبيق وبيانات الأذكار وحصن المسلم على الجهاز، فتعمل الأذكار والحصن والسبحة والمواقيت المحسوبة محليًا دون إنترنت.

حدود يجب معرفتها:

- **التلاوات والأذان بث صوتي خارجي** يحتاج إنترنت، ولا يُخزَّن في الكاش.
- **أذان الخلفية في الويب** يعمل فقط أثناء بقاء التطبيق مفتوحًا؛ هذا قيد منصة المتصفحات، وليس اختيارًا منا. التنبيه الموثوق عند إغلاق التطبيق يحتاج نسخة Android الأصلية عبر Capacitor (الإعداد في [capacitor.config.json](capacitor.config.json)).
- دعم PWA وعوامل الخدمة على iOS محدود مقارنة بأندرويد والمتصفحات الحديثة؛ قد يُفرَّغ الكاش بعد فترة عدم استخدام فيحتاج التطبيق اتصالًا واحدًا لإعادة التحميل.

## الصوتيات

التلاوات القرآنية والأذان تُبث من روابط خارجية موثوقة (Streaming URLs / CDN). **لا تُرفع ملفات MP3 داخل هذا المستودع** (مستبعدة في `.gitignore`)، باستثناء ملفات صوت الأذكار/المعاني المولّدة آليًا الخاصة بالتطبيق في `public/audio/` (قرار علي 2026-12-29، مع إفصاح داخل التطبيق أنها مولّدة لا تسجيل بشري). عند إضافة قارئ أو مصدر صوتي جديد، تأكد من موثوقية الرابط وحقوق الاستخدام، وعالج أخطاء الشبكة برسالة هادئة للمستخدم.

## هيكل المشروع

```text
.
├── index.html
├── package.json
├── capacitor.config.json    # إعداد نسخة Android/iOS الأصلية (webDir: dist)
├── public/
│   ├── manifest.webmanifest # بيان PWA (RTL، كحلي/ذهبي)
│   ├── sw.js                # عامل خدمة للعمل دون إنترنت
│   ├── privacy.html         # سياسة الخصوصية (عربي/إنجليزي)
│   ├── og-image.png         # صورة المشاركة 1200×630
│   └── icons/               # icon-192 / icon-512 / maskable-512 / apple-touch-icon
├── src/
│   ├── components/          # مكوّنات الواجهة
│   ├── i18n/                # قواميس اللغات الـ15
│   ├── data/                # بيانات الأذكار والحصن والحكم والقرّاء
│   ├── lib/                 # المواقيت والقبلة والتخزين المحلي
│   └── pages/               # الرئيسية، الأذكار، الحصن، السبحة، المزيد
├── .env.example             # توضيحي فقط، بلا أسرار (لا حاجة لمتغيرات حاليًا)
├── .gitignore
├── CONTRIBUTING.md
├── REVIEW-NOTES.md          # نواقص معروفة وخطوات مراجعة قبل الدمج
├── LICENSE                  # MIT (code/original content only)
├── NOTICE                   # IslamHouse/QuranEnc written permission & terms (not MIT)
└── README.md
```

## التشغيل والبناء

```bash
npm install
npm run dev
```

للبناء للإنتاج:

```bash
npm run build
```

تأكد من نجاح `npm run build` من غير أخطاء قبل أي إصدار أو رفع. لا يحتاج التطبيق أي مفاتيح API أو متغيرات بيئة للتشغيل.

لنسخة Android الأصلية (اختياري، بعد البناء):

```bash
npm run build
npx cap add android
npx cap sync
```

## المساهمة والترخيص

- للمساهمة: اقرأ [CONTRIBUTING.md](CONTRIBUTING.md) أولًا، خاصة قواعد مصادر نصوص القرآن والأذكار ومراجعة الترجمات من ناطقين باللغة.
- النواقص المعروفة وخطوات المراجعة قبل أي دمج: [REVIEW-NOTES.md](REVIEW-NOTES.md).
- الترخيص: [MIT](LICENSE) © 2026 Ali Elmestekawy — للكود والمحتوى الأصلي فقط. نصوص IslamHouse/QuranEnc (ترجمات معاني القرآن ومعاني حصن المسلم بالإندونيسية) ليست تحت MIT؛ تُستخدم بإذن IslamHouse المكتوب (2026-12-31) وبشروطها: النسبة والمصدر حيث يظهر النص، ولا ملفات بيانات منها في المستودع بل تُجلب من واجهات IslamHouse/QuranEnc (معاني الحصن عند البناء بسكربت scripts/fetch-hisn-meanings.mjs). انظر [NOTICE](NOTICE) و[QURANENC-TRANSLATIONS.md](QURANENC-TRANSLATIONS.md).

---

# Rushd | رشد (English)

﴿وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا﴾ — "and prepare for us from our affair right guidance" (Qur'an 18:10)

A multilingual Islamic app (15 languages), made as an ongoing charity (sadaqah jariyah) for the souls of **Rushdi Ali Elmestekawy**, his wife, his children, their descendants, his family and the people of his village (may Allah have mercy on them all), and for all Muslims, especially those who have no one to give charity or pray for them.

This repository contains **the app's own source code, open source** — UI, data, assets, and docs — so the benefit spreads and any Muslim can review, improve, and translate it.

**Current public link:** https://muse.ai/s/lrshd-xgw6xoxw3xoc8xfxw/qtTm6j_63wuLBQiyttphBNXNawZdikSgs08Mq2OUQ5g

> **Important:** The app collects **no donations**, shows no donation links, and contains no ads, no user accounts, and no location tracking. See [public/privacy.html](public/privacy.html).

## Features

- **Qur'an library:** the complete Qur'an, 114 surahs from Al-Fatiha to An-Nas, in Uthmani script, with translation of meanings where available in the source used.
- **174 reciters**, each with a complete mushaf, led by the great Egyptian radio reciters — Al-Husary, Al-Minshawi, Abdul Basit Abdul Samad, Mustafa Ismail, At-Tablawi, Al-Banna — and well-known reciters worldwide such as As-Sudais, Ash-Shuraim, Al-Muaiqly, and Al-Afasy.
- Sheikh **Kamel Yusuf Al-Bahtimi** is featured with them; honestly, he never recorded a complete mushaf, so his radio recitations ("ma tayassar") are linked for listening.
- **Morning and evening adhkar** with a counter and on-device progress saving.
- **Hisn al-Muslim:** 132 chapters, with search and favourites, and the source and repeat count for each dhikr.
- **Electronic tasbih** with goals and on-device progress.
- **Five prayer times and adhan**, with manual city selection and calculation method (Umm al-Qura and others), and a pre-prayer reminder. Calculation happens on-device.
- **Qibla direction** as a bearing in degrees from north with a fixed compass, without relying only on GPS.
- **Light of this hour:** poetry, wisdom, and exhortation renewed hourly, with author and source.
- **Islamic library:** free books per language from "what a Muslim cannot afford to be ignorant of", especially for new Muslims, people considering Islam, and Muslims wanting to draw closer to their religion.
- **100 Greats of Islam:** an original summary per figure and a figure of the day, with a periodic reminder while the app is open.
- **Privacy:** no donations, no accounts, no location tracking, no ads. Personal data (adhkar progress, tasbih counts, favourites, settings) stays on the user's device.

## Languages (15)

Arabic, English, Urdu, Bengali, Malayalam, Hindi, Filipino, French, Spanish, Turkish, Persian, Indonesian, Malay, Swahili, and Nepali.

The interface and sections appear in the user's language (with RTL support for Arabic, Urdu, and Persian), and the original Arabic adhkar text stays visible below the translation. Qur'an meaning translation in Filipino and Nepali is not available in the Qur'an source currently used, so the Uthmani Arabic text is shown with audio recitation.

> Translations are carefully prepared but not yet reviewed by a specialist native speaker of each language; the app states this and invites error reports. See [CONTRIBUTING.md](CONTRIBUTING.md) and [REVIEW-NOTES.md](REVIEW-NOTES.md).

## Offline use and platform limits (honestly)

The app is a PWA: after the first visit, the service worker ([public/sw.js](public/sw.js)) caches the app assets and the adhkar/Hisn al-Muslim data on the device, so adhkar, Hisn, tasbih, and locally calculated prayer times work offline.

Limits to know:

- **Recitations and adhan are external audio streams**: they need internet and are not cached.
- **Background adhan on the web** only works while the app stays open; this is a browser platform limit, not our choice. Reliable alerts with the app closed need the native Android build via Capacitor (config in [capacitor.config.json](capacitor.config.json)).
- PWA/service-worker support on iOS is more limited than on Android and modern browsers; the cache may be evicted after a period of non-use, requiring one online reload.

## Audio

Qur'an recitations and adhan are streamed from trusted external URLs (streaming / CDN). **Do not commit MP3 files to this repository** (they are git-ignored), except the app-generated adhkar/meaning voice files under `public/audio/` (Ali's decision, 2026-12-29, disclosed in-app as generated, not a human recording). When adding a reciter or audio source, verify the link's reliability and usage rights, and handle network errors with a calm message to the user.

## Project structure

```text
.
├── index.html
├── package.json
├── capacitor.config.json    # native Android/iOS config (webDir: dist)
├── public/
│   ├── manifest.webmanifest # PWA manifest (RTL, navy/gold)
│   ├── sw.js                # service worker for offline use
│   ├── privacy.html         # privacy policy (Arabic/English)
│   ├── og-image.png         # 1200x630 share image
│   └── icons/               # icon-192 / icon-512 / maskable-512 / apple-touch-icon
├── src/
│   ├── components/          # UI components
│   ├── i18n/                # dictionaries for the 15 languages
│   ├── data/                # adhkar, Hisn, wisdom, reciters data
│   ├── lib/                 # prayer times, qibla, local storage
│   └── pages/               # home, adhkar, Hisn, tasbih, more
├── .env.example             # illustrative only, no secrets (none needed today)
├── .gitignore
├── CONTRIBUTING.md
├── REVIEW-NOTES.md          # known gaps and pre-merge review steps
├── LICENSE                  # MIT (code/original content only)
├── NOTICE                   # IslamHouse/QuranEnc written permission & terms (not MIT)
└── README.md
```

## Run and build

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

Make sure `npm run build` succeeds with no errors before any release or upload. The app needs no API keys or environment variables to run.

Optional native Android build (after building):

```bash
npm run build
npx cap add android
npx cap sync
```

## Contributing and license

- To contribute, read [CONTRIBUTING.md](CONTRIBUTING.md) first, especially the rules on sources for Qur'an/adhkar texts and native-speaker review of translations.
- Known gaps and pre-merge review steps: [REVIEW-NOTES.md](REVIEW-NOTES.md).
- License: [MIT](LICENSE) © 2026 Ali Elmestekawy — for the code and original content only. IslamHouse/QuranEnc texts (Qur'an meaning translations and the Hisn al-Muslim meanings in Indonesian, Malay, French, Urdu, Bengali, Filipino, Spanish, Turkish, Persian, Swahili, Hindi and Nepali) are not under MIT; they are used under IslamHouse's written permission (2026-12-31) and its terms: attribution and source wherever the text appears, and no data files of the texts in this repository — they are fetched from IslamHouse/QuranEnc interfaces (Hisn meanings at build time via scripts/fetch-hisn-meanings.mjs). See [NOTICE](NOTICE) and [QURANENC-TRANSLATIONS.md](QURANENC-TRANSLATIONS.md).
