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
  assert.equal(getBlackjackHint([c('A'), c('7')], '9').action, 'Double'); // soft 18 doubles vs 9 (chart correction)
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

test('three card: play Q-6-4 or better, fold weaker Queen-high', () => {
  assert.match(getThreeCardHint([c('Q'), c('6'), c('4')]).action, /Play/);
  assert.match(getThreeCardHint([c('Q'), c('6'), c('3')]).action, /Fold/);
  assert.match(getThreeCardHint([c('Q'), c('5'), c('4')]).action, /Fold/);
  assert.match(getThreeCardHint([c('J'), c('6'), c('2')]).action, /Fold/);
  assert.match(getThreeCardHint([c('K'), c('2'), c('2', 'h')]).action, /Play/);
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
  assert.match(getMississippiHint([c('7'), c('3')], 1).action, /Fold/);
  assert.match(getMississippiHint([c('2'), c('5')], 2).action, /Fold/);
});

test('dj wild: pairs always raise', () => {
  assert.match(getDjWildHint([c('2'), c('7'), c('9'), c('4'), c('K')]).action, /Raise/);
});

test('caribbean stud: raise premium, fold trash', () => {
  assert.match(getCaribbeanStudHint([c('A'), c('K'), c('Q'), c('J'), c('10')]).action, /Raise|All-in|Straight/);
  assert.match(getCaribbeanStudHint([c('2', 's'), c('5', 'h'), c('7', 'd'), c('9', 'c'), c('J', 's')]).action, /Fold/);
});

test('remaining poker hints return an action', () => {
  assert.ok(getCrazy4Hint([c('A'), c('K'), c('5'), c('5')]).action);
  assert.ok(getHighCardFlushHint([c('A'), c('K'), c('7'), c('9'), c('9'), c('2'), c('4')]).action);
  assert.ok(getLetItRideHint([c('A'), c('K'), c('5')], 0).action);
  assert.ok(getPaiGowHint([c('A'), c('A'), c('3'), c('4'), c('9'), c('9'), c('2')]).action);
});

test('blackjack: surrender hard 16 vs 9-A and hard 15 vs 10 when offered', () => {
  assert.equal(getBlackjackHint([c('10'), c('6')], '9', { canSurrender: true }).action, 'Surrender');
  assert.equal(getBlackjackHint([c('10'), c('6')], 'A', { canSurrender: true }).action, 'Surrender');
  assert.equal(getBlackjackHint([c('10'), c('5')], '10', { canSurrender: true }).action, 'Surrender');
  assert.equal(getBlackjackHint([c('10'), c('6')], '6', { canSurrender: true }).action, 'Stand');
  // Without the surrender option the same hands hit/stand per the chart.
  assert.equal(getBlackjackHint([c('10'), c('6')], '9').action, 'Hit');
});

test('deuces wild: wilds held, pair+deuce makes trips minimum, no wilds still trips-aware', () => {
  const withPair = getVpHoldHint([c('2'), c('9'), c('9', 'h'), c('5'), c('7')], 'deuceswild');
  assert.deepEqual(withPair.hold, [0, 1, 2]);
  assert.match(withPair.reason, /Three of a Kind|minimum/i);
  const lone = getVpHoldHint([c('2', 's'), c('5', 'h'), c('8', 'd'), c('10', 'c'), c('7', 'd')], 'deuceswild');
  assert.deepEqual(lone.hold, [0]);
  const trips = getVpHoldHint([c('9'), c('9', 'h'), c('9', 'd'), c('5'), c('7')], 'deuceswild');
  assert.deepEqual(trips.hold, [0, 1, 2]);
  const fourRoyal = getVpHoldHint([c('2'), c('10', 'h'), c('J', 'h'), c('Q', 'h'), c('K', 'h')], 'deuceswild');
  assert.equal(fourRoyal.hold.length, 5);
});

