import { CHIP_DENOMINATIONS, GAME_REGISTRY, MAX_PAID_SCOUTS } from './config';
import { getEffectiveLimits } from './modifierEngine';
import type { HeistRunState, WingId } from './types';

export interface HeistTableOverrides {
  gameId: string;
  wingId: WingId;
  minBet: number;
  maxBet: number;
  maxSideBet: number;
  chipDenominations: readonly [1, 5, 25];
  autoplayAllowed: boolean;
  sideBetSpots: Record<string, number>;
  peekCost: number;
  scoutsUsed: number;
  scoutsRemaining: number;
  isQuarantined: boolean;
  isActiveGameQuarantined: boolean;
  quarantineGameId: string | null;
  quarantineRoundsLeft: number;
  lockdownActive: boolean;
}

export function getHeistTableOverrides(
  state: HeistRunState,
  gameId: string,
  mainBetForSideCalc?: number,
): HeistTableOverrides {
  const limits = getEffectiveLimits(state, gameId, mainBetForSideCalc);
  const config = GAME_REGISTRY[gameId];
  const scoutsUsed = state.paidPeeksCount;
  const scoutsRemaining = Math.max(0, MAX_PAID_SCOUTS - scoutsUsed);

  return {
    gameId,
    wingId: limits.wingId,
    minBet: limits.minBet,
    maxBet: limits.maxBet,
    maxSideBet: limits.maxSideBet,
    chipDenominations: CHIP_DENOMINATIONS,
    autoplayAllowed: Boolean(config?.supportsAutoplay),
    sideBetSpots: limits.sideBetSpots,
    peekCost: limits.peekCost,
    scoutsUsed,
    scoutsRemaining,
    isQuarantined: limits.isQuarantined,
    isActiveGameQuarantined: limits.sideBetRequired,
    quarantineGameId: limits.quarantineGameId,
    quarantineRoundsLeft: limits.quarantineRoundsLeft,
    lockdownActive: limits.lockdownActive,
  };
}

type UnknownRecord = Record<string, unknown>;

const CRAPS_SIDE_KEYS = new Set([
  'propSeven',
  'propCraps',
  'prop11or3',
  'prop2or12',
  'horn',
  'horn2',
  'horn3',
  'horn11',
  'horn12',
  'hard4',
  'hard6',
  'hard8',
  'hard10',
  'allSmall',
  'allTall',
  'makeEmAll',
]);

const BJ_WIN_OUTCOMES = new Set([
  'win',
  'bj',
  'blackjack',
  'suited bj',
  'charlie',
  'bonus',
  'superbonus',
]);

const BJ_SPECIAL_OUTCOMES = new Set([
  'bj',
  'blackjack',
  'suited bj',
  'charlie',
  'bonus',
  'superbonus',
  'rescue',
]);

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readInt(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value);
  }
  return fallback;
}

function readOptInt(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value);
  }
  return undefined;
}

function readOptNum(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return undefined;
}

function sumNumericValues(obj: unknown, excludeKeys?: ReadonlySet<string>): number {
  if (!isRecord(obj)) return 0;
  let total = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (excludeKeys && excludeKeys.has(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) {
      total += Math.round(v);
    } else if (isRecord(v)) {
      total += sumNumericValues(v);
    }
  }
  return total;
}

function hasAnySideResultWin(sideResults: unknown): boolean {
  if (Array.isArray(sideResults)) {
    return sideResults.some(
      (r) =>
        isRecord(r) &&
        (r.win === true ||
          r.won === true ||
          String(r.outcome ?? '').toLowerCase() === 'win' ||
          readInt(r.net) > 0 ||
          readInt(r.profit) > 0),
    );
  }
  if (isRecord(sideResults)) {
    return Object.values(sideResults).some(
      (r) =>
        isRecord(r) &&
        (r.win === true ||
          r.won === true ||
          String(r.outcome ?? '').toLowerCase() === 'win' ||
          readInt(r.net) > 0 ||
          readInt(r.profit) > 0),
    );
  }
  return false;
}

function calcSimpleBjDealerTotal(cards: unknown): { total: number; isBust: boolean; upcard: unknown } {
  if (!Array.isArray(cards) || cards.length === 0) {
    return { total: 0, isBust: false, upcard: undefined };
  }
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (!isRecord(c) || c.hidden === true) continue;
    const rank = String(c.rank ?? '').trim().toUpperCase();
    if (rank === 'A') {
      aces += 1;
      sum += 11;
    } else if (rank === 'K' || rank === 'Q' || rank === 'J' || rank === '10' || rank === 'T') {
      sum += 10;
    } else {
      const n = Number(rank);
      if (Number.isFinite(n)) sum += n;
    }
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  return { total: sum, isBust: sum > 21, upcard: cards[0] };
}

function withVaultClassification(
  base: UnknownRecord,
  opts: {
    mainBet: number;
    sideBet: number;
    rawMainNet: number;
    rawSideNet: number;
    won?: boolean;
    isPush?: boolean;
    specialWin?: boolean;
    blackjack?: boolean;
    sideWon?: boolean;
  },
): UnknownRecord {
  const won = opts.won ?? opts.rawMainNet > 0;
  const sideWon = opts.sideWon ?? opts.rawSideNet > 0;
  const blackjack = opts.blackjack ?? false;
  const specialWin = opts.specialWin ?? (blackjack || sideWon);
  const totalBet = opts.mainBet + opts.sideBet;
  const isPush =
    opts.isPush ??
    (!won &&
      !sideWon &&
      !specialWin &&
      opts.rawMainNet === 0 &&
      opts.rawSideNet === 0 &&
      totalBet > 0 &&
      base.lost !== true);

  return {
    ...base,
    mainBet: opts.mainBet,
    sideBet: opts.sideBet,
    rawMainNet: opts.rawMainNet,
    rawSideNet: opts.rawSideNet,
    mainNet: opts.rawMainNet,
    sideNet: opts.rawSideNet,
    won,
    isWin: won,
    isPush,
    lost: !won && !sideWon && !specialWin && !isPush && (opts.rawMainNet < 0 || opts.rawSideNet < 0),
    specialWin,
    blackjack,
    sideWon,
  };
}

