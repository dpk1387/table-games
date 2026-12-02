/**
 * The House Deck Heist — per-game objectives.
 *
 * Every game has three objectives:
 *   A + B  -> Card Slot 1 (the combo lock)
 *   C      -> Card Slot 2 (the solo lock)
 *
 * Each objective is scored from the event object the table hands us for a
 * finished round. Objectives carry a single progress bar: `track(event, state)`
 * returns how much to add plus the next private state (used by streaks and
 * collection goals). An objective can never be credited by a round that did not
 * report the facts it asks for, so a missing field simply scores nothing.
 */

/** One point per qualifying round. */
const count = (text, target, pred) => ({
  text,
  target,
  track: (e) => ({ add: pred(e) ? 1 : 0 }),
});

/** Weighted points per qualifying round (quads count as 5, and so on). */
const points = (text, target, fn) => ({
  text,
  target,
  track: (e) => ({ add: Math.max(0, Math.round(fn(e) || 0)) }),
});

/** Full control over the counter and its state. */
const custom = (text, target, track) => ({ text, target, track });

const num = (value) => (Number.isFinite(value) ? value : 0);

export const HEIST_OBJECTIVES = {
  /* ---------------- Spades wing — blackjack & variants ---------------- */
  blackjack: {
    a: count('Win 75 hands standing on a hard 12–16 against a bust card', 75, (e) => e.bjHardStand),
    b: count('Win 50 hands with a Double Down or a Split', 50, (e) => e.bjDoubleSplit),
    c: count('Win 20 hands doubling a hard 4–8 or a soft 18–20 vs 9/10/A, or splitting 10s, 5s or 4s vs 7–A', 20, (e) => e.bjSubDouble || e.bjSubSplit),
  },
  freebet: {
    a: count('Win 100 hands using 2 or more Free Bet tokens', 100, (e) => e.fbTwoTokens),
    b: count('Win 30 token hands where the dealer makes 19, 20 or pushes on 22', 30, (e) => e.fbDealer1922),
    c: count('Win 20 token hands with a free double on hard 11 vs Ace, or by hitting hard 17 / soft 19', 20, (e) => e.fbSub),
  },
  spanish21: {
    a: count('Win 50 hands with 5 or more cards', 50, (e) => e.spFiveCard),
    b: count('Win 30 hands with a Double Down after a hit, or a winning Double Down Rescue', 30, (e) => e.spDdah || e.spRescue),
    c: count('Win 15 hands by hitting a hard 17 or soft 18, or doubling on a hard 8', 15, (e) => e.spSub),
  },
  blackjackswitch: {
    a: count('Win 105 individual hands after switching your top cards', 105, (e) => num(e.swSwitchedWins)),
    b: count('Sweep both hands (no pushes) 100 times', 100, (e) => e.swSweep),
    c: count('Win 20 hands by switching a 19 or 20 into a 12–16 rescue (values must really move)', 20, (e) => e.swSubRescue),
  },
  doubledownmadness: {
    a: points('Execute 150 winning Double Downs (each re-double counts)', 150, (e) => num(e.ddmDoubles)),
    b: count('Win 60 hands after doubling on a hard 12–16 or soft 13–18', 60, (e) => e.ddmMidDouble),
    c: count('Win 25 hands by doubling a hard 17–19, or a hard 12–16 against a 10 or Ace', 25, (e) => e.ddmSubDouble),
  },

  /* ---------------- Hearts wing — table & dice games ---------------- */
  baccarat: {
    a: count('Win 125 hands that go to a third card', 125, (e) => e.bacThreeCard),
    b: custom('Win 250 alternating streaks (Banker right after Player, or Player right after Banker)', 250, (e, s) => {
      const last = s?.last || null;
      const side = e?.winSide || null;
      if (!side) return { add: 0, state: s || {} };
      const add = last && last !== side ? 1 : 0;
      return { add, state: { last: side } };
    }),
    c: count('Win 25 hands on a Tie bet, or on Banker with a Player Pair / Dragon Bonus side bet', 25, (e) => e.bacSub),
  },
  roulette: {
    a: points('Win 20 straight-up inside bets (max 2 numbers a spin, no outside bets)', 20, (e) => Math.min(2, num(e.rouStraightWins))),
    b: custom('Hit a straight-up number in all 3 Dozens, 10 separate times', 10, (e, s) => {
      const bits = s?.bits ? { ...s.bits } : { 1: false, 2: false, 3: false };
      for (const dozen of e?.rouDozenHits || []) if (bits[dozen] !== undefined) bits[dozen] = true;
      if (bits[1] && bits[2] && bits[3]) return { add: 1, state: { bits: { 1: false, 2: false, 3: false } } };
      return { add: 0, state: { bits } };
    }),
    c: count('Win 5 straight-up bets on 0/00/000, or on a number held for 5+ spins in a row', 5, (e) => e.rouSub),
  },
  craps: {
    a: points('Establish and make 100 Pass Line or Come points', 100, (e) => num(e.crapsPointsMade)),
    b: custom('Win 40 Come-Out rolls (7 or 11) and hit 15 Hardways', 55, (e, s) => {
      // 40 + 15 = the bar target, so the bar only fills when both parts are done.
      const before = { co: s?.co || 0, hw: s?.hw || 0 };
      const co = Math.min(40, before.co + (e?.crapsComeOutWin ? 1 : 0));
      const hw = Math.min(15, before.hw + num(e?.crapsHardwayWins));
      return { add: co - before.co + (hw - before.hw), state: { co, hw } };
    }),
    c: count("Win 10 Come-Out rolls on the Don't Pass Line", 10, (e) => e.crapsSubDontPass),
  },
  sicbo: {
    a: points('Win 30 standalone Sum bets (4–17)', 30, (e) => Math.min(2, num(e.sicSumWins))),
    b: custom('Win 200 Big/Small bets and hit 25 Domino combinations', 225, (e, s) => {
      // 200 + 25 = the bar target, so the bar only fills when both parts are done.
      const before = { big: s?.big || 0, dom: s?.dom || 0 };
      const big = Math.min(200, before.big + num(e?.sicBigSmallWins));
      const dom = Math.min(25, before.dom + num(e?.sicDominoWins));
      return { add: big - before.big + (dom - before.dom), state: { big, dom } };
    }),
    c: count('Win 10 rolls with a winning Sum bet and a winning Domino bet together', 10, (e) => e.sicCombo),
  },

  /* ---------------- Clubs wing — house-banked poker ---------------- */
  ultimateth: {
    a: count('Win 120 hands that checked pre-flop and raised on the Flop or River', 120, (e) => e.uthCheckRaise),
    b: count('Win 40 hands with a 4x Pre-Flop raise on a standard hand', 40, (e) => e.uthFourX),
    c: count('Win 20 hands with a 4x Pre-Flop raise on a bottom-30% trash hand', 20, (e) => e.uthSubTrash),
  },
  threecard: {
    a: count('Beat a qualifying dealer 150 times with Q-6-4 or better', 150, (e) => e.tcpBeatQualified),
    b: count('Win 75 Ante Bonus or Pair Plus payouts (Straight or better counts as 3)', 75, (e) => num(e.tcpBonusWins)),
    c: count('Beat the dealer 25 times after raising with 10-high or worse', 25, (e) => e.tcpSubWeakRaise),
  },
  caribbeanstud: {
    a: count('Beat an AK+ dealer with One Pair or Ace-King high', 105, (e) => e.cspBeatQualified),
    b: count('Beat an AK+ dealer with Two Pair or better', 50, (e) => e.cspBeatTwoPair),
    c: count('Beat a qualifying dealer after a 2x raise with Jack-high or worse against 7–10', 15, (e) => e.cspSubRaise),
  },
  crazy4poker: {
    a: count('Win 180 hands with a standard 1x Play raise', 180, (e) => e.c4OneX),
    b: count('Win 90 hands with a 3x Play raise', 90, (e) => e.c4ThreeX),
    c: count('Win 20 hands after a 1x Play raise with Queen-high or worse', 20, (e) => e.c4SubOneX),
  },
  highcardflush: {
    a: count('Win 155 hands with a 3-card or 4-card Flush', 155, (e) => e.hcfSmallFlush),
    b: count('Win 40 hands with a 5-card or 6-card Flush, or any Straight Flush', 40, (e) => e.hcfBigFlush),
    c: count('Win 20 hands after raising with a 7-high or lower 3-card Flush', 20, (e) => e.hcfSubRaise),
  },

  /* ---------------- Diamonds wing — stud, wild, pai gow, specialty ---------------- */
  djwild: {
    a: count('Win 160 natural hands (no wilds) with a Pair of 8s or better', 160, (e) => e.djNaturalPair),
    b: count('Win 100 hands with a Full House or better', 100, (e) => e.djFullHouse),
    c: count('Win 15 natural hands after a 2x Play raise with High Card or a Pair of 6s or worse', 15, (e) => e.djSubRaise),
  },
  paigow: {
    a: count('Sweep both hands against the dealer 225 times', 225, (e) => e.pgSweep),
    b: count('Sweep both hands after splitting Two Pair', 60, (e) => e.pgSplitTwoPair),
    c: count('Sweep both hands after splitting Trips, or keeping Two Pair in the back', 15, (e) => e.pgSubSweep),
  },
  mississippistud: {
    a: count('Hit 175 paying hands (Jacks or Better+)', 175, (e) => e.msPaying),
    b: points('Win 40 hands with 3x raises on at least two streets (all three counts as 3)', 40, (e) => (e.msPaying ? num(e.msThreeX) : 0)),
    c: count('Win 10 hands by raising 3x on 3rd Street with a 1-point-or-less unpaired, unsuited hand', 10, (e) => e.msSubThirdStreet),
  },
  letitride: {
    a: count('Hit 200 paying hands (Pair of 10s+)', 200, (e) => e.lirPaying),
    b: count('Win 50 hands with all 3 bets riding to the river', 50, (e) => e.lirAllRide),
    c: count('Win 15 hands after letting Bet #1 ride with no pair, flush or straight draw', 15, (e) => e.lirSubBet1),
  },
  videopoker: {
    a: count('Hit 300 Two Pair, Three-of-a-Kind, Straight or Flush hands', 300, (e) => e.vpLowPay),
    b: points('Hit 50 Full Houses or better (Quads count as 5, Straight Flush/Royal as 20)', 50, (e) => {
      if (e?.vpStraightFlush) return 20;
      if (e?.vpQuads) return 5;
      return e?.vpFullHouse ? 1 : 0;
    }),
    c: count('Hit 10 Full Houses or better after breaking a dealt paying pair or Two Pair', 10, (e) => e.vpSubBreak),
  },
  keno: {
    a: count('Hit 200 net-winning 6+ spot tickets', 200, (e) => e.kenoNetBig),
    b: count('Hit 35 tickets catching half your spots and paying at least 2-for-1', 35, (e) => e.kenoHalf),
    c: count('Hit 15 net-winning 10+ spot tickets with 0 catches, or 8+ spot tickets picked by hand', 15, (e) => e.kenoSub),
  },
  casinowar: {
    a: count('Win 400 main hands', 400, (e) => e.cwMainWin),
    b: count('Win 35 standard Wars (tying on 5 through Ace)', 35, (e) => e.cwWarHigh),
    c: count('Win 5 Wars after tying on a 2, 3 or 4', 5, (e) => e.cwSubWarLow),
  },
};

