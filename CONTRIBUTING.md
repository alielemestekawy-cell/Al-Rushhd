# المساهمة في «الرشد» | Contributing to Ar-Rushd

شكرًا لاهتمامك بالمساهمة في «الرشد». هذا التطبيق صدقة جارية، والمحتوى الديني فيه أمانة، لذلك قواعد المساهمة صارمة في النصوص والترجمات.

Thank you for your interest in contributing to Ar-Rushd. This app is an ongoing charity (sadaqah jariyah), and its religious content is a trust, so the rules for texts and translations are strict.

## قواعد لا تُكسر | Non-negotiable rules

1. **نصوص القرآن والأذكار:** أي تعديل يخص نصوص القرآن الكريم أو الأذكار أو حصن المسلم أو الأدعية يجب أن يُراجَع من مصادر موثوقة، مع ذكر المصدر في وصف التعديل (Pull Request). لا تُدخل نصًا من الذاكرة، ولا تغيّر رسمًا عثمانيًا أو تشكيلًا أو عدد تكرار من غير مصدر.
   - Qur'an and adhkar texts: any change to Qur'anic text, adhkar, Hisn al-Muslim, or duas must be checked against trusted sources, with the source cited in the pull request. Never add text from memory, and never change Uthmani script, diacritics, or repeat counts without a source.
2. **لا إعلانات، لا تتبع، لا جمع تبرعات:** لا تضف إعلانات أو أدوات تتبع أو تحليلات تتعقب المستخدم أو جمع تبرعات أو روابط تبرع بأي شكل. هذا قرار ثابت من صاحب المشروع.
   - No ads, no tracking, no donation collection: do not add ads, trackers, user-tracking analytics, donation collection, or donation links in any form. This is a fixed decision by the project owner.
3. **الخصوصية:** لا حسابات مستخدمين، ولا جمع بيانات شخصية، ولا تتبع موقع. البيانات الشخصية تبقى على جهاز المستخدم.
   - Privacy: no user accounts, no personal data collection, no location tracking. Personal data stays on the user's device.
4. **لا أسرار في الكود:** لا تضع مفاتيح API أو كلمات سر أو أي أسرار في المستودع. استخدم متغيرات بيئة، وحدّث `.env.example` بقيم توضيحية فقط.
   - No secrets in code: never commit API keys, passwords, or secrets. Use environment variables and keep `.env.example` illustrative only.
5. **لا ملفات صوتية ضخمة:** التلاوات والأذان بروابط بث خارجية موثوقة فقط. لا ترفع ملفات MP3 إلى المستودع.
   - No large audio files: recitations and adhan use trusted external streaming URLs only. Do not commit MP3 files.

## الترجمة | Translations

- أي ترجمة جديدة أو تعديل ترجمة يجب أن يراجعه **ناطق باللغة** (native speaker) قبل الدمج، خاصة معاني الأذكار والأدعية ونطقها.
- حافظ على النص العربي الأصلي ظاهرًا تحت ترجمة الذكر، ولا تستبدله بالترجمة وحدها.
- اذكر في وصف التعديل: اللغة، والأقسام المعدّلة، ومن راجع الترجمة.
- Any new or changed translation must be reviewed by a **native speaker** before merging, especially adhkar meanings, duas, and transliteration.
- Keep the original Arabic text visible below the dhikr translation; never replace it with translation alone.
- In the pull request, state the language, the sections changed, and who reviewed the translation.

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

- [ ] شغّلت التطبيق محليًا وتأكدت أن التعديل يعمل: `npm install` ثم `npm run dev`
- [ ] نجح البناء من غير أخطاء: `npm run build`
- [ ] فحصت Console وNetwork من أي أخطاء جديدة
- [ ] فحصت التبويبات المتأثرة (الأذكار، حصن المسلم، السبحة، المزيد، مشغّل القرآن) على الموبايل وسطح المكتب
- [ ] لم أضف إعلانات أو تتبعًا أو جمع تبرعات أو أسرارًا أو ملفات MP3
- [ ] ذكرت مصدر أي نص ديني معدّل، واسم مراجع أي ترجمة معدّلة

- [ ] Ran the app locally and verified the change: `npm install`, then `npm run dev`
- [ ] Build succeeds with no errors: `npm run build`
- [ ] Checked Console and Network for new errors
- [ ] Checked affected tabs (Adhkar, Hisn al-Muslim, Tasbih, More, Qur'an player) on mobile and desktop
- [ ] Added no ads, tracking, donation collection, secrets, or MP3 files
- [ ] Cited the source of any changed religious text and the reviewer of any changed translation

## الإبلاغ عن خطأ | Reporting an error

لو وجدت خطأ في نص ديني أو ترجمة أو واجهة، افتح Issue واذكر: القسم، واللغة، ولقطة شاشة إن أمكن، والتصحيح المقترح مع مصدره.

If you find an error in religious text, translation, or UI, open an Issue stating: the section, the language, a screenshot if possible, and the suggested correction with its source.