function adaptBlackjackFamily(raw: UnknownRecord): UnknownRecord {
  const slots = Array.isArray(raw.settledSlots)
    ? raw.settledSlots
    : Array.isArray(raw.slots)
      ? raw.slots
      : undefined;

  const hands: UnknownRecord[] = Array.isArray(raw.hands)
    ? raw.hands.filter(isRecord)
    : slots
      ? slots.flatMap((slot) =>
          isRecord(slot) && slot.active !== false && Array.isArray(slot.hands)
            ? slot.hands.filter(isRecord)
            : [],
        )
      : [];

  let computedMainBet = 0;
  let computedSideBet = 0;
  let computedMainReturn = 0;
  let anyBj = raw.blackjack === true;
  let anyHandWin = false;
  let anySpecial = false;
  let anySlotSideWin = hasAnySideResultWin(raw.sideResults);

  if (slots) {
    for (const slot of slots) {
      if (!isRecord(slot) || slot.active === false) continue;
      const slotInsurance = readInt(slot.insuranceBet);
      computedMainBet += slotInsurance;
      if (isRecord(slot.sideWagers)) {
        computedSideBet += sumNumericValues(slot.sideWagers);
      }
      if (hasAnySideResultWin(slot.sideResults)) {
        anySlotSideWin = true;
      }
      if (Array.isArray(slot.hands)) {
        for (const h of slot.hands) {
          if (!isRecord(h)) continue;
          const bet = readOptInt(h.bet) ?? readOptInt(h.wager) ?? readInt(slot.originalBet);
          computedMainBet += bet;
          if (typeof h.payout === 'number') computedMainReturn += Math.round(h.payout);
        }
      }
    }
  } else {
    for (const h of hands) {
      computedMainBet += readOptInt(h.bet) ?? readOptInt(h.wager) ?? 0;
      if (typeof h.payout === 'number') computedMainReturn += Math.round(h.payout);
    }
    if (isRecord(raw.sideWagers)) {
      computedSideBet += sumNumericValues(raw.sideWagers);
    }
  }

  for (const h of hands) {
    const oc = String(h.outcome ?? '').toLowerCase();
    if (h.won === true || BJ_WIN_OUTCOMES.has(oc)) anyHandWin = true;
    if (h.isNaturalBlackjack === true || h.isNatural === true || h.isBlackjack === true || oc === 'bj' || oc === 'blackjack' || oc === 'suited bj') {
      anyBj = true;
    }
    if (BJ_SPECIAL_OUTCOMES.has(oc)) anySpecial = true;
  }

  const mainPlaced = readOptInt(raw.mainPlaced);
  const sidePlaced = readOptInt(raw.sidePlaced);
  const mainReturns = readOptInt(raw.mainReturns);
  const sideReturns = readOptInt(raw.sideReturns);

  const mainBet = readOptInt(raw.mainBet) ?? mainPlaced ?? computedMainBet;
  const sideBet = readOptInt(raw.sideBet) ?? sidePlaced ?? computedSideBet;

  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(raw.mainNetDelta) ??
    (mainReturns !== undefined && mainPlaced !== undefined
      ? mainReturns - mainPlaced
      : computedMainReturn > 0 || mainBet > 0
        ? computedMainReturn - mainBet
        : 0);

  const rawSideNet =
    readOptInt(raw.rawSideNet) ??
    readOptInt(raw.sideNet) ??
    readOptInt(raw.sideNetDelta) ??
    (sideReturns !== undefined && sidePlaced !== undefined ? sideReturns - sidePlaced : 0);

  const dealerCards = Array.isArray(raw.dealerCards) ? raw.dealerCards : [];
  const dInfo = calcSimpleBjDealerTotal(dealerCards);

  const dealerTotal = readOptInt(raw.dealerTotal) ?? (dInfo.total > 0 ? dInfo.total : undefined);
  const dealerBusted =
    typeof raw.dealerBusted === 'boolean'
      ? raw.dealerBusted
      : typeof raw.dealerBust === 'boolean'
        ? raw.dealerBust
        : dealerTotal !== undefined
          ? dealerTotal > 21
          : dInfo.isBust;

  const normalized: UnknownRecord = {
    ...raw,
    ...(slots ? { slots } : {}),
    ...(hands.length > 0 ? { hands } : {}),
    ...(dealerCards.length > 0 ? { dealerCards } : {}),
    ...(raw.dealerUpcard !== undefined
      ? { dealerUpcard: raw.dealerUpcard }
      : dInfo.upcard !== undefined
        ? { dealerUpcard: dInfo.upcard }
        : {}),
    ...(dealerTotal !== undefined ? { dealerTotal } : {}),
    dealerBusted,
  };

  const sideWon = raw.sideWon === true || anySlotSideWin || rawSideNet > 0;
  const won = typeof raw.won === 'boolean' ? raw.won : anyHandWin || rawMainNet > 0;

  return withVaultClassification(normalized, {
    mainBet,
    sideBet,
    rawMainNet,
    rawSideNet,
    won,
    blackjack: anyBj,
    sideWon,
    specialWin: anyBj || anySpecial || sideWon,
  });
}

