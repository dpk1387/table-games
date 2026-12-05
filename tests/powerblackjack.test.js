import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluate21Plus3,
  evaluateHot3,
  evaluatePowerAnyPair,
  evaluatePowerBustIt,
} from '../src/lib/casino/blackjack';
import { createPowerBlackjackShoe } from '../src/lib/casino/cards';

const c = (rank, suit) => ({ rank, suit, id: `${rank}${suit}-${Math.random()}` });
const hand = (...specs) => specs.map(([rank, suit]) => c(rank, suit));

test('Power shoes remove the correct ranks in every mode', () => {
  const cases = [
    ['fair', 352, ['9', '10']],
    ['unfair', 320, ['8', '9', '10']],
    ['rigged', 288, ['7', '8', '9', '10']],
  ];
  for (const [mode, expectedSize, removed] of cases) {
    const shoe = createPowerBlackjackShoe(mode);
    assert.equal(shoe.length, expectedSize);
    for (const rank of removed) {
      assert.equal(shoe.some((card) => card.rank === rank), false, `${mode} shoe still has ${rank}s`);
    }
    assert.ok(shoe.some((card) => card.rank === 'A'));
  }
});

test('Power Any Pair only pairs exact ranks', () => {
  assert.deepEqual(
    { win: evaluatePowerAnyPair(c('7', 's'), c('7', 's')).win, mult: evaluatePowerAnyPair(c('7', 's'), c('7', 's')).multiplier },
    { win: true, mult: 25 },
  );
  assert.equal(evaluatePowerAnyPair(c('Q', 'h'), c('Q', 'd')).multiplier, 8);
  // J and K are both 10-value cards but are not a pair in Power Blackjack.
  assert.equal(evaluatePowerAnyPair(c('J', 's'), c('K', 's')).win, false);
  assert.equal(evaluatePowerAnyPair(c('J', 's'), null).win, false);
});

test('Hot 3 pays the documented totals', () => {
  assert.equal(evaluateHot3(...hand(['7', 's'], ['7', 'h'], ['7', 'd'])).multiplier, 100);
  assert.equal(evaluateHot3(...hand(['6', 's'], ['7', 's'], ['8', 's'])).multiplier, 20);
  assert.equal(evaluateHot3(...hand(['6', 's'], ['7', 'h'], ['8', 'c'])).multiplier, 4);
  assert.equal(evaluateHot3(...hand(['4', 's'], ['7', 'h'], ['9', 'c'])).multiplier, 2);
  assert.equal(evaluateHot3(...hand(['2', 's'], ['7', 'h'], ['10', 'c'])).multiplier, 1);
  assert.equal(evaluateHot3(...hand(['2', 's'], ['3', 'h'], ['4', 'c'])).win, false);
});

test('Hot 3 counts Aces as 1 or 11 to reach the highest total', () => {
  // 11 + 5 + 5 = 21.
  assert.equal(evaluateHot3(...hand(['A', 's'], ['5', 'h'], ['5', 'c'])).multiplier, 4);
  // 11 + 10 + 10 = 31, so the Ace drops to 1 and the total is 21.
  assert.equal(evaluateHot3(...hand(['A', 's'], ['K', 'h'], ['Q', 'c'])).multiplier, 4);
});

test('Power Bust It pays by the number of dealer cards', () => {
  const busts = [
    [hand(['10', 's'], ['6', 'h'], ['9', 'd']), 1],
    [hand(['10', 's'], ['6', 'h'], ['2', 'd'], ['9', 'c']), 2],
    [hand(['10', 's'], ['6', 'h'], ['2', 'd'], ['3', 'c'], ['7', 's']), 9],
    [hand(['10', 's'], ['6', 'h'], ['2', 'd'], ['3', 'c'], ['4', 's'], ['6', 'd']), 50],
    [hand(['10', 's'], ['6', 'h'], ['2', 'd'], ['3', 'c'], ['4', 's'], ['2', 'h'], ['6', 'd']), 100],
    [hand(['10', 's'], ['6', 'h'], ['2', 'd'], ['3', 'c'], ['4', 's'], ['2', 'h'], ['3', 'd'], ['4', 'c']), 250],
  ];
  for (const [cards, expected] of busts) {
    const result = evaluatePowerBustIt(cards);
    assert.equal(result.win, true);
    assert.equal(result.multiplier, expected);
  }
  assert.equal(evaluatePowerBustIt(hand(['10', 's'], ['7', 'h'], ['2', 'd'])).win, false);
});

test('21+3 straights respect the removed 9s and 10s', () => {
  assert.equal(evaluate21Plus3(...hand(['6', 's'], ['7', 'h'], ['8', 'c'])).multiplier, 10);
  assert.equal(evaluate21Plus3(...hand(['A', 's'], ['2', 'h'], ['3', 'c'])).multiplier, 10);
  assert.equal(evaluate21Plus3(...hand(['Q', 's'], ['K', 'h'], ['A', 'c'])).multiplier, 10);
  // 8-J-Q is not a straight: 9 and 10 are not in the Power shoe.
  assert.equal(evaluate21Plus3(...hand(['8', 's'], ['J', 'h'], ['Q', 'c'])).win, false);
});

test("Power Blackjack settles into its own session stats bucket", async () => {
  const { GAME_KEYS, createEmptyGameStats, addGameStatDelta, appendGameHistory } = await import(
    '../src/lib/casinoSessionStore.js'
  );
  assert.ok(GAME_KEYS.includes('powerblackjack'), 'powerblackjack must be a session game key');
  assert.ok(createEmptyGameStats().powerblackjack, 'empty stats must include a powerblackjack bucket');

  const listed = addGameStatDelta(createEmptyGameStats(), 'powerblackjack', 40, -5, 1);
  assert.deepEqual(listed.powerblackjack, { rounds: 1, mainNet: 40, sideNet: -5, totalNet: 35 });
  assert.equal(listed.blackjack.rounds, 0);

  const history = appendGameHistory({}, 'powerblackjack', [35]);
  assert.deepEqual(history.powerblackjack, [35]);
});
