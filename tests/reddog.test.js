import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canReddogRaise,
  evaluateReddog,
  getReddogMultiplier,
  getReddogRaiseCap,
  getReddogSpread,
  isReddogConsecutive,
  isReddogPair,
} from '../src/lib/casino/reddog';

const c = (rank, suit) => ({ rank, suit, id: `${rank}${suit}-${Math.random()}` });

test('Red Dog counts the ranks strictly between the opening cards', () => {
  assert.equal(getReddogSpread(c('4', 's'), c('10', 'h')), 5);
  assert.equal(getReddogSpread(c('A', 's'), c('K', 'h')), 0);
  assert.equal(isReddogConsecutive(c('A', 's'), c('K', 'h')), true);
  assert.equal(getReddogSpread(c('A', 's'), c('2', 'h')), 11);
  assert.equal(getReddogSpread(c('Q', 's'), c('A', 'h')), 1);
  assert.equal(getReddogSpread(c('9', 's'), c('10', 'h')), 0);
  assert.equal(getReddogSpread(c('8', 's'), c('8', 'h')), null);
  assert.equal(isReddogConsecutive(c('Q', 's'), c('K', 'h')), true);
  assert.equal(isReddogPair(c('7', 's'), c('7', 'h')), true);
});

test('Red Dog paytable follows the spread, with the rigged 2-card exception', () => {
  assert.equal(getReddogMultiplier(1), 5);
  assert.equal(getReddogMultiplier(2), 4);
  assert.equal(getReddogMultiplier(2, { isRigged: true }), 3);
  assert.equal(getReddogMultiplier(3), 2);
  assert.equal(getReddogMultiplier(4), 1);
  assert.equal(getReddogMultiplier(11), 1);
});

test('Red Dog settles a winning spread on the Ante and the Raise', () => {
  const result = evaluateReddog({
    ante: 10,
    raise: 10,
    firstCard: c('5', 's'),
    secondCard: c('9', 'h'),
    thirdCard: c('7', 'c'),
  });
  assert.equal(result.spread, 3);
  assert.equal(result.outcome, 'win');
  assert.equal(result.mainWager, 20);
  assert.equal(result.mainReturns, 60);
  assert.equal(result.mainProfit, 40);
  assert.equal(result.totalProfit, 40);
});

test('Red Dog pays 5:1 on a one-card spread and even money on a wide gap', () => {
  const oneCard = evaluateReddog({
    ante: 10,
    firstCard: c('4', 's'),
    secondCard: c('6', 'h'),
    thirdCard: c('5', 'c'),
  });
  assert.equal(oneCard.spread, 1);
  assert.equal(oneCard.mainProfit, 50);

  const wide = evaluateReddog({
    ante: 10,
    firstCard: c('2', 's'),
    secondCard: c('K', 'h'),
    thirdCard: c('10', 'c'),
  });
  assert.equal(wide.spread, 10);
  assert.equal(wide.mainProfit, 10);
});

test('Red Dog loses the Ante and Raise when the third card misses the spread', () => {
  const result = evaluateReddog({
    ante: 10,
    raise: 5,
    firstCard: c('5', 's'),
    secondCard: c('9', 'h'),
    thirdCard: c('J', 'c'),
  });
  assert.equal(result.outcome, 'lose');
  assert.equal(result.mainReturns, 0);
  assert.equal(result.mainProfit, -15);
});

test('Consecutive opening cards push, or lose the Ante in rigged mode', () => {
  const fair = evaluateReddog({ ante: 10, firstCard: c('6', 's'), secondCard: c('7', 'h') });
  assert.equal(fair.consecutive, true);
  assert.equal(fair.outcome, 'push');
  assert.equal(fair.mainProfit, 0);

  const rigged = evaluateReddog({ ante: 10, firstCard: c('6', 's'), secondCard: c('7', 'h'), isRigged: true });
  assert.equal(rigged.outcome, 'lose');
  assert.equal(rigged.mainProfit, -10);
});

test('A pair pays 11:1 only when the third card matches it', () => {
  const trips = evaluateReddog({
    ante: 10,
    firstCard: c('8', 's'),
    secondCard: c('8', 'h'),
    thirdCard: c('8', 'c'),
  });
  assert.equal(trips.outcome, 'win');
  assert.equal(trips.mainReturns, 120);

  const missed = evaluateReddog({
    ante: 10,
    firstCard: c('8', 's'),
    secondCard: c('8', 'h'),
    thirdCard: c('K', 'c'),
  });
  assert.equal(missed.outcome, 'push');
  assert.equal(missed.mainReturns, 10);
});

test('Red Dog side bets pay colour, pair / trips and narrow spread', () => {
  const colour = evaluateReddog({
    ante: 1,
    firstCard: c('2', 'h'),
    secondCard: c('9', 'd'),
    thirdCard: c('K', 'h'),
    sideBets: { colorMatch: 5 },
  });
  assert.equal(colour.sideReturns.colorMatch, 20);
  assert.equal(colour.sideProfit, 15);

  const suit = evaluateReddog({
    ante: 1,
    firstCard: c('2', 'h'),
    secondCard: c('9', 'h'),
    thirdCard: c('K', 'h'),
    sideBets: { colorMatch: 5 },
  });
  assert.equal(suit.sideReturns.colorMatch, 40);

  const trips = evaluateReddog({
    ante: 1,
    firstCard: c('8', 's'),
    secondCard: c('8', 'h'),
    thirdCard: c('8', 'c'),
    sideBets: { pairTrips: 5 },
  });
  assert.equal(trips.sideReturns.pairTrips, 155);

  const narrow = evaluateReddog({
    ante: 1,
    firstCard: c('5', 's'),
    secondCard: c('9', 'h'),
    thirdCard: c('7', 'c'),
    sideBets: { narrowSpread: 5 },
  });
  assert.equal(narrow.sideReturns.narrowSpread, 25);
});

test('Narrow Spread still pays on consecutive cards while Pair / Trips loses', () => {
  const result = evaluateReddog({
    ante: 10,
    firstCard: c('6', 's'),
    secondCard: c('7', 'h'),
    sideBets: { colorMatch: 5, pairTrips: 5, narrowSpread: 5 },
  });
  assert.equal(result.sideReturns.narrowSpread, 25);
  assert.equal(result.sideReturns.pairTrips, 0);
  assert.equal(result.sideReturns.colorMatch, 5);
});

test('Raise limits: unfair blocks 7-11, advantage allows up to 2x', () => {
  assert.equal(canReddogRaise(6, { isUnfair: true }), true);
  assert.equal(canReddogRaise(7, { isUnfair: true }), false);
  assert.equal(canReddogRaise(11, { isUnfair: true }), false);
  assert.equal(getReddogRaiseCap(10, 7, { isAdvantage: true }), 20);
  assert.equal(getReddogRaiseCap(10, 11, { isAdvantage: true }), 20);
  assert.equal(getReddogRaiseCap(10, 6, { isAdvantage: true }), 10);
  assert.equal(getReddogRaiseCap(10, 3), 10);
});