function adaptBlackjackSwitch(raw: UnknownRecord): UnknownRecord {
  const summary = isRecord(raw.summary) ? raw.summary : undefined;
  const rawHands = Array.isArray(raw.hands)
    ? raw.hands
    : Array.isArray(raw.finalHands)
      ? raw.finalHands
      : [];
  const summaryResults = Array.isArray(summary?.results)
    ? summary.results
    : Array.isArray(raw.results)
      ? raw.results
      : [];

  const hands = rawHands.map((h, idx) => {
    const handRec = isRecord(h) ? h : {};
    const resRec = isRecord(summaryResults[idx]) ? summaryResults[idx] : undefined;
    const outcome = handRec.outcome ?? resRec?.outcome;
    const net = handRec.net ?? resRec?.net;
    return {
      ...handRec,
      ...(outcome !== undefined ? { outcome } : {}),
      ...(net !== undefined ? { net } : {}),
    };
  });

  const dealerCards = Array.isArray(raw.dealerCards)
    ? raw.dealerCards
    : Array.isArray(raw.finalDealer)
      ? raw.finalDealer
      : [];
  const dInfo = calcSimpleBjDealerTotal(dealerCards);
  const dealerTotal =
    readOptInt(raw.dealerTotal) ??
    readOptInt(summary?.dealerTotal) ??
    (dInfo.total > 0 ? dInfo.total : undefined);

  const superBet = readInt(raw.superBet);
  const push22Bet = readInt(raw.push22Bet);
  const handBetSum = hands.reduce((s, h) => s + readInt((h as UnknownRecord).bet), 0);
  const mainBet = readOptInt(raw.mainBet) ?? (handBetSum > 0 ? handBetSum : readInt(raw.wager) * 2);
  const sideBet = readOptInt(raw.sideBet) ?? superBet + push22Bet;

  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(summary?.mainNet) ??
    0;

  const summarySideNet = summary
    ? readInt(summary.superNet) + readInt(summary.pushNet)
    : undefined;
  const rawSideNet =
    readOptInt(raw.rawSideNet) ??
    readOptInt(raw.sideNet) ??
    summarySideNet ??
    0;

  const pushWon = Boolean(
    raw.push22Win ??
      raw.pushWon ??
      summary?.pushWon ??
      (readInt(summary?.pushNet ?? raw.push22Net) > 0),
  );
  const superResult = isRecord(raw.superResult) ? raw.superResult : undefined;
  const superWon = Boolean(superResult?.win || readInt(summary?.superNet ?? raw.superNet) > 0);

  const existingSideResults = isRecord(raw.sideResults) ? raw.sideResults : {};
  const existingSideWagers = isRecord(raw.sideWagers) ? raw.sideWagers : {};

  const anyBj = hands.some((h) => {
    const oc = String((h as UnknownRecord).outcome ?? '').toUpperCase();
    return Boolean((h as UnknownRecord).isNatural || oc === 'BLACKJACK' || oc === 'BJ');
  });
  const anyHandWin = hands.some((h) => {
    const oc = String((h as UnknownRecord).outcome ?? '').toUpperCase();
    return (h as UnknownRecord).won === true || oc === 'WIN' || oc === 'BLACKJACK' || oc === 'BJ';
  });

  const normalized: UnknownRecord = {
    ...raw,
    hands,
    dealerCards,
    ...(dealerTotal !== undefined ? { dealerTotal } : {}),
    pushWon,
    push22Win: pushWon,
    push22Bet,
    sideWagers: {
      ...existingSideWagers,
      ...(superBet > 0 ? { superMatch: superBet } : {}),
      ...(push22Bet > 0 ? { push22: push22Bet } : {}),
    },
    sideResults: {
      ...existingSideResults,
      ...(superResult ? { superMatch: superResult } : {}),
      ...(push22Bet > 0 || pushWon
        ? {
            push22: {
              win: pushWon,
              net: readOptInt(summary?.pushNet ?? raw.push22Net) ?? (pushWon ? push22Bet : -push22Bet),
            },
          }
        : {}),
    },
  };

  const sideWon = rawSideNet > 0 || pushWon || superWon;
  const won = typeof raw.won === 'boolean' ? raw.won : anyHandWin || rawMainNet > 0;

  return withVaultClassification(normalized, {
    mainBet,
    sideBet,
    rawMainNet,
    rawSideNet,
    won,
    blackjack: anyBj,
    sideWon,
    specialWin: anyBj || sideWon,
  });
}

function adaptDoubleDownMadness(raw: UnknownRecord): UnknownRecord {
  const summary = isRecord(raw.summary) ? raw.summary : undefined;
  const mainObj = isRecord(raw.main)
    ? raw.main
    : isRecord(summary?.main)
      ? summary.main
      : undefined;

  const playerCards = Array.isArray(raw.playerCards)
    ? raw.playerCards
    : Array.isArray(raw.handCards)
      ? raw.handCards
      : [];
  const dealerCards = Array.isArray(raw.dealerCards)
    ? raw.dealerCards
    : Array.isArray(raw.finalDealerCards)
      ? raw.finalDealerCards
      : [];

  const sideBetsObj = isRecord(raw.sideBets)
    ? raw.sideBets
    : isRecord(raw.sides)
      ? raw.sides
      : undefined;
  const sideResultsRaw = raw.sideResults ?? summary?.sideResults;
  const insuranceBet = readInt(raw.insuranceBet);

  const mainBet =
    readOptInt(raw.mainBet) ??
    readOptInt(raw.finalStake) ??
    readOptInt(raw.stake) ??
    readOptInt(raw.wager) ??
    0;

  const sideBet =
    readOptInt(raw.sideBet) ??
    (sideBetsObj ? sumNumericValues(sideBetsObj) : 0) + insuranceBet;

  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(summary?.mainNet) ??
    readOptInt(mainObj?.net) ??
    0;

  const rawSideNet =
    readOptInt(raw.rawSideNet) ??
    readOptInt(raw.sideNet) ??
    readOptInt(summary?.sideNet) ??
    0;

  const push22Net = readInt(raw.push22Net ?? summary?.push22Net);
  const push22EntryWin = push22Net > 0 || raw.push22Win === true;

  const existingSideWagers = isRecord(raw.sideWagers) ? raw.sideWagers : {};
  const mappedSideWagers: UnknownRecord = { ...existingSideWagers };
  if (sideBetsObj) {
    for (const key of ['push22', 'matchmaker', 'war', 'housemoney']) {
      const val = readInt(sideBetsObj[key]);
      if (val > 0) mappedSideWagers[key] = val;
    }
  }

  const dInfo = calcSimpleBjDealerTotal(dealerCards);
  const dealerTotal =
    readOptInt(raw.dealerTotal) ??
    readOptInt(summary?.dealerTotal) ??
    (dInfo.total > 0 ? dInfo.total : undefined);

  const outcomeStr = String(mainObj?.outcome ?? raw.outcome ?? '').toUpperCase();
  const isBj =
    Boolean(mainObj?.natural) ||
    outcomeStr === 'BLACKJACK' ||
    outcomeStr === 'SUITED BJ';
  const doublesUsed = readInt(raw.doublesUsed);
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : rawMainNet > 0 || ['WIN', 'BLACKJACK', 'SUITED BJ', 'CHARLIE'].includes(outcomeStr);
  const sideWon =
    rawSideNet > 0 || push22EntryWin || hasAnySideResultWin(sideResultsRaw);

  const normalized: UnknownRecord = {
    ...raw,
    playerCards,
    dealerCards,
    ...(dealerTotal !== undefined ? { dealerTotal } : {}),
    ...(mainObj ? { main: mainObj } : {}),
    ...(outcomeStr ? { outcome: mainObj?.outcome ?? raw.outcome } : {}),
    ...(sideResultsRaw !== undefined ? { sideResults: sideResultsRaw } : {}),
    ...(Object.keys(mappedSideWagers).length > 0 ? { sideWagers: mappedSideWagers } : {}),
    ...(push22Net !== 0 ? { push22Net } : {}),
    ...(push22EntryWin ? { push22Win: true } : {}),
    ...(Array.isArray(raw.featuredSideBets)
      ? {}
      : Array.isArray(raw.offeredSides)
        ? { featuredSideBets: raw.offeredSides }
        : {}),
    doublesUsed,
  };

  return withVaultClassification(normalized, {
    mainBet,
    sideBet,
    rawMainNet,
    rawSideNet,
    won,
    blackjack: isBj,
    sideWon,
    specialWin: isBj || sideWon || (won && doublesUsed >= 2),
  });
}

