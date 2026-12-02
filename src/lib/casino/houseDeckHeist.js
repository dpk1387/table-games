/**
 * The House Deck Heist — endgame challenge mode.
 *
 * A single run spans all 21 games: each game hides a Perk card and a Curse card,
 * and unlocking the whole 52-card deck is the win condition. Every unlocked card
 * activates a permanent modifier inside its own suit's wing.
 */
import {
  HEIST_OBJECTIVE_SLOTS,
  HEIST_OBJECTIVES,
  HEIST_SLOT_OBJECTIVES,
  hasHeistObjectives,
  heistObjectiveTest,
} from './houseDeckHeistObjectives.js';

export const HEIST_STARTING_BANKROLL = 2500;
export const HEIST_PEEK_COST = 50;
export const HEIST_BASE_MIN_BET = 1;
export const HEIST_BASE_MAX_BET = 5;
export const HEIST_VAULT_UNLOCK_AT = 38;
export const HEIST_TOTAL_ROUNDS_TARGET = 25000;

export const HEIST_WINGS = {
  spades: { key: 'spades', suit: '♠', label: 'Spades Wing', short: 'Spades', accent: 'sky' },
  hearts: { key: 'hearts', suit: '♥', label: 'Hearts Wing', short: 'Hearts', accent: 'rose' },
  clubs: { key: 'clubs', suit: '♣', label: 'Clubs Wing', short: 'Clubs', accent: 'emerald' },
  diamonds: { key: 'diamonds', suit: '♦', label: 'Diamonds Wing', short: 'Diamonds', accent: 'amber' },
};

export const HEIST_SUIT_TO_WING = { '♠': 'spades', '♥': 'hearts', '♣': 'clubs', '♦': 'diamonds' };

/** How many games one run draws out of the whole catalogue. */
export const HEIST_GAME_COUNT = 21;

/**
 * Every game the heist can draw from. A game only becomes part of a run if
 * `houseDeckHeistObjectives.js` also defines both of its objectives, so adding
 * a game means: one line here, two objectives there.
 */
export const HEIST_GAME_CATALOGUE = [
  { key: 'blackjack', name: 'Standard Blackjack', short: 'Blackjack' },
  { key: 'freebet', name: 'Free Bet Blackjack', short: 'Free Bet' },
  { key: 'spanish21', name: 'Spanish 21', short: 'Spanish 21' },
  { key: 'blackjackswitch', name: 'Blackjack Switch', short: 'BJ Switch' },
  { key: 'doubledownmadness', name: 'Double Down Madness', short: 'DDM' },
  { key: 'baccarat', name: 'Baccarat', short: 'Baccarat' },
  { key: 'roulette', name: 'Roulette', short: 'Roulette' },
  { key: 'craps', name: 'Craps', short: 'Craps' },
  { key: 'sicbo', name: 'Sic Bo', short: 'Sic Bo' },
  { key: 'ultimateth', name: "Ultimate Texas Hold'em", short: 'UTH' },
  { key: 'threecard', name: 'Three Card Poker', short: '3 Card' },
  { key: 'caribbeanstud', name: 'Caribbean Stud Poker', short: 'Caribbean' },
  { key: 'crazy4poker', name: 'Crazy 4 Poker', short: 'Crazy 4' },
  { key: 'highcardflush', name: 'High Card Flush', short: 'HCF' },
  { key: 'djwild', name: 'DJ Wild Stud Poker', short: 'DJ Wild' },
  { key: 'paigow', name: 'Face Up Pai Gow Poker', short: 'Pai Gow' },
  { key: 'mississippistud', name: 'Mississippi Stud', short: 'Miss Stud' },
  { key: 'letitride', name: 'Let It Ride', short: 'Let It Ride' },
  { key: 'videopoker', name: 'Video Poker', short: 'Video Poker' },
  { key: 'keno', name: 'Keno', short: 'Keno' },
  { key: 'casinowar', name: 'Casino War', short: 'Casino War' },
];

export const HEIST_GAME_BY_KEY = Object.fromEntries(HEIST_GAME_CATALOGUE.map((g) => [g.key, g]));

