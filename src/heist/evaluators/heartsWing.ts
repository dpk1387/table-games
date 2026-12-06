import type { GameObjectiveProgress, ObjectiveType } from '../types';
import type { GameEvaluatorFn, GameEvaluatorResult } from './evaluatorEngine';

interface CardLike {
  rank?: string | number;
  suit?: string;
}

interface BaccaratSideResultLike {
  wager?: number;
  returns?: number;
  profit?: number;
  outcome?: string;
  win?: boolean;
  won?: boolean;
}

interface BaccaratWinnerLike {
  total?: number;
  cards?: number;
  profit?: number;
  net?: number;
}

interface RouletteBetLike {
  type?: string;
  numbers?: Array<string | number>;
  wager?: number;
  label?: string;
  profit?: number;
  net?: number;
}

interface SicBoBetLike {
  type?: string;
  nums?: number[];
  numbers?: number[];
  wager?: number;
  label?: string;
  win?: boolean;
  profit?: number;
  net?: number;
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
  if (
    typeof outcome.totalPayout === 'number' &&
    typeof outcome.totalWager === 'number' &&
    Number.isFinite(outcome.totalPayout) &&
    Number.isFinite(outcome.totalWager)
  ) {
    return Math.round(outcome.totalPayout - outcome.totalWager);
  }
  return null;
}

function hasRoundNetProfit(outcome: Record<string, unknown>): boolean {
  const net = getRoundNetProfit(outcome);
  return net === null ? true : net > 0;
}

// ============================================================================
// 6. Baccarat
// ============================================================================
export const BACCARAT_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 1600,
  B: 8,
  C: 32,
  D: 20,
};

const ALL_BACCARAT_SIDE_BETS = [
  'playerPair',
  'bankerPair',
  'eitherPair',
  'perfectPair',
  'playerDragon',
  'bankerDragon',
  'fortune7',
  'panda8',
  'heavenly9',
  'blazing7s',
  'coverAll',
] as const;

function baccaratCardVal(rank: unknown): number {
  const r = String(rank ?? '').trim().toUpperCase();
  if (r === '10' || r === 'T' || r === 'J' || r === 'Q' || r === 'K') return 0;
  if (r === 'A') return 1;
  const n = Number(r);
  return Number.isFinite(n) ? n % 10 : 0;
}

function baccaratTotal(cards: readonly CardLike[]): number {
  return cards.reduce((acc, c) => acc + baccaratCardVal(c?.rank), 0) % 10;
}

function isBaccaratSideWin(res: BaccaratSideResultLike | undefined): boolean {
  if (!res) return false;
  if (String(res.outcome ?? '').toLowerCase() === 'win') return true;
  if (res.win === true || res.won === true) return true;
  return typeof res.profit === 'number' && res.profit > 0;
}

