// Bundle the licensed adhan recordings into the generated Android
// project as raw resources, so the selected voice can be the actual
// prayer-notification sound (channel sound) with the app closed.
//
// No audio is committed to the repository. At Android build time this
// script downloads each recording from its documented source (the
// same URLs the web app streams) into
// android/app/src/main/res/raw/<resource>.<ext>. Every recording is
// Creative Commons licensed for redistribution (CC0 / CC BY — see
// src/components/AdhanSection.jsx for attribution, source and licence
// links shown in the app). Famous-muezzin recordings without express
// permission are deliberately absent.
//
// The web build must be made with
// VITE_RUSHD_ANDROID_ADHAN_SOUNDS=1 (the Android workflow does this)
// so App.jsx knows the raw resources exist and may reference them;
// a build without this step never points a notification channel at a
// missing sound.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ADHAN_SOUND_FILES = [
  {
    resource: 'adhan_aaqib_azeez',
    file: 'adhan_aaqib_azeez.mp3',
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/7d/The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
    license: 'CC0 1.0',
    attribution: 'Aaqib Azeez; uploaded by Atcovi (Wikimedia Commons)',
  },
  {
    resource: 'adhan_prophets_mosque',
    file: 'adhan_prophets_mosque.ogg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/33937_ejaz215_call-to-prayer-from-the-prophet-s-mo.ogg',
    license: 'CC BY 3.0',
    attribution: 'ejaz215 (Freesound), via Wikimedia Commons',
  },
  {
    resource: 'adhan_adam_synagda',
    file: 'adhan_adam_synagda.ogg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/b/b0/Beautiful_adhan.ogg',
    license: 'CC0 1.0',
    attribution: 'Adam-synagda (Wikimedia Commons)',
  },
  {
    resource: 'adhan_galata_istanbul',
    file: 'adhan_galata_istanbul.mp3',
    url: 'https://cdn.freesound.org/previews/705/705292_2409224-lq.mp3',
    license: 'CC BY 4.0',
    attribution: 'RTB45 (Freesound)',
  },
];

/** Reject anything that is not really the expected audio container. */
export function looksLikeAudio(bytes, file) {
  if (!bytes || bytes.length < 100000) return false;
  const head = Buffer.from(bytes.subarray(0, 4)).toString('latin1');
  if (file.endsWith('.ogg')) return head === 'OggS';
  if (file.endsWith('.mp3')) {
    return head.startsWith('ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  }
  return false;
}

async function download(entry, fetchImpl) {
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetchImpl(entry.url, {
        headers: { 'User-Agent': 'Rushd-Android-build (open-source Islamic companion)' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!looksLikeAudio(bytes, entry.file)) {
        throw new Error(`downloaded ${bytes.length} bytes that are not valid ${entry.file} audio`);
      }
      return bytes;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`${entry.file}: could not download licensed recording from ${entry.url}: ${lastError?.message ?? lastError}`);
}

export async function installAdhanSounds({ root, fetchImpl = fetch, log = console.log } = {}) {
  const rawDir = join(root, 'android/app/src/main/res/raw');
  await mkdir(rawDir, { recursive: true });
  for (const entry of ADHAN_SOUND_FILES) {
    const bytes = await download(entry, fetchImpl);
    await writeFile(join(rawDir, entry.file), bytes);
    log(`adhan sound ${entry.file} (${entry.license}; ${entry.attribution}) — ${bytes.length} bytes`);
  }
  return rawDir;
}

const isMain = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  installAdhanSounds({ root }).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
