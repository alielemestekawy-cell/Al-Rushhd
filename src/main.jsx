import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { LANGUAGES, loadStringBundle } from './i18n.js';
import { applyAppearance, appearanceFromStored } from './lib/appearance.js';
import { detectLanguage } from './lib/onboarding.js';
import './index.css';

// Preload only the chosen language's strings (plus en/ar fallbacks)
// before first render, so startup never parses all 15 languages and
// the UI never flashes untranslated keys. The static skeleton in
// index.html covers the brief wait. If the chunk fails, render
// anyway — App retries the load itself.
function storedLang() {
  try {
    const parsed = JSON.parse(localStorage.getItem('al-rushd-v1') ?? 'null');
    if (LANGUAGES.some((l) => l.code === parsed?.lang)) return parsed.lang;
  } catch { /* fall through to device language */ }
  // New install: preload the device language so first-run setup
  // opens in the user's own language, not Arabic by default.
  return detectLanguage(
    navigator.languages ?? [navigator.language],
    LANGUAGES.map((l) => l.code),
  );
}

// Apply the saved appearance (light mode / interface text size)
// before the first render so a light-mode user never flashes the
// navy identity theme; the inline script in index.html covers the
// static skeleton even earlier. Dark navy/gold stays the default.
try {
  const saved = appearanceFromStored(localStorage.getItem('al-rushd-v1'));
  applyAppearance(document, saved.theme, saved.uiFontSize);
} catch { /* identity theme stays */ }

loadStringBundle(storedLang())
  .catch(() => ({}))
  .then((initialStrings) => {
    createRoot(document.getElementById('root')).render(
      <React.StrictMode>
        <App initialStrings={initialStrings} />
      </React.StrictMode>,
    );
  });
if ('serviceWorker' in navigator) {
  // Ali 2027-01-02: his phone kept serving the old olive/gold ground
  // from a stale worker — registration alone only checks for updates
  // on navigation, and an installed PWA resumed from memory may not
  // navigate for days. Bypass the HTTP cache for sw.js, check on
  // load and whenever the app returns to the foreground, and reload
  // once when a new worker takes control so new grounds apply now.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    window.location.reload();
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') reg.update().catch(() => {});
        });
      })
      .catch(() => {});
  });
}
