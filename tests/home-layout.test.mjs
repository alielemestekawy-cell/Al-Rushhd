import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HOME_CARD_KEYS,
  homeCardOpen,
  isHeaderCompact,
  normalizeHomeOpen,
  toggleHomeCard,
} from '../src/lib/homeLayout.js';

test('calm defaults: goal open, wisdom/person closed, ramadan by season', () => {
  assert.equal(homeCardOpen({}, 'goal', true), true);
  assert.equal(homeCardOpen({}, 'wisdom', false), false);
  assert.equal(homeCardOpen({}, 'person', false), false);
  assert.equal(homeCardOpen({}, 'ramadan', false), false); // outside Ramadan
  assert.equal(homeCardOpen({}, 'ramadan', true), true); // inside Ramadan
});

test('a saved choice wins over the default in both directions', () => {
  assert.equal(homeCardOpen({ wisdom: true }, 'wisdom', false), true);
  assert.equal(homeCardOpen({ goal: false }, 'goal', true), false);
  assert.equal(homeCardOpen({ ramadan: false }, 'ramadan', true), false);
});

test('toggling flips the effective state and keeps other choices', () => {
  const once = toggleHomeCard({ goal: false }, 'wisdom', false);
  assert.deepEqual(once, { goal: false, wisdom: true });
  assert.deepEqual(toggleHomeCard(once, 'wisdom', false), { goal: false, wisdom: false });
  assert.deepEqual(toggleHomeCard({}, 'goal', true), { goal: false });
});

test('damaged or foreign store values are dropped, never trusted', () => {
  assert.deepEqual(normalizeHomeOpen(null), {});
  assert.deepEqual(normalizeHomeOpen('wisdom'), {});
  assert.deepEqual(normalizeHomeOpen(['wisdom']), {});
  assert.deepEqual(
    normalizeHomeOpen({ wisdom: 'yes', person: 1, goal: true, evil: true }),
    { goal: true },
  );
  assert.deepEqual(HOME_CARD_KEYS, ['goal', 'ramadan', 'wisdom', 'person']);
});

test('header is compact only after an explicit first open', () => {
  assert.equal(isHeaderCompact(true), true);
  assert.equal(isHeaderCompact(false), false);
  assert.equal(isHeaderCompact(undefined), false); // existing users: full once
  assert.equal(isHeaderCompact('true'), false);
});
