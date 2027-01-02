// Share as an image (Ali, 2026-12-30): a Facebook/WhatsApp story
// keeps only the link card and drops the shared text, so the dhikr
// itself never showed. The share button now draws the piece — text,
// source, logo, tagline and rushd.day — into a navy/gold story
// image on the device itself (canvas) and shares that file through
// the native sheet. Where file sharing is unavailable it falls back
// to the previous text share / copy. Nothing is uploaded anywhere;
// generation is local and the user picks the destination.
// This module is lazy-loaded on the first share press, so it never
// weighs on the initial bundle.

import { SHARE_URL, shareBody, shareOrCopy } from './share.js';

export const SHARE_IMAGE_WIDTH = 1080;
export const SHARE_IMAGE_HEIGHT = 1920; // 9:16 story format
const LOGO_URL = '/icons/icon-512.png?v=2';
const INK = '#f4ecd8';
const GOLD = '#d9b45b';
const GOLD_BRIGHT = '#ecca7a';
const MUTED = '#b9c4d6';

/** Wrap `text` to lines no wider than `maxWidth` under `measure`
 *  (a width function for the current font). Words longer than a
 *  line are split by character, so no word is ever dropped. */
export function wrapShareText(text, measure, maxWidth) {
  const lines = [];
  for (const paragraph of String(text ?? '').split(/\n+/)) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let line = '';
    const push = () => { if (line) { lines.push(line); line = ''; } };
    for (let word of words) {
      while (measure(word) > maxWidth && word.length > 1) {
        // Split an over-long word: fill the current line first.
        let take = word.length - 1;
        while (take > 1 && measure((line ? `${line} ` : '') + word.slice(0, take)) > maxWidth) take -= 1;
        line = line ? `${line} ${word.slice(0, take)}` : word.slice(0, take);
        push();
        word = word.slice(take);
      }
      if (!line) line = word;
      else if (measure(`${line} ${word}`) <= maxWidth) line = `${line} ${word}`;
      else { push(); line = word; }
    }
    push();
  }
  return lines;
}

/** Largest font size (down to a readable floor) whose wrapped
 *  lines fit `maxHeight`. `measureForSize(size)` returns the width
 *  function for that size. Every word stays in the result: if even
 *  the floor overflows, the caller grows the canvas instead of
 *  cutting text. */
export function fitShareText(text, measureForSize, { maxWidth, maxHeight, maxSize = 84, minSize = 18 } = {}) {
  let fitted = null;
  for (let size = maxSize; size >= minSize; size -= 2) {
    const lineHeight = Math.round(size * (size >= 32 ? 1.9 : 1.75));
    const lines = wrapShareText(text, measureForSize(size), maxWidth);
    fitted = { fontSize: size, lineHeight, lines, height: lines.length * lineHeight };
    if (fitted.height <= maxHeight) break;
  }
  return fitted;
}

function loadLogo(doc) {
  return new Promise((resolve) => {
    try {
      const img = new doc.defaultView.Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = LOGO_URL;
    } catch {
      resolve(null);
    }
  });
}

/** Draw the story image and return the canvas. Header (logo),
 *  optional gold heading (Figure of the Day name), centred text +
 *  source, footer (tagline + rushd.day). The canvas grows past
 *  9:16 only if a very long text needs it, so the text is never
 *  cut. */