export const baccaratEvaluator: GameEvaluatorFn = (outcome) => {
  const finalPCards = Array.isArray(outcome.finalPCards)
    ? (outcome.finalPCards as CardLike[])
    : Array.isArray(outcome.playerCards)
      ? (outcome.playerCards as CardLike[])
      : [];
  const finalBCards = Array.isArray(outcome.finalBCards)
    ? (outcome.finalBCards as CardLike[])
    : Array.isArray(outcome.bankerCards)
      ? (outcome.bankerCards as CardLike[])
      : [];

  const mainBets = (outcome.mainBets ?? outcome.normMain ?? {}) as Record<string, number>;
  const sideBets = (outcome.sideBets ?? outcome.normSide ?? {}) as Record<string, number>;
  const sideResults = (outcome.sideResults ?? {}) as Record<string, BaccaratSideResultLike>;

  const pWager = readInt(mainBets.player ?? outcome.playerBet);
  const bWager = readInt(mainBets.banker ?? outcome.bankerBet);
  const tWager = readInt(mainBets.tie ?? outcome.tieBet);

  const pFinal =
    typeof outcome.pFinal === 'number'
      ? Math.trunc(outcome.pFinal)
      : finalPCards.length > 0
        ? baccaratTotal(finalPCards)
        : -1;
  const bFinal =
    typeof outcome.bFinal === 'number'
      ? Math.trunc(outcome.bFinal)
      : finalBCards.length > 0
        ? baccaratTotal(finalBCards)
        : -1;

  let winner = String(outcome.winner ?? '').toLowerCase();
  if (!winner && pFinal >= 0 && bFinal >= 0) {
    winner = pFinal > bFinal ? 'player' : bFinal > pFinal ? 'banker' : 'tie';
  }

  let ticksA = 0;
  let ticksB = 0;
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const mainReturns =
    typeof outcome.mainReturns === 'number' && Number.isFinite(outcome.mainReturns)
      ? Math.round(outcome.mainReturns)
      : null;

  // A [1200]: Win 1,200 profit on Player or Banker 3-card wins (max +50/round, round net profit > 0)
  // B [8]: Win Natural 9s on Player or Banker
  if (finalPCards.length > 0 || finalBCards.length > 0) {
    if (winner === 'player' && pWager > 0) {
      if (finalPCards.length >= 3 && roundHasNetProfit) {
        const profit =
          typeof outcome.playerProfit === 'number' && Number.isFinite(outcome.playerProfit)
            ? Math.round(outcome.playerProfit)
            : mainReturns !== null && mainReturns > pWager
              ? mainReturns - pWager
              : pWager;
        ticksA = Math.max(0, profit);
      }
      if (finalPCards.length === 2 && pFinal === 9) ticksB += 1;
    } else if (winner === 'banker' && bWager > 0) {
      if (finalBCards.length >= 3 && roundHasNetProfit) {
        const profit =
          typeof outcome.bankerProfit === 'number' && Number.isFinite(outcome.bankerProfit)
            ? Math.round(outcome.bankerProfit)
            : mainReturns !== null && mainReturns > bWager
              ? mainReturns - bWager
              : Math.round(bWager * 1.95) - bWager;
        ticksA = Math.max(0, profit);
      }
      if (finalBCards.length === 2 && bFinal === 9) ticksB += 1;
    }
  } else if (Array.isArray(outcome.winners)) {
    let rawProfitA = 0;
    for (const w of outcome.winners as BaccaratWinnerLike[]) {
      const cards = readInt(w?.cards);
      const total = readInt(w?.total, -1);
      if (cards >= 3 && roundHasNetProfit) {
        rawProfitA += Math.max(0, readInt(w?.profit ?? w?.net, 0));
      }
      if (cards === 2 && total === 9) ticksB += 1;
    }
    ticksA = Math.max(0, rawProfitA);
  }

  // C [32]: Win payouts across featured side bets for this run
  const featuredRaw = Array.isArray(outcome.featuredSideBets)
    ? outcome.featuredSideBets
    : Array.isArray(outcome.activeSideBetTypes)
      ? outcome.activeSideBetTypes
      : [];
  const featured =
    featuredRaw.length > 0
      ? featuredRaw
          .map(String)
          .filter((k) => (ALL_BACCARAT_SIDE_BETS as readonly string[]).includes(k))
      : [...ALL_BACCARAT_SIDE_BETS];

  let ticksC = 0;
  if (typeof outcome.featuredSideBetWins === 'number') {
    ticksC = Math.max(0, Math.trunc(outcome.featuredSideBetWins));
  } else {
    const hasSideBetMap =
      outcome.sideBets !== undefined || outcome.normSide !== undefined;
    for (const key of featured) {
      const res = sideResults[key];
      const wagerOk = !hasSideBetMap || readInt(sideBets[key]) > 0;
      if (wagerOk && isBaccaratSideWin(res)) {
        ticksC += 1;
      }
    }
  }

  // D [20]: Win Tie, Player Pair, or Banker Pair when that single bet is the ONLY bet placed in the round
  let ticksD = 0;
  const ppWager = readInt(sideBets.playerPair);
  const bpWager = readInt(sideBets.bankerPair);
  const hasOtherSideBet = Object.entries(sideBets).some(
    ([k, v]) => k !== 'playerPair' && k !== 'bankerPair' && readInt(v) > 0,
  );
  const activeQualifyingBets =
    (tWager > 0 ? 1 : 0) + (ppWager > 0 ? 1 : 0) + (bpWager > 0 ? 1 : 0);

  if (pWager <= 0 && bWager <= 0 && !hasOtherSideBet && activeQualifyingBets === 1) {
    const tieWin = tWager > 0 && winner === 'tie';
    const normBacRank = (r: unknown): string => {
      const s = String(r ?? '').trim().toUpperCase();
      return s === 'T' ? '10' : s;
    };
    const pPairExplicitFalse =
      outcome.playerPairWin === false ||
      outcome.playerPairWon === false ||
      outcome.sideWon === false ||
      sideResults.playerPair?.win === false ||
      sideResults.playerPair?.won === false ||
      String(sideResults.playerPair?.outcome ?? '').toLowerCase() === 'loss';
    const bPairExplicitFalse =
      outcome.bankerPairWin === false ||
      outcome.bankerPairWon === false ||
      outcome.sideWon === false ||
      sideResults.bankerPair?.win === false ||
      sideResults.bankerPair?.won === false ||
      String(sideResults.bankerPair?.outcome ?? '').toLowerCase() === 'loss';

    const pPair2 =
      typeof outcome.pPair2 === 'boolean'
        ? outcome.pPair2
        : finalPCards.length >= 2 &&
          normBacRank(finalPCards[0]?.rank) !== '' &&
          normBacRank(finalPCards[0]?.rank) === normBacRank(finalPCards[1]?.rank);
    const bPair2 =
      typeof outcome.bPair2 === 'boolean'
        ? outcome.bPair2
        : finalBCards.length >= 2 &&
          normBacRank(finalBCards[0]?.rank) !== '' &&
          normBacRank(finalBCards[0]?.rank) === normBacRank(finalBCards[1]?.rank);

    const pPairWin =
      ppWager > 0 &&
      !pPairExplicitFalse &&
      (isBaccaratSideWin(sideResults.playerPair) || pPair2);
    const bPairWin =
      bpWager > 0 &&
      !bPairExplicitFalse &&
      (isBaccaratSideWin(sideResults.bankerPair) || bPair2);

    if (tieWin || pPairWin || bPairWin) {
      ticksD = 1;
    }
  }

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 7. Roulette (Hearts Wing)
// ============================================================================
export const ROULETTE_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 1100,
  B: 5,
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

function normalizeRouletteNum(n: unknown): string {
  if (n == null) return '';
  return String(n).trim();
}

function isDoubleZeroBasketBet(bet: RouletteBetLike, outcome: Record<string, unknown>): boolean {
  if (String(bet.type ?? '').toLowerCase() !== 'basket') return false;

  const wheelRaw =
    outcome.rouletteWheel ?? outcome.wheel ?? outcome.rouletteVariant ?? '';
  if (wheelRaw) {
    const w = String(wheelRaw).toLowerCase();
    if (w !== 'double' && w !== 'american') return false;
  } else if (outcome.isRigged === true) {
    return false;
  }

  const nums = (bet.numbers ?? []).map(normalizeRouletteNum);
  // Double-zero basket covers 0, 00, 1, 2, 3 (never 000)
  if (nums.includes('000')) return false;
  if (nums.length > 0) {
    const required = ['0', '00', '1', '2', '3'];
    return nums.length === 5 && required.every((r) => nums.includes(r));
  }
  const label = String(bet.label ?? '');
  return label.includes('00') && !label.includes('000');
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
  const winStr = normalizeRouletteNum(rawWin);

  if (!winStr || activeBets.length === 0) {
    return emptyResult();
  }

  const allCoveredNumbers = new Set<string>();
  const insideBets: RouletteBetLike[] = [];
  const straightNumbers = new Set<string>();

  for (const bet of activeBets) {
    const nums = Array.isArray(bet.numbers)
      ? bet.numbers.map(normalizeRouletteNum)
      : [];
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
    (b.numbers ?? []).map(normalizeRouletteNum).includes(winStr),
  );

  const spinNet = Math.round(
    getRoundNetProfit(outcome) ??
      (Number(outcome.totalPayout ?? 0) - Number(outcome.totalWager ?? 0)),
  );

  const rouletteVariant = String(
    outcome.rouletteVariant ?? outcome.rouletteWheel ?? outcome.wheel ?? '',
  ).toLowerCase();
  const isTripleWheel = rouletteVariant === 'triple' || outcome.isRigged === true;

  const resolveInsideBetProfit = (bet: RouletteBetLike): number => {
    if (typeof bet.profit === 'number' && Number.isFinite(bet.profit)) {
      return Math.max(0, Math.round(bet.profit));
    }
    if (typeof bet.net === 'number' && Number.isFinite(bet.net)) {
      return Math.max(0, Math.round(bet.net));
    }
    const wager = Math.max(0, Number(bet.wager ?? 0));
    if (wager <= 0) return 0;
    const t = String(bet.type ?? '').toLowerCase();
    let mult = 0;
    if (t === 'straight') mult = isTripleWheel ? 32 : 35;
    else if (t === 'split') mult = 17;
    else if (t === 'street' || t === 'trio' || t === 'green') mult = 11;
    else if (t === 'corner' || t === 'first4') mult = 8;
    else if (t === 'basket') mult = 6;
    else if (t === 'sixline') mult = 5;
    return Math.round(wager * mult);
  };

  // A [1100]: Win 1,100 profit on inside bets (max +50/round, spin must net a profit)
  let ticksA = 0;
  if (spinNet > 0 && winningInsideBets.length > 0) {
    const insideProfit = winningInsideBets.reduce(
      (sum, b) => sum + resolveInsideBetProfit(b),
      0,
    );
    ticksA = Math.max(0, insideProfit);
  }

  // B [5]: Profit at least 100 chips on a single spin (profit, not turnover)
  const ticksB = spinNet >= 100 ? 1 : 0;

  // C [25]: Win 2 inside bets in one spin (must net a profit in the round; +2 on 0/00/000)
  let ticksC = 0;
  if (spinNet > 0) {
    const distinctWinningSpots = new Set(
      winningInsideBets.map(
        (b) =>
          `${String(b.type ?? '').toLowerCase()}:${(b.numbers ?? [])
            .map(normalizeRouletteNum)
            .sort()
            .join(',')}`,
      ),
    );
    if (distinctWinningSpots.size >= 2) {
      const isZeroWin = winStr === '0' || winStr === '00' || winStr === '000';
      ticksC = isZeroWin ? 2 : 1;
    }
  }

  // D [12]: Win spins on the double-zero Basket bet (0-00-1-2-3) with no other bets on the board
  let ticksD = 0;
  const onlyBasketOnBoard =
    activeBets.length > 0 &&
    activeBets.every((b) => isDoubleZeroBasketBet(b, outcome));
  if (onlyBasketOnBoard) {
    const basketHit = activeBets.some((b) => {
      if (!isDoubleZeroBasketBet(b, outcome)) return false;
      const nums = Array.isArray(b.numbers) ? b.numbers.map(normalizeRouletteNum) : [];
      return nums.length > 0
        ? nums.includes(winStr)
        : ['0', '00', '1', '2', '3'].includes(winStr);
    });
    if (basketHit) {
      ticksD = 1;
    }
  }

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

// ============================================================================
// 8. Craps
// ============================================================================
export const CRAPS_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 1800,
  B: 6,
  C: 28,
  D: 12,
};

export const crapsEvaluator: GameEvaluatorFn = (
  outcome,
  currentObjectives?: Record<ObjectiveType, GameObjectiveProgress>,
) => {
  const bets = (outcome.bets ?? outcome.activeBets ?? outcome.activeSoloBets ?? {}) as Record<
    string,
    unknown
  >;
  const outcomeNotes = Array.isArray(outcome.outcomeNotes)
    ? outcome.outcomeNotes.map(String)
    : [];

  const d1 = readInt(outcome.d1, 0);
  const d2 = readInt(outcome.d2, 0);
  const sum = readInt(outcome.sum, d1 > 0 && d2 > 0 ? d1 + d2 : 0);
  const isHard =
    typeof outcome.isHard === 'boolean'
      ? outcome.isHard
      : d1 > 0 && d2 > 0 && d1 === d2;

  const pointBeforeRoll =
    outcome.pointBeforeRoll !== undefined
      ? (outcome.pointBeforeRoll as number | null)
      : outcome.pointBefore !== undefined
        ? (outcome.pointBefore as number | null)
        : null;

  const passBet = readInt(bets.passLine);
  const comeBet = readInt(bets.come);
  const propSevenBet = readInt(bets.propSeven);

  // Points made (used for B streak tracker)
  let passPointMade = 0;
  if (
    (pointBeforeRoll !== null && sum > 0 && sum === pointBeforeRoll && passBet > 0) ||
    outcome.passPointMade === true ||
    outcomeNotes.some((n) => n.includes('Pass Line Point Hit!'))
  ) {
    passPointMade = 1;
  }

  let comePointsMade = 0;
  let comePointProfitFallback = 0;
  if (Array.isArray(outcome.comePointsMade)) {
    comePointsMade = outcome.comePointsMade.length;
  } else if (typeof outcome.comePointsMade === 'number') {
    comePointsMade = Math.max(0, Math.trunc(outcome.comePointsMade));
  } else if (outcome.madeComePoint === true) {
    comePointsMade = 1;
  } else if (bets.comePoints && typeof bets.comePoints === 'object') {
    const comeMap = bets.comePoints as Record<string, unknown>;
    if (sum > 0 && sum !== 7 && readInt(comeMap[String(sum)]) > 0) {
      comePointsMade = 1;
      comePointProfitFallback = readInt(comeMap[String(sum)]);
    }
  } else {
    comePointsMade = outcomeNotes.filter((n) =>
      /Come\s+Point\s+(Hit|Win|Made)/i.test(n),
    ).length;
  }

  const pointsMadeThisRoll = passPointMade + comePointsMade;

  // A [1200]: Win 1,200 profit on Pass Line or Come bet (max +50/roll, roll must net profit)
  const roundHasNetProfit = hasRoundNetProfit(outcome);
  const resObj = (outcome.res ?? {}) as Record<string, unknown>;
  const explicitPassProfit =
    typeof outcome.passProfit === 'number' && Number.isFinite(outcome.passProfit)
      ? Math.round(outcome.passProfit)
      : typeof resObj.passProfit === 'number' && Number.isFinite(resObj.passProfit)
        ? Math.round(resObj.passProfit)
        : null;
  const explicitComeProfit =
    typeof outcome.comeProfit === 'number' && Number.isFinite(outcome.comeProfit)
      ? Math.round(outcome.comeProfit)
      : typeof resObj.comeProfit === 'number' && Number.isFinite(resObj.comeProfit)
        ? Math.round(resObj.comeProfit)
        : null;

  const derivedPassWin =
    passBet > 0 &&
    ((pointBeforeRoll === null && (sum === 7 || sum === 11)) ||
      passPointMade > 0 ||
      outcomeNotes.some((n) => /Pass Line (Win|Point Hit!)/i.test(n)));
  const derivedComeWin =
    (comeBet > 0 && (sum === 7 || sum === 11 || outcomeNotes.some((n) => /Come Win/i.test(n)))) ||
    comePointProfitFallback > 0;

  const passProfit =
    explicitPassProfit !== null ? Math.max(0, explicitPassProfit) : derivedPassWin ? passBet : 0;
  const comeProfit =
    explicitComeProfit !== null
      ? Math.max(0, explicitComeProfit)
      : derivedComeWin
        ? (comeBet > 0 && (sum === 7 || sum === 11 || outcomeNotes.some((n) => /Come Win/i.test(n))) ? comeBet : 0) +
          comePointProfitFallback
        : 0;

  const ticksA = roundHasNetProfit ? Math.max(0, passProfit + comeProfit) : 0;

  // B [6]: Roll hot shooters making >= 3 Pass/Come points before sevening out (5+ points = 2)
  let ticksB = 0;
  const prevMetaB = currentObjectives?.B?.metadata ?? {};
  let shooterPoints = readInt(prevMetaB.shooterPoints, 0);
  let shooterTierAwarded = readInt(prevMetaB.shooterTierAwarded, 0);
  const isSevenOut =
    outcome.sevenOut === true || (pointBeforeRoll !== null && sum === 7);

  if (isSevenOut) {
    shooterPoints = 0;
    shooterTierAwarded = 0;
  } else if (pointsMadeThisRoll > 0) {
    shooterPoints += pointsMadeThisRoll;
    if (shooterPoints >= 5 && shooterTierAwarded < 2) {
      ticksB = 2 - shooterTierAwarded;
      shooterTierAwarded = 2;
    } else if (shooterPoints >= 3 && shooterTierAwarded < 1) {
      ticksB = 1;
      shooterTierAwarded = 1;
    }
  }

  const metaUpdateB: Record<string, unknown> = {
    shooterPoints,
    shooterTierAwarded,
  };

  // C [28]: Win Hardways, Horn components, or All Tall / All Small / Make 'Em All
  // (2/12 Horn and Make 'Em All count as 2)
  let ticksC = 0;
  if (sum !== 7) {
    const hardKeys: Array<[string, number]> = [
      ['hard4', 4],
      ['hard6', 6],
      ['hard8', 8],
      ['hard10', 10],
    ];
    for (const [key, targetSum] of hardKeys) {
      if (sum === targetSum && isHard && readInt(bets[key]) > 0) {
        ticksC += 1;
      }
    }
  }

  if (readInt(bets.prop11or3) > 0 && (sum === 3 || sum === 11)) {
    ticksC += 1;
  }
  if (readInt(bets.prop2or12) > 0 && (sum === 2 || sum === 12)) {
    ticksC += 2;
  }
  if (readInt(bets.horn2) > 0 && sum === 2) ticksC += 2;
  if (readInt(bets.horn12) > 0 && sum === 12) ticksC += 2;
  if (readInt(bets.horn3) > 0 && sum === 3) ticksC += 1;
  if (readInt(bets.horn11) > 0 && sum === 11) ticksC += 1;

  const hitsSet =
    outcome.hitsTracker instanceof Set
      ? outcome.hitsTracker
      : Array.isArray(outcome.hitsTracker)
        ? new Set(outcome.hitsTracker.map(Number))
        : outcome.nextHitsTracker instanceof Set
          ? outcome.nextHitsTracker
          : Array.isArray(outcome.nextHitsTracker)
            ? new Set(outcome.nextHitsTracker.map(Number))
            : null;

  const smalls = [2, 3, 4, 5, 6];
  const talls = [8, 9, 10, 11, 12];
  const hasAllSmall =
    outcome.hasAllSmall === true ||
    (hitsSet !== null && smalls.every((n) => hitsSet.has(n))) ||
    outcomeNotes.some((n) => n.includes('ALL SMALL HIT'));
  const hasAllTall =
    outcome.hasAllTall === true ||
    (hitsSet !== null && talls.every((n) => hitsSet.has(n))) ||
    outcomeNotes.some((n) => n.includes('ALL TALL HIT'));
  const hasMakeEmAll =
    outcome.hasMakeEmAll === true ||
    (hasAllSmall && hasAllTall) ||
    outcomeNotes.some((n) => n.includes("MAKE 'EM ALL HIT"));

  if (hasAllSmall && (readInt(bets.allSmall) > 0 || outcomeNotes.some((n) => n.includes('ALL SMALL HIT')))) {
    ticksC += 1;
  }
  if (hasAllTall && (readInt(bets.allTall) > 0 || outcomeNotes.some((n) => n.includes('ALL TALL HIT')))) {
    ticksC += 1;
  }
  if (hasMakeEmAll && (readInt(bets.makeEmAll) > 0 || outcomeNotes.some((n) => n.includes("MAKE 'EM ALL HIT")))) {
    ticksC += 2;
  }

  // D [12]: Win on a Don't Come bet, or on Any 7 during the point phase
  let ticksD = 0;
  const dontComeBet = readInt(bets.dontCome);
  const dontComeWin =
    outcome.dontComeWon === true ||
    outcomeNotes.some((n) => /don'?t come win/i.test(n)) ||
    (dontComeBet > 0 && pointBeforeRoll === null && (sum === 2 || sum === 3)) ||
    (dontComeBet > 0 && pointBeforeRoll !== null && sum === 7);
  const any7PointWin =
    pointBeforeRoll !== null && propSevenBet > 0 && sum === 7;
  if (dontComeWin || any7PointWin) {
    ticksD = 1;
  }

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
    metadataUpdates: { B: metaUpdateB },
  });
};

