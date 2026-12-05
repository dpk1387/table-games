import type { ObjectiveType } from '../types';
import type { GameEvaluatorFn, GameEvaluatorResult } from './evaluatorEngine';

interface CardLike {
  rank?: string | number;
  suit?: string;
  hidden?: boolean;
  id?: string;
}

interface EvalHandLike {
  category?: number;
  name?: string;
  score?: number;
  tie?: number[];
  highVal?: number;
  isMiniRoyal?: boolean;
  isPairOfAces?: boolean;
  length?: number;
  suit?: string | null;
}

interface SideResultLike {
  win?: boolean;
  won?: boolean;
  outcome?: string;
  profit?: number;
  net?: number;
  returns?: number;
  mult?: number;
}

const ZERO_TICKS: Record<ObjectiveType, number> = { A: 0, B: 0, C: 0, D: 0 };

function emptyResult(overrides?: Partial<GameEvaluatorResult>): GameEvaluatorResult {
  return {
    ticksEarned: { ...ZERO_TICKS, ...(overrides?.ticksEarned ?? {}) },
    resetStreaks: overrides?.resetStreaks,
    logEvents: overrides?.logEvents,
    metadataUpdates: overrides?.metadataUpdates,
  };
}

function readInt(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  return fallback;
}

function readNum(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return fallback;
}

function getRoundNetProfit(outcome: Record<string, unknown>): number | null {
  if (typeof outcome.rawMainNet === 'number' || typeof outcome.rawSideNet === 'number') {
    const main =
      typeof outcome.rawMainNet === 'number' && Number.isFinite(outcome.rawMainNet)
        ? Math.round(outcome.rawMainNet)
        : 0;
    const side =
      typeof outcome.rawSideNet === 'number' && Number.isFinite(outcome.rawSideNet)
        ? Math.round(outcome.rawSideNet)
        : 0;
    return main + side;
  }
  if (typeof outcome.mainNet === 'number' || typeof outcome.sideNet === 'number') {
    const main =
      typeof outcome.mainNet === 'number' && Number.isFinite(outcome.mainNet)
        ? Math.round(outcome.mainNet)
        : 0;
    const side =
      typeof outcome.sideNet === 'number' && Number.isFinite(outcome.sideNet)
        ? Math.round(outcome.sideNet)
        : 0;
    return main + side;
  }
  if (typeof outcome.netWin === 'number' && Number.isFinite(outcome.netWin)) {
    return Math.round(outcome.netWin);
  }
  if (typeof outcome.netProfit === 'number' && Number.isFinite(outcome.netProfit)) {
    return Math.round(outcome.netProfit);
  }
  return null;
}

function hasRoundNetProfit(outcome: Record<string, unknown>): boolean {
  const net = getRoundNetProfit(outcome);
  return net === null ? true : net > 0;
}

function normalizeRank(rank: unknown): string {
  if (rank == null) return '';
  const s = String(rank).trim().toUpperCase();
  if (s === 'T') return '10';
  return s;
}

function rankChar(val: number): string {
  if (val === 14) return 'A';
  if (val === 13) return 'K';
  if (val === 12) return 'Q';
  if (val === 11) return 'J';
  if (val === 10) return 'T';
  return String(val);
}

function rankValue(rank: unknown): number {
  const r = normalizeRank(rank);
  if (r === 'A') return 14;
  if (r === 'K') return 13;
  if (r === 'Q') return 12;
  if (r === 'J') return 11;
  const n = Number(r);
  return Number.isFinite(n) ? n : 0;
}

function normalizeSuit(suit: unknown): string {
  if (suit == null) return '';
  const s = String(suit).trim().toLowerCase();
  if (s === 'spades' || s === 'spade' || s === '♠' || s === 's') return 's';
  if (s === 'hearts' || s === 'heart' || s === '♥' || s === 'h') return 'h';
  if (s === 'diamonds' || s === 'diamond' || s === '♦' || s === 'd') return 'd';
  if (s === 'clubs' || s === 'club' || s === '♣' || s === 'c') return 'c';
  return s;
}

function compareTieArrays(a: readonly number[] = [], b: readonly number[] = []): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av !== bv) return av > bv ? 1 : -1;
  }
  return 0;
}

// ============================================================================
// Shared Poker Evaluators (matching src/lib/casino/poker.js & crazy4poker.js & highcardflush.js)
// ============================================================================
interface Evaluated7Hand {
  category: number;
  name: string;
  score: number;
  tie: number[];
}

function evaluate5CardPoker(fiveCards: readonly CardLike[]): Evaluated7Hand {
  const vals = fiveCards.map((c) => rankValue(c.rank)).sort((a, b) => b - a);
  const suits = fiveCards.map((c) => normalizeSuit(c.suit));
  const isFlush = suits.length === 5 && suits.every((s) => s !== '' && s === suits[0]);

  let isStraight = false;
  let straightHigh = 0;
  if (vals.length === 5 && new Set(vals).size === 5) {
    if (vals[0] - vals[4] === 4) {
      isStraight = true;
      straightHigh = vals[0];
    } else if (
      vals[0] === 14 &&
      vals[1] === 5 &&
      vals[2] === 4 &&
      vals[3] === 3 &&
      vals[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  const counts = new Map<number, number>();
  for (const v of vals) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  const freq = Array.from(counts.entries())
    .map(([val, count]) => ({ val, count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      return {
        category: 9,
        name: 'Royal Flush',
        score: 9000000 + straightHigh,
        tie: [straightHigh],
      };
    }
    return {
      category: 8,
      name: 'Straight Flush',
      score: 8000000 + straightHigh,
      tie: [straightHigh],
    };
  }
  if (freq[0].count === 4) {
    return {
      category: 7,
      name: 'Four of a Kind',
      score: 7000000 + freq[0].val * 100 + (freq[1]?.val ?? 0),
      tie: [freq[0].val, freq[1]?.val ?? 0],
    };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    return {
      category: 6,
      name: 'Full House',
      score: 6000000 + freq[0].val * 100 + freq[1].val,
      tie: [freq[0].val, freq[1].val],
    };
  }
  if (isFlush) {
    const score =
      5000000 +
      vals[0] * 65536 +
      vals[1] * 4096 +
      vals[2] * 256 +
      vals[3] * 16 +
      vals[4];
    return { category: 5, name: 'Flush', score, tie: vals };
  }
  if (isStraight) {
    return {
      category: 4,
      name: 'Straight',
      score: 4000000 + straightHigh,
      tie: [straightHigh],
    };
  }
  if (freq[0].count === 3) {
    const kickers = [freq[1]?.val ?? 0, freq[2]?.val ?? 0];
    return {
      category: 3,
      name: 'Three of a Kind',
      score: 3000000 + freq[0].val * 4096 + kickers[0] * 16 + kickers[1],
      tie: [freq[0].val, ...kickers],
    };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const kicker = freq[2]?.val ?? 0;
    return {
      category: 2,
      name: 'Two Pair',
      score: 2000000 + freq[0].val * 4096 + freq[1].val * 16 + kicker,
      tie: [freq[0].val, freq[1].val, kicker],
    };
  }
  if (freq[0].count === 2) {
    const kickers = [freq[1]?.val ?? 0, freq[2]?.val ?? 0, freq[3]?.val ?? 0];
    return {
      category: 1,
      name: 'One Pair',
      score:
        1000000 +
        freq[0].val * 4096 +
        kickers[0] * 256 +
        kickers[1] * 16 +
        kickers[2],
      tie: [freq[0].val, ...kickers],
    };
  }
  const highScore =
    vals[0] * 65536 + vals[1] * 4096 + vals[2] * 256 + vals[3] * 16 + vals[4];
  return { category: 0, name: 'High Card', score: highScore, tie: vals };
}

function evaluate7CardPoker(cards: readonly CardLike[]): Evaluated7Hand {
  if (cards.length < 5) {
    return { category: 0, name: 'High Card', score: 0, tie: [] };
  }
  let best: Evaluated7Hand | null = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluate5CardPoker([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || ev.score > best.score) {
              best = ev;
            }
          }
        }
      }
    }
  }
  return best ?? { category: 0, name: 'High Card', score: 0, tie: [] };
}

