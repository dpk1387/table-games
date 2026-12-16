// Long-running player challenges. Stored as one JSON blob in localStorage so the
// progress survives across games, and updated through the record* helpers below.

export const CHALLENGE_STORAGE_KEY = 'casino_challenges_v1';
export const CHALLENGE_RUNS_STORAGE_KEY = 'casino_challenge_runs_v1';
export const ACTIVE_CHALLENGE_RUN_KEY = 'casino_active_challenge_id_v1';

// Challenge tables run on an isolated bankroll counted in units: one unit is one
// chip on screen, and every wager is capped between one and five units.
export const CHALLENGE_UNIT = 1;
export const CHALLENGE_MIN_BET = 1;
export const CHALLENGE_MAX_BET = 5;

const UP_CARDS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const WAR_CARD_RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const WAR_SUITS = [
  ['s', '♠'],
  ['h', '♥'],
  ['d', '♦'],
  ['c', '♣'],
];
const WAR_ALL_RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const VP_RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const ROULETTE_NUMBERS = ['0', '00', '000', ...Array.from({ length: 36 }, (_, i) => String(i + 1))];
const CRAPS_POINTS = [4, 5, 6, 8, 9, 10];
const BACCARAT_TOTALS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const BACCARAT_TWO_CARD_TOTALS = [3, 4, 5, 6, 7, 8, 9];
const BACCARAT_THREE_CARD_TOTALS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const SICBO_TOTALS = Array.from({ length: 14 }, (_, i) => i + 4);

// Ultimate Texas Hold'em starting hands: 13 pairs, 78 suited and 78 offsuit = 169.
export const POKER_RANKS = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];

export function formatUthHandLabel(key) {
  return String(key || '').replace(/10/g, 'T');
}

// 'AA', 'AKs' or 'AKo' for the player's two hole cards, higher rank first.
export function startingHandKey(cards = []) {
  const [a, b] = cards;
  if (!a?.rank || !b?.rank) return null;
  const ia = POKER_RANKS.indexOf(String(a.rank));
  const ib = POKER_RANKS.indexOf(String(b.rank));
  if (ia < 0 || ib < 0) return null;
  const [hi, lo] = ia <= ib ? [a.rank, b.rank] : [b.rank, a.rank];
  if (hi === lo) return `${hi}${lo}`;
  return `${hi}${lo}${a.suit === b.suit ? 's' : 'o'}`;
}

export const UTH_STARTING_HANDS = POKER_RANKS.flatMap((hi, i) =>
  POKER_RANKS.map((lo, j) => {
    if (i === j) return `${hi}${lo}`;
    if (j > i) return `${hi}${lo}s`;
    return `${lo}${hi}o`;
  })
);

export const WAR_DISTINCT_CARDS = WAR_CARD_RANKS.flatMap((r) =>
  WAR_SUITS.map(([s, sym]) => ({
    key: `${r}-${s}`,
    label: `${r}${sym}`,
    rank: r,
    suit: s,
  }))
);

export const HCF_FLUSH_KEYS = [3, 4, 5, 6].flatMap((len) =>
  [
    ['s', '♠'],
    ['h', '♥'],
    ['d', '♦'],
    ['c', '♣'],
  ].map(([suit, sym]) => ({
    key: `${len}-${suit}`,
    label: `${len === 6 ? '6+' : len}-Card ${sym}`,
    len,
    suit,
  }))
);

// Casino Hold'em 7-card rank categories 0-9. Categories 8 & 9 both map to SF/RF.
const CH_CATEGORY_TO_KEY = {
  0: 'high',
  1: 'pair',
  2: 'twopair',
  3: 'trips',
  4: 'straight',
  5: 'flush',
  6: 'fullhouse',
  7: 'quads',
  8: 'sf_rf',
  9: 'sf_rf',
};

export const CH_RANK_KEYS = [
  ['high', 'High Card', 10],
  ['pair', '1 Pair', 10],
  ['twopair', '2 Pair', 10],
  ['trips', '3 of a Kind', 10],
  ['straight', 'Straight', 10],
  ['flush', 'Flush', 10],
  ['fullhouse', 'Full House', 5],
  ['quads', '4 of a Kind', 3],
  ['sf_rf', 'SF/RF', 1],
];


// Caribbean Stud uses standard 5-card ranks 0-9; the sweep stops at Full House.
export const CARIBBEAN_RANK_KEYS = [
  ['high', 'High Card'],
  ['pair', 'One Pair'],
  ['twopair', 'Two Pair'],
  ['trips', 'Three of a Kind'],
  ['straight', 'Straight'],
  ['flush', 'Flush'],
  ['fullhouse', 'Full House'],
];

// Crazy 4 categories 0-7. A straight flush (6) counts as a flush for the sweep,
// so every winning hand still advances one of the seven targets.
const CRAZY4_CATEGORY_KEY = {
  0: 'high',
  1: 'pair',
  2: 'twopair',
  3: 'trips',
  4: 'straight',
  5: 'flush',
  6: 'flush',
  7: 'quads',
};

export const CRAZY4_RANK_KEYS = [
  ['high', 'High Card'],
  ['pair', 'One Pair'],
  ['twopair', 'Two Pair'],
  ['trips', 'Three of a Kind'],
  ['straight', 'Straight'],
  ['flush', 'Flush'],
  ['quads', 'Four of a Kind'],
];

// DJ Wild categories 3-9; the sweep starts at Three of a Kind.
const DJWILD_CATEGORY_KEY = {
  3: 'trips',
  4: 'straight',
  5: 'flush',
  6: 'fullhouse',
  7: 'quads',
  8: 'straightflush',
  9: 'fivekind',
};

export const DJWILD_RANK_KEYS = [
  ['trips', 'Three of a Kind'],
  ['straight', 'Straight'],
  ['flush', 'Flush'],
  ['fullhouse', 'Full House'],
  ['quads', 'Four of a Kind'],
  ['straightflush', 'Straight Flush'],
  ['fivekind', 'Five of a Kind'],
];

// Face Up Pai Gow back-hand categories 1-7.
export const PG_BACK_RANK_KEYS = [
  ['pair', 'One Pair'],
  ['twopair', 'Two Pair'],
  ['trips', 'Three of a Kind'],
  ['straight', 'Straight'],
  ['flush', 'Flush'],
  ['fullhouse', 'Full House'],
  ['quads', 'Four of a Kind'],
];

export const MS_RANK_KEYS = [
  ['push', 'Pair of 6s–10s (Push)'],
  ['jacks', 'Jacks or Better'],
  ['twopair', 'Two Pair'],
  ['trips', 'Three of a Kind'],
  ['straight', 'Straight'],
  ['flush', 'Flush'],
  ['fullhouse', 'Full House'],
];

export const LIR_RANK_KEYS = [
  ['pair10', 'Pair of 10s or Better'],
  ['twopair', 'Two Pair'],
  ['trips', 'Three of a Kind'],
  ['straight', 'Straight'],
  ['flush', 'Flush'],
  ['fullhouse', 'Full House'],
];

const TCP_CATEGORY_KEY = {
  0: 'high',
  1: 'pair',
  2: 'flush',
  3: 'straight',
  4: 'trips',
  5: 'sf',
};

export const TCP_RANK_KEYS = [
  ['high', 'High Card'],
  ['pair', 'Pair'],
  ['flush', 'Flush'],
  ['straight', 'Straight'],
  ['trips', 'Three of a Kind'],
  ['sf', 'Straight Flush'],
];

const TCP_PAIRPLUS_KEY = {
  1: 'pair',
  2: 'flush',
  3: 'straight',
  4: 'trips',
  5: 'sf',
};

export const TCP_PAIRPLUS_KEYS = [
  ['pair', 'Pair', 2],
  ['flush', 'Flush', 2],
  ['straight', 'Straight', 2],
  ['trips', 'Three of a Kind', 2],
  ['sf', 'Straight Flush', 1],
];

/** Mississippi Stud paytable key from the evaluator's hand name. */
function msRankKey(handEval) {
  if (!handEval) return null;
  if (handEval.push) return 'push';
  const cat = handEval.handName || '';
  if (cat === 'Two Pair') return 'twopair';
  if (cat === 'Three of a Kind') return 'trips';
  if (cat === 'Straight') return 'straight';
  if (cat === 'Flush') return 'flush';
  if (cat === 'Full House') return 'fullhouse';
  if (cat.startsWith('Pair of')) return 'jacks';
  return null;
}

/** Let It Ride paytable key from the evaluator's hand name. */
function lirRankKey(handEval) {
  const cat = handEval?.handName || '';
  if (cat === 'Two Pair') return 'twopair';
  if (cat === 'Three of a Kind') return 'trips';
  if (cat === 'Straight') return 'straight';
  if (cat === 'Flush') return 'flush';
  if (cat === 'Full House') return 'fullhouse';
  if (cat.startsWith('Pair of')) return 'pair10';
  return null;
}

// Challenge menu categories. Groups are assigned by their game key below.
export const CHALLENGE_CATEGORIES = [
  { id: 'big-four', name: 'The Big Four', accent: 'emerald', detail: 'Blackjack, roulette, baccarat and craps.' },
  { id: 'poker-games', name: 'Poker Games', accent: 'cyan', detail: "Ultimate Texas Hold'em, Casino Hold'em, 3 Card Poker, the stud games and the rest of the poker table." },
  { id: 'blackjack-games', name: 'Blackjack Games', accent: 'slate', detail: 'Free Bet Blackjack, Spanish 21, Blackjack Switch and Double Down Madness.' },
  { id: 'luck-games', name: 'Luck Games', accent: 'amber', detail: 'Sic Bo, Casino War, Keno and Red Dog.' },
];

const GAME_CATEGORY = {
  blackjack: 'big-four',
  roulette: 'big-four',
  baccarat: 'big-four',
  craps: 'big-four',
  ultimateth: 'poker-games',
  casinoholdem: 'poker-games',
  videopoker: 'poker-games',
  doubledoublebonus: 'poker-games',
  tripledoublebonus: 'poker-games',
  deuceswild: 'poker-games',
  powerblackjack: 'blackjack-games',
  highcardflush: 'poker-games',
  caribbeanstud: 'poker-games',
  crazy4poker: 'poker-games',
  djwild: 'poker-games',
  paigow: 'poker-games',
  mississippistud: 'poker-games',
  letitride: 'poker-games',
  threecard: 'poker-games',
  freebet: 'blackjack-games',
  spanish21: 'blackjack-games',
  blackjackswitch: 'blackjack-games',
  doubledownmadness: 'blackjack-games',
  sicbo: 'luck-games',
  casinowar: 'luck-games',
  keno: 'luck-games',
  reddog: 'luck-games',
};

