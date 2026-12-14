import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createEmptyChallengeState,
  getChallengeGroups,
  recordReddogRound,
} from '../src/lib/casino/challenges.js';

test('Spread Master counts settled spreads at the requested targets plus 3 trips', () => {
  let s = createEmptyChallengeState();
  const settle = (spread, tripsWin = false) => { s = recordReddogRound(s, { spread, tripsWin }); };
  for (let i = 0; i < 3; i += 1) settle(1);
  for (let i = 0; i < 4; i += 1) settle(2);
  for (let i = 0; i < 6; i += 1) settle(3);
  for (let i = 0; i < 8; i += 1) settle(4);
  for (let i = 0; i < 10; i += 1) settle(5);
  for (let i = 0; i < 12; i += 1) settle(6);
  for (let i = 0; i < 10; i += 1) settle(7);
  for (let i = 0; i < 8; i += 1) settle(8);
  for (let i = 0; i < 6; i += 1) settle(9);
  for (let i = 0; i < 4; i += 1) settle(10);
  for (let i = 0; i < 3; i += 1) settle(11);
  settle(0, true);
  settle(0, true);
  settle(0, true);
  settle(0); // consecutive/pair non-trips rounds do not advance spread keys

  const group = getChallengeGroups(s).find((g) => g.game === 'Red Dog');
  assert.ok(group, 'Red Dog challenge group exists');
  const item = group.items[0];
  assert.equal(item.id, 'reddog-spread-master');
  assert.equal(item.total, 77);
  assert.equal(item.done, 77);
  assert.equal(item.pct, 1);
  assert.equal(group.category, 'luck-games');
});

test('Spread Master ignores rounds recorded for other challenges', () => {
  let s = createEmptyChallengeState();
  s = recordReddogRound(s, { spread: 6, challengeId: 'war-cards' });
  assert.equal(s.reddog.played, 0);
});
