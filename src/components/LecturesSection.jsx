// Sermons & lectures (خطب ومحاضرات) — lazy section, one sub-section
// per sheikh, each added only with written permission. Now: Sheikh
// Abdulaziz ibn Baz alone (foundation permission, 2026-12-30: source
// named, content kept whole). Labels live here in all 15 languages so
// the initial bundle and the UI-string parity stay untouched; lecture
// titles are Arabic originals and the section discloses that.
import React, { useMemo, useState } from 'react';
import './LecturesSection.css';
import rawIndex from '../data/binbaz-lectures.js';
import * as lecturesLib from '../lib/lectures.js';

const LABELS = {
  ar: { title: 'خطب ومحاضرات', sheikh: 'الشيخ عبد العزيز بن باز', source: 'المصدر: موقع الإمام ابن باز binbaz.org.sa — يُنقل بإذن المؤسسة بشرط ذكر المصدر والحفاظ على المحتوى كاملًا دون تصرف أو اجتزاء.', arabicOnly: 'المحاضرات بالعربية، وتُبث كاملة من المصدر الرسمي.', original: 'الصفحة الأصلية', all: 'الكل', more: 'عرض المزيد', search: 'ابحث بعنوان المحاضرة' },
  en: { title: 'Sermons & Lectures', sheikh: 'Sheikh Abdulaziz ibn Baz', source: 'Source: Imam Ibn Baz website binbaz.org.sa — shared with the foundation’s permission, with the source named and the content kept complete, without alteration or excerpting.', arabicOnly: 'The lectures are in Arabic and stream complete from the official source.', original: 'Original page', all: 'All', more: 'Show more', search: 'Search by lecture title' },
  ur: { title: 'خطبات و محاضرات', sheikh: 'شیخ عبد العزیز بن باز', source: 'ماخذ: امام ابن باز کی ویب سائٹ binbaz.org.sa — فاؤنڈیشن کی اجازت سے، ماخذ کے ذکر اور مواد کو مکمل رکھنے کی شرط کے ساتھ، بغیر کسی تبدیلی یا اقتباس کے۔', arabicOnly: 'محاضرات عربی میں ہیں اور سرکاری ماخذ سے مکمل نشر ہوتے ہیں۔', original: 'اصل صفحہ', all: 'سب', more: 'مزید دکھائیں', search: 'محاضرے کے عنوان سے تلاش کریں' },
  bn: { title: 'খুতবা ও বক্তৃতা', sheikh: 'শায়খ আবদুল আজিজ ইবনে বায', source: 'উৎস: ইমাম ইবনে বাযের ওয়েবসাইট binbaz.org.sa — ফাউন্ডেশনের অনুমতিতে, উৎস উল্লেখ করে এবং বিষয়বস্তু সম্পূর্ণ রেখে, কোনো পরিবর্তন বা খণ্ডাংশ ছাড়া।', arabicOnly: 'বক্তৃতাগুলো আরবিতে এবং অফিসিয়াল উৎস থেকে সম্পূর্ণ সম্প্রচারিত হয়।', original: 'মূল পৃষ্ঠা', all: 'সব', more: 'আরও দেখুন', search: 'বক্তৃতার শিরোনাম দিয়ে খুঁজুন' },
  ml: { title: 'ഖുത്ബകളും പ്രഭാഷണങ്ങളും', sheikh: 'ശൈഖ് അബ്ദുൽ അസീസ് ഇബ്നു ബാസ്', source: 'ഉറവിടം: ഇമാം ഇബ്നു ബാസിന്റെ വെബ്സൈറ്റ് binbaz.org.sa — ഫൗണ്ടേഷന്റെ അനുമതിയോടെ, ഉറവിടം പറഞ്ഞും ഉള്ളടക്കം പൂർണ്ണമായി സൂക്ഷിച്ചും, മാറ്റമോ വെട്ടിച്ചുരുക്കലോ ഇല്ലാതെ.', arabicOnly: 'പ്രഭാഷണങ്ങൾ അറബിയിലാണ്, ഔദ്യോഗിക ഉറവിടത്തിൽ നിന്ന് പൂർണ്ണമായി സ്ട്രീം ചെയ്യുന്നു.', original: 'യഥാർത്ഥ പേജ്', all: 'എല്ലാം', more: 'കൂടുതൽ കാണിക്കുക', search: 'പ്രഭാഷണ തലക്കെട്ട് കൊണ്ട് തിരയുക' },
  hi: { title: 'खुतबे और व्याख्यान', sheikh: 'शेख अब्दुल अज़ीज़ इब्न बाज़', source: 'स्रोत: इमाम इब्न बाज़ की वेबसाइट binbaz.org.sa — फ़ाउंडेशन की अनुमति से, स्रोत का उल्लेख करते हुए और सामग्री को पूरा रखते हुए, बिना बदलाव या अंश के।', arabicOnly: 'व्याख्यान अरबी में हैं और आधिकारिक स्रोत से पूरे प्रसारित होते हैं।', original: 'मूल पृष्ठ', all: 'सभी', more: 'और दिखाएँ', search: 'व्याख्यान के शीर्षक से खोजें' },
  fil: { title: 'Mga Sermon at Panayam', sheikh: 'Sheikh Abdulaziz ibn Baz', source: 'Pinagmulan: website ni Imam Ibn Baz binbaz.org.sa — ibinahagi nang may pahintulot ng foundation, binabanggit ang pinagmulan at buo ang nilalaman, walang pagbabago o pagputol.', arabicOnly: 'Ang mga panayam ay nasa Arabic at buong ini-stream mula sa opisyal na pinagmulan.', original: 'Orihinal na pahina', all: 'Lahat', more: 'Magpakita pa', search: 'Maghanap ayon sa pamagat ng panayam' },
  fr: { title: 'Sermons et conférences', sheikh: 'Cheikh Abdulaziz ibn Baz', source: 'Source : site de l’imam Ibn Baz binbaz.org.sa — partagé avec l’autorisation de la fondation, source citée et contenu gardé entier, sans modification ni extrait.', arabicOnly: 'Les conférences sont en arabe et diffusées en entier depuis la source officielle.', original: 'Page originale', all: 'Tout', more: 'Afficher plus', search: 'Rechercher par titre de conférence' },
  es: { title: 'Sermones y conferencias', sheikh: 'Jeque Abdulaziz ibn Baz', source: 'Fuente: sitio web del imam Ibn Baz binbaz.org.sa — compartido con permiso de la fundación, citando la fuente y manteniendo el contenido completo, sin cambios ni extractos.', arabicOnly: 'Las conferencias están en árabe y se transmiten completas desde la fuente oficial.', original: 'Página original', all: 'Todo', more: 'Mostrar más', search: 'Buscar por título de la conferencia' },
  tr: { title: 'Hutbeler ve Dersler', sheikh: 'Şeyh Abdülaziz bin Baz', source: 'Kaynak: İmam İbn Baz’ın sitesi binbaz.org.sa — vakfın izniyle, kaynak belirtilerek ve içerik eksiksiz korunarak, değişiklik veya alıntı olmadan paylaşılır.', arabicOnly: 'Dersler Arapçadır ve resmî kaynaktan eksiksiz yayınlanır.', original: 'Özgün sayfa', all: 'Tümü', more: 'Daha fazla göster', search: 'Ders başlığına göre ara' },
  fa: { title: 'خطبه‌ها و سخنرانی‌ها', sheikh: 'شیخ عبدالعزیز بن باز', source: 'منبع: وب‌سایت امام ابن باز binbaz.org.sa — با اجازهٔ بنیاد، با ذکر منبع و حفظ کامل محتوا، بدون تغییر یا گزیده‌سازی.', arabicOnly: 'سخنرانی‌ها به عربی هستند و به‌طور کامل از منبع رسمی پخش می‌شوند.', original: 'صفحهٔ اصلی', all: 'همه', more: 'نمایش بیشتر', search: 'جستجو بر اساس عنوان سخنرانی' },
  id: { title: 'Khutbah & Ceramah', sheikh: 'Syekh Abdulaziz bin Baz', source: 'Sumber: situs Imam Ibnu Baz binbaz.org.sa — dibagikan dengan izin yayasan, dengan menyebut sumber dan menjaga isi tetap utuh, tanpa perubahan atau potongan.', arabicOnly: 'Ceramah berbahasa Arab dan disiarkan utuh dari sumber resmi.', original: 'Halaman asli', all: 'Semua', more: 'Tampilkan lagi', search: 'Cari berdasarkan judul ceramah' },
  ms: { title: 'Khutbah & Kuliah', sheikh: 'Syeikh Abdulaziz bin Baz', source: 'Sumber: laman web Imam Ibnu Baz binbaz.org.sa — dikongsi dengan izin yayasan, dengan menyebut sumber dan mengekalkan kandungan sepenuhnya, tanpa perubahan atau petikan.', arabicOnly: 'Kuliah dalam bahasa Arab dan disiarkan sepenuhnya dari sumber rasmi.', original: 'Halaman asal', all: 'Semua', more: 'Tunjuk lagi', search: 'Cari mengikut tajuk kuliah' },
  sw: { title: 'Hotuba na Mhadhara', sheikh: 'Sheikh Abdulaziz ibn Baz', source: 'Chanzo: tovuti ya Imam Ibn Baz binbaz.org.sa — imeshirikiwa kwa ruhusa ya wakfu, chanzo kikitajwa na maudhui yakiwa kamili, bila kubadilisha au kukata.', arabicOnly: 'Mhadhara ni kwa Kiarabu na hurushwa kamili kutoka chanzo rasmi.', original: 'Ukurasa wa asili', all: 'Zote', more: 'Onyesha zaidi', search: 'Tafuta kwa kichwa cha mhadhara' },
  ne: { title: 'खुत्बा र व्याख्यानहरू', sheikh: 'शेख अब्दुल अजीज इब्न बाज', source: 'स्रोत: इमाम इब्न बाजको वेबसाइट binbaz.org.sa — फाउन्डेसनको अनुमतिमा, स्रोत उल्लेख गर्दै र सामग्री पूरा राख्दै, परिवर्तन वा अंश बिना।', arabicOnly: 'व्याख्यानहरू अरबीमा छन् र आधिकारिक स्रोतबाट पूरा प्रसारण हुन्छन्।', original: 'मूल पृष्ठ', all: 'सबै', more: 'थप देखाउनुहोस्', search: 'व्याख्यानको शीर्षकले खोज्नुहोस्' },
};

