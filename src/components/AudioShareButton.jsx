import React, { useEffect, useRef, useState } from 'react';

/* Share one recitation as a 30-second vertical video: the Rushd
   story image as background with the audio over it, so it plays
   in a Facebook story/post or WhatsApp status (a bare audio file
   does not). First press prepares the video on the device (real
   time, with a countdown); second press shares it, so the share
   gesture is fresh. If video generation is impossible here, it
   falls back to the story-image share. Ali, 2027-01-02. */
const ShareIcon = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v13M7 8l5-5 5 5M5 13v8h14v-8" />
  </svg>
);

/* Download this surah for offline listening (Ali, 2027-01-02):
   same lazy chunk as sharing, file stays on the device only. */
function DownloadButton({ tr, fmtNum, url, title, subtitle }) {
  const [state, setState] = useState('checking');
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    let alive = true;
    import('../lib/audioDl.js').then((m) => m.isDownloaded(url))
      .then((yes) => { if (alive) setState(yes ? 'done' : 'idle'); })
      .catch(() => { if (alive) setState('idle'); });
    return () => { alive = false; };
  }, [url]);
  const download = async () => {
    if (state === 'busy') return;
    setState('busy'); setPercent(0);
    try {
      const m = await import('../lib/audioDl.js');
      await m.downloadAudio(url, { title, subtitle, onProgress: (r, t) => {
        if (t > 0) setPercent(Math.min(100, Math.floor((r / t) * 100)));
      } });
      setState('done');
    } catch { setState('error'); }
  };
  const remove = async () => {
    try {
      const m = await import('../lib/audioDl.js');
      await m.deleteDownload(url);
      setState('idle');
    } catch { setState('error'); }
  };
  if (state === 'done') {
    return (
      <span className="row">
        <span className="offline-status">✓ {tr('downloadedAudio')}</span>
        <button type="button" onClick={remove} aria-label={tr('offlineDelete')}>×</button>
      </span>
    );
  }
  return (
    <span className="row">
      <button type="button" onClick={download} disabled={state === 'busy' || state === 'checking'}>
        {state === 'busy' ? `${tr('offlineDownloading')} ${fmtNum(percent)}%` : `⬇ ${tr('downloadAudio')}`}
      </button>
      {state === 'error' && <span className="notice" role="alert">{tr('offlineFailed')}</span>}
    </span>
  );
}

export default function AudioShareButton({ d }) {
  const [tr, lang, compact, heading, text, audioUrl, startAt, duration] = d;
  const title = tr('shareRecitation');
  const source = tr('audioLibrary');
  const dir = ['ar', 'ur', 'fa'].includes(lang) ? 'rtl' : 'ltr';
  const fmtNum = (n) => Number(n ?? 0).toLocaleString(lang === 'ar' ? 'ar-SA-u-nu-latn' : lang);
  const [phase, setPhase] = useState('idle'); // idle | preparing | ready
  const [remaining, setRemaining] = useState(30);
  const [note, setNote] = useState('');
  const fileRef = useRef(null);
  const app = tr('tagline');
  const onPress = async () => {
    if (phase === 'preparing') return;
    setNote('');
    try {
      const m = await import('../lib/shareAudioVideo.js');
      if (phase === 'ready' && fileRef.current) {
        const result = await m.shareVideoFile(fileRef.current, { title, heading, text, source, app });
        if (result === 'shared' || result === 'aborted') { setPhase('idle'); fileRef.current = null; }
        else if (result === 'downloaded') { setNote(tr('shareVideoDownloaded')); setPhase('idle'); fileRef.current = null; }
        else setNote(tr('error'));
        return;
      }
      setPhase('preparing');
      setRemaining(m.AUDIO_SHARE_SECONDS);
      fileRef.current = await m.makeRecitationVideoFile({
        heading, text, source, app, dir, audioUrl,
        startAt, duration,
        onProgress: setRemaining,
      });
      setPhase('ready');
    } catch {
      setPhase('idle');
      fileRef.current = null;
      try {
        const m = await import('../lib/shareImage.js');
        const result = await m.shareImageOrFallback({ title, heading, text, source, app, dir });
        if (result === 'copied') setNote(tr('copied'));
        else if (result === 'failed') setNote(tr('error'));
      } catch { setNote(tr('error')); }
    }
  };
  const label = phase === 'preparing'
    ? tr('preparingShareVideo').replace('{seconds}', fmtNum(remaining))
    : phase === 'ready' ? `✓ ${tr('shareRecitation')}` : tr('shareRecitation');
  if (compact) {
    return (
      <>
        <button type="button" aria-label={label} title={label}
          disabled={phase === 'preparing'} onClick={onPress}>
          <ShareIcon size={20} />
        </button>
        {(phase !== 'idle' || note) && (
          <span className="mini-player-error" role="status">{note || label}</span>
        )}
      </>
    );
  }
  return (
    <>
      <button type="button" className="adhkar-voice-btn share-btn"
        aria-label={label} disabled={phase === 'preparing'} onClick={onPress}>
        <ShareIcon size={16} /> {label}
      </button>
      {note && <span className="notice" style={{ flexBasis: '100%' }} role="status">{note}</span>}
      <DownloadButton tr={tr} fmtNum={fmtNum} url={audioUrl} title={heading} subtitle={text} />
    </>
  );
}
