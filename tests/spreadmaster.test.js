import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyChallengeState, getChallengeGroups, recordReddogHand } from '../src/lib/casino/challenges';

const raisedWin = (s, spread) => recordReddogHand(s, { outcome: 'win', spread, raised: 1, challengeId: 'reddog-spreads' });
const tripsWin = (s) => recordReddogHand(s, { outcome: 'win', pair: true, challengeId: 'reddog-spreads' });

test('Spread Master uses the symmetric targets and completes at 77', () => {
  let s = createEmptyChallengeState();
  const targets = [[1, 3], [2, 4], [3, 6], [4, 8], [5, 10], [6, 12], [7, 10], [8, 8], [9, 6], [10, 4], [11, 3]];
  for (const [spread, count] of targets) {
    for (let i = 0; i < count; i++) s = raisedWin(s, spread);
  }
  s = tripsWin(tripsWin(tripsWin(s)));
  // Noise that must not count: called (no raise) wins, losses, and pushes.
  s = recordReddogHand(s, { outcome: 'win', spread: 6, raised: 0, challengeId: 'reddog-spreads' });
  s = recordReddogHand(s, { outcome: 'lose', spread: 6, raised: 1, challengeId: 'reddog-spreads' });
  s = recordReddogHand(s, { outcome: 'push', challengeId: 'reddog-spreads' });

  const group = getChallengeGroups(s).find((g) => g.items.some((i) => i.id === 'reddog-spreads'));
  const item = group.items.find((i) => i.id === 'reddog-spreads');
  assert.equal(item.bankrollUnits, 175);
  assert.equal(item.total, 77);
  assert.equal(item.done, 77);
  assert.equal(item.pct, 1);
  assert.equal(group.category, 'luck-games');
});

test('Spread Master ignores rounds recorded for other challenges', () => {
  const s = createEmptyChallengeState();
  const next = recordReddogHand(s, { outcome: 'win', spread: 6, raised: 1, challengeId: 'war-cards' });
  assert.equal(next.reddog.played, 0);
});