export function createEmptyChallengeState() {
  return {
    bjTotals: { played: 0, hard: {}, hardAt: {}, soft: {}, softAt: {} },
    bjUpcards: { played: 0, up: {} },
    roulette: { played: 0, numbers: {}, numbersAt: {} },
    baccarat: { played: 0, two: {}, twoAt: {}, three: {}, threeAt: {} },
    crapsPoints: { played: 0, points: {}, sevens: 0, elevens: 0 },
    crapsCombos: { played: 0, combos: {}, combosAt: {} },
    uth: { played: 0, wins: {}, winsAt: {} },
    casinoholdem: { played: 0, ranks: {}, ranksAt: {} },
    reddog: { played: 0, outcomes: {}, outcomesAt: {} },
    hcf: { played: 0, flushes: {}, flushesAt: {}, flushBonusWins: 0, sfBonusWins: 0 },
    videopoker: { played: 0, ranks: {}, ranksAt: {} },
    powerblackjack: { played: 0, marks: {}, marksAt: {}, bigDownWins: 0 },
    vpDdb: { played: 0, marks: {}, marksAt: {} },
    vpTdb: { played: 0, marks: {}, marksAt: {} },
    vpDeuces: { played: 0, marks: {}, marksAt: {}, royaltyWins: 0 },
    freebet: { played: 0, pog: {}, pogAt: {}, twoTokenWins: 0 },
    spanish21Doubles: { played: 0, ddAfterHit: 0, rescueWins: 0 },
    spanish21_21s: { played: 0, fiveCard21: 0, bonus678Or777: 0 },
    switchBoth: { played: 0, bothWins: 0, push22Wins: 0 },
    switchDouble: { played: 0, bothSwitchWins: 0, bothSwitchDoubleWins: 0 },
    doubledownmadness: { played: 0, ddAfterHit: 0, ddTwice: 0, ddRange: 0, ddThrice: 0 },
    ddmSides: { played: 0, houseMoneyWins: 0, push22Wins: 0, player21s: 0, dealerBustWins: 0 },
    sicbo: { played: 0, totals: {}, totalsAt: {} },
    warCards: { played: 0, cards: {}, cardsAt: {} },
    warWars: { played: 0, ranks: {}, ranksAt: {} },
    keno: { played: 0, caught: {}, caughtAt: {} },
    reddog: { played: 0, outcomes: {}, outcomesAt: {} },
    caribbeanstud: { played: 0, ranks: {}, ranksAt: {}, qualifyWins: 0, noQualifyWins: 0 },
    crazy4: { played: 0, ranks: {}, ranksAt: {}, threeXWins: 0, queensUpWins: 0, superBonusWins: 0 },
    djwild: {
      played: 0,
      ranks: {},
      ranksAt: {},
      naturalWins: 0,
      wildWins: 0,
      tripsWins: 0,
      badBeatWins: 0,
      blindStraightWins: 0,
    },
    paigow: { played: 0, backRanks: {}, backRanksAt: {}, splitSweeps: 0, aceHighBothWins: 0, fortuneWins: 0 },
    mississippistud: { played: 0, ranks: {}, ranksAt: {}, maxRaiseWins: 0, bonusWins: 0 },
    letitride: { played: 0, ranks: {}, ranksAt: {}, allRideWins: 0, bonusWins: 0 },
    threecardMain: { played: 0, ranks: {}, ranksAt: {}, anteBonusWins: 0, qualifyWins: 0 },
    threecardSides: { played: 0, pairPlus: {}, sixCardTripsWins: 0 },
    // Per-challenge bookkeeping: start date, best result, and finished run history.
    meta: {},
  };
}

function bump(map, key, atMap = null, playedCount = null) {
  map[key] = (map[key] || 0) + 1;
  if (atMap && atMap[key] == null && playedCount != null) {
    atMap[key] = playedCount;
  }
}

function cloneBucket(bucket) {
  const out = { ...bucket };
  for (const key of Object.keys(bucket)) {
    const val = bucket[key];
    if (Array.isArray(val)) out[key] = [...val];
    else if (val && typeof val === 'object') out[key] = { ...val };
  }
  return out;
}

function mergeState(base) {
  const empty = createEmptyChallengeState();
  const out = {};
  for (const key of Object.keys(empty)) {
    out[key] = { ...empty[key], ...(base?.[key] || {}) };
    out[key] = cloneBucket(out[key]);
  }
  // Migrate legacy single-bucket keys if the split buckets don't exist yet.
  if (base?.blackjack && !base?.bjTotals) {
    out.bjTotals = cloneBucket({
      played: base.blackjack.played || 0,
      hard: base.blackjack.hard || {},
      hardAt: base.blackjack.hardAt || {},
      soft: base.blackjack.soft || {},
      softAt: base.blackjack.softAt || {},
    });
  }
  if (base?.blackjack && !base?.bjUpcards) {
    out.bjUpcards = cloneBucket({
      played: base.blackjack.played || 0,
      up: base.blackjack.up || {},
    });
  }
  if (base?.spanish21 && !base?.spanish21Doubles) {
    out.spanish21Doubles = {
      played: base.spanish21.played || 0,
      ddAfterHit: base.spanish21.ddAfterHit || 0,
      rescueWins: base.spanish21.rescueWins || 0,
    };
  }
  if (base?.spanish21 && !base?.spanish21_21s) {
    out.spanish21_21s = {
      played: base.spanish21.played || 0,
      fiveCard21: base.spanish21.fiveCard21 || 0,
      bonus678Or777: base.spanish21.bonus678Or777 || 0,
    };
  }
  if (base?.blackjackswitch && !base?.switchBoth) {
    out.switchBoth = {
      played: base.blackjackswitch.played || 0,
      bothWins: base.blackjackswitch.bothWins || 0,
      push22Wins: base.blackjackswitch.push22Wins || 0,
    };
  }
  if (base?.blackjackswitch && !base?.switchDouble) {
    out.switchDouble = {
      played: base.blackjackswitch.played || 0,
      bothSwitchWins: base.blackjackswitch.bothSwitchWins || 0,
      bothSwitchDoubleWins: base.blackjackswitch.bothSwitchDoubleWins || 0,
    };
  }
  return out;
}

export function loadChallengeState() {
  if (typeof window === 'undefined' || !window.localStorage) return createEmptyChallengeState();
  try {
    return mergeState(JSON.parse(window.localStorage.getItem(CHALLENGE_STORAGE_KEY) || '{}'));
  } catch {
    return createEmptyChallengeState();
  }
}

// Isolated challenge run storage (completely separate from casino sessions).
export function loadChallengeRuns() {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(CHALLENGE_RUNS_STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveChallengeRuns(runs) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CHALLENGE_RUNS_STORAGE_KEY, JSON.stringify(runs || {}));
  } catch {
    /* ignore storage errors */
  }
}

export function loadActiveChallengeId() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(ACTIVE_CHALLENGE_RUN_KEY) || null;
  } catch {
    return null;
  }
}

export function saveActiveChallengeId(id) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (id) window.localStorage.setItem(ACTIVE_CHALLENGE_RUN_KEY, String(id));
    else window.localStorage.removeItem(ACTIVE_CHALLENGE_RUN_KEY);
  } catch {
    /* ignore */
  }
}

export function clearChallengeRunById(challengeId) {
  const runs = loadChallengeRuns();
  const activeId = loadActiveChallengeId();
  let removedActive = false;
  const next = {};
  Object.entries(runs).forEach(([id, run]) => {
    if (run && run.challengeId === challengeId) {
      if (id === activeId) removedActive = true;
    } else if (run) {
      next[id] = run;
    }
  });
  saveChallengeRuns(next);
  if (removedActive) saveActiveChallengeId(null);
  return next;
}

export function clearChallengeRunsForGame(gameKey) {
  const runs = loadChallengeRuns();
  const activeId = loadActiveChallengeId();
  let removedActive = false;
  const next = {};
  Object.entries(runs).forEach(([id, run]) => {
    if (run && run.gameKey === gameKey) {
      if (id === activeId) removedActive = true;
    } else if (run) {
      next[id] = run;
    }
  });
  saveChallengeRuns(next);
  if (removedActive) saveActiveChallengeId(null);
  return next;
}

// Each challenge ID owns its own isolated progress bucket so multi-challenge
// games never contaminate or wipe sibling challenges.
const CHALLENGE_BUCKET_BY_ID = {
  'bj-totals': 'bjTotals',
  'bj-upcards': 'bjUpcards',
  'roulette-straight': 'roulette',
  'baccarat-totals': 'baccarat',
  'craps-points': 'crapsPoints',
  'craps-combos': 'crapsCombos',
  'uth-starters': 'uth',
  'hcf-flushes': 'hcf',
  'vp-quads': 'videopoker',
  'powerblackjack-downs': 'powerblackjack',
  'ddb-tiers': 'vpDdb',
  'tdb-tiers': 'vpTdb',
  'deuces-tiers': 'vpDeuces',
  'freebet-gold': 'freebet',
  'spanish21-doubles': 'spanish21Doubles',
  'spanish21-21s': 'spanish21_21s',
  'switch-both': 'switchBoth',
  'switch-double': 'switchDouble',
  'ddm-mastery': 'doubledownmadness',
  'ddm-sides': 'ddmSides',
  'sicbo-totals': 'sicbo',
  'war-cards': 'warCards',
  'war-wars': 'warWars',
  'keno-catch': 'keno',
  'reddog-spreads': 'reddog',
  'caribbeanstud-ranks': 'caribbeanstud',
  'crazy4-ranks': 'crazy4',
  'djwild-ranks': 'djwild',
  'paigow-splits': 'paigow',
  'mississippistud-ranks': 'mississippistud',
  'letitride-ranks': 'letitride',
  'threecard-main': 'threecardMain',
  'threecard-sides': 'threecardSides',
  'casinoholdem-ranks': 'casinoholdem',
  'reddog-spreads': 'reddog',
};

const GAME_BUCKETS = {
  blackjack: ['bjTotals', 'bjUpcards'],
  roulette: ['roulette'],
  baccarat: ['baccarat'],
  sicbo: ['sicbo'],
  keno: ['keno'],
  casinowar: ['warCards', 'warWars'],
  reddog: ['reddog'],
  highcardflush: ['hcf'],
  videopoker: ['videopoker'],
  powerblackjack: ['powerblackjack'],
  doubledoublebonus: ['vpDdb'],
  tripledoublebonus: ['vpTdb'],
  deuceswild: ['vpDeuces'],
  craps: ['crapsPoints', 'crapsCombos'],
  ultimateth: ['uth'],
  casinoholdem: ['casinoholdem'],
  reddog: ['reddog'],
  freebet: ['freebet'],
  spanish21: ['spanish21Doubles', 'spanish21_21s'],
  blackjackswitch: ['switchBoth', 'switchDouble'],
  doubledownmadness: ['doubledownmadness', 'ddmSides'],
  caribbeanstud: ['caribbeanstud'],
  crazy4poker: ['crazy4'],
  djwild: ['djwild'],
  paigow: ['paigow'],
  mississippistud: ['mississippistud'],
  letitride: ['letitride'],
  threecard: ['threecardMain', 'threecardSides'],
};

export function resetChallengeById(state, challengeId) {
  const empty = createEmptyChallengeState();
  const out = mergeState(state);
  const item = getChallengeById(out, challengeId);
  if (item) {
    const meta = { ...(out.meta[item.id] || {}) };
    if (!meta.best?.won) {
      const prev = meta.best?.progress || 0;
      if (item.done > prev) {
        meta.best = { won: false, progress: item.done, total: item.total, at: Date.now() };
      }
    }
    meta.startedAt = Date.now();
    out.meta[item.id] = meta;
  }
  const bucket = CHALLENGE_BUCKET_BY_ID[challengeId];
  if (bucket && empty[bucket]) {
    out[bucket] = empty[bucket];
  }
  return out;
}

