import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  THEMES,
  UI_FONT_SIZES,
  appearanceFromStored,
  appearanceState,
  applyAppearance,
  normalizeTheme,
  normalizeUiFontSize,
} from '../src/lib/appearance.js';

test('navy/gold dark theme is the default identity', () => {
  assert.deepEqual(THEMES, ['dark', 'light']);
  assert.equal(normalizeTheme(undefined), 'dark');
  assert.equal(normalizeTheme(null), 'dark');
  assert.equal(normalizeTheme('system'), 'dark');
  assert.equal(normalizeTheme('LIGHT'), 'dark');
  assert.equal(normalizeTheme('dark'), 'dark');
  assert.equal(normalizeTheme('light'), 'light');
});

test('interface text size defaults to medium and rejects junk', () => {
  assert.deepEqual(UI_FONT_SIZES, ['s', 'm', 'l', 'xl']);
  assert.equal(normalizeUiFontSize(undefined), 'm');
  assert.equal(normalizeUiFontSize('huge'), 'm');
  assert.equal(normalizeUiFontSize(20), 'm');
  for (const size of UI_FONT_SIZES) assert.equal(normalizeUiFontSize(size), size);
});

test('appearance state maps choices to root size and chrome colour', () => {
  assert.deepEqual(appearanceState(undefined, undefined), {
    theme: 'dark', uiFontSize: 'm', colorScheme: 'dark',
    rootFontSize: '100%', themeColor: '#0b1d33',
  });
  assert.deepEqual(appearanceState('light', 'xl'), {
    theme: 'light', uiFontSize: 'xl', colorScheme: 'light',
    rootFontSize: '125%', themeColor: '#f7f1df',
  });
  assert.equal(appearanceState('light', 's').rootFontSize, '93.75%');
  assert.equal(appearanceState('dark', 'l').rootFontSize, '112.5%');
});

test('applyAppearance writes dataset, root style and metas', () => {
  const metas = {
    'meta[name="theme-color"]': { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } },
    'meta[name="color-scheme"]': { attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } },
  };
  const doc = {
    documentElement: { dataset: {}, style: {} },
    querySelector: (selector) => metas[selector] ?? null,
  };
  const state = applyAppearance(doc, 'light', 'l');
  assert.equal(state.theme, 'light');
  assert.equal(doc.documentElement.dataset.theme, 'light');
  assert.equal(doc.documentElement.dataset.uiFont, 'l');
  assert.equal(doc.documentElement.style.colorScheme, 'light');
  assert.equal(doc.documentElement.style.fontSize, '112.5%');
  assert.equal(metas['meta[name="theme-color"]'].attrs.content, '#f7f1df');
  assert.equal(metas['meta[name="color-scheme"]'].attrs.content, 'light');
  // A damaged choice can never leave the identity theme.
  applyAppearance(doc, 'neon', 'giant');
  assert.equal(doc.documentElement.dataset.theme, 'dark');
  assert.equal(doc.documentElement.dataset.uiFont, 'm');
});

test('stored appearance is read defensively', () => {
  assert.equal(appearanceFromStored(null).theme, 'dark');
  assert.equal(appearanceFromStored('{broken').theme, 'dark');
  assert.equal(appearanceFromStored('{"theme":"light","uiFontSize":"xl"}').uiFontSize, 'xl');
  assert.equal(appearanceFromStored('{"theme":"light","uiFontSize":"xl"}').theme, 'light');
  assert.equal(appearanceFromStored('{"theme":42}').theme, 'dark');
});

test('dark ground is all-dark, gold only in symbols (Ali 2027-01-01)', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  const body = css.match(/\nbody\{([\s\S]*?)\n\}/)[1];
  assert.ok(body.includes('background:var(--bg)'), 'solid dark ground');
  assert.ok(!body.includes('217,180,91') && !body.includes('gradient'), 'no gold/olive wash or pattern in dark ground');
  assert.ok(css.includes('html{color-scheme:dark;background:var(--bg)}'));
  assert.ok(css.includes('section.more-page,section.more-group,.grid,.more-grid{background-color:var(--bg);background-image:none;border:none;outline:none;box-shadow:none}'), 'frame/section ground solid dark, no olive gradient or gold frame');
  assert.ok(!css.includes('radial-gradient(1100px'), 'no gold wash in any theme ground');
  assert.ok(css.includes('.tile svg{color:var(--gold)}'), 'tile symbols stay gold');
});

test('gold only in symbols/letters, never squares/edges/grounds (Ali 2027-01-02)', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.ok(!css.includes('--line:rgba(217,180,91'), 'card/tile edges are not gold');
  assert.ok(!css.includes('border-color:var(--gold)'), 'no gold borders');
  assert.ok(!css.includes('border:1px solid var(--gold)'), 'no gold square edges');
  assert.ok(!css.includes('background:linear-gradient(180deg,var(--gold-fill'), 'no gold-filled squares/buttons');
  assert.ok(!css.includes('background:var(--gold-fill)'), 'no gold-filled surfaces');
  assert.ok(css.includes('.tile svg{color:var(--gold)}'), 'symbols stay gold');
  assert.ok(css.includes('.card h2{color:var(--gold)'), 'titles/letters stay gold');
});

test('no gold background anywhere + stale-worker update path (Ali 2027-01-02)', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.ok(!/background:[^;}]*217,180,91/.test(css), 'no gold/olive background wash on any page');
  const main = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
  assert.ok(main.includes("updateViaCache: 'none'"), 'sw.js bypasses HTTP cache');
  assert.ok(main.includes('reg.update()'), 'explicit update check on load/foreground');
  assert.ok(main.includes('controllerchange'), 'reload once when new worker takes control');
  const headers = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
  assert.ok(headers.includes('/index.html\n  Cache-Control: no-cache'), 'shell never HTTP-cached');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('html,body{background:#081426}'), 'critical dark navy ground before CSS');
});

test('main focus never washes page green or frames it gold (Ali 2027-01-02)', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.ok(css.includes('main:focus{outline:none;box-shadow:none;background:var(--bg)}'), 'main focus ground stays dark navy, no frame');
  assert.ok(!/main:focus[^}]*rgba\(53,181,127/.test(css), 'no green wash on whole page at focus');
  assert.ok(!css.includes('outline:2px solid var(--gold)'), 'no gold outline on tap-count');
});