function hydrate7Hand(
  explicit: EvalHandLike | undefined,
  cards: readonly CardLike[],
): Evaluated7Hand | null {
  if (explicit && typeof explicit.category === 'number') {
    return {
      category: explicit.category,
      name: explicit.name ?? '',
      score: readNum(explicit.score, 0),
      tie: Array.isArray(explicit.tie) ? explicit.tie.map(Number) : [],
    };
  }
  if (cards.length >= 5) {
    return evaluate7CardPoker(cards);
  }
  return null;
}

// ============================================================================
// 10. Ultimate Texas Hold’em (Clubs Wing)
// ============================================================================
export const ULTIMATETH_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 3500,
  B: 10,
  C: 28,
  D: 12,
};

const UTH_TRASH_HANDS = new Set<string>([
  // Exact Suited trash (10 hands)
  '83s',
  '82s',
  '73s',
  '72s',
  '63s',
  '62s',
  '52s',
  '43s',
  '42s',
  '32s',
  // Exact Offsuit trash (29 hands)
  'J3o',
  'J2o',
  'T5o',
  'T4o',
  'T3o',
  'T2o',
  '95o',
  '94o',
  '93o',
  '92o',
  '86o',
  '85o',
  '84o',
  '83o',
  '76o',
  '75o',
  '74o',
  '73o',
  '72o',
  '65o',
  '64o',
  '63o',
  '62o',
  '54o',
  '53o',
  '52o',
  '43o',
  '42o',
  '32o',
]);

function getUthHoleHandKey(cards: readonly CardLike[]): string | null {
  if (cards.length < 2) return null;
  const v1 = rankValue(cards[0]?.rank);
  const v2 = rankValue(cards[1]?.rank);
  const s1 = normalizeSuit(cards[0]?.suit);
  const s2 = normalizeSuit(cards[1]?.suit);
  if (v1 <= 0 || v2 <= 0) return null;
  const hi = Math.max(v1, v2);
  const lo = Math.min(v1, v2);
  if (hi === lo) return `${rankChar(hi)}${rankChar(lo)}`;
  const suited = s1 !== '' && s1 === s2;
  return `${rankChar(hi)}${rankChar(lo)}${suited ? 's' : 'o'}`;
}

export const ultimatethEvaluator: GameEvaluatorFn = (outcome) => {
  const pCards = (
    Array.isArray(outcome.pCards)
      ? outcome.pCards
      : Array.isArray(outcome.playerCards)
        ? outcome.playerCards
        : Array.isArray(outcome.playerHoleCards)
          ? outcome.playerHoleCards
          : []
  ) as CardLike[];

  const dCards = (
    Array.isArray(outcome.dCards)
      ? outcome.dCards
      : Array.isArray(outcome.dealerCards)
        ? outcome.dealerCards
        : Array.isArray(outcome.dealerHoleCards)
          ? outcome.dealerHoleCards
          : []
  ) as CardLike[];

  const commCards = (
    Array.isArray(outcome.commCards)
      ? outcome.commCards
      : Array.isArray(outcome.communityCards)
        ? outcome.communityCards
        : Array.isArray(outcome.board)
          ? outcome.board
          : []
  ) as CardLike[];

  const bets = (outcome.bets ?? {}) as Record<string, unknown>;
  const anteWager = readInt(bets.ante ?? outcome.anteWager ?? outcome.ante);
  const tripsWager = readInt(bets.trips ?? outcome.tripsWager ?? outcome.trips);
  const playWager = readInt(bets.play ?? outcome.playWager ?? outcome.play);

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isFold = Boolean(outcome.isFold ?? outcome.folded ?? summaryText === 'FOLDED');

  const pHand = hydrate7Hand(
    outcome.pHand as EvalHandLike | undefined,
    [...pCards, ...commCards],
  );
  const dHand = hydrate7Hand(
    outcome.dHand as EvalHandLike | undefined,
    [...dCards, ...commCards],
  );

  const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  const sideNet = readNum(outcome.rawSideNet ?? outcome.sideNet, NaN);

  const beatDealer =
    pHand && dHand && pHand.score > 0 && dHand.score > 0
      ? pHand.score > dHand.score
      : summaryText === 'WIN' ||
        outcome.won === true ||
        outcome.mainWon === true ||
        (Number.isFinite(mainNet) && mainNet > 0);

  const playerWonHand =
    !isFold &&
    summaryText !== 'LOSS' &&
    summaryText !== 'PUSH' &&
    Boolean(beatDealer);

  const raiseStreet = String(
    outcome.raiseStreet ??
      outcome.playStreet ??
      outcome.betStreet ??
      outcome.actionStreet ??
      outcome.stage ??
      '',
  ).toLowerCase();

  const playMultiplier =
    readNum(outcome.playMultiplier, 0) ||
    (anteWager > 0 && playWager > 0 ? playWager / anteWager : 0);

  const blindWager = readInt(bets.blind ?? outcome.blindWager ?? outcome.blind ?? anteWager);
  const dealerQualified =
    outcome.dealerQualifies === true || outcome.dealerQualified === true;
  const roundHasNetProfit = hasRoundNetProfit(outcome);

  // A [3500]: Win 3,500 profit on Ante, Play, and Blind bets (max +50/round, round net profit > 0)
  let ticksA = 0;
  if (!isFold && summaryText !== 'LOSS' && summaryText !== 'PUSH' && roundHasNetProfit) {
    if (Number.isFinite(mainNet)) {
      if (mainNet > 0) {
        ticksA = Math.min(50, Math.round(mainNet));
      }
    } else if (beatDealer) {
      const baseProfit = dealerQualified ? anteWager + blindWager + playWager : blindWager + playWager;
      ticksA = Math.min(50, Math.max(0, baseProfit));
    }
  }

  // B [10]: Make Flushes or better at showdown (Straight Flush or Royal Flush counts as 2)
  let ticksB = 0;
  const reachedShowdown = !isFold && (anteWager <= 0 || playWager > 0 || outcome.atShowdown === true);
  if (reachedShowdown && pHand) {
    if (pHand.category >= 8) {
      ticksB = 2;
    } else if (pHand.category >= 5) {
      ticksB = 1;
    }
  }

  // C [28]: Win Trips side-bet payouts
  let ticksC = 0;
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;
  const tripsExplicitFalse =
    outcome.tripsWon === false ||
    outcome.tripsWin === false ||
    outcome.sideWon === false ||
    sideResults.trips?.win === false ||
    sideResults.trips?.won === false;
  const tripsWinAmt = readNum(outcome.tripsWin, NaN);
  const tripsExplicitWin =
    outcome.tripsWon === true ||
    outcome.tripsWin === true ||
    sideResults.trips?.win === true ||
    sideResults.trips?.won === true ||
    (Number.isFinite(tripsWinAmt) && tripsWinAmt > 0);
  if (
    tripsExplicitWin ||
    (!tripsExplicitFalse &&
      tripsWager > 0 &&
      ((pHand !== null && pHand.category >= 3) ||
        (Number.isFinite(sideNet) && sideNet > 0)))
  ) {
    ticksC = 1;
  }

  // D [12]: Win hands with a 4x Pre-Flop raise using a bottom-30% trash hand
  const raised4xPreflop =
    !isFold &&
    (playMultiplier === 4 || (anteWager > 0 && playWager === anteWager * 4)) &&
    (raiseStreet === '' || raiseStreet === 'preflop');

  const holeKey =
    typeof outcome.startingHandKey === 'string'
      ? outcome.startingHandKey.replace(/10/g, 'T')
      : getUthHoleHandKey(pCards);

  const ticksD =
    playerWonHand && raised4xPreflop && holeKey !== null && UTH_TRASH_HANDS.has(holeKey)
      ? 1
      : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 11. Three Card Poker (Clubs Wing)
// ============================================================================
export const THREECARD_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2000,
  B: 8,
  C: 32,
  D: 15,
};

