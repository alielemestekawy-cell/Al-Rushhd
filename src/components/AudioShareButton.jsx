import React, { useRef, useState } from 'react';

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
        else if (result === 'downloaded') setNote(fileRef.current.name);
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
      {note && <span className="notice" role="status">{note}</span>}
    </>
  );
}