// ============================================================================
// 9. Sic Bo
// ============================================================================
export const SICBO_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 1600,
  B: 8,
  C: 50,
  D: 12,
};

function evaluateSicBoSingleBet(
  bet: SicBoBetLike,
  dice: readonly [number, number, number] | null,
  opts: { isUnfair?: boolean; isRigged?: boolean; isAdvantage?: boolean },
): boolean {
  if (!dice) return bet.win === true;
  const [d1, d2, d3] = dice;
  const sum = d1 + d2 + d3;
  const isTriple = d1 === d2 && d2 === d3;
  const isDouble = d1 === d2 || d2 === d3 || d1 === d3;
  const losesMain = opts.isRigged ? isDouble : opts.isAdvantage ? false : isTriple;

  const type = String(bet.type ?? '').toLowerCase();
  const nums = Array.isArray(bet.nums)
    ? bet.nums
    : Array.isArray(bet.numbers)
      ? bet.numbers
      : [];

  if (type === 'small') return (Boolean(opts.isAdvantage) && isTriple) || (!losesMain && sum >= 4 && sum <= 10);
  if (type === 'big') return (Boolean(opts.isAdvantage) && isTriple) || (!losesMain && sum >= 11 && sum <= 17);
  if (type === 'odd') return (Boolean(opts.isAdvantage) && isTriple) || (!losesMain && sum % 2 === 1);
  if (type === 'even') return (Boolean(opts.isAdvantage) && isTriple) || (!losesMain && sum % 2 === 0);
  if (type === 'single') return nums[0] != null && dice.includes(nums[0]);
  if (type === 'combo') return nums[0] != null && nums[1] != null && dice.includes(nums[0]) && dice.includes(nums[1]);
  if (type === 'double') return nums[0] != null && dice.filter((d) => d === nums[0]).length >= 2;
  if (type === 'anytriple') return isTriple;
  if (type === 'triple') return isTriple && nums[0] != null && d1 === nums[0];
  if (type === 'total') return nums[0] != null && sum === nums[0];
  return bet.win === true;
}

