import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCasinoHoldem,
  getChCallMultiplier,
  getChQualifyRank,
  isChDealerQualified,
} from '../src/lib/casino/casinoholdem';
import { evaluate7CardPokerHand } from '../src/lib/casino/poker';

const c = (rank, suit) => ({ rank, suit, id: `${rank}${suit}-${Math.random()}` });
const hand = (...specs) => specs.map(([rank, suit]) => c(rank, suit));

// The board is a royal flush in spades; hole cards do not change either hand.
const ROYAL_BOARD = hand(
  ['A', 's'], ['K', 's'], ['Q', 's'], ['J', 's'], ['10', 's'],
);

const settle = (overrides = {}) => evaluateCasinoHoldem({
  playerCards: hand(['2', 'c'], ['3', 'd']),
  dealerCards: hand(['4', 'c'], ['4', 'd']),
  communityCards: ROYAL_BOARD,
  flopCards: ROYAL_BOARD.slice(0, 3),
  ante: 10,
  call: 20,
  aaBonus: 0,
  ...overrides,
});

test('Casino Hold\'em pays the ante bonus on a winning royal flush', () => {
  const result = settle({
    playerCards: hand(['A', 's'], ['K', 's']),
    dealerCards: hand(['4', 'c'], ['4', 'd']),
    communityCards: hand(['Q', 's'], ['J', 's'], ['10', 's'], ['4', 'h'], ['2', 'c']),
    flopCards: hand(['Q', 's'], ['J', 's'], ['10', 's']),
  });
  assert.equal(result.pHand.name, 'Royal Flush');
  assert.equal(result.anteMult, 100);
  assert.equal(result.dealerQualifies, true);
  // 10 x 101 ante return + 20 x 2 call return = 1,050, against a 30 wager.
  assert.equal(result.mainNet, 1020);
  assert.equal(result.summaryText, 'WIN');
});

test('Casino Hold\'em pushes the call and pays the ante when the dealer does not qualify', () => {
  const result = settle({
    playerCards: hand(['J', 'c'], ['J', 'd']),
    dealerCards: hand(['2', 'c'], ['3', 'd']),
    communityCards: hand(['A', 'h'], ['K', 'd'], ['9', 'c'], ['7', 's'], ['4', 'h']),
    flopCards: hand(['A', 'h'], ['K', 'd'], ['9', 'c']),
  });
  assert.equal(result.dealerQualifies, false);
  assert.equal(result.summaryText, 'WIN');
  assert.equal(result.mainNet, 10);
  assert.ok(result.notes.some((n) => n.includes('Dealer No Qualify')));
});

test('Casino Hold\'em loses only the ante on a fold but still settles the AA bonus', () => {
  const result = settle({
    playerCards: hand(['A', 's'], ['A', 'h']),
    communityCards: hand(['2', 'c'], ['7', 'd'], ['9', 'h'], ['J', 's'], ['3', 'd']),
    flopCards: hand(['2', 'c'], ['7', 'd'], ['9', 'h']),
    isFold: true,
    aaBonus: 5,
  });
  assert.equal(result.aaMult, 7);
  assert.equal(result.sideNet, 35);
  assert.equal(result.mainNet, -10);
  assert.equal(result.netProfit, 25);
  assert.ok(result.notes.some((n) => n.includes('Folded')));
});

test('Casino Hold\'em tie rules differ by table mode', () => {
  const tied = {
    playerCards: hand(['2', 'c'], ['3', 'd']),
    dealerCards: hand(['2', 'h'], ['3', 'h']),
  };
  assert.equal(settle(tied).mainNet, 0);
  assert.equal(settle(tied).summaryText, 'PUSH');

  const unfair = settle({ ...tied, isUnfairMode: true });
  assert.equal(unfair.summaryText, 'LOSS');
  assert.equal(unfair.mainNet, -10); // ante pushes, half the call is lost

  const rigged = settle({ ...tied, isRiggedMode: true });
  assert.equal(rigged.summaryText, 'LOSS');
  assert.equal(rigged.mainNet, -30);

  const advantage = settle({ ...tied, isAdvantageMode: true });
  assert.equal(advantage.summaryText, 'PUSH');
  assert.equal(advantage.mainNet, 1000); // ante paid 100:1, call pushes
});

test('Casino Hold\'em mode rules set the call, qualification and advantage bypass', () => {
  assert.equal(getChCallMultiplier({}), 2);
  assert.equal(getChCallMultiplier({ isRigged: true }), 3);

  assert.equal(getChQualifyRank({}), 4);
  assert.equal(getChQualifyRank({ isUnfair: true }), 8);
  assert.equal(getChQualifyRank({ isRigged: true }), 11);
  assert.equal(getChQualifyRank({ isAdvantage: true }), 0);

  const dealerFourPair = evaluate7CardPokerHand(hand(
    ['4', 'c'], ['4', 'd'], ['A', 'h'], ['K', 'd'], ['9', 'c'], ['7', 's'], ['2', 'h'],
  ));
  assert.equal(isChDealerQualified(dealerFourPair, {}), true);
  assert.equal(isChDealerQualified(dealerFourPair, { isUnfair: true }), false);
  assert.equal(isChDealerQualified(dealerFourPair, { isAdvantage: true }), true);
});
