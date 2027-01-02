// Share a recitation as a short video (Ali, 2027-01-02): Facebook
// and WhatsApp stories/posts do not play a bare shared audio file,
// so the share button builds a 30-second vertical video on the
// device itself — the Rushd story image (logo, surah, reciter,
// tagline, rushd.day) as the background with the recitation audio
// over it — and hands that file to the native share sheet, where
// the user picks Facebook story/post, WhatsApp status, or any
// other app. Nothing is uploaded anywhere by Rushd; the clip is
// fetched from the same MP3Quran file the library already streams
// (range request, only the bytes the clip needs), decoded and
// recorded locally with canvas + MediaRecorder. MP4 is preferred
// where the device encoder offers it (Facebook accepts it
// everywhere); otherwise WebM, which some destinations may refuse
// — then the file is downloaded so the user can post it manually,
// and the image/text share remains the final fallback.
// Lazy-loaded on first press, like the share-image module.

import { drawShareImage } from './shareImage.js';
import { SHARE_URL, shareBody } from './share.js';

export const AUDIO_SHARE_SECONDS = 30;
export const AUDIO_SHARE_WIDTH = 720;
export const AUDIO_SHARE_HEIGHT = 1280;
const MAX_CLIP_BYTES = 2_500_000;

const MIME_CANDIDATES = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a.40.2',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

/** First recording format this device actually supports, MP4
 *  first because Facebook stories/posts accept it everywhere. */
export function pickVideoMimeType(isTypeSupported) {
  if (typeof isTypeSupported !== 'function') return '';
  return MIME_CANDIDATES.find((type) => {
    try { return isTypeSupported(type); } catch { return false; }
  }) ?? '';
}

export function videoFileName(mimeType) {
  return String(mimeType).includes('mp4') ? 'rushd-recitation.mp4' : 'rushd-recitation.webm';
}

/** Plain container type, no codecs parameter: Android Chrome's
 *  canShare() rejects files typed 'video/mp4;codecs=...' (the exact
 *  type MediaRecorder reports), which silently turned Ali's share
 *  press into a download on 2027-01-02. */
export function plainVideoMime(mimeType) {
  return String(mimeType ?? '').includes('mp4') ? 'video/mp4' : 'video/webm';
}

/** Byte range that should cover `seconds` of audio starting near
 *  `startAt`, estimated from the whole file when its size and
 *  duration are known. Always capped, so a share press never
 *  downloads a whole long surah. */
export function clipByteRange({ startAt = 0, duration = 0, totalBytes = 0, seconds = AUDIO_SHARE_SECONDS } = {}) {
  const start = Math.max(0, Number(startAt) || 0);
  const total = Math.max(0, Number(totalBytes) || 0);
  const dur = Math.max(0, Number(duration) || 0);
  let startByte = 0;
  if (start > 0 && total > 0 && dur > 0) {
    startByte = Math.min(Math.floor((total * start) / dur), Math.max(total - 1, 0));
  }
  const endByte = total > 0
    ? Math.min(startByte + MAX_CLIP_BYTES - 1, total - 1)
    : startByte + MAX_CLIP_BYTES - 1;
  void seconds;
  return { startByte, endByte };
}

/** Offset of the first plausible MP3 frame in `bytes`, so a range
 *  that begins mid-file can still be decoded. -1 when none. */
export function findMp3FrameOffset(bytes) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes ?? []);
  for (let i = 0; i + 3 < view.length; i += 1) {
    if (view[i] !== 0xff || (view[i + 1] & 0xe0) !== 0xe0) continue;
    const version = (view[i + 1] >> 3) & 0x03;
    const layer = (view[i + 1] >> 1) & 0x03;
    const bitrate = (view[i + 2] >> 4) & 0x0f;
    const sampleRate = (view[i + 2] >> 2) & 0x03;
    if (version === 1 || layer === 0 || bitrate === 0 || bitrate === 15 || sampleRate === 3) continue;
    return i;
  }
  return -1;
}

async function readLimited(response, limit) {
  if (!response.body?.getReader) {
    const buf = await response.arrayBuffer();
    return buf.byteLength > limit ? buf.slice(0, limit) : buf;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  try {
    while (received < limit) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
    }
  } finally {
    try { await reader.cancel(); } catch { /* already closed */ }
  }
  const out = new Uint8Array(Math.min(received, limit));
  let at = 0;
  for (const chunk of chunks) {
    const take = Math.min(chunk.byteLength, out.length - at);
    out.set(chunk.subarray(0, take), at);
    at += take;
    if (at >= out.length) break;
  }
  return out.buffer;
}