export function resetChallengeGame(state, gameKey) {
  const empty = createEmptyChallengeState();
  const out = mergeState(state);
  const ids = new Set();
  for (const item of getChallengeGroups(out).flatMap((g) => g.items)) {
    if (item.gameKey !== gameKey) continue;
    ids.add(item.id);
    const meta = { ...(out.meta[item.id] || {}) };
    if (!meta.best?.won) {
      const prev = meta.best?.progress || 0;
      if (item.done > prev) meta.best = { won: false, progress: item.done, total: item.total, at: Date.now() };
    }
    out.meta[item.id] = meta;
  }
  for (const bucket of GAME_BUCKETS[gameKey] || []) out[bucket] = empty[bucket];
  if (ids.size > 0) {
    for (const id of ids) out.meta[id] = { ...out.meta[id], startedAt: Date.now() };
  }
  return out;
}

export function recordChallengeRunResult(state, run, { won = false, item = null } = {}) {
  const out = mergeState(state);
  const challengeId = run?.challengeId || item?.id;
  if (!challengeId) return out;
  const resolvedItem = item || getChallengeById(out, challengeId);
  const meta = { ...(out.meta[challengeId] || {}) };
  const prevHistory = Array.isArray(meta.history) ? [...meta.history] : [];

  const plays = resolvedItem?.played ?? run?.roundsPlayed ?? 0;
  const done = resolvedItem?.done ?? 0;
  const total = resolvedItem?.total ?? 0;
  const startBankroll = run?.initialBankroll ?? resolvedItem?.bankrollUnits ?? 0;
  const endBankroll = won ? Math.max(0, run?.bankroll ?? 0) : 0;
  const peakBankroll = Math.max(startBankroll, run?.peakBankroll ?? startBankroll, endBankroll);

  const entry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    won: Boolean(won),
    progress: won ? total : done,
    total,
    plays,
    unit: resolvedItem?.unit || 'rounds',
    roundsPlayed: run?.roundsPlayed ?? plays,
    startBankroll,
    endBankroll,
    peakBankroll,
    at: Date.now(),
  };

  meta.history = [entry, ...prevHistory].slice(0, 50);
  if (won) {
    if (!meta.best?.won || plays < meta.best.units) {
      meta.best = { won: true, units: plays, at: entry.at };
    }
  } else if (!meta.best?.won) {
    const prev = meta.best?.progress || 0;
    if (done > prev) {
      meta.best = { won: false, progress: done, total, at: entry.at };
    }
  }
  out.meta[challengeId] = meta;
  return out;
}

export function noteChallengeStart(state, id) {
  const out = mergeState(state);
  out.meta[id] = { ...(out.meta[id] || {}), startedAt: Date.now() };
  return out;
}

export function saveChallengeState(state) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CHALLENGE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: progress just stays in memory for this session */
  }
}

export function resetChallengeState() {
  const empty = createEmptyChallengeState();
  saveChallengeState(empty);
  saveChallengeRuns({});
  saveActiveChallengeId(null);
  return empty;
}

// ---------------------------------------------------------------- recorders
// Every recorder inspects `challengeId` so a hand/roll only updates the active
// challenge being attempted.

/**
 * hands: [{ total, isSoft, won }], dealerUpcard: 'A' | '2'..'9' | '10' | 'J' | 'Q' | 'K'
 */
export function recordBlackjackRound(state, { hands = [], dealerUpcard = null, challengeId = null } = {}) {
  if (challengeId === 'bj-upcards') {
    const b = cloneBucket(state.bjUpcards);
    b.played += 1;
    const up = dealerUpcard == null ? null : String(dealerUpcard);
    for (const hand of hands) {
      if (!hand?.won || !up) continue;
      bump(b.up, up);
    }
    return { ...state, bjUpcards: b };
  }
  if (challengeId && challengeId !== 'bj-totals') return state;
  const bj = cloneBucket(state.bjTotals);
  bj.played += 1;
  for (const hand of hands) {
    if (!hand?.won) continue;
    const total = Number(hand.total) || 0;
    if (hand.isSoft) {
      if (total >= 12 && total <= 21) bump(bj.soft, total, bj.softAt, bj.played);
    } else if (total >= 4 && total <= 21) {
      bump(bj.hard, total, bj.hardAt, bj.played);
    }
  }
  return { ...state, bjTotals: bj };
}

/** straightBets: the numbers covered by straight-up wagers this spin. */
export function recordRouletteSpin(state, { number, straightBets = [], challengeId = null } = {}) {
  if (challengeId && challengeId !== 'roulette-straight') return state;
  const r = cloneBucket(state.roulette);
  r.played += 1;
  const key = String(number);
  if (straightBets.length <= 2 && straightBets.map(String).includes(key)) {
    bump(r.numbers, key, r.numbersAt, r.played);
  }
  return { ...state, roulette: r };
}

/** winners: [{ total, cards }] for each winning main bet (player or banker side). */
export function recordBaccaratRound(state, { winners = [], challengeId = null } = {}) {
  if (challengeId && challengeId !== 'baccarat-totals') return state;
  const b = cloneBucket(state.baccarat);
  b.played += 1;
  for (const w of winners) {
    const total = Number(w?.total) || 0;
    const cards = Number(w?.cards) || 0;
    if (total < 1 || total > 9) continue;
    if (cards === 2) bump(b.two, total, b.twoAt, b.played);
    else if (cards >= 3) bump(b.three, total, b.threeAt, b.played);
  }
  return { ...state, baccarat: b };
}

/** betCount: total wagers placed on the layout this roll; wonTotals: total bets that won. */
export function recordSicBoRoll(state, { betCount = 0, wonTotals = [], challengeId = null } = {}) {
  if (challengeId && challengeId !== 'sicbo-totals') return state;
  const s = cloneBucket(state.sicbo);
  s.played += 1;
  if (betCount <= 2) wonTotals.forEach((t) => bump(s.totals, Number(t), s.totalsAt, s.played));
  return { ...state, sicbo: s };
}

/**
 * caught: numbers hit on the ticket.
 * Only recorded when the ticket won, had >= 6 spots, AND paid strictly more than 1 for 1 (mult > 1).
 */
export function recordKenoTicket(state, { caught = [], isWin = false, mult = 0, spots = 0, challengeId = null } = {}) {
  if (challengeId && challengeId !== 'keno-catch') return state;
  const k = cloneBucket(state.keno);
  k.played += 1;
  if (isWin && Number(mult) > 1 && Number(spots) >= 6) {
    caught.forEach((n) => bump(k.caught, Number(n), k.caughtAt, k.played));
  }
  return { ...state, keno: k };
}

/** Casino War: splits cleanly between 'war-cards' (distinct 3-A cards) and 'war-wars' (win a war 2-A). */
export function recordCasinoWarHand(
  state,
  { rank = null, suit = null, won = false, wentToWar = false, warWon = false, challengeId = null } = {}
) {
  if (challengeId === 'war-wars') {
    const w = cloneBucket(state.warWars);
    w.played += 1;
    if (wentToWar && warWon && rank) bump(w.ranks, String(rank), w.ranksAt, w.played);
    return { ...state, warWars: w };
  }
  if (challengeId && challengeId !== 'war-cards') return state;
  const w = cloneBucket(state.warCards);
  w.played += 1;
  if (won && rank && suit) {
    const rStr = String(rank);
    if (WAR_CARD_RANKS.includes(rStr)) {
      bump(w.cards, `${rStr}-${String(suit)}`, w.cardsAt, w.played);
    }
  }
  return { ...state, warCards: w };
}

/**
 * Red Dog: winning hands with a raise across spreads 1-11, plus Three of a Kind payouts.
 */
export function recordReddogHand(
  state,
  { outcome = '', spread = null, pair = false, raised = 0, challengeId = null } = {}
) {
  if (challengeId && challengeId !== 'reddog-spreads') return state;
  const r = cloneBucket(state.reddog || { played: 0, outcomes: {}, outcomesAt: {} });
  r.played += 1;
  if (outcome === 'win') {
    if (pair) {
      bump(r.outcomes, 'trips');
      if ((r.outcomes['trips'] || 0) >= 3 && r.outcomesAt['trips'] == null) {
        r.outcomesAt['trips'] = r.played;
      }
    } else if (Number(raised) > 0 && spread !== null) {
      const sp = Number(spread);
      if (sp >= 1 && sp <= 11) {
        const key = String(sp);
        bump(r.outcomes, key);
        const target = REDDOG_CHALLENGE_KEYS.find(([k]) => k === key)?.[2] || 1;
        if ((r.outcomes[key] || 0) >= target && r.outcomesAt[key] == null) {
          r.outcomesAt[key] = r.played;
        }
      }
    }
  }
  return { ...state, reddog: r };
}

export function recordVideoPokerHand(state, { quadRank = null, challengeId = null } = {}) {
  if (challengeId && challengeId !== 'vp-quads') return state;
  const v = cloneBucket(state.videopoker);
  v.played += 1;
  if (quadRank) bump(v.ranks, String(quadRank), v.ranksAt, v.played);
  return { ...state, videopoker: v };
}

/** Power Blackjack: downs is a list of { multiplier, total } for doubled hands that won. */
export function recordPowerBlackjackRound(state, { downs = [], challengeId = null } = {}) {
  if (challengeId && challengeId !== 'powerblackjack-downs') return state;
  const b = cloneBucket(state.powerblackjack);
  b.played += 1;
  for (const down of downs) {
    const mult = Number(down?.multiplier) || 0;
    const total = Number(down?.total) || 0;
    if (![2, 3, 4].includes(mult) || ![9, 10, 11].includes(total)) continue;
    if (down.won) b.bigDownWins += 1;
    bump(b.marks, `${mult}x-${total}`, b.marksAt, b.played);
  }
  return { ...state, powerblackjack: b };
}

// Video Poker variants pay the same hand tiers; only the paytable differs, so
// each challenge tracks the tier ladder rather than the rank of the quads.
export const VP_TIER_KEY = {
  threeKind: 'trips',
  straight: 'straight',
  flush: 'flush',
  fullHouse: 'fullhouse',
  fourKind: 'quads',
  fourAces: 'quads',
  fourAcesLow: 'quads',
  fourLow: 'quads',
  fourLowLow: 'quads',
  fourDeuces: 'quads',
  fiveOfKind: 'quads',
  wildRoyalFlush: 'quads',
  straightFlush: 'quads',
  naturalRoyalFlush: 'quads',
  royalFlush: 'quads',
};

const VP_VARIANT_BUCKET = {
  doubledoublebonus: 'vpDdb',
  tripledoublebonus: 'vpTdb',
  deuceswild: 'vpDeuces',
};

export function recordVpVariantHand(state, { variant = null, handKey = null, challengeId = null } = {}) {
  const bucket = VP_VARIANT_BUCKET[variant];
  if (!bucket) return state;
  const challengeForBucket = { vpDdb: 'ddb-tiers', vpTdb: 'tdb-tiers', vpDeuces: 'deuces-tiers' }[bucket];
  if (challengeId && challengeId !== challengeForBucket) return state;
  const b = cloneBucket(state[bucket]);
  b.played += 1;
  const key = VP_TIER_KEY[handKey];
  if (key) bump(b.marks, key, b.marksAt, b.played);
  if (['fourAces', 'fourAcesLow', 'fourLow', 'fourLowLow', 'fourDeuces', 'fiveOfKind', 'wildRoyalFlush'].includes(handKey)) b.royaltyWins += 1;
  return { ...state, [bucket]: b };
}

