// Long-running player challenges. Stored as one JSON blob in localStorage so the
// progress survives session changes, and updated through the record* helpers below.

export const CHALLENGE_STORAGE_KEY = 'casino_challenges_v1';
// Challenge tables run on an isolated bankroll counted in units: one unit is one
// chip on screen, and every wager is capped between one and ten units.
export const CHALLENGE_UNIT = 1;
export const CHALLENGE_MIN_BET = 1;
export const CHALLENGE_MAX_BET = 10;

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
    freebet: { played: 0, pog: {}, twoTokenWins: 0 },
    spanish21: { played: 0, ddAfterHit: 0, rescueWins: 0, fiveCard21: 0 },
    blackjackswitch: { played: 0, bothWins: 0, bothSwitchWins: 0, bothSwitchDoubleWins: 0, push22Wins: 0 },
    doubledownmadness: { played: 0, ddAfterHit: 0, ddTwice: 0, ddRange: 0, ddThrice: 0 },
    // Per-challenge bookkeeping: start date and the best result seen so far.
    meta: {},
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
  freebet: ['freebet'],
  spanish21: ['spanish21'],
  blackjackswitch: ['blackjackswitch'],
  doubledownmadness: ['doubledownmadness'],
};

export function resetChallengeGame(state, gameKey) {
  const empty = createEmptyChallengeState();
  const out = mergeState(state);
  const ids = new Set();
  // A busted run is still worth remembering: keep the furthest progress it reached.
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
    // A new run starts now, so its stopwatch starts from zero too.
    for (const id of ids) out.meta[id] = { ...out.meta[id], startedAt: Date.now() };
  }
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

/** Free Bet Blackjack: pogTokens is the largest number of house tokens a hand collected. */
export function recordFreeBetRound(state, { pogTokens = 0, hands = [] } = {}) {
  const f = cloneBucket(state.freebet);
  f.played += 1;
  const tier = Math.min(5, Math.max(0, Math.round(Number(pogTokens) || 0)));
  // Collecting 5 tokens in one hand only fills the top tier, not tiers 1-4.
  if (tier > 0) bump(f.pog, tier);
  for (const hand of hands) {
    if (hand?.won && (hand.freeTokens || 0) >= 2) f.twoTokenWins += 1;
  }
  return { ...state, freebet: f };
}

/** Spanish 21: hands carry { won, cards, total, doubledAfterHit, rescued }. */
export function recordSpanish21Round(state, { hands = [] } = {}) {
  const s = cloneBucket(state.spanish21);
  s.played += 1;
  for (const hand of hands) {
    if (!hand?.won) continue;
    if (hand.doubledAfterHit && !hand.rescued) s.ddAfterHit += 1;
    if (hand.rescued) s.rescueWins += 1;
    if ((hand.cards || 0) >= 5 && Number(hand.total) === 21) s.fiveCard21 += 1;
  }
  return { ...state, spanish21: s };
}

/** Blackjack Switch: hands carry { won, push, doubled } for the two final hands. */
export function recordSwitchRound(state, { hands = [], dealerTotal = 0, hasSwitched = false } = {}) {
  const b = cloneBucket(state.blackjackswitch);
  b.played += 1;
  const wins = hands.filter((h) => h.won).length;
  const pushes = hands.filter((h) => h.push).length;
  const bothWin = hands.length >= 2 && wins === hands.length && pushes === 0;
  if (bothWin) {
    b.bothWins += 1;
    if (hasSwitched) {
      b.bothSwitchWins += 1;
      if (hands.some((h) => h.doubled)) b.bothSwitchDoubleWins += 1;
    }
  }
  // Dealer 22 pushes one hand, so the other hand has to win or push as well.
  if (Number(dealerTotal) === 22 && hands.length >= 2 && pushes >= 1 && wins + pushes === hands.length) {
    b.push22Wins += 1;
  }
  return { ...state, blackjackswitch: b };
}

