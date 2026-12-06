import {
  CHIP_STEP,
  COLLATERAL_RELOCK_FLOOR,
  CURSE_VALUES,
  GAME_REGISTRY,
  MAIN_BET_MAX,
  MAIN_BET_MIN,
  MAX_BANKROLL,
  MAX_PAID_SCOUTS,
  PERK_VALUES,
  SIDE_BET_MIN,
  STARTING_BANKROLL,
  VAULT_UNLOCK_THRESHOLD,
  getScoutCost,
} from './config';
import { CLUBS_WING_OBJECTIVE_TARGETS } from './evaluators/clubsWing';
import { DIAMONDS_WING_OBJECTIVE_TARGETS } from './evaluators/diamondsWing';
import { HEARTS_WING_OBJECTIVE_TARGETS } from './evaluators/heartsWing';
import { SPADES_OBJECTIVE_TARGETS } from './evaluators/spadesWing';
import type {
  CurseId,
  GameObjectiveProgress,
  HeistRunState,
  HeistWingState,
  ObjectiveType,
  PerkId,
  VaultRank,
  WingId,
} from './types';

const WINGS: readonly WingId[] = ['spades', 'hearts', 'clubs', 'diamonds'];
const OBJECTIVE_TYPES: readonly ObjectiveType[] = ['A', 'B', 'C', 'D'];
const DEFAULT_OBJECTIVE_TARGETS: Record<string, Record<ObjectiveType, number>> = {
  ...SPADES_OBJECTIVE_TARGETS,
  ...HEARTS_WING_OBJECTIVE_TARGETS,
  ...CLUBS_WING_OBJECTIVE_TARGETS,
  ...DIAMONDS_WING_OBJECTIVE_TARGETS,
};

export interface EffectiveLimits {
  wingId: WingId;
  minBet: number;
  maxBet: number;
  maxSideBet: number;
  peekCost: number;
  sideBetSpots: Record<string, number>;
  isQuarantined: boolean;
  quarantineGameId: string | null;
  quarantineRoundsLeft: number;
  sideBetRequired: boolean;
  lockdownActive: boolean;
}

export interface WagerValidationResult {
  valid: boolean;
  reason?: string;
}

function findWingForGame(state: HeistRunState, gameId: string): WingId {
  for (const wing of WINGS) {
    if (state.wings[wing]?.activeGameIds.includes(gameId)) {
      return wing;
    }
  }
  return GAME_REGISTRY[gameId]?.wing ?? 'spades';
}

function countTotalUnlockedCards(state: HeistRunState): number {
  const unlockedBase = state.baseCards.filter((c) => c.isUnlocked).length;
  const unlockedVault = state.vault.cards.filter((c) => c.isUnlocked).length;
  return unlockedBase + unlockedVault;
}

function isLockdownActive(state: HeistRunState): boolean {
  return state.vault.lockdownActive || countTotalUnlockedCards(state) === 51;
}

function hasUnlockedPerk(state: HeistRunState, wingId: WingId, perkId: PerkId): boolean {
  return state.baseCards.some(
    (c) => c.isUnlocked && c.targetWing === wingId && c.kind === 'perk' && c.effectId === perkId,
  );
}

function hasUnlockedCurse(state: HeistRunState, wingId: WingId, curseId: CurseId): boolean {
  return state.baseCards.some(
    (c) => c.isUnlocked && c.targetWing === wingId && c.kind === 'curse' && c.effectId === curseId,
  );
}

function findBlockingQuarantine(
  state: HeistRunState,
  gameId: string,
): { wingId: WingId; quarantineGameId: string; quarantineRoundsLeft: number } | null {
  for (const wing of WINGS) {
    const w = state.wings[wing];
    if (w && w.quarantineGameId && w.quarantineRoundsLeft > 0 && w.quarantineGameId !== gameId) {
      return {
        wingId: wing,
        quarantineGameId: w.quarantineGameId,
        quarantineRoundsLeft: w.quarantineRoundsLeft,
      };
    }
  }
  return null;
}

