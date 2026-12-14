import type { ObjectiveType } from '../types';
import type { GameEvaluatorFn, GameEvaluatorResult } from './evaluatorEngine';

interface CardLike {
  rank?: string | number;
  suit?: string;
  hidden?: boolean;
  isJoker?: boolean;
  id?: string;
}

interface SideResultLike {
  win?: boolean;
  won?: boolean;
  outcome?: string;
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

function rankValue(rank: unknown): number {
  const r = normalizeRank(rank);
  if (r === 'JOKER') return 14;
  if (r === 'A') return 14;
  if (r === 'K') return 13;
  if (r === 'Q') return 12;
  if (r === 'J') return 11;
  const n = Number(r);
  return Number.isFinite(n) ? n : 0;
}

function rankValueNoJokerAsAce(rank: unknown): number {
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
  if (s === 'joker' || s === 'j') return 'j';
  return s;
}

function isJokerCard(card: CardLike | undefined): boolean {
  if (!card) return false;
  return Boolean(card.isJoker || normalizeRank(card.rank) === 'JOKER');
}

// ============================================================================
// Shared 3-Card & 5/7-Card Poker Helpers
// ============================================================================
interface EvaluatedPoker5 {
  category: number;
  score: number;
  tie: number[];
}

function evaluate5CardPoker(fiveCards: readonly CardLike[]): EvaluatedPoker5 {
  const vals = fiveCards.map((c) => rankValueNoJokerAsAce(c.rank)).sort((a, b) => b - a);
  const suits = fiveCards.map((c) => normalizeSuit(c.suit));
  const isFlush = suits.length === 5 && suits.every((s) => s !== '' && s !== 'j' && s === suits[0]);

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
    return {
      category: straightHigh === 14 ? 9 : 8,
      score: (straightHigh === 14 ? 9000000 : 8000000) + straightHigh,
      tie: [straightHigh],
    };
  }
  if (freq[0].count === 4) {
    return {
      category: 7,
      score: 7000000 + freq[0].val * 100 + (freq[1]?.val ?? 0),
      tie: [freq[0].val, freq[1]?.val ?? 0],
    };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    return {
      category: 6,
      score: 6000000 + freq[0].val * 100 + freq[1].val,
      tie: [freq[0].val, freq[1].val],
    };
  }
  if (isFlush) {
    return {
      category: 5,
      score:
        5000000 +
        vals[0] * 65536 +
        vals[1] * 4096 +
        vals[2] * 256 +
        vals[3] * 16 +
        vals[4],
      tie: vals,
    };
  }
  if (isStraight) {
    return { category: 4, score: 4000000 + straightHigh, tie: [straightHigh] };
  }
  if (freq[0].count === 3) {
    const kickers = [freq[1]?.val ?? 0, freq[2]?.val ?? 0];
    return {
      category: 3,
      score: 3000000 + freq[0].val * 4096 + kickers[0] * 16 + kickers[1],
      tie: [freq[0].val, ...kickers],
    };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const kicker = freq[2]?.val ?? 0;
    return {
      category: 2,
      score: 2000000 + freq[0].val * 4096 + freq[1].val * 16 + kicker,
      tie: [freq[0].val, freq[1].val, kicker],
    };
  }
  if (freq[0].count === 2) {
    const kickers = [freq[1]?.val ?? 0, freq[2]?.val ?? 0, freq[3]?.val ?? 0];
    return {
      category: 1,
      score:
        1000000 +
        freq[0].val * 4096 +
        kickers[0] * 256 +
        kickers[1] * 16 +
        kickers[2],
      tie: [freq[0].val, ...kickers],
    };
  }
  return {
    category: 0,
    score: vals[0] * 65536 + vals[1] * 4096 + vals[2] * 256 + vals[3] * 16 + vals[4],
    tie: vals,
  };
}

function evaluateBest5FromPool(cards: readonly CardLike[]): EvaluatedPoker5 | null {
  if (cards.length < 5) return null;
  let best: EvaluatedPoker5 | null = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const ev = evaluate5CardPoker([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || ev.score > best.score) best = ev;
          }
        }
      }
    }
  }
  return best;
}

function evaluate3CardBonusCategory(cards: readonly CardLike[]): number {
  if (cards.length < 3) return 0;
  const three = cards.slice(0, 3);
  const vals = three.map((c) => rankValueNoJokerAsAce(c.rank)).sort((a, b) => b - a);
  const s0 = normalizeSuit(three[0]?.suit);
  const isFlush =
    s0 !== '' &&
    s0 === normalizeSuit(three[1]?.suit) &&
    s0 === normalizeSuit(three[2]?.suit);
  const isTrips = vals[0] === vals[1] && vals[1] === vals[2];
  const isStraight =
    (vals[0] - vals[1] === 1 && vals[1] - vals[2] === 1) ||
    (vals[0] === 14 && vals[1] === 3 && vals[2] === 2);

  if (isFlush && isStraight) return 5;
  if (isTrips) return 4;
  if (isStraight) return 3;
  if (isFlush) return 2;
  if (vals[0] === vals[1] || vals[1] === vals[2]) return 1;
  return 0;
}

// ============================================================================
// 15. DJ Wild Stud Poker (Diamonds Wing)
// ============================================================================
export const DJWILD_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2200,
  B: 8,
  C: 28,
  D: 10,
};

const DJ_CAT = {
  HIGH: 0,
  PAIR: 1,
  TWO_PAIR: 2,
  TRIPS: 3,
  STRAIGHT: 4,
  FLUSH: 5,
  FULL_HOUSE: 6,
  QUADS: 7,
  STRAIGHT_FLUSH: 8,
  FIVE_KIND: 9,
  ROYAL: 10,
  FIVE_WILDS: 11,
} as const;

const DJ_STRAIGHT_WINDOWS: ReadonlyArray<{ ranks: readonly number[]; high: number; royal?: boolean }> = [
  { ranks: [14, 13, 12, 11, 10], high: 14, royal: true },
  { ranks: [13, 12, 11, 10, 9], high: 13 },
  { ranks: [12, 11, 10, 9, 8], high: 12 },
  { ranks: [11, 10, 9, 8, 7], high: 11 },
  { ranks: [10, 9, 8, 7, 6], high: 10 },
  { ranks: [9, 8, 7, 6, 5], high: 9 },
  { ranks: [8, 7, 6, 5, 4], high: 8 },
  { ranks: [7, 6, 5, 4, 3], high: 7 },
  { ranks: [6, 5, 4, 3, 2], high: 6 },
  { ranks: [14, 5, 4, 3, 2], high: 5 },
];

const DJ_RANK_VALUES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const;

function isDjWildCard(card: CardLike | undefined): boolean {
  if (!card) return false;
  return Boolean(card.isJoker || normalizeRank(card.rank) === 'JOKER' || normalizeRank(card.rank) === '2');
}

function encodeDjTie(tie: readonly number[]): number {
  return tie.reduce((acc, v) => acc * 15 + v, 0);
}

function djRankOnlyHand(vals: readonly number[]): { category: number; tie: number[] } {
  const sorted = [...vals].sort((a, b) => b - a);
  const counts = new Map<number, number>();
  for (const v of sorted) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  const freq = Array.from(counts.entries())
    .map(([val, count]) => ({ val, count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);
  const kickers = freq.slice(1).map((f) => f.val);
  const distinct = new Set(sorted).size === 5;
  const hitWindow = distinct
    ? DJ_STRAIGHT_WINDOWS.find((w) => w.ranks.every((r) => sorted.includes(r)))
    : undefined;

  if (freq[0].count === 5) return { category: DJ_CAT.FIVE_KIND, tie: [freq[0].val] };
  if (freq[0].count === 4) return { category: DJ_CAT.QUADS, tie: [freq[0].val, freq[1]?.val ?? 0] };
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    return { category: DJ_CAT.FULL_HOUSE, tie: [freq[0].val, freq[1].val] };
  }
  if (hitWindow) return { category: DJ_CAT.STRAIGHT, tie: [hitWindow.high] };
  if (freq[0].count === 3) return { category: DJ_CAT.TRIPS, tie: [freq[0].val, ...kickers] };
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    return { category: DJ_CAT.TWO_PAIR, tie: [freq[0].val, freq[1].val, freq[2]?.val ?? 0] };
  }
  if (freq[0].count === 2) return { category: DJ_CAT.PAIR, tie: [freq[0].val, ...kickers] };
  return { category: DJ_CAT.HIGH, tie: sorted };
}

function djRankCombos(k: number): number[][] {
  const out: number[][] = [];
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) {
      out.push([...acc]);
      return;
    }
    for (let i = start; i < DJ_RANK_VALUES.length; i++) {
      acc.push(DJ_RANK_VALUES[i]);
      rec(i, acc);
      acc.pop();
    }
  };
  rec(0, []);
  return out;
}

interface EvaluatedDjWildHand {
  category: number;
  score: number;
  tie: number[];
  isNatural: boolean;
  hasWild: boolean;
}

