import {
  GAME_REGISTRY,
  INITIAL_REVEALED_CARDS,
  NATIVE_VS_FOREIGN_SLOTS_PER_WING,
  STARTING_BANKROLL,
} from './config';
import type {
  BaseDeckCard,
  BaseRank,
  CurseId,
  GameObjectiveProgress,
  HeistGameMutator,
  HeistRunState,
  HeistWingState,
  HouseRulesMode,
  ObjectiveType,
  PerkId,
  Suit,
  VaultArchetype,
  VaultCardState,
  VaultRank,
  WingId,
} from './types';
import {
  applyMutatorTargetAdjustment,
  jitteredTarget,
  rollGameMutator,
} from './mutators';
import { GAME_OBJECTIVE_TARGETS } from './evaluators/evaluatorEngine';

const SUITS: readonly Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];
const PERK_RANKS: readonly BaseRank[] = [2, 3, 4, 5, 6];
const CURSE_RANKS: readonly BaseRank[] = [7, 8, 9, 10, 'J'];
const VAULT_RANKS: readonly VaultRank[] = ['Q', 'K', 'A'];
const OBJECTIVE_TYPES: readonly ObjectiveType[] = ['A', 'B', 'C', 'D'];
const GAMES_PER_WING = 5;

export const PINNED_HEIST_GAME_IDS: ReadonlySet<string> = new Set([
  'blackjack',
  'roulette',
  'craps',
  'baccarat',
]);

const HEARTS_CORE_GAME_IDS: ReadonlySet<string> = new Set([
  'baccarat',
  'roulette',
  'craps',
]);

const ALL_PERK_IDS: readonly PerkId[] = [
  'progress_accelerator',
  'bankroll_injection',
  'side_bet_edge',
  'push_protection',
  'high_roller_ceiling',
  'free_scout',
  'target_relief',
];

const ALL_CURSE_IDS: readonly CurseId[] = [
  'min_bet_hike',
  'bet_ceiling_drop',
  'side_bet_lock',
  'house_rake',
  'objective_friction',
  'scout_blackout',
  'wing_quarantine',
];

function createMulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/** All four Video Poker games share one slot: a run never drafts two of them. */
const VIDEO_POKER_GAME_IDS = new Set([
  'videopoker',
  'doubledoublebonus',
  'tripledoublebonus',
  'deuceswild',
]);

function sampleActiveGamesPerWing(rng: () => number): Record<WingId, string[]> {
  const allGames = Object.values(GAME_REGISTRY);
  const pickedByWing: Record<WingId, string[]> = {
    spades: [],
    hearts: [],
    clubs: [],
    diamonds: [],
  };
  const usedGameIds = new Set<string>();
  let videoPokerDrafted = false;

  const canDraft = (id: string): boolean =>
    !VIDEO_POKER_GAME_IDS.has(id) || !videoPokerDrafted;
  const markDrafted = (id: string): void => {
    usedGameIds.add(id);
    if (VIDEO_POKER_GAME_IDS.has(id)) videoPokerDrafted = true;
  };

  // Hearts picks exactly two of Baccarat, Roulette and Craps, then fills the
  // remaining three slots from the rest of the Hearts roster.
  const heartsGames = allGames.filter((g) => g.wing === 'hearts').map((g) => g.gameId);
  const heartsCore = shuffleWithRng(
    heartsGames.filter((id) => HEARTS_CORE_GAME_IDS.has(id)),
    rng,
  ).slice(0, 2);
  // The unchosen core table may still come back as one of the three fillers.
  const heartsFillers = shuffleWithRng(
    heartsGames.filter((id) => !heartsCore.includes(id)),
    rng,
  ).slice(0, GAMES_PER_WING - heartsCore.length);
  pickedByWing.hearts = [...heartsCore, ...heartsFillers];
  for (const id of pickedByWing.hearts) usedGameIds.add(id);

  // Other Wings keep their pinned core tables and fill remaining slots randomly.
  for (const wing of SUITS) {
    if (wing === 'hearts') continue;
    const wingGames = allGames.filter((g) => g.wing === wing).map((g) => g.gameId);
    const pinned = wingGames.filter((id) => PINNED_HEIST_GAME_IDS.has(id));
    const optionalPool = shuffleWithRng(
      wingGames.filter((id) => !PINNED_HEIST_GAME_IDS.has(id)),
      rng,
    );
    const chosen = [];
    for (const id of [...pinned, ...optionalPool]) {
      if (chosen.length >= GAMES_PER_WING) break;
      if (!canDraft(id) || usedGameIds.has(id)) continue;
      chosen.push(id);
      markDrafted(id);
    }
    pickedByWing[wing] = chosen;
    for (const id of chosen) markDrafted(id);
  }

  // If any Wing has fewer than GAMES_PER_WING native titles (e.g. hearts has 4),
  // fill its remaining slot(s) from unpicked games across GAME_REGISTRY so total = 20 active games.
  const leftoverPool = shuffleWithRng(
    allGames.map((g) => g.gameId).filter((id) => !usedGameIds.has(id) && canDraft(id)),
    rng,
  );
  for (const wing of SUITS) {
    while (pickedByWing[wing].length < GAMES_PER_WING && leftoverPool.length > 0) {
      const extraId = leftoverPool.shift();
      if (extraId && canDraft(extraId)) {
        pickedByWing[wing].push(extraId);
        markDrafted(extraId);
      }
    }
  }

  return pickedByWing;
}

