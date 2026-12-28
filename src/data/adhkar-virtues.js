// Documented virtues (fada'il) for a small, checked set of adhkar.
//
// Rules followed here (2026-12-28):
// - A virtue is shown ONLY where a hadith text states it explicitly for
//   this wording/count, with its source and number below.
// - Disputed or weak specific virtues are omitted, even when the dhikr
//   itself is in Hisn al-Muslim (e.g. the specific rewards sometimes
//   quoted for ids 80, 81, 82, 83 and for ten salawat morning/evening).
// - Absence of a virtue entry means "not documented here", never that
//   the dhikr has no virtue.
// - Arabic is the hadith's meaning in brief; English is a careful
//   translation of that brief meaning, not a new claim.
export const ADHKAR_VIRTUES = {
  // Ayat al-Kursi, morning/evening.
  75: {
    ar: 'من قالها حين يصبح أُجير من الجن حتى يمسي، ومن قالها حين يمسي أُجير منهم حتى يصبح.',
    en: 'Whoever says it in the morning is protected from the jinn until evening, and whoever says it in the evening is protected from them until morning.',
    source: 'صحيح ابن حبان 784 عن أبيّ بن كعب، وصحّحه الألباني',
    sourceEn: 'Sahih Ibn Hibban 784, from Ubayy ibn Ka‘b; authenticated by al-Albani',
  },
  // Al-Ikhlas and al-Mu‘awwidhatan, three times.
  76: {
    ar: 'قراءة الإخلاص والمعوذتين حين يمسي وحين يصبح ثلاث مرات تكفي قارئها من كل شيء.',
    en: 'Reciting al-Ikhlas and the two Mu‘awwidhatan three times in the evening and morning suffices the reciter against everything.',
    source: 'سنن أبي داود 5082 وسنن الترمذي 3575 عن عبد الله بن خبيب — حسن صحيح غريب عند الترمذي',
    sourceEn: 'Sunan Abi Dawud 5082 and Sunan al-Tirmidhi 3575, from ‘Abdullah ibn Khubayb; hasan sahih gharib per al-Tirmidhi',
  },
  // Sayyid al-istighfar.
  79: {
    ar: 'من قال سيد الاستغفار نهارًا موقنًا بها فمات قبل أن يمسي فهو من أهل الجنة، ومن قالها ليلًا موقنًا بها فمات قبل أن يصبح فهو من أهل الجنة.',
    en: 'Whoever says Sayyid al-Istighfar by day with certainty and dies before evening is among the people of Paradise; whoever says it at night with certainty and dies before morning is among the people of Paradise.',
    source: 'صحيح البخاري 6306 عن شداد بن أوس',
    sourceEn: 'Sahih al-Bukhari 6306, from Shaddad ibn Aws',
  },
  // Bismillah alladhi la yadurru, three times.
  86: {
    ar: 'من قالها حين يصبح ثلاث مرات لم تصبه فجأة بلاء حتى يمسي، ومن قالها حين يمسي ثلاث مرات لم تصبه فجأة بلاء حتى يصبح.',
    en: 'Whoever says it three times in the morning will not be struck by a sudden calamity until evening; whoever says it three times in the evening will not be struck by a sudden calamity until morning.',
    source: 'سنن أبي داود 5088 وسنن الترمذي 3388 عن عثمان بن عفان — حسن صحيح غريب عند الترمذي',
    sourceEn: 'Sunan Abi Dawud 5088 and Sunan al-Tirmidhi 3388, from ‘Uthman ibn ‘Affan; hasan sahih gharib per al-Tirmidhi',
  },
  // Raditu billahi rabban, three times.
  87: {
    ar: 'من قالها حين يصبح ثلاث مرات وحين يمسي ثلاث مرات كان حقًا على الله أن يرضيه يوم القيامة.',
    en: 'Whoever says it three times in the morning and three times in the evening, Allah has undertaken to satisfy him on the Day of Resurrection.',
    source: 'سنن أبي داود 5072 عن خادم النبي ﷺ — حسن',
    sourceEn: 'Sunan Abi Dawud 5072, from a servant of the Prophet ﷺ; hasan',
  },
  // Subhan Allah wa bihamdihi, 100 times.
  91: {
    ar: 'من قال سبحان الله وبحمده في يوم مائة مرة حُطت خطاياه وإن كانت مثل زبد البحر؛ ومن قالها حين يصبح وحين يمسي مائة مرة لم يأت أحد يوم القيامة بأفضل مما جاء به إلا أحد قال مثل ما قال أو زاد عليه.',
    en: 'Whoever says “Subhan Allah wa bihamdihi” one hundred times in a day, his sins are wiped away even if like the foam of the sea; and whoever says it one hundred times morning and evening, no one will come on the Day of Resurrection with anything better except one who said the same or more.',
    source: 'صحيح البخاري 6405 وصحيح مسلم 2691 و2692 عن أبي هريرة',
    sourceEn: 'Sahih al-Bukhari 6405 and Sahih Muslim 2691 and 2692, from Abu Hurayrah',
  },
  // Tahlil without “yuhyi wa yumit”, ten times.
  92: {
    ar: 'من قالها عشر مرار كان كمن أعتق أربعة أنفس من ولد إسماعيل.',
    en: 'Whoever says it ten times is like one who freed four persons from the descendants of Isma‘il.',
    source: 'صحيح مسلم 2693 عن عمرو بن ميمون',
    sourceEn: 'Sahih Muslim 2693, from ‘Amr ibn Maymun',
  },
  // Tahlil, 100 times in a day.
  93: {
    ar: 'من قالها في يوم مائة مرة كانت له عدل عشر رقاب، وكُتبت له مائة حسنة، ومُحيت عنه مائة سيئة، وكانت له حرزًا من الشيطان يومه ذلك حتى يمسي، ولم يأت أحد بأفضل مما جاء به إلا أحد عمل أكثر من ذلك.',
    en: 'Whoever says it one hundred times in a day, it is equal for him to freeing ten slaves; one hundred good deeds are written for him, one hundred bad deeds are erased, it is a protection from Shaytan that day until evening, and no one comes with anything better except one who did more.',
    source: 'صحيح البخاري 3293 وصحيح مسلم 2691 عن أبي هريرة',
    sourceEn: 'Sahih al-Bukhari 3293 and Sahih Muslim 2691, from Abu Hurayrah',
  },
  // Subhan Allah wa bihamdihi ‘adada khalqihi..., three times.
  94: {
    ar: 'قال النبي ﷺ إنه قال هذه الكلمات الأربع ثلاث مرات، ولو وُزنت بما قالته جويرية منذ اليوم لوزنتهن.',
    en: 'The Prophet ﷺ said he had said these four phrases three times, and if they were weighed against what Juwayriyah had said that day, they would outweigh it.',
    source: 'صحيح مسلم 2726 عن جويرية بنت الحارث',
    sourceEn: 'Sahih Muslim 2726, from Juwayriyah bint al-Harith',
  },
  // A‘udhu bikalimat Allah al-tammat, three times in the evening.
  97: {
    ar: 'من قال حين يمسي ثلاث مرات: أعوذ بكلمات الله التامات من شر ما خلق، لم تضره حُمَة تلك الليلة.',
    en: 'Whoever says in the evening three times, “I seek refuge in Allah’s perfect words from the evil of what He created,” no venomous sting will harm him that night.',
    source: 'سنن الترمذي 3604 ومسند أحمد 7898 عن أبي هريرة — حسن عند الترمذي، وأصله في صحيح مسلم 2709 بلا عدد',
    sourceEn: 'Sunan al-Tirmidhi 3604 and Musnad Ahmad 7898, from Abu Hurayrah; hasan per al-Tirmidhi, with its basis in Sahih Muslim 2709 without the number',
  },
  // Salawat: only the general, agreed virtue is stated. The specific
  // “ten morning and evening” intercession report is disputed, so it is
  // deliberately not claimed here.
  98: {
    ar: 'من صلى على النبي ﷺ واحدة صلى الله عليه بها عشرًا.',
    en: 'Whoever sends one salawat upon the Prophet ﷺ, Allah sends ten upon him for it.',
    source: 'صحيح مسلم 408 عن أبي هريرة، و384 عن عبد الله بن عمرو',
    sourceEn: 'Sahih Muslim 408, from Abu Hurayrah, and 384, from ‘Abdullah ibn ‘Amr',
  },

  // Morning/evening additions (adhkar-extra.js).
  x4: {
    ar: 'من قالها حين يصبح عشر مرات كتب الله له بكل واحدة عشر حسنات، وحط عنه عشر سيئات، ورفعه عشر درجات، وكنّ له كعشر رقاب ومسلحة من أول النهار إلى آخره؛ فإن قالها حين يمسي فمثل ذلك.',
    en: 'Whoever says it ten times in the morning, Allah writes ten good deeds for each one, erases ten bad deeds, raises him ten degrees; they are like freeing ten slaves and a guard from the start of the day to its end. If he says it in the evening, it is the same.',
    source: 'مسند أحمد 23568 عن أبي أيوب الأنصاري — صحّحه شعيب الأرناؤوط والألباني في السلسلة الصحيحة 114',
    sourceEn: 'Musnad Ahmad 23568, from Abu Ayyub al-Ansari; authenticated by Shu‘ayb al-Arna’ut and by al-Albani in al-Silsilah al-Sahihah 114',
  },
  y3: {
    ar: 'من قالها حين يصبح عشر مرات كتب الله له بكل واحدة عشر حسنات، وحط عنه عشر سيئات، ورفعه عشر درجات، وكنّ له كعشر رقاب ومسلحة من أول النهار إلى آخره؛ فإن قالها حين يمسي فمثل ذلك.',
    en: 'Whoever says it ten times in the morning, Allah writes ten good deeds for each one, erases ten bad deeds, raises him ten degrees; they are like freeing ten slaves and a guard from the start of the day to its end. If he says it in the evening, it is the same.',
    source: 'مسند أحمد 23568 عن أبي أيوب الأنصاري — صحّحه شعيب الأرناؤوط والألباني في السلسلة الصحيحة 114',
    sourceEn: 'Musnad Ahmad 23568, from Abu Ayyub al-Ansari; authenticated by Shu‘ayb al-Arna’ut and by al-Albani in al-Silsilah al-Sahihah 114',
  },
  x5: {
    ar: 'من قال سبحان الله مائة مرة قبل طلوع الشمس وقبل غروبها كان أفضل من مائة بدنة.',
    en: 'Whoever says “Subhan Allah” one hundred times before sunrise and before sunset, it is better than one hundred sacrificial camels.',
    source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658',
    sourceEn: 'Al-Nasa’i, al-Sunan al-Kubra 10588, from ‘Abdullah ibn ‘Amr; good chain, hasan per al-Albani in Sahih al-Targhib 658',
  },
  y4: {
    ar: 'من قال سبحان الله مائة مرة قبل طلوع الشمس وقبل غروبها كان أفضل من مائة بدنة.',
    en: 'Whoever says “Subhan Allah” one hundred times before sunrise and before sunset, it is better than one hundred sacrificial camels.',
    source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658',
    sourceEn: 'Al-Nasa’i, al-Sunan al-Kubra 10588, from ‘Abdullah ibn ‘Amr; good chain, hasan per al-Albani in Sahih al-Targhib 658',
  },
  x6: {
    ar: 'من قال الحمد لله مائة مرة قبل طلوع الشمس وقبل غروبها كان أفضل من مائة فرس يُحمل عليها.',
    en: 'Whoever says “Alhamdu lillah” one hundred times before sunrise and before sunset, it is better than one hundred horses equipped for carrying in Allah’s cause.',
    source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658',
    sourceEn: 'Al-Nasa’i, al-Sunan al-Kubra 10588, from ‘Abdullah ibn ‘Amr; good chain, hasan per al-Albani in Sahih al-Targhib 658',
  },
  y5: {
    ar: 'من قال الحمد لله مائة مرة قبل طلوع الشمس وقبل غروبها كان أفضل من مائة فرس يُحمل عليها.',
    en: 'Whoever says “Alhamdu lillah” one hundred times before sunrise and before sunset, it is better than one hundred horses equipped for carrying in Allah’s cause.',
    source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658',
    sourceEn: 'Al-Nasa’i, al-Sunan al-Kubra 10588, from ‘Abdullah ibn ‘Amr; good chain, hasan per al-Albani in Sahih al-Targhib 658',
  },
  x7: {
    ar: 'من قال الله أكبر مائة مرة قبل طلوع الشمس وقبل غروبها كان أفضل من عتق مائة رقبة.',
    en: 'Whoever says “Allahu akbar” one hundred times before sunrise and before sunset, it is better than freeing one hundred slaves.',
    source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658',
    sourceEn: 'Al-Nasa’i, al-Sunan al-Kubra 10588, from ‘Abdullah ibn ‘Amr; good chain, hasan per al-Albani in Sahih al-Targhib 658',
  },
  y6: {
    ar: 'من قال الله أكبر مائة مرة قبل طلوع الشمس وقبل غروبها كان أفضل من عتق مائة رقبة.',
    en: 'Whoever says “Allahu akbar” one hundred times before sunrise and before sunset, it is better than freeing one hundred slaves.',
    source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658',
    sourceEn: 'Al-Nasa’i, al-Sunan al-Kubra 10588, from ‘Abdullah ibn ‘Amr; good chain, hasan per al-Albani in Sahih al-Targhib 658',
  },
  y7: {
    ar: 'من قال لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، مائة مرة قبل طلوع الشمس وقبل غروبها لم يجئ يوم القيامة أحد بعمل أفضل من عمله إلا من قال قوله أو زاد.',
    en: 'Whoever says this tahlil one hundred times before sunrise and before sunset, no one will come on the Day of Resurrection with a deed better than his except one who said the same or more.',
    source: 'النسائي، السنن الكبرى 10588 عن عبد الله بن عمرو — إسناده جيد، حسّنه الألباني في صحيح الترغيب 658',
    sourceEn: 'Al-Nasa’i, al-Sunan al-Kubra 10588, from ‘Abdullah ibn ‘Amr; good chain, hasan per al-Albani in Sahih al-Targhib 658',
  },
  y1: {
    ar: 'من قرأ بالآيتين من آخر سورة البقرة في ليلة كفتاه.',
    en: 'Whoever recites the last two verses of Surah al-Baqarah at night, they will suffice him.',
    source: 'صحيح البخاري 5009 وصحيح مسلم 807 عن أبي مسعود الأنصاري — متفق عليه',
    sourceEn: 'Sahih al-Bukhari 5009 and Sahih Muslim 807, from Abu Mas‘ud al-Ansari; agreed upon',
  },
};