/** cards: the player's two hole cards; won: true only when the hand beat the dealer. */
export function recordUthHand(state, { cards = [], won = false, challengeId = null } = {}) {
  if (challengeId && challengeId !== 'uth-starters') return state;
  const u = cloneBucket(state.uth);
  u.played += 1;
  const key = startingHandKey(cards);
  if (won && key) bump(u.wins, key, u.winsAt, u.played);
  return { ...state, uth: u };
}

/** Free Bet Blackjack: pogTokens is the largest number of house tokens a hand collected. */
export function recordFreeBetRound(state, { pogTokens = 0, hands = [], challengeId = null } = {}) {
  if (challengeId && challengeId !== 'freebet-gold') return state;
  const f = cloneBucket(state.freebet);
  f.played += 1;
  const tier = Math.min(5, Math.max(0, Math.round(Number(pogTokens) || 0)));
  // Collecting 5 tokens in one hand only fills the top tier, not tiers 1-4.
  if (tier > 0) bump(f.pog, tier, f.pogAt, f.played);
  for (const hand of hands) {
    if (hand?.won && (hand.freeTokens || 0) >= 2) f.twoTokenWins += 1;
  }
  return { ...state, freebet: f };
}

/** Spanish 21: hands carry { won, cards, total, doubledAfterHit, rescued, is678Or777 }. */
export function recordSpanish21Round(state, { hands = [], challengeId = null } = {}) {
  if (challengeId === 'spanish21-21s') {
    const s = cloneBucket(state.spanish21_21s);
    s.played += 1;
    for (const hand of hands) {
      if (!hand?.won) continue;
      if ((hand.cards || 0) >= 5 && Number(hand.total) === 21) s.fiveCard21 += 1;
      if (hand.is678Or777) s.bonus678Or777 += 1;
    }
    return { ...state, spanish21_21s: s };
  }
  if (challengeId && challengeId !== 'spanish21-doubles') return state;
  const s = cloneBucket(state.spanish21Doubles);
  s.played += 1;
  for (const hand of hands) {
    // Double Down Rescue ends with outcome 'rescue' (not 'won'), so check rescued before won.
    if (hand?.rescued) {
      s.rescueWins += 1;
      continue;
    }
    if (!hand?.won) continue;
    if (hand.doubledAfterHit) s.ddAfterHit += 1;
  }
  return { ...state, spanish21Doubles: s };
}

/** Blackjack Switch: hands carry { won, push, doubled } for the two final hands. */
export function recordSwitchRound(state, { hands = [], dealerTotal = 0, hasSwitched = false, challengeId = null } = {}) {
  const wins = hands.filter((h) => h.won).length;
  const pushes = hands.filter((h) => h.push).length;
  const bothWin = hands.length >= 2 && wins === hands.length && pushes === 0;

  if (challengeId === 'switch-double') {
    const b = cloneBucket(state.switchDouble);
    b.played += 1;
    if (bothWin && hasSwitched) {
      b.bothSwitchWins += 1;
      if (hands.some((h) => h.doubled)) b.bothSwitchDoubleWins += 1;
    }
    return { ...state, switchDouble: b };
  }
  if (challengeId && challengeId !== 'switch-both') return state;
  const b = cloneBucket(state.switchBoth);
  b.played += 1;
  if (bothWin) b.bothWins += 1;
  // Dealer 22 pushes one hand, so the other hand has to win or push as well.
  if (Number(dealerTotal) === 22 && hands.length >= 2 && pushes >= 1 && wins + pushes === hands.length) {
    b.push22Wins += 1;
  }
  return { ...state, switchBoth: b };
}

/** Double Down Madness: one hand per round, re-doubled any number of times. */
export function recordDdmRound(
  state,
  {
    won = false,
    doublesUsed = 0,
    doubledAfterHit = false,
    doubledInRange = false,
    houseMoneyWin = false,
    push22Win = false,
    player21OrBj = false,
    dealerBustWin = false,
    challengeId = null,
  } = {}
) {
  if (challengeId === 'ddm-sides') {
    const d = cloneBucket(state.ddmSides);
    d.played += 1;
    if (houseMoneyWin) d.houseMoneyWins += 1;
    if (push22Win) d.push22Wins += 1;
    if (player21OrBj) d.player21s += 1;
    if (dealerBustWin) d.dealerBustWins += 1;
    return { ...state, ddmSides: d };
  }
  if (challengeId && challengeId !== 'ddm-mastery') return state;
  const d = cloneBucket(state.doubledownmadness);
  d.played += 1;
  if (won) {
    if (doubledAfterHit) d.ddAfterHit += 1;
    if (doubledInRange) d.ddRange += 1;
    if (doublesUsed >= 2) d.ddTwice += 1;
    if (doublesUsed >= 3) d.ddThrice += 1;
  }
  return { ...state, doubledownmadness: d };
}

/** High Card Flush: main flushes across 4 lengths & 4 suits, plus flush bonus and straight flush bonus. */
export function recordHcfRound(
  state,
  {
    mainWon = false,
    flushLength = 0,
    flushSuit = null,
    flushBonusWon = false,
    straightFlushBonusWon = false,
    challengeId = null,
  } = {}
) {
  if (challengeId && challengeId !== 'hcf-flushes') return state;
  const h = cloneBucket(state.hcf);
  h.played += 1;
  if (mainWon && Number(flushLength) >= 3 && flushSuit) {
    const cappedLen = Math.min(6, Math.max(3, Number(flushLength) || 3));
    const key = `${cappedLen}-${String(flushSuit)}`;
    bump(h.flushes, key);
    const target = cappedLen === 6 ? 3 : 5;
    if ((h.flushes[key] || 0) >= target && h.flushesAt[key] == null) {
      h.flushesAt[key] = h.played;
    }
  }
  if (flushBonusWon) h.flushBonusWins += 1;
  if (straightFlushBonusWon) h.sfBonusWins += 1;
  return { ...state, hcf: h };
}

/**
 * Casino Hold'em: winning hands High Card .. SF/RF after making a 2x raise on the flop.
 */
export function recordCasinoHoldemHand(
  state,
  { pHand = null, summaryText = '', bets = {}, isFold = false, challengeId = null } = {}
) {
  if (challengeId && challengeId !== 'casinoholdem-ranks') return state;
  const c = cloneBucket(state.casinoholdem);
  c.played += 1;
  const won = !isFold && summaryText === 'WIN';
  const ante = Number(bets?.ante || 0);
  const call = Number(bets?.call || 0);
  const made2xRaise = ante > 0 && call > 0 && Math.abs(call - ante * 2) < 0.01;
  if (won && made2xRaise && pHand && typeof pHand.category === 'number') {
    const key = CH_CATEGORY_TO_KEY[pHand.category];
    if (key) {
      bump(c.ranks, key);
      const target = CH_RANK_KEYS.find(([k]) => k === key)?.[2] || 1;
      if ((c.ranks[key] || 0) >= target && c.ranksAt[key] == null) {
        c.ranksAt[key] = c.played;
      }
    }
  }
  return { ...state, casinoholdem: c };
}

/**
 * Caribbean Stud: a main-hand win against a qualifying dealer counts once per
 * rank (High Card .. Full House). No-qualify wins and qualifying wins are also
 * tallied on their own.
 */
export function recordCaribbeanStudHand(
  state,
  { handCategory = null, won = false, dealerQualifies = false, challengeId = null } = {}
) {
  if (challengeId && challengeId !== 'caribbeanstud-ranks') return state;
  const c = cloneBucket(state.caribbeanstud);
  c.played += 1;
  if (won && dealerQualifies) {
    c.qualifyWins += 1;
    const entry = CARIBBEAN_RANK_KEYS[Number(handCategory)];
    if (entry) {
      const key = entry[0];
      if (c.ranksAt[key] == null) c.ranksAt[key] = c.played;
      c.ranks[key] = 1;
    }
  } else if (won) {
    c.noQualifyWins += 1;
  }
  return { ...state, caribbeanstud: c };
}

/**
 * Crazy 4: winning 3x Play hands, one win per 4-card rank, plus Queens Up and
 * Super Bonus side-bet triggers.
 */
export function recordCrazy4Hand(
  state,
  {
    handCategory = null,
    won = false,
    playMultiplier = 0,
    queensUpWin = false,
    superBonusWin = false,
    challengeId = null,
  } = {}
) {
  if (challengeId && challengeId !== 'crazy4-ranks') return state;
  const c = cloneBucket(state.crazy4);
  c.played += 1;
  if (won && Number(playMultiplier) >= 3) c.threeXWins += 1;
  if (won) {
    const key = CRAZY4_CATEGORY_KEY[Number(handCategory)];
    if (key) {
      if (c.ranksAt[key] == null) c.ranksAt[key] = c.played;
      c.ranks[key] = 1;
    }
  }
  if (queensUpWin) c.queensUpWins += 1;
  if (superBonusWin) c.superBonusWins += 1;
  return { ...state, crazy4: c };
}

/**
 * DJ Wild: winning main hands by rank (Three of a Kind .. Five of a Kind),
 * natural vs wild wins, Trips side-bet wins and the bad-beat / blind bonuses.
 */
export function recordDjWildHand(
  state,
  {
    handCategory = null,
    won = false,
    isNatural = false,
    hasWild = false,
    tripsWin = false,
    badBeatWin = false,
    blindStraightWin = false,
    challengeId = null,
  } = {}
) {
  if (challengeId && challengeId !== 'djwild-ranks') return state;
  const d = cloneBucket(state.djwild);
  d.played += 1;
  if (won) {
    const key = DJWILD_CATEGORY_KEY[Number(handCategory)];
    if (key) {
      if (d.ranksAt[key] == null) d.ranksAt[key] = d.played;
      d.ranks[key] = 1;
    }
    if (isNatural) d.naturalWins += 1;
    if (hasWild) d.wildWins += 1;
  }
  if (tripsWin) d.tripsWins += 1;
  if (badBeatWin) d.badBeatWins += 1;
  if (blindStraightWin) d.blindStraightWins += 1;
  return { ...state, djwild: d };
}

/**
 * Face Up Pai Gow: two-pair splits swept on both hands, one win per back-hand
 * rank (One Pair .. Four of a Kind), both-ace-high pushes and Fortune wins.
 */
export function recordPaiGowHand(
  state,
  {
    splitTwoPairSweep = false,
    backCategory = null,
    aceHighBothWin = false,
    fortuneWin = false,
    challengeId = null,
  } = {}
) {
  if (challengeId && challengeId !== 'paigow-splits') return state;
  const p = cloneBucket(state.paigow);
  p.played += 1;
  if (splitTwoPairSweep) p.splitSweeps += 1;
  const category = Number(backCategory);
  if (splitTwoPairSweep && category >= 1) {
    const entry = PG_BACK_RANK_KEYS[category - 1];
    if (entry) {
      const key = entry[0];
      if (p.backRanksAt[key] == null) p.backRanksAt[key] = p.played;
      p.backRanks[key] = 1;
    }
  }
  if (aceHighBothWin) p.aceHighBothWins += 1;
  if (fortuneWin) p.fortuneWins += 1;
  return { ...state, paigow: p };
}

