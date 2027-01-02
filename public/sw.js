/*
 * Rushd | رشد — Service Worker
 *
 * الهدف: أن يعمل التطبيق دون إنترنت بعد أول زيارة، خاصة الأذكار وحصن المسلم
 * والسبحة والمواقيت المحسوبة على الجهاز (بياناتها داخل حزمة التطبيق نفسها).
 * Goal: after the first visit the app works offline — especially adhkar,
 * Hisn al-Muslim, tasbih and on-device prayer times (their data ships inside
 * the app bundle, so caching the bundle caches the content).
 *
 * حدود صريحة / Honest limits:
 * - التلاوات والأذان بث صوتي خارجي لا يُخزَّن تلقائيًا؛ ما ينزّله
 *   المستخدم صراحة (سورة/حزمة أذكار/صوت معاني) يبقى في كاش تنزيلات
 *   منفصل لا تمسّه تحديثات التطبيق ويعمل دون إنترنت.
 *   Recitations/adhan stream externally and are never auto-cached;
 *   what the user explicitly downloads (a surah, the adhkar pack,
 *   the meaning-voice pack) lives in a separate downloads cache
 *   that app updates never wipe, and plays offline.
 * - أذان الخلفية في الويب مشروط ببقاء التطبيق مفتوحًا (قيد منصة المتصفح)؛
 *   التنبيه الموثوق عند إغلاق التطبيق يحتاج نسخة Android الأصلية (Capacitor).
 *   Background adhan on the web only works while the app stays open (a
 *   browser platform limit); reliable alerts with the app closed need the
 *   native Android build (Capacitor).
 * - لا تتبع ولا تحليلات هنا: هذا الملف يخزّن ملفات التطبيق على جهاز المستخدم فقط.
 *   No tracking or analytics here: this file only caches app files on-device.
 */

const VERSION = "ar-rushd-v32";
const STATIC_CACHE = `${VERSION}-static`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
// User-downloaded audio (lib/offlineAudio.js): never wiped by updates.
const AUDIO_DOWNLOADS_CACHE = "rushd-audio-downloads-v1";

// أصول أساسية تُخزَّن عند التثبيت / Core assets precached on install
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/manifest.webmanifest?v=3",
  "/privacy/",
  "/favicon.svg?v=2",
  "/fonts/kfgqpc_hafs_v30.ttf",
  "/og-image.png?v=2",
  "/icons/icon-192.png?v=2",
  "/icons/icon-512.png?v=2",
  "/icons/maskable-512.png?v=2",
  "/icons/apple-touch-icon.png?v=2",
  "/audio/adhkar-extra/x2.mp3",
  "/audio/adhkar-extra/x3.mp3",
  "/audio/adhkar-extra/x4.mp3",
  "/audio/adhkar-extra/x5.mp3",
  "/audio/adhkar-extra/x6.mp3",
  "/audio/adhkar-extra/x7.mp3",
  "/audio/adhkar-extra/x8.mp3",
  "/audio/adhkar-extra/y1.mp3",
  "/audio/adhkar-extra/y7.mp3",
];

