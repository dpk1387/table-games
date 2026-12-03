/**
 * The House Deck Heist — endgame challenge mode.
 *
 * One run deals 20 random games. Each game hides two cards, one Perk and one
 * Curse, and each card is locked behind a secret pair of that game's four
 * objectives. The whole 52-card deck (40 game cards + 12 vault cards) is the
 * win condition.
 */
import {
  HEIST_OBJECTIVE_SLOTS,
  HEIST_OBJECTIVES,
  hasHeistObjectives,
  heistObjectiveTest,
} from './houseDeckHeistObjectives.js';

export const HEIST_STARTING_BANKROLL = 2500;
export const HEIST_PEEK_BASE_COST = 50;
export const HEIST_PEEK_STEP = 5;
export const HEIST_PEEK_MAX = 6;
export const HEIST_PEEK_COST = HEIST_PEEK_BASE_COST;
export const HEIST_BASE_MIN_BET = 1;
export const HEIST_BASE_MAX_BET = 10;
export const HEIST_VAULT_UNLOCK_AT = 36;
export const HEIST_TOTAL_ROUNDS_TARGET = 25000;

export const HEIST_WINGS = {
  spades: { key: 'spades', suit: '♠', label: 'Spades Wing', short: 'Spades', accent: 'sky' },
  hearts: { key: 'hearts', suit: '♥', label: 'Hearts Wing', short: 'Hearts', accent: 'rose' },
  clubs: { key: 'clubs', suit: '♣', label: 'Clubs Wing', short: 'Clubs', accent: 'emerald' },
  diamonds: { key: 'diamonds', suit: '♦', label: 'Diamonds Wing', short: 'Diamonds', accent: 'amber' },
};

export const HEIST_SUIT_TO_WING = { '♠': 'spades', '♥': 'hearts', '♣': 'clubs', '♦': 'diamonds' };
const WING_ORDER = ['spades', 'hearts', 'clubs', 'diamonds'];

/** Twenty games per run, two cards each. */
export const HEIST_GAME_COUNT = 20;

export const HEIST_GAME_CATALOGUE = [
  { key: 'blackjack', name: 'Standard Blackjack', short: 'Blackjack', wing: 'spades' },
  { key: 'freebet', name: 'Free Bet Blackjack', short: 'Free Bet', wing: 'spades' },
  { key: 'spanish21', name: 'Spanish 21', short: 'Spanish 21', wing: 'spades' },
  { key: 'blackjackswitch', name: 'Blackjack Switch', short: 'BJ Switch', wing: 'spades' },
  { key: 'doubledownmadness', name: 'Double Down Madness', short: 'DDM', wing: 'spades' },
  { key: 'baccarat', name: 'Baccarat', short: 'Baccarat', wing: 'hearts' },
  { key: 'roulette', name: 'Roulette', short: 'Roulette', wing: 'hearts' },
  { key: 'craps', name: 'Craps', short: 'Craps', wing: 'hearts' },
  { key: 'sicbo', name: 'Sic Bo', short: 'Sic Bo', wing: 'hearts' },
  { key: 'ultimateth', name: "Ultimate Texas Hold'em", short: 'UTH', wing: 'clubs' },
  { key: 'threecard', name: 'Three Card Poker', short: '3 Card', wing: 'clubs' },
  { key: 'caribbeanstud', name: 'Caribbean Stud Poker', short: 'Caribbean', wing: 'clubs' },
  { key: 'crazy4poker', name: 'Crazy 4 Poker', short: 'Crazy 4', wing: 'clubs' },
  { key: 'highcardflush', name: 'High Card Flush', short: 'HCF', wing: 'clubs' },
  { key: 'djwild', name: 'DJ Wild Stud Poker', short: 'DJ Wild', wing: 'diamonds' },
  { key: 'paigow', name: 'Face Up Pai Gow Poker', short: 'Pai Gow', wing: 'diamonds' },
  { key: 'mississippistud', name: 'Mississippi Stud', short: 'Miss Stud', wing: 'diamonds' },
  { key: 'letitride', name: 'Let It Ride', short: 'Let It Ride', wing: 'diamonds' },
  { key: 'videopoker', name: 'Video Poker', short: 'Video Poker', wing: 'diamonds' },
  { key: 'keno', name: 'Keno', short: 'Keno', wing: 'diamonds' },
  { key: 'casinowar', name: 'Casino War', short: 'Casino War', wing: 'hearts' },
];

export const HEIST_GAME_BY_KEY = Object.fromEntries(HEIST_GAME_CATALOGUE.map((g) => [g.key, g]));

