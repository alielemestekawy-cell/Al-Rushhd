// زيادات موثقة لأذكار الصباح والمساء — تُضاف إلى باب حصن المسلم 27 في hisn.js
// (الصباح الحالي 23 ذكرًا ids 75-96,98، والمساء 21 ذكرًا ids 75-92,96,97,98).
// بعد هذه الزيادات: الصباح 23+8=31، والمساء 21+10=31.
//
// المصادر والتحقق (27 ديسمبر 2026):
// - موسوعة الأذكار، الدرر السنية، «الأذكار الواردة في الصباح والمساء»:
//   https://dorar.net/azkar/adhkar/343 — منه: «أصبحت أثني عليك» (بند 7)،
//   و«لا إله إلا الله... يحيي ويميت» عشرًا (بند 6)، والتسبيح والتحميد والتكبير
//   والتهليل مائة قبل طلوع الشمس وقبل غروبها (بند 9؛ فُصلت كل كلمة في بطاقة
//   لأن الحديث عدّ كل واحدة مائة وحدها، والتهليل مائة موجود صباحًا أصلًا id 93
//   فأُضيف مساءً فقط).
// - صحيح البخاري وصحيح مسلم وسنن الترمذي بأرقامها في حقل source لكل ذكر،
//   ومعاني إنجليزية من حصن المسلم (hisnmuslim.com) حيث وُجدت، ومن ترجمة
//   Sahih International لخواتيم البقرة، ومن ترجمات sunnah.com لما عداها.
// - تنبيهات توقيت صادقة في حقل source: ذكرا الاستيقاظ (x1,x2) وذكرا النوم
//   (y9,y10) من أبواب حصن المسلم 1 و28 لا من باب 27، و«اللهم إني أعوذ بك من
//   الهم والحزن» دعاء عام كان النبي ﷺ يقوله كثيرًا (البخاري 6369) لا نصّ فيه
//   على الصباح والمساء؛ رواية التوقيت عند أبي داود 1555 ضعيفة الراوي فلم تُثبت.
// - «أصبحت أثني عليك» مساءً (y2) بلفظ الحديث نفسه؛ قال ﷺ: «وإذا أمسى فليقل
//   مثل ذلك» (النسائي، عمل اليوم والليلة 571) فلم تُبدَّل الصيغة من عندنا.
//
// صوت مسجل: x1 وy9 وy10 لفظها مطابق حرفيًا لأذكار حصن المسلم
// 1 و108 و111 فتأخذ ملفاتها الصوتية من المصدر نفسه. بقية الزيادات
// لا ملف مسجل لها بلفظها (x8/y8 يختلف ترتيب «الجبن والبخل» عن
// ملف 121، وy7 ملفه 93 يقول «مائة مرة إذا أصبح» فلا يصلح مساءً)،
// فلا يُلصق بها صوت مخالف؛ بدلًا من ذلك لها صوت عربي مولّد آليًا
// خاص بالتطبيق (generatedAudio، ملفات public/audio/adhkar-extra/)
// بنفس لفظ الذكر المعروض حرفيًا، مع إفصاح صريح أنه مولّد لا بشري
// (ملاحظة علي 2026-12-29: مش كل الأذكار فيها صوت).
//
// ما لم يُضف: كل مرشحات المهمة الأخرى موجودة أصلًا في hisn.js (علمًا نافعًا 95،
// يا حي يا قيوم 88، عالم الغيب 85، أصبحنا وأصبح الملك 77، اللهم بك أصبحنا 78،
// سبحان الله وبحمده 100 في 91، لا إله إلا الله 10 في 92 و100 صباحًا في 93،
// أستغفر الله 100 في 96، الصلاة على النبي 10 في 98، رضيت بالله 87،
// بسم الله الذي لا يضر 86، أعوذ بكلمات الله مساءً 97).
export const ADHKAR_SABAH_EXTRA = [
 {
  id: 'x1',
  audio: 'https://www.hisnmuslim.com/audio/ar/1.mp3',
  text: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا، وَإِلَيْهِ النُّشُورُ',
  count: 1,
  source: 'صحيح البخاري 6312 عن حذيفة: كان النبي ﷺ إذا قام (من النوم) قالها؛ وحصن المسلم باب 1 أذكار الاستيقاظ id 1 — صحيح',
  meaningEn: 'All praise is for Allah who gave us life after having taken it from us and unto Him is the resurrection.'
 },
 {
  id: 'x2',
  generatedAudio: '/audio/adhkar-extra/x2.mp3',
  text: 'الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لِي بِذِكْرِهِ',
  count: 1,
  source: 'سنن الترمذي 3401 عن أبي هريرة: «فإذا استيقظ فليقل» — قال الترمذي: حديث حسن',
  meaningEn: 'All praise is due to Allah, Who healed me in my body, and returned to me my soul, and permitted me to remember Him.'
 },
 {
  id: 'x3',
  generatedAudio: '/audio/adhkar-extra/x3.mp3',
  text: 'أَصْبَحْتُ أُثْنِي عَلَيْكَ حَمْدًا، وَأَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ',
  count: 3,
  source: 'النسائي، السنن الكبرى 10331 وعمل اليوم والليلة 571 عن أبي هريرة: «إذا أصبح أحدكم فليقل... ثلاثًا، وإذا أمسى فليقل مثل ذلك» — إسناده جيد، حسّنه الوادعي في الصحيح المسند مما ليس في الصحيحين 1304 (الدرر السنية، موسوعة الأذكار، بند 7)',
  meaningEn: 'I have entered the morning extolling You with praise, and I bear witness that there is no god but Allah.'
 },
 {
  id: 'x4',
  generatedAudio: '/audio/adhkar-extra/x4.mp3',
  text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
  count: 10,
  source: 'مسند أحمد 23568 عن أبي أيوب الأنصاري: «من قال حين يصبح... عشر مرات... فإن قال حين يمسي فمثل ذلك» — صحّحه شعيب الأرناؤوط، وصحّح إسناده الألباني في السلسلة الصحيحة 114 (الدرر السنية، بند 6)؛ يختلف عن id 92 بزيادة «يحيي ويميت»',
  meaningEn: 'None has the right to be worshipped except Allah, alone, without partner; to Him belongs all sovereignty and praise; He gives life and causes death, and He is over all things omnipotent.'
 },
 {
  id: 'x5',
  generatedAudio: '/audio/adhkar-extra/x5.mp3',
  text: 'سُبْحَانَ اللَّهِ',
  count: 100,
  source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو: «من قال سبحان الله مائة مرة قبل طلوع الشمس وقبل غروبها...» — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658 (الدرر السنية، بند 9)',
  meaningEn: 'Allah is free from imperfection (Glory be to Allah).'
 },
 {
  id: 'x6',
  generatedAudio: '/audio/adhkar-extra/x6.mp3',
  text: 'الْحَمْدُ لِلَّهِ',
  count: 100,
  source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو: «ومن قال الحمد لله مائة مرة قبل طلوع الشمس وقبل غروبها...» — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658 (الدرر السنية، بند 9)',
  meaningEn: 'All praise is due to Allah.'
 },
 {
  id: 'x7',
  generatedAudio: '/audio/adhkar-extra/x7.mp3',
  text: 'اللَّهُ أَكْبَرُ',
  count: 100,
  source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو: «ومن قال الله أكبر مائة مرة قبل طلوع الشمس وقبل غروبها...» — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658 (الدرر السنية، بند 9)',
  meaningEn: 'Allah is the Greatest.'
 },
 {
  id: 'x8',
  generatedAudio: '/audio/adhkar-extra/x8.mp3',
  text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ',
  count: 1,
  source: 'صحيح البخاري 6369 عن أنس: كان النبي ﷺ يقولها (دعاء عام، لا توقيت صباح/مساء في لفظ الصحيح)؛ وحصن المسلم باب 34 دعاء الهم والحزن id 121 — صحيح',
  meaningEn: 'O Allah, I take refuge in You from anxiety and sorrow, weakness and laziness, miserliness and cowardice, the burden of debts and from being overpowered by men.'
 }
];
export const ADHKAR_MASA_EXTRA = [
 {
  id: 'y1',
  generatedAudio: '/audio/adhkar-extra/y1.mp3',
  text: '﴿آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ﴾',
  count: 1,
  source: 'سورة البقرة 285-286؛ فضلها: صحيح البخاري 5009 وصحيح مسلم 807 عن أبي مسعود: «من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه» — متفق عليه',
  meaningEn: 'The Messenger has believed in what was revealed to him from his Lord, and [so have] the believers. All of them have believed in Allah and His angels and His books and His messengers, [saying], “We make no distinction between any of His messengers.” And they say, “We hear and we obey. [We seek] Your forgiveness, our Lord, and to You is the [final] destination.” Allah does not charge a soul except [with that within] its capacity. It will have [the consequence of] what [good] it has gained, and it will bear [the consequence of] what [evil] it has earned. “Our Lord, do not impose blame upon us if we have forgotten or erred. Our Lord, and lay not upon us a burden like that which You laid upon those before us. Our Lord, and burden us not with that which we have no ability to bear. And pardon us; and forgive us; and have mercy upon us. You are our protector, so give us victory over the disbelieving people.” (Al-Baqarah 2:285-286, Sahih International)'
 },
 {
  id: 'y2',
  generatedAudio: '/audio/adhkar-extra/x3.mp3',
  text: 'أَصْبَحْتُ أُثْنِي عَلَيْكَ حَمْدًا، وَأَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ',
  count: 3,
  source: 'النسائي، السنن الكبرى 10331 وعمل اليوم والليلة 571 عن أبي هريرة: «إذا أصبح أحدكم فليقل... ثلاثًا، وإذا أمسى فليقل مثل ذلك» — فالنص مساءً بلفظ الحديث نفسه؛ إسناده جيد، حسّنه الوادعي في الصحيح المسند 1304 (الدرر السنية، بند 7)',
  meaningEn: 'I have entered the morning extolling You with praise, and I bear witness that there is no god but Allah. (Said likewise in the evening, as the hadith instructs.)'
 },
 {
  id: 'y3',
  generatedAudio: '/audio/adhkar-extra/x4.mp3',
  text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، يُحْيِي وَيُمِيتُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
  count: 10,
  source: 'مسند أحمد 23568 عن أبي أيوب الأنصاري: «من قال حين يصبح... عشر مرات... فإن قال حين يمسي فمثل ذلك» — صحّحه شعيب الأرناؤوط، وصحّح إسناده الألباني في السلسلة الصحيحة 114 (الدرر السنية، بند 6)؛ يختلف عن id 92 بزيادة «يحيي ويميت»',
  meaningEn: 'None has the right to be worshipped except Allah, alone, without partner; to Him belongs all sovereignty and praise; He gives life and causes death, and He is over all things omnipotent.'
 },
 {
  id: 'y4',
  generatedAudio: '/audio/adhkar-extra/x5.mp3',
  text: 'سُبْحَانَ اللَّهِ',
  count: 100,
  source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو: «من قال سبحان الله مائة مرة قبل طلوع الشمس وقبل غروبها...» — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658 (الدرر السنية، بند 9)',
  meaningEn: 'Allah is free from imperfection (Glory be to Allah).'
 },
 {
  id: 'y5',
  generatedAudio: '/audio/adhkar-extra/x6.mp3',
  text: 'الْحَمْدُ لِلَّهِ',
  count: 100,
  source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو: «ومن قال الحمد لله مائة مرة قبل طلوع الشمس وقبل غروبها...» — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658 (الدرر السنية، بند 9)',
  meaningEn: 'All praise is due to Allah.'
 },
 {
  id: 'y6',
  generatedAudio: '/audio/adhkar-extra/x7.mp3',
  text: 'اللَّهُ أَكْبَرُ',
  count: 100,
  source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو: «ومن قال الله أكبر مائة مرة قبل طلوع الشمس وقبل غروبها...» — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658 (الدرر السنية، بند 9)',
  meaningEn: 'Allah is the Greatest.'
 },
 {
  id: 'y7',
  generatedAudio: '/audio/adhkar-extra/y7.mp3',
  text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
  count: 100,
  source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو: «ومن قال لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير مائة مرة قبل طلوع الشمس وقبل غروبها...» — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658 (الدرر السنية، بند 9)؛ صباحًا موجود أصلًا id 93 فأُضيف مساءً فقط',
  meaningEn: 'None has the right to be worshipped except Allah, alone, without partner; to Him belongs all sovereignty and praise, and He is over all things omnipotent.'
 },
 {
  id: 'y8',
  generatedAudio: '/audio/adhkar-extra/x8.mp3',
  text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ',
  count: 1,
  source: 'صحيح البخاري 6369 عن أنس: كان النبي ﷺ يقولها (دعاء عام، لا توقيت صباح/مساء في لفظ الصحيح)؛ وحصن المسلم باب 34 دعاء الهم والحزن id 121 — صحيح',
  meaningEn: 'O Allah, I take refuge in You from anxiety and sorrow, weakness and laziness, miserliness and cowardice, the burden of debts and from being overpowered by men.'
 },
 {
  id: 'y9',
  audio: 'https://www.hisnmuslim.com/audio/ar/108.mp3',
  text: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا، وَكَفَانَا وَآوَانَا، فَكَمْ مِمَّنْ لَا كَافِيَ لَهُ وَلَا مُؤْوِيَ',
  count: 1,
  source: 'صحيح مسلم 2715 عن أنس: كان النبي ﷺ إذا أوى إلى فراشه قالها (ذكر نوم ليلًا)؛ وحصن المسلم باب 28 أذكار النوم id 108 — صحيح',
  meaningEn: 'All praise is for Allah, Who fed us and gave us drink, and Who is sufficient for us and has sheltered us, for how many have none to suffice them or shelter them.'
 },
 {
  id: 'y10',
  audio: 'https://www.hisnmuslim.com/audio/ar/111.mp3',
  text: 'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ',
  count: 1,
  source: 'صحيح البخاري 6315 وصحيح مسلم 2710 عن البراء بن عازب: كان النبي ﷺ إذا أوى إلى فراشه قالها (ذكر نوم ليلًا، بهذا الترتيب في حصن المسلم باب 28 id 111) — متفق عليه',
  meaningEn: 'O Allah, I submit my soul unto You, and I entrust my affair unto You, and I turn my face towards You, and I totally rely on You, in hope and fear of You. Verily there is no refuge nor safe haven from You except with You. I believe in Your Book which You have revealed and in Your Prophet whom You have sent.'
 }
];