// أصول البناء ذات البصمة (assets/index-*.js|css) لا تُعرف أسماؤها إلا
// من index.html المبني، فنقرأها منه بدل تخمينها — من غيرها يفتح الهيكل
// دون اتصال ولا يجد التطبيق نفسه.
// Hashed build assets are only discoverable from the built index.html,
// so parse it instead of guessing names — without them the shell opens
// offline but the app itself is missing.
// قطع البناء (بما فيها الكسولة: الحصن والمحتوى ولغات الواجهة) مذكورة
// في asset-manifest.json الذي يولّده البناء؛ نخزّنها عند التثبيت حتى
// يعمل كل قسم دون إنترنت من أول زيارة، رغم أنها لا تُحلَّل إلا عند
// الحاجة. الاستثناء: قطع المحتوى الطويل المترجم (content-<lang>-*.js،
// 14 قطعة بعدة مئات KB لكل منها) لا تُخزَّن مسبقًا — تخزينها كلها عند
// التثبيت ينافس على اتصال الهاتف القطعةَ التي يحتاجها المستخدم فعلًا
// فيقف قسم الأذكار/الحصن على «جارٍ التحميل» (لقطات علي بالبنجالية
// 2026-12-28). قطعة لغة المستخدم تُخزَّن في كاش التشغيل عند أول تحميل
// لها، وحزمة دون اتصال الصريحة في التطبيق ما تزال تشملها كلها.
// Build chunks — including lazy Hisn/content/UI-language chunks — are
// listed in the build's asset-manifest.json; precache them so each
// section works offline from the first visit even though they are
// only parsed when needed. Exception: the localized long-form
// content chunks (content-<lang>-*.js, 14 chunks of several hundred
// KB each) are NOT precached — precaching all of them on install
// competes for the phone's connection with the one chunk the user
// actually needs and leaves Adhkar/Hisn stuck on "loading" (Ali's
// Bengali screenshots, 2026-12-28). The user's language chunk is
// runtime-cached on its first load, and the explicit in-app offline
// pack still includes every one of them.
const LOCALIZED_CONTENT_CHUNK = /\/content-(?:en|ur|bn|ml|hi|fil|fr|es|tr|fa|id|ms|sw|ne)-[^/]+\.js$/i;
function parseManifestAssetUrls(manifest) {
  const urls = new Set();
  for (const entry of Object.values(manifest || {})) {
    if (!entry || typeof entry !== "object") continue;
    if (typeof entry.file === "string") urls.add("/" + entry.file.replace(/^\//, ""));
    for (const css of entry.css || []) urls.add("/" + String(css).replace(/^\//, ""));
  }
  return [...urls].filter((u) => /\.(?:js|css)$/i.test(u) && !LOCALIZED_CONTENT_CHUNK.test(u));
}
function parseAssetUrls(html) {
  const urls = new Set();
  const re = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(String(html || ""))) !== null) {
    try {
      const url = new URL(m[1], self.location.origin);
      if (url.origin !== self.location.origin) continue;
      if (/\.(?:js|css|woff2|png|svg|webmanifest)$/i.test(url.pathname)) urls.add(url.pathname + url.search);
    } catch { /* skip malformed */ }
  }
  return [...urls];
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then(async (cache) => {
        let assetUrls = [];
        try {
          const index = await fetch("/index.html", { cache: "reload" });
          if (index.ok) {
            assetUrls = parseAssetUrls(await index.clone().text());
            await cache.put("/index.html", index.clone());
            await cache.put("/", index.clone());
          }
        } catch { /* precache below still runs */ }
        try {
          const manifest = await fetch("/asset-manifest.json", { cache: "reload" });
          if (manifest.ok) assetUrls = [...new Set([...assetUrls, ...parseManifestAssetUrls(await manifest.json())])];
        } catch { /* shell assets above are still precached */ }
        // كل ملف على حدة حتى لا يُفشل ملف واحد ناقص التثبيت كله
        // Cache individually so one missing file cannot fail the whole install
        const urls = [...new Set([...PRECACHE_URLS, ...assetUrls])];
        await Promise.allSettled(urls.map((url) => cache.add(url)));
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("ar-rushd-") && !key.startsWith(VERSION) && key !== AUDIO_DOWNLOADS_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// امتدادات صوتية لا تُخزَّن أبدًا (بث خارجي + طلبات Range تكسر الكاش)
// Audio extensions are never cached (external streams + Range requests)
const AUDIO_EXT = /\.(mp3|m4a|ogg|opus|wav|aac)(\?|$)/i;

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // صوت منزّل صراحة (أذكار الحصن/صوت المعاني): من كاش التنزيلات
  // أولًا فيعمل دون إنترنت، وإلا الشبكة كالمعتاد. طلبات Range
  // تُقطع من النسخة الكاملة حتى يعمل التقديم/التأخير.
  // Explicitly downloaded audio (Hisn adhkar / meaning voice):
  // downloads cache first so it plays offline, else network as
  // usual. Range requests are sliced from the full copy so seeking
  // keeps working.
  const isDownloadableAudio =
    (url.hostname === "www.hisnmuslim.com" && /^\/audio\/ar\/\d+\.mp3$/.test(url.pathname))
    || (url.origin === self.location.origin
      && /^\/audio\/meaning\/(?:en|ur|bn|ml|hi|fil|fr|es|tr|fa|id|ms|sw|ne)\/(?:\d{1,3}|[xy]\d{1,2})\.mp3$/.test(url.pathname));
  if (isDownloadableAudio) {
    event.respondWith(
      caches.open(AUDIO_DOWNLOADS_CACHE).then(async (cache) => {
        const cached = await cache.match(url.href).catch(() => null)
          || await cache.match(url.pathname).catch(() => null);
        if (!cached) {
          if (url.hostname === "www.hisnmuslim.com") return fetch(request);
          // meaning voice: fall through to cache-on-play below
          const runtime = await caches.open(RUNTIME_CACHE);
          const played = await runtime.match(url.pathname);
          if (played) return played;
          const response = await fetch(url.pathname);
          if (response && response.ok) {
            try { await runtime.put(url.pathname, response.clone()); } catch { /* play anyway */ }
          }
          return response;
        }
        const range = request.headers.get("range");
        if (!range) return cached;
        const buf = await cached.arrayBuffer();
        const m = /bytes=(\d*)-(\d*)/.exec(range);
        if (!m) return new Response(buf, { headers: { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes" } });
        const start = m[1] ? Number(m[1]) : 0;
        const end = m[2] ? Math.min(Number(m[2]), buf.byteLength - 1) : buf.byteLength - 1;
        if (start > end || start >= buf.byteLength) {
          return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${buf.byteLength}` } });
        }
        return new Response(buf.slice(start, end + 1), {
          status: 206,
          headers: {
            "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes",
            "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`,
            "Content-Length": String(end - start + 1),
          },
        });
      })
    );
    return;
  }

  // صوت المعنى المولّد (نفس النطاق): بث عند الضغط وحفظ عند التشغيل
  // لا تحميل مسبق — أول تشغيل يحتاج اتصالًا، وبعده يعمل من الكاش.
  // Generated meaning voice (same origin): stream on tap, cache on
  // play, never precache — first play needs a connection, later
  // plays come from the runtime cache.
  if (url.origin === self.location.origin
    && /^\/audio\/meaning\/(?:en|ur|bn|ml|hi|fil|fr|es|tr|fa|id|ms|sw|ne)\/(?:\d{1,3}|[xy]\d{1,2})\.mp3$/.test(url.pathname)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(url.pathname);
        if (cached) return cached;
        const response = await fetch(url.pathname);
        if (response && response.ok) {
          try { await cache.put(url.pathname, response.clone()); } catch { /* play anyway */ }
        }
        return response;
      })
    );
    return;
  }

  // الصوت الخارجي: اتركه للمتصفح مباشرة، بلا كاش
  // External audio: let the browser handle it directly, no caching
  if (AUDIO_EXT.test(url.pathname) || request.destination === "audio") return;

  // التنقّل بين الصفحات: الشبكة أولًا، وعند انقطاعها النسخة المخزّنة
  // Page navigations: network first, cached copy when offline.
  // هيكل التطبيق (/ و/index.html فقط) لا يُكتب فوقه إلا رد ناجح لهيكل
  // التطبيق نفسه؛ أي صفحة أخرى (مثل /privacy/) تُخزَّن تحت مسارها هي،
  // ورد الخطأ لا يُخزَّن أبدًا — وإلا فتح التطبيق دون اتصال على صفحة
  // الخصوصية أو صفحة خطأ بدل «رشد».
  // The app shell (/ and /index.html only) is overwritten solely by a
  // successful response for the shell itself; any other page (e.g.
  // /privacy/) is cached under its own path, and error responses are
  // never cached — otherwise offline launch would show the privacy or
  // error page instead of Rushd.
  if (request.mode === "navigate") {
    const isShell = url.pathname === "/" || url.pathname === "/index.html";
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response && response.ok) {
            // المسار النهائي بعد أي إعادة توجيه هو ما يُحكم به ويُخزَّن تحته
            // Judge and cache by the final path after any redirect
            let finalPath = url.pathname;
            try { finalPath = new URL(response.url).pathname; } catch { /* keep request path */ }
            const copy = response.clone();
            try {
              const cache = await caches.open(STATIC_CACHE);
              if (finalPath === "/" || finalPath === "/index.html") {
                await cache.put("/index.html", copy.clone());
                await cache.put("/", copy);
              } else if (url.origin === self.location.origin) {
                await cache.put(finalPath, copy);
              }
            } catch { /* caching must never break navigation */ }
          }
          return response;
        })
        .catch(async () => {
          if (!isShell) {
            const page = await caches.match(url.pathname);
            if (page) return page;
          }
          return (await caches.match("/index.html")) || caches.match("/");
        })
    );
    return;
  }

  // أصول نفس النطاق (JS/CSS/بيانات الأذكار والحصن/صور/خطوط):
  // الكاش أولًا لسرعة ودون إنترنت، مع تحديث صامت في الخلفية
  // Same-origin assets (JS/CSS, adhkar & Hisn data, images, fonts):
  // cache first for speed and offline use, silent background refresh
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // واجهات البيانات الخارجية (نص القرآن/البحث/المدن): شبكة فقط،
  // فحزمة القرآن دون اتصال محفوظة في IndexedDB من صفحة «حزم دون اتصال»،
  // وكاش ردود البحث قد يعرض نتائج قديمة.
  // External data APIs (Qur'an text/search/cities): network only — the
  // offline Qur'an pack lives in IndexedDB, and caching search replies
  // could serve stale results.
  if (url.hostname === "api.alquran.cloud" || url.hostname.endsWith("open-meteo.com")) return;

  // ترجمات معاني QuranEnc: الشبكة أولًا حتى تصل أحدث نسخة من المصدر،
  // وعند انقطاعها آخر نسخة محفوظة على الجهاز.
  // QuranEnc meaning translations: network first so the source's
  // latest version is served, cached copy only when offline.
  if (url.hostname === "quranenc.com") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response && response.ok) {
            try {
              const cache = await caches.open(RUNTIME_CACHE);
              await cache.put(request, response.clone());
            } catch { /* serve anyway */ }
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) || Response.error())
    );
    return;
  }

  // أي مورد خارجي آخر: الشبكة مباشرة بلا كاش. لا نخزّن ردودًا
  // خارجية غير موثقة (opaque) حتى لا يبقى محتوى طرف ثالث على
  // الجهاز أو يُقدَّم قديمًا؛ المصادر الخارجية المعروفة معالجة
  // صراحة أعلاه (QuranEnc) أو صوت لا يُخزَّن.
  // Any other cross-origin resource: network directly, no caching.
  // Unverifiable (opaque) third-party responses are never stored, so
  // third-party content cannot persist on-device or be served stale;
  // known external sources are handled explicitly above (QuranEnc)
  // or are audio, which is never cached.
  return;
});