export async function drawShareImage({ heading, text, source, app, dir = 'rtl', doc = globalThis.document } = {}) {
  try {
    await doc.fonts?.load('84px "Amiri Quran"');
    await doc.fonts?.load('700 44px Amiri');
  } catch { /* device serif fallback is fine */ }
  const logo = await loadLogo(doc);

  const W = SHARE_IMAGE_WIDTH;
  const margin = 100;
  const textWidth = W - margin * 2;
  const headerH = logo ? 470 : 190;
  const footerH = 320;
  const sourceText = String(source ?? '').trim();

  const canvas = doc.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontFor = (size) => `${size}px "Amiri Quran", Amiri, "Noto Naskh Arabic", "Traditional Arabic", serif`;
  const measureForSize = (size) => {
    ctx.font = fontFor(size);
    return (s) => ctx.measureText(s).width;
  };

  // Optional heading (Figure of the Day name): bold gold above the
  // summary, shrunk to fit like the text so no name is ever cut.
  const headingText = String(heading ?? '').trim();
  const headingFontFor = (size) => `700 ${size}px Amiri, "Noto Naskh Arabic", "Traditional Arabic", serif`;
  const headingFitted = headingText ? fitShareText(headingText, (size) => {
    ctx.font = headingFontFor(size);
    return (s) => ctx.measureText(s).width;
  }, { maxWidth: textWidth, maxHeight: 300, maxSize: 76, minSize: 30 }) : null;
  const headingH = headingFitted ? headingFitted.height + 40 : 0;

  const fitted = fitShareText(text, measureForSize, {
    maxWidth: textWidth,
    maxHeight: SHARE_IMAGE_HEIGHT - headerH - footerH - headingH - (sourceText ? 170 : 60),
  });
  ctx.font = `34px "Amiri Quran", Amiri, serif`;
  const sourceLines = sourceText ? wrapShareText(sourceText, (s) => ctx.measureText(s).width, textWidth) : [];
  const sourceH = sourceLines.length ? sourceLines.length * 52 + 44 : 0;
  const H = Math.max(SHARE_IMAGE_HEIGHT, headerH + headingH + fitted.height + sourceH + footerH + 60);
  canvas.width = W;
  canvas.height = H;

  // Navy ground with the app's faint diagonal pattern.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b1d33');
  bg.addColorStop(1, '#081426');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(217,180,91,.055)';
  ctx.lineWidth = 2;
  for (let x = -H; x < W + H; x += 92) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + H, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + H, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  // Double gold frame.
  ctx.strokeStyle = 'rgba(217,180,91,.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);
  ctx.strokeStyle = 'rgba(217,180,91,.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, W - 104, H - 104);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (logo) {
    // Rounded, gold-edged card: the logo picture's own navy ground
    // differs slightly from the image ground, so frame it on purpose.
    const size = 340;
    const x = (W - size) / 2;
    if (typeof ctx.roundRect !== 'function') {
      ctx.drawImage(logo, x, 84, size, size);
    } else {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, 84, size, size, 36);
    ctx.clip();
    ctx.drawImage(logo, x, 84, size, size);
    ctx.restore();
    ctx.strokeStyle = 'rgba(217,180,91,.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, 84, size, size, 36);
    ctx.stroke();
    }
  }

  // The piece itself, centred in the space between header/footer.
  const blockH = headingH + fitted.height + sourceH;
  let y = headerH + Math.max(0, (H - headerH - footerH - blockH) / 2);
  ctx.direction = dir === 'ltr' ? 'ltr' : 'rtl';
  if (headingFitted) {
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.font = headingFontFor(headingFitted.fontSize);
    y += headingFitted.lineHeight / 2;
    for (const line of headingFitted.lines) {
      ctx.fillText(line, W / 2, y);
      y += headingFitted.lineHeight;
    }
    y += 40 - headingFitted.lineHeight / 2;
  }
  y += fitted.lineHeight / 2;
  ctx.fillStyle = INK;
  ctx.font = fontFor(fitted.fontSize);
  for (const line of fitted.lines) {
    ctx.fillText(line, W / 2, y);
    y += fitted.lineHeight;
  }
  if (sourceLines.length) {
    y += 44 - fitted.lineHeight / 2 + 26;
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.font = '34px "Amiri Quran", Amiri, serif';
    for (const line of sourceLines) {
      ctx.fillText(line, W / 2, y);
      y += 52;
    }
  }

  // Footer: gold rule, tagline in the interface language, domain.
  const footY = H - footerH + 70;
  ctx.strokeStyle = 'rgba(217,180,91,.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2 - 130, footY); ctx.lineTo(W / 2 + 130, footY); ctx.stroke();
  const appText = String(app ?? '').trim();
  if (appText) {
    let size = 46;
    ctx.font = `700 ${size}px Amiri, "Noto Naskh Arabic", serif`;
    while (size > 26 && ctx.measureText(appText).width > textWidth) {
      size -= 2;
      ctx.font = `700 ${size}px Amiri, "Noto Naskh Arabic", serif`;
    }
    ctx.direction = dir === 'ltr' ? 'ltr' : 'rtl';
    ctx.fillStyle = GOLD;
    ctx.fillText(appText, W / 2, footY + 74);
  }
  ctx.direction = 'ltr';
  ctx.fillStyle = MUTED;
  ctx.font = '700 44px system-ui, "Segoe UI", sans-serif';
  ctx.fillText('rushd.day', W / 2, footY + 152);
  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('no-blob'))), 'image/png');
  });
}

/** Generate the PNG file on-device. Injectable for tests. */
export async function makeShareImageFile({ heading, text, source, app, dir, doc } = {}) {
  const canvas = await drawShareImage({ heading, text, source, app, dir, doc });
  const blob = await canvasToBlob(canvas);
  return new File([blob], 'rushd-share.png', { type: 'image/png' });
}

/**
 * Share the drawn image through the native sheet (WhatsApp,
 * Facebook stories/statuses…), keeping the text + link alongside
 * it. Where file sharing is unavailable — or generation fails —
 * fall back to the previous text share / copy. Closing the sheet
 * ('aborted') never falls through. Returns
 * 'shared' | 'copied' | 'aborted' | 'failed'.
 */
export async function shareImageOrFallback({
  title, heading, text, source, app, dir, nav = globalThis.navigator, doc, makeFile = makeShareImageFile,
} = {}) {
  const body = shareBody({ heading, text, source, app });
  try {
    const file = await makeFile({ heading, text, source, app, dir, doc });
    if (typeof nav?.share !== 'function') throw new Error('no-file-share');
    // Richest first, no url field beside files: some Android
    // Chrome builds reject files+url (see shareAudioVideo).
    for (const payload of [{ title, text: `${body}\n${SHARE_URL}`, files: [file] }, { title, files: [file] }, { files: [file] }]) {
      try {
        if (typeof nav.canShare === 'function' && !nav.canShare(payload)) continue;
        await nav.share(payload);
        return 'shared';
      } catch (e) {
        if (e?.name === 'AbortError') return 'aborted';
      }
    }
    throw new Error('no-file-share');
  } catch (e) {
    if (e?.name === 'AbortError') return 'aborted';
    return shareOrCopy({ title, text: body, nav });
  }
}
