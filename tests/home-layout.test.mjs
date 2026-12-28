import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HOME_CARD_KEYS,
  HOME_CUSTOM_KEYS,
  defaultHomeCards,
  homeCardOpen,
  isDefaultHomeCards,
  isHeaderCompact,
  moveHomeCard,
  normalizeHomeCards,
  normalizeHomeOpen,
  toggleHomeCard,
  toggleHomeCardVisibility,
  visibleHomeCards,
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


test('customization default is the existing calm-home order, all shown', () => {
  assert.deepEqual(HOME_CUSTOM_KEYS, ['quick', 'goal', 'ramadan', 'wisdom', 'person']);
  assert.deepEqual(visibleHomeCards(undefined), HOME_CUSTOM_KEYS);
  assert.deepEqual(visibleHomeCards(null), HOME_CUSTOM_KEYS);
  assert.equal(isDefaultHomeCards(undefined), true);
  assert.equal(isDefaultHomeCards(defaultHomeCards()), true);
});

test('hiding removes only that card; showing restores it in place', () => {
  const hidden = toggleHomeCardVisibility(undefined, 'wisdom');
  assert.deepEqual(visibleHomeCards(hidden), ['quick', 'goal', 'ramadan', 'person']);
  assert.deepEqual(visibleHomeCards(toggleHomeCardVisibility(hidden, 'wisdom')), HOME_CUSTOM_KEYS);
  assert.deepEqual(toggleHomeCardVisibility(undefined, 'prayer'), defaultHomeCards());
});

test('moving swaps one step and stops at both ends', () => {
  const up = moveHomeCard(undefined, 'goal', -1);
  assert.deepEqual(up.order, ['goal', 'quick', 'ramadan', 'wisdom', 'person']);
  assert.deepEqual(moveHomeCard(up, 'goal', 1).order, HOME_CUSTOM_KEYS);
  assert.deepEqual(moveHomeCard(undefined, 'quick', -1).order, HOME_CUSTOM_KEYS);
  assert.deepEqual(moveHomeCard(undefined, 'person', 1).order, HOME_CUSTOM_KEYS);
  assert.deepEqual(moveHomeCard(undefined, 'prayer', 1), defaultHomeCards());
  assert.equal(isDefaultHomeCards(up), false);
});

test('damaged customization never loses or invents a card', () => {
  assert.deepEqual(normalizeHomeCards('wisdom'), defaultHomeCards());
  assert.deepEqual(normalizeHomeCards(['wisdom']), defaultHomeCards());
  assert.deepEqual(
    normalizeHomeCards({ order: ['person', 'person', 'evil', 'goal'], hidden: ['goal', 'goal', 'evil', 3] }),
    { order: ['person', 'goal', 'quick', 'ramadan', 'wisdom'], hidden: ['goal'] },
  );
  assert.deepEqual(normalizeHomeCards({ order: 'goal', hidden: 'goal' }), defaultHomeCards());
});
