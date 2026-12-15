import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getBlackjackHint, getVpHoldHint, getCasinoHoldemHint } from '../src/lib/casino/helpHints.js';

const c = (rank, suit = 's') => ({ rank, suit });

test('blackjack: always split Aces and 8s, never split 10s', () => {
  assert.equal(getBlackjackHint([c('A'), c('A')], '10').action, 'Split');
  assert.equal(getBlackjackHint([c('8'), c('8')], 'A').action, 'Split');
  assert.equal(getBlackjackHint([c('10'), c('K')], '6').action, 'Stand');
});

test('blackjack: hard totals follow the chart', () => {
  assert.equal(getBlackjackHint([c('10'), c('6')], '7').action, 'Hit');
  assert.equal(getBlackjackHint([c('10'), c('6')], '6').action, 'Stand');
  assert.equal(getBlackjackHint([c('5'), c('6')], '10').action, 'Double');
  assert.equal(getBlackjackHint([c('10'), c('7')], '10').action, 'Stand');
  assert.equal(getBlackjackHint([c('10'), c('2')], '4').action, 'Stand');
  assert.equal(getBlackjackHint([c('10'), c('2')], '7').action, 'Hit');
});

test('blackjack: soft hands double against weak upcards, hit soft 17', () => {
  assert.equal(getBlackjackHint([c('A'), c('7')], '6').action, 'Double');
  assert.equal(getBlackjackHint([c('A'), c('7')], '9').action, 'Hit');
  assert.equal(getBlackjackHint([c('A'), c('6')], '10').action, 'Hit');
});

test('video poker: four to a royal is held over everything', () => {
  const hand = [c('10', 'h'), c('J', 'h'), c('Q', 'h'), c('K', 'h'), c('3', 'd')];
  const hint = getVpHoldHint(hand);
  assert.deepEqual(hint.hold, [0, 1, 2, 3]);
});

test('video poker: pair of Jacks held, junk draws all five', () => {
  assert.deepEqual(getVpHoldHint([c('J'), c('J', 'h'), c('3'), c('7'), c('9')]).hold, [0, 1]);
  const junk = getVpHoldHint([c('2'), c('5', 'h'), c('8', 'd'), c('9', 'c'), c('3', 'd')]);
  // 2-3-5-8-9 is not a straight draw (gap), so nothing held
  assert.deepEqual(junk.hold, []);
});

test('video poker: two pair holds four', () => {
  const hint = getVpHoldHint([c('4'), c('4', 'h'), c('Q'), c('Q', 'h'), c('9')]);
  assert.equal(hint.hold.length, 4);
});

test('casino holdem: pair calls, Ace-high suited calls, junk folds', () => {
  assert.equal(getCasinoHoldemHint([c('4'), c('4', 'h')], [c('K'), c('7', 'd'), c('2')]).action, 'Call');
  assert.equal(getCasinoHoldemHint([c('A', 'h'), c('9', 'h')], [c('K', 'd'), c('7', 'c'), c('2', 's')]).action, 'Call');
  assert.equal(getCasinoHoldemHint([c('7', 'h'), c('3', 'd')], [c('K', 'd'), c('9', 'c'), c('2', 's')]).action, 'Fold');
});

import {
  getRedDogHint, getThreeCardHint, getCaribbeanStudHint, getCasinoWarHint, getUthHint,
  getCrazy4Hint, getDjWildHint, getHighCardFlushHint, getMississippiHint, getLetItRideHint, getPaiGowHint,
} from '../src/lib/casino/helpHints.js';

test('red dog: raise narrow spreads, stand on wide ones', () => {
  assert.match(getRedDogHint([c('9'), c('5')]).action, /Raise/);
  assert.match(getRedDogHint([c('2'), c('K')]).action, /Stand \(call\)/);
  assert.match(getRedDogHint([c('9'), c('8')]).action, /push/i);
});

test('three card: play Q-high or better', () => {
  assert.match(getThreeCardHint([c('Q'), c('6'), c('2')]).action, /Play/);
  assert.match(getThreeCardHint([c('J'), c('6'), c('2')]).action, /Fold/);
});

test('casino war: surrender weak cards vs strong dealer cards', () => {
  assert.match(getCasinoWarHint(c('4'), c('9')).action, /Surrender/);
  assert.match(getCasinoWarHint(c('K'), c('3')).action, /Go to war|War/);
});

test('uth: premium hands play early, trash folds preflop', () => {
  assert.match(getUthHint([c('A'), c('K')], [], 'preflop').action, /Play/);
  assert.match(getUthHint([c('7'), c('2')], [], 'preflop').action, /Check|Fold/);
});

test('mississippi stud: fold junk on third street', () => {
  assert.match(getMississippiHint([c('K'), c('9')], 2).action, /Fold/);
});

test('dj wild: pairs always raise', () => {
  assert.match(getDjWildHint([c('2'), c('7'), c('9'), c('4'), c('K')]).action, /Raise/);
});

test('caribbean stud: raise premium, fold trash', () => {
  assert.match(getCaribbeanStudHint([c('A'), c('K'), c('Q'), c('J'), c('10')]).action, /Raise|All-in|Straight/);
  assert.match(getCaribbeanStudHint([c('2'), c('5'), c('7'), c('9'), c('J')]).action, /Fold/);
});

test('remaining poker hints return an action', () => {
  assert.ok(getCrazy4Hint([c('A'), c('K'), c('5'), c('5')]).action);
  assert.ok(getHighCardFlushHint([c('A'), c('K'), c('7'), c('9'), c('9'), c('2'), c('4')]).action);
  assert.ok(getLetItRideHint([c('A'), c('K'), c('5')], 0).action);
  assert.ok(getPaiGowHint([c('A'), c('A'), c('3'), c('4'), c('9'), c('9'), c('2')]).action);
});