// السماح للصفحة بطلب تفعيل نسخة جديدة فورًا
// Let the page request immediate activation of a new version
self.addEventListener("message", (event) => {
  if (!event.data) return;
  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (event.data.type === "SCHEDULE_NOTIFICATIONS") {
    const events = Array.isArray(event.data.events) ? event.data.events : [];
    event.waitUntil(saveSchedule(events).then(() => armTimers(events)));
  }
});

/*
 * الإشعارات المحلية / Local notifications
 * الصفحة ترسل جدول 7 أيام؛ نحفظه في IndexedDB ونعيد تسليح المؤقتات عند
 * كل استيقاظ (تفعيل، مزامنة دورية حيث يسمح المتصفح). المتصفح قد يقتل
 * الـService Worker عند إغلاق التطبيق تمامًا، فالإشعار المضمون مع
 * الإغلاق الكامل يحتاج تطبيق أندرويد — الواجهة تقول ذلك صراحة.
 * The page sends a 7-day schedule; it is persisted in IndexedDB and
 * timers are re-armed on every wake-up (activation, periodic sync where
 * the browser allows). The browser may still kill this worker when the
 * app is fully closed, so guaranteed closed-app alerts need Android.
 */
const NOTIF_DB = "al-rushd-notifications";
let notifTimers = [];

