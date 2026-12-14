import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createNewHeistRun } from '../src/heist/runGenerator.ts';
import {
  evaluateRound,
  GAME_OBJECTIVE_TARGETS,
} from '../src/heist/evaluators/evaluatorEngine.ts';
import {
  applyMutatorTargetAdjustment,
  mutatorEligibleOn,
} from '../src/heist/mutators.ts';

function blackjackState(mutator) {
  const run = createNewHeistRun(4242);
  run.wings.spades.activeGameIds = ['blackjack'];
  run.gameObjectives.blackjack = {
    A: { type: 'A', current: 0, target: 100, streak: 0, completed: false },
    B: { type: 'B', current: 0, target: 5, streak: 0, completed: false },
    C: { type: 'C', current: 0, target: 5, streak: 0, completed: false },
    D: { type: 'D', current: 0, target: 5, streak: 0, completed: false },
  };
  run.gameMutators = { blackjack: mutator };
  run.gameRoundsPlayed = {};
  // No curses/perks interference (min bet from registry).
  run.activeCurses = [];
  run.activePerks = [];
  return run;
}

function naturalOutcome({ sideBet = 0, rawMainNet = 15 } = {}) {
  return {
    mainBet: 10,
    sideBet,
    rawMainNet,
    rawSideNet: 0,
    hands: [
      {
        cards: [
          { rank: 'A', suit: 'h' },
          { rank: 'K', suit: 'd' },
        ],
        outcome: 'BLACKJACK',
      },
    ],
    dealer: { total: 20, isBust: false },
    dealerTotal: 20,
  };
}

test('Heist targets are jittered per run but deterministic per seed', () => {
  const a = createNewHeistRun(777);
  const b = createNewHeistRun(777);
  assert.deepEqual(a.gameObjectives, b.gameObjectives);
  assert.deepEqual(a.gameMutators, b.gameMutators);

  for (let seed = 1; seed <= 25; seed += 1) {
    const run = createNewHeistRun(seed);
    for (const [gameId, targets] of Object.entries(GAME_OBJECTIVE_TARGETS)) {
      const objectives = run.gameObjectives[gameId];
      if (!objectives) continue;
      const mutator = run.gameMutators?.[gameId] ?? null;
      for (const objType of ['A', 'B', 'C', 'D']) {
        const base = targets[objType];
        const target = objectives[objType].target;
        assert.ok(target > 0, `${gameId} ${objType} seed ${seed}`);
        if (mutator && mutator.objective === objType && mutator.mutatorId === 'short_stack') {
          assert.ok(target <= base * 0.36, `short stack ${gameId} ${objType} ${target}/${base}`);
        } else if (mutator && mutator.objective === objType && mutator.mutatorId === 'streak') {
          assert.ok(target <= base * 0.5, `streak ${gameId} ${objType} ${target}/${base}`);
        } else {
          // Integer rounding slack matters on tiny bases (e.g. base 4).
          assert.ok(
            target >= base * 0.65 - 1 && target <= base * 1.45 + 1,
            `${gameId} ${objType} seed ${seed}: ${target} vs base ${base}`,
          );
        }
      }
    }
  }
});

test('Heist rolled mutators only land on eligible objectives', () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    const run = createNewHeistRun(seed);
    for (const [gameId, mutator] of Object.entries(run.gameMutators ?? {})) {
      assert.ok(
        mutatorEligibleOn(mutator.mutatorId, gameId, mutator.objective),
        `${mutator.mutatorId} on ${gameId} ${mutator.objective} seed ${seed}`,
      );
    }
  }
});

test('Heist mutator target adjustments', () => {
  assert.equal(
    applyMutatorTargetAdjustment(1000, { objective: 'A', mutatorId: 'short_stack' }, 'A'),
    250,
  );
  assert.equal(
    applyMutatorTargetAdjustment(30, { objective: 'B', mutatorId: 'streak' }, 'B'),
    10,
  );
  assert.equal(
    applyMutatorTargetAdjustment(30, { objective: 'B', mutatorId: 'streak' }, 'C'),
    30,
  );
  assert.equal(applyMutatorTargetAdjustment(30, null, 'B'), 30);
});

test('Heist Purist mutator blocks rounds with a side bet', () => {
  let state = blackjackState({ objective: 'B', mutatorId: 'purist' });
  state = evaluateRound(state, 'blackjack', naturalOutcome({ sideBet: 5 }));
  assert.equal(state.gameObjectives.blackjack.B.current, 0);
  state = evaluateRound(state, 'blackjack', naturalOutcome({ sideBet: 0 }));
  assert.equal(state.gameObjectives.blackjack.B.current, 1);
});

test('Heist Streak mutator counts 3 in a row as 1 and resets on a loss', () => {
  let state = blackjackState({ objective: 'B', mutatorId: 'streak' });
  state = evaluateRound(state, 'blackjack', naturalOutcome());
  state = evaluateRound(state, 'blackjack', naturalOutcome());
  assert.equal(state.gameObjectives.blackjack.B.current, 0);
  // A losing round (no natural) resets the streak.
  state = evaluateRound(state, 'blackjack', {
    mainBet: 10,
    sideBet: 0,
    rawMainNet: -10,
    rawSideNet: 0,
    hands: [{ cards: [{ rank: '10', suit: 'h' }, { rank: '7', suit: 'd' }], outcome: 'LOSE' }],
    dealer: { total: 19, isBust: false },
  });
  state = evaluateRound(state, 'blackjack', naturalOutcome());
  state = evaluateRound(state, 'blackjack', naturalOutcome());
  assert.equal(state.gameObjectives.blackjack.B.current, 0);
  state = evaluateRound(state, 'blackjack', naturalOutcome());
  assert.equal(state.gameObjectives.blackjack.B.current, 1);
});

test('Heist Cold Start mutator stops credit after 60 rounds', () => {
  let state = blackjackState({ objective: 'B', mutatorId: 'cold_start' });
  state.gameRoundsPlayed = { blackjack: 60 };
  state = evaluateRound(state, 'blackjack', naturalOutcome());
  assert.equal(state.gameObjectives.blackjack.B.current, 0);
  assert.equal(state.gameRoundsPlayed.blackjack, 61);
});
