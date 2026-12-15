import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSeededRng,
  tournamentSeedKey,
  generateTournamentCode,
  createTournament,
  scoreTournamentRound,
  encodeSetupCode,
  decodeSetupCode,
  encodeResultCode,
  decodeResultCode,
  normalizeTournamentCode,
} from '../src/lib/tournament.js';
import { create6DeckShoe, getBjCutCard } from '../src/lib/casino/cards.jsx';

const label = (shoe) => shoe.map((card) => `${card.rank}${card.suit}`).join(' ');

test('seeded rng reproduces the same sequence for the same seed', () => {
  const a = createSeededRng('blackjack|fair|TABC12');
  const b = createSeededRng('blackjack|fair|TABC12');
  const seqA = Array.from({ length: 10 }, () => a());
  const seqB = Array.from({ length: 10 }, () => b());
  assert.deepEqual(seqA, seqB);
});

test('seeded shoe is identical across two players with the same seed', () => {
  const key = tournamentSeedKey({ game: 'blackjack', mode: 'fair', code: 'TZZ999' });
  const shoeA = create6DeckShoe(createSeededRng(key));
  const shoeB = create6DeckShoe(createSeededRng(key));
  assert.equal(shoeA.length, 312);
  assert.equal(label(shoeA), label(shoeB));
  const other = create6DeckShoe(createSeededRng(tournamentSeedKey({ game: 'blackjack', mode: 'fair', code: 'TAA111' })));
  assert.notEqual(label(shoeA), label(other));
});

test('cut card is seeded too', () => {
  const a = getBjCutCard(false, false, createSeededRng('k'));
  const b = getBjCutCard(false, false, createSeededRng('k'));
  assert.equal(a, b);
});

test('codes are short, unambiguous and normalize cleanly', () => {
  const code = generateTournamentCode(createSeededRng('seed'));
  assert.match(code, /^T[A-Z2-9]{5}$/);
  assert.equal(normalizeTournamentCode(' t-ab c12 '), 'TAB C12'.replace(' ', ''));
});

test('setup and result codes round-trip', () => {
  const t = createTournament({ code: 'TABC12', game: 'spanish21', mode: 'unfair', rounds: 50 });
  const setup = decodeSetupCode(encodeSetupCode(t));
  assert.deepEqual(
    { code: setup.code, game: setup.game, mode: setup.mode, rounds: setup.rounds },
    { code: 'TABC12', game: 'spanish21', mode: 'unfair', rounds: 50 },
  );
  let finished = t;
  for (let i = 0; i < 50; i += 1) finished = scoreTournamentRound(finished, i % 3 === 0 ? -10 : 25);
  assert.equal(finished.finished, true);
  const result = decodeResultCode(encodeResultCode(finished));
  assert.equal(result.code, 'TABC12');
  assert.equal(result.played, 50);
  assert.equal(result.net, finished.net);
});

test('scoring stops at the round target and ignores further rounds', () => {
  let t = createTournament({ code: 'TX1', game: 'blackjack', mode: 'fair', rounds: 2 });
  t = scoreTournamentRound(t, 100);
  assert.equal(t.finished, false);
  t = scoreTournamentRound(t, -40);
  assert.equal(t.finished, true);
  assert.equal(t.net, 60);
  const after = scoreTournamentRound(t, 500);
  assert.equal(after.net, 60);
});

test('bad codes decode to null instead of throwing', () => {
  assert.equal(decodeSetupCode('nonsense'), null);
  assert.equal(decodeResultCode('TCS-@@@'), null);
  assert.equal(decodeResultCode(''), null);
});