/** Double Down Madness: one hand per round, re-doubled any number of times. */
export function recordDdmRound(
  state,
  { won = false, doublesUsed = 0, doubledAfterHit = false, doubledInRange = false } = {}
) {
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

const HARD_TOTALS = Array.from({ length: 18 }, (_, i) => i + 4);
const SOFT_TOTALS = Array.from({ length: 10 }, (_, i) => i + 12);

function keyList(entries) {
  return entries.map(([key, label, count = 0, target = 1]) => ({ key: String(key), label, count, target }));
}

function bestFor(state, id, unit) {
  const best = state.meta?.[id]?.best;
  if (!best) return { text: 'No finished run yet', won: false };
  if (best.won) return { text: `${best.units} ${unit} (fastest win)`, won: true, value: best.units };
  return { text: `${best.progress}/${best.total} progress`, won: false, value: best.progress };
}

export function getChallengeGroups(state) {
  const s = mergeState(state);
  const bjTotalsDone = countKeys(s.blackjack.hard, HARD_TOTALS) + countKeys(s.blackjack.soft, SOFT_TOTALS);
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

  const pogDone = [1, 2, 3, 4, 5].filter((t) => s.freebet.pog[t]).length;
  const twoToken = Math.min(15, s.freebet.twoTokenWins || 0);
  const freebetDone = pogDone + twoToken;

  const s21 = {
    ddAfterHit: Math.min(10, s.spanish21.ddAfterHit || 0),
    rescue: Math.min(10, s.spanish21.rescueWins || 0),
    fiveCard: Math.min(10, s.spanish21.fiveCard21 || 0),
  };

  const sw = {
    bothWins: Math.min(50, s.blackjackswitch.bothWins || 0),
    bothSwitch: Math.min(20, s.blackjackswitch.bothSwitchWins || 0),
    bothSwitchDouble: Math.min(15, s.blackjackswitch.bothSwitchDoubleWins || 0),
    push22: Math.min(10, s.blackjackswitch.push22Wins || 0),
  };

  const dd = {
    afterHit: Math.min(10, s.doubledownmadness.ddAfterHit || 0),
    twice: Math.min(10, s.doubledownmadness.ddTwice || 0),
    range: Math.min(10, s.doubledownmadness.ddRange || 0),
    thrice: Math.min(2, s.doubledownmadness.ddThrice || 0),
  };

  const crapsTotal = pointsDone
    + Math.min(25, s.crapsPoints.sevens)
    + Math.min(25, s.crapsPoints.elevens);

  const item = (base) => ({
    ...base,
    pct: pct(base.done, base.total),
    best: bestFor(s, base.id, base.unit),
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
          played: s.blackjack.played,
          done: bjTotalsDone,
          total: 28,
          keys: keyList([
            ...HARD_TOTALS.map((t) => [`hard-${t}`, `Hard ${t}`, s.blackjack.hard[t] ? 1 : 0, 1]),
            ...SOFT_TOTALS.map((t) => [`soft-${t}`, `Soft ${t}`, s.blackjack.soft[t] ? 1 : 0, 1]),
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
          played: s.blackjack.played,
          done: upDone,
          total: 130,
          keys: keyList(UP_CARDS.map((r) => [r, r, Math.min(10, s.blackjack.up[r] || 0), 10])),
        }),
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
            [1, '1 token', s.freebet.pog[1] ? 1 : 0, 1],
            [2, '2 tokens', s.freebet.pog[2] ? 1 : 0, 1],
            [3, '3 tokens', s.freebet.pog[3] ? 1 : 0, 1],
            [4, '4 tokens', s.freebet.pog[4] ? 1 : 0, 1],
            [5, '5 tokens', s.freebet.pog[5] ? 1 : 0, 1],
            ['2tok', '2+ tokens win', twoToken, 15],
          ]),
        }),
        item({
          id: 's21-dd-after-hit',
          gameKey: 'spanish21',
          accent: 'orange',
          bankrollUnits: 175,
          name: 'Double After Hit',
          detail: 'Win 10 Spanish 21 hands where you hit first and then doubled down.',
          unit: 'hands',
          played: s.spanish21.played,
          done: s21.ddAfterHit,
          total: 10,
          keys: keyList([['n', 'Hands won', s21.ddAfterHit, 10]]),
        }),
        item({
          id: 's21-rescue',
          gameKey: 'spanish21',
          accent: 'orange',
          bankrollUnits: 175,
          name: 'Rescue Mission',
          detail: 'Use Double Down Rescue and still win the hand 10 times.',
          unit: 'hands',
          played: s.spanish21.played,
          done: s21.rescue,
          total: 10,
          keys: keyList([['n', 'Hands won', s21.rescue, 10]]),
        }),
        item({
          id: 's21-five-card-21',
          gameKey: 'spanish21',
          accent: 'orange',
          bankrollUnits: 175,
          name: 'Five-Card 21',
          detail: 'Win 10 hands holding a 21 made of five or more cards.',
          unit: 'hands',
          played: s.spanish21.played,
          done: s21.fiveCard,
          total: 10,
          keys: keyList([['n', 'Hands won', s21.fiveCard, 10]]),
        }),
        item({
          id: 'switch-both-wins',
          gameKey: 'blackjackswitch',
          accent: 'tealDark',
          bankrollUnits: 200,
          name: 'Double Trouble',
          detail: 'Win both hands in the same round 50 times (pushes do not count).',
          unit: 'rounds',
          played: s.blackjackswitch.played,
          done: sw.bothWins,
          total: 50,
          keys: keyList([['n', 'Rounds', sw.bothWins, 50]]),
        }),
        item({
          id: 'switch-both-after-switch',
          gameKey: 'blackjackswitch',
          accent: 'tealDark',
          bankrollUnits: 200,
          name: 'Switched On',
          detail: 'Switch your second cards and win both hands 20 times.',
          unit: 'rounds',
          played: s.blackjackswitch.played,
          done: sw.bothSwitch,
          total: 20,
          keys: keyList([['n', 'Rounds', sw.bothSwitch, 20]]),
        }),
        item({
          id: 'switch-double-both',
          gameKey: 'blackjackswitch',
          accent: 'tealDark',
          bankrollUnits: 200,
          name: 'Switch & Double',
          detail: 'After a switch, double down on at least one hand and win both hands 15 times.',
          unit: 'rounds',
          played: s.blackjackswitch.played,
          done: sw.bothSwitchDouble,
          total: 15,
          keys: keyList([['n', 'Rounds', sw.bothSwitchDouble, 15]]),
        }),
        item({
          id: 'switch-push-22',
          gameKey: 'blackjackswitch',
          accent: 'tealDark',
          bankrollUnits: 200,
          name: 'Twenty-Two Hero',
          detail: 'Push one hand against dealer 22 and win or push the other 10 times.',
          unit: 'rounds',
          played: s.blackjackswitch.played,
          done: sw.push22,
          total: 10,
          keys: keyList([['n', 'Rounds', sw.push22, 10]]),
        }),
        item({
          id: 'ddm-dd-after-hit',
          gameKey: 'doubledownmadness',
          accent: 'slate',
          bankrollUnits: 200,
          name: 'Hit Then Double',
          detail: 'Win 10 Double Down Madness hands after hitting and then doubling.',
          unit: 'hands',
          played: s.doubledownmadness.played,
          done: dd.afterHit,
          total: 10,
          keys: keyList([['n', 'Hands won', dd.afterHit, 10]]),
        }),
        item({
          id: 'ddm-double-twice',
          gameKey: 'doubledownmadness',
          accent: 'slate',
          bankrollUnits: 200,
          name: 'Double Twice',
          detail: 'Win 10 hands where you doubled down at least twice.',
          unit: 'hands',
          played: s.doubledownmadness.played,
          done: dd.twice,
          total: 10,
          keys: keyList([['n', 'Hands won', dd.twice, 10]]),
        }),
        item({
          id: 'ddm-double-range',
          gameKey: 'doubledownmadness',
          accent: 'slate',
          bankrollUnits: 200,
          name: 'Sweet Spot',
          detail: 'Win 10 hands after doubling on hard 9-11 or soft 12-18.',
          unit: 'hands',
          played: s.doubledownmadness.played,
          done: dd.range,
          total: 10,
          keys: keyList([['n', 'Hands won', dd.range, 10]]),
        }),
        item({
          id: 'ddm-double-thrice',
          gameKey: 'doubledownmadness',
          accent: 'slate',
          bankrollUnits: 250,
          name: 'Triple Threat',
          detail: 'Win 2 hands where you doubled down three times.',
          unit: 'hands',
          played: s.doubledownmadness.played,
          done: dd.thrice,
          total: 2,
          keys: keyList([['n', 'Hands won', dd.thrice, 2]]),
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
          keys: keyList(ROULETTE_NUMBERS.map((n) => [n, n, s.roulette.numbers[n] ? 1 : 0, 1])),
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
          detail: 'Win with every total 1-9, both as a two-card and a three-card hand.',
          unit: 'hands',
          played: s.baccarat.played,
          done: baccaratDone,
          total: 18,
          keys: keyList([
            ...BACCARAT_TOTALS.map((t) => [`2-${t}`, `2-card ${t}`, s.baccarat.two[t] ? 1 : 0, 1]),
            ...BACCARAT_TOTALS.map((t) => [`3-${t}`, `3-card ${t}`, s.baccarat.three[t] ? 1 : 0, 1]),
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
          keys: keyList(SICBO_TOTALS.map((t) => [t, String(t), s.sicbo.totals[t] ? 1 : 0, 1])),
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
          bankrollUnits: 250,
          name: 'Catch Them All',
          detail: 'Catch every number 1-80 on a winning ticket of 6 spots or more.',
          unit: 'tickets',
          played: s.keno.played,
          done: kenoDone,
          total: 80,
          keys: keyList(Array.from({ length: 80 }, (_, i) => {
            const n = i + 1;
            return [n, String(n), s.keno.caught[n] ? 1 : 0, 1];
          })),
        }),
      ],
    },
    {
      game: 'Casino War',
      items: [
        item({
          id: 'war-ranks',
          gameKey: 'casinowar',
          accent: 'amber',
          bankrollUnits: 200,
          name: 'Rank Sweep',
          detail: 'Win a hand starting with every card from 3 to Ace.',
          unit: 'hands',
          played: s.casinowar.played,
          done: warDone,
          total: 12,
          keys: keyList(WAR_RANKS.map((r) => [r, r, s.casinowar.ranks[r] ? 1 : 0, 1])),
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
          keys: keyList(VP_RANKS.map((r) => [r, r, s.videopoker.ranks[r] ? 1 : 0, 1])),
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
          keys: keyList(UTH_STARTING_HANDS.map((k) => [k, k, s.uth.wins[k] ? 1 : 0, 1])),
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
              return [key, key, s.crapsCombos.combos[key] ? 1 : 0, 1];
            })
          ).flat()),
        }),
      ],
    },
  ];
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

// Manual reset keeps the best result but wipes the current progress for one game.
export function clearChallengeGameProgress(state, gameKey) {
  const empty = createEmptyChallengeState();
  const out = mergeState(state);
  for (const bucket of GAME_BUCKETS[gameKey] || []) out[bucket] = empty[bucket];
  return out;
}