interface Evaluated3CPHand {
  category: number;
  name: string;
  score: number;
  highVal: number;
  tie: number[];
  isMiniRoyal: boolean;
}

function evaluate3CardHand(cards: readonly CardLike[]): Evaluated3CPHand {
  if (cards.length < 3) {
    return {
      category: 0,
      name: 'High Card',
      score: 0,
      highVal: 0,
      tie: [],
      isMiniRoyal: false,
    };
  }
  const three = cards.slice(0, 3);
  const vals = three.map((c) => rankValue(c.rank)).sort((a, b) => b - a);
  const s0 = normalizeSuit(three[0]?.suit);
  const isFlush =
    s0 !== '' &&
    s0 === normalizeSuit(three[1]?.suit) &&
    s0 === normalizeSuit(three[2]?.suit);
  const isThreeKind = vals[0] === vals[1] && vals[1] === vals[2];

  let isStraight = false;
  let straightHigh = 0;
  if (vals[0] - vals[1] === 1 && vals[1] - vals[2] === 1) {
    isStraight = true;
    straightHigh = vals[0];
  } else if (vals[0] === 14 && vals[1] === 3 && vals[2] === 2) {
    isStraight = true;
    straightHigh = 3;
  }

  const isMiniRoyal = isFlush && isStraight && straightHigh === 14;

  if (isFlush && isStraight) {
    return {
      category: 5,
      name: isMiniRoyal ? 'Mini Royal' : 'Straight Flush',
      score: 5000000 + straightHigh * 4096,
      highVal: straightHigh,
      tie: [straightHigh],
      isMiniRoyal,
    };
  }
  if (isThreeKind) {
    return {
      category: 4,
      name: 'Three of a Kind',
      score: 4000000 + vals[0] * 4096,
      highVal: vals[0],
      tie: [vals[0]],
      isMiniRoyal: false,
    };
  }
  if (isStraight) {
    return {
      category: 3,
      name: 'Straight',
      score: 3000000 + straightHigh * 4096,
      highVal: straightHigh,
      tie: [straightHigh],
      isMiniRoyal: false,
    };
  }
  if (isFlush) {
    return {
      category: 2,
      name: 'Flush',
      score: 2000000 + vals[0] * 4096 + vals[1] * 256 + vals[2] * 16,
      highVal: vals[0],
      tie: vals,
      isMiniRoyal: false,
    };
  }
  if (vals[0] === vals[1] || vals[1] === vals[2]) {
    const pairVal = vals[0] === vals[1] ? vals[0] : vals[1];
    const kicker = vals[0] === vals[1] ? vals[2] : vals[0];
    return {
      category: 1,
      name: 'Pair',
      score: 1000000 + pairVal * 4096 + kicker * 256,
      highVal: vals[0],
      tie: [pairVal, kicker],
      isMiniRoyal: false,
    };
  }
  return {
    category: 0,
    name: `${rankChar(vals[0])}-High`,
    score: vals[0] * 4096 + vals[1] * 256 + vals[2] * 16,
    highVal: vals[0],
    tie: vals,
    isMiniRoyal: false,
  };
}

function hydrate3CPHand(
  explicit: EvalHandLike | undefined,
  cards: readonly CardLike[],
): Evaluated3CPHand | null {
  if (explicit && typeof explicit.category === 'number') {
    const tie = Array.isArray(explicit.tie)
      ? explicit.tie.map(Number)
      : cards.length >= 3
        ? cards
            .slice(0, 3)
            .map((c) => rankValue(c.rank))
            .sort((a, b) => b - a)
        : [];
    const highVal =
      typeof explicit.highVal === 'number'
        ? explicit.highVal
        : tie[0] ?? 0;
    return {
      category: explicit.category,
      name: explicit.name ?? '',
      score: readNum(explicit.score, 0),
      highVal,
      tie,
      isMiniRoyal: Boolean(explicit.isMiniRoyal),
    };
  }
  if (cards.length >= 3) {
    return evaluate3CardHand(cards);
  }
  return null;
}