/** Mississippi Stud: paytable ranks, full 3x raises that won, and 3 Card Bonus wins. */
export function recordMississippiStudHand(
  state,
  { handEval = null, won = false, maxRaise = false, bonusWin = false, challengeId = null } = {}
) {
  if (challengeId && challengeId !== 'mississippistud-ranks') return state;
  const m = cloneBucket(state.mississippistud);
  m.played += 1;
  const key = msRankKey(handEval);
  if (won && key) {
    if (m.ranksAt[key] == null) m.ranksAt[key] = m.played;
    m.ranks[key] = 1;
  }
  if (won && maxRaise) m.maxRaiseWins += 1;
  if (bonusWin) m.bonusWins += 1;
  return { ...state, mississippistud: m };
}

/** Let It Ride: paytable ranks, all three bets riding to the river, and 3 Card Bonus wins. */
export function recordLetItRideHand(
  state,
  { handEval = null, won = false, allBetsRode = false, bonusWin = false, challengeId = null } = {}
) {
  if (challengeId && challengeId !== 'letitride-ranks') return state;
  const l = cloneBucket(state.letitride);
  l.played += 1;
  const key = lirRankKey(handEval);
  if (won && key) {
    if (l.ranksAt[key] == null) l.ranksAt[key] = l.played;
    l.ranks[key] = 1;
  }
  if (won && allBetsRode) l.allRideWins += 1;
  if (bonusWin) l.bonusWins += 1;
  return { ...state, letitride: l };
}

/** 3 Card Poker main game: winning Ante/Play hands by rank, Ante Bonuses and qualifying-dealer wins. */
export function recordThreeCardMainHand(
  state,
  {
    handCategory = null,
    mainWon = false,
    anteBonusWin = false,
    dealerQualifies = false,
    challengeId = null,
  } = {}
) {
  if (challengeId && challengeId !== 'threecard-main') return state;
  const t = cloneBucket(state.threecardMain);
  t.played += 1;
  if (mainWon) {
    const key = TCP_CATEGORY_KEY[Number(handCategory)];
    if (key) {
      if (t.ranksAt[key] == null) t.ranksAt[key] = t.played;
      t.ranks[key] = 1;
    }
    if (dealerQualifies) t.qualifyWins += 1;
  }
  if (anteBonusWin) t.anteBonusWins += 1;
  return { ...state, threecardMain: t };
}

/** 3 Card Poker side bets: Pair Plus wins per rank and Three of a Kind+ 6-Card Bonuses. */
export function recordThreeCardSideBets(
  state,
  { pairPlusCategory = null, pairPlusWin = false, sixCardTripsWin = false, challengeId = null } = {}
) {
  if (challengeId && challengeId !== 'threecard-sides') return state;
  const t = cloneBucket(state.threecardSides);
  t.played += 1;
  if (pairPlusWin) {
    const key = TCP_PAIRPLUS_KEY[Number(pairPlusCategory)];
    if (key) t.pairPlus[key] = (t.pairPlus[key] || 0) + 1;
  }
  if (sixCardTripsWin) t.sixCardTripsWins += 1;
  return { ...state, threecardSides: t };
}

/**
 * pointBefore: null on a come-out roll; madePoint: true when the established point was won.
 */
export function recordCrapsPointRoll(
  state,
  { pointBefore = null, sum = 0, passLineActive = false, madePoint = false, challengeId = null } = {}
) {
  if (challengeId && challengeId !== 'craps-points') return state;
  const c = cloneBucket(state.crapsPoints);
  c.played += 1;
  if (passLineActive) {
    if (pointBefore === null && sum === 7) c.sevens += 1;
    if (pointBefore === null && sum === 11) c.elevens += 1;
    if (madePoint && pointBefore !== null) bump(c.points, pointBefore);
  }
  return { ...state, crapsPoints: c };
}

/** wonLineOrPlace: a pass line, come or place bet won on this roll. */
export function recordCrapsComboRoll(
  state,
  { d1 = 0, d2 = 0, wonLineOrPlace = false, placeBetCount = 0, pointBefore = null, challengeId = null } = {}
) {
  if (challengeId && challengeId !== 'craps-combos') return state;
  const c = cloneBucket(state.crapsCombos);
  c.played += 1;
  // 2, 3 and 12 only ever resolve on the come-out roll (craps or the bar-12 push),
  // so those three combos are won by the come-out result instead of a line bet.
  const comeOutCraps = pointBefore === null && [2, 3, 12].includes(d1 + d2);
  if ((wonLineOrPlace && placeBetCount <= 1) || comeOutCraps) {
    if (d1 >= 1 && d2 >= 1) bump(c.combos, `${d1}-${d2}`, c.combosAt, c.played);
  }
  return { ...state, crapsCombos: c };
}

// ---------------------------------------------------------------- summary

function countKeys(map, keys) {
  return keys.reduce((n, key) => n + (map[key] ? 1 : 0), 0);
}

function pct(done, total) {
  return total > 0 ? Math.min(1, done / total) : 0;
}

const HARD_TOTALS = Array.from({ length: 18 }, (_, i) => i + 4);
const SOFT_TOTALS = Array.from({ length: 10 }, (_, i) => i + 12);

function keyList(entries) {
  return entries.map(([key, label, count = 0, target = 1, completedAt = null]) => ({
    key: String(key),
    label,
    count,
    target,
    completedAt: completedAt ?? null,
  }));
}

function bestFor(state, id, unit) {
  const best = state.meta?.[id]?.best;
  if (!best) return { text: 'No finished run yet', won: false };
  if (best.won) return { text: `${best.units} ${unit} (fastest win)`, won: true, value: best.units };
  return { text: `${best.progress}/${best.total} progress`, won: false, value: best.progress };
}

export const REDDOG_CHALLENGE_KEYS = [
  ['1', 'Spread 1', 3],
  ['2', 'Spread 2', 4],
  ['3', 'Spread 3', 6],
  ['4', 'Spread 4', 8],
  ['5', 'Spread 5', 10],
  ['6', 'Spread 6', 12],
  ['7', 'Spread 7', 10],
  ['8', 'Spread 8', 8],
  ['9', 'Spread 9', 6],
  ['10', 'Spread 10', 4],
  ['11', 'Spread 11', 3],
  ['trips', '3 of a Kind', 3],
];