export const HEIST_OBJECTIVE_SLOTS = ['a', 'b', 'c'];

/** Card Slot 1 needs A and B; Card Slot 2 needs C. */
export const HEIST_SLOT_OBJECTIVES = { a: ['a', 'b'], b: ['c'] };

export function heistObjectivesFor(gameKey) {
  return HEIST_OBJECTIVES[gameKey] || null;
}

export function hasHeistObjectives(gameKey) {
  return Boolean(HEIST_OBJECTIVES[gameKey]?.a && HEIST_OBJECTIVES[gameKey]?.b && HEIST_OBJECTIVES[gameKey]?.c);
}

/** Never throws: a malformed event just scores nothing. */
export function heistObjectiveTest(gameKey, objectiveKey, event, state) {
  const objective = HEIST_OBJECTIVES[gameKey]?.[objectiveKey];
  if (!objective || !event) return { add: 0, state };
  try {
    const { add, state: nextState } = objective.track(event, state) || { add: 0 };
    return { add: Math.max(0, Math.round(num(add))), state: nextState === undefined ? state : nextState };
  } catch {
    return { add: 0, state };
  }
}

export const HEIST_OBJECTIVE_COUNT = Object.values(HEIST_OBJECTIVES).reduce(
  (total, game) => total + HEIST_OBJECTIVE_SLOTS.filter((key) => game[key]).length,
  0,
);

/**
 * The bottom-30% starting hands for Ultimate Texas Hold'em Objective C, shown
 * in the UI as a grid (suited combos first, then offsuit).
 */
export const UTH_TRASH_HANDS = [
  '83s', '82s', '73s', '72s', '63s', '62s', '52s', '43s', '42s', '32s',
  'J3o', 'J2o', 'T5o', 'T4o', 'T3o', 'T2o', '95o', '94o', '93o', '92o',
  '86o', '85o', '84o', '83o', '82o', '72o', '73o', '74o', '75o', '76o',
  '62o', '63o', '64o', '65o', '52o', '53o', '54o', '42o', '43o', '32o',
];