async function fetchRange(fetchFn, url, startByte, endByte) {
  const response = await fetchFn(url, {
    headers: { Range: `bytes=${startByte}-${endByte}` },
    credentials: 'omit',
  });
  if (!response.ok && response.status !== 206) throw new Error(`audio-fetch-${response.status}`);
  const total = Number(response.headers?.get?.('content-range')?.split('/')?.[1]) || 0;
  const buffer = await readLimited(response, endByte - startByte + 1);
  return { buffer, totalBytes: total, ranged: response.status === 206 };
}

/** Fetch + decode the clip. Tries the range near `startAt` first,
 *  then the start of the surah; throws only if both fail (offline,
 *  CORS refused, undecodable), leaving the caller to fall back. */
export async function fetchClipBuffer({
  audioUrl, startAt = 0, duration = 0, seconds = AUDIO_SHARE_SECONDS,
  fetchFn = globalThis.fetch, AudioContextCtor = globalThis.AudioContext || globalThis.webkitAudioContext,
} = {}) {
  if (!audioUrl || typeof fetchFn !== 'function' || typeof AudioContextCtor !== 'function') {
    throw new Error('audio-share-unavailable');
  }
  const ctx = new AudioContextCtor();
  const attempts = [];
  let totalBytes = 0;
  if (startAt > 0 && duration > 0) {
    try {
      const probe = await fetchRange(fetchFn, audioUrl, 0, 0);
      totalBytes = probe.totalBytes;
    } catch { /* fall through to the start-of-surah attempt */ }
    if (totalBytes > 0) attempts.push(clipByteRange({ startAt, duration, totalBytes, seconds }));
  }
  attempts.push(clipByteRange({ startAt: 0, seconds }));

  let lastError = null;
  for (const range of attempts) {
    try {
      const { buffer } = await fetchRange(fetchFn, audioUrl, range.startByte, range.endByte);
      let bytes = new Uint8Array(buffer);
      if (range.startByte > 0) {
        const offset = findMp3FrameOffset(bytes);
        if (offset < 0) throw new Error('no-mp3-frame');
        bytes = bytes.subarray(offset);
      }
      const decoded = await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
      if (!decoded || decoded.duration < 3) throw new Error('clip-too-short');
      return { ctx, buffer: decoded, playSeconds: Math.min(seconds, decoded.duration) };
    } catch (e) {
      lastError = e;
    }
  }
  try { await ctx.close(); } catch { /* nothing to close */ }
  throw lastError ?? new Error('audio-clip-failed');
}

function drawFrame(ctx, bg, progress, level, elapsed) {
  const W = AUDIO_SHARE_WIDTH;
  const H = AUDIO_SHARE_HEIGHT;
  // Cover-fit the story image (1080×1920, or taller for long text).
  const scale = Math.max(W / bg.width, H / bg.height);
  const dw = bg.width * scale;
  const dh = bg.height * scale;
  ctx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);

  // Gold equalizer bars breathing with the recitation level.
  const bars = 28;
  const barW = 12;
  const gap = (W - 160 - bars * barW) / (bars - 1);
  const baseY = H - 210;
  ctx.fillStyle = 'rgba(217,180,91,.9)';
  for (let i = 0; i < bars; i += 1) {
    const wave = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 2.4 + i * 0.55));
    const h = 14 + wave * (30 + level * 130);
    const x = 80 + i * (barW + gap);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, baseY - h, barW, h, 6);
    else ctx.rect(x, baseY - h, barW, h);
    ctx.fill();
  }
  // Progress line.
  ctx.fillStyle = 'rgba(244,236,216,.25)';
  ctx.fillRect(80, H - 150, W - 160, 6);
  ctx.fillStyle = '#d9b45b';
  ctx.fillRect(80, H - 150, (W - 160) * Math.min(Math.max(progress, 0), 1), 6);
}

/** Record the clip over the Rushd story image, in real time (the
 *  honest cost of on-device encoding with no server and no heavy
 *  encoder download). `onProgress(remainingSeconds)` ticks down. */
