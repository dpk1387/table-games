/**
 * The House Deck Heist — per-game objectives.
 *
 * Every objective is scored from the event object the table hands us for a
 * finished round:
 *   { win, push, loss, net, sideWin }
 * Anything a game does not report stays false, so an objective can never be
 * credited by a round it did not see.
 */

const winGoal = (target, name) => ({
  name,
  counters: { main: target },
  test: (e) => (e && e.win ? { main: 1 } : {}),
});

const winNetGoal = (target, units, name) => ({
  name,
  counters: { main: target },
  test: (e) => (e && e.win && (e.net || 0) >= units ? { main: 1 } : {}),
});

const winSideGoal = (target, name) => ({
  name,
  counters: { main: target },
  test: (e) => (e && e.win && e.sideWin ? { main: 1 } : {}),
});

/** Two objectives per game: the first is the long grind, the second the sharp one. */
export const HEIST_OBJECTIVES = {
  /* ------------------------------- SPADES ------------------------------- */
  blackjack: {
    a: winGoal(150, 'Win 150 main hands'),
    b: winNetGoal(40, 3, 'Win 40 hands worth 3 units or more'),
  },
  freebet: {
    a: winGoal(150, 'Win 150 main hands'),
    b: winSideGoal(40, 'Win 40 hands with a Pot of Gold or TriLux payout'),
  },
  spanish21: {
    a: winGoal(150, 'Win 150 main hands'),
    b: winSideGoal(40, 'Win 40 hands with a Match the Dealer payout'),
  },
  blackjackswitch: {
    a: winGoal(150, 'Win 150 main hands'),
    b: winNetGoal(40, 3, 'Win 40 hands worth 3 units or more'),
  },
  doubledownmadness: {
    a: winGoal(150, 'Win 150 main hands'),
    b: winNetGoal(50, 4, 'Win 50 hands worth 4 units or more'),
  },

  /* ------------------------------- HEARTS ------------------------------- */
  baccarat: {
    a: winGoal(125, 'Win 125 main bets'),
    b: winSideGoal(35, 'Win 35 main bets with a side-bet payout'),
  },
  roulette: {
    a: winGoal(150, 'Win 150 spins'),
    b: winNetGoal(40, 5, 'Win 40 spins worth 5 units or more'),
  },
  craps: {
    a: winGoal(150, 'Win 150 rolls'),
    b: winNetGoal(30, 5, 'Win 30 rolls worth 5 units or more'),
  },
  sicbo: {
    a: winGoal(150, 'Win 150 rolls'),
    b: winNetGoal(30, 4, 'Win 30 rolls worth 4 units or more'),
  },

  /* ------------------------------- CLUBS -------------------------------- */
  ultimateth: {
    a: winGoal(120, 'Win 120 hands'),
    b: winNetGoal(40, 4, 'Win 40 hands worth 4 units or more'),
  },
  threecard: {
    a: winGoal(120, 'Win 120 hands'),
    b: winSideGoal(30, 'Win 30 hands with a Pair Plus or 6-Card Bonus payout'),
  },
  caribbeanstud: {
    a: winGoal(120, 'Win 120 hands'),
    b: winSideGoal(30, 'Win 30 hands with a Bonus payout'),
  },
  crazy4poker: {
    a: winGoal(120, 'Win 120 hands'),
    b: winSideGoal(30, 'Win 30 hands with a Queens Up payout'),
  },
  highcardflush: {
    a: winGoal(120, 'Win 120 hands'),
    b: winSideGoal(30, 'Win 30 hands with a Flush or Straight Flush bonus'),
  },

  /* ------------------------------ DIAMONDS ------------------------------ */
  djwild: {
    a: winGoal(120, 'Win 120 hands'),
    b: winSideGoal(30, 'Win 30 hands with a Trips or Bad Beat payout'),
  },
  paigow: {
    a: winGoal(200, 'Win 200 hands (a push is not a win)'),
    b: winSideGoal(30, 'Win 30 hands with an Ace-High or Fortune payout'),
  },
  mississippistud: {
    a: winGoal(100, 'Win 100 hands'),
    b: winNetGoal(30, 6, 'Win 30 hands worth 6 units or more'),
  },
  letitride: {
    a: winGoal(100, 'Win 100 hands'),
    b: winSideGoal(30, 'Win 30 hands with a 3-Card Bonus payout'),
  },
  videopoker: {
    a: winGoal(150, 'Win 150 hands'),
    b: winNetGoal(30, 5, 'Win 30 hands worth 5 units or more'),
  },
  keno: {
    a: winGoal(75, 'Win 75 tickets'),
    b: winNetGoal(25, 3, 'Win 25 tickets worth 3 units or more'),
  },
  casinowar: {
    a: winGoal(150, 'Win 150 main hands'),
    b: winNetGoal(30, 3, 'Win 30 hands worth 3 units or more'),
  },
};

export const HEIST_OBJECTIVE_LABELS = { a: 'Objective A', b: 'Objective B' };

export function objectiveTargetCounters(gameKey, slot) {
  return HEIST_OBJECTIVES[gameKey]?.[slot]?.counters || { main: 1 };
}

/** Returns the counter increments for one round, never throws. */
export function heistObjectiveTest(gameKey, slot, event) {
  try {
    const definition = HEIST_OBJECTIVES[gameKey]?.[slot];
    if (!definition) return {};
    return definition.test(event) || {};
  } catch {
    return {};
  }
}

export const HEIST_OBJECTIVE_COUNT = Object.values(HEIST_OBJECTIVES).reduce(
  (sum, game) => sum + Object.keys(game).length,
  0,
);