export function getEffectiveLimits(
  state: HeistRunState,
  gameId: string,
  mainBetForSideCalc?: number,
): EffectiveLimits {
  const config = GAME_REGISTRY[gameId];
  const wingId = findWingForGame(state, gameId);
  const lockdown = isLockdownActive(state);

  const baseMin = config?.mainBetMin ?? MAIN_BET_MIN;
  const baseMax = config?.mainBetMax ?? MAIN_BET_MAX;

  const wingState = state.wings[wingId];
  const quarantinedTable =
    Boolean(wingState?.quarantineGameId === gameId) && (wingState?.quarantineRoundsLeft ?? 0) > 0;

  const minBetHike = hasUnlockedCurse(state, wingId, 'min_bet_hike') || lockdown;
  const highRoller = hasUnlockedPerk(state, wingId, 'high_roller_ceiling');
  const ceilingDrop = hasUnlockedCurse(state, wingId, 'bet_ceiling_drop');
  const sideBetLock = hasUnlockedCurse(state, wingId, 'side_bet_lock');
  const scoutBlackout = hasUnlockedCurse(state, wingId, 'scout_blackout');

  const minBet = Math.max(
    baseMin + (minBetHike ? CURSE_VALUES.min_bet_hike_delta : 0),
    quarantinedTable ? CURSE_VALUES.wing_quarantine_min_bet : 0,
  );
  const maxBet = Math.max(
    minBet,
    baseMax +
      (highRoller ? PERK_VALUES.high_roller_ceiling_delta : 0) +
      (ceilingDrop ? CURSE_VALUES.bet_ceiling_drop_delta : 0),
  );

  const sideBetSpots: Record<string, number> = {};
  const rule = config?.nativeSideBetRule;
  const refMain =
    typeof mainBetForSideCalc === 'number' && Number.isFinite(mainBetForSideCalc)
      ? Math.max(0, Math.floor(mainBetForSideCalc))
      : maxBet;

  let nativeMaxSideBet = 0;

  if (rule) {
    for (const [spot, pct] of Object.entries(rule.spotPercentOfMax)) {
      const flooredCap = Math.max(SIDE_BET_MIN, Math.min(maxBet, Math.floor((maxBet * pct) / 100)));
      // Roulette board spots (except optional side bets—Roulette has none) scale off maxBet;
      // side_bet_lock only restricts side-bet spots, not Roulette main outside bets.
      const isSideSpot = gameId !== 'roulette';
      const effectiveSpotCap =
        sideBetLock && isSideSpot
          ? Math.min(flooredCap, CURSE_VALUES.side_bet_lock_cap)
          : flooredCap;
      sideBetSpots[spot] = effectiveSpotCap;

      if (isSideSpot && effectiveSpotCap > nativeMaxSideBet) {
        nativeMaxSideBet = flooredCap;
      }
    }

    for (const eqSpot of rule.equalToMainSpots) {
      const cap = Math.min(maxBet, refMain);
      // Spanish 21 Match the Dealer and Casino Hold'em AA Bonus are optional side bets; Crazy 4 Super Bonus & DJ Wild Blind match Ante.
      const isOptionalSide = gameId === 'spanish21' || gameId === 'casinoholdem';
      const effectiveEqCap =
        sideBetLock && isOptionalSide ? Math.min(cap, CURSE_VALUES.side_bet_lock_cap) : cap;
      sideBetSpots[eqSpot] = effectiveEqCap;
      if (isOptionalSide && cap > nativeMaxSideBet) {
        nativeMaxSideBet = cap;
      }
    }

    if (gameId === 'roulette') {
      // Roulette inside chips share side-bet min 1 and max capped by straight..sixline native spots
      nativeMaxSideBet = Math.max(
        SIDE_BET_MIN,
        ...Object.entries(sideBetSpots)
          .filter(([spot]) => spot !== 'evenmoney' && spot !== 'dozen' && spot !== 'column')
          .map(([, v]) => v),
      );
    }
  }

  const maxSideBet =
    sideBetLock && gameId !== 'roulette'
      ? Math.min(nativeMaxSideBet, CURSE_VALUES.side_bet_lock_cap)
      : nativeMaxSideBet;

  const basePeekCost = getScoutCost(state.paidPeeksCount);
  const peekCost = scoutBlackout ? basePeekCost * 2 : basePeekCost;

  const blocking = findBlockingQuarantine(state, gameId);

  return {
    wingId,
    minBet,
    maxBet,
    maxSideBet,
    peekCost,
    sideBetSpots,
    isQuarantined: Boolean(
      blocking || (wingState?.quarantineGameId && wingState.quarantineRoundsLeft > 0),
    ),
    quarantineGameId: blocking?.quarantineGameId ?? wingState?.quarantineGameId ?? null,
    quarantineRoundsLeft:
      blocking?.quarantineRoundsLeft ?? wingState?.quarantineRoundsLeft ?? 0,
    sideBetRequired: quarantinedTable,
    lockdownActive: lockdown,
  };
}

