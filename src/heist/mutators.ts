import type { HeistMutatorId, ObjectiveType } from './types';

/**
 * Per-run objective mutators: one objective on a sampled table can carry a
 * constraint for the whole run. Rounds that break the constraint still pay
 * out normally — they just earn no credit toward that objective.
 */

export const MUTATOR_META: Readonly<
  Record<HeistMutatorId, { name: string; short: string; description: string }>
> = {
  short_stack: {
    name: 'Short Stack',
    short: 'Short Stack · min bets only',
    description:
      'Only rounds wagered at the table minimum count. Target cut to 25%.',
  },
  purist: {
    name: 'Purist',
    short: 'Purist · no side bets',
    description: 'Rounds with any side bet placed earn no credit.',
  },
  side_action_required: {
    name: 'Side-Action Table',
    short: 'Side-Action · side bet every round',
    description: 'A side bet must be placed every round for credit.',
  },
  no_aggressive_actions: {
    name: 'No Aggression',
    short: 'No Aggression · no doubles/raises',
    description: 'Doubling, raising or switching voids credit for the round.',
  },
  full_send: {
    name: 'Full Send',
    short: 'Full Send · aggression required',
    description:
      'Credit only on rounds where you double, raise, switch or go to war.',
  },
  no_bailouts: {
    name: 'No Bailouts',
    short: 'No Bailouts · no surrender/fold',
    description: 'Surrendering or folding anywhere in the round voids credit.',
  },
  firm_finish: {
    name: 'Firm Finish',
    short: 'Firm Finish · dealer must stand',
    description:
      'No credit when the dealer busts or fails to qualify — beat a standing hand.',
  },
  streak: {
    name: 'Streak',
    short: 'Streak · 3 in a row = 1',
    description:
      'Progress counts 3 consecutive qualifying rounds as 1. A loss resets the streak; pushes and non-qualifying wins leave it alone.',
  },
  cold_start: {
    name: 'Cold Start',
    short: 'Cold Start · first 60 rounds',
    description:
      'Only the first 60 rounds played on this table count toward the objective. The only escapes are Pair Peek (50% chance it fails to remove this) or Target Trim if your progress already clears the trimmed target.',
  },
};

export const MUTATOR_IDS = Object.keys(MUTATOR_META) as HeistMutatorId[];

/** Games whose rounds carry no meaningful side-bet amount. */
const NO_SIDE_BET_GAMES = new Set([
  'roulette',
  'craps',
  'sicbo',
  'casinowar',
  'reddog',
  'keno',
  'videopoker',
  'doubledoublebonus',
  'tripledoublebonus',
  'deuceswild',
]);

const NO_AGGRESSION_EXCLUDED: ReadonlyArray<readonly [string, ObjectiveType?]> = [
  ['blackjackswitch'],
  ['doubledownmadness'],
  ['powerblackjack'],
  ['letitride'],
  ['mississippistud'],
  ['casinowar'],
  ['baccarat'],
  ['roulette'],
  ['craps'],
  ['sicbo'],
  ['keno'],
  ['videopoker'],
  ['doubledoublebonus'],
  ['tripledoublebonus'],
  ['deuceswild'],
  ['djwild'],
  ['faceuppai'],
  ['faceuppaigow'],
];

const FULL_SEND_EXCLUDED: ReadonlyArray<readonly [string, ObjectiveType?]> = [
  ['blackjackswitch'],
  ['powerblackjack'],
  ['doubledownmadness', 'B'],
  ['doubledownmadness', 'D'],
  ['blackjack', 'B'],
  ['baccarat'],
  ['roulette'],
  ['craps'],
  ['sicbo'],
  ['keno'],
  ['videopoker'],
  ['doubledoublebonus'],
  ['tripledoublebonus'],
  ['deuceswild'],
  ['djwild'],
  ['faceuppai'],
  ['faceuppaigow'],
  ['letitride'],
  ['mississippistud'],
  ['casinoholdem', 'D'],
  ['reddog', 'D'],
];

