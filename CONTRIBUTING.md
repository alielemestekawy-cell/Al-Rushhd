# المساهمة في «رشد» | Contributing to Rushd

شكرًا لاهتمامك بالمساهمة في «رشد». هذا التطبيق صدقة جارية، والمحتوى الديني فيه أمانة، لذلك قواعد المساهمة صارمة في النصوص والترجمات.

Thank you for your interest in contributing to Rushd. This app is an ongoing charity (sadaqah jariyah), and its religious content is a trust, so the rules for texts and translations are strict.

## طريقة العمل | Workflow

- اعمل دائمًا على **فرع جديد** (branch) وافتح Pull Request؛ لا تدفع مباشرة إلى `main`.
  Always work on a **new branch** and open a Pull Request; never push directly to `main`.
- فرع واحد لكل موضوع (إصلاح ترجمة لغة واحدة، أو ميزة واحدة) حتى تكون المراجعة ممكنة.
  One branch per topic (one language's translation fix, or one feature) so review stays feasible.
- لا يُدمج أي تعديل يمس نصوصًا دينية أو ترجمات أو مواقيت صلاة قبل مراجعته كما في [REVIEW-NOTES.md](REVIEW-NOTES.md).
  Nothing touching religious texts, translations, or prayer times is merged before review as described in [REVIEW-NOTES.md](REVIEW-NOTES.md).

## قواعد لا تُكسر | Non-negotiable rules

1. **نصوص القرآن والأذكار بمصادر موثقة:** أي تعديل يخص نصوص القرآن الكريم أو الأذكار أو حصن المسلم أو الأدعية يجب أن يُراجَع من مصادر موثوقة معروفة (مثل مصحف المدينة/مجمع الملك فهد، وكتاب «حصن المسلم» لسعيد بن وهف القحطاني، وكتب الأذكار المعتمدة)، مع ذكر المصدر بدقة في وصف التعديل (Pull Request): اسم المصدر والباب/الصفحة أو الرابط. لا تُدخل نصًا من الذاكرة، ولا تغيّر رسمًا عثمانيًا أو تشكيلًا أو عدد تكرار من غير مصدر.
   - Qur'an and adhkar texts from documented sources: any change to Qur'anic text, adhkar, Hisn al-Muslim, or duas must be checked against well-known trusted sources (e.g. the Madinah Mushaf / King Fahd Complex, Sa'id ibn Wahf Al-Qahtani's *Hisn al-Muslim*, and recognized adhkar books), with the source cited precisely in the pull request: source name and chapter/page or link. Never add text from memory, and never change Uthmani script, diacritics, or repeat counts without a source.
2. **لا إعلانات، لا تتبع، لا جمع تبرعات:** لا تضف إعلانات أو أدوات تتبع أو تحليلات تتعقب المستخدم أو جمع تبرعات أو روابط تبرع بأي شكل. هذا قرار ثابت من صاحب المشروع.
   - No ads, no tracking, no donation collection: do not add ads, trackers, user-tracking analytics, donation collection, or donation links in any form. This is a fixed decision by the project owner.
3. **الخصوصية:** لا حسابات مستخدمين، ولا جمع بيانات شخصية، ولا تتبع موقع. البيانات الشخصية تبقى على جهاز المستخدم.
   - Privacy: no user accounts, no personal data collection, no location tracking. Personal data stays on the user's device.
4. **لا أسرار في الكود:** لا تضع مفاتيح API أو كلمات سر أو أي أسرار في المستودع. استخدم متغيرات بيئة، وحدّث `.env.example` بقيم توضيحية فقط. لا تمنح أي أداة أو وكيل آلي صلاحيات واسعة (مثل GitHub Workflows بصلاحيات كتابة شاملة) من غير موافقة صاحب المشروع.
   - No secrets in code: never commit API keys, passwords, or secrets. Use environment variables and keep `.env.example` illustrative only. Do not grant any tool or automated agent broad permissions (e.g. GitHub Workflows with wide write access) without the project owner's approval.
5. **لا ملفات صوتية ضخمة:** التلاوات والأذان بروابط بث خارجية موثوقة فقط. لا ترفع ملفات MP3 إلى المستودع، باستثناء ملفات صوت الأذكار/المعاني المولّدة آليًا الخاصة بالتطبيق في public/audio/.
   - No large audio files: recitations and adhan use trusted external streaming URLs only. Do not commit MP3 files, except the app-generated adhkar/meaning voice files under public/audio/.

## الترجمة ومراجعة الناطقين | Translations and native-speaker review

- أي ترجمة جديدة أو تعديل ترجمة يجب أن يراجعه **ناطق باللغة** (native speaker) قبل الدمج، خاصة معاني الأذكار والأدعية ونطقها. الترجمة الآلية وحدها لا تكفي أبدًا للنصوص الدينية.
- حافظ على النص العربي الأصلي ظاهرًا تحت ترجمة الذكر، ولا تستبدله بالترجمة وحدها.
- اذكر في وصف التعديل: اللغة، والأقسام المعدّلة، ومن راجع الترجمة (ناطق باللغة أم لا)، ومصدر أي نص ديني.
- إن لم تكن ناطقًا باللغة، صرّح بذلك في وصف التعديل؛ سيبقى التعديل بانتظار مراجعة ناطق قبل الدمج، وهذا طبيعي ومشكور.
- Any new or changed translation must be reviewed by a **native speaker** before merging, especially adhkar meanings, duas, and transliteration. Machine translation alone is never enough for religious texts.
- Keep the original Arabic text visible below the dhikr translation; never replace it with translation alone.
- In the pull request, state the language, the sections changed, who reviewed the translation (native speaker or not), and the source of any religious text.
- If you are not a native speaker, say so in the pull request; it will wait for native review before merging — that is normal and appreciated.

## مواقيت الصلاة والقبلة | Prayer times and qibla

- أي تغيير في حساب المواقيت أو طرق الحساب أو زوايا القبلة يحتاج مقارنة بمرجع موثوق (مثل تقويم أم القرى أو جهة فلكية معروفة) لمدينة وتاريخ محددين، وذكر نتيجة المقارنة في وصف التعديل.
- Any change to prayer-time calculation, calculation methods, or qibla bearings needs a comparison against a trusted reference (e.g. the Umm al-Qura calendar or a recognized astronomical authority) for a specific city and date, with the comparison result stated in the pull request.

## دعم RTL/LTR | RTL/LTR support

- التطبيق يدعم 15 لغة، منها لغات من اليمين لليسار: العربية والأردية والفارسية.
- استخدم خصائص CSS المنطقية (`margin-inline-start`، `padding-inline-end`، `text-align: start`، `inset-inline-start`) بدل `left`/`right`.
- حدّث `document.documentElement.lang` و`document.documentElement.dir` و`document.title` فورًا عند تبديل اللغة.
- اختبر أي تغيير في الواجهة بلغة RTL واحدة على الأقل (العربية أو الأردية أو الفارسية) ولغة LTR واحدة على الأقل.
- انتبه لاتجاه الأرقام والعدّادات داخل النصوص المختلطة (BiDi)، مثل عدّاد الذكر.
- The app supports 15 languages, including RTL languages: Arabic, Urdu, and Persian.
- Use CSS logical properties (`margin-inline-start`, `padding-inline-end`, `text-align: start`, `inset-inline-start`) instead of `left`/`right`.
- Update `document.documentElement.lang`, `document.documentElement.dir`, and `document.title` immediately on language change.
- Test any UI change in at least one RTL language (Arabic, Urdu, or Persian) and at least one LTR language.
- Watch number/counter direction inside mixed-direction text (BiDi), such as the dhikr counter.

## قبل إرسال أي تعديل | Before submitting

- [ ] عملت على فرع جديد، لا على `main` مباشرة
- [ ] شغّلت التطبيق محليًا وتأكدت أن التعديل يعمل: `npm install` ثم `npm run dev`
- [ ] نجح البناء من غير أخطاء: `npm run build`
- [ ] فحصت Console وNetwork من أي أخطاء جديدة
- [ ] فحصت التبويبات المتأثرة (الأذكار، حصن المسلم، السبحة، المزيد، مشغّل القرآن) على الموبايل وسطح المكتب، وبلغة RTL ولغة LTR
- [ ] لم أضف إعلانات أو تتبعًا أو جمع تبرعات أو أسرارًا أو ملفات MP3
- [ ] ذكرت مصدر أي نص ديني معدّل، واسم/صفة مراجع أي ترجمة معدّلة (ناطق باللغة أم لا)

- [ ] Worked on a new branch, not directly on `main`
- [ ] Ran the app locally and verified the change: `npm install`, then `npm run dev`
- [ ] Build succeeds with no errors: `npm run build`
- [ ] Checked Console and Network for new errors
- [ ] Checked affected tabs (Adhkar, Hisn al-Muslim, Tasbih, More, Qur'an player) on mobile and desktop, in one RTL and one LTR language
- [ ] Added no ads, tracking, donation collection, secrets, or MP3 files
- [ ] Cited the source of any changed religious text and the reviewer of any changed translation (native speaker or not)

## الإبلاغ عن خطأ | Reporting an error

لو وجدت خطأ في نص ديني أو ترجمة أو واجهة، افتح Issue واذكر: القسم، واللغة، ولقطة شاشة إن أمكن، والتصحيح المقترح مع مصدره. لا ترسل بيانات شخصية أو كلمات سر في البلاغات.

If you find an error in religious text, translation, or UI, open an Issue stating: the section, the language, a screenshot if possible, and the suggested correction with its source. Never send personal data or passwords in issues.
