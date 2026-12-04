import type { GameObjectiveProgress, ObjectiveType } from '../types';
import type { GameEvaluatorFn, GameEvaluatorResult } from './evaluatorEngine';

interface CardLike {
  rank?: string | number;
  suit?: string;
  hidden?: boolean;
}

interface HandTotalInfo {
  total: number;
  isSoft: boolean;
  isBlackjack: boolean;
  isBust: boolean;
}

interface SideResultLike {
  win?: boolean;
  won?: boolean;
  key?: string;
  multiplier?: number;
  net?: number;
}

interface GenericHandLike {
  cards?: CardLike[];
  cardCount?: number;
  total?: number;
  isSoft?: boolean;
  isBlackjack?: boolean;
  isNaturalBlackjack?: boolean;
  isNatural?: boolean;
  isSplit?: boolean;
  isDoubled?: boolean;
  doubled?: boolean;
  doubledAfterHit?: boolean;
  isRescued?: boolean;
  rescued?: boolean;
  isSurrendered?: boolean;
  won?: boolean;
  push?: boolean;
  outcome?: string;
  freeTokens?: number;
  isFreeDouble?: boolean;
  isFreeSplit?: boolean;
  is678Or777?: boolean;
  isSuitedAceJackSpades?: boolean;
  preDoubleTotal?: number;
  preDoubleIsSoft?: boolean;
  doubledFromTotal?: number;
  doubledFromSoft?: boolean;
  splitRank?: string | number;
  splitPairRank?: string | number;
  splitPairValue?: number;
  qualifyingDoubleOrSplit?: boolean;
  hitOnHard17?: boolean;
  hitOnSoft18?: boolean;
  hitOnSoft19?: boolean;
  hitTotals?: Array<{ total?: number; isSoft?: boolean }>;
  hitStates?: Array<{ total?: number; isSoft?: boolean }>;
  actionHistory?: Array<{ action?: string; total?: number; isSoft?: boolean }>;
  preSwitchTotal?: number;
  postSwitchTotal?: number;
  beforeSwitchTotal?: number;
  afterSwitchTotal?: number;
  preSwitchCards?: CardLike[];
  postSwitchCards?: CardLike[];
  switched19Or20To12_16?: boolean;
  switchedFrom19Or20ToRescue?: boolean;
  doublesUsed?: number;
}

interface SlotLike {
  active?: boolean;
  hands?: GenericHandLike[];
  sideWagers?: Record<string, number>;
  sideResults?: Record<string, SideResultLike>;
}

