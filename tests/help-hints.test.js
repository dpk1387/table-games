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