export function validateWager(
  state: HeistRunState,
  gameId: string,
  mainBet: number,
  sideBet: number,
  insideChips?: readonly number[],
): WagerValidationResult {
  if (!GAME_REGISTRY[gameId]) {
    return { valid: false, reason: `Unknown game: ${gameId}` };
  }

  const blocking = findBlockingQuarantine(state, gameId);
  if (blocking) {
    return {
      valid: false,
      reason: `Wing quarantined to ${blocking.quarantineGameId} (${blocking.quarantineRoundsLeft} rounds left).`,
    };
  }

  if (
    !Number.isFinite(mainBet) ||
    !Number.isFinite(sideBet) ||
    !Number.isInteger(mainBet) ||
    !Number.isInteger(sideBet) ||
    mainBet % CHIP_STEP !== 0 ||
    sideBet % CHIP_STEP !== 0
  ) {
    return { valid: false, reason: `Wagers must be whole-integer multiples of ${CHIP_STEP}.` };
  }

  if (mainBet < 0 || sideBet < 0) {
    return { valid: false, reason: 'Wagers cannot be negative.' };
  }

  if (mainBet + sideBet > state.bankroll) {
    return { valid: false, reason: 'Insufficient bankroll for total wager.' };
  }

  const limits = getEffectiveLimits(state, gameId, mainBet);

  const hasSideBetRule = (GAME_REGISTRY[gameId]?.nativeSideBetRule.kind ?? 'none') !== 'none';
  if (limits.sideBetRequired && hasSideBetRule) {
    const sideTotal =
      gameId === 'roulette' && insideChips && insideChips.length > 0
        ? insideChips.reduce((a, b) => a + b, 0)
        : sideBet;
    if (sideTotal <= 0) {
      return { valid: false, reason: 'Quarantine: at least one side bet is required every round.' };
    }
    if (sideTotal < limits.maxSideBet) {
      return {
        valid: false,
        reason: `Quarantine: side bets must be placed at their maximum (${limits.maxSideBet}).`,
      };
    }
  }

  if (gameId === 'roulette') {
    if (mainBet < limits.minBet) {
      return {
        valid: false,
        reason: `Total spin wager must be at least ${limits.minBet}.`,
      };
    }

    if (insideChips && insideChips.length > 0) {
      for (const chip of insideChips) {
        if (!Number.isFinite(chip) || !Number.isInteger(chip) || chip % CHIP_STEP !== 0 || chip < SIDE_BET_MIN) {
          return {
            valid: false,
            reason: `Each individual Roulette chip must be a whole integer of at least ${SIDE_BET_MIN}.`,
          };
        }
      }
    } else if (sideBet !== 0 && (sideBet < SIDE_BET_MIN || sideBet > limits.maxSideBet)) {
      return {
        valid: false,
        reason: `Inside chip wager must be between ${SIDE_BET_MIN} and ${limits.maxSideBet}.`,
      };
    }

    return { valid: true };
  }

  if (mainBet < limits.minBet || mainBet > limits.maxBet) {
    return {
      valid: false,
      reason: `Main wager must be between ${limits.minBet} and ${limits.maxBet}.`,
    };
  }

  if (sideBet !== 0 && (sideBet < SIDE_BET_MIN || sideBet > limits.maxSideBet)) {
    return {
      valid: false,
      reason:
        limits.maxSideBet <= 0
          ? 'This game has no active side bets.'
          : `Side bet must be between ${SIDE_BET_MIN} and ${limits.maxSideBet}.`,
    };
  }

  return { valid: true };
}