function getSicBoBetCategory(betType: string): string {
  const t = betType.toLowerCase();
  if (t === 'big' || t === 'small' || t === 'odd' || t === 'even') return 'outside';
  if (t === 'single') return 'single';
  if (t === 'combo') return 'combo';
  if (t === 'double') return 'double';
  if (t === 'triple' || t === 'anytriple') return 'triple';
  if (t === 'total') return 'total';
  return t;
}

export const sicboEvaluator: GameEvaluatorFn = (outcome) => {
  const rawDice = Array.isArray(outcome.dice)
    ? outcome.dice
    : Array.isArray(outcome.finalDice)
      ? outcome.finalDice
      : null;
  const dice: [number, number, number] | null =
    rawDice && rawDice.length === 3
      ? [readInt(rawDice[0]), readInt(rawDice[1]), readInt(rawDice[2])]
      : null;

  const rawBets = Array.isArray(outcome.bets)
    ? (outcome.bets as SicBoBetLike[])
    : Array.isArray(outcome.normalizedBets)
      ? (outcome.normalizedBets as SicBoBetLike[])
      : Array.isArray(outcome.sicboBets)
        ? (outcome.sicboBets as SicBoBetLike[])
        : [];

  const activeBets = rawBets.filter(
    (b) => b && (typeof b.wager !== 'number' || b.wager > 0),
  );

  const opts = {
    isUnfair: Boolean(outcome.isUnfair),
    isRigged: Boolean(outcome.isRigged),
    isAdvantage: Boolean(outcome.isAdvantage),
  };

  let rawOutsideProfitA = 0;
  let ticksB = 0;
  const winningCategories = new Set<string>();
  let anyTripleWon = false;
  const roundHasNetProfit = hasRoundNetProfit(outcome);

  const winningBets: SicBoBetLike[] = [];

  for (const bet of activeBets) {
    const t = String(bet.type ?? '').toLowerCase();

    const won = evaluateSicBoSingleBet(bet, dice, opts);
    if (!won) continue;

    winningBets.push(bet);
    winningCategories.add(getSicBoBetCategory(t));

    // A [1600]: Win 1,600 profit on Big, Small, Odd or Even (max +50/roll, roll must net profit)
    if (roundHasNetProfit && (t === 'big' || t === 'small' || t === 'odd' || t === 'even')) {
      const betProfit =
        typeof bet.profit === 'number' && Number.isFinite(bet.profit)
          ? Math.max(0, Math.round(bet.profit))
          : typeof bet.net === 'number' && Number.isFinite(bet.net)
            ? Math.max(0, Math.round(bet.net))
            : Math.max(0, readInt(bet.wager, 0));
      rawOutsideProfitA += betProfit;
    }

    // B [8]: Hit exact Sum bets on 4, 5, 16 or 17
    if (t === 'total') {
      const nums = Array.isArray(bet.nums) ? bet.nums : bet.numbers ?? [];
      const sumTarget = readInt(nums[0], -1);
      if ([4, 5, 16, 17].includes(sumTarget)) {
        ticksB += 1;
      }
    }

    if (t === 'anytriple') {
      anyTripleWon = true;
    }
  }

  const ticksA = roundHasNetProfit ? Math.max(0, rawOutsideProfitA) : 0;

  // Fallback for challenge-style wonTotals when bets array is not passed
  if (activeBets.length === 0 && Array.isArray(outcome.wonTotals)) {
    for (const tot of outcome.wonTotals) {
      if ([4, 5, 16, 17].includes(readInt(tot, -1))) {
        ticksB += 1;
      }
    }
  }

  // C [50]: Win 2+ non-outside bets with fewer than 4 total bets placed.
  //         Small/Big/Odd/Even count toward the < 4 placed bets limit,
  //         but do NOT count toward the 2 winning bets requirement.
  const nonOutsideWinningBets = winningBets.filter(
    (b) => getSicBoBetCategory(String(b.type ?? '')) !== 'outside',
  );
  let ticksC = 0;
  if (activeBets.length < 4 && nonOutsideWinningBets.length >= 2) {
    ticksC = nonOutsideWinningBets.length >= 3 || anyTripleWon ? 2 : 1;
  }

  // D [12]: Win rolls on two Combo bets in the same hand, an Any Triple, or a
  //         Specific Triple (a Specific Triple counts as 2). A roll of three
  //         different dice wins the three possible Combos at once.
  let ticksD = 0;
  const comboWins = winningBets.filter(
    (b) => String(b.type ?? '').toLowerCase() === 'combo',
  ).length;
  const specificTripleWon = winningBets.some(
    (b) => String(b.type ?? '').toLowerCase() === 'triple',
  );

  if (specificTripleWon) {
    ticksD = 2;
  } else if (anyTripleWon || comboWins >= 2) {
    ticksD = 1;
  }

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

function normalizeCardRank(rank: unknown): string {
  if (rank == null) return '';
  return String(rank).trim().toUpperCase();
}

function rankValueNoJokerAsAce(rank: unknown): number {
  const r = normalizeCardRank(rank);
  if (r === 'A') return 14;
  if (r === 'K') return 13;
  if (r === 'Q') return 12;
  if (r === 'J') return 11;
  const n = Number(r);
  return Number.isFinite(n) ? n : 0;
}

function readNum(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return fallback;
}

// ============================================================================
// 10. Casino War (Hearts Wing)
// ============================================================================
export const CASINOWAR_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 1800,
  B: 6,
  C: 25,
  D: 10,
};