export const threecardEvaluator: GameEvaluatorFn = (outcome) => {
  const pCards = (
    Array.isArray(outcome.pCards)
      ? outcome.pCards
      : Array.isArray(outcome.playerCards)
        ? outcome.playerCards
        : []
  ) as CardLike[];
  const dCards = (
    Array.isArray(outcome.dCards)
      ? outcome.dCards
      : Array.isArray(outcome.dealerCards)
        ? outcome.dealerCards
        : []
  ) as CardLike[];

  const bets = (outcome.bets ?? {}) as Record<string, unknown>;
  const anteWager = readInt(bets.ante ?? outcome.anteWager ?? outcome.ante);
  const playWager = readInt(bets.play ?? outcome.playWager ?? outcome.play);
  const pairPlusWager = readInt(
    bets.pairPlus ?? outcome.pairPlusWager ?? outcome.pairPlus,
  );
  const sixCardWager = readInt(
    bets.sixCard ?? outcome.sixCardWager ?? outcome.sixCard,
  );

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isFold = Boolean(outcome.isFold ?? outcome.folded ?? summaryText === 'FOLDED');
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);

  const pHand = hydrate3CPHand(outcome.pHand as EvalHandLike | undefined, pCards);
  const dHand = hydrate3CPHand(outcome.dHand as EvalHandLike | undefined, dCards);

  const dealerQualifies =
    typeof outcome.dealerQualifies === 'boolean'
      ? outcome.dealerQualifies
      : dHand !== null
        ? dHand.category >= 1 || dHand.highVal >= (isRigged ? 13 : 12)
        : false;

  const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  const raised =
    !isFold &&
    (anteWager > 0 ? playWager > 0 || (bets.play === undefined && outcome.play === undefined) : true);

  const beatDealer =
    pHand && dHand && pHand.score > 0 && dHand.score > 0
      ? pHand.score > dHand.score
      : outcome.won === true ||
        outcome.mainWon === true ||
        summaryText === 'WIN' ||
        (Number.isFinite(mainNet) && mainNet > 0);

  const playerWonMain =
    !isFold &&
    raised &&
    summaryText !== 'LOSS' &&
    summaryText !== 'PUSH' &&
    Boolean(
      outcome.mainWon === true ||
        outcome.won === true ||
        summaryText === 'WIN' ||
        (Number.isFinite(mainNet) && mainNet > 0) ||
        (!dealerQualifies && outcome.won !== false) ||
        (dealerQualifies && beatDealer),
    );

  // A [2000]: Win 2,000 profit on main bet against a qualifying dealer (max +50/round, round net profit > 0)
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  let ticksA = 0;
  if (!isFold && raised && dealerQualifies && beatDealer && roundHasNetProfit) {
    const rawProfit = Number.isFinite(mainNet)
      ? Math.max(0, Math.round(mainNet))
      : Math.max(0, anteWager + playWager);
    ticksA = Math.min(50, rawProfit);
  }

  // B [8]: Win the main bet with Three of a Kind or better
  //        (Straight Flush or Mini Royal counts as 2)
  let ticksB = 0;
  if (playerWonMain && pHand && pHand.category >= 4) {
    ticksB = pHand.category === 5 || pHand.isMiniRoyal ? 2 : 1;
  }

  // C [32]: Win Pair Plus or 6 Card Bonus payouts
  let ticksC = 0;
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;

  const pairPlusExplicitFalse =
    outcome.pairPlusWin === false ||
    outcome.pairPlusWon === false ||
    outcome.sideWon === false ||
    sideResults.pairPlus?.win === false ||
    sideResults.pairPlus?.won === false;
  const pairPlusWin =
    outcome.pairPlusWin === true ||
    outcome.pairPlusWon === true ||
    sideResults.pairPlus?.win === true ||
    sideResults.pairPlus?.won === true ||
    (!pairPlusExplicitFalse && pairPlusWager > 0 && pHand !== null && pHand.category >= 1);
  if (pairPlusWin) {
    ticksC += 1;
  }

  const sixCardPool = [...pCards.slice(0, 3), ...dCards.slice(0, 3)];
  const sixCardEval = sixCardPool.length >= 6 ? evaluate7CardPoker(sixCardPool) : null;
  const sixCardExplicitFalse =
    outcome.sixCardWin === false ||
    outcome.sixCardWon === false ||
    outcome.sideWon === false ||
    sideResults.sixCard?.win === false ||
    sideResults.sixCard?.won === false;
  const sixCardWin =
    outcome.sixCardWin === true ||
    outcome.sixCardWon === true ||
    sideResults.sixCard?.win === true ||
    sideResults.sixCard?.won === true ||
    (!sixCardExplicitFalse && sixCardWager > 0 && sixCardEval !== null && sixCardEval.category >= 3);
  if (sixCardWin) {
    ticksC += 1;
  }

  // D [15]: Win hands after raising with Jack-high or worse
  const ticksD =
    playerWonMain &&
    pHand !== null &&
    pHand.category === 0 &&
    pHand.highVal > 0 &&
    pHand.highVal <= 11
      ? 1
      : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 12. Caribbean Stud Poker (Clubs Wing)
// ============================================================================
export const CARIBBEANSTUD_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 1100,
  B: 5,
  C: 8,
  D: 10,
};