const FIRM_FINISH_GAMES = new Set([
  'blackjack',
  'freebet',
  'spanish21',
  'blackjackswitch',
  'doubledownmadness',
  'powerblackjack',
  'ultimateth',
  'threecard',
  'caribbeanstud',
  'crazy4poker',
  'casinoholdem',
  'highcardflush',
]);

const NO_BAILOUT_GAMES = new Set([
  'blackjack',
  'freebet',
  'spanish21',
  'blackjackswitch',
  'doubledownmadness',
  'powerblackjack',
  'casinowar',
]);

function isExcluded(
  list: ReadonlyArray<readonly [string, ObjectiveType?]>,
  gameId: string,
  objType: ObjectiveType,
): boolean {
  return list.some(([g, slot]) => g === gameId && (slot === undefined || slot === objType));
}

export function mutatorEligibleOn(
  mutatorId: HeistMutatorId,
  gameId: string,
  objType: ObjectiveType,
): boolean {
  switch (mutatorId) {
    case 'short_stack':
      return objType === 'A';
    case 'purist':
      return objType !== 'C' && !NO_SIDE_BET_GAMES.has(gameId) && gameId !== 'baccarat';
    case 'side_action_required':
      return (objType === 'B' || objType === 'D') && !NO_SIDE_BET_GAMES.has(gameId);
    case 'no_aggressive_actions':
      return objType === 'B' && !isExcluded(NO_AGGRESSION_EXCLUDED, gameId, objType);
    case 'full_send':
      return (
        (objType === 'B' || objType === 'D') &&
        !isExcluded(FULL_SEND_EXCLUDED, gameId, objType)
      );
    case 'no_bailouts':
      return objType !== 'C' && NO_BAILOUT_GAMES.has(gameId);
    case 'firm_finish':
      return objType !== 'C' && FIRM_FINISH_GAMES.has(gameId);
    case 'streak':
      if (objType === 'A') return false;
      if (gameId === 'reddog' && objType === 'C') return false;
      if (gameId === 'casinowar' && objType === 'C') return false;
      return true;
    case 'cold_start':
      return true;
  }
}

export interface GameMutator {
  objective: ObjectiveType;
  mutatorId: HeistMutatorId;
}

/** ~35% of sampled tables carry one mutator on one random eligible objective. */
export function rollGameMutator(
  rng: () => number,
  gameId: string,
): GameMutator | null {
  if (rng() >= 0.35) return null;
  const options: GameMutator[] = [];
  for (const mutatorId of MUTATOR_IDS) {
    for (const objective of ['A', 'B', 'C', 'D'] as ObjectiveType[]) {
      if (mutatorEligibleOn(mutatorId, gameId, objective)) {
        options.push({ objective, mutatorId });
      }
    }
  }
  if (options.length === 0) return null;
  return options[Math.floor(rng() * options.length)] ?? null;
}

const JITTER_STEPS = [0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4] as const;

/** Per-run target jitter: 0.7x–1.4x of the base target, seeded by the run rng. */
export function jitteredTarget(
  rng: () => number,
  baseTarget: number,
  objType: ObjectiveType,
): number {
  if (baseTarget <= 0) return 0;
  const step = JITTER_STEPS[Math.floor(rng() * JITTER_STEPS.length)] ?? 1;
  const scaled = baseTarget * step;
  if (objType === 'A') {
    // A targets are profit amounts; round to 5 so small bases keep the band.
    return Math.max(5, Math.round(scaled / 5) * 5);
  }
  return Math.max(1, Math.round(scaled));
}

