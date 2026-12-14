import type { HeistGameConfig } from './types';

// Economy & Limits (whole-integer chip math)
export const STARTING_BANKROLL = 12500;
export const MAX_BANKROLL = 25000;
export const COLLATERAL_RELOCK_FLOOR = 2500;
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
export const PEEK_BASE_COST = 250;
export const PEEK_COST_INCREMENT = 25;

export const PERK_VALUES = {
  bankroll_injection: 500,
  side_bet_edge_refund: 1,
  high_roller_ceiling_delta: 10,
  target_relief_ratio: 0.15,
  push_protection_interval: 15,
  progress_accelerator_interval: 5,
} as const;

export const CURSE_VALUES = {
  min_bet_hike_delta: 5,
  bet_ceiling_drop_delta: -5,
  side_bet_lock_cap: 2,
  house_rake_rate: 0.05,
  house_rake_min: 1,
  house_rake_min_win: 10,
  wing_quarantine_rounds: 25,
} as const;

// 21-game registry mapped to exact repo game IDs, Wing assignment, native side-bet rules, and autoplay support
export const GAME_REGISTRY: Readonly<Record<string, HeistGameConfig>> = {
  // SPADES: Blackjack variants (5 games)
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

  // HEARTS: Table / Dice (4 games)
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
        straight: 5,
        green: 5,
        split: 10,
        street: 15,
        trio: 15,
        corner: 20,
        first4: 20,
        basket: 20,
        sixline: 30,
        dozen: 50,
        column: 50,
        evenmoney: 100,
      },
      equalToMainSpots: [],
      minPerSpot: SIDE_BET_MIN,
      totalRoundMin: MAIN_BET_MIN,
      description: 'Individual inside chips min 1, total spin wager min 5; spot caps scale by % of table max (5% straight/green, 10% split, 15% street/trio, 20% corner/basket, 30% sixline, 50% dozen/column, 100% even money).',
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

  // CLUBS: House Poker (5 games)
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
  highcardflush: {
    gameId: 'highcardflush',
    displayName: 'High Card Flush',
    wing: 'clubs',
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

  // DIAMONDS: Stud / Wild / Pai Gow / Specialty (7 games)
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
  mississippistud: {
    gameId: 'mississippistud',
    displayName: 'Mississippi Stud',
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
      description: 'No side bets; 1-5 coins wagered per hand.',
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
    wing: 'diamonds',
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
};
