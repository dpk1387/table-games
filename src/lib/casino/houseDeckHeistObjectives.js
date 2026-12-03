/**
 * The House Deck Heist — per-game objectives.
 *
 * Every game has four objectives: A, B, C and D. The UI never labels them by
 * category. At run start the four are shuffled into two hidden pairs; each pair
 * hides one card and both objectives of a pair must be completed to turn it
 * face up.
 *
 * An objective scores from the event object a table reports for a finished
 * round. `track(event, state)` returns how much to add plus the next private
 * state (used by streaks and collection goals). A missing field scores nothing,
 * so objectives can never be credited by a round that did not report the facts.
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

/** A side-bet / combo objective: one credit per winning payout, rare hits count double. */
const sideBet = (text, target, { rare = () => false, weight = () => 1 } = {}) =>
  custom(text, target, (e) => {
    const wins = Math.max(0, Math.round(num(e?.sideWinCount))) || (e?.sideWin ? 1 : 0);
    if (!wins) return { add: 0 };
    let add = wins * Math.max(1, Math.round(num(weight(e)) || 1));
    if (rare(e)) add *= 2;
    return { add };
  });

/** The three ways four objectives can be split into two pairs. */
export const HEIST_PAIR_SPLITS = [
  [['a', 'b'], ['c', 'd']],
  [['a', 'c'], ['b', 'd']],
  [['a', 'd'], ['b', 'c']],
];

