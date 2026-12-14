import { GAME_KEYS, normalizeGameStats } from '@/lib/casinoSessionStore';

const UNIFIED_TABLE_TIERS = [
  { id: 'micro', name: 'Micro Stakes', minBet: 1, maxBet: 100, unlock: 0, chips: [1, 5, 25] },
  { id: 'low', name: 'Low Stakes', minBet: 10, maxBet: 1000, unlock: 10, chips: [1, 5, 25, 100, 500] },
  { id: 'mid', name: 'Mid Stakes', minBet: 75, maxBet: 7500, unlock: 75, chips: [5, 25, 100, 500, 2000] },
  { id: 'high', name: 'High Stakes', minBet: 500, maxBet: 50000, unlock: 500, chips: [100, 500, 2000, 10000] },
  { id: 'super', name: 'Super High Stakes', minBet: 4000, maxBet: 400000, unlock: 4000, chips: [500, 2000, 10000, 50000, 200000] },
  { id: 'ultra', name: 'Ultra High Stakes', minBet: 30000, maxBet: 3000000, unlock: 30000, chips: [5000, 25000, 100000, 500000, 1000000] },
  { id: 'whale', name: 'Whale Stakes', minBet: 200000, maxBet: 20000000, unlock: 200000, chips: [25000, 100000, 500000, 2000000, 10000000] },
  { id: 'titan', name: 'Titan Stakes', minBet: 1500000, maxBet: 150000000, unlock: 1500000, chips: [250000, 1000000, 5000000, 25000000, 100000000] },
  { id: 'god', name: 'God Stakes', minBet: 10000000, maxBet: 1000000000, unlock: 10000000, chips: [1000000, 5000000, 25000000, 100000000, 500000000] },
];

const BJ_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const ROULETTE_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const CRAPS_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const BACCARAT_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const UTH_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const TCP_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const PG_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const MS_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const SICBO_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const KENO_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const LIR_TABLE_TIERS = UNIFIED_TABLE_TIERS;
const REDDOG_TABLE_TIERS = UNIFIED_TABLE_TIERS;

const VP_TABLE_TIERS = [
  { id: 'micro', name: 'Micro Stakes', coinValue: 10, unlock: 0 },
  { id: 'low', name: 'Low Stakes', coinValue: 100, unlock: 100 },
  { id: 'mid', name: 'Mid Stakes', coinValue: 800, unlock: 800 },
  { id: 'high', name: 'High Stakes', coinValue: 5000, unlock: 5000 },
  { id: 'super', name: 'Super High Stakes', coinValue: 40000, unlock: 40000 },
  { id: 'ultra', name: 'Ultra High Stakes', coinValue: 300000, unlock: 300000 },
  { id: 'whale', name: 'Whale Stakes', coinValue: 2000000, unlock: 2000000 },
  { id: 'titan', name: 'Titan Stakes', coinValue: 15000000, unlock: 15000000 },
  { id: 'god', name: 'God Stakes', coinValue: 100000000, unlock: 10000000 },
];

const GAME_DISPLAY_NAMES = {
  blackjack: 'Blackjack',
  freebet: 'Free Bet Blackjack',
  spanish21: 'Spanish 21',
  blackjackswitch: 'Blackjack Switch',
  powerblackjack: 'Power Blackjack',
  roulette: 'Roulette',
  baccarat: 'Baccarat',
  craps: 'Craps',
  ultimateth: 'Ultimate TH',
  threecard: '3 Card Poker',
  caribbeanstud: 'Caribbean Stud',
  casinoholdem: "Casino Hold'em",
  crazy4poker: 'Crazy 4 Poker',
  highcardflush: 'High Card Flush',
  djwild: 'DJ Wild Poker',
  casinowar: 'Casino War',
  videopoker: 'Video Poker',
  doubledoublebonus: 'Double Double Bonus',
  tripledoublebonus: 'Triple Double Bonus',
  deuceswild: 'Deuces Wild',
  paigow: 'Face Up Pai Gow',
  mississippistud: 'Mississippi Stud',
  sicbo: 'Sic Bo',
  keno: 'Keno',
  letitride: 'Let It Ride',
  reddog: 'Red Dog',
};

function summarizeGameStats(rawStats) {
  const byGame = normalizeGameStats(rawStats);
  let totalRounds = 0;
  let totalMainNet = 0;
  let totalSideNet = 0;
  let totalNet = 0;
  GAME_KEYS.forEach((k) => {
    totalRounds += byGame[k].rounds;
    totalMainNet += byGame[k].mainNet;
    totalSideNet += byGame[k].sideNet;
    totalNet += byGame[k].totalNet;
  });
  return { byGame, totalRounds, totalMainNet, totalSideNet, totalNet };
}

// ROULETTE WHEEL NUMBERS (Single Zero European Wheel)

export { UNIFIED_TABLE_TIERS, BJ_TABLE_TIERS, ROULETTE_TABLE_TIERS, CRAPS_TABLE_TIERS, BACCARAT_TABLE_TIERS, UTH_TABLE_TIERS, TCP_TABLE_TIERS, PG_TABLE_TIERS, MS_TABLE_TIERS, SICBO_TABLE_TIERS, KENO_TABLE_TIERS, LIR_TABLE_TIERS, REDDOG_TABLE_TIERS, VP_TABLE_TIERS, GAME_DISPLAY_NAMES, summarizeGameStats };