function adaptBaccarat(raw: UnknownRecord): UnknownRecord {
  const mainBets = isRecord(raw.mainBets)
    ? raw.mainBets
    : isRecord(raw.normMain)
      ? raw.normMain
      : {};
  const sideBets = isRecord(raw.sideBets)
    ? raw.sideBets
    : isRecord(raw.normSide)
      ? raw.normSide
      : {};

  const finalPCards = Array.isArray(raw.finalPCards)
    ? raw.finalPCards
    : Array.isArray(raw.playerCards)
      ? raw.playerCards
      : [];
  const finalBCards = Array.isArray(raw.finalBCards)
    ? raw.finalBCards
    : Array.isArray(raw.bankerCards)
      ? raw.bankerCards
      : [];

  const totalMain = readOptInt(raw.totalMain);
  const sidePlaced = readOptInt(raw.sidePlaced);
  const mainReturns = readOptInt(raw.mainReturns);
  const sideReturns = readOptInt(raw.sideReturns);

  const mainBet = readOptInt(raw.mainBet) ?? totalMain ?? sumNumericValues(mainBets);
  const sideBet = readOptInt(raw.sideBet) ?? sidePlaced ?? sumNumericValues(sideBets);

  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(raw.mainNetDelta) ??
    (mainReturns !== undefined ? mainReturns - mainBet : 0);

  const rawSideNet =
    readOptInt(raw.rawSideNet) ??
    readOptInt(raw.sideNet) ??
    readOptInt(raw.sideNetDelta) ??
    (sideReturns !== undefined ? sideReturns - sideBet : 0);

  const won = typeof raw.won === 'boolean' ? raw.won : rawMainNet > 0;
  const sideWon =
    raw.sideWon === true || rawSideNet > 0 || hasAnySideResultWin(raw.sideResults);
  const isNaturalWin = Boolean(raw.isNatural && won);

  const normalized: UnknownRecord = {
    ...raw,
    finalPCards,
    finalBCards,
    mainBets,
    sideBets,
  };

  return withVaultClassification(normalized, {
    mainBet,
    sideBet,
    rawMainNet,
    rawSideNet,
    won,
    sideWon,
    specialWin: sideWon || isNaturalWin,
  });
}

function adaptRoulette(raw: UnknownRecord): UnknownRecord {
  const bets = Array.isArray(raw.bets)
    ? raw.bets
    : Array.isArray(raw.normalizedBets)
      ? raw.normalizedBets
      : Array.isArray(raw.rouletteBets)
        ? raw.rouletteBets
        : [];

  const wagerFromBets = bets.reduce(
    (sum, b) => sum + (isRecord(b) ? readInt(b.wager) : 0),
    0,
  );
  const mainBet = readOptInt(raw.mainBet) ?? readOptInt(raw.totalWager) ?? wagerFromBets;
  const sideBet = readOptInt(raw.sideBet) ?? 0;

  const totalPayout = readOptInt(raw.totalPayout);
  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(raw.netWin) ??
    readOptInt(raw.netProfit) ??
    (totalPayout !== undefined ? totalPayout - mainBet : 0);
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const winningNum = raw.winningNum ?? raw.winningNumber ?? raw.number;
  const winStr = winningNum != null ? String(winningNum).trim() : '';
  const hitSpecialSpot =
    winStr !== '' &&
    bets.some(
      (b) =>
        isRecord(b) &&
        ['straight', 'split', 'street', 'trio', 'basket', 'green'].includes(
          String(b.type ?? '').toLowerCase(),
        ) &&
        Array.isArray(b.numbers) &&
        b.numbers.map((n) => String(n).trim()).includes(winStr),
    );

  const won = typeof raw.won === 'boolean' ? raw.won : rawMainNet > 0;

  const normalized: UnknownRecord = {
    ...raw,
    bets,
    ...(winningNum !== undefined ? { winningNum } : {}),
  };

  return withVaultClassification(normalized, {
    mainBet,
    sideBet,
    rawMainNet,
    rawSideNet,
    won,
    specialWin: won && hitSpecialSpot,
  });
}