export const HEIST_OBJECTIVES = {
  /* ---------------- Spades wing — blackjack & variants ---------------- */
  blackjack: {
    a: count('Win 70 hands by standing on Hard 12–16 against a dealer bust', 70, (e) => e.bjHardStand),
    b: points('Hit 12 Natural Blackjacks (suited Ace + Jack of Spades counts as 2)', 12, (e) => num(e.bjNatural)),
    c: sideBet('Win 35 payouts across the featured side bets for this run', 35, { rare: (e) => e.sideRare }),
    d: points('Win 15 qualifying doubles or splits: hard 4–8, soft 18–20 vs 9/10/A, 10s, 5s, or 4s vs 7–A', 15, (e) => num(e.bjSubActions)),
  },
  freebet: {
    a: points('Win 65 hands using at least 1 Free Bet token (2+ tokens counts as 2)', 65, (e) => num(e.fbTwoTokens)),
    b: count('Win 10 token hands where the dealer finishes with 19, 20 or 21', 10, (e) => e.fbDealer1922),
    c: sideBet('Win 30 Pot of Gold or TriLux payouts', 30, { rare: (e) => e.sideRare }),
    d: count('Win 12 token hands with a free double on hard 11 vs Ace, or by hitting hard 17 / soft 19', 12, (e) => e.fbSub),
  },
  spanish21: {
    a: count('Win 50 hands using Double Down After Hit or Double Down Rescue', 50, (e) => e.spDdah || e.spRescue),
    b: count('Win 8 hands with a 5+ card hand (6-card win counts as 2; 7+ or a 6-7-8 / 7-7-7 bonus counts as 3)', 8, (e) => num(e.spFiveCard)),
    c: sideBet('Win 30 Match the Dealer payouts', 30, { rare: (e) => e.sideRare }),
    d: count('Win 10 hands by hitting Hard 17 or Soft 18, or doubling Hard 8 against a dealer 7–A', 10, (e) => e.spSub),
  },
  blackjackswitch: {
    a: points('Win 75 individual hands after switching your top cards', 75, (e) => num(e.swSwitchedWins)),
    b: points('Sweep both hands 8 times where at least one hand hits 21', 8, (e) => num(e.swSweep21)),
    c: sideBet('Win 22 Push 22 side-bet payouts', 22, { rare: (e) => e.sideRare }),
    d: points('Win 12 individual hands after switching a 19 or 20 into a 12–16 rescue (values must really move)', 12, (e) => num(e.swSubRescue)),
  },
  doubledownmadness: {
    a: points('Execute 95 winning Double Downs (doubling twice counts as 2, three or more times counts as 3)', 95, (e) => num(e.ddmDoubles)),
    b: count('Win 6 hands where you re-double at least twice and beat a dealer 19, 20 or 21', 6, (e) => e.ddmRedouble),
    c: sideBet('Win 32 payouts across the featured side bets for this run', 32, { rare: (e) => e.sideRare }),
    d: count('Win 12 hands by doubling a hard 17–19, or a hard 12–16 against a 10 or Ace', 12, (e) => e.ddmSubDouble),
  },

  /* ---------------- Hearts wing — table & dice games ---------------- */
  baccarat: {
    a: count('Win 75 3-card hands on Player or Banker', 75, (e) => e.bacThreeCard),
    b: points('Win 8 Natural 9s on Player or Banker', 8, (e) => num(e.bacNatural9)),
    c: sideBet('Win 32 payouts across the featured side bets for this run', 32, { rare: (e) => e.sideRare }),
    d: count('Win 20 hands on a Tie, Player Pair or Banker Pair bet with no Player or Banker main bet', 20, (e) => e.bacSub),
  },
  roulette: {
    a: points('Win 50 inside bets (max 6 numbers covered per spin)', 50, (e) => Math.min(6, num(e.rouStraightWins))),
    b: custom('Hit a straight-up number in all 3 Dozens, 4 separate times', 4, (e, s) => {
      const bits = { 1: false, 2: false, 3: false, ...(s?.bits || {}) };
      const straightCount = num(e?.rouStraightWins);
      for (const dozen of e?.rouDozenHits || []) if (bits[dozen] !== undefined) bits[dozen] = true;
      // A cycle cleared with one straight-up per spin is worth 2.
      const minPerSpin = straightCount > 0 ? Math.min(s?.minPerSpin ?? 2, Math.min(2, straightCount)) : (s?.minPerSpin ?? 2);
      if (bits[1] && bits[2] && bits[3]) {
        return { add: minPerSpin === 1 ? 2 : 1, state: { bits: { 1: false, 2: false, 3: false }, minPerSpin: 2 } };
      }
      return { add: 0, state: { bits, minPerSpin } };
    }),
    c: count('Win 25 spins where you hit 2+ overlapping inside bets covering 6 numbers or fewer', 25, (e) => e.rouComboWin),
    d: count('Win 12 spins on the basket bet with no other bets on the board (double-zero wheel)', 12, (e) => e.rouSub),
  },
  craps: {
    a: points('Establish and make 55 Pass Line or Come points', 55, (e) => num(e.crapsPointsMade)),
    b: points("Roll 6 hot shooters making at least 3 Pass/Come points before sevening out (5+ points counts as 2)", 6, (e) => num(e.crapsHotShooter)),
    c: points("Win 28 Hardways, Horn components or All Tall / All Small / Make 'Em All bets (2/12 Horn and Make 'Em All count as 2)", 28, (e) => num(e.crapsPropWins)),
    d: count("Win 12 rolls on the Don't Pass come-out, or an Any 7 during the point phase", 12, (e) => e.crapsSubDontPass),
  },
  sicbo: {
    a: points('Win 90 Big/Small bets', 90, (e) => num(e.sicBigSmallWins)),
    b: points('Hit 8 exact Sum bets on 4, 5, 16 or 17', 8, (e) => num(e.sicSumWins)),
    c: points('Win 25 rolls hitting at least 2 distinct bet categories (3 categories or Any Triple counts as 2)', 25, (e) => num(e.sicCombo)),
    d: count('Win 10 rolls on both Big and Small plus one Double/Triple, or a lone Sum 4 / 17', 10, (e) => e.sicSubRoll),
  },

  /* ---------------- Clubs wing — house-banked poker ---------------- */
  ultimateth: {
    a: count('Win 75 hands by checking pre-flop and raising on the Flop or River', 75, (e) => e.uthCheckRaise),
    b: points('Make 10 Flushes or better at showdown (Straight Flush or Royal Flush counts as 2)', 10, (e) => num(e.uthFlushPlus)),
    c: sideBet('Win 28 Trips side-bet payouts', 28, { rare: (e) => e.sideRare }),
    d: count('Win 12 hands with a 4x Pre-Flop raise using a bottom-30% trash hand', 12, (e) => e.uthSubTrash),
  },
  threecard: {
    a: count('Beat a qualifying dealer 85 times with Q-6-4 or better', 85, (e) => e.tcpBeatQualified),
    b: points('Hit 8 Three of a Kinds or better (Straight Flush or Mini Royal counts as 2)', 8, (e) => num(e.tcpStraightTrips)),
    c: sideBet('Win 32 Pair Plus or 6 Card Bonus payouts', 32, { rare: (e) => e.sideRare }),
    d: count('Win 15 hands after raising with Jack-high or worse', 15, (e) => e.tcpSubWeakRaise),
  },
  caribbeanstud: {
    a: count('Beat a qualifying dealer 70 times with Ace-King high, One Pair or Two Pair', 70, (e) => e.cspBeatQualified),
    b: count('Beat the dealer 5 times when both hands are Two Pair or better', 5, (e) => e.cspBeatTwoPair),
    c: count('Beat a qualifying dealer 8 times with Three of a Kind or better', 8, (e) => e.cspTripsPlus),
    d: count('Win 10 hands after a 2x raise with Jack-high or worse against a 7–10 upcard', 10, (e) => e.cspSubRaise),
  },
  crazy4poker: {
    a: count('Win 95 hands with a standard 1x Play raise (King-high or better)', 95, (e) => e.c4OneX),
    b: count('Win 10 hands with a 3x Play raise (Pair of Aces or better)', 10, (e) => e.c4ThreeX),
    c: sideBet('Win 30 Queens Up or Diamondz payouts', 30, { rare: (e) => e.sideRare }),
    d: count('Win 14 hands after a 1x Play raise with Jack-high or worse', 14, (e) => e.c4SubOneX),
  },
  highcardflush: {
    a: count('Win 85 hands with a standard 3-card or 4-card Flush', 85, (e) => e.hcfSmallFlush),
    b: points('Win 8 hands with a 5+ card Flush or Straight Flush (6+ card Flush or 4+ card Straight Flush counts as 2)', 8, (e) => num(e.hcfBigFlush)),
    c: sideBet('Win 14 Flush Bonus or Straight Flush Bonus payouts', 14, { rare: (e) => e.sideRare }),
    d: count('Win 12 hands after raising with an 8-high (or lower) 3-card Flush', 12, (e) => e.hcfSubRaise),
  },

  /* ---------------- Diamonds wing — stud, wild, pai gow, specialty ---------------- */
  djwild: {
    a: count('Win 85 natural hands (no wilds) with a Pair of 8s or better', 85, (e) => e.djNaturalPair),
    b: count('Win 8 hands with Four of a Kind or better (Five of a Kind or Wild Royal counts as 2)', 8, (e) => num(e.djFourPlus)),
    c: sideBet('Win 28 Trips or 2 Way Bad Beat payouts', 28, { rare: (e) => e.sideRare }),
    d: count('Win 10 natural hands after a 2x Play raise with High Card or a Pair of 6s or worse', 10, (e) => e.djSubRaise),
  },
  paigow: {
    a: count('Sweep both hands against the dealer 105 times', 105, (e) => e.pgSweep),
    b: count('Sweep both hands 12 times by splitting Two Pair', 12, (e) => e.pgSplitTwoPair),
    c: sideBet('Win 25 Ace High or Fortune payouts', 25, { rare: (e) => e.sideRare }),
    d: count('Sweep both hands 10 times after a non-house-way split', 10, (e) => e.pgSubSweep),
  },
  mississippistud: {
    a: count('Hit 85 paying hands (Jacks or Better+)', 85, (e) => e.msPaying),
    b: count('Win 8 hands raising 3x on all three streets and finishing Two Pair or better', 8, (e) => e.msThreeX),
    c: sideBet('Win 28 3 Card Bonus payouts', 28, { rare: (e) => e.sideRare }),
    d: count('Win 12 hands by raising 3x on 3rd Street with a 1-point-or-less unpaired, unsuited hand', 12, (e) => e.msSubThirdStreet),
  },
  letitride: {
    a: count('Hit 95 paying hands (Pair of 10s+)', 95, (e) => e.lirPaying),
    b: count('Win 10 hands where all 3 bets ride to the river', 10, (e) => e.lirAllRide),
    c: sideBet('Win 28 3 Card Bonus payouts', 28, { rare: (e) => e.sideRare }),
    d: count('Win 18 hands letting Bet #1 ride with no pair and no 3-card flush', 18, (e) => e.lirSubBet1),
  },
  videopoker: {
    a: points('Hit 125 Two Pair, Three-of-a-Kind, Straight or Flush hands', 125, (e) => num(e.vpLowPay)),
    b: count('Hit 8 Full Houses or better (Four of a Kind counts as 2)', 8, (e) => num(e.vpFullHouse)),
    c: sideBet('Convert 28 unmade dealt hands into a paying hand on the draw', 28, { rare: (e) => e.sideRare }),
    d: count('Hit 6 Full Houses or better after breaking a dealt paying pair or Two Pair', 6, (e) => e.vpSubBreak),
  },
  keno: {
    a: count('Hit 90 net-winning 6+ spot tickets', 90, (e) => e.kenoNetBig),
    b: count('Hit 8 tickets catching at least half your spots and paying 2-for-1 or more', 8, (e) => e.kenoHalf),
    c: sideBet('Win 28 net-winning 8–10 spot tickets split top/bottom with both halves catching 2+', 28, { rare: (e) => e.sideRare }),
    d: count('Hit 8 net-winning 10+ spot tickets with 0 catches', 8, (e) => e.kenoSub),
  },
  casinowar: {
    a: count('Win 175 main hands (winning a War counts as 3)', 175, (e) => num(e.cwMainWin)),
    b: count('Win 6 Wars that tie again on a 10, J, Q, K or A', 6, (e) => e.cwWarHigh),
    c: count('Win 25 momentum combos (3 main wins in a row, or a War on 10 or a Face Card)', 25, (e) => e.cwMomentum),
    d: points('Win 5 Wars after tying on a 2, 3 or 4 (each counts as 2), or surrender 10 times after tying on a 10–A', 10, (e) => num(e.cwSubWarLow)),
  },
};

export const HEIST_OBJECTIVE_SLOTS = ['a', 'b', 'c', 'd'];

export function heistObjectivesFor(gameKey) {
  return HEIST_OBJECTIVES[gameKey] || null;
}

export function hasHeistObjectives(gameKey) {
  const game = HEIST_OBJECTIVES[gameKey];
  return Boolean(game?.a && game?.b && game?.c && game?.d);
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

/** The married pairs for one game, in slot order. */
export function heistPairsFor(run, gameKey) {
  const g = run?.games?.[gameKey];
  if (!g?.pairs) return null;
  return g.pairs;
}

/**
 * The bottom-30% starting hands for Ultimate Texas Hold'em Objective D, shown
 * in the UI as a grid (suited combos first, then-offsuit).
 */
export const UTH_TRASH_HANDS = [
  '83s', '82s', '73s', '72s', '63s', '62s', '52s', '43s', '42s', '32s',
  'J3o', 'J2o', 'T5o', 'T4o', 'T3o', 'T2o', '95o', '94o', '93o', '92o',
  '86o', '85o', '84o', '83o', '82o', '72o', '73o', '74o', '75o', '76o',
  '62o', '63o', '64o', '65o', '52o', '53o', '54o', '42o', '43o', '32o',
];