function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(NOTIF_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function saveSchedule(events) {
  try {
    const db = await idb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(events, "schedule");
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
  } catch { /* timers below still cover this worker's lifetime */ }
}
async function loadSchedule() {
  try {
    const db = await idb();
    return await new Promise((resolve) => {
      const req = db.transaction("kv").objectStore("kv").get("schedule");
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}
function armTimers(events) {
  notifTimers.forEach(clearTimeout);
  notifTimers = [];
  const now = Date.now();
  for (const e of events) {
    const delay = e.at - now;
    if (delay <= 0 || delay > 7 * 24 * 3600000) continue;
    notifTimers.push(setTimeout(() => {
      // Same tag as the page timer: delivery de-duplicates by replacement.
      self.registration.showNotification(e.title, {
        body: e.body,
        tag: e.key,
        icon: "/icons/icon-192.png?v=2",
        badge: "/icons/icon-192.png?v=2",
        dir: "auto",
        data: { url: e.url || "/" },
      }).catch(() => {});
    }, delay));
  }
}
self.addEventListener("activate", (event) => {
  event.waitUntil(loadSchedule().then(armTimers));
});
self.addEventListener("periodicsync", (event) => {
  if (event.tag === "al-rushd-notifications") {
    event.waitUntil(loadSchedule().then(armTimers));
  }
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