test('uth: river is 1x with any pair, fold with nothing; flop junk checks', () => {
  const seven = [c('9'), c('9', 'h')];
  const board = [c('K'), c('7', 'd'), c('2'), c('5', 'h'), c('3')];
  const river = getUthHint(seven, board, 'river');
  assert.equal(river.action, 'Play 1x');
  assert.match(river.reason, /1x/);
  const weak = getUthHint([c('8'), c('3', 'h')], [c('K'), c('Q', 'd'), c('5'), c('4', 'd'), c('6')], 'river');
  assert.equal(weak.action, 'Fold');
  // flop junk checks rather than betting 2x
  const flop = getUthHint([c('7'), c('2', 'h')], [c('K'), c('9', 'd'), c('4')], 'flop');
  assert.equal(flop.action, 'Check');
  // board pair alone on flop bets 2x
  const boardPair = getUthHint([c('7'), c('2', 'h')], [c('K'), c('9', 'd'), c('9')], 'flop');
  assert.match(boardPair.action, /Play 2x/);
});

test('crazy 4: 3x when unlocked, 1x with KQ84 or better, fold the rest', () => {
  assert.match(getCrazy4Hint([c('A'), c('A', 'h'), c('9'), c('2')], { maxMult: 3 }).action, /Play 3x/);
  assert.match(getCrazy4Hint([c('K'), c('Q'), c('8'), c('4')]).action, /Play 1x/);
  assert.match(getCrazy4Hint([c('K'), c('Q', 'h'), c('9'), c('3')]).action, /Play 1x/);
  assert.match(getCrazy4Hint([c('Q'), c('5'), c('9'), c('2')]).action, /Fold/);
  assert.match(getCrazy4Hint([c('5'), c('5', 'h'), c('9'), c('2')]).action, /Fold/);
});

test('mississippi: pair sizing shrinks by street (3x/2x/1x max)', () => {
  assert.match(getMississippiHint([c('8'), c('8', 'h')], 1).action, /3x/);
  assert.match(getMississippiHint([c('8'), c('8', 'h')], 3).action, /1x/);
});

test('pai gow: Aces split; let it ride: paying pair keeps all bets, no dollar wording', () => {
  assert.match(getPaiGowHint([c('A'), c('A'), c('3'), c('4'), c('9'), c('11'), c('2')]).action, /Split/);
  const lir = getLetItRideHint([c('K'), c('K', 'h'), c('4')], 0);
  assert.match(lir.action, /all three/i);
  assert.doesNotMatch(getLetItRideHint([c('2'), c('5'), c('9')], 0).action + getLetItRideHint([c('2'), c('5'), c('9')], 0).reason, /\$1/);
});