export function getChallengeGroups(state) {
  const s = mergeState(state);
  const bjTotalsDone = countKeys(s.bjTotals.hard, HARD_TOTALS) + countKeys(s.bjTotals.soft, SOFT_TOTALS);
  const upDone = UP_CARDS.reduce((n, r) => n + Math.min(10, s.bjUpcards.up[r] || 0), 0);
  const rouletteDone = countKeys(s.roulette.numbers, ROULETTE_NUMBERS);
  const baccaratDone = countKeys(s.baccarat.two, BACCARAT_TWO_CARD_TOTALS) + countKeys(s.baccarat.three, BACCARAT_THREE_CARD_TOTALS);
  const sicboDone = countKeys(s.sicbo.totals, SICBO_TOTALS);
  const kenoDone = Array.from({ length: 80 }, (_, i) => i + 1).filter((n) => s.keno.caught[n]).length;
  const reddogDone = REDDOG_CHALLENGE_KEYS.reduce((sum, [k, , target]) => sum + Math.min(target, s.reddog.outcomes[k] || 0), 0);
  const warCardsDone = WAR_DISTINCT_CARDS.filter((c) => s.warCards.cards[c.key]).length;
  const warWarsDone = countKeys(s.warWars.ranks, WAR_ALL_RANKS);
  const vpDone = countKeys(s.videopoker.ranks, VP_RANKS);
  const pointsDone = CRAPS_POINTS.reduce((n, p) => n + Math.min(25, s.crapsPoints.points[p] || 0), 0);
  const uthDone = UTH_STARTING_HANDS.filter((k) => s.uth.wins[k]).length;
  const comboDone = Array.from({ length: 6 }, (_, a) =>
    Array.from({ length: 6 }, (_, b) => `${a + 1}-${b + 1}`)
  ).flat().filter((k) => s.crapsCombos.combos[k]).length;

  const pogDone = [1, 2, 3, 4, 5].filter((t) => s.freebet.pog[t]).length;
  const twoToken = Math.min(15, s.freebet.twoTokenWins || 0);
  const freebetDone = pogDone + twoToken;

  const s21Doubles = {
    ddAfterHit: Math.min(15, s.spanish21Doubles.ddAfterHit || 0),
    rescue: Math.min(15, s.spanish21Doubles.rescueWins || 0),
  };
  const s21DoublesDone = s21Doubles.ddAfterHit + s21Doubles.rescue;

  const s21_21s = {
    fiveCard: Math.min(15, s.spanish21_21s.fiveCard21 || 0),
    bonus678Or777: Math.min(10, s.spanish21_21s.bonus678Or777 || 0),
  };
  const s21_21sDone = s21_21s.fiveCard + s21_21s.bonus678Or777;

  const swBoth = {
    bothWins: Math.min(50, s.switchBoth.bothWins || 0),
    push22: Math.min(10, s.switchBoth.push22Wins || 0),
  };
  const swBothDone = swBoth.bothWins + swBoth.push22;

  const swDouble = {
    bothSwitch: Math.min(25, s.switchDouble.bothSwitchWins || 0),
    bothSwitchDouble: Math.min(20, s.switchDouble.bothSwitchDoubleWins || 0),
  };
  const swDoubleDone = swDouble.bothSwitch + swDouble.bothSwitchDouble;

  const dd = {
    afterHit: Math.min(10, s.doubledownmadness.ddAfterHit || 0),
    twice: Math.min(10, s.doubledownmadness.ddTwice || 0),
    range: Math.min(10, s.doubledownmadness.ddRange || 0),
    thrice: Math.min(2, s.doubledownmadness.ddThrice || 0),
  };
  const ddDone = dd.afterHit + dd.twice + dd.range + dd.thrice;

  const ddmSides = {
    houseMoney: Math.min(15, s.ddmSides.houseMoneyWins || 0),
    push22: Math.min(10, s.ddmSides.push22Wins || 0),
    player21: Math.min(15, s.ddmSides.player21s || 0),
    dealerBust: Math.min(25, s.ddmSides.dealerBustWins || 0),
  };
  const ddmSidesDone = ddmSides.houseMoney + ddmSides.push22 + ddmSides.player21 + ddmSides.dealerBust;

  const hcfFlushDone = HCF_FLUSH_KEYS.reduce((n, c) => {
    const target = c.len === 6 ? 3 : 5;
    return n + Math.min(target, s.hcf.flushes[c.key] || 0);
  }, 0);
  const hcfFlushBonusDone = Math.min(20, s.hcf.flushBonusWins || 0);
  const hcfSfBonusDone = Math.min(7, s.hcf.sfBonusWins || 0);
  const hcfDone = hcfFlushDone + hcfFlushBonusDone + hcfSfBonusDone;

  const chRanksDone = CH_RANK_KEYS.reduce((n, [k, , target]) => n + Math.min(target, s.casinoholdem.ranks[k] || 0), 0);

  const cspRanksDone = CARIBBEAN_RANK_KEYS.filter(([k]) => s.caribbeanstud.ranks[k]).length;
  const cspNoQualify = Math.min(25, s.caribbeanstud.noQualifyWins || 0);
  const cspQualify = Math.min(25, s.caribbeanstud.qualifyWins || 0);
  const cspDone = cspRanksDone + cspNoQualify + cspQualify;

  const c4RanksDone = CRAZY4_RANK_KEYS.filter(([k]) => s.crazy4.ranks[k]).length;
  const c4ThreeX = Math.min(20, s.crazy4.threeXWins || 0);
  const c4QueensUp = Math.min(15, s.crazy4.queensUpWins || 0);
  const c4Super = Math.min(5, s.crazy4.superBonusWins || 0);
  const c4Done = c4RanksDone + c4ThreeX + c4QueensUp + c4Super;

  const djRanksDone = DJWILD_RANK_KEYS.filter(([k]) => s.djwild.ranks[k]).length;
  const djNatural = Math.min(10, s.djwild.naturalWins || 0);
  const djWild = Math.min(15, s.djwild.wildWins || 0);
  const djTrips = Math.min(20, s.djwild.tripsWins || 0);
  // Bad Beat (3 payouts) or a Blind bonus of a straight or better (10) completes the last target.
  const djBonus = s.djwild.badBeatWins >= 3 || s.djwild.blindStraightWins >= 10 ? 1 : 0;
  const djDone = djRanksDone + djNatural + djWild + djTrips + djBonus;

  const pgRanksDone = PG_BACK_RANK_KEYS.filter(([k]) => s.paigow.backRanks[k]).length;
  const pgSplits = Math.min(20, s.paigow.splitSweeps || 0);
  const pgAceHigh = Math.min(5, s.paigow.aceHighBothWins || 0);
  const pgFortune = Math.min(15, s.paigow.fortuneWins || 0);
  const pgDone = pgRanksDone + pgSplits + pgAceHigh + pgFortune;

  const msRanksDone = MS_RANK_KEYS.filter(([k]) => s.mississippistud.ranks[k]).length;
  const msMaxRaise = Math.min(10, s.mississippistud.maxRaiseWins || 0);
  const msBonus = Math.min(20, s.mississippistud.bonusWins || 0);
  const msDone = msRanksDone + msMaxRaise + msBonus;

  const lirRanksDone = LIR_RANK_KEYS.filter(([k]) => s.letitride.ranks[k]).length;
  const lirAllRide = Math.min(15, s.letitride.allRideWins || 0);
  const lirBonus = Math.min(25, s.letitride.bonusWins || 0);
  const lirDone = lirRanksDone + lirAllRide + lirBonus;

  const tcpRanksDone = TCP_RANK_KEYS.filter(([k]) => s.threecardMain.ranks[k]).length;
  const tcpBonusDone = Math.min(15, s.threecardMain.anteBonusWins || 0);
  const tcpQualifyDone = Math.min(30, s.threecardMain.qualifyWins || 0);
  const tcpMainDone = tcpRanksDone + tcpBonusDone + tcpQualifyDone;

  const tcpPpDone = TCP_PAIRPLUS_KEYS.reduce((n, [k, , target]) => n + Math.min(target, s.threecardSides.pairPlus[k] || 0), 0);
  const tcpSixDone = Math.min(10, s.threecardSides.sixCardTripsWins || 0);
  const tcpSidesDone = tcpPpDone + tcpSixDone;

  const PBJ_MARK_KEYS = [2, 3, 4].flatMap((m) => [9, 10, 11].map((t) => [`${m}x-${t}`, `${m}x on ${t}`, s.powerblackjack.marks[`${m}x-${t}`] ? 1 : 0, 1, s.powerblackjack.marksAt?.[`${m}x-${t}`] ?? null]));
  const pbjDownsDone = PBJ_MARK_KEYS.filter(([, , have]) => have).length;
  const pbjBigDone = Math.min(25, s.powerblackjack.bigDownWins || 0);

  const VP_TIERS = [['trips', 'Three of a Kind'], ['straight', 'Straight'], ['flush', 'Flush'], ['fullhouse', 'Full House'], ['quads', 'Four of a Kind (any)']];
  const ddbDone = VP_TIERS.filter(([k]) => s.vpDdb.marks[k]).length + Math.min(20, s.vpDdb.royaltyWins || 0);
  const tdbDone = VP_TIERS.filter(([k]) => s.vpTdb.marks[k]).length + Math.min(20, s.vpTdb.royaltyWins || 0);
  const deucesDone = VP_TIERS.filter(([k]) => s.vpDeuces.marks[k]).length + Math.min(20, s.vpDeuces.royaltyWins || 0);
  const vpTierKeys = (bucket) => VP_TIERS.map(([k, label]) => [k, label, bucket.marks[k] ? 1 : 0, 1, bucket.marksAt?.[k] ?? null]);

  const crapsTotal = pointsDone
    + Math.min(25, s.crapsPoints.sevens)
    + Math.min(25, s.crapsPoints.elevens);

  const item = (base) => ({
    ...base,
    pct: pct(base.done, base.total),
    best: bestFor(s, base.id, base.unit),
    history: Array.isArray(s.meta?.[base.id]?.history) ? s.meta[base.id].history : [],
    startedAt: s.meta?.[base.id]?.startedAt || null,
  });

  return [
    {
      game: 'Blackjack',
      items: [
        item({
          id: 'bj-totals',
          gameKey: 'blackjack',
          accent: 'emerald',
          bankrollUnits: 150,
          name: 'Every Hand Wins',
          detail: 'Win with every hard 4-21 and soft 12-21 hand.',
          unit: 'hands',
          played: s.bjTotals.played,
          done: bjTotalsDone,
          total: 28,
          keys: keyList([
            ...HARD_TOTALS.map((t) => [`hard-${t}`, `Hard ${t}`, s.bjTotals.hard[t] ? 1 : 0, 1, s.bjTotals.hardAt?.[t] ?? null]),
            ...SOFT_TOTALS.map((t) => [`soft-${t}`, `Soft ${t}`, s.bjTotals.soft[t] ? 1 : 0, 1, s.bjTotals.softAt?.[t] ?? null]),
          ]),
        }),
        item({
          id: 'bj-upcards',
          gameKey: 'blackjack',
          accent: 'emerald',
          bankrollUnits: 120,
          name: 'Upcard Domination',
          detail: 'Beat every dealer upcard ten times each (10, J, Q, K count separately).',
          unit: 'hands',
          played: s.bjUpcards.played,
          done: upDone,
          total: 130,
          keys: keyList(UP_CARDS.map((r) => [r, r, Math.min(10, s.bjUpcards.up[r] || 0), 10])),
        }),
      ],
    },
    {
      game: 'Roulette',
      items: [
        item({
          id: 'roulette-straight',
          gameKey: 'roulette',
          accent: 'purple',
          bankrollUnits: 350,
          name: 'Straight Up Sweep',
          detail: 'Hit a straight-up bet on all 39 numbers (at most 2 straight-ups per spin).',
          unit: 'spins',
          played: s.roulette.played,
          done: rouletteDone,
          total: 39,
          keys: keyList(ROULETTE_NUMBERS.map((n) => [n, n, s.roulette.numbers[n] ? 1 : 0, 1, s.roulette.numbersAt?.[n] ?? null])),
        }),
      ],
    },
    {
      game: 'Baccarat',
      items: [
        item({
          id: 'baccarat-totals',
          gameKey: 'baccarat',
          accent: 'red',
          bankrollUnits: 100,
          name: 'Total Control',
          detail: 'Win with totals 3-9 as a two-card hand, and every total 1-9 as a three-card hand.',
          unit: 'hands',
          played: s.baccarat.played,
          done: baccaratDone,
          total: 16,
          keys: keyList([
            ...BACCARAT_TWO_CARD_TOTALS.map((t) => [`2-${t}`, `2-card ${t}`, s.baccarat.two[t] ? 1 : 0, 1, s.baccarat.twoAt?.[t] ?? null]),
            ...BACCARAT_THREE_CARD_TOTALS.map((t) => [`3-${t}`, `3-card ${t}`, s.baccarat.three[t] ? 1 : 0, 1, s.baccarat.threeAt?.[t] ?? null]),
          ]),
        }),
      ],
    },
    {
      game: 'Craps',
      items: [
        item({
          id: 'craps-points',
          gameKey: 'craps',
          accent: 'cyan',
          bankrollUnits: 200,
          name: 'Point Master',
          detail: 'Make each point (4, 5, 6, 8, 9, 10) twenty-five times on a pass line bet, plus 25 come-out 7s and 25 come-out 11s.',
          unit: 'rolls',
          played: s.crapsPoints.played,
          done: crapsTotal,
          total: 200,
          keys: keyList([
            ...CRAPS_POINTS.map((p) => [p, `Point ${p}`, Math.min(25, s.crapsPoints.points[p] || 0), 25]),
            ['7', 'Come-out 7', Math.min(25, s.crapsPoints.sevens), 25],
            ['11', 'Come-out 11', Math.min(25, s.crapsPoints.elevens), 25],
          ]),
        }),
        item({
          id: 'craps-combos',
          gameKey: 'craps',
          accent: 'cyan',
          bankrollUnits: 200,
          name: 'Combo Sweep',
          detail: 'Win a pass line, come or place bet on all 36 dice combos (at most 1 place bet counts).',
          unit: 'rolls',
          played: s.crapsCombos.played,
          done: comboDone,
          total: 36,
          keys: keyList(Array.from({ length: 6 }, (_, a) =>
            Array.from({ length: 6 }, (_, b) => {
              const key = `${a + 1}-${b + 1}`;
              return [key, key, s.crapsCombos.combos[key] ? 1 : 0, 1, s.crapsCombos.combosAt?.[key] ?? null];
            })
          ).flat()),
        }),
      ],
    },
    {
      game: "Ultimate Texas Hold'em",
      items: [
        item({
          id: 'uth-starters',
          gameKey: 'ultimateth',
          accent: 'purple',
          bankrollUnits: 350,
          name: 'Starting Hand Sweep',
          detail: 'Win a hand with all 169 starting hands (pairs, suited and offsuit).',
          unit: 'hands',
          played: s.uth.played,
          done: uthDone,
          total: 169,
          keys: keyList(UTH_STARTING_HANDS.map((k) => [k, formatUthHandLabel(k), s.uth.wins[k] ? 1 : 0, 1, s.uth.winsAt?.[k] ?? null])),
        }),
      ],
    },
    {
      game: 'High Card Flush',
      items: [
        item({
          id: 'hcf-flushes',
          gameKey: 'highcardflush',
          accent: 'sky',
          bankrollUnits: 250,
          name: 'Flush Royalty',
          detail: 'Win 5 main hands with each 3, 4, and 5 card flush, 3 with each 6+ card flush in each suit, win Flush Bonus 20 times, and SF Bonus 7 times.',
          unit: 'hands',
          played: s.hcf.played,
          done: hcfDone,
          total: 99,
          keys: keyList([
            ...HCF_FLUSH_KEYS.map((c) => {
              const target = c.len === 6 ? 3 : 5;
              return [c.key, c.label, Math.min(target, s.hcf.flushes[c.key] || 0), target, s.hcf.flushesAt?.[c.key] ?? null];
            }),
            ['flush-bonus', 'Flush Bonus Win', hcfFlushBonusDone, 20],
            ['sf-bonus', 'SF Bonus Win', hcfSfBonusDone, 7],
          ]),
        }),
      ],
    },
    {
      game: "Casino Hold'em",
      items: [
        item({
          id: 'casinoholdem-ranks',
          gameKey: 'casinoholdem',
          accent: 'stone',
          bankrollUnits: 250,
          name: 'Rank Runner',
          detail: 'Win with High Card through Flush 10 times each, Full House 5 times, 4 of a Kind 3 times, and SF/RF 1 time after making a 2x raise on the flop.',
          unit: 'hands',
          played: s.casinoholdem.played,
          done: chRanksDone,
          total: 69,
          keys: keyList(
            CH_RANK_KEYS.map(([k, label, target]) => [
              k,
              label,
              Math.min(target, s.casinoholdem.ranks[k] || 0),
              target,
              s.casinoholdem.ranksAt?.[k] ?? null,
            ])
          ),
        }),
      ],
    },
    {
      game: 'Caribbean Stud',
      items: [
        item({
          id: 'caribbeanstud-ranks',
          gameKey: 'caribbeanstud',
          accent: 'blue',
          bankrollUnits: 300,
          name: 'Qualify Conqueror',
          detail: 'Beat a qualifying dealer with every rank High Card to Full House, beat a no-qualify dealer 25 times, and beat a qualifying dealer 25 times.',
          unit: 'hands',
          played: s.caribbeanstud.played,
          done: cspDone,
          total: 57,
          keys: keyList([
            ...CARIBBEAN_RANK_KEYS.map(([k, label]) => [k, label, s.caribbeanstud.ranks[k] ? 1 : 0, 1, s.caribbeanstud.ranksAt?.[k] ?? null]),
            ['no-qualify', 'Beat No-Qualify Dealer', cspNoQualify, 25],
            ['qualify', 'Beat Qualifying Dealer', cspQualify, 25],
          ]),
        }),
      ],
    },
    {
      game: 'Crazy 4 Poker',
      items: [
        item({
          id: 'crazy4-ranks',
          gameKey: 'crazy4poker',
          accent: 'orange',
          bankrollUnits: 275,
          name: 'Raise & Rank Sweep',
          detail: 'Win 20 hands on a full 3x Play raise, win with every 4-card rank High Card to Four of a Kind, win 15 Queens Up bets, and trigger Super Bonus 5 times.',
          unit: 'hands',
          played: s.crazy4.played,
          done: c4Done,
          total: 47,
          keys: keyList([
            ['three-x', 'Full 3x Play Win', c4ThreeX, 20],
            ...CRAZY4_RANK_KEYS.map(([k, label]) => [k, label, s.crazy4.ranks[k] ? 1 : 0, 1, s.crazy4.ranksAt?.[k] ?? null]),
            ['queens-up', 'Queens Up Win', c4QueensUp, 15],
            ['super-bonus', 'Super Bonus Paid', c4Super, 5],
          ]),
        }),
      ],
    },
    {
      game: '3 Card Poker',
      items: [
        item({
          id: 'threecard-main',
          gameKey: 'threecard',
          accent: 'teal',
          bankrollUnits: 325,
          name: 'Ante Artist',
          detail: 'Win a main Ante/Play hand with every 3-card rank High Card to Straight Flush, collect 15 Ante Bonuses, and beat 30 qualifying dealers.',
          unit: 'hands',
          played: s.threecardMain.played,
          done: tcpMainDone,
          total: 51,
          keys: keyList([
            ...TCP_RANK_KEYS.map(([k, label]) => [k, label, s.threecardMain.ranks[k] ? 1 : 0, 1, s.threecardMain.ranksAt?.[k] ?? null]),
            ['ante-bonus', 'Ante Bonus (Straight+)', tcpBonusDone, 15],
            ['qualify', 'Beat Qualifying Dealer', tcpQualifyDone, 30],
          ]),
        }),
        item({
          id: 'threecard-sides',
          gameKey: 'threecard',
          accent: 'teal',
          bankrollUnits: 250,
          name: 'Side Bet Specialist',
          detail: 'Win Pair Plus twice at every paying rank (once for Straight Flush) and hit Three of a Kind or better on the 6-Card Bonus 10 times.',
          unit: 'hands',
          played: s.threecardSides.played,
          done: tcpSidesDone,
          total: 19,
          keys: keyList([
            ...TCP_PAIRPLUS_KEYS.map(([k, label, target]) => [k, label, Math.min(target, s.threecardSides.pairPlus[k] || 0), target]),
            ['six-card-trips', '6-Card Bonus (Trips+)', tcpSixDone, 10],
          ]),
        }),
      ],
    },
    {
      game: 'DJ Wild Poker',
      items: [
        item({
          id: 'djwild-ranks',
          gameKey: 'djwild',
          accent: 'blue',
          bankrollUnits: 275,
          name: 'Wild Rank Sweep',
          detail: 'Win with every rank Three of a Kind to Five of a Kind, win 10 natural hands and 15 wild hands, win 20 Trips bets, and land 3 Bad Beat payouts or 10 Blind bonuses of a straight or better.',
          unit: 'hands',
          played: s.djwild.played,
          done: djDone,
          total: 53,
          keys: keyList([
            ...DJWILD_RANK_KEYS.map(([k, label]) => [k, label, s.djwild.ranks[k] ? 1 : 0, 1, s.djwild.ranksAt?.[k] ?? null]),
            ['natural', 'Natural Win (no wilds)', djNatural, 10],
            ['wild', 'Win Using a Wild', djWild, 15],
            ['trips', 'Trips Side Bet Win', djTrips, 20],
            ['bonus', 'Bad Beat ×3 or Blind Straight+ ×10', djBonus, 1],
          ]),
        }),
      ],
    },
    {
      game: 'Face Up Pai Gow',
      items: [
        item({
          id: 'paigow-splits',
          gameKey: 'paigow',
          accent: 'emerald',
          bankrollUnits: 150,
          name: 'Split & Sweep',
          detail: 'Sweep both hands 20 times after splitting two pair, win with every back-hand rank One Pair to Four of a Kind, push on Ace High 5 times, and win 15 Fortune Bonuses.',
          unit: 'hands',
          played: s.paigow.played,
          done: pgDone,
          total: 47,
          keys: keyList([
            ['split-sweep', 'Two-Pair Split Sweep', pgSplits, 20],
            ...PG_BACK_RANK_KEYS.map(([k, label]) => [k, label, s.paigow.backRanks[k] ? 1 : 0, 1, s.paigow.backRanksAt?.[k] ?? null]),
            ['ace-high', 'Both Ace-High (Push)', pgAceHigh, 5],
            ['fortune', 'Fortune Bonus Win', pgFortune, 15],
          ]),
        }),
      ],
    },
    {
      game: 'Mississippi Stud',
      items: [
        item({
          id: 'mississippistud-ranks',
          gameKey: 'mississippistud',
          accent: 'yellow',
          bankrollUnits: 250,
          name: 'Street Sweeper',
          detail: 'Hit every paytable rank from a pair of 6s-10s push up to Full House, win 10 hands on full 3x raises, and win 20 3 Card Bonuses.',
          unit: 'hands',
          played: s.mississippistud.played,
          done: msDone,
          total: 37,
          keys: keyList([
            ...MS_RANK_KEYS.map(([k, label]) => [k, label, s.mississippistud.ranks[k] ? 1 : 0, 1, s.mississippistud.ranksAt?.[k] ?? null]),
            ['max-raise', 'Full 3x Raise Win', msMaxRaise, 10],
            ['bonus', '3 Card Bonus Win', msBonus, 20],
          ]),
        }),
      ],
    },
    {
      game: 'Let It Ride',
      items: [
        item({
          id: 'letitride-ranks',
          gameKey: 'letitride',
          accent: 'lime',
          bankrollUnits: 200,
          name: 'Ride or Die',
          detail: 'Win with every paytable rank from a pair of 10s up to Full House, win 15 hands with all three bets riding, and win 25 3 Card Bonuses.',
          unit: 'hands',
          played: s.letitride.played,
          done: lirDone,
          total: 46,
          keys: keyList([
            ...LIR_RANK_KEYS.map(([k, label]) => [k, label, s.letitride.ranks[k] ? 1 : 0, 1, s.letitride.ranksAt?.[k] ?? null]),
            ['all-ride', 'All 3 Bets Rode & Won', lirAllRide, 15],
            ['bonus', '3 Card Bonus Win', lirBonus, 25],
          ]),
        }),
      ],
    },
    {
      game: 'Power Blackjack',
      items: [
        item({
          id: 'powerblackjack-downs',
          gameKey: 'powerblackjack',
          accent: 'amber',
          bankrollUnits: 300,
          name: 'Power Surge',
          detail: 'Win a doubled (2x/3x/4x) hand on every hard 9, 10 and 11 start, then win 25 hands where you took 3x or 4x.',
          unit: 'hands',
          played: s.powerblackjack.played,
          done: pbjDownsDone + pbjBigDone,
          total: 34,
          keys: keyList([
            ...PBJ_MARK_KEYS,
            ['big', '3x/4x down win', pbjBigDone, 25],
          ]),
        }),
      ],
    },
    {
      game: 'Video Poker',
      items: [
        item({
          id: 'vp-quads',
          gameKey: 'videopoker',
          accent: 'indigo',
          bankrollUnits: 500,
          name: 'Quad Squad',
          detail: 'Make four of a kind with all thirteen ranks.',
          unit: 'hands',
          played: s.videopoker.played,
          done: vpDone,
          total: 13,
          keys: keyList(VP_RANKS.map((r) => [r, r, s.videopoker.ranks[r] ? 1 : 0, 1, s.videopoker.ranksAt?.[r] ?? null])),
        }),
        item({
          id: 'ddb-tiers',
          gameKey: 'doubledoublebonus',
          accent: 'rose',
          bankrollUnits: 400,
          name: 'Double the Premiums',
          detail: 'Hit every hand tier from Three of a Kind to Four of a Kind, then win 20 kicker premiums (four Aces with a 2-4, four 2s-4s with an Ace-4).',
          unit: 'hands',
          played: s.vpDdb.played,
          done: ddbDone,
          total: 25,
          keys: keyList([
            ...vpTierKeys(s.vpDdb),
            ['royalty', 'Kicker premium win', Math.min(20, s.vpDdb.royaltyWins || 0), 20],
          ]),
        }),
        item({
          id: 'tdb-tiers',
          gameKey: 'tripledoublebonus',
          accent: 'fuchsia',
          bankrollUnits: 450,
          name: 'Triple the Pain',
          detail: 'Hit every hand tier from Three of a Kind to Four of a Kind, then win 20 kicker premiums on a volatile paytable.',
          unit: 'hands',
          played: s.vpTdb.played,
          done: tdbDone,
          total: 25,
          keys: keyList([
            ...vpTierKeys(s.vpTdb),
            ['royalty', 'Kicker premium win', Math.min(20, s.vpTdb.royaltyWins || 0), 20],
          ]),
        }),
        item({
          id: 'deuces-tiers',
          gameKey: 'deuceswild',
          accent: 'teal',
          bankrollUnits: 400,
          name: 'Wild Push',
          detail: 'Hit every hand tier from Three of a Kind to Five of a Kind, then win 20 four-deuce or five-of-a-kind bombs.',
          unit: 'hands',
          played: s.vpDeuces.played,
          done: deucesDone,
          total: 25,
          keys: keyList([
            ...vpTierKeys(s.vpDeuces),
            ['royalty', 'Bomb (4 deuces / 5 of a kind)', Math.min(20, s.vpDeuces.royaltyWins || 0), 20],
          ]),
        }),
      ],
    },
    {
      game: 'Free Bet Blackjack',
      items: [
        item({
          id: 'freebet-gold',
          gameKey: 'freebet',
          accent: 'blue',
          bankrollUnits: 200,
          name: 'Gold Collector',
          detail: 'Hit every Pot of Gold tier (1-5 free bet tokens in one hand) and win 15 hands with at least 2 free bet tokens.',
          unit: 'hands',
          played: s.freebet.played,
          done: freebetDone,
          total: 20,
          keys: keyList([
            [1, '1 token', s.freebet.pog[1] ? 1 : 0, 1, s.freebet.pogAt?.[1] ?? null],
            [2, '2 tokens', s.freebet.pog[2] ? 1 : 0, 1, s.freebet.pogAt?.[2] ?? null],
            [3, '3 tokens', s.freebet.pog[3] ? 1 : 0, 1, s.freebet.pogAt?.[3] ?? null],
            [4, '4 tokens', s.freebet.pog[4] ? 1 : 0, 1, s.freebet.pogAt?.[4] ?? null],
            [5, '5 tokens', s.freebet.pog[5] ? 1 : 0, 1, s.freebet.pogAt?.[5] ?? null],
            ['2tok', '2+ tokens win', twoToken, 15],
          ]),
        }),
      ],
    },
    {
      game: 'Spanish 21',
      items: [
        item({
          id: 'spanish21-doubles',
          gameKey: 'spanish21',
          accent: 'orange',
          bankrollUnits: 225,
          name: 'Double & Rescue',
          detail: 'Win 15 hands hitting then doubling, and finish 15 hands using Double Down Rescue.',
          unit: 'hands',
          played: s.spanish21Doubles.played,
          done: s21DoublesDone,
          total: 30,
          keys: keyList([
            ['dd-after-hit', 'Double After Hit', s21Doubles.ddAfterHit, 15],
            ['rescue', 'Double Down Rescue', s21Doubles.rescue, 15],
          ]),
        }),
        item({
          id: 'spanish21-21s',
          gameKey: 'spanish21',
          accent: 'orange',
          bankrollUnits: 175,
          name: '21 Bonus Sweep',
          detail: 'Win 15 hands with a 5-card 21, and win 10 hands with 6-7-8 or 7-7-7.',
          unit: 'hands',
          played: s.spanish21_21s.played,
          done: s21_21sDone,
          total: 25,
          keys: keyList([
            ['five-card-21', '5-Card 21', s21_21s.fiveCard, 15],
            ['bonus-678-777', '6-7-8 / 7-7-7', s21_21s.bonus678Or777, 10],
          ]),
        }),
      ],
    },
    {
      game: 'Blackjack Switch',
      items: [
        item({
          id: 'switch-both',
          gameKey: 'blackjackswitch',
          accent: 'tealDark',
          bankrollUnits: 150,
          name: 'Double Trouble',
          detail: 'Win both hands 50 times, and survive dealer 22 with a push 10 times.',
          unit: 'rounds',
          played: s.switchBoth.played,
          done: swBothDone,
          total: 60,
          keys: keyList([
            ['both-wins', 'Win Both Hands', swBoth.bothWins, 50],
            ['push-22', 'Survive Dealer 22', swBoth.push22, 10],
          ]),
        }),
        item({
          id: 'switch-double',
          gameKey: 'blackjackswitch',
          accent: 'tealDark',
          bankrollUnits: 175,
          name: 'Switch & Double',
          detail: 'Switch and win both hands 25 times, and switch, double at least one hand, and win both 20 times.',
          unit: 'rounds',
          played: s.switchDouble.played,
          done: swDoubleDone,
          total: 45,
          keys: keyList([
            ['both-switch', 'Switch & Win Both', swDouble.bothSwitch, 25],
            ['switch-double', 'Switch, Double & Win Both', swDouble.bothSwitchDouble, 20],
          ]),
        }),
      ],
    },
    {
      game: 'Double Down Madness',
      items: [
        item({
          id: 'ddm-mastery',
          gameKey: 'doubledownmadness',
          accent: 'slate',
          bankrollUnits: 250,
          name: 'Madness Challenge',
          detail: 'Win 10 hands doubling after a hit, 10 doubling twice, 10 doubling on hard 9-11 or soft 12-18, and 2 doubling three times.',
          unit: 'hands',
          played: s.doubledownmadness.played,
          done: ddDone,
          total: 32,
          keys: keyList([
            ['after-hit', 'Hit Then Double', dd.afterHit, 10],
            ['double-twice', 'Double Twice', dd.twice, 10],
            ['sweet-spot', 'Sweet Spot', dd.range, 10],
            ['triple-threat', 'Triple Threat', dd.thrice, 2],
          ]),
        }),
        item({
          id: 'ddm-sides',
          gameKey: 'doubledownmadness',
          accent: 'slate',
          bankrollUnits: 200,
          name: 'Side Action & 21s',
          detail: 'Win House Money 15 times, Push 22 10 times, make 15 blackjacks or 21s, and win 25 hands where the dealer busts.',
          unit: 'hands',
          played: s.ddmSides.played,
          done: ddmSidesDone,
          total: 65,
          keys: keyList([
            ['house-money', 'House Money Win', ddmSides.houseMoney, 15],
            ['push-22', 'Push 22 Win', ddmSides.push22, 10],
            ['player-21', 'Blackjack or 21', ddmSides.player21, 15],
            ['dealer-bust', 'Beat Busted Dealer', ddmSides.dealerBust, 25],
          ]),
        }),
      ],
    },
    {
      game: 'Sic Bo',
      items: [
        item({
          id: 'sicbo-totals',
          gameKey: 'sicbo',
          accent: 'rose',
          bankrollUnits: 150,
          name: 'Total Recall',
          detail: 'Win every total bet from 4 to 17 (at most 2 bets on the roll).',
          unit: 'rolls',
          played: s.sicbo.played,
          done: sicboDone,
          total: 14,
          keys: keyList(SICBO_TOTALS.map((t) => [t, String(t), s.sicbo.totals[t] ? 1 : 0, 1, s.sicbo.totalsAt?.[t] ?? null])),
        }),
      ],
    },
    {
      game: 'Casino War',
      items: [
        item({
          id: 'war-cards',
          gameKey: 'casinowar',
          accent: 'amber',
          bankrollUnits: 200,
          name: 'Deck Sweep',
          detail: 'Win a hand starting with every distinct card (rank & suit) from 3 to Ace.',
          unit: 'hands',
          played: s.warCards.played,
          done: warCardsDone,
          total: 48,
          keys: keyList(WAR_DISTINCT_CARDS.map((c) => [c.key, c.label, s.warCards.cards[c.key] ? 1 : 0, 1, s.warCards.cardsAt?.[c.key] ?? null])),
        }),
        item({
          id: 'war-wars',
          gameKey: 'casinowar',
          accent: 'amber',
          bankrollUnits: 250,
          name: 'War Champion',
          detail: 'Win a war with each starting rank from 2 to Ace.',
          unit: 'hands',
          played: s.warWars.played,
          done: warWarsDone,
          total: 13,
          keys: keyList(WAR_ALL_RANKS.map((r) => [r, r, s.warWars.ranks[r] ? 1 : 0, 1, s.warWars.ranksAt?.[r] ?? null])),
        }),
      ],
    },
    {
      game: 'Keno',
      items: [
        item({
          id: 'keno-catch',
          gameKey: 'keno',
          accent: 'violet',
          bankrollUnits: 275,
          name: 'Catch Them All',
          detail: 'Catch every number 1-80 on a 6+ spot winning ticket paying more than 1 for 1.',
          unit: 'tickets',
          played: s.keno.played,
          done: kenoDone,
          total: 80,
          keys: keyList(Array.from({ length: 80 }, (_, i) => {
            const n = i + 1;
            return [n, String(n), s.keno.caught[n] ? 1 : 0, 1, s.keno.caughtAt?.[n] ?? null];
          })),
        }),
      ],
    },
    {
      game: 'Red Dog',
      items: [
        item({
          id: 'reddog-spreads',
          gameKey: 'reddog',
          accent: 'rose',
          bankrollUnits: 175,
          name: 'Spread Master',
          detail: 'Make a raise and win with each spread 1 & 11 (3x), 2 & 10 (4x), 3 & 9 (6x), 4 & 8 (8x), 5 & 7 (10x), 6 (12x), and land 3 Three of a Kind payouts.',
          unit: 'rounds',
          played: s.reddog.played,
          done: reddogDone,
          total: 77,
          keys: keyList(
            REDDOG_CHALLENGE_KEYS.map(([k, label, target]) => [
              k,
              label,
              Math.min(target, s.reddog.outcomes[k] || 0),
              target,
              s.reddog.outcomesAt?.[k] ?? null,
            ])
          ),
        }),
      ],
    },
  ].map((group) => ({ ...group, category: GAME_CATEGORY[group.items[0]?.gameKey] || 'luck-games' }));
}

