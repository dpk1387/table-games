import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { GAME_REGISTRY, MAX_PAID_SCOUTS, STARTING_BANKROLL, getScoutCost } from './config';
import {
  GAME_OBJECTIVE_TARGETS,
  advanceVaultProgress,
  equipVaultCard,
  evaluateRound,
  getHeistCompletionStatus,
  unequipVaultCard,
} from './evaluators/evaluatorEngine';
import {
  getEffectiveLimits,
  peekCard,
  validateWager,
  type WagerValidationResult,
} from './modifierEngine';
import { adaptGameResultToHeistOutcome } from './roundAdapter';
import { createNewHeistRun } from './runGenerator';
import { buyShopItem, type ShopTarget } from './shop';
import type { CurseId, HeistRunState, HouseRulesMode, PerkId, ShopItemId, WingId } from './types';

export const HEIST_RUN_STORAGE_KEY = 'heist_run_v1';

const WINGS: readonly WingId[] = ['spades', 'hearts', 'clubs', 'diamonds'];

export type HeistRunOutcomeStatus =
  | 'in_progress'
  | 'victory'
  | 'bust'
  | 'below_par';

export interface WingEffectsSummary {
  wingId: WingId;
  perks: PerkId[];
  curses: CurseId[];
  quarantineGameId: string | null;
  quarantineRoundsLeft: number;
  pushSaveCounter: number;
  lossCounter: number;
  lockdownActive: boolean;
}

export interface UseHeistRunResult {
  runState: HeistRunState | null;
  startNewRun: (seed?: number, houseRulesMode?: HouseRulesMode) => HeistRunState;
  clearRun: () => void;
  markIntroSeen: () => void;
  markInitialTablePicked: () => void;
  scoutCard: (cardId: string) => HeistRunState | null;
  toggleEquipVaultCard: (cardId: string) => HeistRunState | null;
  buyShop: (itemId: ShopItemId, target?: ShopTarget) => HeistRunState | null;
  checkWager: (
    gameId: string,
    mainBet: number,
    sideBet: number,
    insideChips?: readonly number[],
  ) => WagerValidationResult;
  recordRound: (gameId: string, rawGameResult: unknown) => HeistRunState | null;
  unlockedBaseCount: number;
  totalUnlockedCount: number;
  currentPeekCost: number;
  activeWingEffects: Record<WingId, WingEffectsSummary>;
  runOutcomeStatus: HeistRunOutcomeStatus;
}

function isValidStoredRunState(value: unknown): value is HeistRunState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const obj = value as Partial<HeistRunState>;
  return (
    typeof obj.seed === 'number' &&
    typeof obj.bankroll === 'number' &&
    Array.isArray(obj.baseCards) &&
    typeof obj.wings === 'object' &&
    obj.wings !== null &&
    typeof obj.gameObjectives === 'object' &&
    obj.gameObjectives !== null &&
    typeof obj.vault === 'object' &&
    obj.vault !== null &&
    Array.isArray(obj.vault.cards)
  );
}