function evaluateDjWildHand(cards: readonly CardLike[]): EvaluatedDjWildHand | null {
  if (cards.length !== 5) return null;
  const wilds = cards.filter(isDjWildCard);
  const nonWild = cards.filter((c) => !isDjWildCard(c));
  const hasWild = wilds.length > 0;
  const isNatural = !hasWild;

  let best: { category: number; tie: number[] } = { category: DJ_CAT.HIGH, tie: [0] };

  if (wilds.length === 5) {
    best = { category: DJ_CAT.FIVE_WILDS, tie: [0] };
  } else {
    const baseVals = nonWild.map((c) => rankValueNoJokerAsAce(c.rank));
    for (const combo of djRankCombos(wilds.length)) {
      const hand = djRankOnlyHand([...baseVals, ...combo]);
      if (
        hand.category > best.category ||
        (hand.category === best.category && encodeDjTie(hand.tie) > encodeDjTie(best.tie))
      ) {
        best = hand;
      }
    }

    const suits = new Set(nonWild.map((c) => normalizeSuit(c.suit)));
    if (suits.size <= 1) {
      const used = new Set(baseVals);
      let flushBest: { category: number; tie: number[] } | null = null;
      for (const window of DJ_STRAIGHT_WINDOWS) {
        if (!baseVals.every((v) => window.ranks.includes(v))) continue;
        const category = window.royal ? DJ_CAT.ROYAL : DJ_CAT.STRAIGHT_FLUSH;
        const tie = [window.high];
        if (
          !flushBest ||
          category > flushBest.category ||
          (category === flushBest.category && encodeDjTie(tie) > encodeDjTie(flushBest.tie))
        ) {
          flushBest = { category, tie };
        }
      }
      if (!flushBest) {
        const spare = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].filter((v) => !used.has(v));
        const filled = [...baseVals, ...spare.slice(0, wilds.length)].sort((a, b) => b - a);
        flushBest = { category: DJ_CAT.FLUSH, tie: filled };
      }
      if (
        flushBest.category > best.category ||
        (flushBest.category === best.category && encodeDjTie(flushBest.tie) > encodeDjTie(best.tie))
      ) {
        best = flushBest;
      }
    }
  }

  return {
    category: best.category,
    score: best.category * 1e9 + encodeDjTie(best.tie),
    tie: best.tie,
    isNatural,
    hasWild,
  };
}

interface DjHandInput {
  category?: number;
  score?: number;
  tie?: number[];
  isNatural?: boolean;
  hasWild?: boolean;
}

function hydrateDjWildHand(
  explicit: DjHandInput | undefined,
  cards: readonly CardLike[],
): EvaluatedDjWildHand | null {
  if (explicit && typeof explicit.category === 'number') {
    const tie = Array.isArray(explicit.tie) ? explicit.tie.map(Number) : [];
    const hasWild =
      typeof explicit.hasWild === 'boolean'
        ? explicit.hasWild
        : typeof explicit.isNatural === 'boolean'
          ? !explicit.isNatural
          : cards.some(isDjWildCard);
    return {
      category: explicit.category,
      score: readNum(explicit.score, explicit.category * 1e9 + encodeDjTie(tie)),
      tie,
      isNatural: typeof explicit.isNatural === 'boolean' ? explicit.isNatural : !hasWild,
      hasWild,
    };
  }
  if (cards.length === 5) {
    return evaluateDjWildHand(cards);
  }
  return null;
}

function evaluateDjWildNatural5Hand(cards: readonly CardLike[]): {
  category: number;
  score: number;
  tie: number[];
} {
  const hasJoker = cards.some(isJokerCard);
  const vals = cards.map((c) => (isJokerCard(c) ? 0 : rankValueNoJokerAsAce(c.rank)));
  const sortedDesc = [...vals].sort((a, b) => b - a);
  const suits = cards.map((c) => normalizeSuit(c.suit));
  const isFlush =
    !hasJoker &&
    suits.length === 5 &&
    suits.every((s) => s !== '' && s !== 'j' && s === suits[0]);

  const distinct = !hasJoker && new Set(sortedDesc).size === 5;
  const hitWindow = distinct
    ? DJ_STRAIGHT_WINDOWS.find((w) => w.ranks.every((r) => sortedDesc.includes(r)))
    : undefined;

  const counts = new Map<string, { val: number; count: number }>();
  cards.forEach((c, idx) => {
    const joker = isJokerCard(c);
    const val = joker ? 0 : rankValueNoJokerAsAce(c.rank);
    const key = joker ? `j${idx}` : String(val);
    const prev = counts.get(key);
    counts.set(key, { val, count: (prev?.count ?? 0) + 1 });
  });

  const freq = Array.from(counts.values()).sort(
    (a, b) => b.count - a.count || b.val - a.val,
  );
  const kickers = freq.slice(1).map((f) => f.val);

  let category: number = DJ_CAT.HIGH;
  let tie: number[] = sortedDesc;

  if (isFlush && hitWindow) {
    category = hitWindow.royal ? DJ_CAT.ROYAL : DJ_CAT.STRAIGHT_FLUSH;
    tie = [hitWindow.high];
  } else if (freq[0].count === 4) {
    category = DJ_CAT.QUADS;
    tie = [freq[0].val, freq[1]?.val ?? 0];
  } else if (freq[0].count === 3 && freq[1]?.count === 2) {
    category = DJ_CAT.FULL_HOUSE;
    tie = [freq[0].val, freq[1].val];
  } else if (isFlush) {
    category = DJ_CAT.FLUSH;
    tie = sortedDesc;
  } else if (hitWindow) {
    category = DJ_CAT.STRAIGHT;
    tie = [hitWindow.high];
  } else if (freq[0].count === 3) {
    category = DJ_CAT.TRIPS;
    tie = [freq[0].val, ...kickers];
  } else if (freq[0].count === 2 && freq[1]?.count === 2) {
    category = DJ_CAT.TWO_PAIR;
    tie = [freq[0].val, freq[1].val, freq[2]?.val ?? 0];
  } else if (freq[0].count === 2) {
    category = DJ_CAT.PAIR;
    tie = [freq[0].val, ...kickers];
  }

  return {
    category,
    score: category * 1e9 + encodeDjTie(tie),
    tie,
  };
}

export const djwildEvaluator: GameEvaluatorFn = (outcome) => {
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
  const blindWager = readInt(bets.blind ?? outcome.blindWager ?? outcome.blind ?? anteWager);
  const playWager = readInt(bets.play ?? outcome.playWager ?? outcome.play);
  const tripsWager = readInt(bets.trips ?? outcome.tripsWager ?? outcome.trips);
  const badBeatWager = readInt(bets.badBeat ?? outcome.badBeatWager ?? outcome.badBeat);

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isFold = Boolean(outcome.isFold ?? outcome.folded ?? summaryText === 'FOLDED');

  const pHand = hydrateDjWildHand(outcome.pHand as DjHandInput | undefined, pCards);
  const dHand = hydrateDjWildHand(outcome.dHand as DjHandInput | undefined, dCards);

  const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  const isWinSummary = summaryText === 'WIN';
  const isLossOrPush = summaryText.startsWith('LOSS') || summaryText === 'PUSH';

  const playerWonMain =
    !isFold &&
    !isLossOrPush &&
    Boolean(
      pHand && dHand && pHand.score > 0 && dHand.score > 0
        ? pHand.score > dHand.score
        : isWinSummary ||
          outcome.won === true ||
          outcome.mainWon === true ||
          (Number.isFinite(mainNet) && mainNet > 0),
    );

  // A [2200]: Win 2,200 profit on main bet with a natural Pair of 8s+ that beats the dealer
  //           (even with wilds in hand, if your best natural hand still beats the dealer it counts;
  //           max +50/round, round net profit > 0)
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  let qualifiesNatural8Plus = false;
  if (pCards.length === 5) {
    const nat = evaluateDjWildNatural5Hand(pCards);
    const natIsPair8Plus =
      nat.category >= DJ_CAT.TWO_PAIR ||
      (nat.category === DJ_CAT.PAIR && (nat.tie[0] ?? 0) >= 8);
    const natBeatsDealer = dHand && dHand.score > 0 ? nat.score > dHand.score : true;
    qualifiesNatural8Plus = natIsPair8Plus && natBeatsDealer;
  } else {
    qualifiesNatural8Plus =
      pHand !== null &&
      pHand.isNatural &&
      (pHand.category >= DJ_CAT.TWO_PAIR ||
        (pHand.category === DJ_CAT.PAIR && (pHand.tie[0] ?? 0) >= 8));
  }

  let ticksA = 0;
  if (playerWonMain && qualifiesNatural8Plus && roundHasNetProfit) {
    const rawProfit = Number.isFinite(mainNet)
      ? Math.max(0, Math.round(mainNet))
      : Math.max(0, anteWager + blindWager + playWager);
    ticksA = Math.max(0, rawProfit);
  }

  // B [8]: Win 8 hands with Four of a Kind or better (Five of a Kind or Wild Royal counts as 2)
  let ticksB = 0;
  if (playerWonMain && pHand && pHand.category >= DJ_CAT.QUADS) {
    ticksB = pHand.category >= DJ_CAT.FIVE_KIND ? 2 : 1;
  }

  // C [28]: Win 28 Trips or 2 Way Bad Beat payouts
  let ticksC = 0;
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;

  const tripsExplicitFalse =
    outcome.tripsWin === false ||
    outcome.tripsWon === false ||
    outcome.sideWon === false ||
    sideResults.trips?.win === false ||
    sideResults.trips?.won === false;
  const tripsPaid =
    outcome.tripsWin === true ||
    outcome.tripsWon === true ||
    sideResults.trips?.win === true ||
    sideResults.trips?.won === true ||
    (!tripsExplicitFalse && tripsWager > 0 && pHand !== null && pHand.category >= DJ_CAT.TRIPS);
  if (tripsPaid) {
    ticksC += 1;
  }

  const badBeatExplicitFalse =
    outcome.badBeatWin === false ||
    outcome.badBeatWon === false ||
    outcome.sideWon === false ||
    sideResults.badBeat?.win === false ||
    sideResults.badBeat?.won === false;
  const badBeatPaid =
    outcome.badBeatWin === true ||
    outcome.badBeatWon === true ||
    sideResults.badBeat?.win === true ||
    sideResults.badBeat?.won === true ||
    (!badBeatExplicitFalse &&
      badBeatWager > 0 &&
      pHand !== null &&
      dHand !== null &&
      pHand.category >= DJ_CAT.TRIPS &&
      dHand.category >= DJ_CAT.TRIPS &&
      pHand.score !== dHand.score);
  if (badBeatPaid) {
    ticksC += 1;
  }

  // D [10]: Win 10 natural hands after a 2x Play raise with High Card or a Pair of 6s or worse
  const playMult =
    readNum(outcome.playMultiplier, 0) ||
    (anteWager > 0 && playWager > 0 ? playWager / anteWager : 0);
  const did2xPlay = !isFold && (playMult === 2 || outcome.raised2x === true);

  const isNaturalHighOrPair6OrLess =
    pHand !== null &&
    pHand.isNatural &&
    (pHand.category === DJ_CAT.HIGH ||
      (pHand.category === DJ_CAT.PAIR &&
        (pHand.tie[0] ?? 0) > 0 &&
        (pHand.tie[0] ?? 0) <= 6));

  const ticksD = playerWonMain && did2xPlay && isNaturalHighOrPair6OrLess ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 16. Face Up Pai Gow Poker (Diamonds Wing)
// ============================================================================
export const PAIGOW_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2200,
  B: 10,
  C: 25,
  D: 10,
};

