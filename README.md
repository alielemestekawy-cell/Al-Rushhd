# الرشد | Ar-Rushd

﴿وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا﴾ — سورة الكهف، الآية 10

تطبيق إسلامي متعدد اللغات، صدقة جارية على روح **رشدي علي المستكاوي** رحمه الله، وعلى جميع المسلمين والمؤمنين، وبخاصة من لم يكن لديهم من يتصدق عنهم أو يدعو لهم.

**الرابط العام الحالي:** https://muse.ai/s/lrshd-xgw6xoxw3xoc8xfxw/qtTm6j_63wuLBQiyttphBNXNawZdikSgs08Mq2OUQ5g

> **ملاحظة مهمة:** هذا المستودع مجهّز لنشر كود التطبيق مفتوح المصدر. لا يجمع التطبيق أي تبرعات، ولا يعرض روابط تبرع، ولا يحتوي على إعلانات أو حسابات مستخدمين أو تتبع للموقع.

## الميزات

- **المكتبة القرآنية:** القرآن الكريم كاملًا، 114 سورة من الفاتحة إلى الناس، بالرسم العثماني، مع ترجمة معاني الآيات حيثما توفرت في المصدر المستخدم.
- **174 قارئًا** لكلٍّ منهم مصحف كامل، على رأسهم كبار قرّاء الإذاعة المصرية: الحصري، والمنشاوي، وعبد الباسط عبد الصمد، ومصطفى إسماعيل، والطبلاوي، والبنا، ثم قرّاء معروفون من العالم مثل السديس والشريم والمعيقلي والعفاسي.
- الشيخ **كامل يوسف البهتيمي** مبرز معهم، وبصدق: لم يُسجَّل له مصحف كامل، فتلاواته الإذاعية «ما تيسّر» مربوطة للاستماع.
- **أذكار الصباح والمساء** بعدّاد وحفظ التقدم على جهاز المستخدم.
- **حصن المسلم:** 132 بابًا، مع بحث ومفضلة، وذكر المصدر وعدد التكرار لكل ذكر.
- **سبحة إلكترونية** بأهداف وحفظ التقدم على الجهاز.
- **مواقيت الصلوات الخمس والأذان**، مع اختيار المدينة يدويًا وطريقة الحساب (أم القرى وغيرها)، وتنبيه قبل الصلاة.
- **اتجاه القبلة** بزاوية بالدرجات من الشمال وبوصلة ثابتة، من غير الاعتماد فقط على GPS.
- **نور هذه الساعة:** شعر وحكمة ومواعظ تتجدد كل ساعة مع المؤلف والمصدر.
- **المكتبة الإسلامية:** كتب مجانية لكل لغة من باب «ما لا يسع المسلم جهله»، خاصة للمسلمين الجدد ومن يفكر في الإسلام ومن يريد الاقتراب من دينه.
- **العظماء المئة في الإسلام:** ملخص أصلي لكل شخصية وشخصية اليوم، مع تنبيه دوري أثناء فتح التطبيق.
- **الخصوصية:** لا تبرعات، لا حسابات، لا تتبع موقع، لا إعلانات. البيانات الشخصية (تقدم الأذكار والسبحة والمفضلة والإعدادات) تُحفظ على جهاز المستخدم.

## اللغات (15)

العربية، English، اردو (الأردية)، বাংলা (البنغالية)، മലയാളം (المالايالامية)، हिन्दी (الهندية)، Filipino (الفلبينية)، Français (الفرنسية)، Español (الإسبانية)، Türkçe (التركية)، فارسی (الفارسية)، Indonesia (الإندونيسية)، Melayu (الماليزية)، Kiswahili (السواحلية)، नेपाली (النيبالية).

الواجهة والأقسام تظهر بلغة المستخدم، مع النص العربي الأصلي للأذكار تحت الترجمة. ترجمة معاني القرآن بالفلبينية والنيبالية غير متاحة في مصدر القرآن المستخدم حاليًا، فيظهر النص العربي العثماني مع التلاوة الصوتية.

> الترجمة مُعدّة بعناية لكنها لم تُراجع بعد من مختص ناطق بكل لغة، والتطبيق يصرّح بذلك ويدعو للإبلاغ عن أي خطأ. انظر [CONTRIBUTING.md](CONTRIBUTING.md).

## الصوتيات

التلاوات القرآنية والأذان تُبث من روابط خارجية موثوقة (Streaming URLs / CDN). **لا تُرفع ملفات MP3 ضخمة داخل هذا المستودع.** عند إضافة قارئ أو مصدر صوتي جديد، تأكد من موثوقية الرابط وحقوق الاستخدام، وعالج أخطاء الشبكة برسالة هادئة للمستخدم.

## هيكل الملفات المتوقع