function readWarCardRank(
  cardOrVal: unknown,
  fallbackRankVal: unknown = 0,
): number {
  if (typeof fallbackRankVal === 'number' && fallbackRankVal > 0) {
    return Math.trunc(fallbackRankVal);
  }
  if (cardOrVal && typeof cardOrVal === 'object') {
    return rankValueNoJokerAsAce((cardOrVal as CardLike).rank);
  }
  return rankValueNoJokerAsAce(cardOrVal);
}

export const casinowarEvaluator: GameEvaluatorFn = (outcome, currentObjectives) => {
  const pRank = readWarCardRank(
    outcome.playerCard ?? outcome.pCard,
    outcome.pRank ?? outcome.playerRank ?? outcome.rank,
  );
  const dRank = readWarCardRank(
    outcome.dealerCard ?? outcome.dCard,
    outcome.dRank ?? outcome.dealerRank,
  );
  const wpRank = readWarCardRank(
    outcome.warPlayerCard ?? outcome.warPlayer,
    outcome.wpRank ?? outcome.warPlayerRank,
  );
  const wdRank = readWarCardRank(
    outcome.warDealerCard ?? outcome.warDealer,
    outcome.wdRank ?? outcome.warDealerRank,
  );

  const summaryText = String(outcome.summaryText ?? '').toUpperCase();
  const isUnfair = Boolean(outcome.isUnfair ?? outcome.isUnfairMode);

  const isTie =
    typeof outcome.isTie === 'boolean'
      ? outcome.isTie
      : pRank > 0 && dRank > 0
        ? pRank === dRank
        : summaryText.startsWith('WAR') || summaryText === 'SURRENDERED';

  const surrendered = Boolean(
    outcome.surrendered ?? summaryText === 'SURRENDERED',
  );

  const wentToWar = Boolean(
    outcome.wentToWar ??
      (!surrendered &&
        (outcome.warOutcome != null ||
          wpRank > 0 ||
          wdRank > 0 ||
          summaryText.startsWith('WAR'))),
  );

  let warOutcome: 'win' | 'loss' | null = null;
  if (outcome.warOutcome === 'win' || outcome.warOutcome === 'loss') {
    warOutcome = outcome.warOutcome;
  } else if (typeof outcome.warWon === 'boolean' && wentToWar) {
    warOutcome = outcome.warWon ? 'win' : 'loss';
  } else if (wentToWar) {
    if (summaryText === 'WAR WON' || summaryText === 'WAR TIED · RAISE PAID') {
      warOutcome = 'win';
    } else if (summaryText === 'WAR LOST') {
      warOutcome = 'loss';
    } else if (wpRank > 0 && wdRank > 0) {
      const dealerWinsWar = wdRank > wpRank || (wdRank === wpRank && isUnfair);
      warOutcome = dealerWinsWar ? 'loss' : 'win';
    }
  }

  const mainNet = readNum(outcome.rawMainNet ?? outcome.mainNet, NaN);
  const wonRegularMain =
    !isTie &&
    !wentToWar &&
    !surrendered &&
    (pRank > 0 && dRank > 0
      ? pRank > dRank
      : summaryText === 'PLAYER WINS' ||
        outcome.won === true ||
        outcome.mainWon === true ||
        (Number.isFinite(mainNet) && mainNet > 0));

  const wonWar = wentToWar && warOutcome === 'win';
  const wonMain = wonRegularMain || wonWar;
  const roundNet = getRoundNetProfit(outcome);
  const roundHasNetProfit = roundNet === null || roundNet > 0;

  // A [2000]: Win 2,000 profit on the main hand (max +50/round, round must net profit)
  const mainProfit = Number.isFinite(mainNet)
    ? Math.max(0, Math.round(mainNet))
    : wonMain
      ? Math.max(0, readInt(outcome.mainBet ?? (outcome.bets as { main?: unknown } | undefined)?.main, 0))
      : 0;
  const ticksA = wonMain && roundHasNetProfit && mainProfit > 0 ? mainProfit : 0;

  // B [6]: Win 6 Wars that tie again on a 10, J, Q, K or A
  const warTiedAgain =
    outcome.warTieAgain === true ||
    summaryText === 'WAR TIED · RAISE PAID' ||
    (wpRank > 0 && wdRank > 0 && wpRank === wdRank);
  const secondTieRank = wpRank > 0 ? wpRank : wdRank;
  const ticksB =
    wonWar && warTiedAgain && secondTieRank >= 10 && secondTieRank <= 14
      ? 1
      : 0;

  // C [25]: Win 25 momentum combos (3 main wins in a row, or a War on 10 or a Face Card)
  const prevMainWinStreak = readInt(
    currentObjectives?.C?.metadata?.mainWinStreak,
    0,
  );
  let nextMainWinStreak = 0;
  let streakComboTicks = 0;
  if (wonMain) {
    const accumulated = prevMainWinStreak + 1;
    streakComboTicks = Math.floor(accumulated / 3);
    nextMainWinStreak = accumulated % 3;
  }

  const tieCardRank = pRank > 0 ? pRank : dRank;
  const warOn10OrFaceCard =
    wonWar && tieCardRank >= 10 && tieCardRank <= 13;

  const ticksC = streakComboTicks + (warOn10OrFaceCard ? 1 : 0);

  // D [10]: Win a War after tying on 2–4 (counts as 2), or win on a Tie bet
  //         (for the Tie bet to count, the player must net a profit in the round)
  let ticksD = 0;
  const tieBet = readInt(outcome.tieBet ?? (outcome.bets as { tie?: unknown } | undefined)?.tie, 0);
  const rawSide = readNum(outcome.rawSideNet ?? outcome.sideNet, 0);
  const tieBetWon = isTie && (rawSide > 0 || (tieBet > 0 && outcome.sideWon === true));
  if (wonWar && tieCardRank >= 2 && tieCardRank <= 4) {
    ticksD += 2;
  }
  if (tieBetWon && roundNet !== null && roundNet > 0) {
    ticksD += 1;
  }

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
    resetStreaks: wonMain ? undefined : ['C'],
    metadataUpdates: {
      C: { mainWinStreak: nextMainWinStreak },
    },
  });
};


