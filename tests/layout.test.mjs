// Tablet + landscape two-column layout (UI/UX P1-4). No browser in
// the work environment, so these guards pin the responsive contract
// in source: the wide breakpoint, the home split, two-column card
// lists with full-width controls, a centred readable Mushaf, and
// the short-landscape height reclaim. Visual acceptance is on
// Ali's phone/tablet after upload.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const wide = css.slice(css.indexOf('Tablet + landscape two-column layout'));

test('wide layout starts at tablet width or short landscape, never on phones upright', () => {
  assert.ok(wide.includes(
    '@media (min-width:820px), (min-width:720px) and (orientation:landscape) and (max-height:620px)'));
  assert.ok(wide.includes('.app{max-width:1180px'));
  // Onboarding stays one calm centred card even on wide screens.
  assert.ok(wide.includes('.app.onboarding{max-width:760px}'));
});

test('home splits into sticky prayer column beside the secondary cards', () => {
  assert.ok(app.includes('className="home-layout"'));
  assert.ok(app.includes('className="home-secondary"'));
  assert.ok(wide.includes('.home-layout{display:grid;grid-template-columns:minmax(320px,5fr) minmax(0,7fr)'));
  assert.ok(wide.includes('.home-layout .prayer-card{position:sticky;top:16px;margin:0}'));
  // Prayer hero still comes before the secondary sections in DOM order.
  assert.ok(app.indexOf('home-layout') < app.indexOf('prayer-card'));
  assert.ok(app.indexOf('prayer-card') < app.indexOf('home-secondary'));
});

test('card lists flow in two columns while controls span both', () => {
  for (const page of ['adhkar-page', 'hisn-page', 'greats-page', 'library-page', 'trust-page']) {
    assert.ok(app.includes(`className="${page}"`), `App.jsx missing ${page}`);
    assert.ok(wide.includes(`.${page}`), `CSS missing ${page}`);
  }
  assert.ok(wide.includes('grid-template-columns:1fr 1fr'));
  assert.ok(wide.includes('.adhkar-page>*,.hisn-page>*,.greats-page>*,.library-page>*,.trust-page>*{grid-column:1/-1'));
  assert.ok(wide.includes('.adhkar-page>.card.dhikr'));
  assert.ok(wide.includes('.more-page{display:grid;grid-template-columns:1fr 1fr'));
  assert.ok(wide.includes('.more-search-card{grid-column:1/-1}'));
});

test('reading and form screens stay one centred readable column', () => {
  assert.ok(app.includes('className="quran-page"'));
  assert.ok(wide.includes('.quran-page{max-width:860px;margin:0 auto}'));
  assert.ok(wide.includes('main>.card{max-width:920px;margin-inline:auto}'));
  // Mushaf tools spread out instead of stretching the page text.
  assert.ok(wide.includes('.mushaf-toolbar{grid-template-columns:repeat(6,1fr)}'));
});

test('short landscape reclaims height without shrinking touch targets', () => {
  const short = wide.slice(wide.indexOf('@media (orientation:landscape) and (max-height:620px){'));
  assert.ok(short.includes('.topbar h1{font-size:2rem'));
  assert.ok(short.includes('.tasbihbtn{width:150px;height:150px'));
  const small = [...wide.matchAll(/min-height:(\d+(?:\.\d+)?)px/g)]
    .map((match) => Number(match[1]))
    .filter((value) => value > 0 && value < 44);
  assert.deepEqual(small, []);
});