export const caribbeanstudEvaluator: GameEvaluatorFn = (outcome) => {
  const pCards = (
    Array.isArray(outcome.pCards)
      ? outcome.pCards
      : Array.isArray(outcome.playerCards)
        ? outcome.playerCards
        : []
  ) as CardLike[];
  const dCards = (
    Array.isArray(outcome.dCards)
      ? outcome.dCards
      : Array.isArray(outcome.dealerCards)
        ? outcome.dealerCards
        : []
  ) as CardLike[];

  const bets = (outcome.bets ?? {}) as Record<string, unknown>;
  const anteWager = readInt(bets.ante ?? outcome.anteWager ?? outcome.ante);
  const raiseWager = readInt(bets.raise ?? outcome.raiseWager ?? outcome.raise);

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isFold = Boolean(outcome.isFold ?? outcome.folded ?? summaryText === 'FOLDED');
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);
  const isAdvantage = Boolean(outcome.isAdvantage ?? outcome.isAdvantageMode);

  const pHand = hydrate7Hand(outcome.pHand as EvalHandLike | undefined, pCards);
  const dHand = hydrate7Hand(outcome.dHand as EvalHandLike | undefined, dCards);

  const dealerQualifies =
    typeof outcome.dealerQualifies === 'boolean'
      ? outcome.dealerQualifies
      : dHand !== null
        ? isRigged
          ? dHand.category >= 1
          : dHand.category >= 1 ||
            (isAdvantage
              ? (dHand.tie[0] ?? 0) >= 14
              : compareTieArrays(dHand.tie, [14, 13]) >= 0)
        : false;

  const beatDealer =
    pHand && dHand && pHand.score > 0 && dHand.score > 0
      ? pHand.score > dHand.score
      : summaryText !== 'LOSS' &&
        summaryText !== 'PUSH' &&
        summaryText !== 'ANTE LOST' &&
        outcome.won !== false &&
        outcome.mainWon !== false &&
        (outcome.won === true ||
          outcome.mainWon === true ||
          summaryText === 'WIN');

  const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  const playerWonMain =
    !isFold &&
    summaryText !== 'LOSS' &&
    summaryText !== 'PUSH' &&
    summaryText !== 'ANTE LOST' &&
    outcome.won !== false &&
    outcome.mainWon !== false &&
    Boolean(
      outcome.won === true ||
        outcome.mainWon === true ||
        summaryText === 'WIN' ||
        (Number.isFinite(mainNet) && mainNet > 0) ||
        (!dealerQualifies && !isRigged) ||
        (dealerQualifies && beatDealer),
    );

  // A [1100]: Win 1,100 profit on main bet against a qualifying dealer with Two Pair or worse (max +50/round, round net profit > 0)
  const isTwoPairOrWorse = pHand !== null && pHand.category <= 2;
  const roundHasNetProfit = hasRoundNetProfit(outcome);

  let ticksA = 0;
  if (!isFold && dealerQualifies && beatDealer && isTwoPairOrWorse && roundHasNetProfit) {
    const rawProfit = Number.isFinite(mainNet)
      ? Math.max(0, Math.round(mainNet))
      : Math.max(0, anteWager + raiseWager);
    ticksA = Math.min(50, rawProfit);
  }

  // B [5]: Beat the dealer when both hands are Two Pair or better
  const ticksB =
    !isFold &&
    beatDealer &&
    pHand !== null &&
    dHand !== null &&
    pHand.category >= 2 &&
    dHand.category >= 2
      ? 1
      : 0;

  // C [8]: Beat a qualifying dealer with Three of a Kind or better
  const ticksC =
    !isFold && dealerQualifies && beatDealer && pHand !== null && pHand.category >= 3
      ? 1
      : 0;

  // D [10]: Win hands after a 2x raise with Jack-high or worse
  const did2xRaise =
    !isFold &&
    (outcome.raised2x === true ||
      readNum(outcome.raiseMultiplier, 0) >= 2 ||
      (anteWager > 0 ? raiseWager >= anteWager * 2 : raiseWager > 0));

  const isJackHighOrWorse =
    pHand !== null &&
    pHand.category === 0 &&
    (pHand.tie[0] ?? 0) > 0 &&
    (pHand.tie[0] ?? 0) <= 11;

  const ticksD = playerWonMain && did2xRaise && isJackHighOrWorse ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 13. Crazy 4 Poker (Clubs Wing)
// ============================================================================
export const CRAZY4POKER_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2000,
  B: 8,
  C: 30,
  D: 14,
};

const C4_CAT = {
  HIGH: 0,
  PAIR: 1,
  TWO_PAIR: 2,
  TRIPS: 3,
  STRAIGHT: 4,
  FLUSH: 5,
  STRAIGHT_FLUSH: 6,
  QUADS: 7,
} as const;

interface Evaluated4CardHand {
  category: number;
  name: string;
  score: number;
  tie: number[];
  isPairOfAces: boolean;
}

