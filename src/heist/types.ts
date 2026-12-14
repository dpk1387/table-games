export type Suit = 'spades' | 'hearts' | 'clubs' | 'diamonds';

export type HouseRulesMode = 'advantage' | 'fair' | 'unfair' | 'rigged';

export const HEIST_MODE_LABELS: Record<HouseRulesMode, string> = {
  advantage: 'Advantage',
  fair: 'Fair',
  unfair: 'Unfair',
  rigged: 'Rigged',
};

export function heistModeLabel(mode?: HouseRulesMode): string {
  return HEIST_MODE_LABELS[mode ?? 'fair'] ?? 'Fair';
}
export type WingId = Suit;

export type BaseRank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 'J';
export type VaultRank = 'Q' | 'K' | 'A';

export type PerkId =
  | 'progress_accelerator'
  | 'bankroll_injection'
  | 'side_bet_edge'
  | 'push_protection'
  | 'high_roller_ceiling'
  | 'free_scout'
  | 'target_relief';

export type CurseId =
  | 'min_bet_hike'
  | 'bet_ceiling_drop'
  | 'side_bet_lock'
  | 'house_rake'
  | 'objective_friction'
  | 'scout_blackout'
  | 'wing_quarantine';

export interface BaseDeckCard {
  id: string;
  rank: BaseRank;
  targetWing: WingId;
  hostedOnGameId: string;
  kind: 'perk' | 'curse';
  effectId: PerkId | CurseId;
  isRevealed: boolean;
  isUnlocked: boolean;
  /** Polarity Reveal shows whether a face-down card is a perk or a curse, not its effect. */
  isPolarityRevealed?: boolean;
}

export type ObjectiveType = 'A' | 'B' | 'C' | 'D';

export type HeistMutatorId =
  | 'short_stack'
  | 'purist'
  | 'side_action_required'
  | 'no_aggressive_actions'
  | 'full_send'
  | 'no_bailouts'
  | 'firm_finish'
  | 'streak'
  | 'cold_start';

export interface HeistGameMutator {
  objective: ObjectiveType;
  mutatorId: HeistMutatorId;
}

export interface GameObjectiveProgress {
  type: ObjectiveType;
  current: number;
  target: number;
  streak: number;
  completed: boolean;
  metadata?: Record<string, unknown>;
}

export type VaultArchetype = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export interface VaultCardState {
  id: string;
  rank: VaultRank;
  archetype: VaultArchetype;
  isUnlocked: boolean;
  isEquipped: boolean;
  progress: number;
  target: number;
  perGameCounts: Record<string, number>;
  rollingWindowHistory: boolean[];
  completed: boolean;
  /** F (Bounce-Back): whether the last round seen by this card lost its main bet. */
  previousMainLost?: boolean;
  /** E (Max-Max): whether this card has seen a round at table maxes yet. */
  maxMaxSeen?: boolean;
}

export interface HeistWingState {
  activeGameIds: string[];
  quarantineGameId: string | null;
  quarantineRoundsLeft: number;
  pushSaveCounter: number;
  /** Rounds in this Wing that lost on the main wager; Push Protection fires every 15th. */
  lossCounter: number;
}

export interface HeistDealerLogEntry {
  round: number;
  text: string;
  isHighlight: boolean;
}

export interface HeistRunState {
  seed: number;
  /** House rules locked in at run creation. Optional so saved runs from before
      mode selection existed still load (they fall back to 'fair'). */
  houseRulesMode?: HouseRulesMode;
  bankroll: number;
  activePerks: PerkId[];
  activeCurses: CurseId[];
  paidPeeksCount: number;
  freeScoutsRemaining: number;
  wings: Record<WingId, HeistWingState>;
  baseCards: BaseDeckCard[];
  gameObjectives: Record<string, Record<ObjectiveType, GameObjectiveProgress>>;
  /** Optional per-run constraint on one objective per table. Absent on older saves. */
  gameMutators?: Record<string, HeistGameMutator>;
  /** Optional per-table round counts (drives the Cold Start mutator). Absent on older saves. */
  gameRoundsPlayed?: Record<string, number>;
  vault: {
    isOpen: boolean;
    activeWave: VaultRank | null;
    equippedCardIds: string[];
    cards: VaultCardState[];
    lockdownActive: boolean;
  };
  dealerLog: HeistDealerLogEntry[];
  shop: HeistShopState;
  chipHistory?: number[];
  roundsPlayed?: number;
  hasSeenIntro?: boolean;
  hasPickedInitialTable?: boolean;
}

export type ShopItemId =
  | 'blind_pull'
  | 'wing_call'
  | 'polarity_reveal'
  | 'curse_reroll'
  | 'pair_reveal'
  | 'target_trim'
  | 'quarantine_bailout'
  | 'pair_peek'
  | 'mystery_vault';

export type ShopCategory = 'cards' | 'board' | 'shortcuts' | 'other';

export interface HeistShopState {
  /** Times each Shop item has been bought this run. */
  purchases: Partial<Record<ShopItemId, number>>;
  /** Objectives that no longer need their pair partner to claim the card. */
  pairPeekExempt: Array<{ gameId: string; type: ObjectiveType }>;
  /** Games whose objective pairings are visible in the deck drawer. */
  revealedPairGameIds: string[];
  /** Rounds of quarantine the next game played will carry (Mystery Envelope). */
  pendingQuarantineRounds: number;
}

export type NativeSideBetRuleKind =
  | 'none'
  | 'percent_of_max'
  | 'equal_to_main'
  | 'mixed_spots';

export interface NativeSideBetLimitRule {
  kind: NativeSideBetRuleKind;
  /** Whole-number percentage (0-100) of table maxBet per optional/prop spot, floored to integer chips. */
  spotPercentOfMax: Readonly<Record<string, number>>;
  /** Spots that must match the active main wager / ante (and scale up to table maxBet). */
  equalToMainSpots: readonly string[];
  /** Individual chip spot minimum when lower than spin/round minimum (e.g. Roulette inside chips min 1). */
  minPerSpot?: number;
  /** Total round wager minimum (e.g. Roulette spin total min 5). */
  totalRoundMin?: number;
  description: string;
}

export interface HeistGameConfig {
  gameId: string;
  displayName: string;
  wing: WingId;
  supportsAutoplay: boolean;
  mainBetMin: number;
  mainBetMax: number;
  sideBetMin: number;
  nativeSideBetRule: NativeSideBetLimitRule;
}