/** Apply the target adjustments that come with specific mutators. */
export function applyMutatorTargetAdjustment(
  target: number,
  mutator: GameMutator | null,
  objType: ObjectiveType,
): number {
  if (!mutator || mutator.objective !== objType || target <= 0) return target;
  if (mutator.mutatorId === 'short_stack') {
    return Math.max(5, Math.round((target * 0.25) / 5) * 5);
  }
  if (mutator.mutatorId === 'streak') {
    return Math.max(1, Math.ceil(target / 3));
  }
  return target;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Recursive scan for aggression markers (doubles, switches, raises) anywhere
 * in the adapted round outcome. Ignores declarative keys (targets, limits).
 */
export function outcomeHasAggression(
  outcome: UnknownRecord,
  gameId: string,
  depth = 0,
): boolean {
  if (depth > 6) return false;
  for (const [key, value] of Object.entries(outcome)) {
    const lower = key.toLowerCase();
    const declarative = /target|required|allowed|eligible|available|limit|max/.test(lower);
    if (!declarative && /doubl|switch/.test(lower)) {
      if (value === true || (typeof value === 'number' && value > 0)) return true;
    }
    if (Array.isArray(value)) {
      if (value.some((item) => isRecord(item) && outcomeHasAggression(item, gameId, depth + 1))) {
        return true;
      }
    } else if (isRecord(value)) {
      if (outcomeHasAggression(value, gameId, depth + 1)) return true;
    }
  }

  if (gameId === 'casinowar') {
    const text = String(outcome.summaryText ?? '').toUpperCase();
    if (text.includes('WAR')) return true;
  }

  const bets = isRecord(outcome.bets) ? outcome.bets : undefined;
  if (bets) {
    const num = (k: string) => (typeof bets[k] === 'number' ? (bets[k] as number) : 0);
    const ante = num('ante');
    if (num('play') > 0 && num('play') > ante) return true;
    if (num('raise') > 0 || num('call') > 0) return true;
    if (gameId === 'letitride' && (num('bet1') > 0 || num('bet2') > 0 || num('bet3') > 0)) {
      return true;
    }
  }
  if (outcome.raised === true) return true;
  return false;
}

export function outcomeHasBailout(outcome: UnknownRecord, depth = 0): boolean {
  if (depth > 6) return false;
  for (const [key, value] of Object.entries(outcome)) {
    const lower = key.toLowerCase();
    if (/surrender|isfold|folded/.test(lower) && value === true) return true;
    if (Array.isArray(value)) {
      if (value.some((item) => isRecord(item) && outcomeHasBailout(item, depth + 1))) {
        return true;
      }
    } else if (isRecord(value)) {
      if (outcomeHasBailout(value, depth + 1)) return true;
    }
  }
  return false;
}

export function dealerFinishedFirm(outcome: UnknownRecord): boolean {
  if (outcome.dealerBusted === true || outcome.dealerBust === true) return false;
  if (outcome.dealerQualified === false) return false;
  return true;
}

export function isLossOutcome(outcome: UnknownRecord): boolean {
  const mainNet = typeof outcome.rawMainNet === 'number' ? outcome.rawMainNet : 0;
  const sideNet = typeof outcome.rawSideNet === 'number' ? outcome.rawSideNet : 0;
  if (mainNet + sideNet < 0) return true;
  if (outcome.lost === true) return true;
  const label = String(outcome.outcome ?? '').toLowerCase();
  return label === 'lose' || label === 'lost' || label === 'loss';
}

export interface MutatorRoundContext {
  gameId: string;
  /** 1-based count of rounds played on this table including this one. */
  roundNumber: number;
  /** Effective table-minimum main bet (includes curse hikes). */
  minBet: number;
  mainBet: number;
  sideBet: number;
}

/** Whether a round that earned raw ticks is allowed to credit them. */
export function mutatorAllowsRound(
  mutatorId: HeistMutatorId,
  outcome: UnknownRecord,
  ctx: MutatorRoundContext,
): boolean {
  switch (mutatorId) {
    case 'short_stack':
      return ctx.mainBet <= ctx.minBet;
    case 'purist':
      return ctx.sideBet <= 0;
    case 'side_action_required':
      return ctx.sideBet > 0;
    case 'no_aggressive_actions':
      return !outcomeHasAggression(outcome, ctx.gameId);
    case 'full_send':
      return outcomeHasAggression(outcome, ctx.gameId);
    case 'no_bailouts':
      return !outcomeHasBailout(outcome);
    case 'firm_finish':
      return dealerFinishedFirm(outcome);
    case 'streak':
      return true;
    case 'cold_start':
      return ctx.roundNumber <= 60;
  }
}