function adaptCraps(raw: UnknownRecord): UnknownRecord {
  const res = isRecord(raw.res) ? raw.res : undefined;
  const bets = isRecord(raw.bets)
    ? raw.bets
    : isRecord(raw.activeSoloBets)
      ? raw.activeSoloBets
      : isRecord(raw.activeBets)
        ? raw.activeBets
        : {};

  let computedMainBet = 0;
  let computedSideBet = 0;
  for (const [k, v] of Object.entries(bets)) {
    if (CRAPS_SIDE_KEYS.has(k)) {
      computedSideBet += readInt(v);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      computedMainBet += Math.round(v);
    } else if (isRecord(v)) {
      computedMainBet += sumNumericValues(v);
    }
  }

  const mainBet = readOptInt(raw.mainBet) ?? computedMainBet;
  const sideBet = readOptInt(raw.sideBet) ?? computedSideBet;
  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(res?.mainNet) ??
    0;
  const rawSideNet =
    readOptInt(raw.rawSideNet) ??
    readOptInt(raw.sideNet) ??
    readOptInt(res?.sideNet) ??
    0;

  const outcomeNotes = Array.isArray(raw.outcomeNotes)
    ? raw.outcomeNotes.map(String)
    : Array.isArray(res?.outcomeNotes)
      ? res.outcomeNotes.map(String)
      : [];

  const d1 = readInt(raw.d1);
  const d2 = readInt(raw.d2);
  const sum = readOptInt(raw.sum) ?? (d1 > 0 && d2 > 0 ? d1 + d2 : 0);
  const pointBeforeRoll =
    raw.pointBeforeRoll !== undefined ? raw.pointBeforeRoll : raw.pointBefore ?? null;

  const won = typeof raw.won === 'boolean' ? raw.won : rawMainNet > 0 || raw.passPointMade === true;
  const sideWon = raw.sideWon === true || rawSideNet > 0;

  const lostIndicator = outcomeNotes.some((n) =>
    /seven\s*out|craps\s*lose|lost|miss/i.test(n),
  );
  const isPush =
    !won &&
    !sideWon &&
    rawMainNet === 0 &&
    rawSideNet === 0 &&
    mainBet + sideBet > 0 &&
    !lostIndicator;

  const normalized: UnknownRecord = {
    ...raw,
    bets,
    d1,
    d2,
    sum,
    isHard: typeof raw.isHard === 'boolean' ? raw.isHard : d1 > 0 && d1 === d2,
    pointBeforeRoll,
    outcomeNotes,
    ...(raw.hitsTracker !== undefined
      ? {}
      : raw.nextHitsTracker !== undefined
        ? { hitsTracker: raw.nextHitsTracker }
        : {}),
  };

  return withVaultClassification(normalized, {
    mainBet,
    sideBet,
    rawMainNet,
    rawSideNet,
    won,
    sideWon,
    specialWin: sideWon,
    isPush,
  });
}

function adaptSicBo(raw: UnknownRecord): UnknownRecord {
  const bets = Array.isArray(raw.bets)
    ? raw.bets
    : Array.isArray(raw.normalizedBets)
      ? raw.normalizedBets
      : Array.isArray(raw.sicboBets)
        ? raw.sicboBets
        : [];
  const dice = Array.isArray(raw.dice)
    ? raw.dice
    : Array.isArray(raw.finalDice)
      ? raw.finalDice
      : [];

  const wagerFromBets = bets.reduce(
    (sum, b) => sum + (isRecord(b) ? readInt(b.wager) : 0),
    0,
  );
  const mainBet = readOptInt(raw.mainBet) ?? readOptInt(raw.totalWager) ?? wagerFromBets;
  const sideBet = readOptInt(raw.sideBet) ?? 0;

  const totalPayout = readOptInt(raw.totalPayout);
  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(raw.netWin) ??
    readOptInt(raw.netProfit) ??
    (totalPayout !== undefined ? totalPayout - mainBet : 0);
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const isTriple =
    dice.length === 3 && dice[0] === dice[1] && dice[1] === dice[2];
  const won = typeof raw.won === 'boolean' ? raw.won : rawMainNet > 0;
  const hasSpecificWin =
    won &&
    (isTriple ||
      bets.some(
        (b) =>
          isRecord(b) &&
          ['triple', 'anytriple', 'double', 'total'].includes(String(b.type ?? '').toLowerCase()),
      ));

  const normalized: UnknownRecord = {
    ...raw,
    bets,
    dice,
  };

  return withVaultClassification(normalized, {
    mainBet,
    sideBet,
    rawMainNet,
    rawSideNet,
    won,
    specialWin: hasSpecificWin,
  });
}

function adaptUltimateTh(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const ante = readInt(bets.ante ?? raw.anteWager ?? raw.ante);
  const blind = readInt(bets.blind ?? raw.blindWager ?? raw.blind ?? ante);
  const play = readInt(bets.play ?? raw.playWager ?? raw.play);
  const trips = readInt(bets.trips ?? raw.tripsWager ?? raw.trips);

  const mainBet = readOptInt(raw.mainBet) ?? ante + blind + play;
  const sideBet = readOptInt(raw.sideBet) ?? trips;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const pHand = isRecord(raw.pHand) ? raw.pHand : undefined;
  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const isFold = Boolean(raw.isFold ?? raw.folded ?? summaryText === 'FOLDED');
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : !isFold && (summaryText === 'WIN' || rawMainNet > 0);
  const sideWon = raw.sideWon === true || raw.tripsWin === true || rawSideNet > 0;
  const bigHand = readInt(pHand?.category) >= 5;

  return withVaultClassification(
    {
      ...raw,
      bets: { ...bets, ante, blind, trips, play },
      isFold,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      specialWin: sideWon || (won && bigHand),
      isPush: !isFold && summaryText === 'PUSH' && rawMainNet === 0 && rawSideNet === 0,
    },
  );
}

function adaptThreeCard(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const ante = readInt(bets.ante ?? raw.anteWager ?? raw.ante);
  const play = readInt(bets.play ?? raw.playWager ?? raw.play);
  const pairPlus = readInt(bets.pairPlus ?? raw.pairPlusWager ?? raw.pairPlus);
  const sixCard = readInt(bets.sixCard ?? raw.sixCardWager ?? raw.sixCard);

  const mainBet = readOptInt(raw.mainBet) ?? ante + play;
  const sideBet = readOptInt(raw.sideBet) ?? pairPlus + sixCard;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const pairPlusRes = isRecord(raw.pairPlusRes) ? raw.pairPlusRes : undefined;
  const sixCardRes = isRecord(raw.sixCardRes) ? raw.sixCardRes : undefined;
  const existingSideResults = isRecord(raw.sideResults) ? raw.sideResults : {};

  const existingPairPlus = isRecord(existingSideResults.pairPlus)
    ? existingSideResults.pairPlus
    : undefined;
  const existingSixCard = isRecord(existingSideResults.sixCard)
    ? existingSideResults.sixCard
    : undefined;

  const pairPlusWin = Boolean(
    raw.pairPlusWin ??
      pairPlusRes?.win ??
      existingPairPlus?.win,
  );
  const sixCardWin = Boolean(
    raw.sixCardWin ??
      sixCardRes?.win ??
      existingSixCard?.win,
  );

  const pHand = isRecord(raw.pHand) ? raw.pHand : undefined;
  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const isFold = Boolean(raw.isFold ?? raw.folded ?? summaryText === 'FOLDED');
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : !isFold && (summaryText === 'WIN' || rawMainNet > 0);
  const sideWon = raw.sideWon === true || pairPlusWin || sixCardWin || rawSideNet > 0;

  return withVaultClassification(
    {
      ...raw,
      bets: { ...bets, ante, play, pairPlus, sixCard },
      isFold,
      pairPlusWin,
      sixCardWin,
      sideResults: {
        ...existingSideResults,
        ...(pairPlusRes ? { pairPlus: pairPlusRes } : pairPlusWin ? { pairPlus: { win: true } } : {}),
        ...(sixCardRes ? { sixCard: sixCardRes } : sixCardWin ? { sixCard: { win: true } } : {}),
      },
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      specialWin: sideWon || (!isFold && readInt(pHand?.category) >= 3),
      isPush: !isFold && summaryText === 'PUSH' && rawMainNet === 0 && rawSideNet === 0,
    },
  );
}

