import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateVideoPokerHand,
  evaluateDeucesWildHand,
  getVpPaytableRows,
  getVpPayoutCoins,
} from '../src/lib/casino/poker';

const c = (rank, suit) => ({ rank, suit, id: `${rank}${suit}` });
const hand = (...pairs) => pairs.map(([r, s]) => c(r, s));

test('Double Double Bonus quad kicker tiers (fair)', () => {
  const ev = (cards, unfair = false, rigged = false, adv = false) =>
    evaluateVideoPokerHand(cards, unfair, rigged, { variant: 'doubledoublebonus', isAdvantage: adv });
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['2', 's'])).perCoin, 400);
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['K', 's'])).perCoin, 160);
  assert.equal(ev(hand(['2', 's'], ['2', 'h'], ['2', 'd'], ['2', 'c'], ['A', 's'])).perCoin, 160);
  assert.equal(ev(hand(['4', 's'], ['4', 'h'], ['4', 'd'], ['4', 'c'], ['K', 's'])).perCoin, 80);
  assert.equal(ev(hand(['9', 's'], ['9', 'h'], ['9', 'd'], ['9', 'c'], ['K', 's'])).perCoin, 50);
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['2', 's']), false, true).perCoin, 250);
  assert.equal(ev(hand(['2', 's'], ['2', 'h'], ['2', 'd'], ['2', 'c'], ['A', 's']), false, true).perCoin, 100);
});

test('Double Double Bonus advantage kicker expansion and 9/10 push', () => {
  const ev = (cards) => evaluateVideoPokerHand(cards, false, false, { variant: 'doubledoublebonus', isAdvantage: true });
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['5', 's'])).perCoin, 400);
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['6', 's'])).perCoin, 160);
  assert.equal(ev(hand(['3', 's'], ['3', 'h'], ['3', 'd'], ['3', 'c'], ['5', 's'])).perCoin, 160);
  const push = ev(hand(['9', 's'], ['9', 'h'], ['5', 'd'], ['7', 'c'], ['2', 's']));
  assert.equal(push.key, 'pushPair');
  assert.equal(push.perCoin, 1);
  const push10 = ev(hand(['10', 's'], ['10', 'h'], ['5', 'd'], ['7', 'c'], ['2', 's']));
  assert.equal(push10.perCoin, 1);
});

test('Double Double Bonus mode paytable changes', () => {
  const rows = (u, r) => Object.fromEntries(getVpPaytableRows(u, r, 'doubledoublebonus').map((x) => [x.key, x.perCoin]));
  assert.equal(rows(true, false).fullHouse, 6);
  assert.equal(rows(true, false).flush, 5);
  assert.equal(rows(false, true).fullHouse, 5);
  assert.equal(rows(false, true).flush, 4);
  assert.equal(rows(false, true).straight, 3);
  assert.equal(rows(false, true).threeKind, 2);
  assert.equal(getVpPayoutCoins('royalFlush', 5, false, false, 'doubledoublebonus'), 4000);
});

test('Triple Double Bonus tiers and modes', () => {
  const ev = (cards, unfair = false, rigged = false, adv = false) =>
    evaluateVideoPokerHand(cards, unfair, rigged, { variant: 'tripledoublebonus', isAdvantage: adv });
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['4', 's'])).perCoin, 800);
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['5', 's'])).perCoin, 160);
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['6', 's'])).perCoin, 160);
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c'], ['6', 's']), false, false, true).perCoin, 800);
  assert.equal(ev(hand(['2', 's'], ['2', 'h'], ['2', 'd'], ['2', 'c'], ['6', 's']), false, false, true).perCoin, 400);
  assert.equal(ev(hand(['2', 's'], ['2', 'h'], ['2', 'd'], ['2', 'c'], ['7', 's']), false, false, true).perCoin, 80);
  const rows = (u, r) => Object.fromEntries(getVpPaytableRows(u, r, 'tripledoublebonus').map((x) => [x.key, x.perCoin]));
  assert.equal(rows(true, false).fullHouse, 6);
  assert.equal(rows(false, true).fullHouse, 5);
  assert.equal(rows(false, true).flush, 4);
  assert.equal(rows(false, true).straight, 3);
  assert.equal(rows(false, true).threeKind, 1);
  assert.equal(getVpPayoutCoins('royalFlush', 5, false, true, 'tripledoublebonus'), 1250);
  assert.equal(getVpPayoutCoins('fourAcesLow', 5, false, false, 'tripledoublebonus'), 4000);
});