export function peekCard(state: HeistRunState, cardId: string): HeistRunState {
  const targetCard = state.baseCards.find((c) => c.id === cardId);
  if (!targetCard || targetCard.isRevealed) {
    return state;
  }

  if (state.freeScoutsRemaining > 0) {
    return {
      ...state,
      freeScoutsRemaining: state.freeScoutsRemaining - 1,
      baseCards: state.baseCards.map((c) =>
        c.id === cardId ? { ...c, isRevealed: true } : c,
      ),
    };
  }

  if (state.paidPeeksCount >= MAX_PAID_SCOUTS) {
    return state;
  }

  const blackoutActive = hasUnlockedCurse(state, targetCard.targetWing, 'scout_blackout');
  const basePeekCost = getScoutCost(state.paidPeeksCount);
  const currentPeekCost = blackoutActive ? basePeekCost * 2 : basePeekCost;

  if (state.bankroll < currentPeekCost) {
    return state;
  }

  return {
    ...state,
    bankroll: state.bankroll - currentPeekCost,
    paidPeeksCount: state.paidPeeksCount + 1,
    baseCards: state.baseCards.map((c) =>
      c.id === cardId ? { ...c, isRevealed: true } : c,
    ),
  };
}

function adjustWingObjectiveTargets(
  gameObjectives: Record<string, Record<ObjectiveType, GameObjectiveProgress>>,
  activeGameIds: readonly string[],
  mode: 'relief' | 'friction',
): Record<string, Record<ObjectiveType, GameObjectiveProgress>> {
  const nextObjectives: Record<string, Record<ObjectiveType, GameObjectiveProgress>> = {
    ...gameObjectives,
  };

  for (const gameId of activeGameIds) {
    const existing = nextObjectives[gameId];
    if (!existing) continue;

    const updatedGame = { ...existing };
    for (const objType of OBJECTIVE_TYPES) {
      const prog = updatedGame[objType];
      if (!prog || prog.completed) continue;

      const baseTarget =
        prog.target > 0 ? prog.target : (DEFAULT_OBJECTIVE_TARGETS[gameId]?.[objType] ?? 0);
      const remaining = Math.max(0, baseTarget - prog.current);
      if (remaining <= 0) continue;

      if (mode === 'relief') {
        const reduction = Math.floor(remaining * PERK_VALUES.target_relief_ratio);
        if (reduction > 0) {
          updatedGame[objType] = {
            ...prog,
            target: Math.max(prog.current + 1, baseTarget - reduction),
          };
        }
      } else {
        const increase = Math.ceil(remaining * PERK_VALUES.target_relief_ratio);
        if (increase > 0) {
          updatedGame[objType] = {
            ...prog,
            target: baseTarget + increase,
          };
        }
      }
    }
    nextObjectives[gameId] = updatedGame;
  }

  return nextObjectives;
}