// ============================================================================
// 11. Red Dog (Hearts Wing)
// ============================================================================
export const REDDOG_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 3000,
  B: 6,
  C: 3,
  D: 10,
};

export const reddogEvaluator: GameEvaluatorFn = (outcome, currentObjectives) => {
  const won = outcome.outcome === 'win' || outcome.won === true;
  const raised = Boolean(outcome.raised);
  const spread = readNum(outcome.spread, 0);
  const pair = Boolean(outcome.pair);
  const mainProfit = Math.max(
    0,
    Math.round(readNum(outcome.mainProfit ?? outcome.mainNet, 0)),
  );
  const roundNet = getRoundNetProfit(outcome);
  const roundHasNetProfit = roundNet === null || roundNet > 0;

  // A [3000]: Win profit on Ante and Raise
  const ticksA = won && roundHasNetProfit && mainProfit > 0 ? mainProfit : 0;

  // B [6]: Win 3 of a Kind
  const isThreeOfAKind = outcome.threeOfAKind === true || (won && pair);
  const ticksB = isThreeOfAKind ? 1 : 0;

  // C [3]: Win 4 consecutive raised hands, three times
  const prevStreak = readNum(
    (currentObjectives?.C?.metadata as Record<string, unknown> | undefined)?.raisedWinStreak,
    0,
  );
  let nextStreak = 0;
  let ticksC = 0;
  if (won && raised) {
    const accumulated = prevStreak + 1;
    ticksC = Math.floor(accumulated / 4);
    nextStreak = accumulated % 4;
  }

  // D [10]: Win a raised hand on a 1- or 2-card spread
  const narrowSpread = !pair && (spread === 1 || spread === 2);
  const ticksD = won && raised && narrowSpread ? 1 : 0;

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
    resetStreaks: won && raised ? undefined : ['C'],
    metadataUpdates: { C: { raisedWinStreak: nextStreak } },
  });
};

export const HEARTS_WING_OBJECTIVE_TARGETS: Readonly<
  Record<string, Record<ObjectiveType, number>>
> = {
  baccarat: BACCARAT_OBJECTIVE_TARGETS,
  roulette: ROULETTE_OBJECTIVE_TARGETS,
  craps: CRAPS_OBJECTIVE_TARGETS,
  sicbo: SICBO_OBJECTIVE_TARGETS,
  casinowar: CASINOWAR_OBJECTIVE_TARGETS,
  reddog: REDDOG_OBJECTIVE_TARGETS,
};

export const HEARTS_WING_EVALUATORS: Readonly<Record<string, GameEvaluatorFn>> = {
  baccarat: baccaratEvaluator,
  roulette: rouletteEvaluator,
  craps: crapsEvaluator,
  sicbo: sicboEvaluator,
  casinowar: casinowarEvaluator,
  reddog: reddogEvaluator,
};
