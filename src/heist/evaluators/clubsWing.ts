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
  A: 75,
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

  // A [75]: Win hands by checking pre-flop and raising on the Flop or River
  let checkedPreflopAndRaisedPost = false;
  if (!isFold && (playWager > 0 || anteWager === 0)) {
    if (
      outcome.checkedPreflop !== false &&
      (raiseStreet === 'flop' || raiseStreet === 'river' || raiseStreet === 'turn')
    ) {
      checkedPreflopAndRaisedPost = true;
    } else if (outcome.checkedPreflop === true && raiseStreet !== 'preflop') {
      checkedPreflopAndRaisedPost = true;
    }
  }
  const ticksA = playerWonHand && checkedPreflopAndRaisedPost ? 1 : 0;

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
  A: 85,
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

function isQ64OrBetter(hand: Evaluated3CPHand): boolean {
  if (hand.category >= 1) return true;
  if (hand.tie.length >= 3) {
    return compareTieArrays(hand.tie, [12, 6, 4]) >= 0;
  }
  const q64Score = 12 * 4096 + 6 * 256 + 4 * 16;
  if (hand.score >= q64Score) return true;
  return hand.highVal >= 13;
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

  // A [85]: Beat a qualifying dealer with Q-6-4 or better
  const ticksA =
    !isFold &&
    raised &&
    dealerQualifies &&
    beatDealer &&
    pHand !== null &&
    isQ64OrBetter(pHand)
      ? 1
      : 0;

  // B [8]: Hit Three of a Kinds or better (Straight Flush or Mini Royal counts as 2)
  let ticksB = 0;
  if (!isFold && pHand && pHand.category >= 4) {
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
  A: 70,
  B: 5,
  C: 8,
  D: 10,
};

function resolveCaribbeanUpcardVals(
  outcome: Record<string, unknown>,
  dCards: readonly CardLike[],
): number[] {
  const explicit = outcome.dealerUpcard ?? outcome.upcard;
  if (explicit !== undefined && explicit !== null) {
    if (typeof explicit === 'object' && !Array.isArray(explicit)) {
      const v = rankValue((explicit as CardLike).rank);
      return v > 0 ? [v] : [];
    }
    const v = rankValue(explicit);
    return v > 0 ? [v] : [];
  }

  if (Array.isArray(outcome.dealerUpcards)) {
    return outcome.dealerUpcards
      .map((u) => (typeof u === 'object' && u ? rankValue((u as CardLike).rank) : rankValue(u)))
      .filter((v) => v > 0);
  }

  if (dCards.length > 0) {
    const hasHidden = dCards.some((c) => c?.hidden === true);
    const exposed = dCards.filter((c) => c?.hidden === false);
    if (hasHidden && exposed.length > 0) {
      return exposed.map((c) => rankValue(c.rank)).filter((v) => v > 0);
    }
    const firstVal = rankValue(dCards[0]?.rank);
    return firstVal > 0 ? [firstVal] : [];
  }

  return [];
}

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

  // A [70]: Beat a qualifying dealer with Ace-King high, One Pair or Two Pair
  const isAKHigh =
    pHand !== null &&
    pHand.category === 0 &&
    (pHand.tie[0] ?? 0) === 14 &&
    (pHand.tie[1] ?? 0) === 13;
  const isQualifyingAKToTwoPair =
    pHand !== null && (isAKHigh || pHand.category === 1 || pHand.category === 2);

  const ticksA =
    !isFold && dealerQualifies && beatDealer && isQualifyingAKToTwoPair ? 1 : 0;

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

  // D [10]: Win hands after a 2x raise with Jack-high or worse against a 7–10 upcard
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

  const upcardVals = resolveCaribbeanUpcardVals(outcome, dCards);
  const has7To10Upcard = upcardVals.some((v) => v >= 7 && v <= 10);

  const ticksD =
    playerWonMain && did2xRaise && isJackHighOrWorse && has7To10Upcard ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 13. Crazy 4 Poker (Clubs Wing)
// ============================================================================
export const CRAZY4POKER_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 95,
  B: 10,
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

  // A [95]: Win hands with a standard 1x Play raise (King-high or better)
  const isKingHighOrBetter =
    pHand !== null &&
    (pHand.category >= C4_CAT.PAIR ||
      (pHand.category === C4_CAT.HIGH && (pHand.tie[0] ?? 0) >= 13));

  const ticksA = playerWonMain && playMult === 1 && isKingHighOrBetter ? 1 : 0;

  // B [10]: Win hands with a 3x Play raise (Pair of Aces or better)
  const isPairOfAcesOrBetter =
    pHand !== null &&
    (pHand.category >= C4_CAT.TWO_PAIR ||
      (pHand.category === C4_CAT.PAIR &&
        (pHand.isPairOfAces || (pHand.tie[0] ?? 0) === 14)));

  const ticksB = playerWonMain && playMult === 3 && isPairOfAcesOrBetter ? 1 : 0;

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

  // D [14]: Win hands after a 1x Play raise with Jack-high or worse
  const isJackHighOrWorse =
    pHand !== null &&
    pHand.category === C4_CAT.HIGH &&
    (pHand.tie[0] ?? 0) > 0 &&
    (pHand.tie[0] ?? 0) <= 11;

  const ticksD = playerWonMain && playMult === 1 && isJackHighOrWorse ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 14. High Card Flush (Clubs Wing)
// ============================================================================
export const HIGHCARDFLUSH_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 85,
  B: 8,
  C: 14,
  D: 12,
};

interface EvaluatedFlushHand {
  length: number;
  suit: string | null;
  tie: number[];
  score: number;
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
    const tie = suited.map((c) => rankValue(c.rank)).sort((a, b) => b - a);
    const cand = { length: suited.length, suit, tie };
    if (
      !best ||
      cand.length > best.length ||
      (cand.length === best.length && compareTieArrays(cand.tie, best.tie) > 0)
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
      const v = rankValue(c.rank);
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
  explicit: EvalHandLike | undefined,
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

  const pHand = hydrateHcfHand(outcome.pHand as EvalHandLike | undefined, pCards);
  const dHand = hydrateHcfHand(outcome.dHand as EvalHandLike | undefined, dCards);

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
        : compareTieArrays(pHand.tie, dHand.tie)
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

  // A [85]: Win hands with a standard 3-card or 4-card Flush
  const ticksA = playerWonMain && (flushLength === 3 || flushLength === 4) ? 1 : 0;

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

export const CLUBS_WING_OBJECTIVE_TARGETS: Readonly<
  Record<string, Record<ObjectiveType, number>>
> = {
  ultimateth: ULTIMATETH_OBJECTIVE_TARGETS,
  threecard: THREECARD_OBJECTIVE_TARGETS,
  caribbeanstud: CARIBBEANSTUD_OBJECTIVE_TARGETS,
  crazy4poker: CRAZY4POKER_OBJECTIVE_TARGETS,
  highcardflush: HIGHCARDFLUSH_OBJECTIVE_TARGETS,
};

export const CLUBS_WING_EVALUATORS: Readonly<Record<string, GameEvaluatorFn>> = {
  ultimateth: ultimatethEvaluator,
  threecard: threecardEvaluator,
  caribbeanstud: caribbeanstudEvaluator,
  crazy4poker: crazy4pokerEvaluator,
  highcardflush: highcardflushEvaluator,
};