export function unlockBaseCard(state: HeistRunState, cardId: string): HeistRunState {
  const card = state.baseCards.find((c) => c.id === cardId);
  if (!card || card.isUnlocked) {
    return state;
  }

  const nextBaseCards = state.baseCards.map((c) =>
    c.id === cardId ? { ...c, isUnlocked: true, isRevealed: true } : c,
  );

  const nextActivePerks =
    card.kind === 'perk' && !state.activePerks.includes(card.effectId as PerkId)
      ? [...state.activePerks, card.effectId as PerkId]
      : state.activePerks;

  const nextActiveCurses =
    card.kind === 'curse' && !state.activeCurses.includes(card.effectId as CurseId)
      ? [...state.activeCurses, card.effectId as CurseId]
      : state.activeCurses;

  // Clear wing_quarantine if active on the hosting game
  const nextWings = { ...state.wings } as Record<WingId, HeistWingState>;
  for (const wing of WINGS) {
    const w = nextWings[wing];
    if (w && w.quarantineGameId === card.hostedOnGameId) {
      nextWings[wing] = {
        ...w,
        quarantineGameId: null,
        quarantineRoundsLeft: 0,
      };
    }
  }

  let nextBankroll = state.bankroll;
  let nextFreeScouts = state.freeScoutsRemaining;
  let nextGameObjectives = state.gameObjectives;

  // One-time unlock effects targeting card.targetWing
  if (card.effectId === 'bankroll_injection') {
    nextBankroll = Math.min(MAX_BANKROLL, nextBankroll + PERK_VALUES.bankroll_injection);
  } else if (card.effectId === 'free_scout') {
    nextFreeScouts += 1;
  } else if (card.effectId === 'target_relief') {
    nextGameObjectives = adjustWingObjectiveTargets(
      nextGameObjectives,
      nextWings[card.targetWing].activeGameIds,
      'relief',
    );
  } else if (card.effectId === 'objective_friction') {
    nextGameObjectives = adjustWingObjectiveTargets(
      nextGameObjectives,
      nextWings[card.targetWing].activeGameIds,
      'friction',
    );
  } else if (card.effectId === 'wing_quarantine') {
    const targetWingState = nextWings[card.targetWing];
    const quarantineRounds = GAME_REGISTRY[card.hostedOnGameId]?.supportsAutoplay
      ? CURSE_VALUES.wing_quarantine_rounds_autoplay
      : CURSE_VALUES.wing_quarantine_rounds;
    nextWings[card.targetWing] = {
      ...targetWingState,
      quarantineGameId: card.hostedOnGameId,
      quarantineRoundsLeft: quarantineRounds,
    };
  }

  const unlockedBaseCount = nextBaseCards.filter((c) => c.isUnlocked).length;
  const unlockedVaultCount = state.vault.cards.filter((c) => c.isUnlocked).length;
  const totalUnlocked = unlockedBaseCount + unlockedVaultCount;

  const shouldOpenVault = state.vault.isOpen || unlockedBaseCount >= VAULT_UNLOCK_THRESHOLD;
  const nextActiveWave: VaultRank | null = shouldOpenVault
    ? state.vault.activeWave ?? 'Q'
    : null;
  const nextLockdownActive = state.vault.lockdownActive || totalUnlocked === 51;

  return {
    ...state,
    bankroll: nextBankroll,
    activePerks: nextActivePerks,
    activeCurses: nextActiveCurses,
    freeScoutsRemaining: nextFreeScouts,
    wings: nextWings,
    baseCards: nextBaseCards,
    gameObjectives: nextGameObjectives,
    vault: {
      ...state.vault,
      isOpen: shouldOpenVault,
      activeWave: nextActiveWave,
      lockdownActive: nextLockdownActive,
    },
  };
}