interface RouletteBetLike {
  type?: string;
  numbers?: Array<string | number>;
  wager?: number;
  label?: string;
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

function normalizeRank(rank: unknown): string {
  if (rank == null) return '';
  const s = String(rank).trim().toUpperCase();
  if (s === 'T') return '10';
  return s;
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

function rankValue(rank: unknown): number {
  const r = normalizeRank(rank);
  if (r === 'A') return 11;
  if (r === 'K' || r === 'Q' || r === 'J' || r === '10') return 10;
  const n = Number(r);
  return Number.isFinite(n) ? n : 0;
}

function calcHand(cards: readonly CardLike[] | undefined, isSplit = false): HandTotalInfo {
  if (!cards || cards.length === 0) {
    return { total: 0, isSoft: false, isBlackjack: false, isBust: false };
  }
  let sum = 0;
  let aces = 0;
  let visibleCount = 0;
  for (const c of cards) {
    if (!c || c.hidden === true) continue;
    visibleCount += 1;
    const r = normalizeRank(c.rank);
    if (r === 'A') {
      aces += 1;
      sum += 11;
    } else {
      sum += rankValue(r);
    }
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  const isSoft = aces > 0 && sum <= 21;
  const isBlackjack = !isSplit && cards.length === 2 && visibleCount === 2 && sum === 21;
  const isBust = sum > 21;
  return { total: sum, isSoft, isBlackjack, isBust };
}

function getDealerInfo(outcome: Record<string, unknown>): {
  total: number;
  isBust: boolean;
  upcardRank: string;
} {
  const dealerCards = Array.isArray(outcome.dealerCards)
    ? (outcome.dealerCards as CardLike[])
    : [];
  const computed = calcHand(dealerCards, false);

  const explicitTotal =
    typeof outcome.dealerTotal === 'number' && Number.isFinite(outcome.dealerTotal)
      ? Math.trunc(outcome.dealerTotal)
      : computed.total;

  const isBust =
    typeof outcome.dealerBusted === 'boolean'
      ? outcome.dealerBusted
      : typeof outcome.dealerBust === 'boolean'
        ? outcome.dealerBust
        : explicitTotal > 21;

  let upcardRank = '';
  if (outcome.dealerUpcard != null) {
    if (typeof outcome.dealerUpcard === 'object') {
      upcardRank = normalizeRank((outcome.dealerUpcard as CardLike).rank);
    } else {
      upcardRank = normalizeRank(outcome.dealerUpcard);
    }
  } else if (dealerCards[0]) {
    upcardRank = normalizeRank(dealerCards[0].rank);
  }

  return { total: explicitTotal, isBust, upcardRank };
}

function isUpcard7ToA(rank: string): boolean {
  return ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'].includes(rank);
}

function isUpcard9ToA(rank: string): boolean {
  return ['9', '10', 'J', 'Q', 'K', 'A'].includes(rank);
}

function isUpcard10OrA(rank: string): boolean {
  return ['10', 'J', 'Q', 'K', 'A'].includes(rank);
}

function isUpcardAce(rank: string): boolean {
  return rank === 'A';
}

function extractHands(outcome: Record<string, unknown>): GenericHandLike[] {
  if (Array.isArray(outcome.hands)) {
    return outcome.hands as GenericHandLike[];
  }
  if (Array.isArray(outcome.slots)) {
    const out: GenericHandLike[] = [];
    for (const slot of outcome.slots as SlotLike[]) {
      if (slot && slot.active !== false && Array.isArray(slot.hands)) {
        out.push(...slot.hands);
      }
    }
    return out;
  }
  if (Array.isArray(outcome.playerCards)) {
    return [
      {
        cards: outcome.playerCards as CardLike[],
        won: typeof outcome.won === 'boolean' ? outcome.won : undefined,
        outcome: typeof outcome.outcome === 'string' ? outcome.outcome : undefined,
        doublesUsed: typeof outcome.doublesUsed === 'number' ? outcome.doublesUsed : undefined,
      },
    ];
  }
  return [];
}

function isHandWin(hand: GenericHandLike): boolean {
  if (typeof hand.won === 'boolean') return hand.won;
  const oc = String(hand.outcome ?? '').toLowerCase();
  return ['win', 'bj', 'blackjack', 'suited bj', 'charlie', 'bonus', 'superbonus'].includes(oc);
}

function isHandNaturalBlackjack(hand: GenericHandLike): boolean {
  if (hand.isNaturalBlackjack === true) return true;
  const oc = String(hand.outcome ?? '').toLowerCase();
  if (oc === 'bj' || oc === 'blackjack' || oc === 'suited bj') {
    return !hand.isSplit && (hand.cards ? hand.cards.length === 2 : true);
  }
  if (hand.isBlackjack === true && !hand.isSplit) return true;
  if (hand.cards && hand.cards.length === 2 && !hand.isSplit) {
    return calcHand(hand.cards, false).isBlackjack;
  }
  return false;
}

function isSuitedAceJackOfSpades(hand: GenericHandLike): boolean {
  if (hand.isSuitedAceJackSpades === true) return true;
  if (!hand.cards || hand.cards.length !== 2) return false;
  const c1 = hand.cards[0];
  const c2 = hand.cards[1];
  if (!c1 || !c2) return false;
  if (normalizeSuit(c1.suit) !== 's' || normalizeSuit(c2.suit) !== 's') return false;
  const r1 = normalizeRank(c1.rank);
  const r2 = normalizeRank(c2.rank);
  return (r1 === 'A' && r2 === 'J') || (r1 === 'J' && r2 === 'A');
}

function resolveHandTotalAndSoft(hand: GenericHandLike): { total: number; isSoft: boolean } {
  const computed = calcHand(hand.cards, Boolean(hand.isSplit));
  const total =
    typeof hand.total === 'number' && Number.isFinite(hand.total)
      ? Math.trunc(hand.total)
      : computed.total;
  const isSoft = typeof hand.isSoft === 'boolean' ? hand.isSoft : computed.isSoft;
  return { total, isSoft };
}

function resolvePreDoubleState(hand: GenericHandLike): { total: number; isSoft: boolean } | null {
  if (typeof hand.preDoubleTotal === 'number' && Number.isFinite(hand.preDoubleTotal)) {
    return {
      total: Math.trunc(hand.preDoubleTotal),
      isSoft: Boolean(hand.preDoubleIsSoft),
    };
  }
  if (typeof hand.doubledFromTotal === 'number' && Number.isFinite(hand.doubledFromTotal)) {
    return {
      total: Math.trunc(hand.doubledFromTotal),
      isSoft: Boolean(hand.doubledFromSoft),
    };
  }
  if (hand.cards && hand.cards.length >= 2) {
    const preCards = hand.cards.slice(0, hand.cards.length - 1);
    if (preCards.length >= 1) {
      const info = calcHand(preCards, Boolean(hand.isSplit));
      return { total: info.total, isSoft: info.isSoft };
    }
  }
  return null;
}

function didHitState(
  hand: GenericHandLike,
  targetTotal: number,
  targetIsSoft: boolean,
): boolean {
  if (targetTotal === 17 && !targetIsSoft && hand.hitOnHard17 === true) return true;
  if (targetTotal === 18 && targetIsSoft && hand.hitOnSoft18 === true) return true;
  if (targetTotal === 19 && targetIsSoft && hand.hitOnSoft19 === true) return true;

  const stateLists = [hand.hitStates, hand.hitTotals].filter(Array.isArray) as Array<
    Array<{ total?: number; isSoft?: boolean }>
  >;
  for (const list of stateLists) {
    for (const s of list) {
      if (s && Math.trunc(Number(s.total)) === targetTotal && Boolean(s.isSoft) === targetIsSoft) {
        return true;
      }
    }
  }

  if (Array.isArray(hand.actionHistory)) {
    for (const entry of hand.actionHistory) {
      if (
        entry &&
        String(entry.action ?? '').toLowerCase() === 'hit' &&
        Math.trunc(Number(entry.total)) === targetTotal &&
        Boolean(entry.isSoft) === targetIsSoft
      ) {
        return true;
      }
    }
  }

  // Inspect card prefixes: any prefix length k (2 <= k < cards.length) had the target state
  // and was followed by a Hit (excluding the final draw if the hand finished with a Double).
  if (hand.cards && hand.cards.length >= 3) {
    const isDoubled = Boolean(hand.isDoubled || hand.doubled);
    const maxPrefix = isDoubled ? hand.cards.length - 2 : hand.cards.length - 1;
    for (let k = 2; k <= maxPrefix; k++) {
      const info = calcHand(hand.cards.slice(0, k), Boolean(hand.isSplit));
      if (info.total === targetTotal && info.isSoft === targetIsSoft) {
        return true;
      }
    }
  }

  return false;
}

function countWinningSideBets(
  outcome: Record<string, unknown>,
  allowedKeys: readonly string[],
): number {
  let wins = 0;
  const allowedSet = new Set(allowedKeys);
  const counted = new Set<string>();

  const checkContainer = (
    sideResults: Record<string, SideResultLike> | SideResultLike[] | undefined,
    sideWagers: Record<string, number> | undefined,
    prefix: string,
  ) => {
    if (!sideResults) return;
    if (Array.isArray(sideResults)) {
      for (const item of sideResults) {
        if (!item || !item.key || !allowedSet.has(item.key)) continue;
        const hasWin = Boolean(item.win || item.won || (typeof item.net === 'number' && item.net > 0));
        const wagerOk = !sideWagers || (sideWagers[item.key] ?? 0) > 0;
        if (hasWin && wagerOk) {
          const tag = `${prefix}:${item.key}`;
          if (!counted.has(tag)) {
            counted.add(tag);
            wins += 1;
          }
        }
      }
      return;
    }
    for (const key of allowedKeys) {
      const res = sideResults[key];
      if (!res) continue;
      const hasWin = Boolean(res.win || res.won || (typeof res.net === 'number' && res.net > 0));
      const wagerOk = !sideWagers || (sideWagers[key] ?? 0) > 0;
      if (hasWin && wagerOk) {
        const tag = `${prefix}:${key}`;
        if (!counted.has(tag)) {
          counted.add(tag);
          wins += 1;
        }
      }
    }
  };

  if (Array.isArray(outcome.slots)) {
    (outcome.slots as SlotLike[]).forEach((slot, idx) => {
      if (!slot || slot.active === false) return;
      checkContainer(slot.sideResults, slot.sideWagers, `slot${idx}`);
    });
  }

  checkContainer(
    outcome.sideResults as Record<string, SideResultLike> | SideResultLike[] | undefined,
    outcome.sideWagers as Record<string, number> | undefined,
    'root',
  );

  // Explicit side-bet win arrays / flags (avoid double-counting if already counted via sideResults)
  if (Array.isArray(outcome.winningSideBets)) {
    for (const k of outcome.winningSideBets) {
      const key = String(k);
      if (!allowedSet.has(key)) continue;
      if (!counted.has(`root:${key}`) && !counted.has(`slot0:${key}`)) {
        counted.add(`root:${key}`);
        wins += 1;
      }
    }
  }

  const flagAliases: Record<string, string[]> = {
    potOfGold: ['potOfGoldWin', 'potOfGoldWon'],
    triLux: ['triLuxWin', 'triLuxWon'],
    matchDealer: ['matchDealerWin', 'matchDealerWon'],
    push22: ['push22Win', 'push22Won', 'pushWon'],
    housemoney: ['houseMoneyWin', 'houseMoneyWon', 'housemoneyWin'],
    matchmaker: ['matchmakerWin', 'matchmakerWon'],
    war: ['warWin', 'warWon'],
    pairs: ['pairsWin', 'pairsWon'],
    twentyOne: ['twentyOneWin', 'twentyOneWon'],
    sevens: ['sevensWin', 'sevensWon'],
    buster: ['busterWin', 'busterWon'],
    luckyLucky: ['luckyLuckyWin', 'luckyLuckyWon'],
  };

  const rootWagers = outcome.sideWagers as Record<string, number> | undefined;

  for (const key of allowedKeys) {
    const aliases = flagAliases[key] ?? [`${key}Win`, `${key}Won`];
    const flagHit = aliases.some((a) => outcome[a] === true);
    const pushNetHit =
      key === 'push22' &&
      ((typeof outcome.push22Net === 'number' && outcome.push22Net > 0) ||
        (typeof outcome.pushNet === 'number' && outcome.pushNet > 0));
    const rootWagerOk = !rootWagers || (rootWagers[key] ?? 0) > 0;
    const pushBetOk =
      key !== 'push22' ||
      typeof outcome.push22Bet !== 'number' ||
      outcome.push22Bet > 0 ||
      pushNetHit;
    if (
      (flagHit || pushNetHit) &&
      rootWagerOk &&
      pushBetOk &&
      !counted.has(`root:${key}`) &&
      !counted.has(`slot0:${key}`)
    ) {
      counted.add(`root:${key}`);
      wins += 1;
    }
  }

  return wins;
}

// ============================================================================
// 1. Standard Blackjack
// ============================================================================
export const BLACKJACK_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 70,
  B: 12,
  C: 35,
  D: 15,
};

const ALL_BJ_SIDE_BETS = ['pairs', 'twentyOne', 'sevens', 'buster', 'luckyLucky'] as const;

export const blackjackEvaluator: GameEvaluatorFn = (outcome) => {
  const hands = extractHands(outcome);
  const dealer = getDealerInfo(outcome);

  let ticksA = 0;
  let ticksB = 0;
  let ticksD = 0;

  for (const hand of hands) {
    const won = isHandWin(hand);
    const { total, isSoft } = resolveHandTotalAndSoft(hand);

    // A [70]: Win by standing on Hard 12–16 against a dealer bust
    if (
      won &&
      dealer.isBust &&
      !hand.isDoubled &&
      !hand.doubled &&
      !hand.isSurrendered &&
      !isSoft &&
      total >= 12 &&
      total <= 16
    ) {
      ticksA += 1;
    }

    // B [12]: Hit Natural Blackjacks (suited Ace + Jack of Spades counts as 2)
    if (isHandNaturalBlackjack(hand)) {
      ticksB += isSuitedAceJackOfSpades(hand) ? 2 : 1;
    }

    // D [15]: Win qualifying doubles or splits:
    //   1) Double on hard 4–8
    //   2) Double on soft 18–20 vs 9/10/A
    //   3) Split 10s
    //   4) Split 5s
    //   5) Split 4s vs 7–A
    if (won) {
      let qualifiesD = hand.qualifyingDoubleOrSplit === true;

      if (!qualifiesD && (hand.isDoubled || hand.doubled)) {
        const pre = resolvePreDoubleState(hand);
        if (pre) {
          const doubleHard4to8 = !pre.isSoft && pre.total >= 4 && pre.total <= 8;
          const doubleSoft18to20Vs9toA =
            pre.isSoft &&
            pre.total >= 18 &&
            pre.total <= 20 &&
            isUpcard9ToA(dealer.upcardRank);
          if (doubleHard4to8 || doubleSoft18to20Vs9toA) {
            qualifiesD = true;
          }
        }
      }

      if (!qualifiesD && hand.isSplit) {
        const rawSplitRank = normalizeRank(
          hand.splitRank ?? hand.splitPairRank ?? hand.cards?.[0]?.rank,
        );
        const splitVal =
          typeof hand.splitPairValue === 'number'
            ? hand.splitPairValue
            : rankValue(rawSplitRank);

        const split10s =
          ['10', 'J', 'Q', 'K'].includes(rawSplitRank) || splitVal === 10;
        const split5s = rawSplitRank === '5' || splitVal === 5;
        const split4sVs7toA =
          (rawSplitRank === '4' || splitVal === 4) && isUpcard7ToA(dealer.upcardRank);

        if (split10s || split5s || split4sVs7toA) {
          qualifiesD = true;
        }
      }

      if (qualifiesD) {
        ticksD += 1;
      }
    }
  }

  // C [35]: Win payouts across featured side bets for this run
  const featuredRaw = Array.isArray(outcome.featuredSideBets)
    ? outcome.featuredSideBets
    : Array.isArray(outcome.activeSideBetTypes)
      ? outcome.activeSideBetTypes
      : [];
  const featured =
    featuredRaw.length > 0
      ? featuredRaw.map(String).filter((k) => (ALL_BJ_SIDE_BETS as readonly string[]).includes(k))
      : [...ALL_BJ_SIDE_BETS];

  const ticksC =
    typeof outcome.featuredSideBetWins === 'number'
      ? Math.max(0, Math.trunc(outcome.featuredSideBetWins))
      : countWinningSideBets(outcome, featured);

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 2. Free Bet Blackjack
// ============================================================================
export const FREEBET_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 65,
  B: 10,
  C: 30,
  D: 12,
};

export const freebetEvaluator: GameEvaluatorFn = (outcome) => {
  const hands = extractHands(outcome);
  const dealer = getDealerInfo(outcome);

  let ticksA = 0;
  let ticksB = 0;
  let ticksD = 0;

  for (const hand of hands) {
    const won = isHandWin(hand);
    const freeTokens = Math.max(
      0,
      Math.trunc(
        typeof hand.freeTokens === 'number'
          ? hand.freeTokens
          : hand.isFreeDouble || hand.isFreeSplit
            ? 1
            : 0,
      ),
    );

    if (!won || freeTokens < 1) continue;

    // A [65]: Win using >= 1 Free Bet token (2+ tokens counts as 2)
    ticksA += freeTokens >= 2 ? 2 : 1;

    // B [10]: Win token hands where dealer finishes with 19, 20 or 21
    if (!dealer.isBust && [19, 20, 21].includes(dealer.total)) {
      ticksB += 1;
    }

    // D [12]: Win token hands with a free double on hard 11 vs Ace,
    //         or by hitting hard 17 / soft 19
    let qualifiesD = false;
    const usedFreeDouble =
      hand.isFreeDouble === true ||
      Boolean((hand.isDoubled || hand.doubled) && freeTokens >= 1);

    if (usedFreeDouble && isUpcardAce(dealer.upcardRank)) {
      const pre = resolvePreDoubleState(hand);
      if (pre && !pre.isSoft && pre.total === 11) {
        qualifiesD = true;
      }
    }

    if (!qualifiesD) {
      if (didHitState(hand, 17, false) || didHitState(hand, 19, true)) {
        qualifiesD = true;
      }
    }

    if (qualifiesD) {
      ticksD += 1;
    }
  }

  // C [30]: Win Pot of Gold or TriLux payouts
  const ticksC = countWinningSideBets(outcome, ['potOfGold', 'triLux']);

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 3. Spanish 21
// ============================================================================
export const SPANISH21_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 50,
  B: 8,
  C: 30,
  D: 10,
};

function is678Or777Hand(hand: GenericHandLike): boolean {
  if (hand.is678Or777 === true) return true;
  if (!hand.cards || hand.cards.length !== 3) return false;
  const ranks = hand.cards.map((c) => normalizeRank(c.rank)).sort().join(',');
  return ranks === '6,7,8' || ranks === '7,7,7';
}

export const spanish21Evaluator: GameEvaluatorFn = (outcome) => {
  const hands = extractHands(outcome);
  const dealer = getDealerInfo(outcome);

  let ticksA = 0;
  let ticksB = 0;
  let ticksD = 0;

  for (const hand of hands) {
    const oc = String(hand.outcome ?? '').toLowerCase();
    const isRescued = Boolean(hand.isRescued || hand.rescued || oc === 'rescue');
    const won = isHandWin(hand);

    // A [50]: Win hands using Double Down After Hit or Double Down Rescue
    if (isRescued || (won && Boolean(hand.doubledAfterHit))) {
      ticksA += 1;
    }

    if (won) {
      const cardCount = hand.cards?.length ?? hand.cardCount ?? 0;
      const { total } = resolveHandTotalAndSoft(hand);
      const isBonus678or777 =
        is678Or777Hand(hand) &&
        !hand.isDoubled &&
        !hand.doubled &&
        (oc === 'bonus' || oc === 'superbonus' || total === 21 || hand.is678Or777 === true);

      // B [8]: 5+ card win (6-card = 2; 7+ or 6-7-8 / 7-7-7 bonus = 3)
      if (cardCount >= 7 || isBonus678or777) {
        ticksB += 3;
      } else if (cardCount === 6) {
        ticksB += 2;
      } else if (cardCount === 5) {
        ticksB += 1;
      }

      // D [10]: Win by hitting Hard 17 or Soft 18, or doubling Hard 8 against a dealer 7–A
      let qualifiesD = didHitState(hand, 17, false) || didHitState(hand, 18, true);

      if (!qualifiesD && (hand.isDoubled || hand.doubled) && isUpcard7ToA(dealer.upcardRank)) {
        const pre = resolvePreDoubleState(hand);
        if (pre && !pre.isSoft && pre.total === 8) {
          qualifiesD = true;
        }
      }

      if (qualifiesD) {
        ticksD += 1;
      }
    }
  }

  // C [30]: Win Match the Dealer payouts
  const ticksC =
    typeof outcome.matchDealerPayouts === 'number'
      ? Math.max(0, Math.trunc(outcome.matchDealerPayouts))
      : countWinningSideBets(outcome, ['matchDealer']);

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 4. Blackjack Switch
// ============================================================================
export const BLACKJACK_SWITCH_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 75,
  B: 8,
  C: 22,
  D: 12,
};

function isSwitchHandRescue19Or20To12_16(
  hand: GenericHandLike,
  idx: number,
  outcome: Record<string, unknown>,
): boolean {
  if (hand.switched19Or20To12_16 === true || hand.switchedFrom19Or20ToRescue === true) {
    return true;
  }

  let preTotal: number | null =
    typeof hand.preSwitchTotal === 'number' && Number.isFinite(hand.preSwitchTotal)
      ? Math.trunc(hand.preSwitchTotal)
      : typeof hand.beforeSwitchTotal === 'number' && Number.isFinite(hand.beforeSwitchTotal)
        ? Math.trunc(hand.beforeSwitchTotal)
        : null;

  let postTotal: number | null =
    typeof hand.postSwitchTotal === 'number' && Number.isFinite(hand.postSwitchTotal)
      ? Math.trunc(hand.postSwitchTotal)
      : typeof hand.afterSwitchTotal === 'number' && Number.isFinite(hand.afterSwitchTotal)
        ? Math.trunc(hand.afterSwitchTotal)
        : null;

  const preHandsArr = Array.isArray(outcome.preSwitchHands)
    ? (outcome.preSwitchHands as Array<{ cards?: CardLike[]; total?: number }>)
    : null;
  const postHandsArr = Array.isArray(outcome.postSwitchHands)
    ? (outcome.postSwitchHands as Array<{ cards?: CardLike[]; total?: number }>)
    : null;

  const preCards = hand.preSwitchCards ?? preHandsArr?.[idx]?.cards;
  const postCards = hand.postSwitchCards ?? postHandsArr?.[idx]?.cards;

  if (preTotal == null) {
    if (typeof preHandsArr?.[idx]?.total === 'number') {
      preTotal = Math.trunc(preHandsArr[idx].total!);
    } else if (Array.isArray(preCards) && preCards.length >= 2) {
      preTotal = calcHand(preCards, false).total;
    }
  }

  if (postTotal == null) {
    if (typeof postHandsArr?.[idx]?.total === 'number') {
      postTotal = Math.trunc(postHandsArr[idx].total!);
    } else if (Array.isArray(postCards) && postCards.length >= 2) {
      postTotal = calcHand(postCards, false).total;
    }
  }

  if (preTotal == null || postTotal == null) return false;

  // Values must really move: 19 or 20 -> 12..16 (and preTotal !== postTotal)
  return (preTotal === 19 || preTotal === 20) && postTotal >= 12 && postTotal <= 16 && preTotal !== postTotal;
}

export const blackjackSwitchEvaluator: GameEvaluatorFn = (outcome) => {
  const hands = extractHands(outcome);
  const hasSwitched = Boolean(outcome.hasSwitched);

  let ticksA = 0;
  let ticksD = 0;

  let winCount = 0;
  let has21InWin = false;

  hands.forEach((hand, idx) => {
    const won = isHandWin(hand);
    if (!won) return;

    winCount += 1;
    const { total } = resolveHandTotalAndSoft(hand);
    if (total === 21 || String(hand.outcome ?? '').toUpperCase() === 'BLACKJACK' || hand.isNatural) {
      has21InWin = true;
    }

    // A [75]: Win individual hands after switching your top cards
    if (hasSwitched) {
      ticksA += 1;

      // D [12]: Win individual hands after switching 19 or 20 into a 12–16 rescue
      if (isSwitchHandRescue19Or20To12_16(hand, idx, outcome)) {
        ticksD += 1;
      }
    }
  });

  // B [8]: Sweep both hands where at least one hand hits 21
  const ticksB = hands.length >= 2 && winCount === hands.length && has21InWin ? 1 : 0;

  // C [22]: Win Push 22 side-bet payouts
  const ticksC = countWinningSideBets(outcome, ['push22']);

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 5. Double Down Madness
// ============================================================================
export const DOUBLE_DOWN_MADNESS_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 95,
  B: 6,
  C: 32,
  D: 12,
};

const ALL_DDM_SIDE_BETS = ['push22', 'matchmaker', 'war', 'housemoney'] as const;

function collectDdmDoubleStates(
  outcome: Record<string, unknown>,
  hand: GenericHandLike | undefined,
  doublesUsed: number,
): Array<{ total: number; isSoft: boolean }> {
  const out: Array<{ total: number; isSoft: boolean }> = [];
  const rawList = Array.isArray(outcome.doubledStates)
    ? outcome.doubledStates
    : Array.isArray(outcome.doubleHistory)
      ? outcome.doubleHistory
      : null;

  if (rawList) {
    for (const item of rawList) {
      if (item && typeof (item as { total?: unknown }).total === 'number') {
        const entry = item as { total: number; isSoft?: boolean };
        out.push({ total: Math.trunc(entry.total), isSoft: Boolean(entry.isSoft) });
      }
    }
  }

  if (out.length === 0 && hand) {
    const pre = resolvePreDoubleState(hand);
    if (pre && doublesUsed >= 1) {
      // Only treat single-slice fallback as unambiguous when doublesUsed === 1 or explicit preDoubleTotal is provided
      if (
        typeof hand.preDoubleTotal === 'number' ||
        typeof hand.doubledFromTotal === 'number' ||
        doublesUsed === 1
      ) {
        out.push(pre);
      }
    }
  } else if (
    out.length === 0 &&
    typeof outcome.preDoubleTotal === 'number' &&
    Number.isFinite(outcome.preDoubleTotal)
  ) {
    out.push({
      total: Math.trunc(outcome.preDoubleTotal),
      isSoft: Boolean(outcome.preDoubleIsSoft),
    });
  }

  return out;
}

export const doubleDownMadnessEvaluator: GameEvaluatorFn = (outcome) => {
  const hands = extractHands(outcome);
  const hand = hands[0];
  const dealer = getDealerInfo(outcome);

  const mainOutcomeStr =
    typeof outcome.main === 'object' && outcome.main !== null
      ? String((outcome.main as { outcome?: unknown }).outcome ?? '').toUpperCase()
      : String(outcome.outcome ?? '').toUpperCase();

  const won =
    typeof outcome.won === 'boolean'
      ? outcome.won
      : (typeof outcome.rawMainNet === 'number' && outcome.rawMainNet > 0) ||
        (typeof outcome.mainNet === 'number' && outcome.mainNet > 0) ||
        ['WIN', 'BLACKJACK', 'SUITED BJ', 'CHARLIE'].includes(mainOutcomeStr) ||
        (hand ? isHandWin(hand) : false);

  const doublesUsed = Math.max(
    0,
    Math.trunc(
      typeof outcome.doublesUsed === 'number'
        ? outcome.doublesUsed
        : typeof hand?.doublesUsed === 'number'
          ? hand.doublesUsed
          : 0,
    ),
  );

  let ticksA = 0;
  let ticksB = 0;
  let ticksD = 0;

  if (won) {
    // A [95]: Execute winning Double Downs (2x counts as 2, 3+ counts as 3)
    if (doublesUsed >= 3) ticksA = 3;
    else if (doublesUsed === 2) ticksA = 2;
    else if (doublesUsed === 1) ticksA = 1;

    // B [6]: Re-double at least twice and beat a dealer 18, 19 or 20
    if (doublesUsed >= 2 && !dealer.isBust && [18, 19, 20].includes(dealer.total)) {
      ticksB = 1;
    }

    // D [12]: Win by doubling a hard 17–19, or a hard 12–16 against a 10 or Ace
    if (doublesUsed >= 1) {
      if (
        outcome.doubledHard17to19Or12to16vs10A === true ||
        outcome.doubledSuboptimal === true
      ) {
        ticksD = 1;
      } else {
        const states = collectDdmDoubleStates(outcome, hand, doublesUsed);
        const matchesD = states.some((st) => {
          if (st.isSoft) return false;
          if (st.total >= 17 && st.total <= 19) return true;
          if (st.total >= 12 && st.total <= 16 && isUpcard10OrA(dealer.upcardRank)) return true;
          return false;
        });
        if (matchesD) ticksD = 1;
      }
    }
  }

  // C [32]: Win payouts across featured side bets for this run
  const featuredRaw = Array.isArray(outcome.featuredSideBets)
    ? outcome.featuredSideBets
    : Array.isArray(outcome.offeredSides)
      ? outcome.offeredSides
      : [];
  const featured =
    featuredRaw.length > 0
      ? featuredRaw.map(String).filter((k) => (ALL_DDM_SIDE_BETS as readonly string[]).includes(k))
      : [...ALL_DDM_SIDE_BETS];

  const ticksC =
    typeof outcome.featuredSideBetWins === 'number'
      ? Math.max(0, Math.trunc(outcome.featuredSideBetWins))
      : countWinningSideBets(outcome, featured);

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// Game 2 (Included Spec): Roulette
// ============================================================================
export const ROULETTE_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 50,
  B: 4,
  C: 25,
  D: 12,
};

const ROULETTE_INSIDE_TYPES = new Set([
  'straight',
  'split',
  'street',
  'trio',
  'corner',
  'first4',
  'basket',
  'sixline',
  'green',
]);

function normalizeRouletteNumber(n: unknown): string {
  if (n == null) return '';
  return String(n).trim();
}

function getRouletteDozen(winStr: string): 1 | 2 | 3 | null {
  if (winStr === '0' || winStr === '00' || winStr === '000') return null;
  const num = Number(winStr);
  if (!Number.isInteger(num) || num < 1 || num > 36) return null;
  if (num <= 12) return 1;
  if (num <= 24) return 2;
  return 3;
}

export const rouletteEvaluator: GameEvaluatorFn = (
  outcome,
  currentObjectives?: Record<ObjectiveType, GameObjectiveProgress>,
) => {
  const rawBets = Array.isArray(outcome.bets)
    ? (outcome.bets as RouletteBetLike[])
    : Array.isArray(outcome.normalizedBets)
      ? (outcome.normalizedBets as RouletteBetLike[])
      : Array.isArray(outcome.rouletteBets)
        ? (outcome.rouletteBets as RouletteBetLike[])
        : [];

  const activeBets = rawBets.filter(
    (b) => b && (typeof b.wager !== 'number' || b.wager > 0),
  );

  const rawWin = outcome.winningNum ?? outcome.winningNumber ?? outcome.number;
  const winStr = normalizeRouletteNumber(rawWin);

  if (!winStr || activeBets.length === 0) {
    return emptyResult();
  }

  const allCoveredNumbers = new Set<string>();
  const insideBets: RouletteBetLike[] = [];
  const straightNumbers = new Set<string>();

  for (const bet of activeBets) {
    const nums = Array.isArray(bet.numbers) ? bet.numbers.map(normalizeRouletteNumber) : [];
    for (const n of nums) {
      if (n) allCoveredNumbers.add(n);
    }
    const bType = String(bet.type ?? '').toLowerCase();
    if (ROULETTE_INSIDE_TYPES.has(bType)) {
      insideBets.push(bet);
      if (bType === 'straight') {
        for (const n of nums) {
          if (n) straightNumbers.add(n);
        }
      }
    }
  }

  const winningInsideBets = insideBets.filter((b) =>
    (b.numbers ?? []).map(normalizeRouletteNumber).includes(winStr),
  );

  // A [50]: Win an inside bet covering <= 6 total numbers on that spin (+1; +2 if Straight-Up wins)
  let ticksA = 0;
  if (allCoveredNumbers.size > 0 && allCoveredNumbers.size <= 6 && winningInsideBets.length > 0) {
    const straightWon = winningInsideBets.some(
      (b) => String(b.type ?? '').toLowerCase() === 'straight',
    );
    ticksA = straightWon ? 2 : 1;
  }

  // B [4]: Full 3-Dozen Straight-Up cycle (1-12, 13-24, 25-36) using <= 2 Straight-Up numbers per spin
  // (+1 per completed 3-Dozen set; +2 if every hit in that cycle placed only 1 Straight-Up number)
  let ticksB = 0;
  let metaUpdateB: Record<string, unknown> | undefined;
  const dozen = getRouletteDozen(winStr);
  const straightHitWithTwoOrLess =
    straightNumbers.size >= 1 &&
    straightNumbers.size <= 2 &&
    straightNumbers.has(winStr);

  if (dozen !== null && straightHitWithTwoOrLess) {
    const prevMeta = currentObjectives?.B?.metadata ?? {};
    const hadAnyDozen = Boolean(prevMeta.d1 || prevMeta.d2 || prevMeta.d3);
    let d1 = Boolean(prevMeta.d1);
    let d2 = Boolean(prevMeta.d2);
    let d3 = Boolean(prevMeta.d3);
    let allSingleStraight = hadAnyDozen
      ? typeof prevMeta.allSingleStraight === 'boolean'
        ? prevMeta.allSingleStraight
        : true
      : true;

    const isSingleStraightNow = straightNumbers.size === 1;
    allSingleStraight = allSingleStraight && isSingleStraightNow;

    if (dozen === 1) d1 = true;
    else if (dozen === 2) d2 = true;
    else if (dozen === 3) d3 = true;

    if (d1 && d2 && d3) {
      ticksB = allSingleStraight ? 2 : 1;
      metaUpdateB = {
        d1: false,
        d2: false,
        d3: false,
        allSingleStraight: true,
        cyclesCompleted:
          (typeof prevMeta.cyclesCompleted === 'number' ? prevMeta.cyclesCompleted : 0) + 1,
      };
    } else {
      metaUpdateB = {
        d1,
        d2,
        d3,
        allSingleStraight,
        cyclesCompleted:
          typeof prevMeta.cyclesCompleted === 'number' ? prevMeta.cyclesCompleted : 0,
      };
    }
  }

  // C [25]: Win a spin where >= 2 overlapping inside bets hit simultaneously while covering <= 6 total numbers
  // (+1; +2 if winning number is 0, 00, or 000)
  let ticksC = 0;
  if (allCoveredNumbers.size > 0 && allCoveredNumbers.size <= 6) {
    const distinctWinningSpots = new Set(
      winningInsideBets.map(
        (b) =>
          `${String(b.type ?? '').toLowerCase()}:${(b.numbers ?? [])
            .map(normalizeRouletteNumber)
            .sort()
            .join(',')}`,
      ),
    );
    if (distinctWinningSpots.size >= 2) {
      const isZeroWin = winStr === '0' || winStr === '00' || winStr === '000';
      ticksC = isZeroWin ? 2 : 1;
    }
  }

  // D [12]: Win a spin while covering >= 25 numbers using Straight-Up bets only
  let ticksD = 0;
  const allStraightOnly = activeBets.every(
    (b) => String(b.type ?? '').toLowerCase() === 'straight',
  );
  if (allStraightOnly && straightNumbers.size >= 25 && straightNumbers.has(winStr)) {
    const hasExplicitNet =
      typeof outcome.rawMainNet === 'number' || typeof outcome.mainNet === 'number';
    const net =
      typeof outcome.rawMainNet === 'number'
        ? outcome.rawMainNet
        : typeof outcome.mainNet === 'number'
          ? outcome.mainNet
          : 1;
    if (!hasExplicitNet || net > 0) {
      ticksD = 1;
    }
  }

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
    metadataUpdates: metaUpdateB ? { B: metaUpdateB } : undefined,
  });
};

export const SPADES_OBJECTIVE_TARGETS: Readonly<Record<string, Record<ObjectiveType, number>>> = {
  blackjack: BLACKJACK_OBJECTIVE_TARGETS,
  freebet: FREEBET_OBJECTIVE_TARGETS,
  spanish21: SPANISH21_OBJECTIVE_TARGETS,
  blackjackswitch: BLACKJACK_SWITCH_OBJECTIVE_TARGETS,
  doubledownmadness: DOUBLE_DOWN_MADNESS_OBJECTIVE_TARGETS,
  roulette: ROULETTE_OBJECTIVE_TARGETS,
};

export const SPADES_EVALUATORS: Readonly<Record<string, GameEvaluatorFn>> = {
  blackjack: blackjackEvaluator,
  freebet: freebetEvaluator,
  spanish21: spanish21Evaluator,
  blackjackswitch: blackjackSwitchEvaluator,
  doubledownmadness: doubleDownMadnessEvaluator,
  roulette: rouletteEvaluator,
};
