import {
  GAME_REGISTRY,
  MAX_EQUIPPED_VAULT_CARDS,
  PERK_VALUES,
  STARTING_BANKROLL,
} from '../config';
import { settleRoundBankroll, unlockBaseCard } from '../modifierEngine';
import type {
  GameObjectiveProgress,
  HeistDealerLogEntry,
  HeistRunState,
  ObjectiveType,
  VaultCardState,
  VaultRank,
  WingId,
} from '../types';

import { SPADES_EVALUATORS, SPADES_OBJECTIVE_TARGETS } from './spadesWing';
import {
  HEARTS_WING_EVALUATORS,
  HEARTS_WING_OBJECTIVE_TARGETS,
} from './heartsWing';
import {
  CLUBS_WING_EVALUATORS,
  CLUBS_WING_OBJECTIVE_TARGETS,
} from './clubsWing';
import {
  DIAMONDS_WING_EVALUATORS,
  DIAMONDS_WING_OBJECTIVE_TARGETS,
} from './diamondsWing';

const WINGS: readonly WingId[] = ['spades', 'hearts', 'clubs', 'diamonds'];
const OBJECTIVE_TYPES: readonly ObjectiveType[] = ['A', 'B', 'C', 'D'];
const VAULT_ROLLING_WINDOW_SIZE = 10;

export interface GameEvaluatorResult {
  ticksEarned: Record<ObjectiveType, number>;
  resetStreaks?: ObjectiveType[];
  logEvents?: string[];
  metadataUpdates?: Partial<Record<ObjectiveType, Record<string, unknown>>>;
}

export type GameEvaluatorFn = (
  roundOutcome: Record<string, unknown>,
  currentObjectives?: Record<ObjectiveType, GameObjectiveProgress>,
) => GameEvaluatorResult;

export interface HeistCompletionStatus {
  unlockedBaseCount: number;
  unlockedVaultCount: number;
  totalUnlocked: number;
  isDeckCleared: boolean;
  isVictory: boolean;
  bankrollDelta: number;
  lockdownActive: boolean;
}

/**
 * Central registry mapping each gameId to its A/B/C/D round evaluator.
 * Populated incrementally by game-specific evaluator batches.
 */
export const GAME_EVALUATOR_REGISTRY: Record<string, GameEvaluatorFn> = {
  ...SPADES_EVALUATORS,
  ...HEARTS_WING_EVALUATORS,
  ...CLUBS_WING_EVALUATORS,
  ...DIAMONDS_WING_EVALUATORS,
};

export const GAME_OBJECTIVE_TARGETS: Record<string, Record<ObjectiveType, number>> = {
  ...SPADES_OBJECTIVE_TARGETS,
  ...HEARTS_WING_OBJECTIVE_TARGETS,
  ...CLUBS_WING_OBJECTIVE_TARGETS,
  ...DIAMONDS_WING_OBJECTIVE_TARGETS,
};

export function registerGameEvaluator(
  gameId: string,
  evaluator: GameEvaluatorFn,
  targets?: Record<ObjectiveType, number>,
): void {
  GAME_EVALUATOR_REGISTRY[gameId] = evaluator;
  if (targets) {
    GAME_OBJECTIVE_TARGETS[gameId] = { ...targets };
  }
}

export function registerGameEvaluators(
  evaluators: Readonly<Record<string, GameEvaluatorFn>>,
  targetsByGame?: Readonly<Record<string, Record<ObjectiveType, number>>>,
): void {
  for (const [gameId, evaluator] of Object.entries(evaluators)) {
    GAME_EVALUATOR_REGISTRY[gameId] = evaluator;
  }
  if (targetsByGame) {
    for (const [gameId, targets] of Object.entries(targetsByGame)) {
      GAME_OBJECTIVE_TARGETS[gameId] = { ...targets };
    }
  }
}

function readInt(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  return fallback;
}

function findWingForGame(state: HeistRunState, gameId: string): WingId {
  for (const wing of WINGS) {
    if (state.wings[wing]?.activeGameIds.includes(gameId)) {
      return wing;
    }
  }
  return GAME_REGISTRY[gameId]?.wing ?? 'spades';
}

function hasUnlockedProgressAccelerator(state: HeistRunState, wingId: WingId): boolean {
  return state.baseCards.some(
    (c) =>
      c.isUnlocked &&
      c.targetWing === wingId &&
      c.kind === 'perk' &&
      c.effectId === 'progress_accelerator',
  );
}