// Categories for the challenges menu: each one holds its own list of groups.
export function getChallengeCategories(state) {
  const groups = getChallengeGroups(state);
  return CHALLENGE_CATEGORIES.map((category) => {
    const categoryGroups = groups.filter((g) => g.category === category.id);
    const items = categoryGroups.flatMap((g) => g.items);
    return {
      ...category,
      groups: categoryGroups,
      items,
      total: items.length,
      complete: items.filter((i) => i.done >= i.total).length,
    };
  });
}

export function getChallengeById(state, challengeId) {
  if (!challengeId) return null;
  return getChallengeGroups(state).flatMap((g) => g.items).find((entry) => entry.id === challengeId) || null;
}

// Records the fastest win (or the best busted-run progress) for every finished item.
export function syncChallengeMeta(state) {
  const out = mergeState(state);
  for (const item of getChallengeGroups(out).flatMap((g) => g.items)) {
    if (item.startedAt == null) continue;
    const meta = { ...(out.meta[item.id] || {}) };
    if (item.done >= item.total && (!meta.best?.won || item.played < meta.best.units)) {
      meta.best = { won: true, units: item.played, at: Date.now() };
      out.meta[item.id] = meta;
    }
  }
  return out;
}

// Manual reset keeps the best result & run history, but wipes the current progress for one challenge.
export function clearChallengeProgressById(state, challengeId) {
  const empty = createEmptyChallengeState();
  const out = mergeState(state);
  const bucket = CHALLENGE_BUCKET_BY_ID[challengeId];
  if (bucket && empty[bucket]) {
    out[bucket] = empty[bucket];
  }
  if (out.meta?.[challengeId]) {
    out.meta[challengeId] = { ...out.meta[challengeId], startedAt: null };
  }
  clearChallengeRunById(challengeId);
  return out;
}

// Manual reset keeps the best result but wipes the current progress for one game.
export function clearChallengeGameProgress(state, gameKey) {
  const empty = createEmptyChallengeState();
  const out = mergeState(state);
  for (const bucket of GAME_BUCKETS[gameKey] || []) out[bucket] = empty[bucket];
  clearChallengeRunsForGame(gameKey);
  return out;
}