interface PendingCardTemplate {
  id: string;
  rank: BaseRank;
  targetWing: WingId;
  kind: 'perk' | 'curse';
  effectId: PerkId | CurseId;
}

function buildUnplacedSuitDecks(
  selectedPerks: readonly PerkId[],
  selectedCurses: readonly CurseId[],
  rng: () => number,
): Record<WingId, { native: PendingCardTemplate[]; foreign: PendingCardTemplate[] }> {
  const bySuit = {} as Record<WingId, { native: PendingCardTemplate[]; foreign: PendingCardTemplate[] }>;

  for (const suit of SUITS) {
    const cards: PendingCardTemplate[] = [];
    PERK_RANKS.forEach((rank, idx) => {
      cards.push({
        id: `${suit}_${rank}`,
        rank,
        targetWing: suit,
        kind: 'perk',
        effectId: selectedPerks[idx],
      });
    });
    CURSE_RANKS.forEach((rank, idx) => {
      cards.push({
        id: `${suit}_${rank}`,
        rank,
        targetWing: suit,
        kind: 'curse',
        effectId: selectedCurses[idx],
      });
    });

    const shuffled = shuffleWithRng(cards, rng);
    bySuit[suit] = {
      native: shuffled.slice(0, NATIVE_VS_FOREIGN_SLOTS_PER_WING.native),
      foreign: shuffled.slice(NATIVE_VS_FOREIGN_SLOTS_PER_WING.native),
    };
  }

  return bySuit;
}

function assignForeignCardsToWings(
  foreignBySuit: Record<WingId, PendingCardTemplate[]>,
  rng: () => number,
): Record<WingId, PendingCardTemplate[]> {
  // Each suit contributes 3 foreign cards and each Wing receives 3 foreign cards from suits !== wing.
  // Retry shuffling with deterministic rng until a valid no-same-suit assignment is found (instantaneous).
  const targetSlots: WingId[] = [];
  for (const wing of SUITS) {
    for (let i = 0; i < NATIVE_VS_FOREIGN_SLOTS_PER_WING.foreign; i++) {
      targetSlots.push(wing);
    }
  }

  const allForeign: PendingCardTemplate[] = SUITS.flatMap((s) => foreignBySuit[s]);

  for (let attempt = 0; attempt < 200; attempt++) {
    const shuffledCards = shuffleWithRng(allForeign, rng);
    const assigned: Record<WingId, PendingCardTemplate[]> = {
      spades: [],
      hearts: [],
      clubs: [],
      diamonds: [],
    };
    let valid = true;

    for (let i = 0; i < targetSlots.length; i++) {
      const hostWing = targetSlots[i];
      const card = shuffledCards[i];
      if (card.targetWing === hostWing) {
        valid = false;
        break;
      }
      assigned[hostWing].push(card);
    }

    if (valid) return assigned;
  }

  // Deterministic fallback cyclic rotation: guaranteed card.targetWing !== hostWing
  const fallback: Record<WingId, PendingCardTemplate[]> = {
    spades: [],
    hearts: [],
    clubs: [],
    diamonds: [],
  };
  for (let i = 0; i < SUITS.length; i++) {
    const sourceSuit = SUITS[i];
    const cards = foreignBySuit[sourceSuit];
    for (let k = 0; k < cards.length; k++) {
      const destWing = SUITS[(i + k + 1) % SUITS.length];
      fallback[destWing].push(cards[k]);
    }
  }
  return fallback;
}

