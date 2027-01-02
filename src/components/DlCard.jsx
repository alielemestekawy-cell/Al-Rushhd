import React, { useCallback, useEffect, useState } from 'react';

/* Offline-audio card on the offline-packs page (Ali, 2027-01-02):
   download the recorded adhkar pack and the meaning-voice pack of
   the interface language, and see/delete every downloaded surah or
   pack with its real size. Lazy chunk, device-only storage. */
export default function AudioDlCard({ d }) {
  const [tr, lang] = d;
  const [entries, setEntries] = useState([]);
  const [busy, setBusy] = useState(''); // '' | 'adhkar' | 'meaning'
  const [progress, setProgress] = useState(null); // { done, total }
  const [error, setError] = useState(false);
  const fmtNum = (n) => Number(n ?? 0).toLocaleString(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang);
  const [fmtBytes, setFmtBytes] = useState(() => (n) => `${n} B`);

  const refresh = useCallback(async () => {
    const m = await import('../lib/audioDl.js').catch(() => null);
    if (!m) return;
    setFmtBytes(() => m.formatBytes);
    setEntries(m.listDownloads());
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const runPack = async (kind) => {
    if (busy) return;
    setBusy(kind); setError(false); setProgress(null);
    try {
      const m = await import('../lib/audioDl.js');
      if (kind === 'adhkar') {
        await m.downloadPack('pack:adhkar', m.adhkarPackUrls(), {
          title: tr('adhkarAudioPack'),
          onProgress: (done, total) => setProgress({ done, total }),
        });
      } else {
        const map = await import('../data/meaning-voice-map.js');
        await m.downloadPack(`pack:meaning:${lang}`, m.meaningPackUrls(lang, map.MEANING_VOICE_MAP), {
          title: tr('meaningAudioPack'),
          onProgress: (done, total) => setProgress({ done, total }),
        });
      }
    } catch { setError(true); }
    setBusy(''); setProgress(null);
    refresh();
  };
  const remove = async (id) => {
    const m = await import('../lib/audioDl.js').catch(() => null);
    if (m) await m.deleteDownload(id).catch(() => {});
    refresh();
  };

  const has = (id) => entries.some((e) => e.id === id);
  const total = entries.reduce((sum, e) => sum + (Number(e.bytes) || 0), 0);
  const packRow = (kind, id, labelKey) => (
    <div className="row offline-actions">
      <button type="button" className="primary" disabled={busy !== '' || has(id)}
        onClick={() => runPack(kind)}>
        {busy === kind
          ? `${tr('offlineDownloading')}${progress ? ` ${fmtNum(progress.done)}/${fmtNum(progress.total)}` : ''}`
          : has(id) ? `✓ ${tr(labelKey)}` : `⬇ ${tr(labelKey)}`}
      </button>
    </div>
  );

  return (
    <article className="card offline-card">
      <h3>{tr('offlineAudio')}</h3>
      <p>{tr('offlineAudioDesc')}</p>
      {error && <p className="notice" role="alert">{tr('offlineFailed')}</p>}
      {packRow('adhkar', 'pack:adhkar', 'adhkarAudioPack')}
      {lang !== 'ar' && packRow('meaning', `pack:meaning:${lang}`, 'meaningAudioPack')}
      {entries.length > 0 && (
        <>
          <p className="notice">{tr('offlineSize')}: <span dir="ltr">{fmtBytes(total)}</span></p>
          <ul className="offline-downloads">
            {entries.map((e) => (
              <li key={e.id} className="row spread">
                <span>{e.title || e.id}{e.subtitle ? ` — ${e.subtitle}` : ''}
                  {' '}<span dir="ltr">({fmtBytes(e.bytes)})</span></span>
                <button type="button" disabled={busy !== ''} onClick={() => remove(e.id)}>
                  {tr('offlineDelete')}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}
