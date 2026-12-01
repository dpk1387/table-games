// Long-running player challenges. Stored as one JSON blob in localStorage so the
// progress survives session changes, and updated through the record* helpers below.

export const CHALLENGE_STORAGE_KEY = 'casino_challenges_v1';
// Challenge tables run on an isolated bankroll paid in 1,000-chip units, with
// every wager capped between one and five units.
export const CHALLENGE_UNIT = 1000;
export const CHALLENGE_MIN_BET = 1;
export const CHALLENGE_MAX_BET = 5;

const UP_CARDS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const WAR_RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const VP_RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const ROULETTE_NUMBERS = ['0', '00', '000', ...Array.from({ length: 36 }, (_, i) => String(i + 1))];
const CRAPS_POINTS = [4, 5, 6, 8, 9, 10];
const BACCARAT_TOTALS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const SICBO_TOTALS = Array.from({ length: 14 }, (_, i) => i + 4);
// Ultimate Texas Hold'em starting hands: 13 pairs, 78 suited and 78 offsuit = 169.
const POKER_RANKS = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];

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

const UTH_STARTING_HANDS = POKER_RANKS.flatMap((hi, i) =>
  POKER_RANKS.map((lo, j) => {
    if (i === j) return `${hi}${lo}`;
    if (j > i) return `${hi}${lo}s`;
    return `${lo}${hi}o`;
  })
);

export function createEmptyChallengeState() {
  return {
    blackjack: { played: 0, hard: {}, soft: {}, up: {} },
    roulette: { played: 0, numbers: {} },
    baccarat: { played: 0, two: {}, three: {} },
    sicbo: { played: 0, totals: {} },
    keno: { played: 0, caught: {} },
    casinowar: { played: 0, ranks: {} },
    videopoker: { played: 0, ranks: {} },
    crapsPoints: { played: 0, points: {}, sevens: 0, elevens: 0 },
    crapsCombos: { played: 0, combos: {} },
    uth: { played: 0, wins: {} },
  };
}

function bump(map, key) {
  map[key] = (map[key] || 0) + 1;
}