function assignCardsToGamesInWing(
  gameIds: readonly string[],
  nativeCards: readonly PendingCardTemplate[],
  foreignCards: readonly PendingCardTemplate[],
  rng: () => number,
): BaseDeckCard[] {
  // 5 games in the Wing: 3 hold (1 native + 1 foreign), 2 hold (1 native + 1 native).
  // Every game holds at most 1 foreign-suit card and never holds two cards of the same rank.
  for (let attempt = 0; attempt < 200; attempt++) {
    const shuffledGames = shuffleWithRng(gameIds, rng);
    const shuffledNative = shuffleWithRng(nativeCards, rng);
    const shuffledForeign = shuffleWithRng(foreignCards, rng);

    const paired: Array<{ gameId: string; cards: [PendingCardTemplate, PendingCardTemplate] }> = [];
    let valid = true;

    // First 3 games get 1 native + 1 foreign
    for (let i = 0; i < 3; i++) {
      const nCard = shuffledNative[i];
      const fCard = shuffledForeign[i];
      if (nCard.rank === fCard.rank) {
        valid = false;
        break;
      }
      paired.push({ gameId: shuffledGames[i], cards: [nCard, fCard] });
    }
    if (!valid) continue;

    // Remaining 2 games get 2 native cards (all native cards share targetWing so ranks are already distinct)
    for (let i = 0; i < 2; i++) {
      const n1 = shuffledNative[3 + i * 2];
      const n2 = shuffledNative[3 + i * 2 + 1];
      if (n1.rank === n2.rank) {
        valid = false;
        break;
      }
      paired.push({ gameId: shuffledGames[3 + i], cards: [n1, n2] });
    }
    if (!valid) continue;

    return paired.flatMap(({ gameId, cards }) =>
      cards.map((c) => ({
        id: c.id,
        rank: c.rank,
        targetWing: c.targetWing,
        hostedOnGameId: gameId,
        kind: c.kind,
        effectId: c.effectId,
        isRevealed: false,
        isUnlocked: false,
      })),
    );
  }

  throw new Error('Failed to assign Wing cards without duplicate ranks.');
}

function revealInitialCards(cards: BaseDeckCard[], rng: () => number): BaseDeckCard[] {
  const byGame = new Map<string, BaseDeckCard[]>();
  for (const card of cards) {
    const list = byGame.get(card.hostedOnGameId) ?? [];
    list.push(card);
    byGame.set(card.hostedOnGameId, list);
  }

  const allGameIds = Array.from(byGame.keys());
  const gamesWithPerk = shuffleWithRng(
    allGameIds.filter((gid) => (byGame.get(gid) ?? []).some((c) => c.kind === 'perk')),
    rng,
  );

  // Weight at least 4 of the 7 initial reveals to be Perks, across 7 distinct games
  const revealedIds = new Set<string>();
  const revealedGames = new Set<string>();

  const guaranteedPerks = Math.min(4, gamesWithPerk.length);
  for (let i = 0; i < guaranteedPerks; i++) {
    const gid = gamesWithPerk[i];
    const perkCards = shuffleWithRng(
      (byGame.get(gid) ?? []).filter((c) => c.kind === 'perk'),
      rng,
    );
    if (perkCards[0]) {
      revealedIds.add(perkCards[0].id);
      revealedGames.add(gid);
    }
  }

  const remainingGames = shuffleWithRng(
    allGameIds.filter((gid) => !revealedGames.has(gid)),
    rng,
  );
  for (const gid of remainingGames) {
    if (revealedIds.size >= INITIAL_REVEALED_CARDS) break;
    const candidates = shuffleWithRng(byGame.get(gid) ?? [], rng);
    if (candidates[0]) {
      revealedIds.add(candidates[0].id);
      revealedGames.add(gid);
    }
  }

  return cards.map((card) =>
    revealedIds.has(card.id) ? { ...card, isRevealed: true } : card,
  );
}

function createInitialGameObjectives(
  activeGamesByWing: Record<WingId, string[]>,
  rng: () => number,
  mutators: Record<string, HeistGameMutator>,
): Record<string, Record<ObjectiveType, GameObjectiveProgress>> {
  const out: Record<string, Record<ObjectiveType, GameObjectiveProgress>> = {};
  for (const wing of SUITS) {
    for (const gameId of activeGamesByWing[wing]) {
      const base = GAME_OBJECTIVE_TARGETS[gameId];
      const mutator = mutators[gameId] ?? null;
      const entry = {} as Record<ObjectiveType, GameObjectiveProgress>;
      for (const objType of OBJECTIVE_TYPES) {
        const baseTarget = base?.[objType] ?? 0;
        const jittered = jitteredTarget(rng, baseTarget, objType);
        entry[objType] = {
          type: objType,
          current: 0,
          target: applyMutatorTargetAdjustment(jittered, mutator, objType),
          streak: 0,
          completed: false,
        };
      }
      out[gameId] = entry;
    }
  }
  return out;
}

