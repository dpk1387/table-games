import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyChallengeState,
  getChallengeById,
  recordHcfRound,
  recordCasinoHoldemHand,
  recordReddogHand,
  CH_RANK_KEYS,
  REDDOG_CHALLENGE_KEYS,
} from '../src/lib/casino/challenges';
import { normalizeChipHistory } from '../src/lib/casinoSessionStore';
import { createNewHeistRun } from '../src/heist/runGenerator';
import { settleRoundBankroll } from '../src/heist/modifierEngine';
import { evaluateRound } from '../src/heist/evaluators/evaluatorEngine';

test('Flush Royalty (hcf-flushes) has 99 target completions with 3 for 6+ flushes, 20 Flush Bonus, 7 SF Bonus', () => {
  const empty = createEmptyChallengeState();
  const challenge = getChallengeById(empty, 'hcf-flushes');
  assert.ok(challenge, 'hcf-flushes challenge should exist');
  assert.equal(challenge.total, 99);
  assert.equal(challenge.bankrollUnits, 250);

  const sfBonusKey = challenge.keys.find((k) => k.key === 'sf-bonus');
  assert.ok(sfBonusKey, 'sf-bonus key should exist');
  assert.equal(sfBonusKey.label, 'SF Bonus Win');
  assert.equal(sfBonusKey.target, 7);

  const flushBonusKey = challenge.keys.find((k) => k.key === 'flush-bonus');
  assert.ok(flushBonusKey, 'flush-bonus key should exist');
  assert.equal(flushBonusKey.target, 20);

  const sixSpade = challenge.keys.find((k) => k.key === '6-s');
  assert.ok(sixSpade, '6-s key should exist');
  assert.equal(sixSpade.target, 3);

  const fiveSpade = challenge.keys.find((k) => k.key === '5-s');
  assert.ok(fiveSpade, '5-s key should exist');
  assert.equal(fiveSpade.target, 5);

  let state = empty;
  // Record 3 wins for 6-card spades
  for (let i = 0; i < 3; i++) {
    state = recordHcfRound(state, {
      mainWon: true,
      flushLength: 6,
      flushSuit: 's',
      challengeId: 'hcf-flushes',
    });
  }
  assert.equal(state.hcf.flushes['6-s'], 3);
  assert.equal(state.hcf.flushesAt['6-s'], 3);
});

test('Casino Holdem Challenge (casinoholdem-ranks) has 69 targets and tracks 2x call wins by rank', () => {
  const empty = createEmptyChallengeState();
  const challenge = getChallengeById(empty, 'casinoholdem-ranks');
  assert.ok(challenge, 'casinoholdem-ranks challenge should exist');
  assert.equal(challenge.total, 69);
  assert.equal(challenge.bankrollUnits, 250);
  assert.equal(challenge.gameKey, 'casinoholdem');

  const sfRfKey = challenge.keys.find((k) => k.key === 'sf_rf');
  assert.ok(sfRfKey, 'sf_rf key should exist');
  assert.equal(sfRfKey.label, 'SF/RF');
  assert.equal(sfRfKey.target, 1);

  const quadsKey = challenge.keys.find((k) => k.key === 'quads');
  assert.equal(quadsKey.target, 3);

  const fullHouseKey = challenge.keys.find((k) => k.key === 'fullhouse');
  assert.equal(fullHouseKey.target, 5);

  const pairKey = challenge.keys.find((k) => k.key === 'pair');
  assert.equal(pairKey.target, 10);

  let state = empty;

  // A fold should NOT advance ranks
  state = recordCasinoHoldemHand(state, {
    pHand: { category: 1, name: 'Pair' },
    summaryText: 'FOLDED',
    bets: { ante: 1, call: 0 },
    isFold: true,
    challengeId: 'casinoholdem-ranks',
  });
  assert.equal(state.casinoholdem.ranks['pair'] || 0, 0);

  // A loss should NOT advance ranks
  state = recordCasinoHoldemHand(state, {
    pHand: { category: 1, name: 'Pair' },
    summaryText: 'LOSS',
    bets: { ante: 1, call: 2 },
    isFold: false,
    challengeId: 'casinoholdem-ranks',
  });
  assert.equal(state.casinoholdem.ranks['pair'] || 0, 0);

  // A win without 2x call should NOT advance ranks
  state = recordCasinoHoldemHand(state, {
    pHand: { category: 1, name: 'Pair' },
    summaryText: 'WIN',
    bets: { ante: 1, call: 1 },
    isFold: false,
    challengeId: 'casinoholdem-ranks',
  });
  assert.equal(state.casinoholdem.ranks['pair'] || 0, 0);

  // A win with 2x call should advance ranks
  state = recordCasinoHoldemHand(state, {
    pHand: { category: 1, name: 'Pair' },
    summaryText: 'WIN',
    bets: { ante: 1, call: 2 },
    isFold: false,
    challengeId: 'casinoholdem-ranks',
  });
  assert.equal(state.casinoholdem.ranks['pair'], 1);

  // A Straight Flush (category 8) and Royal Flush (category 9) both advance sf_rf
  state = recordCasinoHoldemHand(state, {
    pHand: { category: 8, name: 'Straight Flush' },
    summaryText: 'WIN',
    bets: { ante: 2, call: 4 },
    isFold: false,
    challengeId: 'casinoholdem-ranks',
  });
  assert.equal(state.casinoholdem.ranks['sf_rf'], 1);
  assert.equal(state.casinoholdem.ranksAt['sf_rf'], 5); // 5th played hand
});