function adaptCaribbeanStud(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const ante = readInt(bets.ante ?? raw.anteWager ?? raw.ante);
  const raise = readInt(bets.raise ?? raw.raiseWager ?? raw.raise);

  const mainBet = readOptInt(raw.mainBet) ?? ante + raise;
  const sideBet = readOptInt(raw.sideBet) ?? 0;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const pHand = isRecord(raw.pHand) ? raw.pHand : undefined;
  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const isFold = Boolean(raw.isFold ?? raw.folded ?? summaryText === 'FOLDED');
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : !isFold && (summaryText === 'WIN' || rawMainNet > 0);

  return withVaultClassification(
    {
      ...raw,
      ante,
      raise,
      bets: { ...bets, ante, raise },
      isFold,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      specialWin: won && readInt(pHand?.category) >= 3,
      isPush: !isFold && summaryText === 'PUSH' && rawMainNet === 0 && rawSideNet === 0,
    },
  );
}

function adaptCrazy4Poker(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const ante = readInt(bets.ante ?? raw.anteWager ?? raw.ante);
  const superBonus = readInt(bets.superBonus ?? raw.superBonusWager ?? raw.superBonus);
  const queensUp = readInt(bets.queensUp ?? raw.queensUpWager ?? raw.queensUp);
  const diamondz = readInt(bets.diamondz ?? raw.diamondzWager ?? raw.diamondz);
  const play = readInt(bets.play ?? raw.playWager ?? raw.play);

  const mainBet = readOptInt(raw.mainBet) ?? ante + play;
  const sideBet = readOptInt(raw.sideBet) ?? superBonus + queensUp + diamondz;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const pHand = isRecord(raw.pHand) ? raw.pHand : undefined;
  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const isFold = Boolean(raw.isFold ?? raw.folded ?? summaryText === 'FOLDED');
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : !isFold && (summaryText === 'WIN' || rawMainNet > 0);
  const sideWon =
    raw.sideWon === true ||
    raw.queensUpWin === true ||
    raw.diamondzWin === true ||
    rawSideNet > 0;

  return withVaultClassification(
    {
      ...raw,
      bets: { ...bets, ante, superBonus, queensUp, diamondz, play },
      isFold,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      specialWin: sideWon || (!isFold && readInt(pHand?.category) >= 4),
      isPush: !isFold && summaryText === 'PUSH' && rawMainNet === 0 && rawSideNet === 0,
    },
  );
}

function adaptHighCardFlush(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const ante = readInt(bets.ante ?? raw.anteWager ?? raw.ante);
  const flushBonus = readInt(bets.flushBonus ?? raw.flushBonusWager ?? raw.flushBonus);
  const straightFlushBonus = readInt(
    bets.straightFlushBonus ?? raw.straightFlushBonusWager ?? raw.straightFlushBonus,
  );
  const raise = readInt(bets.raise ?? raw.raiseWager ?? raw.raise);

  const mainBet = readOptInt(raw.mainBet) ?? ante + raise;
  const sideBet = readOptInt(raw.sideBet) ?? flushBonus + straightFlushBonus;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const flushMult = readOptNum(raw.flushMultiplier) ?? 0;
  const sfMult = readOptNum(raw.straightFlushMultiplier) ?? 0;
  const flushBonusWon = Boolean(
    raw.flushBonusWon ?? raw.flushBonusWin ?? (!raw.isFold && flushBonus > 0 && flushMult > 0),
  );
  const straightFlushBonusWon = Boolean(
    raw.straightFlushBonusWon ??
      raw.straightFlushBonusWin ??
      (!raw.isFold && straightFlushBonus > 0 && sfMult > 0),
  );

  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const isFold = Boolean(raw.isFold ?? raw.folded ?? summaryText === 'FOLDED');
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : !isFold &&
        (summaryText === 'WIN' || summaryText === 'DEALER NO QUALIFY · WIN' || rawMainNet > 0);
  const sideWon =
    raw.sideWon === true || flushBonusWon || straightFlushBonusWon || rawSideNet > 0;
  const pHand = isRecord(raw.pHand) ? raw.pHand : undefined;

  return withVaultClassification(
    {
      ...raw,
      bets: { ...bets, ante, flushBonus, straightFlushBonus, raise },
      isFold,
      flushBonusWon,
      straightFlushBonusWon,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      specialWin: sideWon || (!isFold && readInt(pHand?.length) >= 5),
      isPush:
        !isFold &&
        (summaryText === 'PUSH' || summaryText === 'NO QUALIFY · PUSH') &&
        rawMainNet === 0 &&
        rawSideNet === 0,
    },
  );
}

function adaptDjWild(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const ante = readInt(bets.ante ?? raw.anteWager ?? raw.ante);
  const blind = readInt(bets.blind ?? raw.blindWager ?? raw.blind ?? ante);
  const play = readInt(bets.play ?? raw.playWager ?? raw.play);
  const trips = readInt(bets.trips ?? raw.tripsWager ?? raw.trips);
  const badBeat = readInt(bets.badBeat ?? raw.badBeatWager ?? raw.badBeat);

  const mainBet = readOptInt(raw.mainBet) ?? ante + blind + play;
  const sideBet = readOptInt(raw.sideBet) ?? trips + badBeat;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const pHand = isRecord(raw.pHand) ? raw.pHand : undefined;
  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const isFold = Boolean(raw.isFold ?? raw.folded ?? summaryText === 'FOLDED');
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : !isFold && (summaryText === 'WIN' || rawMainNet > 0);
  const sideWon =
    raw.sideWon === true ||
    raw.tripsWin === true ||
    raw.badBeatWin === true ||
    rawSideNet > 0;

  return withVaultClassification(
    {
      ...raw,
      ante,
      blind,
      play,
      trips,
      badBeat,
      bets: { ...bets, ante, blind, play, trips, badBeat },
      isFold,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      specialWin: sideWon || (won && readInt(pHand?.category) >= 6),
      isPush: !isFold && summaryText === 'PUSH' && rawMainNet === 0 && rawSideNet === 0,
    },
  );
}

