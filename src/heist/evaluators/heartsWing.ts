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
}

interface RouletteBetLike {
  type?: string;
  numbers?: Array<string | number>;
  wager?: number;
  label?: string;
}

interface SicBoBetLike {
  type?: string;
  nums?: number[];
  numbers?: number[];
  wager?: number;
  label?: string;
  win?: boolean;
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

// ============================================================================
// 6. Baccarat
// ============================================================================
export const BACCARAT_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 75,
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

  // A [75]: Win 3-card hands on Player or Banker
  // B [8]: Win Natural 9s on Player or Banker
  if (finalPCards.length > 0 || finalBCards.length > 0) {
    if (winner === 'player' && pWager > 0) {
      if (finalPCards.length >= 3) ticksA += 1;
      if (finalPCards.length === 2 && pFinal === 9) ticksB += 1;
    } else if (winner === 'banker' && bWager > 0) {
      if (finalBCards.length >= 3) ticksA += 1;
      if (finalBCards.length === 2 && bFinal === 9) ticksB += 1;
    }
  } else if (Array.isArray(outcome.winners)) {
    for (const w of outcome.winners as BaccaratWinnerLike[]) {
      const cards = readInt(w?.cards);
      const total = readInt(w?.total, -1);
      if (cards >= 3) ticksA += 1;
      if (cards === 2 && total === 9) ticksB += 1;
    }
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

  // D [20]: Win hands on Tie, Player Pair, or Banker Pair with NO Player or Banker main bet
  let ticksD = 0;
  if (pWager <= 0 && bWager <= 0) {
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
      readInt(sideBets.playerPair) > 0 &&
      !pPairExplicitFalse &&
      (isBaccaratSideWin(sideResults.playerPair) || pPair2);
    const bPairWin =
      readInt(sideBets.bankerPair) > 0 &&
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

function normalizeRouletteNum(n: unknown): string {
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

  // A [50]: Win inside bets (max 6 numbers covered per spin; Straight-Up hit = +2)
  let ticksA = 0;
  if (
    allCoveredNumbers.size > 0 &&
    allCoveredNumbers.size <= 6 &&
    winningInsideBets.length > 0
  ) {
    const straightWon = winningInsideBets.some(
      (b) => String(b.type ?? '').toLowerCase() === 'straight',
    );
    ticksA = straightWon ? 2 : 1;
  }

  // B [4]: Hit a straight-up number in all 3 Dozens, 4 separate times (<= 2 straight-ups/spin;
  // +2 if every hit in the cycle used only 1 straight-up on the board), tracked in metadata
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

    allSingleStraight = allSingleStraight && straightNumbers.size === 1;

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

  // C [25]: Win spins hitting 2+ overlapping inside bets covering <= 6 numbers (+2 on 0/00/000)
  let ticksC = 0;
  if (allCoveredNumbers.size > 0 && allCoveredNumbers.size <= 6) {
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
    metadataUpdates: metaUpdateB ? { B: metaUpdateB } : undefined,
  });
};

// ============================================================================
// 8. Craps
// ============================================================================
export const CRAPS_OBJECTIVE_TARGETS: Record<ObjectiveType, number> = {
  A: 55,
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
  const dontPassBet = readInt(bets.dontPass);
  const propSevenBet = readInt(bets.propSeven);

  // A [55]: Establish and make Pass Line or Come points
  let passPointMade = 0;
  if (
    (pointBeforeRoll !== null && sum > 0 && sum === pointBeforeRoll && passBet > 0) ||
    outcome.passPointMade === true ||
    outcomeNotes.some((n) => n.includes('Pass Line Point Hit!'))
  ) {
    passPointMade = 1;
  }

  let comePointsMade = 0;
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
    }
  } else {
    comePointsMade = outcomeNotes.filter((n) =>
      /Come\s+Point\s+(Hit|Win|Made)/i.test(n),
    ).length;
  }