```text
.
├── index.html
├── package.json
├── public/
│   ├── manifest.webmanifest
│   └── icons/                 # أيقونات التطبيق (192 و512 وغيرها)
├── src/
│   ├── components/            # مكوّنات الواجهة
│   ├── i18n/                  # قواميس اللغات الـ15
│   ├── data/                  # بيانات الأذكار والحكم والقرّاء (JSON)
│   ├── lib/                   # المواقيت والقبلة والتخزين المحلي
│   └── pages/                 # الرئيسية، الأذكار، الحصن، السبحة، المزيد
├── .env.example               # متغيرات بيئة توضيحية فقط، بلا أسرار
├── .gitignore
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

> هذا الهيكل هو المتوقع عند تصدير كود التطبيق ورفعه. إن اختلف هيكل الكود المصدَّر فعليًا، حدّث هذا القسم ليعكس الواقع قبل النشر.

## التشغيل والبناء

```bash
npm install
npm run dev
```

للبناء للإنتاج:

```bash
npm run build
```

تأكد من نجاح `npm run build` من غير أخطاء قبل أي إصدار أو رفع.

## المساهمة والترخيص

- للمساهمة: اقرأ [CONTRIBUTING.md](CONTRIBUTING.md) أولًا، خاصة قواعد مراجعة نصوص القرآن والأذكار والترجمات.
- الترخيص المقترح: [MIT](LICENSE). اختيار الترخيص النهائي يعود لصاحب المشروع علي المستكاوي قبل النشر.

---

# Ar-Rushd | الرشد (English)

﴿وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا﴾ — "and prepare for us from our affair right guidance" (Qur'an 18:10)

A multilingual Islamic app, made as an ongoing charity (sadaqah jariyah) for the soul of **Rushdi Ali Elmestekawy** (may Allah have mercy on him), and for all Muslims, especially those who have no one to give charity or pray for them.

**Current public link:** https://muse.ai/s/lrshd-xgw6xoxw3xoc8xfxw/qtTm6j_63wuLBQiyttphBNXNawZdikSgs08Mq2OUQ5g

> **Important:** This repository is prepared for publishing the app as open source. The app collects **no donations**, shows no donation links, and contains no ads, no user accounts, and no location tracking.

## Features

- **Qur'an library:** the complete Qur'an, 114 surahs from Al-Fatiha to An-Nas, in Uthmani script, with translation of meanings where available in the source used.
- **174 reciters**, each with a complete mushaf, led by the great Egyptian radio reciters — Al-Husary, Al-Minshawi, Abdul Basit Abdul Samad, Mustafa Ismail, At-Tablawi, Al-Banna — and well-known reciters worldwide such as As-Sudais, Ash-Shuraim, Al-Muaiqly, and Al-Afasy.
- Sheikh **Kamel Yusuf Al-Bahtimi** is featured with them; honestly, he never recorded a complete mushaf, so his radio recitations ("ma tayassar") are linked for listening.
- **Morning and evening adhkar** with a counter and on-device progress saving.
- **Hisn al-Muslim:** 132 chapters, with search and favourites, and the source and repeat count for each dhikr.
- **Electronic tasbih** with goals and on-device progress.
- **Five prayer times and adhan**, with manual city selection and calculation method (Umm al-Qura and others), and a pre-prayer reminder.
- **Qibla direction** as a bearing in degrees from north with a fixed compass, without relying only on GPS.
- **Light of this hour:** poetry, wisdom, and exhortation renewed hourly, with author and source.
- **Islamic library:** free books per language from "what a Muslim cannot afford to be ignorant of", especially for new Muslims, people considering Islam, and Muslims wanting to draw closer to their religion.
- **100 Greats of Islam:** an original summary per figure and a figure of the day, with a periodic reminder while the app is open.
- **Privacy:** no donations, no accounts, no location tracking, no ads. Personal data (adhkar progress, tasbih counts, favourites, settings) stays on the user's device.

## Languages (15)

Arabic, English, Urdu, Bengali, Malayalam, Hindi, Filipino, French, Spanish, Turkish, Persian, Indonesian, Malay, Swahili, and Nepali.

The interface and sections appear in the user's language, with the original Arabic adhkar text below the translation. Qur'an meaning translation in Filipino and Nepali is not available in the Qur'an source currently used, so the Uthmani Arabic text is shown with audio recitation.

> Translations are carefully prepared but not yet reviewed by a specialist native speaker of each language; the app states this and invites error reports. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Audio

Qur'an recitations and adhan are streamed from trusted external URLs (streaming / CDN). **Do not commit large MP3 files to this repository.** When adding a reciter or audio source, verify the link's reliability and usage rights, and handle network errors with a calm message to the user.

## Expected file structure

```text
.
├── index.html
├── package.json
├── public/
│   ├── manifest.webmanifest
│   └── icons/                 # app icons (192, 512, etc.)
├── src/
│   ├── components/            # UI components
│   ├── i18n/                  # dictionaries for the 15 languages
│   ├── data/                  # adhkar, wisdom, reciters data (JSON)
│   ├── lib/                   # prayer times, qibla, local storage
│   └── pages/                 # home, adhkar, Hisn, tasbih, more
├── .env.example               # illustrative environment variables only, no secrets
├── .gitignore
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

> This is the expected structure when the app code is exported and uploaded. If the exported code differs, update this section to match reality before publishing.

## Run and build

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
```

Make sure `npm run build` succeeds with no errors before any release or upload.

## Contributing and license

- To contribute, read [CONTRIBUTING.md](CONTRIBUTING.md) first, especially the rules for reviewing Qur'an and adhkar texts and translations.
- Proposed license: [MIT](LICENSE). The final license choice belongs to the project owner, Ali Elmestekawy, before publishing.