interface EvaluatedPaiGowHand {
  category: number;
  tie: number[];
  score: number;
}

function getPaiGowRankVal(rank: unknown): number {
  const r = normalizeRank(rank);
  if (r === 'JOKER' || r === 'A') return 14;
  if (r === 'K') return 13;
  if (r === 'Q') return 12;
  if (r === 'J') return 11;
  return Number(r) || 0;
}

function getPaiGowStraightOrder(sortedDescDistinctVals: readonly number[]): number {
  if (sortedDescDistinctVals.length !== 5) return 0;
  if (
    sortedDescDistinctVals[0] === 14 &&
    sortedDescDistinctVals[1] === 13 &&
    sortedDescDistinctVals[2] === 12 &&
    sortedDescDistinctVals[3] === 11 &&
    sortedDescDistinctVals[4] === 10
  ) {
    return 14;
  }
  if (
    sortedDescDistinctVals[0] === 14 &&
    sortedDescDistinctVals[1] === 5 &&
    sortedDescDistinctVals[2] === 4 &&
    sortedDescDistinctVals[3] === 3 &&
    sortedDescDistinctVals[4] === 2
  ) {
    return 13;
  }
  if (
    sortedDescDistinctVals[0] - sortedDescDistinctVals[4] === 4 &&
    new Set(sortedDescDistinctVals).size === 5
  ) {
    return sortedDescDistinctVals[0] - 1;
  }
  return 0;
}

function scorePaiGowTie(category: number, tie: readonly number[] = []): number {
  const t0 = tie[0] ?? 0;
  const t1 = tie[1] ?? 0;
  const t2 = tie[2] ?? 0;
  const t3 = tie[3] ?? 0;
  const t4 = tie[4] ?? 0;
  return category * 10000000 + t0 * 65536 + t1 * 4096 + t2 * 256 + t3 * 16 + t4;
}

