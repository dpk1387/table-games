import type { HeistGameConfig } from './types';

// Economy & Limits (whole-integer chip math)
export const STARTING_BANKROLL = 7000;
export const MAX_BANKROLL = 12500;
export const COLLATERAL_RELOCK_FLOOR = 1750;
export const CHIP_DENOMINATIONS = [1, 5, 25] as const;
export const CHIP_STEP = 1;
export const MAIN_BET_MIN = 5;
export const MAIN_BET_MAX = 25;
export const SIDE_BET_MIN = 1;

// Run & Perk/Curse Constants
export const INITIAL_REVEALED_CARDS = 7;
export const NATIVE_VS_FOREIGN_SLOTS_PER_WING = {
  native: 7,
  foreign: 3,
} as const;
export const VAULT_UNLOCK_THRESHOLD = 36;
export const MAX_EQUIPPED_VAULT_CARDS = 2;
/** Paid scouting is capped at six reveals per run; the seventh is not offered. */
export const SCOUT_COSTS = [200, 300, 450, 600, 800, 1100] as const;
export const MAX_PAID_SCOUTS = SCOUT_COSTS.length;
export const PEEK_BASE_COST = SCOUT_COSTS[0];

/** Price of the next paid scouting reveal; past the cap there is no next reveal. */
export function getScoutCost(paidScouts: number): number {
  const idx = Math.max(0, Math.min(Math.trunc(paidScouts), MAX_PAID_SCOUTS - 1));
  return SCOUT_COSTS[idx];
}

/** Deterministic seed for the daily Heist run: same for everyone on that date. */
export function getDailyHeistSeed(date: Date = new Date()): number {
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % 900000000 + 100000000;
}

export type DailyHeistMode = 'fair' | 'unfair' | 'rigged' | 'advantage';

