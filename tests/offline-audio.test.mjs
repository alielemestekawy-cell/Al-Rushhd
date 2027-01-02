// Offline audio downloads (Ali, 2027-01-02): only documented
// sources, device-only cache that updates never wipe, pack resume,
// delete with sizes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AUDIO_CACHE, isDownloadableAudioUrl, adhkarPackUrls, meaningPackUrls,
  downloadAudio, downloadPack, deleteDownload, listDownloads,
  totalDownloadBytes, isDownloaded, formatBytes,
} from '../src/lib/audioDl.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

function fakeEnv() {
  const store = new Map();
  const cache = {
    match: async (url) => store.get(String(url))?.clone() ?? undefined,
    put: async (url, res) => { store.set(String(url), res); },
    delete: async (url) => store.delete(String(url)),
  };
  const cachesImpl = { open: async (name) => { assert.equal(name, AUDIO_CACHE); return cache; } };
  const data = new Map();
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  };
  const fetchImpl = async (url) => new Response(new Uint8Array(2048), {
    headers: { 'Content-Type': 'audio/mpeg', 'Content-Length': '2048' },
  });
  return { store, cachesImpl, storage, fetchImpl };
}

test('only documented audio sources are downloadable', () => {
  assert.ok(isDownloadableAudioUrl('https://cdn.mp3quran.net/audio/x/r1/001.mp3'));
  assert.ok(isDownloadableAudioUrl('https://www.hisnmuslim.com/audio/ar/12.mp3'));
  assert.ok(isDownloadableAudioUrl('/audio/meaning/ur/12.mp3'));
  assert.ok(!isDownloadableAudioUrl('https://files.zadapps.info/lecture.mp3')); // lectures: streaming only
  assert.ok(!isDownloadableAudioUrl('https://evil.example/x.mp3'));
  assert.ok(!isDownloadableAudioUrl('https://cdn.mp3quran.net.evil.example/x.mp3'));
  assert.equal(adhkarPackUrls().length, 267);
  assert.deepEqual(
    meaningPackUrls('ur', { ur: { 1: '1', 2: '1', 3: 'x2', 4: 'bad!' } }),
    ['/audio/meaning/ur/1.mp3', '/audio/meaning/ur/x2.mp3'],
  );
});

test('surah download stores file + meta with size, delete removes both', async () => {
  const env = fakeEnv();
  const url = 'https://cdn.mp3quran.net/audio/x/r1/036.mp3';
  const entry = await downloadAudio(url, { title: '36. يس', subtitle: 'قارئ', ...env });
  assert.equal(entry.bytes, 2048);
  assert.ok(await isDownloaded(url, env));
  assert.equal(listDownloads(env.storage).length, 1);
  assert.equal(totalDownloadBytes(env.storage), 2048);
  await deleteDownload(url, env);
  assert.ok(!(await isDownloaded(url, env)));
  assert.equal(listDownloads(env.storage).length, 0);
});

test('pack download skips already-downloaded files and records total', async () => {
  const env = fakeEnv();
  let fetches = 0;
  const counting = async (url) => { fetches += 1; return env.fetchImpl(url); };
  const urls = adhkarPackUrls().slice(0, 5);
  const first = await downloadPack('pack:adhkar', urls, { title: 'pack', ...env, fetchImpl: counting });
  assert.equal(first.bytes, 5 * 2048);
  assert.equal(fetches, 5);
  await downloadPack('pack:adhkar', urls, { title: 'pack', ...env, fetchImpl: counting });
  assert.equal(fetches, 5); // resume: nothing re-fetched
  await deleteDownload('pack:adhkar', env);
  assert.equal(env.store.size, 0);
});

test('downloads cache is exempt from service-worker update cleanup', () => {
  const sw = read('public/sw.js');
  assert.ok(sw.includes('rushd-audio-downloads-v1'));
  assert.ok(sw.includes('key !== AUDIO_DOWNLOADS_CACHE'));
  assert.ok(!AUDIO_CACHE.startsWith('ar-rushd-'));
  assert.equal(formatBytes(2048), '2.0 KB');
});