function evalStandardPaiGow5CardNoWild(
  vals: readonly number[],
  suits: readonly string[],
  allowFiveAces = false,
): EvaluatedPaiGowHand {
  const sorted = [...vals].sort((a, b) => b - a);
  const counts = new Map<number, number>();
  for (const v of sorted) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  const freq = Array.from(counts.entries())
    .map(([val, count]) => ({ val, count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  if (allowFiveAces && freq[0]?.count === 5 && freq[0]?.val === 14) {
    return { category: 10, tie: [14], score: scorePaiGowTie(10, [14]) };
  }

  const allSameSuit = suits[0] !== '' && suits[0] !== 'j' && suits.every((s) => s === suits[0]);
  const uniqueVals = new Set(sorted);
  const straightOrder = uniqueVals.size === 5 ? getPaiGowStraightOrder(sorted) : 0;

  if (allSameSuit && straightOrder > 0) {
    const cat = straightOrder === 14 ? 9 : 8;
    return { category: cat, tie: [straightOrder], score: scorePaiGowTie(cat, [straightOrder]) };
  }
  if (freq[0].count === 4) {
    const tie = [freq[0].val, freq[1]?.val ?? 0];
    return { category: 7, tie, score: scorePaiGowTie(7, tie) };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    const tie = [freq[0].val, freq[1].val];
    return { category: 6, tie, score: scorePaiGowTie(6, tie) };
  }
  if (allSameSuit) {
    return { category: 5, tie: sorted, score: scorePaiGowTie(5, sorted) };
  }
  if (straightOrder > 0) {
    return { category: 4, tie: [straightOrder], score: scorePaiGowTie(4, [straightOrder]) };
  }
  if (freq[0].count === 3) {
    const tie = [freq[0].val, freq[1]?.val ?? 0, freq[2]?.val ?? 0];
    return { category: 3, tie, score: scorePaiGowTie(3, tie) };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const tie = [freq[0].val, freq[1].val, freq[2]?.val ?? 0];
    return { category: 2, tie, score: scorePaiGowTie(2, tie) };
  }
  if (freq[0].count === 2) {
    const tie = [freq[0].val, freq[1]?.val ?? 0, freq[2]?.val ?? 0, freq[3]?.val ?? 0];
    return { category: 1, tie, score: scorePaiGowTie(1, tie) };
  }
  return { category: 0, tie: sorted, score: scorePaiGowTie(0, sorted) };
}

function evaluatePaiGow5CardHand(fiveCards: readonly CardLike[]): EvaluatedPaiGowHand {
  if (fiveCards.length !== 5) {
    return { category: 0, tie: [0], score: 0 };
  }
  const jokerIdx = fiveCards.findIndex((c) => isJokerCard(c));
  if (jokerIdx === -1) {
    return evalStandardPaiGow5CardNoWild(
      fiveCards.map((c) => getPaiGowRankVal(c.rank)),
      fiveCards.map((c) => normalizeSuit(c.suit)),
      false,
    );
  }

  const nonJokers = fiveCards.filter((_, idx) => idx !== jokerIdx);
  const njVals = nonJokers.map((c) => getPaiGowRankVal(c.rank));
  const njSuits = nonJokers.map((c) => normalizeSuit(c.suit));

  let best = evalStandardPaiGow5CardNoWild([...njVals, 14], [...njSuits, 'j'], true);
  const sameSuitNonJokers = njSuits[0] !== '' && njSuits.every((s) => s === njSuits[0]);
  const njUnique = new Set(njVals);

  if (njUnique.size === 4) {
    const windows = [
      [14, 13, 12, 11, 10],
      [14, 5, 4, 3, 2],
      [13, 12, 11, 10, 9],
      [12, 11, 10, 9, 8],
      [11, 10, 9, 8, 7],
      [10, 9, 8, 7, 6],
      [9, 8, 7, 6, 5],
      [8, 7, 6, 5, 4],
      [7, 6, 5, 4, 3],
      [6, 5, 4, 3, 2],
    ];
    for (const w of windows) {
      const missing = w.filter((x) => !njUnique.has(x));
      if (missing.length === 1) {
        const candSuit = sameSuitNonJokers ? njSuits[0] : 'j';
        const cand = evalStandardPaiGow5CardNoWild([...njVals, missing[0]], [...njSuits, candSuit], false);
        if (cand.score > best.score) best = cand;
        break;
      }
    }
  }

  if (sameSuitNonJokers) {
    for (let rVal = 14; rVal >= 2; rVal--) {
      if (!njUnique.has(rVal)) {
        const cand = evalStandardPaiGow5CardNoWild([...njVals, rVal], [...njSuits, njSuits[0]], false);
        if (cand.score > best.score) best = cand;
        break;
      }
    }
  }

  return best;
}

function evaluatePaiGow2CardHand(twoCards: readonly CardLike[]): EvaluatedPaiGowHand {
  if (twoCards.length !== 2) {
    return { category: 0, tie: [0, 0], score: 0 };
  }
  const vals = twoCards.map((c) => getPaiGowRankVal(c.rank)).sort((a, b) => b - a);
  if (vals[0] === vals[1]) {
    const tie = [vals[0], vals[0]];
    return { category: 1, tie, score: scorePaiGowTie(1, tie) };
  }
  return { category: 0, tie: vals, score: scorePaiGowTie(0, vals) };
}

function getAllPaiGowSplits(
  sevenCards: readonly CardLike[],
): Array<{ highCards: CardLike[]; lowCards: CardLike[] }> {
  const splits: Array<{ highCards: CardLike[]; lowCards: CardLike[] }> = [];
  const n = sevenCards.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      splits.push({
        lowCards: [sevenCards[i], sevenCards[j]],
        highCards: sevenCards.filter((_, idx) => idx !== i && idx !== j),
      });
    }
  }
  return splits;
}

function evaluatePaiGow7CardBest5(sevenCards: readonly CardLike[]): EvaluatedPaiGowHand {
  let best: EvaluatedPaiGowHand | null = null;
  for (const sp of getAllPaiGowSplits(sevenCards)) {
    const ev = evaluatePaiGow5CardHand(sp.highCards);
    if (!best || ev.score > best.score) best = ev;
  }
  return best ?? { category: 0, tie: [0], score: 0 };
}

function computePaiGowHouseWay(
  sevenCards: readonly CardLike[],
  isUnfairMode = false,
  isRiggedMode = false,
): { highCards: CardLike[]; lowCards: CardLike[]; isAceHighAutoPush: boolean } {
  if (sevenCards.length !== 7) {
    return {
      highCards: sevenCards.slice(0, 5),
      lowCards: sevenCards.slice(5, 7),
      isAceHighAutoPush: false,
    };
  }

  const best5Overall = evaluatePaiGow7CardBest5(sevenCards);
  const isAceHighAutoPush =
    best5Overall.category === 0 &&
    (best5Overall.tie[0] === 14 ||
      (isUnfairMode && best5Overall.tie[0] === 13) ||
      (isRiggedMode && best5Overall.tie[0] === 12));

  const splits = getAllPaiGowSplits(sevenCards);
  const validSplits = splits
    .map((sp) => ({
      ...sp,
      hEval: evaluatePaiGow5CardHand(sp.highCards),
      lEval: evaluatePaiGow2CardHand(sp.lowCards),
    }))
    .filter((sp) => sp.hEval.score >= sp.lEval.score);

  const pickFallback = () => {
    const sorted = [...validSplits].sort(
      (a, b) => b.lEval.score - a.lEval.score || b.hEval.score - a.hEval.score,
    );
    const chosen = sorted[0] ?? splits[0];
    return { highCards: chosen.highCards, lowCards: chosen.lowCards, isAceHighAutoPush };
  };

  const ensureValid = (highCards: CardLike[], lowCards: CardLike[]) => {
    if (
      highCards.length === 5 &&
      lowCards.length === 2 &&
      evaluatePaiGow5CardHand(highCards).score >= evaluatePaiGow2CardHand(lowCards).score
    ) {
      return { highCards, lowCards, isAceHighAutoPush };
    }
    return pickFallback();
  };

  const byValMap = new Map<number, CardLike[]>();
  for (const card of sevenCards) {
    const v = getPaiGowRankVal(card.rank);
    const arr = byValMap.get(v) ?? [];
    arr.push(card);
    byValMap.set(v, arr);
  }
  const groups = Array.from(byValMap.entries())
    .map(([val, cards]) => ({ val, count: cards.length, cards }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  const pairs = groups.filter((g) => g.count === 2);
  const trips = groups.filter((g) => g.count === 3);
  const quads = groups.filter((g) => g.count === 4);
  const fives = groups.filter((g) => g.count >= 5);
  const singles = groups
    .filter((g) => g.count === 1)
    .map((g) => ({ val: g.val, card: g.cards[0] }))
    .sort((a, b) => b.val - a.val);

  if (fives.length > 0 && fives[0].val === 14) {
    const fiveSet = new Set(fives[0].cards.slice(0, 5));
    const fiveAceCards = fives[0].cards.slice(0, 5);
    const others = sevenCards.filter((c) => !fiveSet.has(c));
    if (
      others.length === 2 &&
      getPaiGowRankVal(others[0].rank) === 13 &&
      getPaiGowRankVal(others[1].rank) === 13
    ) {
      return ensureValid(fiveAceCards, others);
    }
    return ensureValid([...fiveAceCards.slice(2), ...others], fiveAceCards.slice(0, 2));
  }

  if (quads.length > 0) {
    const qGroup = quads[0];
    const qSet = new Set(qGroup.cards);
    const qVal = qGroup.val;
    const restCards = sevenCards.filter((c) => !qSet.has(c));
    const hasSepPair = pairs.length > 0 || trips.length > 0;
    const sepLowPair = trips.length > 0 ? trips[0].cards.slice(0, 2) : pairs[0]?.cards ?? null;
    const topSingleVal = singles[0]?.val ?? 0;

    const splitQuads = () =>
      ensureValid([...qGroup.cards.slice(2), ...restCards], qGroup.cards.slice(0, 2));
    const keepQuads = () => {
      if (sepLowPair) {
        const sepSet = new Set(sepLowPair);
        return ensureValid(
          [...qGroup.cards, ...restCards.filter((c) => !sepSet.has(c))],
          sepLowPair,
        );
      }
      return ensureValid(
        [...qGroup.cards, singles[2].card],
        [singles[0].card, singles[1].card],
      );
    };

    if (qVal >= 12) return splitQuads();
    if (qVal >= 9) return hasSepPair || topSingleVal === 14 ? keepQuads() : splitQuads();
    if (qVal >= 6) return hasSepPair || topSingleVal >= 13 ? keepQuads() : splitQuads();
    return keepQuads();
  }

  if (trips.length >= 2) {
    return ensureValid(
      [...trips[1].cards, trips[0].cards[2], ...singles.map((s) => s.card)],
      trips[0].cards.slice(0, 2),
    );
  }

  if (trips.length === 1 && pairs.length >= 1) {
    if (pairs.length >= 2) {
      return ensureValid([...trips[0].cards, ...pairs[1].cards], pairs[0].cards);
    }
    return ensureValid([...trips[0].cards, ...singles.map((s) => s.card)], pairs[0].cards);
  }

  const sfSplits = validSplits
    .filter((sp) => [4, 5, 8, 9].includes(sp.hEval.category))
    .sort((a, b) => b.lEval.score - a.lEval.score || b.hEval.score - a.hEval.score);
  const bestSf = sfSplits[0] ?? null;

  if (trips.length === 1) {
    if (bestSf && bestSf.lEval.category === 1) {
      return ensureValid(bestSf.highCards, bestSf.lowCards);
    }
    const tGroup = trips[0];
    if (tGroup.val === 14) {
      return ensureValid(
        [tGroup.cards[1], tGroup.cards[2], singles[1].card, singles[2].card, singles[3].card],
        [tGroup.cards[0], singles[0].card],
      );
    }
    return ensureValid(
      [...tGroup.cards, singles[2].card, singles[3].card],
      [singles[0].card, singles[1].card],
    );
  }

  if (pairs.length >= 3) {
    return ensureValid([...pairs[1].cards, ...pairs[2].cards, singles[0].card], pairs[0].cards);
  }

  if (pairs.length === 2) {
    const p1 = pairs[0];
    const p2 = pairs[1];
    const tier = (v: number) => (v >= 11 ? 'high' : v >= 7 ? 'med' : 'low');
    const t1 = tier(p1.val);
    const t2 = tier(p2.val);
    const s1Val = singles[0]?.val ?? 0;

    if (bestSf) {
      const isLowLow = t1 === 'low' && t2 === 'low';
      const isMedLow = t1 === 'med' && t2 === 'low';
      if ((isLowLow || isMedLow) && s1Val < 13) {
        return ensureValid(bestSf.highCards, bestSf.lowCards);
      }
    }

    const keepTogether = () =>
      ensureValid([...p1.cards, ...p2.cards, singles[2].card], [singles[0].card, singles[1].card]);
    const splitTwoPair = () =>
      ensureValid([...p1.cards, singles[0].card, singles[1].card, singles[2].card], p2.cards);

    if (s1Val === 14) return keepTogether();
    if (t1 === 'high' && t2 === 'high') return splitTwoPair();
    if (t1 === 'med' && t2 === 'low') return s1Val >= 13 ? keepTogether() : splitTwoPair();
    if (t1 === 'low' && t2 === 'low') return s1Val >= 12 ? keepTogether() : splitTwoPair();
    return splitTwoPair();
  }

  if (pairs.length === 1) {
    const pairLow = [singles[0].card, singles[1].card];
    const pairLowEval = evaluatePaiGow2CardHand(pairLow);
    if (bestSf && bestSf.lEval.score > pairLowEval.score) {
      return ensureValid(bestSf.highCards, bestSf.lowCards);
    }
    return ensureValid(
      [...pairs[0].cards, singles[2].card, singles[3].card, singles[4].card],
      pairLow,
    );
  }

  if (bestSf) {
    return ensureValid(bestSf.highCards, bestSf.lowCards);
  }

  return ensureValid(
    [singles[0].card, singles[3].card, singles[4].card, singles[5].card, singles[6].card],
    [singles[1].card, singles[2].card],
  );
}

function doesPaiGowAceHighWin(dealer7: readonly CardLike[], player7: readonly CardLike[]): boolean {
  if (dealer7.length < 5 || player7.length < 5) return false;
  const dBest = evaluatePaiGow7CardBest5(dealer7);
  return dBest.category === 0 && dBest.tie[0] === 14;
}

function doesPaiGowFortuneWin(sevenCards: readonly CardLike[]): boolean {
  if (sevenCards.length !== 7) return false;
  for (const sp of getAllPaiGowSplits(sevenCards)) {
    const ev5 = evaluatePaiGow5CardHand(sp.highCards);
    if (ev5.category >= 3) return true; // Straight (4), Flush (5), Three of a Kind (3), FH (6), Quads (7), SF (8), RF (9), Five Aces (10)
  }
  return false;
}

function isPureTwoPairIn7Cards(sevenCards: readonly CardLike[]): boolean {
  if (sevenCards.length !== 7) return false;
  const counts = new Map<number, number>();
  for (const c of sevenCards) {
    const v = getPaiGowRankVal(c.rank);
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  const vals = Array.from(counts.values());
  const pairCount = vals.filter((cnt) => cnt === 2).length;
  const hasHigherMulti = vals.some((cnt) => cnt >= 3);
  return pairCount === 2 && !hasHigherMulti;
}

export const paigowEvaluator: GameEvaluatorFn = (outcome) => {
  const pHighRaw = (
    Array.isArray(outcome.pHighCards)
      ? outcome.pHighCards
      : Array.isArray(outcome.playerHighCards)
        ? outcome.playerHighCards
        : []
  ) as CardLike[];
  const pLowRaw = (
    Array.isArray(outcome.pLowCards)
      ? outcome.pLowCards
      : Array.isArray(outcome.playerLowCards)
        ? outcome.playerLowCards
        : []
  ) as CardLike[];
  const pCardsRaw = (
    Array.isArray(outcome.pCards)
      ? outcome.pCards
      : Array.isArray(outcome.playerCards)
        ? outcome.playerCards
        : [...pHighRaw, ...pLowRaw]
  ) as CardLike[];

  const dHighRaw = (
    Array.isArray(outcome.dHighCards)
      ? outcome.dHighCards
      : Array.isArray(outcome.dealerHighCards)
        ? outcome.dealerHighCards
        : []
  ) as CardLike[];
  const dLowRaw = (
    Array.isArray(outcome.dLowCards)
      ? outcome.dLowCards
      : Array.isArray(outcome.dealerLowCards)
        ? outcome.dealerLowCards
        : []
  ) as CardLike[];
  const dCardsRaw = (
    Array.isArray(outcome.dCards)
      ? outcome.dCards
      : Array.isArray(outcome.dealerCards)
        ? outcome.dealerCards
        : [...dHighRaw, ...dLowRaw]
  ) as CardLike[];

  const bets = (outcome.bets ?? {}) as Record<string, unknown>;
  const aceHighWager = readInt(bets.aceHigh ?? outcome.aceHighWager ?? outcome.aceHigh);
  const fortuneWager = readInt(bets.fortune ?? outcome.fortuneWager ?? outcome.fortune);

  const isAdvantage = Boolean(outcome.isAdvantage ?? outcome.isAdvantageMode);
  const isUnfair = Boolean(outcome.isUnfair ?? outcome.isUnfairMode);
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);

  const dHouseWay =
    dCardsRaw.length === 7 ? computePaiGowHouseWay(dCardsRaw, isUnfair, isRigged) : null;
  const dHighCards = dHighRaw.length === 5 ? dHighRaw : dHouseWay?.highCards ?? [];
  const dLowCards = dLowRaw.length === 2 ? dLowRaw : dHouseWay?.lowCards ?? [];

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isAutoPush = Boolean(
    outcome.isAutoPush ??
      dHouseWay?.isAceHighAutoPush ??
      summaryText.startsWith('AUTOMATIC PUSH'),
  );

  const pHiEval = pHighRaw.length === 5 ? evaluatePaiGow5CardHand(pHighRaw) : null;
  const pLoEval = pLowRaw.length === 2 ? evaluatePaiGow2CardHand(pLowRaw) : null;
  const dHiEval = dHighCards.length === 5 ? evaluatePaiGow5CardHand(dHighCards) : null;
  const dLoEval = dLowCards.length === 2 ? evaluatePaiGow2CardHand(dLowCards) : null;

  let playerSwept = false;
  if (!isAutoPush) {
    if (pHiEval && pLoEval && dHiEval && dLoEval) {
      const validPlayerSplit = pHiEval.score >= pLoEval.score;
      const pHiWin = isAdvantage ? pHiEval.score >= dHiEval.score : pHiEval.score > dHiEval.score;
      const pLoWin = isAdvantage ? pLoEval.score >= dLoEval.score : pLoEval.score > dLoEval.score;
      playerSwept = validPlayerSplit && pHiWin && pLoWin;
    } else {
      const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
      playerSwept =
        summaryText === 'WIN (2/2)' ||
        outcome.swept === true ||
        outcome.sweep === true ||
        outcome.won === true ||
        (Number.isFinite(mainNet) && mainNet > 0);
    }
  }

  // A [2200]: Win 2,200 profit by sweeping both hands (max +50/round, round net profit > 0)
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const mainNetPg = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  let ticksA = 0;
  if (playerSwept && roundHasNetProfit) {
    const rawProfit = Number.isFinite(mainNetPg)
      ? Math.max(0, Math.round(mainNetPg))
      : Math.max(0, readInt(bets.main ?? bets.ante ?? outcome.mainBet ?? outcome.mainWager, 0));
    ticksA = Math.max(0, rawProfit);
  }

  const pBest7 = pCardsRaw.length === 7 ? evaluatePaiGow7CardBest5(pCardsRaw) : null;

  // B [10]: Sweep both hands without splitting a Full House or better
  const madeFullHousePlus = pBest7 !== null && pBest7.category >= 6;
  const keptFullHousePlus = pHiEval !== null && pHiEval.category >= 6;
  const ticksB = playerSwept && (!madeFullHousePlus || keptFullHousePlus) ? 1 : 0;

  // C [25]: Win 25 Ace High or Fortune payouts
  let ticksC = 0;
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;

  const aceHighExplicitFalse =
    outcome.aceHighWin === false ||
    outcome.aceHighWon === false ||
    outcome.sideWon === false ||
    sideResults.aceHigh?.win === false ||
    sideResults.aceHigh?.won === false;
  const aceHighPaid =
    outcome.aceHighWin === true ||
    outcome.aceHighWon === true ||
    sideResults.aceHigh?.win === true ||
    sideResults.aceHigh?.won === true ||
    (!aceHighExplicitFalse && aceHighWager > 0 && doesPaiGowAceHighWin(dCardsRaw, pCardsRaw));
  if (aceHighPaid) {
    ticksC += 1;
  }

  const fortuneExplicitFalse =
    outcome.fortuneWin === false ||
    outcome.fortuneWon === false ||
    outcome.sideWon === false ||
    sideResults.fortune?.win === false ||
    sideResults.fortune?.won === false;
  const fortunePaid =
    outcome.fortuneWin === true ||
    outcome.fortuneWon === true ||
    sideResults.fortune?.win === true ||
    sideResults.fortune?.won === true ||
    (!fortuneExplicitFalse && fortuneWager > 0 && doesPaiGowFortuneWin(pCardsRaw));
  if (fortunePaid) {
    ticksC += 1;
  }

  // D [10]: Sweep 10 rounds either keeping a Straight/Flush intact in the high
  //         hand, or playing Two Pair the House Way
  let isNonHouseWay =
    outcome.nonHouseWay === true ||
    outcome.isNonHouseWay === true ||
    outcome.usedHouseWay === false;
  if (
    !isNonHouseWay &&
    outcome.usedHouseWay !== true &&
    pCardsRaw.length === 7 &&
    pHiEval &&
    pLoEval
  ) {
    const hw = computePaiGowHouseWay(pCardsRaw, isUnfair, isRigged);
    const hwHiEval = evaluatePaiGow5CardHand(hw.highCards);
    const hwLoEval = evaluatePaiGow2CardHand(hw.lowCards);
    isNonHouseWay = pHiEval.score !== hwHiEval.score || pLoEval.score !== hwLoEval.score;
  }
  const keptStraightOrFlush =
    pBest7 !== null && pBest7.category >= 4 && pHiEval !== null && pHiEval.category >= 4;
  const twoPairByHouseWay =
    pCardsRaw.length === 7 && isPureTwoPairIn7Cards(pCardsRaw) && !isNonHouseWay;
  const ticksD = playerSwept && (keptStraightOrFlush || twoPairByHouseWay) ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 17. High Card Flush (Diamonds Wing)
// ============================================================================
export const HIGHCARDFLUSH_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2000,
  B: 8,
  C: 20,
  D: 12,
};

interface EvaluatedFlushHand {
  length: number;
  suit: string | null;
  tie: number[];
  score: number;
}

interface HcfEvalHandLike {
  length?: number;
  suit?: string | null;
  tie?: number[];
  score?: number;
}

function compareHcfTieArrays(a: readonly number[] = [], b: readonly number[] = []): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av !== bv) return av > bv ? 1 : -1;
  }
  return 0;
}