function evaluate4CardCombo(cards: readonly CardLike[]): Evaluated4CardHand {
  const sorted = cards
    .map((c) => ({ rankVal: rankValue(c.rank), suit: normalizeSuit(c.suit) }))
    .sort((a, b) => b.rankVal - a.rankVal);
  const vals = sorted.map((c) => c.rankVal);
  const isFlush =
    sorted.length === 4 && sorted[0].suit !== '' && sorted.every((c) => c.suit === sorted[0].suit);
  const distinct = new Set(vals).size === 4;

  let straightHigh = 0;
  if (distinct && vals[0] - vals[3] === 3) {
    straightHigh = vals[0];
  } else if (
    vals[0] === 14 &&
    vals[1] === 4 &&
    vals[2] === 3 &&
    vals[3] === 2
  ) {
    straightHigh = 4;
  }

  const counts = new Map<number, number>();
  for (const v of vals) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  const freq = Array.from(counts.entries())
    .map(([val, count]) => ({ val, count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  let category: number = C4_CAT.HIGH;
  let tie = vals;
  if (isFlush && straightHigh) {
    category = C4_CAT.STRAIGHT_FLUSH;
    tie = [straightHigh];
  } else if (freq[0].count === 4) {
    category = C4_CAT.QUADS;
    tie = [freq[0].val];
  } else if (freq[0].count === 3) {
    category = C4_CAT.TRIPS;
    tie = [freq[0].val, freq[1]?.val ?? 0];
  } else if (isFlush) {
    category = C4_CAT.FLUSH;
    tie = vals;
  } else if (straightHigh) {
    category = C4_CAT.STRAIGHT;
    tie = [straightHigh];
  } else if (freq[0].count === 2 && freq[1]?.count === 2) {
    category = C4_CAT.TWO_PAIR;
    tie = [freq[0].val, freq[1].val];
  } else if (freq[0].count === 2) {
    category = C4_CAT.PAIR;
    tie = [freq[0].val, ...vals.filter((v) => v !== freq[0].val)];
  }

  return {
    category,
    name: '',
    score: category * 1e6 + tie.reduce((acc, v) => acc * 15 + v, 0),
    tie,
    isPairOfAces: category === C4_CAT.PAIR && freq[0].val === 14,
  };
}

function evaluateBest4CardHand(cards: readonly CardLike[]): Evaluated4CardHand | null {
  if (cards.length < 4) return null;
  const pool = cards.slice(0, 5);
  if (pool.length === 4) return evaluate4CardCombo(pool);
  let best: Evaluated4CardHand | null = null;
  for (let skip = 0; skip < pool.length; skip++) {
    const four = pool.filter((_, idx) => idx !== skip);
    const ev = evaluate4CardCombo(four);
    if (!best || ev.score > best.score) {
      best = ev;
    }
  }
  return best;
}

function hydrate4CardHand(
  explicit: EvalHandLike | undefined,
  cards: readonly CardLike[],
): Evaluated4CardHand | null {
  if (explicit && typeof explicit.category === 'number') {
    const tie = Array.isArray(explicit.tie) ? explicit.tie.map(Number) : [];
    return {
      category: explicit.category,
      name: explicit.name ?? '',
      score: readNum(explicit.score, 0),
      tie,
      isPairOfAces: Boolean(
        explicit.isPairOfAces ?? (explicit.category === C4_CAT.PAIR && tie[0] === 14),
      ),
    };
  }
  return evaluateBest4CardHand(cards);
}

export const crazy4pokerEvaluator: GameEvaluatorFn = (outcome) => {
  const pCards = (
    Array.isArray(outcome.pCards)
      ? outcome.pCards
      : Array.isArray(outcome.playerCards)
        ? outcome.playerCards
        : []
  ) as CardLike[];
  const dCards = (
    Array.isArray(outcome.dCards)
      ? outcome.dCards
      : Array.isArray(outcome.dealerCards)
        ? outcome.dealerCards
        : []
  ) as CardLike[];

  const bets = (outcome.bets ?? {}) as Record<string, unknown>;
  const anteWager = readInt(bets.ante ?? outcome.anteWager ?? outcome.ante);
  const playWager = readInt(bets.play ?? outcome.playWager ?? outcome.play);
  const queensUpWager = readInt(
    bets.queensUp ?? outcome.queensUpWager ?? outcome.queensUp,
  );
  const diamondzWager = readInt(
    bets.diamondz ?? outcome.diamondzWager ?? outcome.diamondz,
  );

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isFold = Boolean(outcome.isFold ?? outcome.folded ?? summaryText === 'FOLDED');
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);

  const pHand = hydrate4CardHand(outcome.pHand as EvalHandLike | undefined, pCards);
  const dHand = hydrate4CardHand(outcome.dHand as EvalHandLike | undefined, dCards);

  const dealerQualifies =
    typeof outcome.dealerQualifies === 'boolean'
      ? outcome.dealerQualifies
      : dHand !== null
        ? dHand.category >= C4_CAT.PAIR || (dHand.tie[0] ?? 0) >= (isRigged ? 14 : 13)
        : false;

  const beatDealer =
    pHand && dHand && pHand.score > 0 && dHand.score > 0
      ? pHand.score > dHand.score
      : false;

  const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  const playerWonMain =
    !isFold &&
    summaryText !== 'LOSS' &&
    summaryText !== 'PUSH' &&
    summaryText !== 'NO QUALIFY · PUSH' &&
    summaryText !== 'ANTE LOST' &&
    outcome.won !== false &&
    outcome.mainWon !== false &&
    Boolean(
      outcome.won === true ||
        outcome.mainWon === true ||
        summaryText === 'WIN' ||
        (Number.isFinite(mainNet) && mainNet > 0) ||
        !dealerQualifies ||
        beatDealer,
    );

  const playMult =
    readNum(outcome.playMultiplier, 0) ||
    (anteWager > 0 && playWager > 0 ? playWager / anteWager : 0);

  // A [2000]: Win 2,000 profit on the Play bet (max +50/round, round net profit > 0)
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const explicitPlayNet = readNum(outcome.playNet ?? outcome.playProfit, NaN);
  let ticksA = 0;
  if (!isFold && roundHasNetProfit) {
    if (Number.isFinite(explicitPlayNet)) {
      ticksA = explicitPlayNet > 0 ? Math.min(50, Math.round(explicitPlayNet)) : 0;
    } else if (
      summaryText !== 'LOSS' &&
      summaryText !== 'PUSH' &&
      summaryText !== 'NO QUALIFY · PUSH' &&
      summaryText !== 'ANTE LOST' &&
      (!dealerQualifies || beatDealer || playerWonMain)
    ) {
      ticksA = Math.min(50, Math.max(0, playWager));
    }
  }

  // B [8]: Win hands with a 3x Play raise and a Flush or better
  const isFlushOrBetter = pHand !== null && pHand.category >= C4_CAT.FLUSH;

  const ticksB = playerWonMain && playMult === 3 && isFlushOrBetter ? 1 : 0;

  // C [30]: Win Queens Up or DiamondZ payouts
  let ticksC = 0;
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;

  const queensUpExplicitFalse =
    outcome.queensUpWin === false ||
    outcome.queensUpWon === false ||
    outcome.sideWon === false ||
    sideResults.queensUp?.win === false ||
    sideResults.queensUp?.won === false;
  const queensUpPaid =
    outcome.queensUpWin === true ||
    outcome.queensUpWon === true ||
    sideResults.queensUp?.win === true ||
    sideResults.queensUp?.won === true ||
    (!queensUpExplicitFalse &&
      queensUpWager > 0 &&
      pHand !== null &&
      (pHand.category >= C4_CAT.TWO_PAIR ||
        (pHand.category === C4_CAT.PAIR && (pHand.tie[0] ?? 0) >= 12)));
  if (queensUpPaid) {
    ticksC += 1;
  }

  const tenPool = [...pCards.slice(0, 5), ...dCards.slice(0, 5)];
  const diamondCount =
    typeof outcome.diamondCount === 'number'
      ? Math.trunc(outcome.diamondCount)
      : tenPool.filter((c) => normalizeSuit(c?.suit) === 'd').length;

  const diamondzExplicitFalse =
    outcome.diamondzWin === false ||
    outcome.diamondzWon === false ||
    outcome.sideWon === false ||
    sideResults.diamondz?.win === false ||
    sideResults.diamondz?.won === false;
  const diamondzPaid =
    outcome.diamondzWin === true ||
    outcome.diamondzWon === true ||
    sideResults.diamondz?.win === true ||
    sideResults.diamondz?.won === true ||
    String(sideResults.diamondz?.outcome ?? '').toLowerCase() === 'win' ||
    (!diamondzExplicitFalse && diamondzWager > 0 && diamondCount >= 4);
  if (diamondzPaid) {
    ticksC += 1;
  }

  // D [14]: Win hands after a 1x Play raise with Queen-high or worse
  const isQueenHighOrWorse =
    pHand !== null &&
    pHand.category === C4_CAT.HIGH &&
    (pHand.tie[0] ?? 0) > 0 &&
    (pHand.tie[0] ?? 0) <= 12;

  const ticksD = playerWonMain && playMult === 1 && isQueenHighOrWorse ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 14. Casino Hold'em (Clubs Wing)
// ============================================================================
export const CASINOHOLDEM_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2500,
  B: 10,
  C: 20,
  D: 12,
};

const CH_STRAIGHT_WINDOWS: ReadonlyArray<readonly number[]> = [
  [14, 13, 12, 11, 10],
  [13, 12, 11, 10, 9],
  [12, 11, 10, 9, 8],
  [11, 10, 9, 8, 7],
  [10, 9, 8, 7, 6],
  [9, 8, 7, 6, 5],
  [8, 7, 6, 5, 4],
  [7, 6, 5, 4, 3],
  [6, 5, 4, 3, 2],
  [14, 5, 4, 3, 2],
];

function isFlopHighCardNoFrontdoorDraw(
  playerCards: readonly CardLike[],
  flopCards: readonly CardLike[],
): boolean {
  if (playerCards.length < 2 || flopCards.length < 3) return false;
  const five = [...playerCards.slice(0, 2), ...flopCards.slice(0, 3)];
  const flopEval = evaluate5CardPoker(five);
  // Must still be High Card (no pair, trips, straight, flush, etc. on the flop)
  if (flopEval.category !== 0) return false;

  // Must NOT flop 4 to a flush
  const suitCounts = new Map<string, number>();
  for (const c of five) {
    const s = normalizeSuit(c?.suit);
    if (!s) continue;
    suitCounts.set(s, (suitCounts.get(s) ?? 0) + 1);
  }
  for (const count of suitCounts.values()) {
    if (count >= 4) return false;
  }

  // Must NOT flop 4 to a straight (OESD, gutshot, or wheel draw)
  const rankSet = new Set(five.map((c) => rankValue(c?.rank)).filter((v) => v > 0));
  for (const window of CH_STRAIGHT_WINDOWS) {
    let matches = 0;
    for (const r of window) {
      if (rankSet.has(r)) matches += 1;
    }
    if (matches >= 4) return false;
  }

  return true;
}

export const casinoholdemEvaluator: GameEvaluatorFn = (outcome) => {
  const pCards = (
    Array.isArray(outcome.pCards)
      ? outcome.pCards
      : Array.isArray(outcome.playerCards)
        ? outcome.playerCards
        : []
  ) as CardLike[];
  const dCards = (
    Array.isArray(outcome.dCards)
      ? outcome.dCards
      : Array.isArray(outcome.dealerCards)
        ? outcome.dealerCards
        : []
  ) as CardLike[];
  const commCards = (
    Array.isArray(outcome.commCards)
      ? outcome.commCards
      : Array.isArray(outcome.communityCards)
        ? outcome.communityCards
        : Array.isArray(outcome.board)
          ? outcome.board
          : []
  ) as CardLike[];
  const flopCards = (
    Array.isArray(outcome.flopCards) && outcome.flopCards.length >= 3
      ? outcome.flopCards
      : commCards.slice(0, 3)
  ) as CardLike[];

  const bets = (outcome.bets ?? {}) as Record<string, unknown>;
  const anteWager = readInt(bets.ante ?? outcome.anteWager ?? outcome.ante);
  const callWager = readInt(bets.call ?? outcome.callWager ?? outcome.call);
  const aaWager = readInt(bets.aa ?? outcome.aaWager ?? outcome.aaBonus ?? outcome.aa);

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isFold = Boolean(outcome.isFold ?? outcome.folded ?? summaryText === 'FOLDED');

  const pHand = hydrate7Hand(
    outcome.pHand as EvalHandLike | undefined,
    [...pCards, ...commCards],
  );
  const dHand = hydrate7Hand(
    outcome.dHand as EvalHandLike | undefined,
    [...dCards, ...commCards],
  );

  const isAdvantage = Boolean(outcome.isAdvantage ?? outcome.isAdvantageMode);
  const isUnfair = Boolean(outcome.isUnfair ?? outcome.isUnfairMode);
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);
  const minQualifyRank = isAdvantage ? 0 : isRigged ? 11 : isUnfair ? 8 : 4;
  const dealerQualifies =
    typeof outcome.dealerQualifies === 'boolean'
      ? outcome.dealerQualifies
      : isAdvantage
        ? true
        : dHand !== null
          ? dHand.category >= 2 || (dHand.category === 1 && (dHand.tie[0] ?? 0) >= minQualifyRank)
          : false;

  const beatDealer =
    pHand && dHand && pHand.score > 0 && dHand.score > 0
      ? pHand.score > dHand.score
      : summaryText === 'WIN' || outcome.won === true || outcome.mainWon === true;

  const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  const playerWonMain =
    !isFold &&
    summaryText !== 'LOSS' &&
    summaryText !== 'PUSH' &&
    outcome.won !== false &&
    outcome.mainWon !== false &&
    Boolean(
      outcome.mainWon === true ||
        outcome.won === true ||
        summaryText === 'WIN' ||
        (Number.isFinite(mainNet) && mainNet > 0) ||
        !dealerQualifies ||
        beatDealer,
    );

  // A [2500]: Win 2,500 profit on the Play (Call) bet (max +50/round, round net profit > 0)
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const explicitCallNet = readNum(outcome.callNet ?? outcome.callProfit, NaN);
  let ticksA = 0;
  if (!isFold && roundHasNetProfit) {
    if (Number.isFinite(explicitCallNet)) {
      if (explicitCallNet > 0) {
        ticksA = Math.min(50, Math.round(explicitCallNet));
      }
    } else if (
      summaryText !== 'LOSS' &&
      summaryText !== 'PUSH' &&
      dealerQualifies &&
      beatDealer
    ) {
      const derivedCall = callWager > 0 ? callWager : anteWager * (isRigged ? 3 : 2);
      ticksA = Math.min(50, Math.max(0, derivedCall));
    }
  }

  // B [10]: Win 10 hands with a Flush or better
  const ticksB =
    playerWonMain && pHand !== null && pHand.category >= 5 ? 1 : 0;

  // C [20]: Win the AA Bonus 20 times (settled on the flop even if folded)
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;
  const aaHand = outcome.aaHand as { mult?: number; category?: number; tie?: number[] } | undefined;
  const aaFlopPool = [...pCards.slice(0, 2), ...flopCards.slice(0, 3)];
  const aaFlopEval = aaFlopPool.length === 5 ? evaluate5CardPoker(aaFlopPool) : null;
  const aaFromCards =
    aaFlopEval !== null &&
    (aaFlopEval.category >= 2 || (aaFlopEval.category === 1 && (aaFlopEval.tie[0] ?? 0) === 14));
  const aaExplicitFalse =
    outcome.aaWon === false ||
    outcome.aaWin === false ||
    outcome.sideWon === false ||
    sideResults.aa?.win === false ||
    sideResults.aa?.won === false;
  const aaPaid =
    outcome.aaWon === true ||
    outcome.aaWin === true ||
    sideResults.aa?.win === true ||
    sideResults.aa?.won === true ||
    (!aaExplicitFalse &&
      aaWager > 0 &&
      ((aaHand !== undefined && readNum(aaHand.mult, 0) > 0) ||
        aaFromCards ||
        readNum(outcome.rawSideNet ?? outcome.sideNet, 0) > 0));
  const ticksC = aaPaid ? 1 : 0;

  // D [12]: Win 12 hands after calling with no pair and no frontdoor draw on the flop
  const ticksD =
    playerWonMain &&
    pCards.length >= 2 &&
    flopCards.length >= 3 &&
    isFlopHighCardNoFrontdoorDraw(pCards, flopCards)
      ? 1
      : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 15. Mississippi Stud (Clubs Wing)
// ============================================================================
export const MISSISSIPPISTUD_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2000,
  B: 8,
  C: 28,
  D: 8,
};

function getMsCardPoint(rank: unknown): number {
  const v = rankValue(rank);
  if (v >= 11) return 2; // J, Q, K, A
  if (v >= 6) return 1; // 6–10
  return 0; // 2–5
}

export const mississippistudEvaluator: GameEvaluatorFn = (outcome) => {
  const pCards = (
    Array.isArray(outcome.pCards)
      ? outcome.pCards
      : Array.isArray(outcome.playerCards)
        ? outcome.playerCards
        : []
  ) as CardLike[];
  const commCards = (
    Array.isArray(outcome.commCards)
      ? outcome.commCards
      : Array.isArray(outcome.communityCards)
        ? outcome.communityCards
        : Array.isArray(outcome.board)
          ? outcome.board
          : []
  ) as CardLike[];

  const bets = (outcome.bets ?? {}) as Record<string, unknown>;
  const anteWager = readInt(bets.ante ?? outcome.anteWager ?? outcome.ante);
  const street3Wager = readInt(bets.street3 ?? outcome.street3Wager ?? outcome.street3);
  const street4Wager = readInt(bets.street4 ?? outcome.street4Wager ?? outcome.street4);
  const street5Wager = readInt(bets.street5 ?? outcome.street5Wager ?? outcome.street5);
  const bonus3Wager = readInt(
    bets.bonus3 ?? outcome.bonus3Wager ?? outcome.bonus3 ?? outcome.bonus3Bet,
  );

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isFold = Boolean(
    outcome.isFold ??
      outcome.folded ??
      outcome.foldStreet ??
      summaryText.startsWith('FOLD'),
  );
  const isAdvantage = Boolean(outcome.isAdvantage ?? outcome.isAdvantageMode);
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);

  const all5 = [...pCards, ...commCards];
  const best5 = all5.length >= 5 ? evaluate7CardPoker(all5) : null;
  const handEval = outcome.handEval as
    | { win?: boolean; push?: boolean; mult?: number; category?: number }
    | undefined;

  const minPairRank = isRigged ? 12 : isAdvantage ? 10 : 11;
  const isPayingCategory =
    best5 !== null
      ? best5.category >= 2 || (best5.category === 1 && (best5.tie[0] ?? 0) >= minPairRank)
      : false;

  const isPayingHand =
    !isFold &&
    (typeof handEval?.win === 'boolean'
      ? handEval.win
      : best5 !== null
        ? isPayingCategory
        : Boolean(
            outcome.won === true ||
              outcome.mainWon === true ||
              summaryText.startsWith('WIN'),
          ));

  // A [2000]: Win 2,000 profit after raising 3x on at least 1 street (max +50/round, round net profit > 0)
  const raised3xAnyStreet = Boolean(
    outcome.maxRaise === true ||
      outcome.raised3xAnyStreet === true ||
      outcome.raised3xAllStreets === true ||
      outcome.raised3xStreet3 === true ||
      readNum(outcome.street3Mult, 0) === 3 ||
      readNum(outcome.street4Mult, 0) === 3 ||
      readNum(outcome.street5Mult, 0) === 3 ||
      (anteWager > 0 &&
        (street3Wager === anteWager * 3 ||
          street4Wager === anteWager * 3 ||
          street5Wager === anteWager * 3)),
  );
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const mainNetMs = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  let ticksA = 0;
  if (isPayingHand && raised3xAnyStreet && roundHasNetProfit) {
    const rawProfit = Number.isFinite(mainNetMs)
      ? Math.max(0, Math.round(mainNetMs))
      : Math.max(0, anteWager + street3Wager + street4Wager + street5Wager);
    ticksA = Math.min(50, rawProfit);
  }

  // B [8]: Win 8 hands raising 3x on all three streets and finishing Two Pair or better
  const raised3xAllStreets =
    outcome.maxRaise === true ||
    outcome.raised3xAllStreets === true ||
    (anteWager > 0 &&
      street3Wager === anteWager * 3 &&
      street4Wager === anteWager * 3 &&
      street5Wager === anteWager * 3);
  const isTwoPairOrBetter =
    best5 !== null
      ? best5.category >= 2
      : (handEval?.category ?? 0) >= 2 || (handEval?.mult ?? 0) >= 2;
  const ticksB = isPayingHand && raised3xAllStreets && isTwoPairOrBetter ? 1 : 0;

  // C [28]: Win 28 3 Card Bonus payouts
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;
  const bonusEval = outcome.bonusEval as { win?: boolean } | undefined;
  const commBonusWin = commCards.length >= 3 ? evaluate3CardHand(commCards).category >= 1 : false;

  let ticksC = 0;
  if (
    outcome.bonusWin === true ||
    outcome.bonus3Win === true ||
    bonusEval?.win === true ||
    sideResults.bonus3?.win === true ||
    sideResults.bonus3?.won === true ||
    (bonus3Wager > 0 &&
      outcome.bonusWin !== false &&
      bonusEval?.win !== false &&
      commBonusWin)
  ) {
    ticksC = 1;
  }

  // D [8]: Win 8 hands by raising 3x on 3rd Street with a 1-point-or-less unpaired, unsuited hand
  const raised3xStreet3 =
    outcome.raised3xStreet3 === true ||
    readNum(outcome.street3Mult, 0) === 3 ||
    (anteWager > 0 && street3Wager === anteWager * 3) ||
    raised3xAllStreets;

  let isLowTrashStartingHand = false;
  if (pCards.length >= 2) {
    const r1 = rankValue(pCards[0]?.rank);
    const r2 = rankValue(pCards[1]?.rank);
    const s1 = normalizeSuit(pCards[0]?.suit);
    const s2 = normalizeSuit(pCards[1]?.suit);
    const totalPts = getMsCardPoint(pCards[0]?.rank) + getMsCardPoint(pCards[1]?.rank);
    const unpaired = r1 > 0 && r2 > 0 && r1 !== r2;
    const unsuited = s1 !== '' && s2 !== '' && s1 !== s2;
    isLowTrashStartingHand = unpaired && unsuited && totalPts <= 1;
  }

  const ticksD = isPayingHand && raised3xStreet3 && isLowTrashStartingHand ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

export const CLUBS_WING_OBJECTIVE_TARGETS: Readonly<
  Record<string, Record<ObjectiveType, number>>
> = {
  ultimateth: ULTIMATETH_OBJECTIVE_TARGETS,
  threecard: THREECARD_OBJECTIVE_TARGETS,
  caribbeanstud: CARIBBEANSTUD_OBJECTIVE_TARGETS,
  crazy4poker: CRAZY4POKER_OBJECTIVE_TARGETS,
  casinoholdem: CASINOHOLDEM_OBJECTIVE_TARGETS,
  mississippistud: MISSISSIPPISTUD_OBJECTIVE_TARGETS,
};

export const CLUBS_WING_EVALUATORS: Readonly<Record<string, GameEvaluatorFn>> = {
  ultimateth: ultimatethEvaluator,
  threecard: threecardEvaluator,
  caribbeanstud: caribbeanstudEvaluator,
  crazy4poker: crazy4pokerEvaluator,
  casinoholdem: casinoholdemEvaluator,
  mississippistud: mississippistudEvaluator,
};
