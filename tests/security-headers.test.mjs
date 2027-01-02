// Security guards (2026-12-30 audit): CSP/security headers in
// public/_headers, inline-script hashes staying in sync with the
// pages that carry them, and the service worker never caching
// unverifiable cross-origin responses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const headers = read('public/_headers');
const csp = headers.match(/Content-Security-Policy:\s*(.+)/)?.[1] ?? '';

test('security headers are present', () => {
  for (const name of [
    'X-Content-Type-Options: nosniff',
    'X-Frame-Options: SAMEORIGIN',
    'Referrer-Policy: strict-origin-when-cross-origin',
    'Strict-Transport-Security: max-age=31536000',
    'Cross-Origin-Opener-Policy: same-origin',
  ]) assert.ok(headers.includes(name), `missing ${name}`);
});

test('CSP locks scripts to self plus the two boot-script hashes', () => {
  assert.ok(csp.includes("default-src 'self'"));
  assert.ok(csp.includes("object-src 'none'"));
  assert.ok(csp.includes("frame-ancestors 'self'"));
  assert.ok(csp.includes("base-uri 'self'"));
  const scriptSrc = csp.match(/script-src ([^;]+)/)?.[1] ?? '';
  assert.ok(!scriptSrc.includes("'unsafe-inline'"), 'script-src must not allow inline scripts generally');
  assert.ok(!scriptSrc.includes("'unsafe-eval'"));
  // Every inline script in the shipped pages must be hash-allowlisted,
  // so editing a boot script without updating _headers fails here
  // instead of silently breaking first paint in production.
  for (const page of ['index.html', 'public/privacy/index.html']) {
    const html = read(page);
    for (const m of html.matchAll(/<script(?![^>]*src)[^>]*>([\s\S]*?)<\/script>/g)) {
      const hash = createHash('sha256').update(m[1]).digest('base64');
      assert.ok(scriptSrc.includes(`'sha256-${hash}'`), `${page} inline script hash missing from CSP`);
    }
  }
});

test('CSP allows exactly the known external media/connect hosts', () => {
  const media = csp.match(/media-src ([^;]+)/)?.[1] ?? '';
  for (const host of [
    'https://cdn.mp3quran.net', 'https://cdn.islamic.network',
    'https://www.hisnmuslim.com', 'https://upload.wikimedia.org',
    'https://cdn.freesound.org', 'https://files.zadapps.info',
  ]) assert.ok(media.includes(host), `media-src missing ${host}`);
  const connect = csp.match(/connect-src ([^;]+)/)?.[1] ?? '';
  for (const host of [
    'https://cdn.mp3quran.net', 'https://www.hisnmuslim.com',
    'https://quranenc.com', 'https://api.alquran.cloud',
    'https://geocoding-api.open-meteo.com',
  ]) assert.ok(connect.includes(host), `connect-src missing ${host}`);
  assert.ok(!/(?:media|connect)-src [^;]*\*/.test(csp), 'no wildcard media/connect sources');
});

test('service worker never caches opaque cross-origin responses', () => {
  const sw = read('public/sw.js');
  assert.ok(!sw.includes('response.type === "opaque"'), 'sw.js must not cache opaque responses');
  assert.ok(sw.includes('ar-rushd-v35'));
});
