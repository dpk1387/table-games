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
import { REDDOG_OBJECTIVE_TARGETS, reddogEvaluator } from '../src/heist/evaluators/heartsWing';
import { createNewHeistRun } from '../src/heist/runGenerator';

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

test('Raise limits: unfair blocks 7-11, advantage allows up to 2x', () => {
  assert.equal(canReddogRaise(6, { isUnfair: true }), true);
  assert.equal(canReddogRaise(7, { isUnfair: true }), false);
  assert.equal(canReddogRaise(11, { isUnfair: true }), false);
  assert.equal(getReddogRaiseCap(10, 7, { isAdvantage: true }), 20);
  assert.equal(getReddogRaiseCap(10, 11, { isAdvantage: true }), 20);
  assert.equal(getReddogRaiseCap(10, 6, { isAdvantage: true }), 10);
  assert.equal(getReddogRaiseCap(10, 3), 10);
});

test('Heist Red Dog evaluator tracks Ante+Raise profit, Three of a Kind, narrow raises and raised streaks', () => {
  assert.deepEqual(REDDOG_OBJECTIVE_TARGETS, { A: 3000, B: 6, C: 3, D: 10 });
  const first = reddogEvaluator({ outcome: 'win', spread: 1, pair: false, raised: 5, mainProfit: 60 }, null);
  assert.deepEqual(first.ticksEarned, { A: 60, B: 0, C: 0, D: 1 });
  assert.equal(first.metadataUpdates.C.raisedWinStreak, 1);

  const trips = reddogEvaluator({ outcome: 'win', spread: null, pair: true, raised: 0, mainProfit: 110 }, null);
  assert.deepEqual(trips.ticksEarned, { A: 110, B: 1, C: 0, D: 0 });

  const fourth = reddogEvaluator(
    { outcome: 'win', spread: 2, pair: false, raised: 5, mainProfit: 10 },
    { C: { metadata: { raisedWinStreak: 3 } } },
  );
  assert.deepEqual(fourth.ticksEarned, { A: 10, B: 0, C: 1, D: 1 });
  assert.equal(fourth.metadataUpdates.C.raisedWinStreak, 0);

  const loss = reddogEvaluator({ outcome: 'lose', spread: 1, pair: false, raised: 5, mainProfit: 0 }, null);
  assert.deepEqual(loss.ticksEarned, { A: 0, B: 0, C: 0, D: 0 });
  assert.deepEqual(loss.resetStreaks, ['C']);
});

test('Heist Hearts drafts two core tables, then fills from the remaining roster', () => {
  const core = new Set(['baccarat', 'roulette', 'craps']);
  let sawThreeCore = false;
  for (let seed = 1; seed <= 60; seed += 1) {
    const run = createNewHeistRun(seed);
    const hearts = run.wings.hearts.activeGameIds;
    const coreCount = hearts.filter((id) => core.has(id)).length;
    assert.equal(hearts.length, 5);
    assert.equal(new Set(hearts).size, 5);
    assert.ok(coreCount >= 2, `seed ${seed} drafted ${coreCount} core tables`);
    if (coreCount === 3) sawThreeCore = true;
  }
  assert.equal(sawThreeCore, true);
});
