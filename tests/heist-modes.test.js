import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewHeistRun } from '../src/heist/runGenerator.ts';
import { heistModeLabel } from '../src/heist/types.ts';

test('Heist runs carry the House Rules mode chosen at creation', () => {
  for (const mode of ['advantage', 'fair', 'unfair', 'rigged']) {
    const run = createNewHeistRun(4242, mode);
    assert.equal(run.houseRulesMode, mode);
    assert.equal(heistModeLabel(run.houseRulesMode), mode[0].toUpperCase() + mode.slice(1));
  }
});

test('Heist runs default to Fair rules and label legacy saved runs as Fair', () => {
  assert.equal(createNewHeistRun(7).houseRulesMode, 'fair');
  assert.equal(heistModeLabel(undefined), 'Fair');
});