export async function makeRecitationVideoFile({
  heading, text, source, app, dir, audioUrl, startAt = 0, duration = 0,
  seconds = AUDIO_SHARE_SECONDS, onProgress, doc = globalThis.document,
  fetchFn, AudioContextCtor, MediaRecorderCtor = globalThis.MediaRecorder,
} = {}) {
  if (typeof MediaRecorderCtor !== 'function' || !doc?.createElement) {
    throw new Error('audio-share-unavailable');
  }
  const mimeType = pickVideoMimeType(MediaRecorderCtor.isTypeSupported?.bind(MediaRecorderCtor));
  const [{ ctx, buffer, playSeconds }, bg] = await Promise.all([
    fetchClipBuffer({ audioUrl, startAt, duration, seconds, fetchFn, AudioContextCtor }),
    drawShareImage({ heading, text, source, app, dir, doc }),
  ]);

  const canvas = doc.createElement('canvas');
  canvas.width = AUDIO_SHARE_WIDTH;
  canvas.height = AUDIO_SHARE_HEIGHT;
  const g = canvas.getContext('2d');
  drawFrame(g, bg, 0, 0, 0);
  if (typeof canvas.captureStream !== 'function' || typeof ctx.createMediaStreamDestination !== 'function') {
    try { await ctx.close(); } catch { /* ignore */ }
    throw new Error('audio-share-unavailable');
  }

  const destination = ctx.createMediaStreamDestination();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  const sourceNode = ctx.createBufferSource();
  sourceNode.buffer = buffer;
  sourceNode.connect(analyser);
  analyser.connect(destination);

  const stream = new MediaStream([
    ...canvas.captureStream(30).getVideoTracks(),
    ...destination.stream.getAudioTracks(),
  ]);
  const recorder = new MediaRecorderCtor(stream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 2_500_000,
    audioBitsPerSecond: 128_000,
  });
  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
  const stopped = new Promise((resolve) => { recorder.onstop = resolve; });

  const levels = new Uint8Array(analyser.frequencyBinCount);
  const startedAt = performance.now();
  let raf = 0;
  const tick = () => {
    const elapsed = (performance.now() - startedAt) / 1000;
    analyser.getByteFrequencyData(levels);
    const level = Math.min(1, (levels.reduce((a, b) => a + b, 0) / levels.length) / 110);
    drawFrame(g, bg, elapsed / playSeconds, level, elapsed);
    onProgress?.(Math.max(0, Math.ceil(playSeconds - elapsed)));
    if (elapsed < playSeconds) raf = requestAnimationFrame(tick);
  };

  try {
    await ctx.resume();
    recorder.start(1000);
    sourceNode.start(0, 0, playSeconds);
    tick();
    await new Promise((resolve) => {
      sourceNode.onended = resolve;
      setTimeout(resolve, (playSeconds + 2) * 1000);
    });
    cancelAnimationFrame(raf);
    drawFrame(g, bg, 1, 0, playSeconds);
    if (recorder.state !== 'inactive') recorder.stop();
    await stopped;
  } finally {
    cancelAnimationFrame(raf);
    stream.getTracks().forEach((track) => track.stop());
    try { await ctx.close(); } catch { /* ignore */ }
  }
  const type = plainVideoMime(recorder.mimeType || mimeType || 'video/webm');
  const blob = new Blob(chunks, { type });
  if (!blob.size) throw new Error('empty-video');
  return new File([blob], videoFileName(type), { type });
}

/** Hand a prepared video file to the native share sheet, where the
 *  user picks Facebook story/post, WhatsApp status, etc. Returns
 *  'shared' | 'aborted' | 'downloaded' | 'failed'. Payloads are
 *  tried richest-first because some Android Chrome builds reject
 *  files+url (and codec-typed files) while accepting files+text or
 *  files alone — that rejection silently downloaded the video
 *  instead of opening the share sheet (Ali, 2027-01-02). Download
 *  is only the last resort, and the caller tells the user plainly;
 *  closing the sheet never downloads anything. */
export async function shareVideoFile(file, {
  title, heading, text, source, app, nav = globalThis.navigator, doc = globalThis.document,
} = {}) {
  const body = `${shareBody({ heading, text, source, app })}\n${SHARE_URL}`;
  const plain = plainVideoMime(file?.type);
  const shareFile = file && file.type !== plain && typeof File === 'function'
    ? new File([file], file.name || videoFileName(plain), { type: plain })
    : file;
  const payloads = [
    { title, text: body, files: [shareFile] },
    { title, files: [shareFile] },
    { files: [shareFile] },
  ];
  if (typeof nav?.share === 'function') {
    for (const payload of payloads) {
      try {
        if (typeof nav.canShare === 'function' && !nav.canShare(payload)) continue;
        await nav.share(payload);
        return 'shared';
      } catch (e) {
        if (e?.name === 'AbortError') return 'aborted';
        // Try the next, simpler payload before any download.
      }
    }
  }
  try {
    const url = URL.createObjectURL(shareFile);
    const a = doc.createElement('a');
    a.href = url;
    a.download = shareFile.name || videoFileName(plain);
    doc.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