function migrateStoredObjectives(
  gameObjectives: HeistRunState['gameObjectives'],
): HeistRunState['gameObjectives'] {
  const nextObjectives: HeistRunState['gameObjectives'] = { ...gameObjectives };
  for (const [gameId, objs] of Object.entries(gameObjectives)) {
    if (!objs) continue;
    const latestGameTargets = GAME_OBJECTIVE_TARGETS[gameId];
    if (!latestGameTargets) continue;
    let gameChanged = false;
    const updatedGame = { ...objs };
    for (const objType of ['A', 'B', 'C', 'D'] as const) {
      const prog = updatedGame[objType];
      const latestTarget = latestGameTargets[objType] ?? 0;
      if (!prog || latestTarget <= 0) continue;

      let nextTarget = prog.target;
      const isLegacyTarget =
        (gameId === 'blackjack' && objType === 'A' && prog.target === 2000 && latestTarget === 2400) ||
        (gameId === 'freebet' && objType === 'A' && prog.target === 2000 && latestTarget === 2400) ||
        (gameId === 'spanish21' && objType === 'A' && prog.target === 1600 && latestTarget === 2000) ||
        (gameId === 'spanish21' && objType === 'D' && prog.target === 10 && latestTarget === 15) ||
        (gameId === 'highcardflush' && objType === 'C' && prog.target === 14 && latestTarget === 20) ||
        (gameId === 'reddog' && objType === 'A' && prog.target === 1500 && latestTarget === 3000) ||
        (gameId === 'reddog' && objType === 'B' && prog.target === 15 && latestTarget === 6);
      if (prog.target <= 0) {
        nextTarget = latestTarget;
      } else if (
        !prog.completed &&
        (isLegacyTarget ||
          (latestTarget >= 1000 &&
            (prog.target < Math.round(latestTarget * 0.8) ||
              (gameId === 'casinowar' && objType === 'A' && prog.target === 2000 && latestTarget === 1800))))
      ) {
        nextTarget = latestTarget;
      }

      if (nextTarget !== prog.target) {
        updatedGame[objType] = {
          ...prog,
          target: nextTarget,
          completed: prog.current >= nextTarget,
        };
        gameChanged = true;
      }
    }
    if (gameChanged) {
      nextObjectives[gameId] = updatedGame;
    }
  }
  return nextObjectives;
}

function loadStoredHeistRun(): HeistRunState | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(HEIST_RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidStoredRunState(parsed)) return null;
    // Runs saved before the Shop or chipHistory existed get clean defaults without fabricating false drops.
    const totalWingRounds = WINGS.reduce(
      (sum, w) => sum + (parsed.wings[w]?.pushSaveCounter ?? 0),
      0,
    );
    const roundsPlayed =
      typeof parsed.roundsPlayed === 'number' ? parsed.roundsPlayed : totalWingRounds;
    const chipHistory =
      Array.isArray(parsed.chipHistory) && parsed.chipHistory.length > 0
        ? parsed.chipHistory
        : roundsPlayed === 0
          ? parsed.bankroll === STARTING_BANKROLL
            ? [STARTING_BANKROLL]
            : [STARTING_BANKROLL, parsed.bankroll]
          : roundsPlayed === 1
            ? [STARTING_BANKROLL, parsed.bankroll]
            : [parsed.bankroll];
    return {
      ...parsed,
      gameObjectives: migrateStoredObjectives(parsed.gameObjectives),
      chipHistory,
      roundsPlayed,
      shop: parsed.shop ?? {
        purchases: {},
        pairPeekExempt: [],
        revealedPairGameIds: [],
        pendingQuarantineRounds: 0,
      },
      hasSeenIntro: parsed.hasSeenIntro ?? true,
      hasPickedInitialTable: parsed.hasPickedInitialTable ?? true,
    };
  } catch {
    return null;
  }
}

