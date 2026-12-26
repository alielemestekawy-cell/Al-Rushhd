# نشر «الرشد» | Deploying Al-Rushd

## Cloudflare Pages (مجاني)
1. ارفع هذا المشروع إلى مستودع GitHub `alielemestekawy-cell/Al-Rushhd` على فرع مراجعة أولًا، وراجع الفرق قبل الدمج في `main`.
2. في Cloudflare: Workers & Pages ← Create ← Pages ← Connect to Git ← اختر المستودع فقط.
3. إعدادات البناء: Build command = `npm run build`، Build output directory = `dist`، Root directory = جذر المشروع.
4. لا متغيرات بيئة ولا أسرار مطلوبة. لا تفعّل أي خطة مدفوعة.
5. بعد النشر: افتح الرابط، جرّب التثبيت PWA والعمل دون إنترنت بعد أول تحميل، وتأكد من صفحة `/privacy`.

## Android (Capacitor) لاحقًا
`capacitor.config.json` جاهز (`appId: com.alielmestekawy.alrushd`، `webDir: dist`).
البناء الفعلي APK/AAB يحتاج Android Studio وJDK وحساب Google Play باسم علي؛
الأذان عند إغلاق التطبيق يحتاج إشعارات أصلية مجدولة واختبارًا على جهاز حقيقي.

## قواعد ثابتة
بلا تبرعات أو روابط تبرع، بلا إعلانات، بلا حسابات، بلا تتبع، بلا أسرار، بلا ملفات MP3 في المستودع.
