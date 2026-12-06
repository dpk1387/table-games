import type { ObjectiveType } from '../types';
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
  powerMultiplier?: number;
  bet?: number;
  wager?: number;
  payout?: number;
  freeStake?: number;
  net?: number;
  profit?: number;
}

interface SlotLike {
  active?: boolean;
  hands?: GenericHandLike[];
  sideWagers?: Record<string, number>;
  sideResults?: Record<string, SideResultLike>;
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

function getRoundNetProfit(outcome: Record<string, unknown>, hands: readonly GenericHandLike[]): number | null {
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
  if (
    typeof outcome.mainReturns === 'number' &&
    typeof outcome.mainPlaced === 'number'
  ) {
    const sideNet =
      typeof outcome.sideReturns === 'number' && typeof outcome.sidePlaced === 'number'
        ? Math.round(outcome.sideReturns - outcome.sidePlaced)
        : 0;
    return Math.round(outcome.mainReturns - outcome.mainPlaced) + sideNet;
  }
  let hasExplicitHandNet = false;
  let handNetSum = 0;
  for (const h of hands) {
    if (typeof h.net === 'number' && Number.isFinite(h.net)) {
      hasExplicitHandNet = true;
      handNetSum += Math.round(h.net);
    } else if (typeof h.profit === 'number' && Number.isFinite(h.profit)) {
      hasExplicitHandNet = true;
      handNetSum += Math.round(h.profit);
    } else if (typeof h.payout === 'number' && Number.isFinite(h.payout)) {
      hasExplicitHandNet = true;
      const stake = Math.max(0, Number(h.bet ?? h.wager ?? 0) - Number(h.freeStake ?? 0));
      handNetSum += Math.round(h.payout - stake);
    }
  }
  return hasExplicitHandNet ? handNetSum : null;
}

function hasRoundNetProfit(outcome: Record<string, unknown>, hands: readonly GenericHandLike[]): boolean {
  const net = getRoundNetProfit(outcome, hands);
  return net === null ? true : net > 0;
}

function resolveHandProfit(hand: GenericHandLike): number {
  if (typeof hand.net === 'number' && Number.isFinite(hand.net)) {
    return Math.max(0, Math.round(hand.net));
  }
  if (typeof hand.profit === 'number' && Number.isFinite(hand.profit)) {
    return Math.max(0, Math.round(hand.profit));
  }
  if (typeof hand.payout === 'number' && Number.isFinite(hand.payout)) {
    const stake = Math.max(0, Number(hand.bet ?? hand.wager ?? 0) - Number(hand.freeStake ?? 0));
    return Math.max(0, Math.round(hand.payout - stake));
  }
  const stake = Math.max(0, Number(hand.bet ?? hand.wager ?? 0) - Number(hand.freeStake ?? 0));
  if (stake <= 0) return 0;
  if (isHandNaturalBlackjack(hand)) {
    return Math.round(stake * 1.5);
  }
  return Math.round(stake);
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
  if (hand.cards && hand.cards.length === 3) {
    const preCards = hand.cards.slice(0, hand.cards.length - 1);
    const info = calcHand(preCards, Boolean(hand.isSplit));
    return { total: info.total, isSoft: info.isSoft };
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
  A: 2400,
  B: 12,
  C: 50,
  D: 20,
};

const ALL_BJ_SIDE_BETS = ['pairs', 'twentyOne', 'sevens', 'buster', 'luckyLucky'] as const;

export const blackjackEvaluator: GameEvaluatorFn = (outcome) => {
  const hands = extractHands(outcome);
  const dealer = getDealerInfo(outcome);
  const roundHasNetProfit = hasRoundNetProfit(outcome, hands);

  let rawProfitA = 0;
  let ticksB = 0;
  let ticksD = 0;

  for (const hand of hands) {
    const won = isHandWin(hand);

    // A [2400]: Win 2,400 chips of profit on the main bet (every split hand counts,
    //           max +50/round, round must net a profit).
    if (roundHasNetProfit && won && !hand.isSurrendered) {
      rawProfitA += resolveHandProfit(hand);
    }

    // B [12]: Hit Natural Blackjacks (suited Ace + Jack of Spades counts as 2)
    if (isHandNaturalBlackjack(hand)) {
      ticksB += isSuitedAceJackOfSpades(hand) ? 2 : 1;
    }

    // D [20]: Win qualifying doubles or splits:
    //   1) Double on hard 4–8 or hard 12+
    //   2) Double on soft 18+ vs 9/10/A
    //   3) Split 10s
    //   4) Split 5s
    //   5) Split 4s vs 7–A
    //   A round counts at most 2 qualifying splits, however many times a hand is split.
    if (won) {
      let qualifiesD = hand.qualifyingDoubleOrSplit === true;

      if (!qualifiesD && (hand.isDoubled || hand.doubled)) {
        const pre = resolvePreDoubleState(hand);
        if (pre) {
          const doubleHard4to8 = !pre.isSoft && pre.total >= 4 && pre.total <= 8;
          const doubleHard12Plus = !pre.isSoft && pre.total >= 12;
          const doubleSoft18PlusVs9toA =
            pre.isSoft &&
            pre.total >= 18 &&
            isUpcard9ToA(dealer.upcardRank);
          if (doubleHard4to8 || doubleHard12Plus || doubleSoft18PlusVs9toA) {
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

  // A qualifying split can only count twice for one original hand.
  ticksD = Math.min(2, ticksD);

  const ticksA = roundHasNetProfit ? Math.min(50, rawProfitA) : 0;

  // C [50]: Win payouts on active side bets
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
  A: 2000,
  B: 10,
  C: 50,
  D: 15,
};

export const freebetEvaluator: GameEvaluatorFn = (outcome, currentObjectives) => {
  const hands = extractHands(outcome);
  const dealer = getDealerInfo(outcome);
  const roundHasNetProfit = hasRoundNetProfit(outcome, hands);

  let rawProfitA = 0;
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

    if (!won) continue;

    if (freeTokens >= 1) {
      // A [900]: Win 900 profit on main bet hands with >= 1 Free Bet token (max +50/round)
      if (roundHasNetProfit) {
        rawProfitA += resolveHandProfit(hand);
      }

      // B [10]: Win token hands where dealer finishes with 19, 20 or 21
      if (!dealer.isBust && [19, 20, 21].includes(dealer.total)) {
        ticksB += 1;
      }
    }

    // D [15]: Win hands after doubling a hard 4–8 or hard 12+, or after splitting 10s
    let qualifiesD = false;

    if (hand.isDoubled || hand.doubled) {
      const pre = resolvePreDoubleState(hand);
      if (pre && !pre.isSoft && ((pre.total >= 4 && pre.total <= 8) || pre.total >= 12)) {
        qualifiesD = true;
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
      if (['10', 'J', 'Q', 'K'].includes(rawSplitRank) || splitVal === 10) {
        qualifiesD = true;
      }
    }

    if (qualifiesD) {
      ticksD += 1;
    }
  }

  const ticksA = roundHasNetProfit ? Math.min(50, rawProfitA) : 0;

  // C [50]: 50 side-bet wins, at most 15 of them from TriLux, so at least 35 come
  //         from Pot of Gold. Capping the non-Pot-of-Gold wins enforces the split.
  const pogWins = countWinningSideBets(outcome, ['potOfGold']);
  const anySideWins = countWinningSideBets(outcome, ['potOfGold', 'triLux']);
  const otherWins = Math.max(0, anySideWins - pogWins);
  const prevOtherWins = Math.max(
    0,
    Math.trunc(Number(currentObjectives?.C?.metadata?.otherWins ?? 0)),
  );
  const allowedOtherWins = Math.max(0, Math.min(otherWins, 15 - prevOtherWins));
  const ticksC = pogWins + allowedOtherWins;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
    metadataUpdates: { C: { otherWins: prevOtherWins + allowedOtherWins } },
  });
};

// ============================================================================
// 3. Spanish 21
// ============================================================================
export const SPANISH21_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 1600,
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
  const roundHasNetProfit = hasRoundNetProfit(outcome, hands);

  let rawProfitA = 0;
  let ticksB = 0;
  let ticksD = 0;

  for (const hand of hands) {
    const oc = String(hand.outcome ?? '').toLowerCase();
    const isRescued = Boolean(hand.isRescued || hand.rescued || oc === 'rescue');
    const won = isHandWin(hand);
    const cardCount = hand.cards?.length ?? hand.cardCount ?? 0;

    // A [1000]: Win 1,000 profit on main bet using DAH, Rescue, or 5+ card hand (max +50/round)
    if (roundHasNetProfit && won && (Boolean(hand.doubledAfterHit) || isRescued || cardCount >= 5)) {
      rawProfitA += resolveHandProfit(hand);
    }

    if (won) {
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

      // D [10]: Win after a suboptimal hit (Hard 17+, Soft 18+) or a suboptimal
      //         double (Hard 4–8 against a dealer 7–A)
      let qualifiesD = false;

      if (!(hand.isDoubled || hand.doubled)) {
        for (let t = 17; t <= 21 && !qualifiesD; t++) {
          qualifiesD = didHitState(hand, t, false);
        }
        for (let t = 18; t <= 21 && !qualifiesD; t++) {
          qualifiesD = didHitState(hand, t, true);
        }
      }

      if (!qualifiesD && (hand.isDoubled || hand.doubled) && isUpcard7ToA(dealer.upcardRank)) {
        const pre = resolvePreDoubleState(hand);
        if (pre && !pre.isSoft && pre.total >= 4 && pre.total <= 8) {
          qualifiesD = true;
        }
      }

      if (qualifiesD) {
        ticksD += 1;
      }
    }
  }

  // A qualifying split can only count twice for one original hand.
  ticksD = Math.min(2, ticksD);

  const ticksA = roundHasNetProfit ? Math.min(50, rawProfitA) : 0;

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
  A: 1500,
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
  const roundHasNetProfit = hasRoundNetProfit(outcome, hands);

  let rawProfitA = 0;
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

    // A [1100]: Win 1,100 profit on main bet on switched hands (max +50/round)
    if (hasSwitched) {
      if (roundHasNetProfit) {
        rawProfitA += resolveHandProfit(hand);
      }

      // D [12]: Win individual hands after switching 19 or 20 into a 12–16 rescue
      if (isSwitchHandRescue19Or20To12_16(hand, idx, outcome)) {
        ticksD += 1;
      }
    }
  });

  const ticksA = roundHasNetProfit ? Math.min(50, rawProfitA) : 0;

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
  A: 2200,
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
  const roundHasNetProfit = hasRoundNetProfit(outcome, hands);

  if (won) {
    // A [1250]: Win 1,250 profit on main bet on doubled or redoubled hands (max +100/round)
    if (doublesUsed >= 1 && roundHasNetProfit) {
      const mainNetObj = (outcome.main as { net?: unknown } | undefined)?.net;
      const rawProfit =
        typeof outcome.rawMainNet === 'number' && Number.isFinite(outcome.rawMainNet)
          ? Math.round(outcome.rawMainNet)
          : typeof outcome.mainNet === 'number' && Number.isFinite(outcome.mainNet)
            ? Math.round(outcome.mainNet)
            : typeof mainNetObj === 'number' && Number.isFinite(mainNetObj)
              ? Math.round(mainNetObj)
              : hand
                ? resolveHandProfit(hand)
                : 0;
      ticksA = Math.min(100, Math.max(0, rawProfit));
    }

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
// 6. Power Blackjack (Spades Wing)
// ============================================================================
export const POWER_BLACKJACK_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 4000,
  B: 15,
  C: 40,
  D: 10,
};

const ALL_POWER_BJ_SIDE_BETS = ['anyPair', 'twentyOne', 'hot3', 'bustIt'] as const;

function resolvePowerMultiplier(hand: GenericHandLike): number {
  if (typeof hand.powerMultiplier === 'number' && Number.isFinite(hand.powerMultiplier)) {
    return Math.trunc(hand.powerMultiplier);
  }
  return 0;
}

export const powerblackjackEvaluator: GameEvaluatorFn = (outcome) => {
  const hands = extractHands(outcome);
  const dealer = getDealerInfo(outcome);
  const roundHasNetProfit = hasRoundNetProfit(outcome, hands);

  let ticksA = 0;
  let ticksB = 0;
  let ticksD = 0;

  for (const hand of hands) {
    const oc = String(hand.outcome ?? '').toLowerCase();
    const won = isHandWin(hand) && oc !== 'surrender' && oc !== 'rescue';
    if (!won) continue;

    const powerMult = resolvePowerMultiplier(hand);
    const poweredDown = powerMult >= 2 || Boolean(hand.isDoubled || hand.doubled);

    // A [4000]: Win 4,000 profit on hands where you powered down (2x, 3x, or 4x) (max +50/round, round net profit > 0)
    if (poweredDown && roundHasNetProfit) {
      ticksA += resolveHandProfit(hand);
    }

    // B [15]: Win 15 hands after a 3x or 4x and beat the dealer (if dealer busts, it does not count)
    const { total } = resolveHandTotalAndSoft(hand);
    if (powerMult >= 3 && !dealer.isBust && dealer.total > 0 && total > dealer.total) {
      ticksB += 1;
    }

    // D [10]: Win 10 hands after suboptimal power downs: 3x or 4x with (1) hard 12+, (2) soft 19+, or (3) hard 4–8
    if (powerMult >= 3) {
      const pre = resolvePreDoubleState(hand);
      if (pre) {
        const isHard12Plus = !pre.isSoft && pre.total >= 12;
        const isSoft19Plus = pre.isSoft && pre.total >= 19;
        const isHard4To8 = !pre.isSoft && pre.total >= 4 && pre.total <= 8;
        if (isHard12Plus || isSoft19Plus || isHard4To8) {
          ticksD += 1;
        }
      }
    }
  }

  ticksA = Math.min(50, ticksA);

  // C [40]: Win 40 side bet payouts (Any Pair, 21+3, Hot 3, Bust It)
  const ticksC =
    typeof outcome.featuredSideBetWins === 'number'
      ? Math.max(0, Math.trunc(outcome.featuredSideBetWins))
      : countWinningSideBets(outcome, ALL_POWER_BJ_SIDE_BETS);

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

export const SPADES_OBJECTIVE_TARGETS: Readonly<Record<string, Record<ObjectiveType, number>>> = {
  blackjack: BLACKJACK_OBJECTIVE_TARGETS,
  freebet: FREEBET_OBJECTIVE_TARGETS,
  spanish21: SPANISH21_OBJECTIVE_TARGETS,
  blackjackswitch: BLACKJACK_SWITCH_OBJECTIVE_TARGETS,
  doubledownmadness: DOUBLE_DOWN_MADNESS_OBJECTIVE_TARGETS,
  powerblackjack: POWER_BLACKJACK_OBJECTIVE_TARGETS,
};

export const SPADES_EVALUATORS: Readonly<Record<string, GameEvaluatorFn>> = {
  blackjack: blackjackEvaluator,
  freebet: freebetEvaluator,
  spanish21: spanish21Evaluator,
  blackjackswitch: blackjackSwitchEvaluator,
  doubledownmadness: doubleDownMadnessEvaluator,
  powerblackjack: powerblackjackEvaluator,
};
