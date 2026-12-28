import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { LANGUAGES, loadStringBundle } from './i18n.js';
import { applyAppearance, appearanceFromStored } from './lib/appearance.js';
import './index.css';

// Preload only the chosen language's strings (plus en/ar fallbacks)
// before first render, so startup never parses all 15 languages and
// the UI never flashes untranslated keys. The static skeleton in
// index.html covers the brief wait. If the chunk fails, render
// anyway — App retries the load itself.
function storedLang() {
  try {
    const parsed = JSON.parse(localStorage.getItem('al-rushd-v1') ?? 'null');
    return LANGUAGES.some((l) => l.code === parsed?.lang) ? parsed.lang : 'ar';
  } catch {
    return 'ar';
  }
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
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