/** Weighted daily mode (55% fair, 30% unfair, 12% rigged, 3% advantage), deterministic per date. */
export function getDailyHeistMode(date: Date = new Date()): DailyHeistMode {
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}|mode`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const roll = (hash >>> 0) % 100;
  if (roll < 55) return 'fair';
  if (roll < 85) return 'unfair';
  if (roll < 97) return 'rigged';
  return 'advantage';
}

export function getDailyHeistLabel(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const PERK_VALUES = {
  bankroll_injection: 500,
  side_bet_edge_refund: 1,
  high_roller_ceiling_delta: 10,
  target_relief_ratio: 0.15,
  push_protection_interval: 10,
  progress_accelerator_interval: 5,
} as const;

export const CURSE_VALUES = {
  min_bet_hike_delta: 5,
  bet_ceiling_drop_delta: -5,
  side_bet_lock_cap: 2,
  house_rake_rate: 0.05,
  house_rake_min: 1,
  house_rake_min_win: 10,
  wing_quarantine_rounds: 50,
  wing_quarantine_rounds_autoplay: 100,
  wing_quarantine_min_bet: 15,
} as const;

// 23-game registry mapped to exact repo game IDs, Wing assignment, native side-bet rules, and autoplay support
export const GAME_REGISTRY: Readonly<Record<string, HeistGameConfig>> = {
  // SPADES: Blackjack variants (6 games)
  blackjack: {
    gameId: 'blackjack',
    displayName: 'Blackjack',
    wing: 'spades',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        pairs: 50,
        twentyOne: 50,
        sevens: 25,
        buster: 25,
        luckyLucky: 25,
      },
      equalToMainSpots: [],
      description: 'Pairs & 21+3 capped at 50% of table max; 777, Buster & Lucky Lucky capped at 25% of table max (floored integer).',
    },
  },
  freebet: {
    gameId: 'freebet',
    displayName: 'Free Bet Blackjack',
    wing: 'spades',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        potOfGold: 20,
        triLux: 50,
      },
      equalToMainSpots: [],
      description: 'Pot of Gold capped at 20% of table max; TriLux capped at 50% of table max (floored integer).',
    },
  },
  spanish21: {
    gameId: 'spanish21',
    displayName: 'Spanish 21',
    wing: 'spades',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'equal_to_main',
      spotPercentOfMax: {},
      equalToMainSpots: ['matchDealer'],
      description: 'Match the Dealer capped at the active seat main wager (up to table max).',
    },
  },
  blackjackswitch: {
    gameId: 'blackjackswitch',
    displayName: 'Blackjack Switch',
    wing: 'spades',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        superMatch: 75,
        push22: 75,
      },
      equalToMainSpots: [],
      description: 'Super Match & Push 22 each capped at 75% of table max (floored integer).',
    },
  },
  doubledownmadness: {
    gameId: 'doubledownmadness',
    displayName: 'Double Down Madness',
    wing: 'spades',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        push22: 25,
        matchmaker: 25,
        housemoney: 25,
        war: 100,
      },
      equalToMainSpots: [],
      description: 'Push 22, Matchmaker & House Money capped at 25% of table max; War capped at 100% of table max (floored integer).',
    },
  },
  powerblackjack: {
    gameId: 'powerblackjack',
    displayName: 'Power Blackjack',
    wing: 'spades',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        twentyOne: 50,
        anyPair: 25,
        hot3: 25,
        bustIt: 25,
      },
      equalToMainSpots: [],
      description: '21+3 capped at 50% of table max; Any Pair, Hot 3 & Bust It capped at 25% of table max (floored integer).',
    },
  },

  // HEARTS: Table / Dice (4 games + Casino War)
  baccarat: {
    gameId: 'baccarat',
    displayName: 'Baccarat',
    wing: 'hearts',
    supportsAutoplay: true,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        coverAll: 100,
        panda8: 50,
        heavenly9: 50,
        playerDragon: 50,
        bankerDragon: 50,
        playerPair: 50,
        bankerPair: 50,
        eitherPair: 50,
        fortune7: 25,
        blazing7s: 25,
        perfectPair: 20,
      },
      equalToMainSpots: [],
      description: 'Cover All 100%, Panda 8/Heavenly 9/Dragon Bonus/Pairs 50%, Fortune 7/Blazing 7s 25%, Perfect Pair 20% of table max (floored integer).',
    },
  },
  roulette: {
    gameId: 'roulette',
    displayName: 'Roulette',
    wing: 'hearts',
    supportsAutoplay: true,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'mixed_spots',
      spotPercentOfMax: {
        straight: 16,
        green: 16,
        split: 28,
        street: 48,
        trio: 48,
        corner: 68,
        first4: 68,
        basket: 68,
        sixline: 100,
        dozen: 50,
        column: 50,
        evenmoney: 100,
      },
      equalToMainSpots: [],
      minPerSpot: SIDE_BET_MIN,
      totalRoundMin: MAIN_BET_MIN,
      description: 'Individual inside chips min 1, total spin wager min 5; spot caps scale by % of table max (16% straight/green [4], 28% split [7], 48% street/trio [12], 68% corner/first4/basket [17], 100% sixline [25]).',
    },
  },
  craps: {
    gameId: 'craps',
    displayName: 'Craps',
    wing: 'hearts',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        propSeven: 10,
        propCraps: 10,
        prop11or3: 10,
        prop2or12: 10,
        horn: 10,
        hard4: 10,
        hard6: 10,
        hard8: 10,
        hard10: 10,
        allSmall: 5,
        allTall: 5,
        makeEmAll: 5,
      },
      equalToMainSpots: [],
      minPerSpot: SIDE_BET_MIN,
      description: 'Line/Place/Field up to 100% of table max; Center Props & Hardways capped at 10% of table max; All Small/Tall/Make Em All capped at 5% of table max (floored integer).',
    },
  },
  sicbo: {
    gameId: 'sicbo',
    displayName: 'Sic Bo',
    wing: 'hearts',
    supportsAutoplay: true,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'none',
      spotPercentOfMax: {},
      equalToMainSpots: [],
      minPerSpot: SIDE_BET_MIN,
      totalRoundMin: MAIN_BET_MIN,
      description: 'All Sic Bo spots accept bets up to 100% of table max; no separate side bets.',
    },
  },

  // CLUBS: House Poker (6 games)
  ultimateth: {
    gameId: 'ultimateth',
    displayName: 'Ultimate TH',
    wing: 'clubs',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        trips: 100,
      },
      equalToMainSpots: [],
      description: 'Trips side bet capped at 100% of table max; Blind matches Ante.',
    },
  },
  threecard: {
    gameId: 'threecard',
    displayName: '3 Card Poker',
    wing: 'clubs',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        pairPlus: 15,
        sixCard: 10,
      },
      equalToMainSpots: [],
      description: 'Pair Plus capped at 15% of table max; 6-Card Bonus capped at 10% of table max (floored integer).',
    },
  },
  caribbeanstud: {
    gameId: 'caribbeanstud',
    displayName: 'Caribbean Stud',
    wing: 'clubs',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'none',
      spotPercentOfMax: {},
      equalToMainSpots: [],
      description: 'No side bets; Ante and 2x Raise only.',
    },
  },
  crazy4poker: {
    gameId: 'crazy4poker',
    displayName: 'Crazy 4 Poker',
    wing: 'clubs',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'mixed_spots',
      spotPercentOfMax: {
        queensUp: 50,
        diamondz: 50,
      },
      equalToMainSpots: ['superBonus'],
      description: 'Super Bonus matches Ante (up to table max); Queens Up & DiamondZ capped at 50% of table max (floored integer).',
    },
  },
  casinoholdem: {
    gameId: 'casinoholdem',
    displayName: "Casino Hold'em",
    wing: 'clubs',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'equal_to_main',
      spotPercentOfMax: {},
      equalToMainSpots: ['aa'],
      description: 'AA Bonus capped at your active Ante wager (up to table max).',
    },
  },
  mississippistud: {
    gameId: 'mississippistud',
    displayName: 'Mississippi Stud',
    wing: 'clubs',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        bonus3: 100,
      },
      equalToMainSpots: [],
      description: '3 Card Bonus capped at 100% of table max.',
    },
  },

  // DIAMONDS: Stud / Wild / Pai Gow / Specialty (6 games)
  highcardflush: {
    gameId: 'highcardflush',
    displayName: 'High Card Flush',
    wing: 'diamonds',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        flushBonus: 50,
        straightFlushBonus: 25,
      },
      equalToMainSpots: [],
      description: 'Flush Bonus capped at 50% of table max; Straight Flush Bonus capped at 25% of table max (floored integer).',
    },
  },
  djwild: {
    gameId: 'djwild',
    displayName: 'DJ Wild Poker',
    wing: 'diamonds',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'mixed_spots',
      spotPercentOfMax: {
        trips: 50,
        badBeat: 25,
      },
      equalToMainSpots: ['blind'],
      description: 'Blind matches Ante (up to table max); Trips capped at 50% of table max; Two-Way Bad Beat capped at 25% of table max (floored integer).',
    },
  },
  paigow: {
    gameId: 'paigow',
    displayName: 'Face Up Pai Gow',
    wing: 'diamonds',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        aceHigh: 50,
        fortune: 25,
      },
      equalToMainSpots: [],
      description: 'Ace-High capped at 50% of table max; Fortune Bonus capped at 25% of table max (floored integer).',
    },
  },
  letitride: {
    gameId: 'letitride',
    displayName: 'Let It Ride',
    wing: 'diamonds',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        bonus3: 100,
      },
      equalToMainSpots: [],
      description: '3 Card Bonus capped at 100% of table max.',
    },
  },
  videopoker: {
    gameId: 'videopoker',
    displayName: 'Video Poker',
    wing: 'diamonds',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'none',
      spotPercentOfMax: {},
      equalToMainSpots: [],
      description: 'No side bets; 1–5 coins per hand (5 units per coin).',
    },
  },
  doubledoublebonus: {
    gameId: 'doubledoublebonus',
    displayName: 'Double Double Bonus',
    wing: 'diamonds',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'none',
      spotPercentOfMax: {},
      equalToMainSpots: [],
      description: 'No side bets; 1-5 coins wagered per hand.',
    },
  },
  tripledoublebonus: {
    gameId: 'tripledoublebonus',
    displayName: 'Triple Double Bonus',
    wing: 'diamonds',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'none',
      spotPercentOfMax: {},
      equalToMainSpots: [],
      description: 'No side bets; 1-5 coins wagered per hand.',
    },
  },
  deuceswild: {
    gameId: 'deuceswild',
    displayName: 'Deuces Wild',
    wing: 'diamonds',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'none',
      spotPercentOfMax: {},
      equalToMainSpots: [],
      description: 'No side bets; 1-5 coins wagered per hand. 2s are wild.',
    },
  },
  keno: {
    gameId: 'keno',
    displayName: 'Keno',
    wing: 'diamonds',
    supportsAutoplay: true,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'none',
      spotPercentOfMax: {},
      equalToMainSpots: [],
      description: 'No side bets; single ticket wager.',
    },
  },
  casinowar: {
    gameId: 'casinowar',
    displayName: 'Casino War',
    wing: 'hearts',
    supportsAutoplay: true,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'percent_of_max',
      spotPercentOfMax: {
        tie: 100,
      },
      equalToMainSpots: [],
      description: 'Tie side bet capped at 100% of table max.',
    },
  },
  reddog: {
    gameId: 'reddog',
    displayName: 'Red Dog',
    wing: 'hearts',
    supportsAutoplay: false,
    mainBetMin: MAIN_BET_MIN,
    mainBetMax: MAIN_BET_MAX,
    sideBetMin: SIDE_BET_MIN,
    nativeSideBetRule: {
      kind: 'none',
      spotPercentOfMax: {},
      equalToMainSpots: [],
      description: 'No side bets; single Ante with an optional Raise.',
    },
  },
};