const SERIES = lecturesLib.normalizeLectures(rawIndex);
const PAGE_SIZE = 60;

export default function LecturesSection({ lang, tr, fmtNum, nowId, paused, onPlay, onToggle }) {
  const L = LABELS[lang] ?? LABELS.en;
  const [query, setQuery] = useState('');
  const [seriesId, setSeriesId] = useState(0); // 0 = all series
  const [shown, setShown] = useState(PAGE_SIZE);
  const results = useMemo(() => {
    const pool = seriesId ? SERIES.filter((s) => s.id === seriesId) : SERIES;
    return lecturesLib.searchLectures(pool, query);
  }, [query, seriesId]);
  const total = SERIES.reduce((n, s) => n + s.items.length, 0);
  return (
    <section className="lectures-page">
      <h2>{L.title}</h2>
      <div className="card">
        <h3>{L.sheikh} ({fmtNum(lang, total)})</h3>
        <p className="notice">{L.source}</p>
        <p className="notice">{L.arabicOnly}</p>
        <input type="search" value={query} placeholder={L.search} aria-label={L.search}
          onChange={(e) => { setQuery(e.target.value); setShown(PAGE_SIZE); }} />
        <div className="segmented lectures-series" role="group" aria-label={L.title}>
          <button type="button" className={seriesId === 0 ? 'active' : ''} aria-pressed={seriesId === 0}
            onClick={() => { setSeriesId(0); setShown(PAGE_SIZE); }}>{L.all}</button>
          {SERIES.map((s) => (
            <button key={s.id} type="button" className={seriesId === s.id ? 'active' : ''}
              aria-pressed={seriesId === s.id} lang="ar" dir="rtl"
              onClick={() => { setSeriesId(s.id); setShown(PAGE_SIZE); }}>
              {s.title} ({fmtNum(lang, s.items.length)})
            </button>
          ))}
        </div>
        {results.length === 0 && <p className="notice">{tr('noResults')}</p>}
        {results.slice(0, shown).map((item) => {
          const isNow = nowId === item.id;
          return (
            <div key={item.id} className="row spread reminderrow lecture-row">
              <button type="button" className="listitem grow lecture-play"
                aria-label={`${isNow && !paused ? tr('pause') : tr('listen')}: ${item.title}`}
                onClick={() => (isNow ? onToggle() : onPlay(item, results))}>
                <span aria-hidden="true">{isNow && !paused ? '❚❚' : '▶'}</span>{' '}
                <span lang="ar" dir="rtl">{item.title}</span>
                <small className="lecture-meta" lang="ar" dir="rtl">
                  {item.seriesTitle} · {lecturesLib.LECTURE_SOURCE_NAME} {lecturesLib.LECTURE_SOURCE_HOST}
                </small>
              </button>
              <a href={item.page} target="_blank" rel="noreferrer" aria-label={`${L.original}: ${item.title}`}>
                {L.original} ↗
              </a>
            </div>
          );
        })}
        {shown < results.length && (
          <button type="button" className="primary" onClick={() => setShown((n) => n + PAGE_SIZE)}>
            {L.more} ({fmtNum(lang, results.length - shown)})
          </button>
        )}
      </div>
    </section>
  );
}