test('Deuces Wild categories (fair)', () => {
  const ev = (cards, u = false, r = false, a = false) => evaluateDeucesWildHand(cards, u, r, a);
  assert.equal(ev(hand(['10', 's'], ['J', 's'], ['Q', 's'], ['K', 's'], ['A', 's'])).key, 'naturalRoyalFlush');
  assert.equal(ev(hand(['10', 's'], ['J', 's'], ['Q', 's'], ['K', 's'], ['2', 'd'])).key, 'wildRoyalFlush');
  assert.equal(ev(hand(['2', 's'], ['2', 'h'], ['2', 'd'], ['2', 'c'], ['9', 's'])).key, 'fourDeuces');
  assert.equal(ev(hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['2', 'c'], ['2', 's'])).key, 'fiveOfKind');
  assert.equal(ev(hand(['5', 's'], ['6', 's'], ['7', 's'], ['8', 's'], ['2', 'd'])).key, 'straightFlush');
  assert.equal(ev(hand(['9', 's'], ['9', 'h'], ['9', 'd'], ['2', 'c'], ['K', 's'])).key, 'fourKind');
  assert.equal(ev(hand(['9', 's'], ['9', 'h'], ['4', 'd'], ['2', 'c'], ['4', 's'])).key, 'fullHouse');
  assert.equal(ev(hand(['3', 's'], ['7', 's'], ['9', 's'], ['K', 's'], ['2', 'd'])).key, 'flush');
  assert.equal(ev(hand(['3', 's'], ['4', 'h'], ['6', 'd'], ['7', 'c'], ['2', 's'])).key, 'straight');
  assert.equal(ev(hand(['9', 's'], ['9', 'h'], ['3', 'd'], ['7', 'c'], ['2', 's'])).key, 'threeKind');
});

test('Deuces Wild natural two pair pushes only in advantage', () => {
  const cards = hand(['9', 's'], ['9', 'h'], ['J', 'd'], ['J', 'c'], ['4', 's']);
  // note: no wilds present, so this is a natural two pair
  assert.equal(evaluateDeucesWildHand(cards, false, false, true).perCoin, 1);
  assert.equal(evaluateDeucesWildHand(cards, false, false, false).perCoin, 0);
});

test('Deuces Wild mode changes', () => {
  const rows = (u, r) => Object.fromEntries(getVpPaytableRows(u, r, 'deuceswild').map((x) => [x.key, x.perCoin]));
  assert.equal(rows(true, false).fiveOfKind, 15);
  assert.equal(rows(true, false).straightFlush, 9);
  assert.equal(rows(true, false).fullHouse, 3);
  assert.equal(rows(true, false).flush, 2);
  assert.equal(rows(false, true).fourDeuces, 100);
  assert.equal(rows(false, true).wildRoyalFlush, 15);
  assert.equal(rows(false, true).fiveOfKind, 10);
  assert.equal(rows(false, true).straightFlush, 6);
  assert.equal(rows(false, true).straight, 1);
  assert.equal(rows(false, true).threeKind, 0);
  assert.equal(getVpPayoutCoins('naturalRoyalFlush', 5, false, false, 'deuceswild'), 4000);
  assert.equal(getVpPayoutCoins('fourDeuces', 5, false, false, 'deuceswild'), 1000);
});

test('Deuces Wild joker counts as wild in advantage', () => {
  const cards = [...hand(['A', 's'], ['A', 'h'], ['A', 'd'], ['A', 'c']), { rank: 'JOKER', suit: 'j', id: 'joker', isJoker: true }];
  assert.equal(evaluateDeucesWildHand(cards, false, false, true).key, 'fiveOfKind');
});