function evaluateHcfFlushHand(cards: readonly CardLike[]): EvaluatedFlushHand {
  if (cards.length < 2) {
    return { length: 0, suit: null, tie: [], score: 0 };
  }
  const suits = ['s', 'h', 'd', 'c'] as const;
  let best: { length: number; suit: string; tie: number[] } | null = null;
  for (const suit of suits) {
    const suited = cards.filter((c) => normalizeSuit(c?.suit) === suit);
    if (suited.length < 2) continue;
    const tie = suited.map((c) => rankValueNoJokerAsAce(c.rank)).sort((a, b) => b - a);
    const cand = { length: suited.length, suit, tie };
    if (
      !best ||
      cand.length > best.length ||
      (cand.length === best.length && compareHcfTieArrays(cand.tie, best.tie) > 0)
    ) {
      best = cand;
    }
  }
  if (!best) return { length: 0, suit: null, tie: [], score: 0 };
  const score = best.length * 1e10 + best.tie.reduce((acc, v) => acc * 15 + v, 0);
  return { ...best, score };
}

function getHcfLongestStraightFlush(cards: readonly CardLike[]): number {
  if (cards.length < 3) return 0;
  const suits = ['s', 'h', 'd', 'c'] as const;
  let bestLen = 0;
  for (const suit of suits) {
    const vals = new Set<number>();
    for (const c of cards) {
      if (normalizeSuit(c?.suit) !== suit) continue;
      const v = rankValueNoJokerAsAce(c.rank);
      if (v > 0) {
        vals.add(v);
        if (v === 14) vals.add(1);
      }
    }
    const sorted = Array.from(vals).sort((a, b) => b - a);
    let run = 0;
    let prev: number | null = null;
    for (const v of sorted) {
      run = prev !== null && v === prev - 1 ? run + 1 : 1;
      prev = v;
      if (run > bestLen) bestLen = run;
    }
  }
  return bestLen;
}

function hydrateHcfHand(
  explicit: HcfEvalHandLike | undefined,
  cards: readonly CardLike[],
): EvaluatedFlushHand | null {
  if (explicit && typeof explicit.length === 'number') {
    const tie = Array.isArray(explicit.tie) ? explicit.tie.map(Number) : [];
    return {
      length: explicit.length,
      suit: explicit.suit ?? null,
      tie,
      score:
        typeof explicit.score === 'number'
          ? explicit.score
          : explicit.length * 1e10 + tie.reduce((acc, v) => acc * 15 + v, 0),
    };
  }
  if (cards.length >= 2) {
    return evaluateHcfFlushHand(cards);
  }
  return null;
}