function saveStoredHeistRun(state: HeistRunState | null): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    if (state === null) {
      window.localStorage.removeItem(HEIST_RUN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(HEIST_RUN_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    /* ignore storage quota / privacy mode failures */
  }
}

export function computeActiveWingEffects(
  state: HeistRunState | null,
): Record<WingId, WingEffectsSummary> {
  const completion = state ? getHeistCompletionStatus(state) : null;
  const lockdownActive = completion?.lockdownActive ?? false;

  const summary = {} as Record<WingId, WingEffectsSummary>;
  for (const wingId of WINGS) {
    if (!state) {
      summary[wingId] = {
        wingId,
        perks: [],
        curses: [],
        quarantineGameId: null,
        quarantineRoundsLeft: 0,
        pushSaveCounter: 0,
        lossCounter: 0,
        lockdownActive: false,
      };
      continue;
    }

    const perks: PerkId[] = [];
    const curses: CurseId[] = [];
    for (const card of state.baseCards) {
      if (!card.isUnlocked || card.targetWing !== wingId) continue;
      if (card.kind === 'perk') {
        const p = card.effectId as PerkId;
        if (!perks.includes(p)) perks.push(p);
      } else if (card.kind === 'curse') {
        const c = card.effectId as CurseId;
        if (!curses.includes(c)) curses.push(c);
      }
    }

    const wingState = state.wings[wingId];
    summary[wingId] = {
      wingId,
      perks,
      curses,
      quarantineGameId: wingState?.quarantineGameId ?? null,
      quarantineRoundsLeft: wingState?.quarantineRoundsLeft ?? 0,
      pushSaveCounter: wingState?.pushSaveCounter ?? 0,
      lossCounter: wingState?.lossCounter ?? 0,
      lockdownActive,
    };
  }

  return summary;
}

export function computeRunOutcomeStatus(
  state: HeistRunState | null,
): HeistRunOutcomeStatus {
  if (!state) {
    return 'in_progress';
  }

  const completion = getHeistCompletionStatus(state);
  if (completion.isDeckCleared) {
    return completion.isVictory ? 'victory' : 'below_par';
  }

  if (state.bankroll <= 0) {
    return 'bust';
  }

  const candidateGames = Object.keys(state.gameObjectives);
  const gameIds =
    candidateGames.length > 0 ? candidateGames : Object.keys(GAME_REGISTRY);

  let canAffordAnyPlayableTable = false;
  for (const gameId of gameIds) {
    const limits = getEffectiveLimits(state, gameId);
    const blockedByQuarantine =
      limits.quarantineGameId !== null &&
      limits.quarantineRoundsLeft > 0 &&
      limits.quarantineGameId !== gameId;
    if (blockedByQuarantine) {
      continue;
    }
    if (state.bankroll >= limits.minBet) {
      canAffordAnyPlayableTable = true;
      break;
    }
  }

  return canAffordAnyPlayableTable ? 'in_progress' : 'bust';
}

export function computeCurrentPeekCost(state: HeistRunState | null): number {
  if (!state) {
    return getScoutCost(0);
  }
  if (state.freeScoutsRemaining > 0) {
    return 0;
  }
  return state.paidPeeksCount >= MAX_PAID_SCOUTS ? getScoutCost(MAX_PAID_SCOUTS - 1) : getScoutCost(state.paidPeeksCount);
}

export function useHeistRun(): UseHeistRunResult {
  const [runState, setRunState] = useState<HeistRunState | null>(() =>
    loadStoredHeistRun(),
  );
  const runStateRef = useRef<HeistRunState | null>(runState);
  runStateRef.current = runState;

  useEffect(() => {
    saveStoredHeistRun(runState);
  }, [runState]);

  const commitState = useCallback((next: HeistRunState | null) => {
    runStateRef.current = next;
    saveStoredHeistRun(next);
    setRunState(next);
    return next;
  }, []);

  const startNewRun = useCallback(
    (seed?: number, houseRulesMode?: HouseRulesMode): HeistRunState => {
      const next = createNewHeistRun(seed, houseRulesMode);
      commitState(next);
      return next;
    },
    [commitState],
  );

  const clearRun = useCallback(() => {
    commitState(null);
  }, [commitState]);

  const markIntroSeen = useCallback(() => {
    const current = runStateRef.current;
    if (!current || current.hasSeenIntro) return;
    commitState({ ...current, hasSeenIntro: true });
  }, [commitState]);

  const markInitialTablePicked = useCallback(() => {
    const current = runStateRef.current;
    if (!current || current.hasPickedInitialTable) return;
    commitState({ ...current, hasPickedInitialTable: true });
  }, [commitState]);

  const scoutCard = useCallback(
    (cardId: string): HeistRunState | null => {
      const current = runStateRef.current;
      if (!current) return null;
      const next = peekCard(current, cardId);
      return commitState(next);
    },
    [commitState],
  );

  const toggleEquipVaultCard = useCallback(
    (cardId: string): HeistRunState | null => {
      const current = runStateRef.current;
      if (!current) return null;
      const isEquipped =
        current.vault.equippedCardIds.includes(cardId) ||
        current.vault.cards.some((c) => c.id === cardId && c.isEquipped);
      const next = isEquipped
        ? unequipVaultCard(current, cardId)
        : equipVaultCard(current, cardId);
      return commitState(next);
    },
    [commitState],
  );

  const buyShop = useCallback(
    (itemId: ShopItemId, target?: ShopTarget): HeistRunState | null => {
      const current = runStateRef.current;
      if (!current) return null;
      const result = buyShopItem(current, itemId, target);
      if (result.state === current) return current;
      return commitState(result.state);
    },
    [commitState],
  );

  const checkWager = useCallback(
    (
      gameId: string,
      mainBet: number,
      sideBet: number,
      insideChips?: readonly number[],
    ): WagerValidationResult => {
      const current = runStateRef.current;
      if (!current) {
        return { valid: false, reason: 'No active House Deck Heist run.' };
      }
      return validateWager(current, gameId, mainBet, sideBet, insideChips);
    },
    [],
  );

  const recordRound = useCallback(
    (
      gameId: string,
      rawGameResult: unknown,
      options?: { byAutoplay?: boolean },
    ): HeistRunState | null => {
      const current = runStateRef.current;
      if (!current) return null;
      const adapted = adaptGameResultToHeistOutcome(gameId, rawGameResult);
      if (options?.byAutoplay) adapted.byAutoplay = true;
      // E (Max-Max): tag rounds where the main bet is at table max and at
      // least one side bet sits at its defined max. Per-spot wagers are read
      // from whichever container the adapter produced; when only a side-bet
      // total exists, the total is compared against the largest spot cap.
      const mainBetAmount = typeof adapted.mainBet === 'number' ? adapted.mainBet : 0;
      const sideBetAmount = typeof adapted.sideBet === 'number' ? adapted.sideBet : 0;
      if (mainBetAmount > 0 && sideBetAmount > 0) {
        const limits = getEffectiveLimits(current, gameId, mainBetAmount);
        if (mainBetAmount >= limits.maxBet) {
          const spotEntries: Array<[string, number]> = [];
          for (const key of ['sideWagers', 'sideBets', 'bets']) {
            const bag = adapted[key];
            if (bag && typeof bag === 'object' && !Array.isArray(bag)) {
              for (const [spot, v] of Object.entries(bag as Record<string, unknown>)) {
                if (typeof v === 'number' && Number.isFinite(v)) spotEntries.push([spot, v]);
              }
            }
          }
          // Each spot counts when it reaches its own defined max; spots with
          // no named cap in the limits fall back to the largest side cap.
          const anySpotMaxed =
            spotEntries.length > 0
              ? spotEntries.some(([spot, v]) => {
                  const cap = limits.sideBetSpots[spot] ?? limits.maxSideBet;
                  return cap > 0 && v >= cap;
                })
              : sideBetAmount >= limits.maxSideBet;
          if (anySpotMaxed && limits.maxSideBet > 0) {
            adapted.maxMaxRound = true;
          }
        }
      }
      const afterBase = evaluateRound(current, gameId, adapted);
      const next = advanceVaultProgress(afterBase, gameId, adapted);
      return commitState(next);
    },
    [commitState],
  );

  const unlockedBaseCount = useMemo(
    () => (runState ? runState.baseCards.filter((c) => c.isUnlocked).length : 0),
    [runState],
  );

  const totalUnlockedCount = useMemo(() => {
    if (!runState) return 0;
    const unlockedVault = runState.vault.cards.filter((c) => c.isUnlocked).length;
    return unlockedBaseCount + unlockedVault;
  }, [runState, unlockedBaseCount]);

  const currentPeekCost = useMemo(
    () => computeCurrentPeekCost(runState),
    [runState],
  );

  const activeWingEffects = useMemo(
    () => computeActiveWingEffects(runState),
    [runState],
  );

  const runOutcomeStatus = useMemo(
    () => computeRunOutcomeStatus(runState),
    [runState],
  );

  return {
    runState,
    startNewRun,
    clearRun,
    markIntroSeen,
    markInitialTablePicked,
    scoutCard,
    toggleEquipVaultCard,
    buyShop,
    checkWager,
    recordRound,
    unlockedBaseCount,
    totalUnlockedCount,
    currentPeekCost,
    activeWingEffects,
    runOutcomeStatus,
  };
}