test('mode-adjusted strategies: unfair / rigged / advantage', async () => {
  const H = await import('../src/lib/casino/helpHints.js');
  const c = (rank, suit = 's') => ({ rank, suit });
  // 3 Card Poker rigged: dealer qualifies K-high
  assert.match(H.getThreeCardHint([c('Q'), c('6'), c('4')], { isRigged: true }).action, /Fold/);
  assert.match(H.getThreeCardHint([c('Q'), c('J'), c('9')], { isRigged: true }).action, /Play/);
  assert.match(H.getThreeCardHint([c('Q'), c('6'), c('4')]).action, /Play/);
  // Red Dog unfair cannot raise 7-11; advantage can raise 2x
  assert.match(H.getRedDogHint([c('2'), c('J')], 9, { isUnfair: true }).action, /Stand/);
  assert.match(H.getRedDogHint([c('2'), c('J')], 9, { isAdvantage: true }).action, /Raise max/);
  assert.match(H.getRedDogHint([c('2'), c('J')], 9).action, /Stand/);
  // Rigged JoB: pair of Jacks no longer pays alone; Queens still hold
  const jacks = H.getVpHoldHint([c('J','s'), c('J','h'), c('5','d'), c('8','c'), c('3','s')], 'jacksorbetter', { isRigged: true });
  assert.doesNotMatch(jacks.reason, /pays on its own/);
  const queens = H.getVpHoldHint([c('Q','s'), c('Q','h'), c('5','d'), c('8','c'), c('3','s')], 'jacksorbetter', { isRigged: true });
  assert.deepEqual(queens.hold, [0, 1]);
  // Rigged Deuces Wild: natural trips pay 0 -> draw, don't hold trips
  const dw = H.getVpHoldHint([c('9','s'), c('9','h'), c('9','d'), c('5','c'), c('3','s')], 'deuceswild', { isRigged: true });
  assert.notDeepEqual(dw.hold, [0, 1, 2]);
  // Casino War rigged surrender costs 75% -> war
  assert.match(H.getCasinoWarHint([c('7')], [c('7','h')], { isRigged: true }).action, /^War$/);
  assert.match(H.getCasinoWarHint([c('7')], [c('7','h')], { isUnfair: true }).action, /^War$/);
  // DJ Wild rigged: pair of 9s folds (no joker, dealer qualifies 10s+), 10s raise
  assert.match(H.getDjWildHint([c('9'), c('9','h'), c('4'), c('6'), c('8')], { isRigged: true }).action, /Fold/);
  assert.match(H.getDjWildHint([c('10'), c('10','h'), c('4'), c('6'), c('8')], { isRigged: true }).action, /Raise 2x/);
  // Caribbean rigged: pair alone folds, two pair raises
  assert.match(H.getCaribbeanStudHint([c('A'), c('A','h'), c('5'), c('7'), c('9')], null, { isRigged: true }).action, /Fold/);
  assert.match(H.getCaribbeanStudHint([c('A'), c('A','h'), c('5'), c('5','h'), c('9')], null, { isRigged: true }).action, /Raise 2x/);
  // Blackjack rigged: soft 17 doubles become hits; advantage 4-card Charlie hits
  const soft17 = H.getBlackjackHint([c('A'), c('6')], '5', { isRigged: true });
  assert.match(soft17.action, /Hit/);
  const charlie = H.getBlackjackHint([c('2'), c('3'), c('2','h'), c('4')], '7', { isAdvantage: true });
  assert.match(charlie.action, /Hit/);
});

test('EV coaching: blackjack stand/hit/double/surrender/split carry ev + whyEv', () => {
  const stand = getBlackjackHint([c('10'), c('7')], '10');
  assert.equal(stand.action, 'Stand');
  assert.equal(typeof stand.ev, 'number');
  assert.ok(stand.ev < 0); // 17 vs 10 loses more often than it wins
  assert.match(stand.whyEv, /dealer busts/);
  const hit = getBlackjackHint([c('10'), c('6')], '7');
  assert.equal(hit.action, 'Hit');
  assert.equal(typeof hit.ev, 'number');
  assert.match(hit.whyEv, /Standing/);
  const dbl = getBlackjackHint([c('5'), c('6')], '6', { canDouble: true });
  assert.equal(dbl.action, 'Double');
  assert.equal(typeof dbl.ev, 'number');
  assert.match(dbl.whyEv, /Doubling stakes 2u/);
  const surr = getBlackjackHint([c('10'), c('6')], '9', { canSurrender: true });
  assert.equal(surr.action, 'Surrender');
  assert.equal(surr.ev, -0.5);
  const split = getBlackjackHint([c('8'), c('8')], '7', { canSplit: true });
  assert.equal(split.action, 'Split');
  assert.equal(split.ev, null);
  assert.match(split.whyEv, /no single number/);
});
test('EV coaching: video poker hold carries exact draw EV', () => {
  const h = getVpHoldHint([c('A','s'), c('K','s'), c('Q','s'), c('J','s'), c('9','h')], 'jacksorbetter');
  assert.deepEqual(h.hold, [0, 1, 2, 3]);
  assert.equal(typeof h.ev, 'number');
  assert.ok(h.ev > 0.5, `4-to-royal EV should be strongly positive, got ${h.ev}`);
  assert.match(h.whyEv, /Exact EV/);
});