function adaptPaiGow(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const mainWager = readInt(bets.main ?? bets.ante ?? raw.mainWager);
  const aceHigh = readInt(bets.aceHigh ?? raw.aceHighWager ?? raw.aceHigh);
  const fortune = readInt(bets.fortune ?? raw.fortuneWager ?? raw.fortune);

  const mainBet = readOptInt(raw.mainBet) ?? mainWager;
  const sideBet = readOptInt(raw.sideBet) ?? aceHigh + fortune;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : summaryText === 'WIN (2/2)' || rawMainNet > 0;
  const sideWon =
    raw.sideWon === true ||
    raw.aceHighWin === true ||
    raw.fortuneWin === true ||
    rawSideNet > 0;

  return withVaultClassification(
    {
      ...raw,
      bets: { ...bets, main: mainWager, aceHigh, fortune },
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      specialWin: sideWon,
      isPush: !won && !sideWon && rawMainNet === 0 && rawSideNet === 0 && (mainBet + sideBet > 0),
    },
  );
}

function adaptMississippiStud(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const ante = readInt(bets.ante ?? raw.anteWager ?? raw.ante);
  const street3 = readInt(bets.street3 ?? raw.street3Wager ?? raw.street3);
  const street4 = readInt(bets.street4 ?? raw.street4Wager ?? raw.street4);
  const street5 = readInt(bets.street5 ?? raw.street5Wager ?? raw.street5);
  const bonus3 = readInt(bets.bonus3 ?? raw.bonus3Wager ?? raw.bonus3 ?? raw.bonus3Bet);

  const mainBet =
    readOptInt(raw.mainBet) ??
    readOptInt(raw.mainInvested) ??
    ante + street3 + street4 + street5;
  const sideBet = readOptInt(raw.sideBet) ?? readOptInt(raw.sideInvested) ?? bonus3;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const foldStreet = raw.foldStreet ?? raw.foldedStreet ?? null;
  const handEval = isRecord(raw.handEval) ? raw.handEval : undefined;
  const bonusEval = isRecord(raw.bonusEval) ? raw.bonusEval : undefined;

  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const isFold = Boolean(raw.isFold ?? raw.folded ?? foldStreet ?? summaryText === 'FOLDED');
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : !isFold && (handEval?.win === true || rawMainNet > 0 || summaryText.startsWith('WIN'));
  const sideWon = raw.sideWon === true || bonusEval?.win === true || rawSideNet > 0;
  const isPush =
    !isFold &&
    !won &&
    !sideWon &&
    (handEval?.push === true || summaryText === 'PUSH' || (rawMainNet === 0 && rawSideNet === 0 && mainBet > 0));

  return withVaultClassification(
    {
      ...raw,
      bets: { ...bets, ante, street3, street4, street5, bonus3 },
      foldStreet,
      isFold,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      isPush,
      specialWin: sideWon || (won && readNumOrFallback(handEval?.mult, 0) >= 4),
    },
  );
}

function readNumOrFallback(v: unknown, fallback: number): number {
  return readOptNum(v) ?? fallback;
}

function adaptLetItRide(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const baseBet = readInt(raw.baseBet ?? bets.base ?? bets.ante);
  const bonus3Bet = readInt(raw.bonus3Bet ?? bets.bonus3 ?? raw.bonus3);
  const spot1Active = raw.spot1Active !== false;
  const spot2Active = raw.spot2Active !== false;
  const activeSpots =
    readOptInt(raw.activeSpots) ??
    1 + (spot1Active ? 1 : 0) + (spot2Active ? 1 : 0);

  const mainBet =
    readOptInt(raw.mainBet) ?? readOptInt(raw.mainInvested) ?? baseBet * activeSpots;
  const sideBet = readOptInt(raw.sideBet) ?? readOptInt(raw.sideInvested) ?? bonus3Bet;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const handEval = isRecord(raw.handEval) ? raw.handEval : undefined;
  const bonusEval = isRecord(raw.bonusEval) ? raw.bonusEval : undefined;
  const summaryText = String(raw.summaryText ?? '').toUpperCase();

  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : handEval?.win === true || rawMainNet > 0 || summaryText.startsWith('WIN');
  const sideWon = raw.sideWon === true || bonusEval?.win === true || rawSideNet > 0;

  return withVaultClassification(
    {
      ...raw,
      baseBet,
      bonus3Bet,
      spot1Active,
      spot2Active,
      activeSpots,
      bets: { ...bets, bonus3: bonus3Bet },
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      specialWin: sideWon || (won && readNumOrFallback(handEval?.mult, 0) >= 5),
    },
  );
}

function adaptVideoPoker(raw: UnknownRecord): UnknownRecord {
  const mainBet = readOptInt(raw.mainBet) ?? readOptInt(raw.wager) ?? 0;
  const sideBet = readOptInt(raw.sideBet) ?? 0;
  const totalReturn = readOptInt(raw.totalReturn);
  const payoutCoins = readInt(raw.payoutCoins);

  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(raw.netProfit) ??
    (totalReturn !== undefined ? totalReturn - mainBet : 0);
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const handEval = isRecord(raw.handEval) ? raw.handEval : undefined;
  const handKey = String(handEval?.key ?? raw.handKey ?? '');
  const won = typeof raw.won === 'boolean' ? raw.won : rawMainNet > 0;
  const isPush =
    typeof raw.isPush === 'boolean'
      ? raw.isPush
      : !won && rawMainNet === 0 && payoutCoins > 0;
  const specialWin = ['fullHouse', 'fourKind', 'straightFlush', 'royalFlush'].includes(handKey);

  return withVaultClassification(
    {
      ...raw,
      wager: mainBet,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      isPush,
      specialWin,
    },
  );
}

