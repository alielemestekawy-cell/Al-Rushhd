/*
 * Ar-Rushd | الرشد — Service Worker
 *
 * الهدف: أن يعمل التطبيق دون إنترنت بعد أول زيارة، خاصة الأذكار وحصن المسلم
 * والسبحة والمواقيت المحسوبة على الجهاز (بياناتها داخل حزمة التطبيق نفسها).
 * Goal: after the first visit the app works offline — especially adhkar,
 * Hisn al-Muslim, tasbih and on-device prayer times (their data ships inside
 * the app bundle, so caching the bundle caches the content).
 *
 * حدود صريحة / Honest limits:
 * - التلاوات والأذان بث صوتي خارجي: لا تُخزَّن في الكاش ولا تعمل دون إنترنت.
 *   Qur'an recitations and adhan are external audio streams: they are NOT
 *   cached and do not work offline.
 * - أذان الخلفية في الويب مشروط ببقاء التطبيق مفتوحًا (قيد منصة المتصفح)؛
 *   التنبيه الموثوق عند إغلاق التطبيق يحتاج نسخة Android الأصلية (Capacitor).
 *   Background adhan on the web only works while the app stays open (a
 *   browser platform limit); reliable alerts with the app closed need the
 *   native Android build (Capacitor).
 * - لا تتبع ولا تحليلات هنا: هذا الملف يخزّن ملفات التطبيق على جهاز المستخدم فقط.
 *   No tracking or analytics here: this file only caches app files on-device.
 */

const VERSION = "ar-rushd-v1";
const STATIC_CACHE = `${VERSION}-static`;
const RUNTIME_CACHE = `${VERSION}-runtime`;

// أصول أساسية تُخزَّن عند التثبيت / Core assets precached on install
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/privacy.html",
  "/og-image.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      // كل ملف على حدة حتى لا يُفشل ملف واحد ناقص التثبيت كله
      // Cache individually so one missing file cannot fail the whole install
      .then((cache) =>
        Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)))
      )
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
            .filter((key) => key.startsWith("ar-rushd-") && !key.startsWith(VERSION))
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

  // الصوت الخارجي: اتركه للمتصفح مباشرة، بلا كاش
  // External audio: let the browser handle it directly, no caching
  if (AUDIO_EXT.test(url.pathname) || request.destination === "audio") return;

  // التنقّل بين الصفحات: الشبكة أولًا، وعند انقطاعها النسخة المخزّنة
  // Page navigations: network first, cached shell when offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(STATIC_CACHE).then((cache) => cache.put("/index.html", copy));
          return response;
        })
        .catch(() =>
          caches.match("/index.html").then((cached) => cached || caches.match("/"))
        )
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

  // موارد خارجية غير صوتية (خطوط مثلًا): كاش مع تحديث في الخلفية،
  // وتجاهل الردود المعتمة غير القابلة للتحقق من سلامتها جزئيًا
  // Non-audio cross-origin resources (e.g. fonts): stale-while-revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && (response.ok || response.type === "opaque")) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});

// السماح للصفحة بطلب تفعيل نسخة جديدة فورًا
// Let the page request immediate activation of a new version
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});