  const ticksA = passPointMade + comePointsMade;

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
  } else if (ticksA > 0) {
    shooterPoints += ticksA;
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
  if (readInt(bets.horn) > 0) {
    if (sum === 2 || sum === 12) ticksC += 2;
    else if (sum === 3 || sum === 11) ticksC += 1;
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

  // D [12]: Win on Don't Pass come-out (2 or 3) OR Any 7 during point phase
  let ticksD = 0;
  const dontPassComeOutWin =
    pointBeforeRoll === null && dontPassBet > 0 && (sum === 2 || sum === 3);
  const any7PointWin =
    pointBeforeRoll !== null && propSevenBet > 0 && sum === 7;
  if (dontPassComeOutWin || any7PointWin) {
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
  A: 90,
  B: 8,
  C: 25,
  D: 10,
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

  let ticksA = 0;
  let ticksB = 0;
  const winningCategories = new Set<string>();
  let anyTripleWon = false;

  let hasBigBet = false;
  let hasSmallBet = false;
  let bigWon = false;
  let smallWon = false;
  let hasDoubleOrTripleBet = false;
  let hasDoubleOrTripleWin = false;

  const winningBets: SicBoBetLike[] = [];

  for (const bet of activeBets) {
    const t = String(bet.type ?? '').toLowerCase();
    if (t === 'big') hasBigBet = true;
    if (t === 'small') hasSmallBet = true;
    if (t === 'double' || t === 'triple' || t === 'anytriple') {
      hasDoubleOrTripleBet = true;
    }

    const won = evaluateSicBoSingleBet(bet, dice, opts);
    if (!won) continue;

    winningBets.push(bet);
    winningCategories.add(getSicBoBetCategory(t));

    // A [90]: Win Big/Small bets
    if (t === 'big' || t === 'small') {
      ticksA += 1;
      if (t === 'big') bigWon = true;
      if (t === 'small') smallWon = true;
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
    if (t === 'double' || t === 'triple' || t === 'anytriple') {
      hasDoubleOrTripleWin = true;
    }
  }

  // Fallback for challenge-style wonTotals when bets array is not passed
  if (activeBets.length === 0 && Array.isArray(outcome.wonTotals)) {
    for (const tot of outcome.wonTotals) {
      if ([4, 5, 16, 17].includes(readInt(tot, -1))) {
        ticksB += 1;
      }
    }
  }

  // C [25]: Win rolls hitting >= 2 distinct bet categories (3 categories or Any Triple = 2)
  let ticksC = 0;
  if (winningCategories.size >= 3 || anyTripleWon) {
    ticksC = 2;
  } else if (winningCategories.size >= 2) {
    ticksC = 1;
  }

  // D [10]: Win rolls on both Big and Small + one Double/Triple, OR a lone Sum 4 / 17
  let ticksD = 0;
  const loneSum4Or17 =
    activeBets.length === 1 &&
    String(activeBets[0].type ?? '').toLowerCase() === 'total' &&
    (() => {
      const nums = Array.isArray(activeBets[0].nums)
        ? activeBets[0].nums
        : activeBets[0].numbers ?? [];
      const target = readInt(nums[0], -1);
      return (target === 4 || target === 17) && winningBets.length === 1;
    })();

  const hasExplicitNet =
    typeof outcome.rawMainNet === 'number' || typeof outcome.mainNet === 'number';
  const net =
    typeof outcome.rawMainNet === 'number'
      ? outcome.rawMainNet
      : typeof outcome.mainNet === 'number'
        ? outcome.mainNet
        : 1;

  const bigSmallPlusDoubleTripleWin =
    hasBigBet &&
    hasSmallBet &&
    bigWon &&
    smallWon &&
    hasDoubleOrTripleBet &&
    hasDoubleOrTripleWin &&
    (!hasExplicitNet || net > 0);

  if (loneSum4Or17 || bigSmallPlusDoubleTripleWin) {
    ticksD = 1;
  }

  return emptyResult({
    ticksEarned: { A: ticksA, B: ticksB, C: ticksC, D: ticksD },
  });
};

export const HEARTS_WING_OBJECTIVE_TARGETS: Readonly<
  Record<string, Record<ObjectiveType, number>>
> = {
  baccarat: BACCARAT_OBJECTIVE_TARGETS,
  roulette: ROULETTE_OBJECTIVE_TARGETS,
  craps: CRAPS_OBJECTIVE_TARGETS,
  sicbo: SICBO_OBJECTIVE_TARGETS,
};

export const HEARTS_WING_EVALUATORS: Readonly<Record<string, GameEvaluatorFn>> = {
  baccarat: baccaratEvaluator,
  roulette: rouletteEvaluator,
  craps: crapsEvaluator,
  sicbo: sicboEvaluator,
};