export const highcardflushEvaluator: GameEvaluatorFn = (outcome) => {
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
  const flushBonusWager = readInt(
    bets.flushBonus ?? outcome.flushBonusWager ?? outcome.flushBonus,
  );
  const sfBonusWager = readInt(
    bets.straightFlushBonus ??
      outcome.straightFlushBonusWager ??
      outcome.straightFlushBonus,
  );

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isFold = Boolean(outcome.isFold ?? outcome.folded ?? summaryText === 'FOLDED');
  const isAdvantage = Boolean(outcome.isAdvantage ?? outcome.isAdvantageMode);
  const isUnfair = Boolean(outcome.isUnfair ?? outcome.isUnfairMode);
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);

  const pHand = hydrateHcfHand(outcome.pHand as HcfEvalHandLike | undefined, pCards);
  const dHand = hydrateHcfHand(outcome.dHand as HcfEvalHandLike | undefined, dCards);

  const minQualifyTop = isAdvantage ? 7 : isUnfair ? 11 : isRigged ? 13 : 9;
  const dealerQualifies =
    typeof outcome.dealerQualifies === 'boolean'
      ? outcome.dealerQualifies
      : dHand !== null
        ? dHand.length >= 4 || (dHand.length === 3 && (dHand.tie[0] ?? 0) >= minQualifyTop)
        : false;

  const cmp =
    pHand && dHand
      ? pHand.length !== dHand.length
        ? pHand.length - dHand.length
        : compareHcfTieArrays(pHand.tie, dHand.tie)
      : 0;

  const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  const isNonWinSummary =
    summaryText === 'LOSS' ||
    summaryText === 'PUSH' ||
    summaryText === 'NO QUALIFY · PUSH' ||
    summaryText === 'ANTE LOST' ||
    summaryText === 'FOLDED';

  const playerWonMain =
    !isFold &&
    !isNonWinSummary &&
    outcome.won !== false &&
    outcome.mainWon !== false &&
    Boolean(
      outcome.mainWon === true ||
        outcome.won === true ||
        summaryText === 'WIN' ||
        summaryText === 'DEALER NO QUALIFY · WIN' ||
        (Number.isFinite(mainNet) && mainNet > 0) ||
        (!dealerQualifies && !isRigged) ||
        (dealerQualifies && cmp > 0),
    );

  const flushLength =
    typeof outcome.flushLength === 'number'
      ? Math.trunc(outcome.flushLength)
      : pHand?.length ?? 0;

  const sfLength =
    typeof outcome.straightFlushLength === 'number'
      ? Math.trunc(outcome.straightFlushLength)
      : pCards.length >= 3
        ? getHcfLongestStraightFlush(pCards)
        : 0;

  // A [2000]: Win 2,000 profit on the Raise bet (max +50/round, round net profit > 0)
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const explicitRaiseNet = readNum(outcome.raiseNet ?? outcome.raiseProfit, NaN);
  let ticksA = 0;
  if (!isFold && roundHasNetProfit) {
    if (Number.isFinite(explicitRaiseNet)) {
      ticksA = explicitRaiseNet > 0 ? Math.round(explicitRaiseNet) : 0;
    } else if (
      dealerQualifies &&
      !isNonWinSummary &&
      (dHand && pHand ? cmp > 0 : playerWonMain)
    ) {
      ticksA = Math.max(0, raiseWager);
    }
  }

  // B [8]: Win hands with a 5+ card Flush or Straight Flush
  // (6+ card Flush or 4+ card Straight Flush counts as 2)
  let ticksB = 0;
  if (playerWonMain && (flushLength >= 5 || sfLength >= 3)) {
    ticksB = flushLength >= 6 || sfLength >= 4 ? 2 : 1;
  }

  // C [14]: Win Flush Bonus or Straight Flush Bonus payouts
  let ticksC = 0;
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;

  const flushBonusExplicitFalse =
    outcome.flushBonusWon === false ||
    outcome.flushBonusWin === false ||
    outcome.sideWon === false ||
    sideResults.flushBonus?.win === false ||
    sideResults.flushBonus?.won === false;
  const flushBonusPaid =
    !isFold &&
    (outcome.flushBonusWon === true ||
      outcome.flushBonusWin === true ||
      sideResults.flushBonus?.win === true ||
      sideResults.flushBonus?.won === true ||
      (!flushBonusExplicitFalse &&
        flushBonusWager > 0 &&
        (readNum(outcome.flushMultiplier, 0) > 0 || flushLength >= 4)));
  if (flushBonusPaid) {
    ticksC += 1;
  }

  const sfBonusExplicitFalse =
    outcome.straightFlushBonusWon === false ||
    outcome.straightFlushBonusWin === false ||
    outcome.sideWon === false ||
    sideResults.straightFlushBonus?.win === false ||
    sideResults.straightFlushBonus?.won === false;
  const sfBonusPaid =
    !isFold &&
    (outcome.straightFlushBonusWon === true ||
      outcome.straightFlushBonusWin === true ||
      sideResults.straightFlushBonus?.win === true ||
      sideResults.straightFlushBonus?.won === true ||
      (!sfBonusExplicitFalse &&
        sfBonusWager > 0 &&
        (readNum(outcome.straightFlushMultiplier, 0) > 0 || sfLength >= 3)));
  if (sfBonusPaid) {
    ticksC += 1;
  }

  // D [12]: Win hands after raising with an 8-high (or lower) 3-card Flush
  const raised =
    !isFold &&
    (raiseWager > 0 ||
      readNum(outcome.raiseMultiplier, 0) >= 1 ||
      outcome.raised === true);
  const flushHigh = pHand?.tie?.[0] ?? readInt(outcome.flushHighRank, 0);

  const ticksD =
    playerWonMain && raised && flushLength === 3 && flushHigh > 0 && flushHigh <= 8
      ? 1
      : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 18. Let It Ride (Diamonds Wing)
// ============================================================================
export const LETITRIDE_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2000,
  B: 10,
  C: 28,
  D: 18,
};

export const letitrideEvaluator: GameEvaluatorFn = (outcome) => {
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
  const bonus3Wager = readInt(
    bets.bonus3 ?? outcome.bonus3Bet ?? outcome.bonus3Wager ?? outcome.bonus3,
  );

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isAdvantage = Boolean(outcome.isAdvantage ?? outcome.isAdvantageMode);
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);

  const all5 = [...pCards, ...commCards];
  const best5 = all5.length >= 5 ? evaluateBest5FromPool(all5) : null;
  const handEval = outcome.handEval as { win?: boolean; mult?: number } | undefined;

  const minPairRank = isRigged ? 11 : isAdvantage ? 8 : 10;
  const isPayingFromCards =
    best5 !== null
      ? best5.category >= 2 || (best5.category === 1 && (best5.tie[0] ?? 0) >= minPairRank)
      : false;

  const playerWonMain =
    typeof handEval?.win === 'boolean'
      ? handEval.win
      : best5 !== null
        ? isPayingFromCards
        : Boolean(
            outcome.won === true ||
              outcome.mainWon === true ||
              summaryText.startsWith('WIN'),
          );

  // A [2000]: Win 2,000 profit on the main bet (max +50/round, round net profit > 0)
  const activeSpots = readInt(outcome.activeSpots, 0);
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const mainNetLir = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  let ticksA = 0;
  if (playerWonMain && roundHasNetProfit) {
    const rawProfit = Number.isFinite(mainNetLir)
      ? Math.max(0, Math.round(mainNetLir))
      : Math.max(0, readInt(outcome.mainBet, 0) || readInt(outcome.baseBet, 0) * (activeSpots > 0 ? activeSpots : 3));
    ticksA = Math.max(0, rawProfit);
  }

  // B [10]: Win 10 hands where all 3 bets ride to the river
  const allBetsRode =
    outcome.allBetsRode === true ||
    activeSpots === 3 ||
    (outcome.spot1Active === true && outcome.spot2Active === true);
  const ticksB = playerWonMain && allBetsRode ? 1 : 0;

  // C [28]: Win 28 3 Card Bonus payouts (evaluated on player's 3 hole cards)
  const sideResults = (outcome.sideResults ?? {}) as Record<string, SideResultLike>;
  const bonusEval = outcome.bonusEval as { win?: boolean } | undefined;
  const pBonusWin = pCards.length >= 3 ? evaluate3CardBonusCategory(pCards) >= 1 : false;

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
      pBonusWin)
  ) {
    ticksC = 1;
  }

  // D [18]: Win 18 hands letting Bet #1 ride with no pair and no 3-card flush
  const bet1Rode =
    outcome.spot1Active !== false &&
    Boolean(
      outcome.spot1Active === true ||
        outcome.bet1Rode === true ||
        outcome.letBet1Ride === true ||
        allBetsRode,
    );

  let hasNoPairNo3Flush = false;
  if (pCards.length >= 3) {
    const three = pCards.slice(0, 3);
    const ranks = three.map((c) => rankValueNoJokerAsAce(c.rank));
    const suits = three.map((c) => normalizeSuit(c.suit));
    const allRanksValid = ranks.every((r) => r > 0);
    const noPair = allRanksValid && new Set(ranks).size === 3;
    const allSuitsValid = suits.every((s) => s !== '');
    const no3CardFlush = allSuitsValid && new Set(suits).size > 1;
    hasNoPairNo3Flush = noPair && no3CardFlush;
  }

  const ticksD = playerWonMain && bet1Rode && hasNoPairNo3Flush ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 19. Video Poker (Diamonds Wing)
// ============================================================================
export const VIDEOPOKER_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 2000,
  B: 8,
  C: 28,
  D: 10,
};

interface EvaluatedVpHand {
  key: string;
  perCoin: number;
  winningIndices: number[];
}

function getVpPaytablePerCoin(key: string, isUnfairMode = false, isRiggedMode = false): number {
  switch (key) {
    case 'royalFlush':
      return 250;
    case 'straightFlush':
      return 50;
    case 'fourKind':
      return 25;
    case 'fullHouse':
      return isRiggedMode ? 6 : isUnfairMode ? 8 : 9;
    case 'flush':
      return isRiggedMode ? 5 : isUnfairMode ? 5 : 6;
    case 'straight':
      return 4;
    case 'threeKind':
      return 3;
    case 'twoPair':
      return isRiggedMode ? 1 : 2;
    case 'jacksOrBetter':
      return 1;
    default:
      return 0;
  }
}

