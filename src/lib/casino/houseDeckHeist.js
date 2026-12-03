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
  HEIST_PAIR_SPLITS,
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

export function heistEligibleGames() {
  const known = HEIST_GAME_CATALOGUE.filter((game) => HEIST_GAME_BY_KEY[game.key] === game);
  const extras = Object.keys(HEIST_OBJECTIVES)
    .filter((key) => !HEIST_GAME_BY_KEY[key])
    .map((key) => ({ key, name: prettifyGameKey(key), short: prettifyGameKey(key) }));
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

export function pickHeistGames(rand = Math.random) {
  const pool = shuffle(heistEligibleGames(), rand);
  const chosen = pool.slice(0, Math.min(HEIST_GAME_COUNT, pool.length));
  const wings = assignWings(chosen.map((game) => game.key));
  return chosen.map((game) => ({ ...game, wing: wings[game.key] }));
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
  Q: 'The Four-Wing Rotation: 150 wins in this suit\'s wing.',
  K: 'The High-Stakes Climb: a +100 unit climb in this suit\'s wing.',
  A: 'A Vault Ace: only opens at 48/52 cards.',
};

export function heistEffectForCard(card, run = null) {
  if (!card) return '';
  if (card.kind === 'vault') {
    const wing = HEIST_WINGS[HEIST_SUIT_TO_WING[card.suit]];
    if (card.rank === 'Q') return `The Four-Wing Rotation: 150 main-hand wins in the ${wing.label}.`;
    if (card.rank === 'K') return `The High-Stakes Climb: climb +100 units in the ${wing.label}.`;
    if (card.id === 'A♠') return 'The Endurance Check: 500 consecutive rounds across 10+ games without dropping below 500.';
    if (card.id === 'A♥') return 'The Long-Shot Requiem: 3 wins paying 35:1 or more.';
    if (card.id === 'A♣') return 'The Side-Quest Finale: 30 side-bet or combo wins across at least 8 games.';
    return 'The Final Ratchet: 12 D wins across 6 games at the maximum main bet with no bankroll loss.';
  }
  const wingKey = heistWingForCard(run, card) || HEIST_SUIT_TO_WING[card.suit];
  return `${HEIST_WINGS[wingKey].label} — ${HEIST_EFFECT_TEXT[card.rank]}`;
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

function dealPairs(rand) {
  const split = HEIST_PAIR_SPLITS[Math.floor(rand() * HEIST_PAIR_SPLITS.length)] || HEIST_PAIR_SPLITS[0];
  const [pairA, pairB] = rand() < 0.5 ? split : [split[1], split[0]];
  return { a: [...pairA], b: [...pairB] };
}

export function createHeistRun(rand = Math.random) {
  const perks = shuffle(HEIST_PERK_CARDS, rand);
  const curses = shuffle(HEIST_CURSE_CARDS, rand);
  const roster = pickHeistGames(rand);
  const games = {};
  roster.forEach((game, index) => {
    const perkCard = perks[index % perks.length];
    const curseCard = curses[index % curses.length];
    const aIsPerk = rand() < 0.5;
    const pairs = dealPairs(rand);
    games[game.key] = {
      perkCardId: perkCard.id,
      curseCardId: curseCard.id,
      aIsPerk,
      pairs,
      faceUp: rand() < 0.5 ? 'a' : 'b',
      peeked: {},
      revealed: {},
      unlocked: {},
    };
  });
  return {
    id: `heist_${Date.now()}_${Math.floor(rand() * 1e6)}`,
    version: 3,
    createdAt: Date.now(),
    startingBankroll: HEIST_STARTING_BANKROLL,
    bankroll: HEIST_STARTING_BANKROLL,
    rounds: 0,
    status: 'active',
    games,
    gameOrder: roster.map((game) => ({ key: game.key, wing: game.wing })),
    progress: Object.fromEntries(roster.map((g) => [g.key, zeroProgress(g.key)])),
    unlocked: [],
    peekCount: 0,
    peekSpend: 0,
    bonuses: { bankrollGranted: 0, pushes: {}, refunds: 0, pushTax: 0 },
    wingWins: { spades: 0, hearts: 0, clubs: 0, diamonds: 0 },
    climb: Object.fromEntries(
      WING_ORDER.map((wing) => [wing, { net: 0, startBankroll: HEIST_STARTING_BANKROLL, best: 0 }])
    ),
    bestCards: 0,
    bestRound: 0,
    endurance: { streak: 0, games: {} },
    clutchWins: {},
    vault: {
      open: false,
      tier: 'queens',
      selected: [],
      queens: { counts: {} },
      kings: { counts: {} },
      aces: { aSpades: { streak: 0, games: {}, bestStreak: 0 }, aHearts: 0, aClubs: 0, aDiamonds: 0 },
    },
    journal: [],
    log: [],
    lastUpdated: Date.now(),
  };
}

/** Cost of the next paid reveal: 50, then +5 each, and no more than 6 total. */
export function heistPeekCost(run) {
  return HEIST_PEEK_BASE_COST + HEIST_PEEK_STEP * Math.min(HEIST_PEEK_MAX, run?.peekCount || 0);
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
      sideBonus: 0,
      maxMain: HEIST_BASE_MAX_BET,
      minMain: HEIST_BASE_MIN_BET,
      pushEveryRefund: 0,
      pushTax: 0,
      accelerate: false,
      comeback: false,
      sideLock: false,
      lockdown: false,
      perks: [],
      curses: [],
    };
  }
  for (const cardId of run?.unlocked || []) {
    const card = getHeistCard(cardId);
    if (!card || card.kind === 'vault') continue;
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
  for (const wing of Object.values(wings)) {
    if (wing.lockdown && !run?.vault?.open) {
      wing.sideBonus = 0;
      wing.pushEveryRefund = 0;
      wing.accelerate = false;
      wing.comeback = false;
      wing.perksDisabled = true;
    }
  }
  return { wings };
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
  return Math.max(0, Math.round(value * 4) / 4);
}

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
  return run;
}