function rollRunMutators(
  activeGamesByWing: Record<WingId, string[]>,
  rng: () => number,
): Record<string, HeistGameMutator> {
  const out: Record<string, HeistGameMutator> = {};
  for (const wing of SUITS) {
    for (const gameId of activeGamesByWing[wing]) {
      const rolled = rollGameMutator(rng, gameId);
      if (rolled) out[gameId] = rolled;
    }
  }
  return out;
}

const VAULT_ARCHETYPES: readonly VaultArchetype[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

function createInitialVaultCards(rng: () => number): VaultCardState[] {
  const cards: VaultCardState[] = [];
  for (const rank of VAULT_RANKS) {
    // Each rank draws 4 of the 7 archetypes, one per suit.
    const archetypes = shuffleWithRng(VAULT_ARCHETYPES, rng).slice(0, SUITS.length);
    SUITS.forEach((suit, idx) => {
      cards.push({
        id: `${suit}_${rank}`,
        rank,
        archetype: archetypes[idx],
        isUnlocked: false,
        isEquipped: false,
        progress: 0,
        target: 0,
        perGameCounts: {},
        rollingWindowHistory: [],
        completed: false,
      });
    });
  }
  return cards;
}

export function createNewHeistRun(seed?: number, houseRulesMode: HouseRulesMode = 'fair'): HeistRunState {
  const resolvedSeed =
    typeof seed === 'number' && Number.isFinite(seed) ? Math.trunc(seed) : Date.now();
  const rng = createMulberry32(resolvedSeed);

  const activePerks = shuffleWithRng(ALL_PERK_IDS, rng).slice(0, 5);
  const activeCurses = shuffleWithRng(ALL_CURSE_IDS, rng).slice(0, 5);

  const activeGamesByWing = sampleActiveGamesPerWing(rng);
  const unplacedBySuit = buildUnplacedSuitDecks(activePerks, activeCurses, rng);

  const foreignInput = {
    spades: unplacedBySuit.spades.foreign,
    hearts: unplacedBySuit.hearts.foreign,
    clubs: unplacedBySuit.clubs.foreign,
    diamonds: unplacedBySuit.diamonds.foreign,
  };
  const foreignByWing = assignForeignCardsToWings(foreignInput, rng);

  const rawBaseCards: BaseDeckCard[] = [];
  const wings = {} as Record<WingId, HeistWingState>;

  for (const wing of SUITS) {
    const activeGameIds = activeGamesByWing[wing];
    const wingCards = assignCardsToGamesInWing(
      activeGameIds,
      unplacedBySuit[wing].native,
      foreignByWing[wing],
      rng,
    );
    rawBaseCards.push(...wingCards);

    wings[wing] = {
      activeGameIds,
      quarantineGameId: null,
      quarantineRoundsLeft: 0,
      pushSaveCounter: 0,
      lossCounter: 0,
    };
  }

  const baseCards = revealInitialCards(rawBaseCards, rng);
  const gameMutators = rollRunMutators(activeGamesByWing, rng);

  return {
    seed: resolvedSeed,
    houseRulesMode,
    bankroll: STARTING_BANKROLL,
    activePerks,
    activeCurses,
    paidPeeksCount: 0,
    freeScoutsRemaining: 0,
    wings,
    baseCards,
    gameObjectives: createInitialGameObjectives(activeGamesByWing, rng, gameMutators),
    gameMutators,
    gameRoundsPlayed: {},
    vault: {
      isOpen: false,
      activeWave: null,
      equippedCardIds: [],
      cards: createInitialVaultCards(rng),
      lockdownActive: false,
    },
    dealerLog: [],
    shop: {
      purchases: {},
      pairPeekExempt: [],
      revealedPairGameIds: [],
      pendingQuarantineRounds: 0,
    },
    chipHistory: [STARTING_BANKROLL],
    roundsPlayed: 0,
    hasSeenIntro: false,
    hasPickedInitialTable: false,
  };
}
