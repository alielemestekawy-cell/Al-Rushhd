import React, { useState } from 'react';

// Ibtihalat catalogue with source and licence for every recording.
//
// Strict licensing rule (Ali, 2026-12-29): only recordings whose
// source page expressly permits redistribution/streaming are listed.
// Famous ibtihalat (Naqshbandi, Tobar, Fashni, Omran and others) were
// deliberately excluded: no express permission to publish or stream
// them here was found, and a recording being widely circulated is not
// a licence. The search found one clearly licensed devotional vocal
// recording, so the section states that limit explicitly instead of
// filling itself with unlicensed material. A famous recording is
// added only with documented permission. This module is lazy-loaded
// so the catalogue never weighs down the first screen.
export const IBTIHALAT_CATALOG = [
  {
    id: 'alhamdulillah-jawad-syed',
    titleKey: 'ibtihalatAlhamdulillah',
    duration: '3:10',
    attribution: 'Jawad Syed (SyedsLife)',
    license: 'CC BY 3.0',
    // Wikimedia's Ogg transcode of the licensed FLAC; no content change.
    streamUrl: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/90/Jawad_Syed_-_Alhamdulilah_%28Vocal_Only_Nasheed%29.flac/Jawad_Syed_-_Alhamdulilah_%28Vocal_Only_Nasheed%29.flac.ogg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Jawad_Syed_-_Alhamdulilah_(Vocal_Only_Nasheed).flac',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
];

export default function IbtihalatSection({ tr }) {
  const [errorId, setErrorId] = useState(null);
  return (
    <section className="adhan-page">
      <h2>{tr('ibtihalatSection')}</h2>
      <p className="notice">{tr('ibtihalatHint')}</p>
      <p className="notice adhan-limit" role="note">{tr('ibtihalatLimit')}</p>
      <div className="adhan-list">
        {IBTIHALAT_CATALOG.map((item) => (
          <article key={item.id} className="card adhan-card">
            <div className="row spread adhan-card-head">
              <h3>{tr(item.titleKey)}</h3>
              <span className="adhan-duration" dir="ltr">{item.duration}</span>
            </div>
            <p className="adhan-attribution" dir="auto">
              {item.attribution} · {item.license}
            </p>
            <audio
              className="ibtihalat-audio"
              controls
              preload="none"
              src={item.streamUrl}
              aria-label={tr(item.titleKey)}
              onPlay={() => setErrorId(null)}
              onError={() => setErrorId(item.id)}
            />
            {errorId === item.id && <p className="notice" role="alert">{tr('ibtihalatError')}</p>}
            <p className="notice">{tr('ibtihalatStreamNote')}</p>
            <p className="adhan-links">
              <a href={item.sourceUrl} target="_blank" rel="noreferrer">
                {tr('sourceLabel')}
              </a>
              {' · '}
              <a href={item.licenseUrl} target="_blank" rel="noreferrer">
                {tr('adhanLicense')}
              </a>
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