/** Buy the reveal of one hidden pair: reveals the card and which objectives hide behind it. */
export function peekHeistCard(run, gameKey, slot) {
  const g = run?.games?.[gameKey];
  if (!g) return { ok: false, reason: 'Unknown game.', run };
  if (isHeistSlotRevealed(run, gameKey, slot)) return { ok: false, reason: 'That card is already face up.', run };
  if ((run.peekCount || 0) >= HEIST_PEEK_MAX) return { ok: false, reason: 'All 6 reveals are spent this run.', run };
  const cost = heistPeekCost(run);
  if ((run.bankroll || 0) < cost) return { ok: false, reason: 'Not enough bankroll to peek.', run };
  const next = {
    ...run,
    bankroll: clampBankroll(run.bankroll - cost),
    peekCount: (run.peekCount || 0) + 1,
    peekSpend: (run.peekSpend || 0) + cost,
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

export function applyHeistRound(
  run,
  gameKey,
  { net = 0, mainBet = 0, win = false, push = false, clutch = false, events = [] } = {}
) {
  if (!run || run.status !== 'active') return run;
  if (!isHeistGameInRun(run, gameKey)) return run;
  let next = run;
  for (const event of events) {
    if (!event) continue;
    next = recordHeistObjectiveEvent(next, gameKey, event);
  }
  if (next.vault?.open) next = trackVaultAceMeters(next, { net, mainBet, events, win });
  if (win) next = noteHeistWingWin(next, gameKey);
  if (push) next = recordHeistPush(next, gameKey);
  next = settleHeistRound(next, gameKey, { net, mainBet });
  return syncHeistVault(next);
}

/** Hearts / Clubs / Diamonds ace meters: only the selected cards are credited. */
function trackVaultAceMeters(run, { net = 0, mainBet = 0, events = [], win = false } = {}) {
  const selected = run.vault.selected || [];
  const aceKeys = ['A♠', 'A♥', 'A♣', 'A♦'].filter((id) => selected.includes(id));
  if (!aceKeys.length) return run;
  const aces = { ...(run.vault.aces || {}) };
  const sideWins = events.reduce((total, e) => total + Math.max(0, Math.round(e?.sideWinCount || (e?.sideWin ? 1 : 0))), 0);
  const ratio = mainBet > 0 ? Math.abs(net) / mainBet : 0;
  const bigWin = win && (ratio >= 35 || events.some((e) => (e?.maxPayoutRatio || 0) >= 35));
  const subWins = events.filter((e) => e?.suboptimalWin).length;
  if (aceKeys.includes('A♥')) aces.aHearts = (aces.aHearts || 0) + (bigWin ? 1 : 0);
  if (aceKeys.includes('A♣')) aces.aClubs = (aces.aClubs || 0) + sideWins;
  if (aceKeys.includes('A♦')) aces.aDiamonds = (aces.aDiamonds || 0) + subWins;
  return { ...run, vault: { ...run.vault, aces } };
}

export function recordHeistPush(run, gameKey) {
  const game = heistGame(run, gameKey);
  if (!game) return run;
  const effects = getHeistEffects(run);
  const wing = effects.wings[game.wing];
  if (!wing.pushEveryRefund && !wing.pushTax) return run;
  const pushes = (run.bonuses?.pushes?.[game.wing] || 0) + 1;
  let bankroll = run.bankroll;
  if (wing.pushTax) bankroll -= wing.pushTax;
  if (wing.pushEveryRefund && pushes % wing.pushEveryRefund === 0) bankroll += 0.5;
  return {
    ...run,
    bankroll: clampBankroll(bankroll),
    bonuses: { ...run.bonuses, pushes: { ...(run.bonuses?.pushes || {}), [game.wing]: pushes } },
  };
}

export function noteHeistWingWin(run, gameKey) {
  const game = heistGame(run, gameKey);
  if (!game) return run;
  return { ...run, wingWins: { ...run.wingWins, [game.wing]: (run.wingWins?.[game.wing] || 0) + 1 } };
}

/* ------------------------------------------------------------------ */
/* Vault                                                               */
/* ------------------------------------------------------------------ */

export const HEIST_QUEEN_TARGET = 150;
export const HEIST_KING_TARGET = 100;
export const HEIST_A_SPADES_ROUNDS = 500;
export const HEIST_A_SPADES_GAMES = 10;
export const HEIST_A_SPADES_MIN_PER_GAME = 25;
export const HEIST_A_HEARTS_WINS = 3;
export const HEIST_A_CLUBS_WINS = 30;
export const HEIST_A_DIAMONDS_WINS = 12;
export const HEIST_A_DIAMONDS_GAMES = 6;
export const HEIST_A_UNLOCK_AT = 48;

const VAULT_TIERS = { queens: ['Q♠', 'Q♥', 'Q♣', 'Q♦'], kings: ['K♠', 'K♥', 'K♣', 'K♦'], aces: ['A♠', 'A♥', 'A♣', 'A♦'] };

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

/** Recompute every vault meter, unlock selected cards that are done, keep 2 selected. */
export function syncHeistVault(run) {
  if (!run) return run;
  const gameCards = countUnlockedGameCards(run);
  const open = run.vault?.open || gameCards >= HEIST_VAULT_UNLOCK_AT;
  if (!open) return run;

  // Queens: every main-hand win in a wing since the vault opened.
  const queens = { counts: { ...(run.vault?.queens?.counts || {}) } };
  for (const wing of WING_ORDER) {
    queens.counts[wing] = Math.min(HEIST_QUEEN_TARGET, run.wingWins?.[wing] || 0);
  }
  // Kings: the best climb inside each wing.
  const kings = { counts: { ...(run.vault?.kings?.counts || {}) } };
  for (const wing of WING_ORDER) {
    kings.counts[wing] = Math.min(HEIST_KING_TARGET, Math.max(0, Math.round(run.climb?.[wing]?.best || 0)));
  }
  // Aces: each one has its own meter.
  const aces = { ...(run.vault?.aces || {}) };
  const endurance = run.endurance || { streak: 0, games: {}, bestStreak: 0 };
  aces.aSpades = {
    streak: endurance.streak || 0,
    games: endurance.games || {},
    bestStreak: Math.max(aces.aSpades?.bestStreak || 0, endurance.bestStreak || 0),
  };
  aces.aHearts = (aces.aHearts || 0) + 0; // refreshed from round events below
  aces.aClubs = (aces.aClubs || 0) + 0;
  aces.aDiamonds = (aces.aDiamonds || 0) + 0;

  let next = {
    ...run,
    vault: { ...run.vault, open: true, tier: heistVaultTier({ ...run, vault: { ...run.vault, open: true } }), queens, kings, aces },
  };

  const tier = heistVaultTier(next);
  next = { ...next, vault: { ...next.vault, tier } };
  const tierCards = VAULT_TIERS[tier] || [];

  // Aces stay sealed until every lower card is home and 48/52 cards are unlocked.
  const lowerDone = ['Q♠', 'Q♥', 'Q♣', 'Q♦', 'K♠', 'K♥', 'K♣', 'K♦'].every((id) => next.unlocked.includes(id));
  const acesOpen = tier === 'aces' && lowerDone && gameCards >= HEIST_A_UNLOCK_AT;
  const eligible = acesOpen || tier !== 'aces' ? tierCards.filter((id) => !next.unlocked.includes(id)) : [];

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
  const wing = HEIST_SUIT_TO_WING[card.suit];
  if (card.rank === 'Q') return (run.vault?.queens?.counts?.[wing] || 0) >= HEIST_QUEEN_TARGET;
  if (card.rank === 'K') return (run.vault?.kings?.counts?.[wing] || 0) >= HEIST_KING_TARGET;
  if (card.id === 'A♠') return (run.vault?.aces?.aSpades?.streak || 0) >= HEIST_A_SPADES_ROUNDS;
  if (card.id === 'A♥') return (run.vault?.aces?.aHearts || 0) >= HEIST_A_HEARTS_WINS;
  if (card.id === 'A♣') return (run.vault?.aces?.aClubs || 0) >= HEIST_A_CLUBS_WINS;
  return (run.vault?.aces?.aDiamonds || 0) >= HEIST_A_DIAMONDS_WINS;
}

export function heistVaultProgress(run) {
  if (!run?.vault?.open) return null;
  const tier = heistVaultTier(run);
  const cards = VAULT_TIERS[tier].map((id) => {
    const card = getHeistCard(id);
    let value = 0;
    let target = 0;
    let text = heistEffectForCard(card, run);
    if (card.rank === 'Q') {
      value = run.vault.queens.counts[HEIST_SUIT_TO_WING[card.suit]] || 0;
      target = HEIST_QUEEN_TARGET;
    } else if (card.rank === 'K') {
      value = run.vault.kings.counts[HEIST_SUIT_TO_WING[card.suit]] || 0;
      target = HEIST_KING_TARGET;
    } else if (id === 'A♠') {
      value = run.vault.aces?.aSpades?.streak || 0;
      target = HEIST_A_SPADES_ROUNDS;
    } else if (id === 'A♥') {
      value = run.vault.aces?.aHearts || 0;
      target = HEIST_A_HEARTS_WINS;
    } else if (id === 'A♣') {
      value = run.vault.aces?.aClubs || 0;
      target = HEIST_A_CLUBS_WINS;
    } else {
      value = run.vault.aces?.aDiamonds || 0;
      target = HEIST_A_DIAMONDS_WINS;
    }
    return {
      card,
      text,
      value,
      target,
      complete: value >= target,
      secured: run.unlocked.includes(id),
      selected: run.vault.selected.includes(id),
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