function prettifyGameKey(key) {
  const spaced = String(key).replace(/[_-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  return spaced.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function heistEligibleGames() {
  const known = HEIST_GAME_CATALOGUE.filter((game) => HEIST_GAME_BY_KEY[game.key] === game);
  const extras = Object.keys(HEIST_OBJECTIVES)
    .filter((key) => !HEIST_GAME_BY_KEY[key])
    .map((key) => ({ key, name: prettifyGameKey(key), short: prettifyGameKey(key), wing: 'diamonds' }));
  return [...known, ...extras].filter((game) => hasHeistObjectives(game.key));
}

function shuffle(list, rand = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function assignWings(keys) {
  const out = {};
  const per = Math.ceil(keys.length / WING_ORDER.length);
  keys.forEach((key, index) => {
    out[key] = WING_ORDER[Math.min(WING_ORDER.length - 1, Math.floor(index / per))];
  });
  return out;
}

/** Five games from each suit's family, so every wing always holds ten base cards. */
export function pickHeistGames(rand = Math.random) {
  const eligible = heistEligibleGames();
  const chosen = [];
  // Five games per wing gives every suit its ten base cards (ranks 2-6 and 7-J).
  // Hearts only has four dice/table games, so Casino War fills its fifth seat.
  for (const wing of WING_ORDER) {
    const family = shuffle(eligible.filter((game) => game.wing === wing), rand);
    chosen.push(...family.slice(0, 5));
  }
  return chosen.slice(0, HEIST_GAME_COUNT);
}

export function heistGames(run) {
  const order = Array.isArray(run?.gameOrder) ? run.gameOrder : null;
  if (order?.length) {
    return order.map((entry) => ({
      key: entry.key,
      wing: entry.wing,
      ...(HEIST_GAME_BY_KEY[entry.key] || { name: entry.key, short: entry.key }),
    }));
  }
  const keys = Object.keys(run?.games || {});
  const wings = assignWings(keys);
  return keys.map((key) => ({ key, wing: wings[key], ...(HEIST_GAME_BY_KEY[key] || { name: key, short: key }) }));
}

export function heistGame(run, gameKey) {
  if (!gameKey) return null;
  return heistGames(run).find((game) => game.key === gameKey) || null;
}

export function heistWingGames(run, wingKey) {
  return heistGames(run).filter((game) => game.wing === wingKey);
}

export function isHeistGameInRun(run, gameKey) {
  return Boolean(run?.games?.[gameKey]);
}

/**
 * Base cards are seeded cross-suit: a card found on a Spades table can be a
 * Hearts card and buff or curse the Hearts Wing. The suit always names the
 * wing the card affects, never the table that dropped it.
 */
export function heistWingForCard(run, card) {
  if (!card) return null;
  return HEIST_SUIT_TO_WING[card.suit] || null;
}

const RANK_ORDER = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const PERK_RANKS = ['2', '3', '4', '5', '6'];
const CURSE_RANKS = ['7', '8', '9', '10', 'J'];
const SUITS = ['♠', '♥', '♣', '♦'];

export const HEIST_PERK_CARDS = PERK_RANKS.flatMap((rank) =>
  SUITS.map((suit) => ({ id: `${rank}${suit}`, rank, suit, kind: 'perk' }))
);
export const HEIST_CURSE_CARDS = CURSE_RANKS.flatMap((rank) =>
  SUITS.map((suit) => ({ id: `${rank}${suit}`, rank, suit, kind: 'curse' }))
);
export const HEIST_VAULT_CARDS = ['Q', 'K', 'A'].flatMap((rank) =>
  SUITS.map((suit) => ({ id: `${rank}${suit}`, rank, suit, kind: 'vault' }))
);

export const HEIST_ALL_CARDS = [...HEIST_PERK_CARDS, ...HEIST_CURSE_CARDS, ...HEIST_VAULT_CARDS];
const CARD_BY_ID = Object.fromEntries(HEIST_ALL_CARDS.map((c) => [c.id, c]));

export function getHeistCard(id) {
  return CARD_BY_ID[id] || null;
}

export const HEIST_PERKS = [
  {
    id: 'accelerator',
    name: 'Progress Accelerator',
    short: '+1 Bonus Tick',
    text: 'Every 5th qualifying win toward any objective in this wing grants +1 bonus progress.',
  },
  {
    id: 'injection',
    name: 'Bankroll Injection',
    short: '+100 Units',
    text: 'Adds +100 units to the run bankroll when unlocked (capped at 5,000 units).',
  },
  {
    id: 'sideEdge',
    name: 'Side-Bet Edge',
    short: '+1 Side-Bet Max & Shield',
    text: 'Raises the side-bet maximum in this wing by +1 unit and refunds 0.25 units whenever a side bet loses.',
  },
  {
    id: 'pushProtection',
    name: 'Push Protection',
    short: 'Loss-to-Push Save',
    text: 'Once every 10 rounds in this wing, a losing main bet is converted into a push.',
  },
  {
    id: 'highRoller',
    name: 'High-Roller Ceiling',
    short: '+2 Table Max',
    text: 'Raises the maximum main bet in this wing by +2 units.',
  },
  {
    id: 'freeScout',
    name: 'Free Scout',
    short: '1 Free Card Reveal',
    text: 'Grants one free Peek on any unrevealed card on the grid.',
  },
  {
    id: 'targetRelief',
    name: 'Target Relief',
    short: '-15% Remaining Count',
    text: 'Reduces the remaining count on every incomplete objective in this wing by 15% (at least 1).',
  },
];

export const HEIST_CURSES = [
  {
    id: 'minHike',
    name: 'Min Bet Hike',
    short: '+1 Unit Floor',
    text: 'Raises the minimum main bet in this wing by +1 unit.',
  },
  {
    id: 'ceilingDrop',
    name: 'Bet Ceiling Drop',
    short: '-1 Unit Cap',
    text: 'Lowers the maximum main bet in this wing by 1 unit (never below 2 units).',
  },
  {
    id: 'sideLock',
    name: 'Side-Bet Lock',
    short: '0.50-Unit Cap',
    text: 'Caps every side bet and prop bet in this wing at 0.50 units.',
  },
  {
    id: 'rake',
    name: 'House Rake',
    short: '5% Win Tax',
    text: 'Takes 5% of net main-hand profits in this wing (rounded down to 0.25, minimum 0.25 on wins of 2+ units).',
  },
  {
    id: 'friction',
    name: 'Objective Friction',
    short: 'Multiplier Freeze',
    text: 'Disables +2 / +3 rare-bonus progress multipliers in this wing: every qualifying hit advances by exactly +1.',
  },
  {
    id: 'scoutBlackout',
    name: 'Scout Blackout',
    short: 'Double Peek Cost',
    text: 'Doubles the bankroll cost of Peeking any face-down card in this wing.',
  },
  {
    id: 'quarantine',
    name: 'Wing Quarantine',
    short: 'Table Lock-In',
    text: 'After entering a game in this wing, play 50 rounds there or unlock a card before switching tables.',
  },
];

const PERK_BY_ID = Object.fromEntries(HEIST_PERKS.map((perk) => [perk.id, perk]));
const CURSE_BY_ID = Object.fromEntries(HEIST_CURSES.map((curse) => [curse.id, curse]));

export const HEIST_VAULT_ARCHETYPES = {
  '♠': { key: 'a', label: 'Archetype A', text: 'Grind, volume and bankroll profit targets' },
  '♥': { key: 'b', label: 'Archetype B', text: 'High-odds luck hits (12:1 and higher)' },
  '♣': { key: 'c', label: 'Archetype C', text: 'Side-bet and combo sweeps' },
  '♦': { key: 'd', label: 'Archetype D', text: 'High-stakes suboptimal play gauntlets' },
};

const VAULT_RANK_TIER = { Q: 0, K: 1, A: 2 };

export const HEIST_VAULT_TARGETS = {
  a: [150, 300, 500],
  b: [3, 6, 12],
  c: [30, 60, 100],
  d: [12, 24, 40],
};

export function heistEffectForCard(card, run = null) {
  if (!card) return '';
  if (card.kind === 'vault') {
    const archetype = HEIST_VAULT_ARCHETYPES[card.suit];
    const tier = VAULT_RANK_TIER[card.rank] || 0;
    const target = HEIST_VAULT_TARGETS[archetype.key]?.[tier];
    return `${archetype.label} — ${archetype.text}: ${target}.`;
  }
  const wingKey = heistWingForCard(run, card) || HEIST_SUIT_TO_WING[card.suit];
  const assignment = run?.wingCards?.[wingKey]?.[card.kind === 'perk' ? 'perks' : 'curses']?.[card.rank];
  const fallback = card.kind === 'perk' ? HEIST_PERKS : HEIST_CURSES;
  const effect = (card.kind === 'perk' ? PERK_BY_ID[assignment] : CURSE_BY_ID[assignment]) || fallback[(Number(card.rank) || 2) - (card.kind === 'perk' ? 2 : 7)];
  if (!effect) return '';
  return `${HEIST_WINGS[wingKey].label} — ${effect.name}: ${effect.text}`;
}

export function heistEffectForWingCard(run, wingKey, kind, rank) {
  const assignment = run?.wingCards?.[wingKey]?.[kind === 'perk' ? 'perks' : 'curses']?.[rank];
  return (kind === 'perk' ? PERK_BY_ID[assignment] : CURSE_BY_ID[assignment]) || null;
}

/* ------------------------------------------------------------------ */
/* Run creation                                                        */
/* ------------------------------------------------------------------ */

function zeroProgress(gameKey) {
  const definition = HEIST_OBJECTIVES[gameKey] || {};
  return Object.fromEntries(
    HEIST_OBJECTIVE_SLOTS.filter((key) => definition[key]).map((key) => [key, { value: 0, state: null }])
  );
}

const PERK_RANKS_ALL = ['2', '3', '4', '5', '6'];
const CURSE_RANKS_ALL = ['7', '8', '9', '10', 'J'];

/** Five perks land on 2–6 and five curses on 7–J, one per rank, in every wing. */
function dealWingCards(rand) {
  const out = {};
  for (const wing of WING_ORDER) {
    const perks = shuffle(HEIST_PERKS.map((perk) => perk.id), rand).slice(0, 5);
    const curses = shuffle(HEIST_CURSES.map((curse) => curse.id), rand).slice(0, 5);
    out[wing] = {
      perks: Object.fromEntries(PERK_RANKS_ALL.map((rank, index) => [rank, perks[index]])),
      curses: Object.fromEntries(CURSE_RANKS_ALL.map((rank, index) => [rank, curses[index]])),
    };
  }
  return out;
}

/**
 * Deals each wing ten base cards: five of its native suit and five foreign
 * suits, one card per rank 2-J. Every game then receives one perk and one curse
 * from its wing's ten, split into two hidden objective pairs.
 */
function dealWingHands(rand) {
  // One card of every rank per wing. Each rank sends exactly two suits to their
  // native wing and the other two to foreign wings, with every wing receiving
  // its own suit on exactly five ranks. That gives each wing five native and
  // five foreign cards, so cross-suit cards change which wing they affect
  // without changing the five perks / five curses per wing.
  const hands = Object.fromEntries(WING_ORDER.map((wing) => [wing, []]));
  const wingSuit = { spades: '♠', hearts: '♥', clubs: '♣', diamonds: '♦' };
  // Five rounds of two disjoint pairs give ten pairs in which every wing appears
  // exactly five times.
  const nativePairs = [];
  for (let round = 0; round < 5; round += 1) {
    const order = shuffle(WING_ORDER, rand);
    nativePairs.push([order[0], order[1]], [order[2], order[3]]);
  }
  const pairsForRanks = shuffle(nativePairs, rand);
  [...PERK_RANKS_ALL, ...CURSE_RANKS_ALL].forEach((rank, rankIndex) => {
    const nativeWings = pairsForRanks[rankIndex];
    const foreignWings = WING_ORDER.filter((wing) => !nativeWings.includes(wing));
    nativeWings.forEach((wing) => hands[wing].push(`${rank}${wingSuit[wing]}`));
    // A foreign card must not land on its own suit, so each wing takes the suit
    // of the next foreign wing (a swap here, since only two wings are foreign).
    foreignWings.forEach((wing, index) => {
      const donor = foreignWings[(index + 1) % foreignWings.length];
      hands[wing].push(`${rank}${wingSuit[donor]}`);
    });
  });
  for (const wing of WING_ORDER) {
    const cards = hands[wing];
    const perks = shuffle(cards.filter((id) => PERK_RANKS_ALL.includes(id.replace(/[♠♥♣♦]/, ''))), rand);
    const curses = shuffle(cards.filter((id) => CURSE_RANKS_ALL.includes(id.replace(/[♠♥♣♦]/, ''))), rand);
    hands[wing] = shuffle(perks.map((perk, index) => [perk, curses[index]]), rand);
  }
  return hands;
}

function dealHiddenPairs(rand) {
  const objectives = shuffle(['a', 'b', 'c', 'd'], rand);
  return shuffle([objectives.slice(0, 2), objectives.slice(2)], rand).map((pair) => pair.sort());
}

export function createHeistRun(rand = Math.random) {
  const roster = pickHeistGames(rand);
  const wingCards = dealWingCards(rand);
  const wingHands = dealWingHands(rand);
  // Seven games open with one card face up, each from a different table.
  const faceUpGames = new Set(shuffle(roster, rand).slice(0, 7).map((game) => game.key));
  const perWingIndex = { spades: 0, hearts: 0, clubs: 0, diamonds: 0 };
  const games = {};
  roster.forEach((game) => {
    const slot = perWingIndex[game.wing] || 0;
    perWingIndex[game.wing] = slot + 1;
    const [perkCardId, curseCardId] = wingHands[game.wing][slot];
    const pairs = dealHiddenPairs(rand);
    games[game.key] = {
      perkCardId,
      curseCardId,
      aIsPerk: rand() < 0.5,
      pairs: { a: pairs[0], b: pairs[1] },
      faceUp: faceUpGames.has(game.key) ? (rand() < 0.5 ? 'a' : 'b') : null,
      peeked: {},
      revealed: {},
      unlocked: {},
    };
  });
  return {
    id: `heist_${Date.now()}_${Math.floor(rand() * 1e6)}`,
    version: 5,
    createdAt: Date.now(),
    startingBankroll: HEIST_STARTING_BANKROLL,
    bankroll: HEIST_STARTING_BANKROLL,
    rounds: 0,
    status: 'active',
    games,
    wingCards,
    gameOrder: roster.map((game) => ({ key: game.key, wing: game.wing })),
    progress: Object.fromEntries(roster.map((g) => [g.key, zeroProgress(g.key)])),
    unlocked: [],
    peekCount: 0,
    peekSpend: 0,
    bonuses: { bankrollGranted: 0, pushes: {}, refunds: 0, pushTax: 0, freePeeks: 0, objectiveTicks: {}, rail: {} },
    wingWins: { spades: 0, hearts: 0, clubs: 0, diamonds: 0 },
    climb: Object.fromEntries(
      WING_ORDER.map((wing) => [wing, { net: 0, startBankroll: HEIST_STARTING_BANKROLL, best: 0 }])
    ),
    quarantine: null,
    bestCards: 0,
    bestRound: 0,
    endurance: { streak: 0, games: {} },
    clutchWins: {},
    vault: {
      open: false,
      tier: 'queens',
      selected: [],
      meters: { a: [0, 0, 0], b: [0, 0, 0], c: [0, 0, 0], d: [0, 0, 0] },
    },
    journal: [],
    log: [],
    lastUpdated: Date.now(),
  };
}

/** Cost of the next paid reveal: 50, then +5 each, doubled by Scout Blackout. */
export function heistPeekCost(run, gameKey = null) {
  if ((run?.bonuses?.freePeeks || 0) > 0) return 0;
  let cost = HEIST_PEEK_BASE_COST + HEIST_PEEK_STEP * Math.min(HEIST_PEEK_MAX, run?.peekCount || 0);
  if (gameKey) {
    const game = heistGame(run, gameKey);
    const wing = game && getHeistEffects(run).wings[game.wing];
    if (wing?.scoutBlackout) cost *= 2;
  }
  return cost;
}

export function heistPeekRemaining(run) {
  return Math.max(0, HEIST_PEEK_MAX - (run?.peekCount || 0));
}

export function heistPairsFor(run, gameKey) {
  return run?.games?.[gameKey]?.pairs || null;
}

export function heistPairForObjective(run, gameKey, objectiveKey) {
  const pairs = heistPairsFor(run, gameKey);
  if (!pairs) return null;
  if (pairs.a?.includes(objectiveKey)) return 'a';
  if (pairs.b?.includes(objectiveKey)) return 'b';
  return null;
}

export function heistCardForSlot(run, gameKey, slot) {
  const g = run?.games?.[gameKey];
  if (!g) return null;
  const isPerk = slot === 'a' ? g.aIsPerk : !g.aIsPerk;
  return getHeistCard(isPerk ? g.perkCardId : g.curseCardId);
}

export function heistSlotForCard(run, gameKey, cardId) {
  const g = run?.games?.[gameKey];
  if (!g) return null;
  if (g.perkCardId === cardId) return g.aIsPerk ? 'a' : 'b';
  if (g.curseCardId === cardId) return g.aIsPerk ? 'b' : 'a';
  return null;
}

export function isHeistSlotRevealed(run, gameKey, slot) {
  const g = run?.games?.[gameKey];
  if (!g) return false;
  return Boolean(g.unlocked?.[slot] || g.peeked?.[slot] || g.revealed?.[slot]);
}

export function isHeistSlotUnlocked(run, gameKey, slot) {
  return Boolean(run?.games?.[gameKey]?.unlocked?.[slot]);
}

/** A card's face is only public when its pair was bought or unlocked. */
export function heistCardVisibility(run, gameKey, slot) {
  const card = heistCardForSlot(run, gameKey, slot);
  if (!card) return null;
  return {
    card,
    unlocked: isHeistSlotUnlocked(run, gameKey, slot),
    faceUp: isHeistSlotRevealed(run, gameKey, slot),
    backColor: card.kind === 'curse' ? 'red' : 'blue',
  };
}

/* ------------------------------------------------------------------ */
/* Unlocking, peeking and effects                                      */
/* ------------------------------------------------------------------ */

export function countUnlockedGameCards(run) {
  if (!run) return 0;
  return heistGames(run).reduce((total, game) => {
    const g = run.games[game.key];
    return total + (g?.unlocked?.a ? 1 : 0) + (g?.unlocked?.b ? 1 : 0);
  }, 0);
}

export function isHeistCardUnlocked(run, cardId) {
  return Boolean(run?.unlocked?.includes(cardId));
}

export function heistUnlockedByWing(run) {
  const out = { spades: 0, hearts: 0, clubs: 0, diamonds: 0 };
  for (const game of heistGames(run)) {
    const g = run?.games?.[game.key];
    if (!g) continue;
    out[game.wing] += (g.unlocked?.a ? 1 : 0) + (g.unlocked?.b ? 1 : 0);
  }
  return out;
}

export function getHeistEffects(run) {
  const wings = {};
  for (const wing of WING_ORDER) {
    wings[wing] = {
      wing,
      perks: [],
      curses: [],
      minMain: HEIST_BASE_MIN_BET,
      maxMain: HEIST_BASE_MAX_BET,
      sideCapBonus: 0,
      sideLock: false,
      accelerate: false,
      injection: false,
      sideShield: false,
      pushProtection: false,
      highRoller: false,
      freeScout: false,
      targetRelief: false,
      minHike: false,
      ceilingDrop: false,
      rake: false,
      friction: false,
      scoutBlackout: false,
      quarantine: false,
    };
  }
  for (const cardId of run?.unlocked || []) {
    const card = getHeistCard(cardId);
    if (!card || card.kind === 'vault') continue;
    const wingKey = heistWingForCard(run, card) || HEIST_SUIT_TO_WING[card.suit];
    const wing = wings[wingKey];
    if (!wing) continue;
    const assignment = run?.wingCards?.[wingKey]?.[card.kind === 'perk' ? 'perks' : 'curses']?.[card.rank];
    const effect = card.kind === 'perk' ? PERK_BY_ID[assignment] : CURSE_BY_ID[assignment];
    const bucket = card.kind === 'perk' ? wing.perks : wing.curses;
    if (effect) bucket.push({ ...effect, cardId: card.id });
    switch (effect?.id) {
      case 'accelerator': wing.accelerate = true; break;
      case 'injection': wing.injection = true; break;
      case 'sideEdge': wing.sideShield = true; wing.sideCapBonus += 1; break;
      case 'pushProtection': wing.pushProtection = true; break;
      case 'highRoller': wing.highRoller = true; wing.maxMain += 2; break;
      case 'freeScout': wing.freeScout = true; break;
      case 'targetRelief': wing.targetRelief = true; break;
      case 'minHike': wing.minHike = true; wing.minMain += 1; break;
      case 'ceilingDrop': wing.ceilingDrop = true; wing.maxMain -= 1; break;
      case 'sideLock': wing.sideLock = true; break;
      case 'rake': wing.rake = true; break;
      case 'friction': wing.friction = true; break;
      case 'scoutBlackout': wing.scoutBlackout = true; break;
      case 'quarantine': wing.quarantine = true; break;
      default: break;
    }
  }
  for (const wing of Object.values(wings)) {
    if (wing.ceilingDrop) wing.maxMain = Math.max(2, wing.maxMain);
    wing.maxMain = Math.max(wing.minMain, wing.maxMain);
  }
  return { wings };
}

export function heistLimitsForGame(run, gameKey) {
  const effects = getHeistEffects(run);
  const game = heistGame(run, gameKey);
  const wing = effects.wings[game?.wing] || effects.wings.spades;
  let sideCap = Math.max(1, Math.round(wing.maxMain * 0.25) + wing.sideCapBonus);
  if (wing.sideLock) sideCap = Math.min(0.5, sideCap);
  return {
    minMain: wing.minMain,
    maxMain: Math.max(wing.minMain, wing.maxMain),
    sideCap,
    accelerate: wing.accelerate,
    friction: wing.friction,
    rake: wing.rake,
    sideShield: wing.sideShield,
    pushProtection: wing.pushProtection,
    quarantine: wing.quarantine,
  };
}

/** Wing Quarantine blocks a table switch until 50 rounds were played or a card was won. */
export function canEnterHeistGame(run, gameKey) {
  if (!run || run.status !== 'active') return { ok: false, reason: 'This run is not active.' };
  if (!isHeistGameInRun(run, gameKey)) return { ok: false, reason: 'That game is not in this run.' };
  const lock = run.quarantine;
  if (lock && lock.gameKey !== gameKey && (lock.rounds || 0) < 50) {
    return {
      ok: false,
      reason: `Wing Quarantine: play ${50 - (lock.rounds || 0)} more rounds at ${heistGame(run, lock.gameKey)?.name || lock.gameKey} (or unlock a card there) before switching.`,
    };
  }
  return { ok: true, reason: '' };
}

export function enterHeistGame(run, gameKey) {
  if (!run) return run;
  if (run.quarantine?.gameKey === gameKey) return run;
  const game = heistGame(run, gameKey);
  const wing = game && getHeistEffects(run).wings[game.wing];
  if (!wing?.quarantine) return run.quarantine ? { ...run, quarantine: null } : run;
  return { ...run, quarantine: { wing: game.wing, gameKey, rounds: 0 } };
}

export function heistCardCount(run) {
  return countUnlockedGameCards(run);
}

/* ------------------------------------------------------------------ */
/* Progress bookkeeping                                                */
/* ------------------------------------------------------------------ */

function clampBankroll(value) {
  return Math.max(0, Math.round(value * 4) / 4);
}

export function advanceHeistObjective(run, gameKey, objectiveKey, add, state) {
  const definition = HEIST_OBJECTIVES[gameKey]?.[objectiveKey];
  if (!definition || !isHeistGameInRun(run, gameKey)) return run;
  const current = run.progress?.[gameKey]?.[objectiveKey] || { value: 0, state: null };
  const nextState = state === undefined ? current.state : state;
  let amount = Math.max(0, Math.round(add || 0));
  // Objective Friction freezes every rare-bonus multiplier at a flat +1.
  if (amount > 1 && heistLimitsForGame(run, gameKey).friction) amount = 1;
  const value = Math.max(current.value, Math.min(definition.target, current.value + amount));
  if (value === current.value && nextState === current.state) return run;
  return {
    ...run,
    progress: {
      ...run.progress,
      [gameKey]: { ...(run.progress?.[gameKey] || {}), [objectiveKey]: { value, state: nextState } },
    },
  };
}

export function isHeistObjectiveComplete(run, gameKey, objectiveKey) {
  const definition = HEIST_OBJECTIVES[gameKey]?.[objectiveKey];
  if (!definition) return false;
  return (run.progress?.[gameKey]?.[objectiveKey]?.value || 0) >= definition.target;
}

/** Both objectives of a slot's hidden pair must be complete. */
export function isHeistSlotReady(run, gameKey, slot) {
  const parts = heistPairsFor(run, gameKey)?.[slot] || [];
  return parts.length > 0 && parts.every((key) => isHeistObjectiveComplete(run, gameKey, key));
}

export function heistSlotReadyCount(run, gameKey, slot) {
  const parts = heistPairsFor(run, gameKey)?.[slot] || [];
  return parts.filter((key) => isHeistObjectiveComplete(run, gameKey, key)).length;
}

export function unlockHeistCard(run, gameKey, slot) {
  const g = run.games?.[gameKey];
  if (!g || g.unlocked?.[slot]) return run;
  if (!isHeistSlotReady(run, gameKey, slot)) return run;
  const card = heistCardForSlot(run, gameKey, slot);
  if (!card) return run;
  let next = {
    ...run,
    games: {
      ...run.games,
      [gameKey]: { ...g, unlocked: { ...g.unlocked, [slot]: true }, revealed: { ...g.revealed, [slot]: true } },
    },
    unlocked: [...run.unlocked, card.id],
    log: [
      ...(run.log || []).slice(-40),
      { at: Date.now(), kind: card.kind, text: `${card.id} unlocked in ${heistGame(run, gameKey)?.name || gameKey}` },
    ],
  };
  // Unlocking a card here satisfies Wing Quarantine, even before 50 rounds.
  if (next.quarantine?.gameKey === gameKey) next = { ...next, quarantine: null };
  next = applyUnlockEffect(next, card);
  next = syncHeistVault(next);
  next.bestCards = Math.max(next.bestCards || 0, countUnlockedGameCards(next));
  return next;
}

function applyUnlockEffect(run, card) {
  const wingKey = heistWingForCard(run, card) || HEIST_SUIT_TO_WING[card.suit];
  const assignment = run?.wingCards?.[wingKey]?.[card.kind === 'perk' ? 'perks' : 'curses']?.[card.rank];
  const effect = card.kind === 'perk' ? PERK_BY_ID[assignment] : CURSE_BY_ID[assignment];
  let next = run;

  if (effect?.id === 'injection') {
    const gain = Math.max(0, Math.min(100, 5000 - (next.bankroll || 0)));
    if (gain > 0) {
      next = {
        ...next,
        bankroll: clampBankroll(next.bankroll + gain),
        bonuses: { ...next.bonuses, bankrollGranted: (next.bonuses?.bankrollGranted || 0) + gain },
      };
    }
  }

  if (effect?.id === 'freeScout') {
    next = {
      ...next,
      bonuses: { ...next.bonuses, freePeeks: (next.bonuses?.freePeeks || 0) + 1 },
    };
  }

  if (effect?.id === 'targetRelief') {
    const progress = { ...(next.progress || {}) };
    for (const game of heistGames(next)) {
      if (game.wing !== wingKey) continue;
      const definition = HEIST_OBJECTIVES[game.key] || {};
      const gameProgress = { ...(progress[game.key] || {}) };
      for (const key of HEIST_OBJECTIVE_SLOTS) {
        const objective = definition[key];
        if (!objective) continue;
        const current = gameProgress[key]?.value || 0;
        const remaining = objective.target - current;
        if (remaining <= 0) continue;
        const relief = Math.max(1, Math.ceil(remaining * 0.15));
        gameProgress[key] = { ...(gameProgress[key] || { state: null }), value: Math.min(objective.target, current + relief) };
      }
      progress[game.key] = gameProgress;
    }
    next = { ...next, progress };
  }

  return next;
}

/** Buy the reveal of one hidden pair: reveals the card and which objectives hide behind it. */
export function peekHeistCard(run, gameKey, slot) {
  const g = run?.games?.[gameKey];
  if (!g) return { ok: false, reason: 'Unknown game.', run };
  if (isHeistSlotRevealed(run, gameKey, slot)) return { ok: false, reason: 'That card is already face up.', run };
  if ((run.peekCount || 0) >= HEIST_PEEK_MAX) return { ok: false, reason: 'All 6 reveals are spent this run.', run };
  const free = (run.bonuses?.freePeeks || 0) > 0;
  const cost = heistPeekCost(run, gameKey);
  if (!free && (run.bankroll || 0) < cost) return { ok: false, reason: 'Not enough bankroll to peek.', run };
  const next = {
    ...run,
    bankroll: clampBankroll(run.bankroll - cost),
    peekCount: (run.peekCount || 0) + 1,
    peekSpend: (run.peekSpend || 0) + cost,
    bonuses: free ? { ...run.bonuses, freePeeks: (run.bonuses.freePeeks || 0) - 1 } : run.bonuses,
    games: { ...run.games, [gameKey]: { ...g, peeked: { ...g.peeked, [slot]: true } } },
  };
  return { ok: true, run: next };
}

export function autoCompleteHeistObjective(run, gameKey, slot) {
  const parts = heistPairsFor(run, gameKey)?.[slot] || [];
  if (!parts.length) return run;
  let next = run;
  for (const key of parts) {
    const definition = HEIST_OBJECTIVES[gameKey]?.[key];
    if (!definition) continue;
    const current = next.progress?.[gameKey]?.[key]?.value || 0;
    next = advanceHeistObjective(next, gameKey, key, Math.ceil(definition.target * 0.2), undefined);
  }
  if (isHeistSlotReady(next, gameKey, slot)) next = unlockHeistCard(next, gameKey, slot);
  return next;
}

export function settleHeistRound(run, gameKey, { net = 0, mainBet = 0 } = {}) {
  const game = heistGame(run, gameKey);
  if (!game) return run;
  const bankroll = clampBankroll(run.bankroll + net);
  const climb = { ...run.climb[game.wing] };
  let nextClimb;
  if (bankroll <= (climb.startBankroll || 0) - 150) {
    nextClimb = { net: 0, startBankroll: bankroll, best: climb.best || 0 };
  } else {
    const climbNet = Math.round(((climb.net || 0) + net) * 100) / 100;
    nextClimb = { net: climbNet, startBankroll: climb.startBankroll, best: Math.max(climb.best || 0, climbNet) };
  }
  const endurance = { ...run.endurance, games: { ...(run.endurance?.games || {}) } };
  if (bankroll < 500) {
    endurance.streak = 0;
    endurance.games = {};
  } else {
    endurance.streak = (endurance.streak || 0) + 1;
    endurance.games[gameKey] = (endurance.games[gameKey] || 0) + 1;
  }
  let next = {
    ...run,
    bankroll,
    rounds: (run.rounds || 0) + 1,
    bestRound: Math.max(run.bestRound || 0, run.rounds + 1),
    climb: { ...run.climb, [game.wing]: nextClimb },
    endurance: { ...endurance, bestStreak: Math.max(endurance.bestStreak || 0, endurance.streak) },
    lastUpdated: Date.now(),
  };
  next = syncHeistVault(next);
  if (next.bankroll <= 0 && next.status === 'active') {
    next.status = 'failed';
    next.finishedAt = Date.now();
    next.bestCards = Math.max(next.bestCards || 0, countUnlockedGameCards(next));
  }
  return next;
}

export function recordHeistObjectiveEvent(run, gameKey, event) {
  let next = run;
  const game = heistGame(next, gameKey);
  const limits = heistLimitsForGame(next, gameKey);
  let ticks = next.bonuses?.objectiveTicks?.[game?.wing] || 0;
  for (const key of HEIST_OBJECTIVE_SLOTS) {
    if (!HEIST_OBJECTIVES[gameKey]?.[key]) continue;
    const current = next.progress?.[gameKey]?.[key] || { value: 0, state: null };
    const { add, state } = heistObjectiveTest(gameKey, key, event, current.state);
    let bonus = 0;
    if (add > 0 && limits.accelerate) {
      ticks += 1;
      if (ticks % 5 === 0) bonus = 1;
    }
    next = advanceHeistObjective(next, gameKey, key, add + bonus, state);
  }
  if (game && ticks !== (next.bonuses?.objectiveTicks?.[game.wing] || 0)) {
    next = {
      ...next,
      bonuses: { ...next.bonuses, objectiveTicks: { ...(next.bonuses?.objectiveTicks || {}), [game.wing]: ticks } },
    };
  }
  for (const slot of ['a', 'b']) {
    if (isHeistSlotUnlocked(next, gameKey, slot)) continue;
    if (isHeistSlotReady(next, gameKey, slot)) next = unlockHeistCard(next, gameKey, slot);
  }
  return next;
}

export function applyHeistRound(
  run,
  gameKey,
  { net = 0, mainNet = net, sideNet = 0, mainBet = 0, win = false, push = false, clutch = false, events = [] } = {}
) {
  if (!run || run.status !== 'active') return run;
  if (!isHeistGameInRun(run, gameKey)) return run;
  let next = run;
  const game = heistGame(next, gameKey);
  const wing = getHeistEffects(next).wings[game?.wing];
  let settledNet = net;

  // Push Protection: every 10th round in the wing turns a main-bet loss into a push.
  if (wing?.pushProtection && !win && !push && mainNet < 0) {
    const rail = (next.bonuses?.rail?.[game.wing] || 0) + 1;
    next = { ...next, bonuses: { ...next.bonuses, rail: { ...(next.bonuses?.rail || {}), [game.wing]: rail } } };
    if (rail % 10 === 0) {
      settledNet += Math.abs(mainNet);
      next = { ...next, bonuses: { ...next.bonuses, pushTax: (next.bonuses?.pushTax || 0) + Math.abs(mainNet) } };
    }
  } else if (wing?.pushProtection) {
    const rail = (next.bonuses?.rail?.[game.wing] || 0) + 1;
    next = { ...next, bonuses: { ...next.bonuses, rail: { ...(next.bonuses?.rail || {}), [game.wing]: rail } } };
  }

  // Side-Bet Edge: losing side bets cost nothing beyond their stake.
  if (wing?.sideShield && sideNet < 0) {
    settledNet += 0.25;
    next = { ...next, bonuses: { ...next.bonuses, refunds: (next.bonuses?.refunds || 0) + 0.25 } };
  }

  // House Rake: 5% of a main-hand win of 2+ units, floored to 0.25.
  if (wing?.rake && win && mainNet >= 2) {
    const rake = Math.max(0.25, Math.floor((mainNet * 0.05) / 0.25) * 0.25);
    settledNet -= rake;
  }

  for (const event of events) {
    if (!event) continue;
    next = recordHeistObjectiveEvent(next, gameKey, event);
  }
  if (next.vault?.open) next = trackVaultMeters(next, { settledNet, mainNet, sideNet, mainBet, events, win });
  if (win) next = noteHeistWingWin(next, gameKey);
  next = settleHeistRound(next, gameKey, { net: settledNet, mainBet });

  // Wing Quarantine counts the rounds played on the locked table.
  if (next.quarantine?.gameKey === gameKey) {
    const rounds = (next.quarantine.rounds || 0) + 1;
    next = { ...next, quarantine: rounds >= 50 ? null : { ...next.quarantine, rounds } };
  }
  return syncHeistVault(next);
}

/** One counter per archetype, shared by that suit's Queen, King and Ace. */
function trackVaultMeters(run, { settledNet = 0, mainNet = 0, sideNet = 0, mainBet = 0, events = [], win = false } = {}) {
  if (!run.vault?.open) return run;
  const meters = { a: 0, b: 0, c: 0, d: 0, ...(run.vault.meters || {}) };
  const sideWins = events.reduce((total, e) => total + Math.max(0, Math.round(e?.sideWinCount || (e?.sideWin ? 1 : 0))), 0);
  const ratio = mainBet > 0 ? settledNet / mainBet : 0;
  const bigWin = win && (ratio >= 12 || events.some((e) => (e?.maxPayoutRatio || 0) >= 12));
  const subWins = events.filter((e) => e?.suboptimalWin).length;
  if (win) meters.a += 1;
  if (bigWin) meters.b += 1;
  meters.c += sideWins;
  meters.d += subWins;
  return { ...run, vault: { ...run.vault, meters } };
}

export function noteHeistWingWin(run, gameKey) {
  const game = heistGame(run, gameKey);
  if (!game) return run;
  return { ...run, wingWins: { ...run.wingWins, [game.wing]: (run.wingWins?.[game.wing] || 0) + 1 } };
}

/* ------------------------------------------------------------------ */
/* Vault                                                               */
/* ------------------------------------------------------------------ */

export const HEIST_A_UNLOCK_AT = 48;

const VAULT_TIERS = { queens: ['Q♠', 'Q♥', 'Q♣', 'Q♦'], kings: ['K♠', 'K♥', 'K♣', 'K♦'], aces: ['A♠', 'A♥', 'A♣', 'A♦'] };
const VAULT_RANK_KEY = { Q: 'Q', K: 'K', A: 'A' };

function tierComplete(run, tier) {
  return VAULT_TIERS[tier].every((id) => run.unlocked.includes(id));
}

export function heistVaultTier(run) {
  if (!tierComplete(run, 'queens')) return 'queens';
  if (!tierComplete(run, 'kings')) return 'kings';
  return 'aces';
}

export function heistVaultEligibility(run) {
  if (!run?.vault?.open) return Math.max(0, HEIST_VAULT_UNLOCK_AT - countUnlockedGameCards(run));
  const tier = heistVaultTier(run);
  if (tier !== 'aces') return 0;
  const lowerDone = ['Q♠', 'Q♥', 'Q♣', 'Q♦', 'K♠', 'K♥', 'K♣', 'K♦'].every((id) => run.unlocked.includes(id));
  if (!lowerDone) return 8;
  return Math.max(0, HEIST_A_UNLOCK_AT - countUnlockedGameCards(run));
}

/** Recompute the vault tier, keep two cards selected and collect finished ones. */
export function syncHeistVault(run) {
  if (!run) return run;
  const gameCards = countUnlockedGameCards(run);
  const open = run.vault?.open || gameCards >= HEIST_VAULT_UNLOCK_AT;
  if (!open) return run;

  const meters = { a: 0, b: 0, c: 0, d: 0, ...(run.vault?.meters || {}) };
  let next = {
    ...run,
    vault: {
      ...run.vault,
      open: true,
      tier: heistVaultTier({ ...run, vault: { ...run.vault, open: true } }),
      meters,
    },
  };

  const tier = heistVaultTier(next);
  next = { ...next, vault: { ...next.vault, tier } };
  const tierCards = VAULT_TIERS[tier] || [];

  // Aces stay sealed until every lower card is home and 48/52 cards are unlocked.
  const lowerDone = ['Q♠', 'Q♥', 'Q♣', 'Q♦', 'K♠', 'K♥', 'K♣', 'K♦'].every((id) => next.unlocked.includes(id));
  const acesOpen = tier !== 'aces' || (lowerDone && gameCards >= HEIST_A_UNLOCK_AT);
  const eligible = acesOpen ? tierCards.filter((id) => !next.unlocked.includes(id)) : [];

  let selected = (next.vault.selected || []).filter((id) => eligible.includes(id)).slice(0, 2);
  for (const id of eligible) {
    if (selected.length >= 2) break;
    if (!selected.includes(id)) selected.push(id);
  }
  next = { ...next, vault: { ...next.vault, selected } };

  for (const id of [...selected]) {
    if (!vaultMeterComplete(next, id)) continue;
    next = pushVaultUnlock(next, id, `Vault card secured: ${id}`);
  }
  return next;
}

export function vaultMeterComplete(run, cardId) {
  const card = getHeistCard(cardId);
  if (!card || card.kind !== 'vault') return false;
  const archetype = HEIST_VAULT_ARCHETYPES[card.suit];
  const tier = ['Q', 'K', 'A'].indexOf(VAULT_RANK_KEY[card.rank]);
  const target = HEIST_VAULT_TARGETS[archetype?.key]?.[tier] || 0;
  return (run.vault?.meters?.[archetype?.key] || 0) >= target;
}

export function heistVaultProgress(run) {
  if (!run?.vault?.open) return null;
  const tier = heistVaultTier(run);
  const cards = VAULT_TIERS[tier].map((id) => {
    const card = getHeistCard(id);
    const archetype = HEIST_VAULT_ARCHETYPES[card.suit];
    const tierIndex = ['Q', 'K', 'A'].indexOf(VAULT_RANK_KEY[card.rank]);
    const target = HEIST_VAULT_TARGETS[archetype.key]?.[tierIndex] || 0;
    const value = run.vault?.meters?.[archetype.key] || 0;
    return {
      card,
      text: heistEffectForCard(card, run),
      value,
      target,
      complete: value >= target,
      secured: run.unlocked.includes(id),
      selected: run.vault.selected?.includes(id),
    };
  });
  const lowerDone = ['Q♠', 'Q♥', 'Q♣', 'Q♦', 'K♠', 'K♥', 'K♣', 'K♦'].every((id) => run.unlocked.includes(id));
  return {
    tier,
    cards,
    locked: tier === 'aces' ? !(lowerDone && countUnlockedGameCards(run) >= HEIST_A_UNLOCK_AT) : false,
  };
}

/** Switch which vault cards a run is working on (same tier only, never a finished card). */
export function selectHeistVaultCards(run, cardIds) {
  const tier = run?.vault?.open ? heistVaultTier(run) : null;
  if (!tier) return run;
  const allowed = VAULT_TIERS[tier].filter((id) => !run.unlocked.includes(id));
  const chosen = cardIds.filter((id) => allowed.includes(id)).slice(0, 2);
  return { ...run, vault: { ...run.vault, selected: chosen } };
}

export function pushVaultUnlock(run, cardId, text) {
  if (run.unlocked.includes(cardId)) return run;
  const card = getHeistCard(cardId);
  const next = {
    ...run,
    unlocked: [...run.unlocked, cardId],
    quarantine: run.quarantine?.gameKey && [heistGame(run, run.quarantine.gameKey)?.perkCardId, heistGame(run, run.quarantine.gameKey)?.curseCardId].includes(cardId)
      ? null
      : run.quarantine,
    vault: { ...run.vault, selected: (run.vault?.selected || []).filter((id) => id !== cardId) },
    log: [...(run.log || []).slice(-40), { at: Date.now(), kind: card?.kind || 'vault', text }],
  };
  if (HEIST_ALL_CARDS.every((c) => next.unlocked.includes(c.id)) && next.status === 'active') {
    return { ...next, status: 'won', finishedAt: Date.now() };
  }
  return next;
}

/* ------------------------------------------------------------------ */
/* Display helpers                                                     */
/* ------------------------------------------------------------------ */

export function heistGameProgress(run, gameKey) {
  const definition = HEIST_OBJECTIVES[gameKey];
  if (!definition) return null;
  const objectives = Object.fromEntries(
    HEIST_OBJECTIVE_SLOTS.filter((key) => definition[key]).map((key) => {
      const objective = definition[key];
      const value = run.progress?.[gameKey]?.[key]?.value || 0;
      return [key, { text: objective.text, target: objective.target, value, complete: value >= objective.target }];
    })
  );
  const slots = Object.fromEntries(
    ['a', 'b'].map((slot) => {
      const parts = heistPairsFor(run, gameKey)?.[slot] || [];
      return [
        slot,
        {
          slot,
          objectives: parts,
          revealed: isHeistSlotRevealed(run, gameKey, slot),
          opened: isHeistSlotUnlocked(run, gameKey, slot),
          ready: isHeistSlotReady(run, gameKey, slot),
          readyCount: heistSlotReadyCount(run, gameKey, slot),
        },
      ];
    })
  );
  return { objectives, slots };
}

export function objectivePercent(value, target) {
  if (!target) return 0;
  return Math.min(100, Math.round(((value || 0) / target) * 100));
}

export function heistDeckGroups(run) {
  return WING_ORDER.map((wingKey) => {
    const wing = HEIST_WINGS[wingKey];
    const cards = heistGames(run)
      .filter((game) => game.wing === wingKey)
      .flatMap((game) => ['a', 'b'].map((slot) => heistCardForSlot(run, game.key, slot)))
      .filter(Boolean);
    return { ...wing, perks: cards.filter((c) => c.kind === 'perk'), curses: cards.filter((c) => c.kind === 'curse') };
  });
}

export function isHeistRunOver(run) {
  return !run || run.status === 'won' || run.status === 'failed';
}

export { RANK_ORDER, clampBankroll };