test('Red Dog Challenge (reddog-spreads) has 88 targets across spreads and 3 of a Kind', () => {
  const empty = createEmptyChallengeState();
  const challenge = getChallengeById(empty, 'reddog-spreads');
  assert.ok(challenge, 'reddog-spreads challenge should exist');
  assert.equal(challenge.total, 88);
  assert.equal(challenge.bankrollUnits, 175);
  assert.equal(challenge.gameKey, 'reddog');

  const tripsKey = challenge.keys.find((k) => k.key === 'trips');
  assert.ok(tripsKey, 'trips key should exist');
  assert.equal(tripsKey.label, '3 of a Kind');
  assert.equal(tripsKey.target, 2);

  const spread7Key = challenge.keys.find((k) => k.key === '7');
  assert.equal(spread7Key.target, 10);

  const spread4Key = challenge.keys.find((k) => k.key === '4');
  assert.equal(spread4Key.target, 8);

  const spread1Key = challenge.keys.find((k) => k.key === '1');
  assert.equal(spread1Key.target, 3);

  let state = empty;

  // Win on spread 7 without a raise (raised: 0) should NOT count
  state = recordReddogHand(state, {
    outcome: 'win',
    spread: 7,
    pair: false,
    raised: 0,
    challengeId: 'reddog-spreads',
  });
  assert.equal(state.reddog.outcomes['7'] || 0, 0);

  // Win on spread 7 with a raise should count
  state = recordReddogHand(state, {
    outcome: 'win',
    spread: 7,
    pair: false,
    raised: 1,
    challengeId: 'reddog-spreads',
  });
  assert.equal(state.reddog.outcomes['7'], 1);

  // 3 of a Kind payout (pair dealt, 3rd card matched) should count towards trips
  state = recordReddogHand(state, {
    outcome: 'win',
    spread: null,
    pair: true,
    raised: 0,
    challengeId: 'reddog-spreads',
  });
  assert.equal(state.reddog.outcomes['trips'], 1);

  // Missed pair (push) should NOT count towards trips
  state = recordReddogHand(state, {
    outcome: 'push',
    spread: null,
    pair: true,
    raised: 0,
    challengeId: 'reddog-spreads',
  });
  assert.equal(state.reddog.outcomes['trips'], 1);
});

test('normalizeChipHistory keeps full history beyond 1000 rounds when maxLen is null', () => {
  const longHistory = Array.from({ length: 1500 }, (_, i) => 1000 + i);
  const normalized = normalizeChipHistory(longHistory, 1000, 2499);
  assert.equal(normalized.length, 1500);
  assert.equal(normalized[0], 1000);
  assert.equal(normalized[1499], 2499);
});

test('Heist modifier and evaluator maintain chipHistory and roundsPlayed across rounds', () => {
  let run = createNewHeistRun(12345);
  assert.deepEqual(run.chipHistory, [7000]);
  assert.equal(run.roundsPlayed, 0);

  // Settle round with +100 profit
  run = settleRoundBankroll(run, 'blackjack', 100, 0, 100, 0);
  assert.deepEqual(run.chipHistory, [7000, 7100]);
  assert.equal(run.roundsPlayed, 1);

  // Settle another round with -50 profit
  run = settleRoundBankroll(run, 'blackjack', 50, 0, -50, 0);
  assert.deepEqual(run.chipHistory, [7000, 7100, 7050]);
  assert.equal(run.roundsPlayed, 2);
});