function getWingTotalTicks(state: HeistRunState, wingId: WingId): number {
  const activeIds = state.wings[wingId]?.activeGameIds ?? [];
  let sum = 0;
  for (const gid of activeIds) {
    const objMap = state.gameObjectives[gid];
    if (!objMap) continue;
    for (const objType of OBJECTIVE_TYPES) {
      sum += objMap[objType]?.current ?? 0;
    }
  }
  return sum;
}

export function getTotalRoundsPlayed(state: HeistRunState): number {
  return WINGS.reduce((sum, w) => sum + (state.wings[w]?.pushSaveCounter ?? 0), 0);
}

export function appendDealerLogs(
  existing: readonly HeistDealerLogEntry[],
  round: number,
  messages: readonly string[],
  isHighlight = true,
): HeistDealerLogEntry[] {
  if (messages.length === 0) {
    return [...existing];
  }
  return [
    ...existing,
    ...messages.map((text) => ({
      round,
      text,
      isHighlight,
    })),
  ];
}

function hashPairingSeed(seed: number, gameId: string): number {
  let h = seed >>> 0;
  for (let i = 0; i < gameId.length; i++) {
    h = Math.imul(h ^ gameId.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function pairingRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const objectivePairingCache = new Map<string, readonly (readonly ObjectiveType[])[]>();

/**
 * Each hosted card is tied to a pair of that game's objectives. The four objectives are
 * split into two pairs per run, deterministic for the run seed, so a card only unlocks
 * when both objectives of its pair are complete.
 */
export function getGameObjectivePairs(
  state: HeistRunState,
  gameId: string,
): readonly (readonly ObjectiveType[])[] {
  const key = `${state.seed}:${gameId}`;
  const cached = objectivePairingCache.get(key);
  if (cached) return cached;

  const rng = pairingRng(hashPairingSeed(state.seed, gameId));
  const shuffled: ObjectiveType[] = [...OBJECTIVE_TYPES];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  const pairs: readonly (readonly ObjectiveType[])[] = [
    [shuffled[0], shuffled[1]],
    [shuffled[2], shuffled[3]],
  ];
  if (objectivePairingCache.size > 500) objectivePairingCache.clear();
  objectivePairingCache.set(key, pairs);
  return pairs;
}

export function getDefaultVaultTarget(rank: VaultRank, archetype: ObjectiveType): number {
  const matrix: Record<VaultRank, Record<ObjectiveType, number>> = {
    Q: { A: 5, B: 3, C: 4, D: 3 },
    K: { A: 8, B: 4, C: 6, D: 4 },
    A: { A: 12, B: 5, C: 7, D: 5 },
  };
  return matrix[rank][archetype];
}

export function getHeistCompletionStatus(state: HeistRunState): HeistCompletionStatus {
  const unlockedBaseCount = state.baseCards.filter((c) => c.isUnlocked).length;
  const unlockedVaultCount = state.vault.cards.filter((c) => c.isUnlocked).length;
  const totalUnlocked = unlockedBaseCount + unlockedVaultCount;
  const isDeckCleared = totalUnlocked >= 52;
  const isVictory = isDeckCleared && state.bankroll > STARTING_BANKROLL;

  return {
    unlockedBaseCount,
    unlockedVaultCount,
    totalUnlocked,
    isDeckCleared,
    isVictory,
    bankrollDelta: state.bankroll - STARTING_BANKROLL,
    lockdownActive: state.vault.lockdownActive || totalUnlocked === 51,
  };
}

/**
 * Settles round bankroll first, then evaluates game-specific A/B/C/D objective ticks,
 * applies Wing-scoped progress_accelerator bonuses, unlocks satisfied hosted base cards,
 * and resets any specified objective streaks.
 */
export function evaluateRound(
  state: HeistRunState,
  gameId: string,
  roundOutcome: Record<string, unknown>,
): HeistRunState {
  const mainBet = readInt(roundOutcome.mainBet);
  const sideBet = readInt(roundOutcome.sideBet);
  const rawMainNet = readInt(roundOutcome.rawMainNet ?? roundOutcome.mainNet);
  const rawSideNet = readInt(roundOutcome.rawSideNet ?? roundOutcome.sideNet);

  let nextState = settleRoundBankroll(
    state,
    gameId,
    mainBet,
    sideBet,
    rawMainNet,
    rawSideNet,
  );

  const evaluator = GAME_EVALUATOR_REGISTRY[gameId];
  if (!evaluator) {
    return nextState;
  }

  const existingGameObjectives = nextState.gameObjectives[gameId];
  if (!existingGameObjectives) {
    return nextState;
  }

  const wingId = findWingForGame(nextState, gameId);
  const evalResult = evaluator(roundOutcome, existingGameObjectives);
  const acceleratorActive = hasUnlockedProgressAccelerator(nextState, wingId);
  const interval = PERK_VALUES.progress_accelerator_interval;

  let runningWingTicks = getWingTotalTicks(nextState, wingId);
  const updatedGameObjectives: Record<ObjectiveType, GameObjectiveProgress> = {
    ...existingGameObjectives,
  };

  for (const objType of OBJECTIVE_TYPES) {
    const prog = updatedGameObjectives[objType];
    if (!prog) continue;

    const effectiveTarget =
      prog.target > 0 ? prog.target : (GAME_OBJECTIVE_TARGETS[gameId]?.[objType] ?? 0);
    const metaPatch = evalResult.metadataUpdates?.[objType];
    const nextMeta = metaPatch ? { ...(prog.metadata ?? {}), ...metaPatch } : prog.metadata;

    const rawTicks = readInt(evalResult.ticksEarned?.[objType], 0);
    const ticks = Math.max(0, rawTicks);

    if (ticks <= 0) {
      if (effectiveTarget !== prog.target || metaPatch) {
        updatedGameObjectives[objType] = {
          ...prog,
          target: effectiveTarget,
          ...(nextMeta ? { metadata: nextMeta } : {}),
        };
      }
      continue;
    }

    let bonusTicks = 0;
    if (acceleratorActive) {
      const beforeBucket = Math.floor(runningWingTicks / interval);
      const afterBucket = Math.floor((runningWingTicks + ticks) / interval);
      bonusTicks = Math.max(0, afterBucket - beforeBucket);
    }

    const totalAdded = ticks + bonusTicks;
    runningWingTicks += totalAdded;

    const nextCurrent = prog.current + totalAdded;
    const nextStreak = prog.streak + 1;
    const isCompleted =
      prog.completed || (effectiveTarget > 0 && nextCurrent >= effectiveTarget);

    updatedGameObjectives[objType] = {
      ...prog,
      target: effectiveTarget,
      current: nextCurrent,
      streak: nextStreak,
      completed: isCompleted,
      ...(nextMeta ? { metadata: nextMeta } : {}),
    };
  }

  if (evalResult.resetStreaks && evalResult.resetStreaks.length > 0) {
    for (const objType of evalResult.resetStreaks) {
      const prog = updatedGameObjectives[objType];
      if (!prog) continue;
      updatedGameObjectives[objType] = {
        ...prog,
        streak: 0,
      };
    }
  }

  nextState = {
    ...nextState,
    gameObjectives: {
      ...nextState.gameObjectives,
      [gameId]: updatedGameObjectives,
    },
  };

  nextState = applyObjectiveCardUnlocks(nextState, gameId);

  if (
    Array.isArray(nextState.chipHistory) &&
    nextState.chipHistory.length > 0 &&
    nextState.chipHistory[nextState.chipHistory.length - 1] !== nextState.bankroll
  ) {
    const syncedHistory = [...nextState.chipHistory];
    syncedHistory[syncedHistory.length - 1] = nextState.bankroll;
    nextState = { ...nextState, chipHistory: syncedHistory };
  }

  if (evalResult.logEvents && evalResult.logEvents.length > 0) {
    nextState = {
      ...nextState,
      dealerLog: appendDealerLogs(
        nextState.dealerLog,
        getTotalRoundsPlayed(nextState),
        evalResult.logEvents,
        false,
      ),
    };
  }

  return nextState;
}

/**
 * Unlocks each hosted card whose seeded objective pair is complete. A Pair Peek
 * purchase exempts one objective from its pair, so the partner alone claims the card.
 */
export function applyObjectiveCardUnlocks(
  state: HeistRunState,
  gameId: string,
): HeistRunState {
  const objectives = state.gameObjectives[gameId];
  if (!objectives) return state;

  const hostedCards = state.baseCards
    .filter((c) => c.hostedOnGameId === gameId)
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const objectivePairs = getGameObjectivePairs(state, gameId);
  const exempt = (state.shop?.pairPeekExempt ?? [])
    .filter((e) => e.gameId === gameId)
    .map((e) => e.type);

  let next = state;
  objectivePairs.forEach((pair, idx) => {
    const card = hostedCards[idx];
    if (!card || card.isUnlocked) return;
    const required = pair.filter((objType) => !exempt.includes(objType));
    const pairComplete = required.every((objType) => objectives[objType]?.completed);
    if (pairComplete) {
      next = unlockBaseCard(next, card.id);
    }
  });
  return next;
}

/**
 * Equips an eligible Vault card from the currently active wave (Q -> K -> A),
 * enforcing MAX_EQUIPPED_VAULT_CARDS = 2.
 */
export function equipVaultCard(state: HeistRunState, cardId: string): HeistRunState {
  if (!state.vault.isOpen || !state.vault.activeWave) {
    return state;
  }

  const targetCard = state.vault.cards.find((c) => c.id === cardId);
  if (!targetCard || targetCard.isUnlocked || targetCard.completed) {
    return state;
  }

  if (targetCard.rank !== state.vault.activeWave) {
    return state;
  }

  if (state.vault.equippedCardIds.includes(cardId) || targetCard.isEquipped) {
    return state;
  }

  if (state.vault.equippedCardIds.length >= MAX_EQUIPPED_VAULT_CARDS) {
    return state;
  }

  const nextTarget =
    targetCard.target > 0
      ? targetCard.target
      : getDefaultVaultTarget(targetCard.rank, targetCard.archetype);

  return {
    ...state,
    vault: {
      ...state.vault,
      equippedCardIds: [...state.vault.equippedCardIds, cardId],
      cards: state.vault.cards.map((c) =>
        c.id === cardId ? { ...c, isEquipped: true, target: nextTarget } : c,
      ),
    },
  };
}

export function unequipVaultCard(state: HeistRunState, cardId: string): HeistRunState {
  if (!state.vault.equippedCardIds.includes(cardId)) {
    return state;
  }

  return {
    ...state,
    vault: {
      ...state.vault,
      equippedCardIds: state.vault.equippedCardIds.filter((id) => id !== cardId),
      cards: state.vault.cards.map((c) =>
        c.id === cardId ? { ...c, isEquipped: false } : c,
      ),
    },
  };
}

function doesRoundQualifyForVault(eventMeta: Record<string, unknown>): {
  qualifies: boolean;
  isPush: boolean;
  step: number;
} {
  const explicitStep = readInt(eventMeta.progressDelta ?? eventMeta.delta, 0);
  const rawMainNet = readInt(eventMeta.rawMainNet ?? eventMeta.mainNet, 0);
  const rawSideNet = readInt(eventMeta.rawSideNet ?? eventMeta.sideNet, 0);
  const totalNet = rawMainNet + rawSideNet;

  const isWin = Boolean(
    eventMeta.won ?? eventMeta.isWin ?? eventMeta.win ?? (totalNet > 0 || rawMainNet > 0),
  );
  const isSpecial = Boolean(
    eventMeta.specialWin ??
      eventMeta.blackjack ??
      eventMeta.premiumHand ??
      eventMeta.bonusHit ??
      eventMeta.sideWon,
  );
  const isPush = Boolean(
    eventMeta.isPush ??
      eventMeta.push ??
      (!isWin && !isSpecial && rawMainNet === 0 && rawSideNet === 0 && eventMeta.lost !== true && readInt(eventMeta.mainBet, 0) > 0),
  );

  const qualifies =
    typeof eventMeta.qualifies === 'boolean'
      ? eventMeta.qualifies
      : isWin || isSpecial || explicitStep > 0;

  return {
    qualifies,
    isPush,
    step: explicitStep > 0 ? explicitStep : 1,
  };
}

function updateSingleVaultCard(
  card: VaultCardState,
  gameId: string,
  qualifies: boolean,
  isPush: boolean,
  step: number,
): VaultCardState {
  const target =
    card.target > 0 ? card.target : getDefaultVaultTarget(card.rank, card.archetype);

  const nextPerGameCounts: Record<string, number> = qualifies
    ? {
        ...card.perGameCounts,
        [gameId]: (card.perGameCounts[gameId] ?? 0) + step,
      }
    : { ...card.perGameCounts };

  const nextRollingWindow = [
    ...card.rollingWindowHistory,
    qualifies,
  ].slice(-VAULT_ROLLING_WINDOW_SIZE);

  let nextProgress = card.progress;
  switch (card.archetype) {
    case 'A': {
      if (qualifies) {
        nextProgress = card.progress + step;
      }
      break;
    }
    case 'B': {
      nextProgress = Object.values(nextPerGameCounts).filter((cnt) => cnt > 0).length;
      break;
    }
    case 'C': {
      nextProgress = nextRollingWindow.filter(Boolean).length;
      break;
    }
    case 'D': {
      if (qualifies) {
        nextProgress = card.progress + step;
      } else if (!isPush) {
        nextProgress = 0;
      }
      break;
    }
  }

  const completed = card.completed || nextProgress >= target;

  return {
    ...card,
    target,
    progress: nextProgress,
    perGameCounts: nextPerGameCounts,
    rollingWindowHistory: nextRollingWindow,
    completed,
    isUnlocked: completed ? true : card.isUnlocked,
    isEquipped: completed ? false : card.isEquipped,
  };
}

function resolveNextActiveWave(cards: readonly VaultCardState[]): VaultRank {
  const queensDone = cards
    .filter((c) => c.rank === 'Q')
    .every((c) => c.isUnlocked);
  if (!queensDone) return 'Q';

  const kingsDone = cards
    .filter((c) => c.rank === 'K')
    .every((c) => c.isUnlocked);
  if (!kingsDone) return 'K';

  return 'A';
}

/**
 * Advances equipped Vault cards' progress, perGameCounts, and rollingWindowHistory;
 * transitions active wave Q -> K -> A when all 4 cards of the current wave unlock;
 * and checks 51/52 Lockdown plus 52/52 completion status (bankroll > STARTING_BANKROLL).
 */
export function advanceVaultProgress(
  state: HeistRunState,
  gameId: string,
  eventMeta: Record<string, unknown>,
): HeistRunState {
  if (!state.vault.isOpen) {
    return state;
  }

  const { qualifies, isPush, step } = doesRoundQualifyForVault(eventMeta);
  const newlyUnlockedIds: string[] = [];

  const nextCards = state.vault.cards.map((card) => {
    const isActiveEquipped =
      (state.vault.equippedCardIds.includes(card.id) || card.isEquipped) &&
      !card.isUnlocked &&
      (state.vault.activeWave === null || card.rank === state.vault.activeWave);

    if (!isActiveEquipped) {
      return card;
    }

    const updated = updateSingleVaultCard(card, gameId, qualifies, isPush, step);
    if (!card.isUnlocked && updated.isUnlocked) {
      newlyUnlockedIds.push(updated.id);
    }
    return updated;
  });

  const unlockedSet = new Set(
    nextCards.filter((c) => c.isUnlocked).map((c) => c.id),
  );
  const nextEquippedIds = state.vault.equippedCardIds.filter(
    (id) => !unlockedSet.has(id),
  );

  const prevWave = state.vault.activeWave;
  const nextWave = resolveNextActiveWave(nextCards);

  const unlockedBaseCount = state.baseCards.filter((c) => c.isUnlocked).length;
  const unlockedVaultCount = nextCards.filter((c) => c.isUnlocked).length;
  const totalUnlocked = unlockedBaseCount + unlockedVaultCount;
  const nextLockdownActive = state.vault.lockdownActive || totalUnlocked === 51;

  const logMessages: string[] = [];
  for (const id of newlyUnlockedIds) {
    logMessages.push(`Vault card ${id} unlocked.`);
  }
  if (prevWave && nextWave !== prevWave) {
    logMessages.push(`Vault wave advanced to ${nextWave}.`);
  }
  if (!state.vault.lockdownActive && nextLockdownActive && totalUnlocked === 51) {
    logMessages.push(
      'Lockdown Protocol active (51/52): Min Bet Hike and House Rake enforced across all Wings.',
    );
  }
  if (totalUnlocked >= 52) {
    const clearedWithProfit = state.bankroll > STARTING_BANKROLL;
    logMessages.push(
      clearedWithProfit
        ? `Heist complete (52/52)! Final bankroll ${state.bankroll} exceeds starting ${STARTING_BANKROLL}.`
        : `Deck cleared (52/52), but bankroll ${state.bankroll} did not exceed starting ${STARTING_BANKROLL}.`,
    );
  }

  return {
    ...state,
    vault: {
      ...state.vault,
      activeWave: nextWave,
      equippedCardIds: nextEquippedIds,
      cards: nextCards,
      lockdownActive: nextLockdownActive,
    },
    dealerLog: appendDealerLogs(
      state.dealerLog,
      getTotalRoundsPlayed(state),
      logMessages,
      true,
    ),
  };
}