function cloneBucket(bucket) {
  const out = { ...bucket };
  for (const key of Object.keys(bucket)) {
    if (bucket[key] && typeof bucket[key] === 'object') out[key] = { ...bucket[key] };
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

// A bankroll that reaches zero ends the run, so that game's progress starts over.
const GAME_BUCKETS = {
  blackjack: ['blackjack'],
  roulette: ['roulette'],
  baccarat: ['baccarat'],
  sicbo: ['sicbo'],
  keno: ['keno'],
  casinowar: ['casinowar'],
  videopoker: ['videopoker'],
  craps: ['crapsPoints', 'crapsCombos'],
  ultimateth: ['uth'],
};

export function resetChallengeGame(state, gameKey) {
  const empty = createEmptyChallengeState();
  const out = mergeState(state);
  for (const bucket of GAME_BUCKETS[gameKey] || []) out[bucket] = empty[bucket];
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
  return empty;
}

// ---------------------------------------------------------------- recorders

/**
 * hands: [{ total, isSoft, won }], dealerUpcard: 'A' | '2'..'9' | '10' | 'J' | 'Q' | 'K'
 */
export function recordBlackjackRound(state, { hands = [], dealerUpcard = null } = {}) {
  const bj = cloneBucket(state.blackjack);
  bj.played += 1;
  const up = dealerUpcard == null ? null : String(dealerUpcard);
  for (const hand of hands) {
    if (!hand?.won) continue;
    const total = Number(hand.total) || 0;
    if (hand.isSoft) {
      if (total >= 12 && total <= 21) bump(bj.soft, total);
    } else if (total >= 4 && total <= 21) {
      bump(bj.hard, total);
    }
    if (up) bump(bj.up, up);
  }
  return { ...state, blackjack: bj };
}

/** straightBets: the numbers covered by straight-up wagers this spin. */
export function recordRouletteSpin(state, { number, straightBets = [] } = {}) {
  const r = cloneBucket(state.roulette);
  r.played += 1;
  const key = String(number);
  if (straightBets.length <= 2 && straightBets.map(String).includes(key)) bump(r.numbers, key);
  return { ...state, roulette: r };
}

/** winners: [{ total, cards }] for each winning main bet (player or banker side). */
export function recordBaccaratRound(state, { winners = [] } = {}) {
  const b = cloneBucket(state.baccarat);
  b.played += 1;
  for (const w of winners) {
    const total = Number(w?.total) || 0;
    const cards = Number(w?.cards) || 0;
    if (total < 1 || total > 9) continue;
    if (cards === 2) bump(b.two, total);
    else if (cards >= 3) bump(b.three, total);
  }
  return { ...state, baccarat: b };
}

/** betCount: total wagers placed on the layout this roll; wonTotals: total bets that won. */
export function recordSicBoRoll(state, { betCount = 0, wonTotals = [] } = {}) {
  const s = cloneBucket(state.sicbo);
  s.played += 1;
  if (betCount <= 2) wonTotals.forEach((t) => bump(s.totals, Number(t)));
  return { ...state, sicbo: s };
}

/** caught: numbers hit on the ticket (only recorded when the ticket won and had >= 6 spots). */
export function recordKenoTicket(state, { caught = [], isWin = false, spots = 0 } = {}) {
  const k = cloneBucket(state.keno);
  k.played += 1;
  if (isWin && Number(spots) >= 6) caught.forEach((n) => bump(k.caught, Number(n)));
  return { ...state, keno: k };
}

export function recordCasinoWarHand(state, { rank = null, won = false } = {}) {
  const w = cloneBucket(state.casinowar);
  w.played += 1;
  if (won && rank) bump(w.ranks, String(rank));
  return { ...state, casinowar: w };
}

export function recordVideoPokerHand(state, { quadRank = null } = {}) {
  const v = cloneBucket(state.videopoker);
  v.played += 1;
  if (quadRank) bump(v.ranks, String(quadRank));
  return { ...state, videopoker: v };
}

/** cards: the player's two hole cards; won: true only when the hand beat the dealer. */
export function recordUthHand(state, { cards = [], won = false } = {}) {
  const u = cloneBucket(state.uth);
  u.played += 1;
  const key = startingHandKey(cards);
  if (won && key) bump(u.wins, key);
  return { ...state, uth: u };
}

/**
 * pointBefore: null on a come-out roll; madePoint: true when the established point was won.
 */
export function recordCrapsPointRoll(state, { pointBefore = null, sum = 0, passLineActive = false, madePoint = false } = {}) {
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
  { d1 = 0, d2 = 0, wonLineOrPlace = false, placeBetCount = 0, pointBefore = null } = {}
) {
  const c = cloneBucket(state.crapsCombos);
  c.played += 1;
  // 2, 3 and 12 only ever resolve on the come-out roll (craps or the bar-12 push),
  // so those three combos are won by the come-out result instead of a line bet.
  const comeOutCraps = pointBefore === null && [2, 3, 12].includes(d1 + d2);
  if ((wonLineOrPlace && placeBetCount <= 1) || comeOutCraps) {
    if (d1 >= 1 && d2 >= 1) bump(c.combos, `${d1}-${d2}`);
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

export function getChallengeGroups(state) {
  const s = mergeState(state);
  const bjTotalsDone = countKeys(s.blackjack.hard, Array.from({ length: 18 }, (_, i) => i + 4))
    + countKeys(s.blackjack.soft, Array.from({ length: 10 }, (_, i) => i + 12));
  const upDone = UP_CARDS.reduce((n, r) => n + Math.min(10, s.blackjack.up[r] || 0), 0);
  const rouletteDone = countKeys(s.roulette.numbers, ROULETTE_NUMBERS);
  const baccaratDone = countKeys(s.baccarat.two, BACCARAT_TOTALS) + countKeys(s.baccarat.three, BACCARAT_TOTALS);
  const sicboDone = countKeys(s.sicbo.totals, SICBO_TOTALS);
  const kenoDone = Array.from({ length: 80 }, (_, i) => i + 1).filter((n) => s.keno.caught[n]).length;
  const warDone = countKeys(s.casinowar.ranks, WAR_RANKS);
  const vpDone = countKeys(s.videopoker.ranks, VP_RANKS);
  const pointsDone = CRAPS_POINTS.reduce((n, p) => n + Math.min(25, s.crapsPoints.points[p] || 0), 0);
  const uthDone = UTH_STARTING_HANDS.filter((k) => s.uth.wins[k]).length;
  const comboDone = Array.from({ length: 6 }, (_, a) =>
    Array.from({ length: 6 }, (_, b) => `${a + 1}-${b + 1}`)
  ).flat().filter((k) => s.crapsCombos.combos[k]).length;

  return [
    {
      game: 'Blackjack Games',
      items: [
        {
          id: 'bj-totals',
          gameKey: 'blackjack',
          bankrollUnits: 150,
          name: 'Every Hand Wins',
          detail: 'Win with every hard 4-21 and soft 12-21 hand.',
          unit: 'hands',
          played: s.blackjack.played,
          done: bjTotalsDone,
          total: 28,
          pct: pct(bjTotalsDone, 28),
        },
        {
          id: 'bj-upcards',
          gameKey: 'blackjack',
          bankrollUnits: 120,
          name: 'Upcard Domination',
          detail: 'Beat every dealer upcard ten times each (10, J, Q, K count separately).',
          unit: 'hands',
          played: s.blackjack.played,
          done: upDone,
          total: 130,
          pct: pct(upDone, 130),
        },
      ],
    },
    {
      game: 'Roulette',
      items: [
        {
          id: 'roulette-straight',
          gameKey: 'roulette',
          bankrollUnits: 150,
          name: 'Straight Up Sweep',
          detail: 'Hit a straight-up bet on all 39 numbers (at most 2 straight-ups per spin).',
          unit: 'spins',
          played: s.roulette.played,
          done: rouletteDone,
          total: 39,
          pct: pct(rouletteDone, 39),
        },
      ],
    },
    {
      game: 'Baccarat',
      items: [
        {
          id: 'baccarat-totals',
          gameKey: 'baccarat',
          bankrollUnits: 100,
          name: 'Total Control',
          detail: 'Win with every total 1-9, both as a two-card and a three-card hand.',
          unit: 'hands',
          played: s.baccarat.played,
          done: baccaratDone,
          total: 18,
          pct: pct(baccaratDone, 18),
        },
      ],
    },
    {
      game: 'Sic Bo',
      items: [
        {
          id: 'sicbo-totals',
          gameKey: 'sicbo',
          bankrollUnits: 150,
          name: 'Total Recall',
          detail: 'Win every total bet from 4 to 17 (at most 2 bets on the roll).',
          unit: 'rolls',
          played: s.sicbo.played,
          done: sicboDone,
          total: 14,
          pct: pct(sicboDone, 14),
        },
      ],
    },
    {
      game: 'Keno',
      items: [
        {
          id: 'keno-catch',
          gameKey: 'keno',
          bankrollUnits: 250,
          name: 'Catch Them All',
          detail: 'Catch every number 1-80 on a winning ticket of 6 spots or more.',
          unit: 'tickets',
          played: s.keno.played,
          done: kenoDone,
          total: 80,
          pct: pct(kenoDone, 80),
        },
      ],
    },
    {
      game: 'Casino War',
      items: [
        {
          id: 'war-ranks',
          gameKey: 'casinowar',
          bankrollUnits: 200,
          name: 'Rank Sweep',
          detail: 'Win a hand starting with every card from 3 to Ace.',
          unit: 'hands',
          played: s.casinowar.played,
          done: warDone,
          total: 12,
          pct: pct(warDone, 12),
        },
      ],
    },
    {
      game: 'Video Poker',
      items: [
        {
          id: 'vp-quads',
          gameKey: 'videopoker',
          bankrollUnits: 500,
          name: 'Quad Squad',
          detail: 'Make four of a kind with all thirteen ranks.',
          unit: 'hands',
          played: s.videopoker.played,
          done: vpDone,
          total: 13,
          pct: pct(vpDone, 13),
        },
      ],
    },
    {
      game: "Ultimate Texas Hold'em",
      items: [
        {
          id: 'uth-starters',
          gameKey: 'ultimateth',
          bankrollUnits: 350,
          name: 'Starting Hand Sweep',
          detail: 'Win a hand with all 169 starting hands (pairs, suited and offsuit).',
          unit: 'hands',
          played: s.uth.played,
          done: uthDone,
          total: 169,
          pct: pct(uthDone, 169),
        },
      ],
    },
    {
      game: 'Craps',
      items: [
        {
          id: 'craps-points',
          gameKey: 'craps',
          bankrollUnits: 200,
          name: 'Point Master',
          detail: 'Make each point (4, 5, 6, 8, 9, 10) twenty-five times on a pass line bet, plus 25 come-out 7s and 25 come-out 11s.',
          unit: 'rolls',
          played: s.crapsPoints.played,
          done: pointsDone + Math.min(25, s.crapsPoints.sevens) + Math.min(25, s.crapsPoints.elevens),
          total: 200,
          pct: pct(pointsDone + Math.min(25, s.crapsPoints.sevens) + Math.min(25, s.crapsPoints.elevens), 200),
        },
        {
          id: 'craps-combos',
          gameKey: 'craps',
          bankrollUnits: 200,
          name: 'Combo Sweep',
          detail: 'Win a pass line, come or place bet on all 36 dice combos (at most 1 place bet counts).',
          unit: 'rolls',
          played: s.crapsCombos.played,
          done: comboDone,
          total: 36,
          pct: pct(comboDone, 36),
        },
      ],
    },
  ];
}
