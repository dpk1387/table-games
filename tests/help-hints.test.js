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
  assert.equal(getBlackjackHint([c('A'), c('7')], '9').action, 'Hit'); // WoO S17: soft 18 hits vs 9, 10 and Ace
  assert.equal(getBlackjackHint([c('A'), c('7')], '10').action, 'Hit');
  assert.equal(getBlackjackHint([c('A'), c('7')], 'A').action, 'Hit');
  assert.equal(getBlackjackHint([c('A'), c('7')], '8').action, 'Stand');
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

test('red dog: raise only +EV wide spreads (7-11), call narrow ones', () => {
  assert.match(getRedDogHint([c('9'), c('5')]).action, /^Call$/);
  assert.match(getRedDogHint([c('2'), c('K')]).action, /Raise 1x/);
  assert.match(getRedDogHint([c('9'), c('8')]).action, /No raise/);
  // 7-11 is the threshold: spread 6 still calls, spread 7 raises.
  assert.equal(getRedDogHint([c('3'), c('10')]).action, 'Call');
  assert.equal(getRedDogHint([c('2'), c('10')]).action, 'Raise 1x');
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

test('uth: preflop 4x range matches the 33+/A/K2s+/K5o+/Q6s+/Q8o+/J8s+/JTo chart', () => {
  const off = (a, b) => [c(a, 's'), c(b, 'h')];
  const four = (a, b) => assert.equal(getUthHint(off(a, b), [], 'preflop').action, 'Play 4x', `${a}${b}o`);
  const notFour = (a, b) => assert.notEqual(getUthHint(off(a, b), [], 'preflop').action, 'Play 4x', `${a}${b}o`);
  const suited = (a, b) => assert.equal(getUthHint([c(a, 'h'), c(b, 'h')], [], 'preflop').action, 'Play 4x', `${a}${b}s`);
  const notSuited = (a, b) => assert.notEqual(getUthHint([c(a, 'h'), c(b, 'h')], [], 'preflop').action, 'Play 4x', `${a}${b}s`);
  // Offsuit: KJo / K5o / Q8o / JTo raise; K4o / Q7o / Q5o / J7o / T9o do not.
  four('K', 'J'); four('K', '5'); four('Q', '8'); four('J', '10'); four('A', '2'); four('3', '3');
  notFour('K', '4'); notFour('Q', '7'); notFour('Q', '5'); notFour('J', '7'); notFour('10', '9'); notFour('2', '2');
  // Suited: K2s / Q6s / J8s raise; Q5s / J7s / T8s / 98s do not.
  suited('K', '2'); suited('Q', '6'); suited('J', '8');
  notSuited('Q', '5'); notSuited('J', '7'); notSuited('10', '8'); notSuited('9', '8');
});

test('uth: advantage mode never advises 3x on the flop', () => {
  const hint = getUthHint([c('7'), c('2', 'h')], [c('K'), c('9', 'd'), c('9')], 'flop', { isAdvantage: true });
  assert.equal(hint.action, 'Play 2x');
  const turn = getUthHint([c('K'), c('K', 'h')], [c('K', 'd'), c('9', 'd'), c('4'), c('5')], 'turn', { isAdvantage: true });
  assert.equal(turn.action, 'Play 2x');
});

test('uth: pocket deuces check their flopped two pair, other two pair raises 2x', () => {
  const board = [c('K', 'd'), c('K', 'h'), c('7', 'c')];
  assert.equal(getUthHint([c('2'), c('2', 'h')], board, 'flop').action, 'Check');
  assert.equal(getUthHint([c('9'), c('9', 'h')], board, 'flop').action, 'Play 2x');
  // Pocket deuces that flop a set / straight still raise.
  const tripBoard = [c('2', 'd'), c('K', 'h'), c('7', 'c')];
  assert.equal(getUthHint([c('2'), c('2', 'h')], tripBoard, 'flop').action, 'Play 2x');
});

test('uth: turn 2x is Advantage-only, so non-Advantage turn hints check', () => {
  const board = [c('K', 'd'), c('9', 'd'), c('4'), c('5')];
  assert.equal(getUthHint([c('K'), c('K', 'h')], board, 'turn', { isAdvantage: true }).action, 'Play 2x');
  assert.equal(getUthHint([c('K'), c('K', 'h')], board, 'turn').action, 'Check');
  assert.equal(getUthHint([c('K'), c('K', 'h')], board, 'flop').action, 'Play 2x');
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
  assert.match(H.getRedDogHint([c('2'), c('J')], 9, { isAdvantage: true }).action, /Raise 2x/);
  assert.match(H.getRedDogHint([c('2'), c('J')], 9).action, /Raise 1x/);
  assert.match(H.getRedDogHint([c('9'), c('5')], 3).action, /^Call$/);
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

test('let it ride: WoO keep list (3-card suited draws, 4-card flush/straight draws)', () => {
  // suited 9-10-J: three suited in a row -> keep all three bets
  assert.match(getLetItRideHint([c('9', 'h'), c('10', 'h'), c('J', 'h')], 0).action, /Play/);
  // suited A-2-3 is the exception -> pull
  assert.match(getLetItRideHint([c('A', 'h'), c('2', 'h'), c('3', 'h')], 0).action, /Pull/);
  // three to a royal (suited 10-J-K) -> keep
  assert.match(getLetItRideHint([c('10', 's'), c('J', 's'), c('K', 's')], 0).action, /Play/);
  // four-flush after 4 cards -> keep
  assert.match(getLetItRideHint([c('2', 'h'), c('7', 'h'), c('9', 'h'), c('K', 'h')], 1).action, /Play/);
  // four to an outside straight with 4 cards -> keep
  assert.match(getLetItRideHint([c('7', 's'), c('8', 'h'), c('9', 'd'), c('10', 'c')], 1).action, /Play/);
  // 4-card small pair -> pull one
  assert.match(getLetItRideHint([c('9', 's'), c('9', 'h'), c('K', 'd'), c('4', 'c')], 1).action, /Pull/);
});

test('hints audit: Mississippi low pair 3x and suited 6-5, Caribbean flush draw, soft 18', () => {
  // WoO Mississippi Stud: 2 low cards -> Raise 3x with ANY pair; Raise 1x with >=2 points or suited 6-5
  assert.match(getMississippiHint([c('2', 's'), c('2', 'h')], 1).action, /3x/);
  assert.match(getMississippiHint([c('7', 's'), c('3', 'h')], 1).action, /Fold/); // 1 point: under 2 -> fold
  assert.match(getMississippiHint([c('7', 's'), c('8', 'h')], 1).action, /1x/);  // 2 points -> 1x
  assert.match(getMississippiHint([c('6', 's'), c('5', 's')], 1).action, /1x/);
  assert.match(getMississippiHint([c('2', 's'), c('4', 'h')], 1).action, /Fold/);
});