function evaluateStandardVp5(
  cards: readonly CardLike[],
  isUnfairMode = false,
  isRiggedMode = false,
): EvaluatedVpHand {
  if (cards.length < 5) {
    return { key: 'none', perCoin: 0, winningIndices: [] };
  }
  const five = cards.slice(0, 5);
  const vals = five.map((c) => rankValueNoJokerAsAce(c.rank));
  const sortedVals = [...vals].sort((a, b) => b - a);
  const suits = five.map((c) => normalizeSuit(c.suit));
  const isFlush = suits[0] !== '' && suits.every((s) => s === suits[0]);

  let isStraight = false;
  let isRoyal = false;
  if (new Set(sortedVals).size === 5) {
    if (sortedVals[0] - sortedVals[4] === 4) {
      isStraight = true;
      if (sortedVals[0] === 14 && sortedVals[4] === 10) isRoyal = true;
    } else if (
      sortedVals[0] === 14 &&
      sortedVals[1] === 5 &&
      sortedVals[2] === 4 &&
      sortedVals[3] === 3 &&
      sortedVals[4] === 2
    ) {
      isStraight = true;
    }
  }

  const counts = new Map<number, number>();
  for (const v of vals) {
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  const freq = Array.from(counts.entries())
    .map(([val, count]) => ({ val, count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  const allIndices = [0, 1, 2, 3, 4];

  if (isFlush && isRoyal) {
    return { key: 'royalFlush', perCoin: getVpPaytablePerCoin('royalFlush', isUnfairMode, isRiggedMode), winningIndices: allIndices };
  }
  if (isFlush && isStraight) {
    return { key: 'straightFlush', perCoin: getVpPaytablePerCoin('straightFlush', isUnfairMode, isRiggedMode), winningIndices: allIndices };
  }
  if (freq[0].count === 4) {
    return {
      key: 'fourKind',
      perCoin: getVpPaytablePerCoin('fourKind', isUnfairMode, isRiggedMode),
      winningIndices: allIndices.filter((i) => vals[i] === freq[0].val),
    };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    return { key: 'fullHouse', perCoin: getVpPaytablePerCoin('fullHouse', isUnfairMode, isRiggedMode), winningIndices: allIndices };
  }
  if (isFlush) {
    return { key: 'flush', perCoin: getVpPaytablePerCoin('flush', isUnfairMode, isRiggedMode), winningIndices: allIndices };
  }
  if (isStraight) {
    return { key: 'straight', perCoin: getVpPaytablePerCoin('straight', isUnfairMode, isRiggedMode), winningIndices: allIndices };
  }
  if (freq[0].count === 3) {
    return {
      key: 'threeKind',
      perCoin: getVpPaytablePerCoin('threeKind', isUnfairMode, isRiggedMode),
      winningIndices: allIndices.filter((i) => vals[i] === freq[0].val),
    };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const pairVals = new Set([freq[0].val, freq[1].val]);
    return {
      key: 'twoPair',
      perCoin: getVpPaytablePerCoin('twoPair', isUnfairMode, isRiggedMode),
      winningIndices: allIndices.filter((i) => pairVals.has(vals[i])),
    };
  }
  if (freq[0].count === 2) {
    const minPairRank = isRiggedMode ? 12 : 11;
    if (freq[0].val >= minPairRank) {
      return {
        key: 'jacksOrBetter',
        perCoin: 1,
        winningIndices: allIndices.filter((i) => vals[i] === freq[0].val),
      };
    }
    return { key: 'lowPair', perCoin: 0, winningIndices: [] };
  }
  return { key: 'highCard', perCoin: 0, winningIndices: [] };
}

function evaluateVideoPoker5(
  cards: readonly CardLike[],
  isUnfairMode = false,
  isRiggedMode = false,
): EvaluatedVpHand {
  if (cards.length < 5) {
    return { key: 'none', perCoin: 0, winningIndices: [] };
  }
  const five = cards.slice(0, 5);
  const jIdx = five.findIndex((c) => isJokerCard(c));
  if (jIdx === -1) {
    return evaluateStandardVp5(five, isUnfairMode, isRiggedMode);
  }
  const existingKeys = new Set(
    five
      .filter((_, idx) => idx !== jIdx)
      .map((c) => `${normalizeRank(c.rank)}-${normalizeSuit(c.suit)}`),
  );
  const suits = ['s', 'h', 'd', 'c'] as const;
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
  let best: EvaluatedVpHand | null = null;
  let bestScore = -1;
  for (const s of suits) {
    for (const r of ranks) {
      if (existingKeys.has(`${r}-${s}`)) continue;
      const subCards = five.map((c, idx) => (idx === jIdx ? { rank: r, suit: s } : c));
      const ev = evaluateStandardVp5(subCards, isUnfairMode, isRiggedMode);
      const payScore = ev.perCoin * 100 + (ev.key === 'royalFlush' ? 50 : 0);
      if (!best || payScore > bestScore) {
        best = ev;
        bestScore = payScore;
      }
    }
  }
  return best ?? { key: 'highCard', perCoin: 0, winningIndices: [] };
}

function hydrateVpEval(
  explicit: { key?: string; perCoin?: number; winningIndices?: number[] } | undefined,
  cards: readonly CardLike[],
  isUnfair: boolean,
  isRigged: boolean,
): EvaluatedVpHand {
  if (explicit && typeof explicit.key === 'string') {
    const perCoin =
      typeof explicit.perCoin === 'number'
        ? explicit.perCoin
        : getVpPaytablePerCoin(explicit.key, isUnfair, isRigged);
    const derivedWinIdx =
      cards.length >= 5
        ? evaluateVideoPoker5(cards, isUnfair, isRigged).winningIndices
        : [];
    return {
      key: explicit.key,
      perCoin,
      winningIndices: Array.isArray(explicit.winningIndices)
        ? explicit.winningIndices
        : derivedWinIdx,
    };
  }
  return evaluateVideoPoker5(cards, isUnfair, isRigged);
}

function resolveVpHeldMask(
  outcome: Record<string, unknown>,
  dealtCards: readonly CardLike[],
  finalCards: readonly CardLike[],
): boolean[] | null {
  const rawHeld = Array.isArray(outcome.held)
    ? outcome.held
    : Array.isArray(outcome.vpHeld)
      ? outcome.vpHeld
      : null;
  if (rawHeld && rawHeld.length >= 5) {
    return rawHeld.slice(0, 5).map(Boolean);
  }
  if (Array.isArray(outcome.heldIndices)) {
    const set = new Set((outcome.heldIndices as unknown[]).map((x) => Math.trunc(Number(x))));
    return [0, 1, 2, 3, 4].map((i) => set.has(i));
  }
  if (dealtCards.length >= 5 && finalCards.length >= 5) {
    return [0, 1, 2, 3, 4].map((i) => {
      const a = dealtCards[i];
      const b = finalCards[i];
      if (!a || !b) return false;
      if (a.id && b.id) return a.id === b.id;
      return (
        normalizeRank(a.rank) === normalizeRank(b.rank) &&
        normalizeSuit(a.suit) === normalizeSuit(b.suit)
      );
    });
  }
  return null;
}

export const videopokerEvaluator: GameEvaluatorFn = (outcome) => {
  const isUnfair = Boolean(outcome.isUnfair ?? outcome.isUnfairMode);
  const isRigged = Boolean(outcome.isRigged ?? outcome.isRiggedMode);

  const finalCards = (
    Array.isArray(outcome.finalHand)
      ? outcome.finalHand
      : Array.isArray(outcome.vpHand)
        ? outcome.vpHand
        : Array.isArray(outcome.pCards)
          ? outcome.pCards
          : Array.isArray(outcome.playerCards)
            ? outcome.playerCards
            : Array.isArray(outcome.cards)
              ? outcome.cards
              : []
  ) as CardLike[];

  const dealtCards = (
    Array.isArray(outcome.dealtHand)
      ? outcome.dealtHand
      : Array.isArray(outcome.initialHand)
        ? outcome.initialHand
        : Array.isArray(outcome.beforeDrawHand)
          ? outcome.beforeDrawHand
          : Array.isArray(outcome.startingHand)
            ? outcome.startingHand
            : []
  ) as CardLike[];

  const finalEval = hydrateVpEval(
    (outcome.handEval ?? outcome.finalEval) as
      | { key?: string; perCoin?: number; winningIndices?: number[] }
      | undefined,
    finalCards,
    isUnfair,
    isRigged,
  );
  if (typeof outcome.handKey === 'string' && !outcome.handEval && !outcome.finalEval) {
    finalEval.key = outcome.handKey;
    finalEval.perCoin = getVpPaytablePerCoin(outcome.handKey, isUnfair, isRigged);
  }

  const dealtEval = hydrateVpEval(
    outcome.dealtEval as
      | { key?: string; perCoin?: number; winningIndices?: number[] }
      | undefined,
    dealtCards,
    isUnfair,
    isRigged,
  );
  if (typeof outcome.dealtHandKey === 'string' && !outcome.dealtEval) {
    dealtEval.key = outcome.dealtHandKey;
    dealtEval.perCoin = getVpPaytablePerCoin(outcome.dealtHandKey, isUnfair, isRigged);
  }

  const heldMask = resolveVpHeldMask(outcome, dealtCards, finalCards);
  const didDraw =
    typeof outcome.didDraw === 'boolean'
      ? outcome.didDraw
      : heldMask
        ? heldMask.some((h) => !h)
        : dealtCards.length > 0;

  // A [2000]: Win 2,000 profit on Two Pair, Three-of-a-Kind, Straight or Flush hands (max +50/round, round net profit > 0)
  const isMidTierFinal =
    finalEval.key === 'twoPair' ||
    finalEval.key === 'threeKind' ||
    finalEval.key === 'straight' ||
    finalEval.key === 'flush';
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  let ticksA = 0;
  if (isMidTierFinal && roundHasNetProfit) {
    const explicitVpNet = readNum(outcome.rawMainNet ?? outcome.mainNet ?? outcome.netProfit, NaN);
    let rawProfit = 0;
    if (Number.isFinite(explicitVpNet)) {
      rawProfit = Math.round(explicitVpNet);
    } else {
      const coins = Math.max(1, readInt(outcome.coins, 1));
      const coinValue = Math.max(1, readInt(outcome.coinValue, 5));
      const wager = readInt(outcome.wager ?? outcome.mainBet, coins * coinValue);
      const payoutCoins = readInt(outcome.payoutCoins, 0);
      if (payoutCoins > 0) {
        rawProfit = Math.round(payoutCoins * coinValue - wager);
      } else if (finalEval.perCoin > 0) {
        rawProfit = Math.round((finalEval.perCoin - 1) * coins * coinValue);
      }
    }
    ticksA = Math.max(0, rawProfit);
  }

  // B [8]: Hit 8 Full House or better hands; Full House and Quads count 1,
  //        Straight Flush and Royal Flush count 2
  const isFullHousePlusFinal =
    finalEval.key === 'fullHouse' ||
    finalEval.key === 'fourKind' ||
    finalEval.key === 'straightFlush' ||
    finalEval.key === 'royalFlush';
  const bigHandWeight =
    finalEval.key === 'straightFlush' || finalEval.key === 'royalFlush' ? 2 : 1;
  const ticksB = isFullHousePlusFinal ? bigHandWeight : 0;

  // C [28]: Convert 28 unmade dealt hands into a paying hand on the draw
  const dealtWasUnmade =
    dealtEval.key === 'highCard' || dealtEval.key === 'lowPair';
  const finalIsPaying = finalEval.perCoin > 0 || readInt(outcome.payoutCoins, 0) > 0;
  const ticksC = didDraw && dealtWasUnmade && finalIsPaying ? 1 : 0;

  // D [10]: Win after holding exactly one card of rank 10 or lower
  let ticksD = 0;
  if (finalIsPaying && heldMask) {
    const heldIndices = heldMask.reduce<number[]>((acc, held, idx) => {
      if (held) acc.push(idx);
      return acc;
    }, []);
    if (heldIndices.length === 1) {
      const heldCard = dealtCards[heldIndices[0]] ?? finalCards[heldIndices[0]];
      const heldVal = rankValueNoJokerAsAce(heldCard?.rank);
      if (heldVal > 0 && heldVal <= 10) {
        ticksD = 1;
      }
    }
  }

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 20. Keno (Diamonds Wing)
// ============================================================================
export const KENO_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 1800,
  B: 10,
  C: 28,
  D: 10,
};

const KENO_PAYOUTS_FAIR: Readonly<Record<number, Readonly<Record<number, number>>>> = {
  1: { 1: 3 },
  2: { 2: 12 },
  3: { 2: 1, 3: 42 },
  4: { 2: 1, 3: 3, 4: 120 },
  5: { 3: 1, 4: 12, 5: 800 },
  6: { 3: 1, 4: 3, 5: 75, 6: 1500 },
  7: { 4: 1, 5: 20, 6: 350, 7: 5000 },
  8: { 5: 10, 6: 80, 7: 1500, 8: 10000 },
  9: { 5: 5, 6: 45, 7: 300, 8: 4000, 9: 10000 },
  10: { 0: 5, 5: 2, 6: 20, 7: 140, 8: 1000, 9: 4500, 10: 10000 },
};

const KENO_PAYOUTS_UNFAIR: Readonly<Record<number, Readonly<Record<number, number>>>> = {
  1: { 1: 3 },
  2: { 2: 10 },
  3: { 2: 1, 3: 35 },
  4: { 2: 0.5, 3: 2, 4: 90 },
  5: { 3: 1, 4: 10, 5: 500 },
  6: { 3: 1, 4: 2, 5: 50, 6: 1000 },
  7: { 4: 1, 5: 12, 6: 200, 7: 2500 },
  8: { 5: 5, 6: 50, 7: 750, 8: 5000 },
  9: { 5: 3, 6: 25, 7: 150, 8: 2000, 9: 5000 },
  10: { 5: 1, 6: 10, 7: 60, 8: 400, 9: 2000, 10: 5000 },
};

export const kenoEvaluator: GameEvaluatorFn = (outcome) => {
  const isUnfair = Boolean(outcome.isUnfair ?? outcome.isUnfairMode);

  const selectedSpots = (
    Array.isArray(outcome.spots)
      ? outcome.spots
      : Array.isArray(outcome.selectedSpots)
        ? outcome.selectedSpots
        : Array.isArray(outcome.kenoSelectedSpots)
          ? outcome.kenoSelectedSpots
          : []
  )
    .map((n) => Math.trunc(Number(n)))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 80);

  const drawnNumbers = (
    Array.isArray(outcome.drawn)
      ? outcome.drawn
      : Array.isArray(outcome.drawnNumbers)
        ? outcome.drawnNumbers
        : Array.isArray(outcome.kenoDrawnNumbers)
          ? outcome.kenoDrawnNumbers
          : []
  )
    .map((n) => Math.trunc(Number(n)))
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= 80);

  const drawnSet = new Set(drawnNumbers);
  const spotsCount =
    selectedSpots.length > 0 ? selectedSpots.length : readInt(outcome.spotsCount, 0);
  const catches =
    selectedSpots.length > 0 && drawnNumbers.length > 0
      ? selectedSpots.filter((n) => drawnSet.has(n)).length
      : readInt(outcome.catches ?? outcome.catchesCount, 0);

  const wager = readNum(outcome.wager ?? outcome.mainBet ?? outcome.kenoWager, 0);
  const table = isUnfair ? KENO_PAYOUTS_UNFAIR : KENO_PAYOUTS_FAIR;
  const derivedMult = Number(table[spotsCount]?.[catches] ?? 0);

  const payoutReturnExplicit = readNum(outcome.payoutReturn, NaN);
  const mult =
    typeof outcome.mult === 'number' && Number.isFinite(outcome.mult)
      ? outcome.mult
      : Number.isFinite(payoutReturnExplicit) && wager > 0
        ? payoutReturnExplicit / wager
        : derivedMult;

  const payoutReturn = Number.isFinite(payoutReturnExplicit)
    ? payoutReturnExplicit
    : wager > 0 && mult > 0
      ? Math.round(wager * mult)
      : 0;

  const explicitNet = readNum(
    outcome.netProfit ?? outcome.rawMainNet ?? outcome.mainNet,
    NaN,
  );
  const netProfit = Number.isFinite(explicitNet)
    ? explicitNet
    : wager > 0
      ? payoutReturn - wager
      : mult > 1
        ? mult - 1
        : mult > 0
          ? 0
          : -1;

  const isNetWin = netProfit > 0 || mult > 1;

  // A [1800]: Win 1,800 profit on net-winning 6+ spot tickets (round net profit > 0)
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const ticksA =
    spotsCount >= 6 && isNetWin && roundHasNetProfit && netProfit > 0
      ? Math.round(netProfit)
      : 0;

  // B [10]: Hit 10 tickets paying at least 5-for-1
  const paysFiveForOneOrMore = mult >= 5 || (wager > 0 && payoutReturn >= wager * 5);
  const ticksB = paysFiveForOneOrMore ? 1 : 0;

  // C [28]: Win 28 net-winning 8–10 spot tickets split top/bottom with both halves catching 2+
  let splitTopBottomWithTwoEach = false;
  if (
    typeof outcome.topCatches === 'number' &&
    typeof outcome.bottomCatches === 'number'
  ) {
    splitTopBottomWithTwoEach =
      outcome.topCatches >= 2 && outcome.bottomCatches >= 2;
  } else if (selectedSpots.length > 0 && drawnNumbers.length > 0) {
    const topSpots = selectedSpots.filter((n) => n >= 1 && n <= 40);
    const bottomSpots = selectedSpots.filter((n) => n >= 41 && n <= 80);
    const topCatches = topSpots.filter((n) => drawnSet.has(n)).length;
    const bottomCatches = bottomSpots.filter((n) => drawnSet.has(n)).length;
    splitTopBottomWithTwoEach =
      topSpots.length >= 2 &&
      bottomSpots.length >= 2 &&
      topCatches >= 2 &&
      bottomCatches >= 2;
  }
  const ticksC =
    spotsCount >= 8 && spotsCount <= 10 && isNetWin && splitTopBottomWithTwoEach
      ? 1
      : 0;

  // D [10]: Hit 10 winning 10-spot tickets that caught no numbers
  const ticksD = spotsCount === 10 && catches === 0 && isNetWin ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

export const DIAMONDS_WING_OBJECTIVE_TARGETS: Readonly<
  Record<string, Record<ObjectiveType, number>>
> = {
  djwild: DJWILD_OBJECTIVE_TARGETS,
  paigow: PAIGOW_OBJECTIVE_TARGETS,
  highcardflush: HIGHCARDFLUSH_OBJECTIVE_TARGETS,
  letitride: LETITRIDE_OBJECTIVE_TARGETS,
  videopoker: VIDEOPOKER_OBJECTIVE_TARGETS,
  doubledoublebonus: VIDEOPOKER_OBJECTIVE_TARGETS,
  tripledoublebonus: VIDEOPOKER_OBJECTIVE_TARGETS,
  deuceswild: VIDEOPOKER_OBJECTIVE_TARGETS,
  keno: KENO_OBJECTIVE_TARGETS,
};

export const DIAMONDS_WING_EVALUATORS: Readonly<Record<string, GameEvaluatorFn>> = {
  djwild: djwildEvaluator,
  paigow: paigowEvaluator,
  highcardflush: highcardflushEvaluator,
  letitride: letitrideEvaluator,
  videopoker: videopokerEvaluator,
  doubledoublebonus: videopokerEvaluator,
  tripledoublebonus: videopokerEvaluator,
  deuceswild: videopokerEvaluator,
  keno: kenoEvaluator,
};