function adaptKeno(raw: UnknownRecord): UnknownRecord {
  const mainBet = readOptInt(raw.mainBet) ?? readOptInt(raw.wager) ?? readInt(raw.kenoWager);
  const sideBet = readOptInt(raw.sideBet) ?? 0;
  const payoutReturn = readOptInt(raw.payoutReturn);

  const rawMainNet =
    readOptInt(raw.rawMainNet) ??
    readOptInt(raw.mainNet) ??
    readOptInt(raw.netProfit) ??
    (payoutReturn !== undefined ? payoutReturn - mainBet : 0);
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const mult = readOptNum(raw.mult) ?? 0;
  const won = typeof raw.won === 'boolean' ? raw.won : rawMainNet > 0;
  const isPush =
    typeof raw.isPush === 'boolean'
      ? raw.isPush
      : !won && rawMainNet === 0 && ((payoutReturn !== undefined && payoutReturn > 0) || mult === 1);

  return withVaultClassification(
    {
      ...raw,
      wager: mainBet,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      isPush,
      specialWin: won && mult >= 10,
    },
  );
}

function adaptCasinoWar(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : undefined;
  const baseMain = readOptInt(raw.mainBet) ?? readInt(bets?.main);
  const warBet = readInt(raw.warBet ?? bets?.war);
  const tieBet = readInt(raw.tieBet ?? bets?.tie);
  const wentToWar = Boolean(raw.wentToWar || warBet > 0 || raw.warOutcome != null);

  // If raw.mainBet already came pre-summed via raw.warBet inside an adapter test, avoid double adding when raw.rawMainBet is provided
  const mainBet =
    raw.rawMainNet !== undefined && raw.mainBet !== undefined
      ? readInt(raw.mainBet)
      : baseMain + (wentToWar && raw.bets ? warBet : !raw.bets && raw.rawMainNet === undefined ? warBet : 0);

  const sideBet = readOptInt(raw.sideBet) ?? tieBet;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : rawMainNet > 0 || summaryText === 'PLAYER WINS' || raw.warOutcome === 'win';
  const sideWon = raw.sideWon === true || rawSideNet > 0;

  return withVaultClassification(
    {
      ...raw,
      tieBet,
      warBet,
      wentToWar,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon,
      specialWin: sideWon || raw.warOutcome === 'win',
    },
  );
}

function adaptCasinoHoldem(raw: UnknownRecord): UnknownRecord {
  const bets = isRecord(raw.bets) ? raw.bets : {};
  const ante = readInt(bets.ante ?? raw.anteWager ?? raw.ante);
  const call = readInt(bets.call ?? raw.callWager ?? raw.call);
  const aa = readInt(bets.aa ?? raw.aaWager ?? raw.aaBonus ?? raw.aa);

  const summaryText = String(raw.summaryText ?? '').toUpperCase();
  const isFold = Boolean(raw.isFold ?? raw.folded ?? summaryText === 'FOLDED');

  const mainBet = readOptInt(raw.mainBet) ?? ante + (isFold ? 0 : call);
  const sideBet = readOptInt(raw.sideBet) ?? aa;
  const rawMainNet = readOptInt(raw.rawMainNet) ?? readOptInt(raw.mainNet) ?? 0;
  const rawSideNet = readOptInt(raw.rawSideNet) ?? readOptInt(raw.sideNet) ?? 0;

  const pHand = isRecord(raw.pHand) ? raw.pHand : undefined;
  const aaHand = isRecord(raw.aaHand) ? raw.aaHand : undefined;
  const aaWon =
    raw.aaWon === true ||
    raw.sideWon === true ||
    (aa > 0 && readInt(aaHand?.mult) > 0) ||
    rawSideNet > 0;
  const won =
    typeof raw.won === 'boolean'
      ? raw.won
      : !isFold && (summaryText === 'WIN' || rawMainNet > 0);
  const bigHand = readInt(pHand?.category) >= 5;

  return withVaultClassification(
    {
      ...raw,
      bets: { ...bets, ante, call, aa },
      isFold,
    },
    {
      mainBet,
      sideBet,
      rawMainNet,
      rawSideNet,
      won,
      sideWon: aaWon,
      specialWin: aaWon || (won && bigHand),
      isPush: !isFold && summaryText === 'PUSH' && rawMainNet === 0 && rawSideNet === 0,
    },
  );
}

export function adaptGameResultToHeistOutcome(
  gameId: string,
  rawGameResult: unknown,
): Record<string, unknown> {
  const raw: UnknownRecord = isRecord(rawGameResult) ? rawGameResult : {};

  switch (gameId) {
    case 'blackjack':
    case 'freebet':
    case 'spanish21':
    case 'powerblackjack':
      return adaptBlackjackFamily(raw);
    case 'blackjackswitch':
      return adaptBlackjackSwitch(raw);
    case 'doubledownmadness':
      return adaptDoubleDownMadness(raw);
    case 'baccarat':
      return adaptBaccarat(raw);
    case 'roulette':
      return adaptRoulette(raw);
    case 'craps':
      return adaptCraps(raw);
    case 'sicbo':
      return adaptSicBo(raw);
    case 'ultimateth':
      return adaptUltimateTh(raw);
    case 'threecard':
      return adaptThreeCard(raw);
    case 'caribbeanstud':
      return adaptCaribbeanStud(raw);
    case 'casinoholdem':
      return adaptCasinoHoldem(raw);
    case 'crazy4poker':
      return adaptCrazy4Poker(raw);
    case 'highcardflush':
      return adaptHighCardFlush(raw);
    case 'djwild':
      return adaptDjWild(raw);
    case 'paigow':
      return adaptPaiGow(raw);
    case 'mississippistud':
      return adaptMississippiStud(raw);
    case 'letitride':
      return adaptLetItRide(raw);
    case 'videopoker':
    case 'doubledoublebonus':
    case 'tripledoublebonus':
    case 'deuceswild':
      return adaptVideoPoker(raw);
    case 'keno':
      return adaptKeno(raw);
    case 'casinowar':
      return adaptCasinoWar(raw);
    default: {
      const mainBet = readInt(raw.mainBet);
      const sideBet = readInt(raw.sideBet);
      const rawMainNet = readInt(raw.rawMainNet ?? raw.mainNet);
      const rawSideNet = readInt(raw.rawSideNet ?? raw.sideNet);
      return withVaultClassification(raw, {
        mainBet,
        sideBet,
        rawMainNet,
        rawSideNet,
      });
    }
  }
}
