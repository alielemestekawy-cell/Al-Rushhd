import React from 'react';
import './AdhanSection.css';

// Adhan catalogue with source and licence for every recording.
//
// Strict licensing rule (Ali, 2026-12-29): only recordings whose
// source page expressly permits redistribution/streaming are listed.
// Aladhan/Islamic Network credits famous muezzins (Mishary Rashid
// Alafasy, Ahmad al-Nafees, Hafiz Mustafa Özcan, Mansour al-Zahrani),
// but its terms retain the reciters' copyrights and grant no express
// permission, so none of those recordings — including the old
// unidentified stream — is used here. Where a field recording
// does not name its muezzin, the card says so instead of inventing a
// name. This module is lazy-loaded so the catalogue metadata never
// weighs down the first screen.
const CATALOG = [
  {
    id: 'aaqib-azeez',
    titleKey: 'adhanVoiceAaqib',
    duration: '1:27',
    attribution: 'Aaqib Azeez; uploaded by Atcovi',
    license: 'CC0 1.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    id: 'prophets-mosque',
    titleKey: 'adhanVoiceProphetsMosque',
    duration: '3:07',
    attribution: 'ejaz215 (Freesound), via Wikimedia Commons',
    license: 'CC BY 3.0',
    unnamed: true,
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
  {
    id: 'adam-synagda',
    titleKey: 'adhanVoiceAdam',
    duration: '2:34',
    attribution: 'Adam-synagda',
    license: 'CC0 1.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  {
    id: 'galata-istanbul',
    titleKey: 'adhanVoiceGalata',
    duration: '4:20',
    attribution: 'RTB45 (Freesound)',
    license: 'CC BY 4.0',
    unnamed: true,
    sourceUrl: 'https://freesound.org/people/RTB45/sounds/705292',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    id: 'mecca',
    titleKey: 'adhanVoiceMecca',
    duration: '3:17',
    attribution: 'Seyfula Islam, via Wikimedia Commons; audio extracted from the video and re-encoded to MP3, otherwise unmodified',
    license: 'CC BY 3.0',
    unnamed: true,
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
  {
    id: 'malmo',
    titleKey: 'adhanVoiceMalmoFajr',
    duration: '4:08',
    attribution: 'Islamic Center Malmö (Besim Azemi), via Wikimedia Commons; audio extracted from the video and re-encoded to MP3, otherwise unmodified',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Eid_al-Fitr_Fajr_azan_at_Malm%C3%B6_Mosque_-_19_August_2012.webm',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
  {
    id: 'marrakech',
    titleKey: 'adhanVoiceMarrakech',
    duration: '3:06',
    attribution: 'Redalemage (Freesound)',
    license: 'CC0 1.0',
    unnamed: true,
    sourceUrl: 'https://freesound.org/people/Redalemage/sounds/583206/',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
];

export default function AdhanSection({
  tr,
  enabled,
  onEnabledChange,
  selectedId,
  onSelect,
  previewId,
  onPreview,
  previewError,
  onOpenNotifications,
}) {
  return (
    <section className="adhan-page">
      <h2>{tr('adhanSection')}</h2>
      <p className="notice">{tr('adhanHint')}</p>
      <p className="notice adhan-limit" role="note">{tr('adhanFamousLimit')}</p>
      <label className="row adhan-enable">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onEnabledChange(event.target.checked)}
        />
        {tr('adhan')}
      </label>
      <h3>{tr('adhanChoose')}</h3>
      <div className="adhan-list" role="radiogroup" aria-label={tr('adhanChoose')}>
        {CATALOG.map((voice) => {
          const selected = voice.id === selectedId;
          const previewing = voice.id === previewId;
          return (
            <article key={voice.id} className={`card adhan-card${selected ? ' selected' : ''}`}>
              <div className="row spread adhan-card-head">
                <h4>{tr(voice.titleKey)}</h4>
                <span className="adhan-duration" dir="ltr">{voice.duration}</span>
              </div>
              {voice.unnamed && <p className="notice">{tr('adhanUnnamedMuezzin')}</p>}
              <p className="adhan-attribution" dir="auto">
                {voice.attribution} · {voice.license}
              </p>
              <p className="adhan-links">
                <a href={voice.sourceUrl} target="_blank" rel="noreferrer">
                  {tr('sourceLabel')}
                </a>
                {' · '}
                <a href={voice.licenseUrl} target="_blank" rel="noreferrer">
                  {tr('adhanLicense')}
                </a>
              </p>
              <div className="row adhan-actions">
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={selected ? 'primary' : ''}
                  onClick={() => onSelect(voice.id)}
                >
                  {selected ? `✓ ${tr('adhanSelected')}` : tr('adhanChooseVoice')}
                </button>
                <button
                  type="button"
                  aria-pressed={previewing}
                  onClick={() => onPreview(voice.id)}
                >
                  {previewing ? tr('stop') : tr('listen')}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {previewError && <p className="notice" role="alert">{tr('adhanPreviewError')}</p>}
      <article className="card adhan-notification-card">
        <h3>{tr('adhanNotificationVoice')}</h3>
        <p>{tr('adhanNotificationNote')}</p>
        <button type="button" className="primary" onClick={onOpenNotifications}>
          {tr('adhanOpenNotifications')}
        </button>
      </article>
    </section>
  );
}