function prettifyGameKey(key) {
  const spaced = String(key).replace(/[_-]+/g, ' ').replace(/([a-z0-9])([A-Z])/g, '$1 $2');
  return spaced.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Games that can actually be dealt: both objectives are defined. A game with
 * objectives but no catalogue line still qualifies and gets a readable fallback
 * name, so teaching the heist a new game never needs more than its two goals.
 */
export function heistEligibleGames() {
  const known = HEIST_GAME_CATALOGUE.filter((game) => HEIST_GAME_BY_KEY[game.key] === game);
  const extras = Object.keys(HEIST_OBJECTIVES)
    .filter((key) => !HEIST_GAME_BY_KEY[key])
    .map((key) => ({ key, name: prettifyGameKey(key), short: prettifyGameKey(key) }));
  return [...known, ...extras].filter((game) => hasHeistObjectives(game.key));
}

/** Split a list of keys across the four wings as evenly as possible. */
function assignWings(keys) {
  const wings = Object.keys(HEIST_WINGS);
  const base = Math.floor(keys.length / wings.length);
  const extra = keys.length % wings.length;
  const out = {};
  let index = 0;
  wings.forEach((wing, position) => {
    const size = base + (position < extra ? 1 : 0);
    for (let n = 0; n < size; n += 1) {
      out[keys[index]] = wing;
      index += 1;
    }
  });
  return out;
}

/** Draw this run's games: a random slice of the catalogue, then a random wing for each. */
export function pickHeistGames(rand = Math.random) {
  const pool = shuffle(heistEligibleGames(), rand);
  const chosen = pool.slice(0, Math.min(HEIST_GAME_COUNT, pool.length));
  const wings = assignWings(chosen.map((game) => game.key));
  return chosen.map((game) => ({ ...game, wing: wings[game.key] }));
}

/** The games this run was dealt (wing included), oldest runs included. */
export function heistGames(run) {
  const order = Array.isArray(run?.gameOrder) ? run.gameOrder : null;
  if (order?.length) {
    return order.map((entry) => ({
      key: entry.key,
      wing: entry.wing,
      ...(HEIST_GAME_BY_KEY[entry.key] || { name: entry.key, short: entry.key }),
    }));
  }
  // Runs saved before the deck was randomised only stored the game map.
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

/** A card lives in the wing of the game hiding it (vault cards keep their suit's wing). */
export function heistWingForCard(run, card) {
  if (!card) return null;
  if (card.kind === 'vault') return HEIST_SUIT_TO_WING[card.suit] || null;
  for (const game of heistGames(run)) {
    const g = run?.games?.[game.key];
    if (g && (g.perkCardId === card.id || g.curseCardId === card.id)) return game.wing;
  }
  return HEIST_SUIT_TO_WING[card.suit] || null;
}

const RANK_ORDER = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const PERK_RANKS = ['2', '3', '4', '5', '6'];
const CURSE_RANKS = ['7', '8', '9', '10', 'J'];
const SUITS = ['♠', '♥', '♣', '♦'];

export const HEIST_PERK_CARDS = [
  { id: 'A♦', rank: 'A', suit: '♦', kind: 'perk' },
  ...PERK_RANKS.flatMap((rank) => SUITS.map((suit) => ({ id: `${rank}${suit}`, rank, suit, kind: 'perk' }))),
];

export const HEIST_CURSE_CARDS = [
  { id: 'A♥', rank: 'A', suit: '♥', kind: 'curse' },
  ...CURSE_RANKS.flatMap((rank) => SUITS.map((suit) => ({ id: `${rank}${suit}`, rank, suit, kind: 'curse' }))),
];

export const HEIST_VAULT_CARDS = [
  ...SUITS.map((suit) => ({ id: `Q${suit}`, rank: 'Q', suit, kind: 'vault' })),
  ...SUITS.map((suit) => ({ id: `K${suit}`, rank: 'K', suit, kind: 'vault' })),
  { id: 'A♠', rank: 'A', suit: '♠', kind: 'vault' },
  { id: 'A♣', rank: 'A', suit: '♣', kind: 'vault' },
];

export const HEIST_ALL_CARDS = [...HEIST_PERK_CARDS, ...HEIST_CURSE_CARDS, ...HEIST_VAULT_CARDS];

const CARD_BY_ID = Object.fromEntries(HEIST_ALL_CARDS.map((c) => [c.id, c]));

export function getHeistCard(id) {
  return CARD_BY_ID[id] || null;
}

export const HEIST_EFFECT_TEXT = {
  '2': 'Bankroll Injection: +75 units immediately.',
  '3': 'Side-Bet Boost: +1 unit side-bet cap in this wing.',
  '4': 'Push Rebate: every 5th push refunds +0.5 units.',
  '5': 'Progress Accelerator: every 6th valid trigger counts double.',
  '6': 'Comeback Shield: 6-unit max main bet while bankroll is under 1,000.',
  '7': 'Bet Ceiling Drop: max main bet lowered to 4 units.',
  '8': 'Side-Bet Lock: side bets capped at 1 unit.',
  '9': 'Minimum Bet Hike: min main bet raised to 2 units.',
  '10': 'Push Tax: every push costs 0.25 units.',
  J: 'Wing Lockdown: all Perk cards in this wing are disabled until the Vault opens.',
  A: 'Master card: affects every wing.',
  Q: 'The Four-Wing Rotation: 150 wins in this suit\'s wing.',
  K: 'The High-Stakes Climb: a +100 unit climb in this suit\'s wing.',
};

export function heistEffectForCard(card, run = null) {
  if (!card) return '';
  if (card.id === 'A♦') return 'Master Wild Perk: +100 units and auto-complete 20% of one objective of your choice.';
  if (card.id === 'A♥') return 'Master House Curse: min main bet becomes 2 units in every wing (until A♦ is unlocked).';
  if (card.id === 'A♠') return 'The Endurance Check: 500 consecutive rounds across 10+ games without dropping below 500.';
  if (card.id === 'A♣') return 'The Final Clutch: win 50 hands at the maximum table limit across 5+ games.';
  if (card.kind === 'vault') {
    const wing = HEIST_WINGS[HEIST_SUIT_TO_WING[card.suit]];
    if (card.rank === 'Q') return `The Four-Wing Rotation: 150 main-hand wins in the ${wing.label}.`;
    return `The High-Stakes Climb: climb +100 units in the ${wing.label}.`;
  }
  const wingKey = heistWingForCard(run, card) || HEIST_SUIT_TO_WING[card.suit];
  return `${HEIST_WINGS[wingKey].label} — ${HEIST_EFFECT_TEXT[card.rank]}`;
}

/* ------------------------------------------------------------------ */
/* Run creation                                                        */
/* ------------------------------------------------------------------ */

function shuffle(list, rand = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A fresh progress block for one game: one bar per objective, plus its private state. */
function zeroProgress(gameKey) {
  const definition = HEIST_OBJECTIVES[gameKey] || {};
  return Object.fromEntries(
    HEIST_OBJECTIVE_SLOTS.filter((key) => definition[key]).map((key) => [key, { value: 0, state: null }])
  );
}

export function createHeistRun(rand = Math.random) {
  const perks = shuffle(HEIST_PERK_CARDS, rand);
  const curses = shuffle(HEIST_CURSE_CARDS, rand);
  const roster = pickHeistGames(rand);
  const games = {};
  roster.forEach((game, index) => {
    const perkCard = perks[index];
    const curseCard = curses[index];
    const aIsPerk = rand() < 0.5;
    const faceUpIsA = rand() < 0.5;
    games[game.key] = {
      perkCardId: perkCard.id,
      curseCardId: curseCard.id,
      aIsPerk,
      faceUp: faceUpIsA ? 'a' : 'b',
      peeked: {},
    };
  });
  return {
    id: `heist_${Date.now()}_${Math.floor(rand() * 1e6)}`,
    version: 2,
    createdAt: Date.now(),
    startingBankroll: HEIST_STARTING_BANKROLL,
    bankroll: HEIST_STARTING_BANKROLL,
    rounds: 0,
    status: 'active',
    games,
    // The dealt roster, frozen for the life of the run (wing included).
    gameOrder: roster.map((game) => ({ key: game.key, wing: game.wing })),
    // One bar per objective (A, B, C); the target lives in the objective definition.
    progress: Object.fromEntries(roster.map((g) => [g.key, zeroProgress(g.key)])),
    unlocked: [], // card ids, in unlock order
    masterPerkUsed: false,
    peekSpend: 0,
    bonuses: { bankrollGranted: 0, pushes: {}, refunds: 0, pushTax: 0 },
    wingWins: { spades: 0, hearts: 0, clubs: 0, diamonds: 0 },
    climb: {
      spades: { net: 0, startBankroll: HEIST_STARTING_BANKROLL, best: 0 },
      hearts: { net: 0, startBankroll: HEIST_STARTING_BANKROLL, best: 0 },
      clubs: { net: 0, startBankroll: HEIST_STARTING_BANKROLL, best: 0 },
      diamonds: { net: 0, startBankroll: HEIST_STARTING_BANKROLL, best: 0 },
    },
    bestCards: 0,
    bestRound: 0,
    endurance: { streak: 0, games: {} },
    clutchWins: {},
    vault: {
      open: false,
      queens: { next: 'spades', base: {}, counts: {} },
      kings: { counts: {} },
      aSpades: { bestStreak: 0, games: {} },
      aClubs: 0,
    },
    journal: [],
    log: [],
    lastUpdated: Date.now(),
  };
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

export function isHeistSlotUnlocked(run, gameKey, slot) {
  return Boolean(run?.games?.[gameKey]?.unlocked?.[slot]);
}

/** Face-up cards show everything; the hidden card leaks only back colour + suit. */
export function heistCardVisibility(run, gameKey, slot) {
  const card = heistCardForSlot(run, gameKey, slot);
  if (!card) return null;
  const g = run.games[gameKey];
  const unlocked = Boolean(g.unlocked?.[slot]);
  const faceUp = g.faceUp === slot || unlocked || Boolean(g.peeked?.[slot]);
  return { card, unlocked, faceUp, backColor: card.kind === 'curse' ? 'red' : 'blue' };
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

/**
 * All modifier state derived from the unlocked cards. `wing` entries hold the
 * effective limits and flags for a single wing.
 */
export function getHeistEffects(run) {
  const wings = {};
  for (const wing of Object.keys(HEIST_WINGS)) {
    wings[wing] = {
      wing,
      sideBonus: 0,
      maxMain: HEIST_BASE_MAX_BET,
      minMain: HEIST_BASE_MIN_BET,
      pushEveryRefund: 0,
      pushTax: 0,
      accelerate: false,
      comeback: false,
      lockdown: false,
      perks: [],
      curses: [],
    };
  }
  let masterPerk = false;
  let masterCurse = false;
  for (const cardId of run?.unlocked || []) {
    const card = getHeistCard(cardId);
    if (!card || card.kind === 'vault') continue;
    if (card.id === 'A♦') masterPerk = true;
    if (card.id === 'A♥') masterCurse = true;
    if (card.kind !== 'perk' && card.kind !== 'curse') continue;
    const wingKey = heistWingForCard(run, card) || HEIST_SUIT_TO_WING[card.suit];
    const wing = wings[wingKey];
    if (!wing) continue;
    if (card.kind === 'perk') {
      wing.perks.push(card.id);
      if (card.rank === '3') wing.sideBonus += 1;
      if (card.rank === '4') wing.pushEveryRefund = 5;
      if (card.rank === '5') wing.accelerate = true;
      if (card.rank === '6') wing.comeback = true;
    } else {
      wing.curses.push(card.id);
      if (card.rank === '7') wing.maxMain = 4;
      if (card.rank === '8') wing.sideLock = true;
      if (card.rank === '9') wing.minMain = Math.max(wing.minMain, 2);
      if (card.rank === '10') wing.pushTax = 0.25;
      if (card.rank === 'J') wing.lockdown = true;
    }
  }
  if (masterCurse && !masterPerk) {
    for (const wing of Object.values(wings)) wing.minMain = Math.max(wing.minMain, 2);
  }
  for (const wing of Object.values(wings)) {
    if (wing.lockdown && !run?.vault?.open) {
      // Lockdown suppresses every perk benefit in the wing (bankroll injections already paid).
      wing.sideBonus = 0;
      wing.pushEveryRefund = 0;
      wing.accelerate = false;
      wing.comeback = false;
      wing.perksDisabled = true;
    }
  }
  return { wings, masterPerk, masterCurse };
}

export function heistLimitsForGame(run, gameKey) {
  const effects = getHeistEffects(run);
  const game = heistGame(run, gameKey);
  const wing = effects.wings[game?.wing] || effects.wings.spades;
  const bankroll = run?.bankroll ?? 0;
  let maxMain = wing.maxMain;
  if (wing.comeback && bankroll < 1000) maxMain = Math.max(maxMain, 6);
  const minMain = wing.minMain;
  const sideCap = wing.sideLock ? 1 : Math.max(1, Math.round(maxMain * 0.25) + wing.sideBonus);
  return {
    minMain,
    maxMain: Math.max(minMain, maxMain),
    sideCap,
    accelerate: wing.accelerate,
    pushTax: wing.pushTax,
    pushRefundEvery: wing.pushEveryRefund,
    lockdown: Boolean(wing.lockdown && !run?.vault?.open),
  };
}

export function heistCardCount(run) {
  return countUnlockedGameCards(run);
}

/* ------------------------------------------------------------------ */
/* Progress bookkeeping                                                */
/* ------------------------------------------------------------------ */

function clampBankroll(value) {
  return Math.max(0, Math.round(value * 100) / 100);
}

/**
 * Advance one objective bar.
 *
 * The Counter Accelerator perk doubles every 6th point an objective earns.
 */
export function advanceHeistObjective(run, gameKey, objectiveKey, add, state) {
  const definition = HEIST_OBJECTIVES[gameKey]?.[objectiveKey];
  if (!definition || !isHeistGameInRun(run, gameKey)) return run;
  const current = run.progress?.[gameKey]?.[objectiveKey] || { value: 0, state: null };
  const nextState = state === undefined ? current.state : state;
  let amount = Math.max(0, Math.round(add || 0));
  if (current.value < definition.target && amount === 1 && heistLimitsForGame(run, gameKey).accelerate) {
    if ((current.value + 1) % 6 === 0) amount = 2;
  }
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

/** Card Slot 1 needs A + B; Card Slot 2 needs C. */
export function isHeistSlotReady(run, gameKey, slot) {
  const parts = HEIST_SLOT_OBJECTIVES[slot] || [];
  return parts.length > 0 && parts.every((key) => isHeistObjectiveComplete(run, gameKey, key));
}

/** Returns the run with the slot's card pushed into the unlocked list. */
export function unlockHeistCard(run, gameKey, slot) {
  const g = run.games?.[gameKey];
  if (!g || g.unlocked?.[slot]) return run;
  if (!isHeistSlotReady(run, gameKey, slot)) return run;
  const card = heistCardForSlot(run, gameKey, slot);
  if (!card) return run;
  let next = {
    ...run,
    games: { ...run.games, [gameKey]: { ...g, unlocked: { ...g.unlocked, [slot]: true } } },
    unlocked: [...run.unlocked, card.id],
    log: [
      ...(run.log || []).slice(-40),
      { at: Date.now(), kind: card.kind, text: `${card.id} unlocked in ${heistGame(run, gameKey)?.name || gameKey}` },
    ],
  };
  next = applyUnlockEffect(next, card);
  next = syncHeistVault(next);
  next.bestCards = Math.max(next.bestCards || 0, countUnlockedGameCards(next));
  return next;
}

function applyUnlockEffect(run, card) {
  if (card.kind === 'perk' && card.rank === '2') {
    return {
      ...run,
      bankroll: clampBankroll(run.bankroll + 75),
      bonuses: { ...run.bonuses, bankrollGranted: (run.bonuses?.bankrollGranted || 0) + 75 },
    };
  }
  if (card.id === 'A♦') {
    return {
      ...run,
      bankroll: clampBankroll(run.bankroll + 100),
      bonuses: { ...run.bonuses, bankrollGranted: (run.bonuses?.bankrollGranted || 0) + 100 },
    };
  }
  return run;
}

/** Pay 50 units to turn one hidden card face up. */
export function peekHeistCard(run, gameKey, slot) {
  const g = run?.games?.[gameKey];
  if (!g) return { ok: false, reason: 'Unknown game.', run };
  if (g.faceUp === slot || g.unlocked?.[slot]) return { ok: false, reason: 'That card is already face up.', run };
  if (g.peeked?.[slot]) return { ok: false, reason: 'That card is already face up.', run };
  if ((run.bankroll || 0) < HEIST_PEEK_COST) return { ok: false, reason: 'Not enough bankroll to peek.', run };
  const next = {
    ...run,
    bankroll: clampBankroll(run.bankroll - HEIST_PEEK_COST),
    peekSpend: (run.peekSpend || 0) + HEIST_PEEK_COST,
    games: { ...run.games, [gameKey]: { ...g, peeked: { ...g.peeked, [slot]: true } } },
  };
  return { ok: true, run: next };
}

export function autoCompleteHeistObjective(run, gameKey, slot) {
  const parts = HEIST_SLOT_OBJECTIVES[slot] || [];
  if (!parts.length) return run;
  let next = run;
  for (const key of parts) {
    const definition = HEIST_OBJECTIVES[gameKey]?.[key];
    if (!definition) continue;
    const current = next.progress?.[gameKey]?.[key]?.value || 0;
    const before = current;
    const value = Math.min(definition.target, current + Math.ceil(definition.target * 0.2));
    next = advanceHeistObjective(next, gameKey, key, value - before);
  }
  if (isHeistSlotReady(next, gameKey, slot)) next = unlockHeistCard(next, gameKey, slot);
  return next;
}

/** Bankroll/bookkeeping applied once per completed round. */
export function settleHeistRound(run, gameKey, { net = 0, mainBet = 0, clutch = false } = {}) {
  const game = heistGame(run, gameKey);
  if (!game) return run;
  const effects = getHeistEffects(run);
  const wing = effects.wings[game.wing];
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
  if (clutch && net > 0) {
    next.clutchWins = { ...next.clutchWins, [gameKey]: (next.clutchWins[gameKey] || 0) + 1 };
  }
  next = syncHeistVault(next);
  if (next.bankroll <= 0 && next.status === 'active') {
    next.status = 'failed';
    next.finishedAt = Date.now();
    next.bestCards = Math.max(next.bestCards || 0, countUnlockedGameCards(next));
  }
  return next;
}

/** Feed one round event into every objective of the game, then settle its slots. */
export function recordHeistObjectiveEvent(run, gameKey, event) {
  let next = run;
  for (const key of HEIST_OBJECTIVE_SLOTS) {
    if (!HEIST_OBJECTIVES[gameKey]?.[key]) continue;
    const current = next.progress?.[gameKey]?.[key] || { value: 0, state: null };
    const { add, state } = heistObjectiveTest(gameKey, key, event, current.state);
    next = advanceHeistObjective(next, gameKey, key, add, state);
  }
  for (const slot of ['a', 'b']) {
    if (isHeistSlotUnlocked(next, gameKey, slot)) continue;
    if (isHeistSlotReady(next, gameKey, slot)) next = unlockHeistCard(next, gameKey, slot);
  }
  return next;
}

/**
 * One call per finished round: objective events, wing wins, push rules and the
 * bankroll/round bookkeeping.
 */
export function applyHeistRound(run, gameKey, { net = 0, mainBet = 0, win = false, push = false, clutch = false, events = [] } = {}) {
  if (!run || run.status !== 'active') return run;
  if (!isHeistGameInRun(run, gameKey)) return run;
  let next = run;
  for (const event of events) {
    if (!event) continue;
    next = recordHeistObjectiveEvent(next, gameKey, event);
  }
  if (win) next = noteHeistWingWin(next, gameKey);
  if (push) next = recordHeistPush(next, gameKey);
  next = settleHeistRound(next, gameKey, { net, mainBet, clutch });
  return syncHeistVault(next);
}

export function recordHeistPush(run, gameKey) {
  const game = heistGame(run, gameKey);
  if (!game) return run;
  const effects = getHeistEffects(run);
  const wing = effects.wings[game.wing];
  if (!wing.pushEveryRefund && !wing.pushTax) return run;
  const pushes = (run.bonuses?.pushes?.[game.wing] || 0) + 1;
  let bankroll = run.bankroll;
  let refunds = run.bonuses?.refunds || 0;
  let tax = run.bonuses?.pushTax || 0;
  if (wing.pushTax) {
    bankroll -= wing.pushTax;
    tax += wing.pushTax;
  }
  if (wing.pushEveryRefund && pushes % wing.pushEveryRefund === 0) {
    bankroll += 0.5;
    refunds += 0.5;
  }
  return {
    ...run,
    bankroll: clampBankroll(bankroll),
    bonuses: { ...run.bonuses, pushes: { ...(run.bonuses?.pushes || {}), [game.wing]: pushes }, refunds, pushTax: tax },
  };
}

export function noteHeistWingWin(run, gameKey) {
  const game = heistGame(run, gameKey);
  if (!game) return run;
  const wingWins = { ...run.wingWins, [game.wing]: (run.wingWins?.[game.wing] || 0) + 1 };
  return { ...run, wingWins };
}

/* ------------------------------------------------------------------ */
/* Vault                                                               */
/* ------------------------------------------------------------------ */

export const HEIST_KING_TARGET = 100;
export const HEIST_QUEEN_TARGET = 150;
export const HEIST_A_SPADES_ROUNDS = 500;
export const HEIST_A_SPADES_GAMES = 10;
export const HEIST_A_SPADES_MIN_PER_GAME = 25;
export const HEIST_A_CLUBS_WINS = 50;
export const HEIST_A_CLUBS_GAMES = 5;

const QUEEN_ORDER = ['spades', 'hearts', 'clubs', 'diamonds'];

function vaultUnlocked(run, cardId) {
  return Boolean(run?.unlocked?.includes(cardId));
}

/** Recompute vault progress and unlock boss cards when their goals are met. */
export function syncHeistVault(run) {
  if (!run) return run;
  const cards = countUnlockedGameCards(run);
  if (cards < HEIST_VAULT_UNLOCK_AT && !run.vault?.open) return run;
  let next = {
    ...run,
    vault: {
      ...run.vault,
      open: true,
      queens: { ...run.vault.queens, base: { ...(run.vault.queens?.base || {}) }, counts: { ...(run.vault.queens?.counts || {}) } },
      kings: { ...run.vault.kings, counts: { ...(run.vault.kings?.counts || {}) } },
    },
  };

  // Queens: strict sequential 150-win rotations, counted from each wing's turn.
  if (!next.vault.queens.next) next.vault.queens.next = 'spades';
  let pointer = next.vault.queens.next;
  while (pointer && pointer !== 'done' && QUEEN_ORDER.includes(pointer)) {
    const wing = pointer;
    const total = next.wingWins?.[wing] || 0;
    if (next.vault.queens.base[wing] == null) next.vault.queens.base[wing] = total;
    const progress = Math.max(0, total - next.vault.queens.base[wing]);
    next.vault.queens.counts[wing] = Math.min(HEIST_QUEEN_TARGET, progress);
    if (progress < HEIST_QUEEN_TARGET) break;
    const cardId = `Q${HEIST_WINGS[wing].suit}`;
    next = pushVaultUnlock(next, cardId, `Queen secured: ${HEIST_WINGS[wing].label}`);
    const nextWing = QUEEN_ORDER[QUEEN_ORDER.indexOf(wing) + 1] || 'done';
    if (nextWing !== 'done' && next.vault.queens.base[nextWing] == null) {
      next.vault.queens.base[nextWing] = next.wingWins?.[nextWing] || 0;
    }
    next.vault.queens.next = nextWing;
    pointer = nextWing;
  }

  // Kings: a +100 climb inside one wing.
  for (const wing of QUEEN_ORDER) {
    const climb = next.climb?.[wing];
    next.vault.kings.counts[wing] = Math.min(HEIST_KING_TARGET, Math.max(0, Math.round(climb?.best || 0)));
    const cardId = `K${HEIST_WINGS[wing].suit}`;
    if (next.vault.kings.counts[wing] >= HEIST_KING_TARGET && !next.unlocked.includes(cardId)) {
      next = pushVaultUnlock(next, cardId, `King secured: ${HEIST_WINGS[wing].label}`);
    }
  }

  // Aces: only after the other 50 cards.
  const othersDone = HEIST_ALL_CARDS.filter((c) => c.id !== 'A♠' && c.id !== 'A♣').every((c) => next.unlocked.includes(c.id));
  if (othersDone) {
    const endurance = next.endurance || { streak: 0, games: {} };
    const gamesQualified = Object.values(endurance.games || {}).filter((n) => n >= HEIST_A_SPADES_MIN_PER_GAME).length;
    const clutchTotal = Object.values(next.clutchWins || {}).filter((n) => n > 0).length;
    const aSpades = { ...next.vault.aSpades, streak: endurance.streak || 0, games: endurance.games || {} };
    aSpades.bestStreak = Math.max(aSpades.bestStreak || 0, aSpades.streak);
    next.vault.aSpades = aSpades;
    next.vault.aClubs = Math.min(HEIST_A_CLUBS_WINS, Object.values(next.clutchWins || {}).reduce((a, b) => a + b, 0));
    if (!vaultUnlocked(next, 'A♠') && endurance.streak >= HEIST_A_SPADES_ROUNDS && gamesQualified >= HEIST_A_SPADES_GAMES) {
      next = pushVaultUnlock(next, 'A♠', 'Ace of Spades secured: The Endurance Check survived.');
    }
    if (!vaultUnlocked(next, 'A♣') && clutchTotal >= HEIST_A_CLUBS_GAMES && next.vault.aClubs >= HEIST_A_CLUBS_WINS) {
      next = pushVaultUnlock(next, 'A♣', 'Ace of Clubs secured: The Final Clutch survived.');
    }
  }
  const deckDone = HEIST_ALL_CARDS.every((c) => next.unlocked.includes(c.id));
  if (deckDone && next.status === 'active') {
    next.status = 'won';
    next.finishedAt = Date.now();
  }
  return next;
}

function pushVaultUnlock(run, cardId, text) {
  if (run.unlocked.includes(cardId)) return run;
  const card = getHeistCard(cardId);
  return {
    ...run,
    unlocked: [...run.unlocked, cardId],
    log: [...(run.log || []).slice(-40), { at: Date.now(), kind: card?.kind || 'vault', text }],
  };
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
      const parts = HEIST_SLOT_OBJECTIVES[slot] || [];
      return [
        slot,
        {
          slot,
          objectives: parts,
          opened: isHeistSlotUnlocked(run, gameKey, slot),
          ready: parts.every((key) => objectives[key]?.complete),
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
  return Object.values(HEIST_WINGS).map((wing) => {
    const cards = heistGames(run)
      .filter((game) => game.wing === wing.key)
      .flatMap((game) => ['a', 'b'].map((slot) => heistCardForSlot(run, game.key, slot)))
      .filter(Boolean);
    return { ...wing, perks: cards.filter((c) => c.kind === 'perk'), curses: cards.filter((c) => c.kind === 'curse') };
  });
}

export function isHeistRunOver(run) {
  return !run || run.status === 'won' || run.status === 'failed';
}

export { RANK_ORDER, clampBankroll };