export function settleRoundBankroll(
  state: HeistRunState,
  gameId: string,
  mainBet: number,
  sideBet: number,
  rawMainNet: number,
  rawSideNet: number,
): HeistRunState {
  const wingId = findWingForGame(state, gameId);
  const wingState = state.wings[wingId];
  const lockdown = isLockdownActive(state);

  const pushProtection = hasUnlockedPerk(state, wingId, 'push_protection');
  const sideBetEdge = hasUnlockedPerk(state, wingId, 'side_bet_edge');
  const houseRake = hasUnlockedCurse(state, wingId, 'house_rake') || lockdown;

  const nextPushSaveCounter = (wingState?.pushSaveCounter ?? 0) + 1;
  const isMainLoss = Math.trunc(rawMainNet) < 0;
  const nextLossCounter = (wingState?.lossCounter ?? 0) + (isMainLoss ? 1 : 0);

  // Step quarantine countdowns when playing the quarantined game
  const nextWings = { ...state.wings } as Record<WingId, HeistWingState>;
  for (const wKey of WINGS) {
    const w = nextWings[wKey];
    if (!w) continue;
    let qGame = w.quarantineGameId;
    let qLeft = w.quarantineRoundsLeft;
    if (qGame === gameId && qLeft > 0) {
      qLeft -= 1;
      if (qLeft <= 0) {
        qGame = null;
        qLeft = 0;
      }
    }
    nextWings[wKey] = {
      ...w,
      quarantineGameId: qGame,
      quarantineRoundsLeft: qLeft,
      pushSaveCounter: wKey === wingId ? nextPushSaveCounter : w.pushSaveCounter,
      lossCounter: wKey === wingId ? nextLossCounter : (w.lossCounter ?? 0),
    };
  }

  // A Mystery Envelope can drop a 200-round quarantine on the next game played.
  const pendingQuarantine = state.shop?.pendingQuarantineRounds ?? 0;
  if (pendingQuarantine > 0 && nextWings[wingId]) {
    nextWings[wingId] = {
      ...nextWings[wingId],
      quarantineGameId: gameId,
      quarantineRoundsLeft: pendingQuarantine,
    };
  }

  let effectiveMainNet = Math.trunc(rawMainNet);
  let effectiveSideNet = Math.trunc(rawSideNet);

  // Push Protection: every 15th loss in that Wing converts a losing rawMainNet < 0 into 0
  if (
    pushProtection &&
    nextLossCounter > 0 &&
    nextLossCounter % PERK_VALUES.push_protection_interval === 0 &&
    effectiveMainNet < 0
  ) {
    effectiveMainNet = 0;
  }

  // Side-Bet Edge: +1 chip refund when sideBet > 0 and rawSideNet < 0
  if (sideBetEdge && Math.trunc(sideBet) > 0 && effectiveSideNet < 0) {
    effectiveSideNet += PERK_VALUES.side_bet_edge_refund;
  }

  // House Rake: deducted when rawMainNet >= 10 and house_rake is active in that Wing or lockdownActive
  if (houseRake && Math.trunc(rawMainNet) >= CURSE_VALUES.house_rake_min_win) {
    const rake = Math.max(
      CURSE_VALUES.house_rake_min,
      Math.floor(Math.trunc(rawMainNet) * CURSE_VALUES.house_rake_rate),
    );
    effectiveMainNet -= rake;
  }

  // Touch mainBet explicitly to document integer economy invariant
  void mainBet;

  const nextBankroll = Math.max(
    0,
    Math.min(MAX_BANKROLL, Math.trunc(state.bankroll + effectiveMainNet + effectiveSideNet)),
  );

  let nextVault = state.vault;
  let nextDealerLog = state.dealerLog;

  // Collateral Seized: if Vault is open and bankroll drops below 1750, re-lock 1 completed Q or K Vault card
  if (state.vault.isOpen && nextBankroll < COLLATERAL_RELOCK_FLOOR) {
    const relockCandidate =
      state.vault.cards.find(
        (c) => (c.completed || c.isUnlocked) && c.rank === 'K',
      ) ??
      state.vault.cards.find(
        (c) => (c.completed || c.isUnlocked) && c.rank === 'Q',
      );

    if (relockCandidate) {
      const nextCards = state.vault.cards.map((c) =>
        c.id === relockCandidate.id
          ? {
              ...c,
              isUnlocked: false,
              completed: false,
              isEquipped: false,
              progress: 0,
              perGameCounts: {},
              rollingWindowHistory: [],
            }
          : c,
      );
      const nextEquipped = state.vault.equippedCardIds.filter(
        (id) => id !== relockCandidate.id,
      );

      let nextWave: VaultRank | null = state.vault.activeWave;
      if (relockCandidate.rank === 'Q') {
        nextWave = 'Q';
      } else if (relockCandidate.rank === 'K' && nextWave === 'A') {
        nextWave = 'K';
      }

      const unlockedTotalAfterRelock =
        state.baseCards.filter((c) => c.isUnlocked).length +
        nextCards.filter((c) => c.isUnlocked).length;

      nextVault = {
        ...state.vault,
        activeWave: nextWave,
        equippedCardIds: nextEquipped,
        cards: nextCards,
        lockdownActive: unlockedTotalAfterRelock === 51,
      };

      const totalRounds = WINGS.reduce((sum, w) => sum + nextWings[w].pushSaveCounter, 0);
      nextDealerLog = [
        ...state.dealerLog,
        {
          round: totalRounds,
          text: `Collateral seized: Vault card ${relockCandidate.id} re-locked after bankroll fell to ${nextBankroll}.`,
          isHighlight: true,
        },
      ];
    }
  }

  const priorRounds =
    typeof state.roundsPlayed === 'number'
      ? state.roundsPlayed
      : WINGS.reduce((sum, w) => sum + (state.wings[w]?.pushSaveCounter ?? 0), 0);
  const nextRoundsPlayed = priorRounds + 1;
  const prevChipHistory =
    Array.isArray(state.chipHistory) && state.chipHistory.length > 0
      ? state.chipHistory
      : priorRounds === 0 && state.bankroll !== STARTING_BANKROLL
        ? [STARTING_BANKROLL, state.bankroll]
        : [state.bankroll];

  return {
    ...state,
    bankroll: nextBankroll,
    wings: nextWings,
    vault: nextVault,
    dealerLog: nextDealerLog,
    chipHistory: [...prevChipHistory, nextBankroll],
    roundsPlayed: nextRoundsPlayed,
    shop: { ...state.shop, pendingQuarantineRounds: 0 },
  };
}
