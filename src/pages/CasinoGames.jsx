import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Coins, Sparkles, Home, Play, X, Trash2, Info, HelpCircle, Layers, Plus, Edit2, Check, AlertTriangle, Trophy, TrendingDown, TrendingUp, Users, UserCheck, Crown, RotateCcw, UserPlus } from 'lucide-react';

const SUIT_SYMBOL = { s: '♠', h: '♥', d: '♦', c: '♣' };

// ==========================================
// SESSION MANAGEMENT HELPERS
// ==========================================
import { getCasinoSessions as loadSavedSessions, CASINO_SESSIONS_STORAGE_KEY as SESSIONS_STORAGE_KEY, CASINO_ACTIVE_SESSION_KEY as ACTIVE_SESSION_KEY, DEFAULT_STARTING_BANKROLL, persistCasinoSessions, deleteCasinoSession as deleteStoredCasinoSession, GAME_KEYS, createEmptyGameStats, normalizeGameStats, addGameStatDelta, normalizeChipHistory } from '@/lib/casinoSessionStore';
import ChipsHistoryChart from '@/components/casino/ChipsHistoryChart';

// ==========================================
// UNIFIED TABLE TIERS (ALL GAMES)
// ==========================================
const UNIFIED_TABLE_TIERS = [
  { id: 'micro', name: 'Micro Stakes', minBet: 1, maxBet: 100, unlock: 0, chips: [1, 5, 25] },
  { id: 'low', name: 'Low Stakes', minBet: 10, maxBet: 1000, unlock: 10, chips: [1, 5, 25, 100, 500] },
  { id: 'mid', name: 'Mid Stakes', minBet: 75, maxBet: 7500, unlock: 75, chips: [5, 25, 100, 500, 2000] },
  { id: 'high', name: 'High Stakes', minBet: 500, maxBet: 50000, unlock: 500, chips: [100, 500, 2000, 10000] },
  { id: 'super', name: 'Super High Stakes', minBet: 4000, maxBet: 400000, unlock: 4000, chips: [500, 2000, 10000, 50000, 200000] },
  { id: 'ultra', name: 'Ultra High Stakes', minBet: 30000, maxBet: 3000000, unlock: 30000, chips: [5000, 25000, 100000, 500000, 1000000] },
  { id: 'whale', name: 'Whale Stakes', minBet: 200000, maxBet: 20000000, unlock: 200000, chips: [25000, 100000, 500000, 2000000, 10000000] },
  { id: 'titan', name: 'Titan Stakes', minBet: 1500000, maxBet: 150000000, unlock: 1500000, chips: [250000, 1000000, 5000000, 25000000, 100000000] },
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

const VP_TABLE_TIERS = [
  { id: 'micro', name: 'Micro Stakes', coinValue: 10, unlock: 0 },
  { id: 'low', name: 'Low Stakes', coinValue: 100, unlock: 100 },
  { id: 'mid', name: 'Mid Stakes', coinValue: 800, unlock: 800 },
  { id: 'high', name: 'High Stakes', coinValue: 5000, unlock: 5000 },
  { id: 'super', name: 'Super High Stakes', coinValue: 40000, unlock: 40000 },
  { id: 'ultra', name: 'Ultra High Stakes', coinValue: 300000, unlock: 300000 },
  { id: 'whale', name: 'Whale Stakes', coinValue: 2000000, unlock: 2000000 },
  { id: 'titan', name: 'Titan Stakes', coinValue: 15000000, unlock: 15000000 },
];

const GAME_DISPLAY_NAMES = {
  blackjack: 'Blackjack',
  roulette: 'Roulette',
  baccarat: 'Baccarat',
  craps: 'Craps',
  ultimateth: 'Ultimate TH',
  threecard: '3 Card Poker',
  videopoker: 'Video Poker',
  paigow: 'Face Up Pai Gow',
  mississippistud: 'Mississippi Stud',
  sicbo: 'Sic Bo',
  keno: 'Keno',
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
const ROULETTE_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
];
// ROULETTE WHEEL NUMBERS (Double Zero American Wheel for Unfair Mode)
const AMERICAN_ROULETTE_NUMBERS = [
  0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, '00', 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2
];
const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

function isRedNumber(n) {
  return RED_NUMBERS.has(n);
}

function formatChipLabel(val) {
  if (val >= 1000000) {
    const mVal = val / 1000000;
    return `${mVal % 1 === 0 ? mVal : mVal.toFixed(1)}M`;
  }
  if (val >= 1000) {
    const kVal = val / 1000;
    return `${kVal % 1 === 0 ? kVal : kVal.toFixed(1)}K`;
  }
  return `${val}`;
}

function parseBetInput(str) {
  if (typeof str === 'number') return Math.round(str);
  if (!str) return 0;
  const s = String(str).replace(/,/g, '').trim().toLowerCase();
  if (s.endsWith('k')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000);
  }
  if (s.endsWith('m')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000000);
  }
  const num = parseFloat(s);
  return isNaN(num) ? 0 : Math.round(num);
}

function gcd(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a, b) {
  return Math.round((a * b) / gcd(a, b));
}

function adjustBetToConstraints(rawAmount, { minBet = 1, maxBet = Infinity, step = 1, maxBankroll = Infinity } = {}) {
  const num = Math.max(0, Math.round(Number(rawAmount) || 0));
  if (num <= 0) return 0;
  const safeStep = Math.max(1, Math.round(step));
  const effectiveMax = Math.min(maxBet, Math.max(0, maxBankroll));
  if (effectiveMax <= 0) return 0;

  let rounded = Math.round(num / safeStep) * safeStep;
  if (rounded < minBet) {
    rounded = Math.ceil(minBet / safeStep) * safeStep;
  }
  if (rounded > effectiveMax) {
    rounded = Math.floor(effectiveMax / safeStep) * safeStep;
  }
  return Math.max(0, rounded);
}

function getBjCutCard(unfair) {
  return unfair
    ? Math.floor(Math.random() * (104 - 78 + 1)) + 78
    : Math.floor(Math.random() * (78 - 52 + 1)) + 52;
}

function create6DeckShoe() {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (let d = 0; d < 6; d++) {
    for (const s of suits) {
      for (const r of ranks) {
        deck.push({ rank: r, suit: s, id: `${d}-${s}-${r}-${Math.random()}` });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function create8DeckShoe() {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (let d = 0; d < 8; d++) {
    for (const s of suits) {
      for (const r of ranks) {
        deck.push({ rank: r, suit: s, id: `b8-${d}-${s}-${r}-${Math.random()}` });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function create1DeckShoe() {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (const s of suits) {
    for (const r of ranks) {
      deck.push({ rank: r, suit: s, id: `1d-${s}-${r}-${Math.random()}` });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// ULTIMATE TEXAS HOLD 'EM 7-CARD HAND EVALUATION
function evaluate7CardPokerHand(cards) {
  if (!cards || cards.length < 5) return { category: 0, name: 'High Card', score: 0, tie: [], bestCardIds: [] };

  const getRankVal = (r) => {
    if (r === 'A') return 14;
    if (r === 'K') return 13;
    if (r === 'Q') return 12;
    if (r === 'J') return 11;
    return Number(r);
  };

  const get5CardCombos = (arr) => {
    const results = [];
    const f = (start, combo) => {
      if (combo.length === 5) {
        results.push(combo);
        return;
      }
      for (let i = start; i < arr.length; i++) {
        f(i + 1, [...combo, arr[i]]);
      }
    };
    f(0, []);
    return results;
  };

  const eval5Card = (fiveCards) => {
    const bestCardIds = fiveCards.map((c) => c.id);
    const sorted = [...fiveCards].map(c => ({ rankVal: getRankVal(c.rank), suit: c.suit, rank: c.rank }))
                               .sort((a, b) => b.rankVal - a.rankVal);

    const isFlush = sorted.every(c => c.suit === sorted[0].suit);

    let isStraight = false;
    let straightHigh = 0;
    const vals = sorted.map(c => c.rankVal);
    if (vals[0] - vals[4] === 4 && new Set(vals).size === 5) {
      isStraight = true;
      straightHigh = vals[0];
    } else if (JSON.stringify(vals) === JSON.stringify([14, 5, 4, 3, 2])) {
      isStraight = true;
      straightHigh = 5;
    }

    const counts = {};
    vals.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
    const freq = Object.entries(counts).map(([v, count]) => ({ val: Number(v), count }))
                                      .sort((a, b) => b.count - a.count || b.val - a.val);

    if (isFlush && isStraight) {
      if (straightHigh === 14) return { category: 9, name: 'Royal Flush', score: 9000000 + straightHigh, tie: [straightHigh], bestCardIds };
      return { category: 8, name: 'Straight Flush', score: 8000000 + straightHigh, tie: [straightHigh], bestCardIds };
    }
    if (freq[0].count === 4) {
      return { category: 7, name: 'Four of a Kind', score: 7000000 + freq[0].val * 100 + freq[1].val, tie: [freq[0].val, freq[1].val], bestCardIds };
    }
    if (freq[0].count === 3 && freq[1].count === 2) {
      return { category: 6, name: 'Full House', score: 6000000 + freq[0].val * 100 + freq[1].val, tie: [freq[0].val, freq[1].val], bestCardIds };
    }
    if (isFlush) {
      const score = 5000000 + vals[0] * 65536 + vals[1] * 4096 + vals[2] * 256 + vals[3] * 16 + vals[4];
      return { category: 5, name: 'Flush', score, tie: vals, bestCardIds };
    }
    if (isStraight) {
      return { category: 4, name: 'Straight', score: 4000000 + straightHigh, tie: [straightHigh], bestCardIds };
    }
    if (freq[0].count === 3) {
      const kickers = [freq[1].val, freq[2].val];
      return { category: 3, name: 'Three of a Kind', score: 3000000 + freq[0].val * 4096 + kickers[0] * 16 + kickers[1], tie: [freq[0].val, ...kickers], bestCardIds };
    }
    if (freq[0].count === 2 && freq[1].count === 2) {
      const kicker = freq[2].val;
      return { category: 2, name: 'Two Pair', score: 2000000 + freq[0].val * 4096 + freq[1].val * 16 + kicker, tie: [freq[0].val, freq[1].val, kicker], bestCardIds };
    }
    if (freq[0].count === 2) {
      const kickers = [freq[1].val, freq[2].val, freq[3].val];
      return { category: 1, name: 'One Pair', score: 1000000 + freq[0].val * 4096 + kickers[0] * 256 + kickers[1] * 16 + kickers[2], tie: [freq[0].val, ...kickers], bestCardIds };
    }
    return { category: 0, name: 'High Card', score: vals[0] * 65536 + vals[1] * 4096 + vals[2] * 256 + vals[3] * 16 + vals[4], tie: vals, bestCardIds };
  };

  const combos = get5CardCombos(cards);
  let best = /** @type {any} */ (null);
  for (const c of combos) {
    const res = eval5Card(c);
    if (!best || res.score > best.score) {
      best = res;
    }
  }
  return best || { category: 0, name: 'High Card', score: 0, tie: [], bestCardIds: [] };
}

// 3 CARD POKER HAND & BONUS EVALUATORS
function evaluate3CardPokerHand(cards) {
  if (!cards || cards.length < 3) {
    return { category: 0, name: 'High Card', score: 0, highVal: 0, isMiniRoyal: false };
  }
  const getRankVal = (r) => {
    if (r === 'A') return 14;
    if (r === 'K') return 13;
    if (r === 'Q') return 12;
    if (r === 'J') return 11;
    return Number(r) || 0;
  };
  const vals = cards.slice(0, 3).map((c) => getRankVal(c.rank)).sort((a, b) => b - a);
  const isFlush = cards[0].suit === cards[1].suit && cards[1].suit === cards[2].suit;
  const isThreeKind = vals[0] === vals[1] && vals[1] === vals[2];

  let isStraight = false;
  let straightHigh = 0;
  if (vals[0] - vals[1] === 1 && vals[1] - vals[2] === 1) {
    isStraight = true;
    straightHigh = vals[0];
  } else if (vals[0] === 14 && vals[1] === 3 && vals[2] === 2) {
    isStraight = true;
    straightHigh = 3;
  }

  const isMiniRoyal = isFlush && isStraight && straightHigh === 14;

  // In 3 Card Poker: Straight Flush (5) > Three of a Kind (4) > Straight (3) > Flush (2) > Pair (1) > High Card (0)
  if (isFlush && isStraight) {
    return {
      category: 5,
      name: isMiniRoyal ? 'Mini Royal' : 'Straight Flush',
      score: 5000000 + straightHigh * 4096,
      highVal: straightHigh,
      isMiniRoyal,
    };
  }
  if (isThreeKind) {
    return {
      category: 4,
      name: 'Three of a Kind',
      score: 4000000 + vals[0] * 4096,
      highVal: vals[0],
      isMiniRoyal: false,
    };
  }
  if (isStraight) {
    return {
      category: 3,
      name: 'Straight',
      score: 3000000 + straightHigh * 4096,
      highVal: straightHigh,
      isMiniRoyal: false,
    };
  }
  if (isFlush) {
    return {
      category: 2,
      name: 'Flush',
      score: 2000000 + vals[0] * 4096 + vals[1] * 256 + vals[2] * 16,
      highVal: vals[0],
      isMiniRoyal: false,
    };
  }
  if (vals[0] === vals[1] || vals[1] === vals[2]) {
    const pairVal = vals[0] === vals[1] ? vals[0] : vals[1];
    const kicker = vals[0] === vals[1] ? vals[2] : vals[0];
    return {
      category: 1,
      name: 'Pair',
      score: 1000000 + pairVal * 4096 + kicker * 256,
      highVal: vals[0],
      isMiniRoyal: false,
    };
  }
  return {
    category: 0,
    name: `${cards.find((c) => getRankVal(c.rank) === vals[0])?.rank || vals[0]}-High`,
    score: vals[0] * 4096 + vals[1] * 256 + vals[2] * 16,
    highVal: vals[0],
    isMiniRoyal: false,
  };
}

function isDealerQualifies3CP(dealerHandEval) {
  if (!dealerHandEval) return false;
  return dealerHandEval.category >= 1 || dealerHandEval.highVal >= 12;
}

function evaluate3CardPairPlus(cards, isUnfairMode = false) {
  const hand = evaluate3CardPokerHand(cards);
  if (hand.isMiniRoyal) return { win: true, mult: isUnfairMode ? 40 : 50, name: 'Mini Royal' };
  if (hand.category === 5) return { win: true, mult: isUnfairMode ? 35 : 40, name: 'Straight Flush' };
  if (hand.category === 4) return { win: true, mult: 30, name: 'Three of a Kind' };
  if (hand.category === 3) return { win: true, mult: isUnfairMode ? 5 : 6, name: 'Straight' };
  if (hand.category === 2) return { win: true, mult: 3, name: 'Flush' };
  if (hand.category === 1) return { win: true, mult: 1, name: 'Pair' };
  return { win: false, mult: 0, name: hand.name };
}

function evaluate3CardSixCardBonus(sixCards, isUnfairMode = false) {
  const best5 = evaluate7CardPokerHand(sixCards);
  if (best5.category === 9) return { win: true, mult: 1000, name: 'Royal Flush' };
  if (best5.category === 8) return { win: true, mult: 200, name: 'Straight Flush' };
  if (best5.category === 7) return { win: true, mult: 50, name: 'Four of a Kind' };
  if (best5.category === 6) return { win: true, mult: isUnfairMode ? 20 : 25, name: 'Full House' };
  if (best5.category === 5) return { win: true, mult: 15, name: 'Flush' };
  if (best5.category === 4) return { win: true, mult: 10, name: 'Straight' };
  if (best5.category === 3) return { win: true, mult: 7, name: 'Three of a Kind' };
  return { win: false, mult: 0, name: best5.name };
}

// MISSISSIPPI STUD HAND & 3 CARD BONUS EVALUATORS
function evaluateMississippiStudHand(fiveCards, isUnfairMode = false) {
  if (!fiveCards || fiveCards.length < 5) {
    return { win: false, push: false, mult: 0, handName: 'Incomplete', outcomeLabel: 'LOSS' };
  }
  const hand = evaluate7CardPokerHand(fiveCards);
  if (hand.category === 9) {
    const mult = isUnfairMode ? 300 : 500;
    return { win: true, push: false, mult, handName: 'Royal Flush', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 8) return { win: true, push: false, mult: 100, handName: 'Straight Flush', outcomeLabel: 'WIN (100:1)' };
  if (hand.category === 7) return { win: true, push: false, mult: 40, handName: 'Four of a Kind', outcomeLabel: 'WIN (40:1)' };
  if (hand.category === 6) return { win: true, push: false, mult: 10, handName: 'Full House', outcomeLabel: 'WIN (10:1)' };
  if (hand.category === 5) return { win: true, push: false, mult: 6, handName: 'Flush', outcomeLabel: 'WIN (6:1)' };
  if (hand.category === 4) return { win: true, push: false, mult: 4, handName: 'Straight', outcomeLabel: 'WIN (4:1)' };
  if (hand.category === 3) return { win: true, push: false, mult: 3, handName: 'Three of a Kind', outcomeLabel: 'WIN (3:1)' };
  if (hand.category === 2) return { win: true, push: false, mult: 2, handName: 'Two Pair', outcomeLabel: 'WIN (2:1)' };
  if (hand.category === 1) {
    const pairVal = hand.tie[0] || 0;
    const rankText = pairVal === 14 ? 'Aces' : pairVal === 13 ? 'Kings' : pairVal === 12 ? 'Queens' : pairVal === 11 ? 'Jacks' : `${pairVal}s`;
    if (pairVal >= 11) {
      return { win: true, push: false, mult: 1, handName: `Pair of ${rankText}`, outcomeLabel: 'WIN (1:1)' };
    }
    if (pairVal >= 7 || (pairVal === 6 && !isUnfairMode)) {
      return { win: false, push: true, mult: 0, handName: `Pair of ${rankText}`, outcomeLabel: 'PUSH' };
    }
    return { win: false, push: false, mult: 0, handName: `Pair of ${rankText}`, outcomeLabel: 'LOSS' };
  }
  return { win: false, push: false, mult: 0, handName: 'High Card', outcomeLabel: 'LOSS' };
}

function evaluateMsThreeCardBonus(comm3Cards) {
  return evaluate3CardPairPlus(comm3Cards, false);
}

// VIDEO POKER (JACKS OR BETTER) PAYTABLE & EVALUATOR
function getVpPaytableRows(isUnfairMode = false) {
  return [
    { key: 'royalFlush', label: 'Royal Flush', perCoin: 250, fiveCoin: 4000 },
    { key: 'straightFlush', label: 'Straight Flush', perCoin: 50, fiveCoin: 250 },
    { key: 'fourKind', label: '4 of a Kind', perCoin: 25, fiveCoin: 125 },
    { key: 'fullHouse', label: 'Full House', perCoin: isUnfairMode ? 8 : 9, fiveCoin: (isUnfairMode ? 8 : 9) * 5 },
    { key: 'flush', label: 'Flush', perCoin: isUnfairMode ? 5 : 6, fiveCoin: (isUnfairMode ? 5 : 6) * 5 },
    { key: 'straight', label: 'Straight', perCoin: 4, fiveCoin: 20 },
    { key: 'threeKind', label: '3 of a Kind', perCoin: 3, fiveCoin: 15 },
    { key: 'twoPair', label: 'Two Pair', perCoin: 2, fiveCoin: 10 },
    { key: 'jacksOrBetter', label: 'Jacks or Better', perCoin: 1, fiveCoin: 5 },
  ];
}

function getVpPayoutCoins(handKey, coins, isUnfairMode = false) {
  const c = Math.min(5, Math.max(1, Math.round(Number(coins) || 1)));
  const rows = getVpPaytableRows(isUnfairMode);
  const row = rows.find((r) => r.key === handKey);
  if (!row) return 0;
  if (handKey === 'royalFlush' && c === 5) return 4000;
  return row.perCoin * c;
}

function evaluateVideoPokerHand(cards, isUnfairMode = false) {
  if (!cards || cards.length < 5) {
    return { key: 'none', name: 'No Hand', perCoin: 0, winningCardIds: [] };
  }
  const getRankVal = (r) => {
    if (r === 'A') return 14;
    if (r === 'K') return 13;
    if (r === 'Q') return 12;
    if (r === 'J') return 11;
    return Number(r) || 0;
  };
  const enriched = cards.slice(0, 5).map((c) => ({
    ...c,
    rankVal: getRankVal(c.rank),
  }));
  const sortedVals = enriched.map((c) => c.rankVal).sort((a, b) => b - a);
  const allIds = enriched.map((c) => c.id);

  const isFlush = enriched.every((c) => c.suit === enriched[0].suit);
  const uniqueVals = new Set(sortedVals);
  let isStraight = false;
  let isRoyal = false;
  if (uniqueVals.size === 5) {
    if (sortedVals[0] - sortedVals[4] === 4) {
      isStraight = true;
      if (sortedVals[0] === 14 && sortedVals[4] === 10) isRoyal = true;
    } else if (
      sortedVals[0] === 14 &&
      sortedVals[1] === 5 &&
      sortedVals[2] === 4 &&
      sortedVals[3] === 3 &&
      sortedVals[4] === 2
    ) {
      isStraight = true;
    }
  }

  const counts = {};
  enriched.forEach((c) => {
    counts[c.rankVal] = (counts[c.rankVal] || 0) + 1;
  });
  const freq = Object.entries(counts)
    .map(([v, count]) => ({ val: Number(v), count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  if (isFlush && isRoyal) {
    return { key: 'royalFlush', name: 'Royal Flush', perCoin: 250, winningCardIds: allIds };
  }
  if (isFlush && isStraight) {
    return { key: 'straightFlush', name: 'Straight Flush', perCoin: 50, winningCardIds: allIds };
  }
  if (freq[0].count === 4) {
    return {
      key: 'fourKind',
      name: '4 of a Kind',
      perCoin: 25,
      winningCardIds: enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id),
    };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    return { key: 'fullHouse', name: 'Full House', perCoin: isUnfairMode ? 8 : 9, winningCardIds: allIds };
  }
  if (isFlush) {
    return { key: 'flush', name: 'Flush', perCoin: isUnfairMode ? 5 : 6, winningCardIds: allIds };
  }
  if (isStraight) {
    return { key: 'straight', name: 'Straight', perCoin: 4, winningCardIds: allIds };
  }
  if (freq[0].count === 3) {
    return {
      key: 'threeKind',
      name: '3 of a Kind',
      perCoin: 3,
      winningCardIds: enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id),
    };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const pairVals = new Set([freq[0].val, freq[1].val]);
    return {
      key: 'twoPair',
      name: 'Two Pair',
      perCoin: 2,
      winningCardIds: enriched.filter((c) => pairVals.has(c.rankVal)).map((c) => c.id),
    };
  }
  if (freq[0].count === 2) {
    if (freq[0].val >= 11) {
      return {
        key: 'jacksOrBetter',
        name: 'Jacks or Better',
        perCoin: 1,
        winningCardIds: enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id),
      };
    }
    return { key: 'lowPair', name: 'Low Pair (2-10)', perCoin: 0, winningCardIds: [] };
  }
  return { key: 'highCard', name: 'High Card', perCoin: 0, winningCardIds: [] };
}

// FACE UP PAI GOW POKER (53-CARD DECK WITH SEMI-WILD JOKER & HOUSE WAY)
function createPaiGowDeck() {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (const s of suits) {
    for (const r of ranks) {
      deck.push({ rank: r, suit: s, isJoker: false, id: `pg-${s}-${r}-${Math.random()}` });
    }
  }
  deck.push({ rank: 'JOKER', suit: 'j', isJoker: true, id: `pg-joker-${Math.random()}` });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function getPaiGowRankVal(rank) {
  if (rank === 'JOKER' || rank === 'A') return 14;
  if (rank === 'K') return 13;
  if (rank === 'Q') return 12;
  if (rank === 'J') return 11;
  return Number(rank) || 0;
}

function formatPaiGowRankLabel(val) {
  if (val === 14) return 'A';
  if (val === 13) return 'K';
  if (val === 12) return 'Q';
  if (val === 11) return 'J';
  return String(val);
}

// Pai Gow Straight order: A-K-Q-J-10 (14) > A-2-3-4-5 Wheel (13) > K-Q-J-10-9 (12) > ... > 6-5-4-3-2 (5)
function getPaiGowStraightOrder(sortedDescDistinctVals) {
  if (sortedDescDistinctVals.length !== 5) return 0;
  if (
    sortedDescDistinctVals[0] === 14 &&
    sortedDescDistinctVals[1] === 13 &&
    sortedDescDistinctVals[2] === 12 &&
    sortedDescDistinctVals[3] === 11 &&
    sortedDescDistinctVals[4] === 10
  ) {
    return 14;
  }
  if (
    sortedDescDistinctVals[0] === 14 &&
    sortedDescDistinctVals[1] === 5 &&
    sortedDescDistinctVals[2] === 4 &&
    sortedDescDistinctVals[3] === 3 &&
    sortedDescDistinctVals[4] === 2
  ) {
    return 13;
  }
  if (
    sortedDescDistinctVals[0] - sortedDescDistinctVals[4] === 4 &&
    new Set(sortedDescDistinctVals).size === 5
  ) {
    return sortedDescDistinctVals[0] - 1;
  }
  return 0;
}

function scorePaiGowTie(category, tie = []) {
  const t0 = tie[0] || 0;
  const t1 = tie[1] || 0;
  const t2 = tie[2] || 0;
  const t3 = tie[3] || 0;
  const t4 = tie[4] || 0;
  return category * 10000000 + t0 * 65536 + t1 * 4096 + t2 * 256 + t3 * 16 + t4;
}

function evalStandardPaiGow5CardNoWild(vals, suits, allowFiveAces = false) {
  const sorted = [...vals].sort((a, b) => b - a);
  const counts = {};
  sorted.forEach((v) => {
    counts[v] = (counts[v] || 0) + 1;
  });
  const freq = Object.entries(counts)
    .map(([v, count]) => ({ val: Number(v), count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  if (allowFiveAces && freq[0]?.count === 5 && freq[0]?.val === 14) {
    const tie = [14];
    return { category: 10, name: 'Five Aces', tie, score: scorePaiGowTie(10, tie) };
  }

  const allSameSuit = suits.every((s) => s === suits[0] && s !== 'j');
  const uniqueVals = new Set(sorted);
  const straightOrder = uniqueVals.size === 5 ? getPaiGowStraightOrder(sorted) : 0;

  if (allSameSuit && straightOrder > 0) {
    if (straightOrder === 14) {
      return { category: 9, name: 'Royal Flush', tie: [14], score: scorePaiGowTie(9, [14]) };
    }
    return {
      category: 8,
      name: straightOrder === 13 ? 'Straight Flush (Wheel)' : 'Straight Flush',
      tie: [straightOrder],
      score: scorePaiGowTie(8, [straightOrder]),
    };
  }
  if (freq[0].count === 4) {
    const tie = [freq[0].val, freq[1].val];
    return { category: 7, name: `Four ${formatPaiGowRankLabel(freq[0].val)}s`, tie, score: scorePaiGowTie(7, tie) };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    const tie = [freq[0].val, freq[1].val];
    return { category: 6, name: 'Full House', tie, score: scorePaiGowTie(6, tie) };
  }
  if (allSameSuit) {
    return { category: 5, name: 'Flush', tie: sorted, score: scorePaiGowTie(5, sorted) };
  }
  if (straightOrder > 0) {
    return {
      category: 4,
      name: straightOrder === 13 ? 'Straight (Wheel)' : 'Straight',
      tie: [straightOrder],
      score: scorePaiGowTie(4, [straightOrder]),
    };
  }
  if (freq[0].count === 3) {
    const tie = [freq[0].val, freq[1].val, freq[2].val];
    return { category: 3, name: `Three ${formatPaiGowRankLabel(freq[0].val)}s`, tie, score: scorePaiGowTie(3, tie) };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const tie = [freq[0].val, freq[1].val, freq[2].val];
    return { category: 2, name: 'Two Pair', tie, score: scorePaiGowTie(2, tie) };
  }
  if (freq[0].count === 2) {
    const tie = [freq[0].val, freq[1].val, freq[2].val, freq[3].val];
    return { category: 1, name: `Pair of ${formatPaiGowRankLabel(freq[0].val)}s`, tie, score: scorePaiGowTie(1, tie) };
  }
  return {
    category: 0,
    name: `${formatPaiGowRankLabel(sorted[0])}-High`,
    tie: sorted,
    score: scorePaiGowTie(0, sorted),
  };
}

function evaluatePaiGow5CardHand(fiveCards) {
  if (!fiveCards || fiveCards.length !== 5) {
    return { category: 0, name: 'Incomplete', tie: [0], score: 0 };
  }
  const jokerCard = fiveCards.find((c) => c.isJoker || c.rank === 'JOKER');
  if (!jokerCard) {
    return evalStandardPaiGow5CardNoWild(
      fiveCards.map((c) => getPaiGowRankVal(c.rank)),
      fiveCards.map((c) => c.suit),
      false
    );
  }

  const nonJokers = fiveCards.filter((c) => c !== jokerCard);
  const njVals = nonJokers.map((c) => getPaiGowRankVal(c.rank));
  const njSuits = nonJokers.map((c) => c.suit);

  // Option A: Semi-wild Joker strictly as Ace (can make Five Aces, Quads Aces, Full House, etc.)
  let best = evalStandardPaiGow5CardNoWild([...njVals, 14], [...njSuits, 'j'], true);

  // Option B: Semi-wild Joker completing Straight, Flush, Straight Flush, or Royal Flush
  const sameSuitNonJokers = njSuits.every((s) => s === njSuits[0]);
  const njUnique = new Set(njVals);

  if (njUnique.size === 4) {
    // Try completing a Straight (and Straight Flush if sameSuitNonJokers)
    const windows = [
      [14, 13, 12, 11, 10],
      [14, 5, 4, 3, 2],
      [13, 12, 11, 10, 9],
      [12, 11, 10, 9, 8],
      [11, 10, 9, 8, 7],
      [10, 9, 8, 7, 6],
      [9, 8, 7, 6, 5],
      [8, 7, 6, 5, 4],
      [7, 6, 5, 4, 3],
      [6, 5, 4, 3, 2],
    ];
    for (const w of windows) {
      const missing = w.filter((x) => !njUnique.has(x));
      if (missing.length === 1) {
        const candSuit = sameSuitNonJokers ? njSuits[0] : 'j';
        const cand = evalStandardPaiGow5CardNoWild([...njVals, missing[0]], [...njSuits, candSuit], false);
        if (cand.score > best.score) best = cand;
        break;
      }
    }
  }

  // Try completing a Flush (highest missing rank of that suit)
  if (sameSuitNonJokers) {
    for (let rVal = 14; rVal >= 2; rVal--) {
      if (!njUnique.has(rVal)) {
        const cand = evalStandardPaiGow5CardNoWild([...njVals, rVal], [...njSuits, njSuits[0]], false);
        if (cand.score > best.score) best = cand;
        break;
      }
    }
  }

  return best;
}

function evaluatePaiGow2CardHand(twoCards) {
  if (!twoCards || twoCards.length !== 2) {
    return { category: 0, name: 'Incomplete', tie: [0, 0], score: 0 };
  }
  const vals = twoCards.map((c) => getPaiGowRankVal(c.rank)).sort((a, b) => b - a);
  if (vals[0] === vals[1]) {
    const tie = [vals[0], vals[0]];
    return {
      category: 1,
      name: `Pair of ${formatPaiGowRankLabel(vals[0])}s`,
      tie,
      score: scorePaiGowTie(1, tie),
    };
  }
  return {
    category: 0,
    name: `${formatPaiGowRankLabel(vals[0])}-${formatPaiGowRankLabel(vals[1])} High`,
    tie: vals,
    score: scorePaiGowTie(0, vals),
  };
}

function isValidPaiGowSplit(high5, low2) {
  if (!high5 || !low2 || high5.length !== 5 || low2.length !== 2) return false;
  return evaluatePaiGow5CardHand(high5).score >= evaluatePaiGow2CardHand(low2).score;
}

function getAllPaiGowSplits(sevenCards) {
  const splits = [];
  const n = sevenCards.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const lowCards = [sevenCards[i], sevenCards[j]];
      const highCards = sevenCards.filter((_, idx) => idx !== i && idx !== j);
      splits.push({ highCards, lowCards });
    }
  }
  return splits;
}

function evaluatePaiGow7CardBest5(sevenCards) {
  const splits = getAllPaiGowSplits(sevenCards);
  let best = /** @type {any} */ (null);
  for (const sp of splits) {
    const ev = evaluatePaiGow5CardHand(sp.highCards);
    if (!best || ev.score > best.score) best = ev;
  }
  return best || { category: 0, name: 'High Card', tie: [0], score: 0 };
}

function evaluatePaiGowAceHighSideBet(dealer7, player7, isUnfairMode = false) {
  if (!dealer7 || dealer7.length < 5 || !player7 || player7.length < 5) {
    return { win: false, mult: 0, name: null };
  }
  const dBest = evaluatePaiGow7CardBest5(dealer7);
  if (dBest.category !== 0 || dBest.tie[0] !== 14) {
    return { win: false, mult: 0, name: null };
  }
  const pBest = evaluatePaiGow7CardBest5(player7);
  if (pBest.category === 0 && pBest.tie[0] === 14) {
    const bothMult = isUnfairMode ? 30 : 40;
    return { win: true, mult: bothMult, name: `Player & Dealer Ace-High (${bothMult}:1)` };
  }
  const dealerNoFace = dealer7.every((c) => !['J', 'Q', 'K'].includes(c.rank));
  if (dealerNoFace) {
    return { win: true, mult: 15, name: 'Dealer Ace-High No Face (15:1)' };
  }
  return { win: true, mult: 5, name: 'Dealer Ace-High (5:1)' };
}

function evaluatePaiGow7CardFortuneBonus(sevenCards, isUnfairMode = false) {
  if (!sevenCards || sevenCards.length !== 7) {
    return { win: false, mult: 0, name: null };
  }
  const joker = sevenCards.find((c) => c.isJoker || c.rank === 'JOKER');
  const nonJokers = sevenCards.filter((c) => c !== joker);
  const allNonJokersSameSuit = nonJokers.every((c) => c.suit === nonJokers[0].suit);

  const is7CardWindow = (vals, expectedCount) => {
    const uniq = new Set(vals);
    if (uniq.size !== expectedCount) return false;
    const windows7 = [
      [14, 13, 12, 11, 10, 9, 8],
      [13, 12, 11, 10, 9, 8, 7],
      [12, 11, 10, 9, 8, 7, 6],
      [11, 10, 9, 8, 7, 6, 5],
      [10, 9, 8, 7, 6, 5, 4],
      [9, 8, 7, 6, 5, 4, 3],
      [8, 7, 6, 5, 4, 3, 2],
      [14, 7, 6, 5, 4, 3, 2],
    ];
    return windows7.some((w) => vals.every((v) => w.includes(v)));
  };

  if (!joker && allNonJokersSameSuit) {
    const vals7 = nonJokers.map((c) => getPaiGowRankVal(c.rank));
    if (is7CardWindow(vals7, 7)) {
      const sf7NoJokerMult = isUnfairMode ? 4000 : 5000;
      return {
        win: true,
        mult: sf7NoJokerMult,
        name: `7-Card Straight Flush No Joker (${sf7NoJokerMult.toLocaleString()}:1)`,
      };
    }
  }

  const splits = getAllPaiGowSplits(sevenCards);
  for (const sp of splits) {
    const ev5 = evaluatePaiGow5CardHand(sp.highCards);
    if (ev5.category === 9 && sp.lowCards.length === 2) {
      const [l0, l1] = sp.lowCards;
      if (!l0.isJoker && !l1.isJoker && l0.suit === l1.suit) {
        const rPair = [l0.rank, l1.rank].sort().join(',');
        if (rPair === 'K,Q') {
          return { win: true, mult: 2000, name: 'Royal Flush + Royal Match (2,000:1)' };
        }
      }
    }
  }

  if (joker && allNonJokersSameSuit) {
    const vals6 = nonJokers.map((c) => getPaiGowRankVal(c.rank));
    if (is7CardWindow(vals6, 6)) {
      return { win: true, mult: 1000, name: '7-Card Straight Flush With Joker (1,000:1)' };
    }
  }

  // Note: Three of a Kind (3:1) pays MORE than Straight (2:1), so scan all 21 5-card subsets for highest payout
  let bestPayout = /** @type {{ win: boolean, mult: number, name: string | null }} */ ({
    win: false,
    mult: 0,
    name: null,
  });
  const consider = (mult, name) => {
    if (mult > bestPayout.mult) {
      bestPayout = { win: true, mult, name };
    }
  };

  for (const sp of splits) {
    const ev5 = evaluatePaiGow5CardHand(sp.highCards);
    if (ev5.category === 10) consider(400, 'Five Aces (400:1)');
    else if (ev5.category === 9) consider(150, 'Royal Flush (150:1)');
    else if (ev5.category === 8) consider(50, 'Straight Flush (50:1)');
    else if (ev5.category === 7) consider(25, 'Four of a Kind (25:1)');
    else if (ev5.category === 6) consider(5, 'Full House (5:1)');
    else if (ev5.category === 5) consider(4, 'Flush (4:1)');
    else if (ev5.category === 3) consider(3, 'Three of a Kind (3:1)');
    else if (ev5.category === 4) consider(2, 'Straight (2:1)');
  }

  return bestPayout;
}

function computePaiGowHouseWay(sevenCards, isUnfairMode = false) {
  if (!sevenCards || sevenCards.length !== 7) {
    return { highCards: sevenCards.slice(0, 5), lowCards: sevenCards.slice(5, 7), isAceHighAutoPush: false, autoPushRank: 0 };
  }

  const best5Overall = evaluatePaiGow7CardBest5(sevenCards);
  // Strictly Ace-High (no pair, no straight, no flush, high card == Ace) in fair mode; King-High also pushes in unfair mode
  const isAceHighAutoPush =
    best5Overall.category === 0 &&
    (best5Overall.tie[0] === 14 || (isUnfairMode && best5Overall.tie[0] === 13));
  const autoPushRank = isAceHighAutoPush ? best5Overall.tie[0] : 0;

  const splits = getAllPaiGowSplits(sevenCards);
  const validSplits = splits
    .map((sp) => ({
      ...sp,
      hEval: evaluatePaiGow5CardHand(sp.highCards),
      lEval: evaluatePaiGow2CardHand(sp.lowCards),
    }))
    .filter((sp) => sp.hEval.score >= sp.lEval.score);

  const pickFallback = () => {
    const sorted = [...validSplits].sort((a, b) => b.lEval.score - a.lEval.score || b.hEval.score - a.hEval.score);
    const chosen = sorted[0] || splits[0];
    return { highCards: chosen.highCards, lowCards: chosen.lowCards, isAceHighAutoPush, autoPushRank };
  };

  const ensureValid = (highCards, lowCards) => {
    if (isValidPaiGowSplit(highCards, lowCards)) {
      return { highCards, lowCards, isAceHighAutoPush, autoPushRank };
    }
    return pickFallback();
  };

  // Group cards by rank value (Joker acts as Ace = 14 for non-S/F/SF counting)
  const enriched = sevenCards.map((card, idx) => ({
    card,
    idx,
    val: getPaiGowRankVal(card.rank),
  }));
  const byValMap = /** @type {Record<number, any[]>} */ ({});
  enriched.forEach((item) => {
    if (!byValMap[item.val]) byValMap[item.val] = [];
    byValMap[item.val].push(item);
  });

  const groups = Object.entries(byValMap)
    .map(([v, items]) => ({ val: Number(v), count: items.length, cards: items.map((x) => x.card) }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  const pairs = groups.filter((g) => g.count === 2);
  const trips = groups.filter((g) => g.count === 3);
  const quads = groups.filter((g) => g.count === 4);
  const fives = groups.filter((g) => g.count >= 5);
  const singles = groups.filter((g) => g.count === 1).map((g) => ({ val: g.val, card: g.cards[0] })).sort((a, b) => b.val - a.val);

  // Rule 10: Five Aces (4 Aces + Joker)
  if (fives.length > 0 && fives[0].val === 14) {
    const fiveAceCards = fives[0].cards.slice(0, 5);
    const others = sevenCards.filter((c) => !fiveAceCards.includes(c));
    if (others.length === 2 && getPaiGowRankVal(others[0].rank) === 13 && getPaiGowRankVal(others[1].rank) === 13) {
      return ensureValid(fiveAceCards, others);
    }
    const lowCards = fiveAceCards.slice(0, 2);
    const highCards = [...fiveAceCards.slice(2), ...others];
    return ensureValid(highCards, lowCards);
  }

  // Rule 9: Four of a Kind
  if (quads.length > 0) {
    const qGroup = quads[0];
    const qVal = qGroup.val;
    const restCards = sevenCards.filter((c) => !qGroup.cards.includes(c));
    const hasSepPair = pairs.length > 0 || trips.length > 0;
    const sepLowPair = trips.length > 0 ? trips[0].cards.slice(0, 2) : pairs.length > 0 ? pairs[0].cards : null;
    const restSingles = [...singles].sort((a, b) => b.val - a.val);
    const topSingleVal = restSingles[0]?.val || 0;

    const splitQuads = () => {
      const lowCards = qGroup.cards.slice(0, 2);
      const highCards = [...qGroup.cards.slice(2), ...restCards];
      return ensureValid(highCards, lowCards);
    };
    const keepQuads = () => {
      if (sepLowPair) {
        const highCards = [...qGroup.cards, ...restCards.filter((c) => !sepLowPair.includes(c))];
        return ensureValid(highCards, sepLowPair);
      }
      const lowCards = [restSingles[0].card, restSingles[1].card];
      const highCards = [...qGroup.cards, restSingles[2].card];
      return ensureValid(highCards, lowCards);
    };

    if (qVal >= 12) {
      // A, K, Q: Always split into two pair (or keep quads if a higher pair A-A sits outside? A/K/Q says always split)
      return splitQuads();
    }
    if (qVal >= 9) {
      // J, 10, 9: Split unless separate pair or Ace kicker
      if (hasSepPair || topSingleVal === 14) return keepQuads();
      return splitQuads();
    }
    if (qVal >= 6) {
      // 8, 7, 6: Keep together if King or Ace kicker or separate pair
      if (hasSepPair || topSingleVal >= 13) return keepQuads();
      return splitQuads();
    }
    // 5, 4, 3, 2: Always keep Quads in High
    return keepQuads();
  }

  // Rule 6: Two Sets of Trips
  if (trips.length >= 2) {
    const highTrips = trips[0];
    const lowTrips = trips[1];
    const lowCards = highTrips.cards.slice(0, 2);
    const highCards = [...lowTrips.cards, highTrips.cards[2], ...singles.map((s) => s.card)];
    return ensureValid(highCards, lowCards);
  }

  // Rule 8: Full House (Trips + Pair or Trips + 2 Pairs)
  if (trips.length === 1 && pairs.length >= 1) {
    if (pairs.length >= 2) {
      // Exception: Trips + Two Pairs -> keep Full House (Trips + lower pair) in High, higher pair in Low
      const higherPair = pairs[0];
      const lowerPair = pairs[1];
      return ensureValid([...trips[0].cards, ...lowerPair.cards], higherPair.cards);
    }
    // Standard Full House: Always split (Trips in High, Pair in Low)
    const lowCards = pairs[0].cards;
    const highCards = [...trips[0].cards, ...singles.map((s) => s.card)];
    return ensureValid(highCards, lowCards);
  }

  // Check Straight / Flush / Straight Flush / Royal Flush candidates
  const sfSplits = validSplits
    .filter((sp) => [4, 5, 8, 9].includes(sp.hEval.category))
    .sort((a, b) => b.lEval.score - a.lEval.score || b.hEval.score - a.hEval.score);
  const bestSf = sfSplits[0] || null;

  // Rule 5: Three of a Kind (no Full House)
  if (trips.length === 1) {
    if (bestSf && bestSf.lEval.category === 1) {
      return ensureValid(bestSf.highCards, bestSf.lowCards);
    }
    const tGroup = trips[0];
    if (tGroup.val === 14) {
      // Three Aces: Always split (AA + 3 singles in High, A + highest single in Low)
      const lowCards = [tGroup.cards[0], singles[0].card];
      const highCards = [tGroup.cards[1], tGroup.cards[2], singles[1].card, singles[2].card, singles[3].card];
      return ensureValid(highCards, lowCards);
    }
    // KKK - 222: Keep all 3 in High, 2 highest singles in Low
    const lowCards = [singles[0].card, singles[1].card];
    const highCards = [...tGroup.cards, singles[2].card, singles[3].card];
    return ensureValid(highCards, lowCards);
  }

  // Rule 4: Three Pair
  if (pairs.length >= 3) {
    const highestPair = pairs[0];
    const highCards = [...pairs[1].cards, ...pairs[2].cards, singles[0].card];
    return ensureValid(highCards, highestPair.cards);
  }

  // Rule 3: Two Pair (+ Rule 7 S/F/SF interaction)
  if (pairs.length === 2) {
    const p1 = pairs[0];
    const p2 = pairs[1];
    const tier = (v) => (v >= 11 ? 'high' : v >= 7 ? 'med' : 'low');
    const t1 = tier(p1.val);
    const t2 = tier(p2.val);
    const s1Val = singles[0]?.val || 0;

    if (bestSf) {
      const isLowLow = t1 === 'low' && t2 === 'low';
      const isMedLow = t1 === 'med' && t2 === 'low';
      if ((isLowLow || isMedLow) && s1Val < 13) {
        return ensureValid(bestSf.highCards, bestSf.lowCards);
      }
    }

    const keepTwoPairTogether = () => {
      const lowCards = [singles[0].card, singles[1].card];
      const highCards = [...p1.cards, ...p2.cards, singles[2].card];
      return ensureValid(highCards, lowCards);
    };
    const splitTwoPair = () => {
      const lowCards = p2.cards;
      const highCards = [...p1.cards, singles[0].card, singles[1].card, singles[2].card];
      return ensureValid(highCards, lowCards);
    };

    if (s1Val === 14) return keepTwoPairTogether();
    if (t1 === 'high' && t2 === 'high') return splitTwoPair();
    if (t1 === 'med' && t2 === 'low') {
      return s1Val >= 13 ? keepTwoPairTogether() : splitTwoPair();
    }
    if (t1 === 'low' && t2 === 'low') {
      return s1Val >= 12 ? keepTwoPairTogether() : splitTwoPair();
    }
    return splitTwoPair();
  }

  // Rule 2 & Rule 7: One Pair (+ S/F/SF check)
  if (pairs.length === 1) {
    const pGroup = pairs[0];
    const pairLowCards = [singles[0].card, singles[1].card];
    const pairLowEval = evaluatePaiGow2CardHand(pairLowCards);

    if (bestSf && bestSf.lEval.score > pairLowEval.score) {
      return ensureValid(bestSf.highCards, bestSf.lowCards);
    }
    const pairHighCards = [...pGroup.cards, singles[2].card, singles[3].card, singles[4].card];
    return ensureValid(pairHighCards, pairLowCards);
  }

  // Rule 7 (No Pair with S/F/SF)
  if (bestSf) {
    return ensureValid(bestSf.highCards, bestSf.lowCards);
  }

  // Rule 1: No Pair (High Card)
  const lowCards = [singles[1].card, singles[2].card];
  const highCards = [singles[0].card, singles[3].card, singles[4].card, singles[5].card, singles[6].card];
  return ensureValid(highCards, lowCards);
}

// BLACKJACK CARD VALUE & TOTALS
function cardValue(rank) {
  if (['J', 'Q', 'K', '10'].includes(rank)) return 10;
  if (rank === 'A') return 11;
  return Number(rank) || 0;
}

function calculateHandTotal(cards, isSplit = false) {
  if (!cards || cards.length === 0) return { total: 0, isSoft: false, isBlackjack: false, isBust: false };
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (!c || c.hidden) continue;
    if (c.rank === 'A') {
      aces++;
      sum += 11;
    } else {
      sum += cardValue(c.rank);
    }
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces--;
  }
  const isSoft = aces > 0 && sum <= 21;
  const isBlackjack = !isSplit && cards.length === 2 && sum === 21 && cards.every((c) => !c.hidden);
  const isBust = sum > 21;
  return { total: sum, isSoft, isBlackjack, isBust };
}

function canSplitCards(c1, c2) {
  if (!c1 || !c2) return false;
  return cardValue(c1.rank) === cardValue(c2.rank);
}

// BACCARAT CARD VALUE & TOTALS
function baccaratCardValue(rank) {
  if (['10', 'J', 'Q', 'K'].includes(rank)) return 0;
  if (rank === 'A') return 1;
  return Number(rank) || 0;
}

function baccaratHandTotal(cards) {
  if (!cards || cards.length === 0) return 0;
  const sum = cards.reduce((acc, c) => acc + baccaratCardValue(c.rank), 0);
  return sum % 10;
}

// ROULETTE GRID HELPERS
function getStraightNum(r, c) {
  return (c - 1) * 3 + r;
}

function getVertSplitNums(r, c) {
  const n1 = getStraightNum(r, c);
  const n2 = getStraightNum(r + 1, c);
  return [n1, n2].sort((a, b) => a - b);
}

function getHorizSplitNums(r, c) {
  const n1 = getStraightNum(r, c);
  const n2 = getStraightNum(r, c + 1);
  return [n1, n2].sort((a, b) => a - b);
}

function getCornerNums(r, c) {
  const n1 = getStraightNum(r, c);
  const n2 = getStraightNum(r + 1, c);
  const n3 = getStraightNum(r, c + 1);
  const n4 = getStraightNum(r + 1, c + 1);
  return [n1, n2, n3, n4].sort((a, b) => a - b);
}

function getStreetNums(c) {
  const n1 = getStraightNum(1, c);
  const n2 = getStraightNum(2, c);
  const n3 = getStraightNum(3, c);
  return [n1, n2, n3];
}

function getSixLineNums(c) {
  return [...getStreetNums(c), ...getStreetNums(c + 1)].sort((a, b) => a - b);
}

// BLACKJACK SIDE BET EVALUATIONS
function evaluatePerfectPairs(c1, c2) {
  if (!c1 || !c2) return { win: false, multiplier: 0, label: null };
  if (c1.rank !== c2.rank) return { win: false, multiplier: 0, label: null };
  if (c1.suit === c2.suit) {
    return { win: true, multiplier: 25, label: 'Perfect Pair (25:1)' };
  }
  const isRed1 = c1.suit === 'h' || c1.suit === 'd';
  const isRed2 = c2.suit === 'h' || c2.suit === 'd';
  if (isRed1 === isRed2) {
    return { win: true, multiplier: 12, label: 'Colored Pair (12:1)' };
  }
  return { win: true, multiplier: 6, label: 'Mixed Pair (6:1)' };
}

function is3CardStraight(cards) {
  const getRankVal = (r) => {
    if (r === 'A') return 14;
    if (r === 'K') return 13;
    if (r === 'Q') return 12;
    if (r === 'J') return 11;
    return Number(r);
  };
  const vals = cards.map((c) => getRankVal(c.rank)).sort((a, b) => a - b);
  if (vals[1] === vals[0] + 1 && vals[2] === vals[1] + 1) return true;
  if (vals[0] === 2 && vals[1] === 3 && vals[2] === 14) return true;
  return false;
}

function evaluate21Plus3(c1, c2, dCard) {
  if (!c1 || !c2 || !dCard) return { win: false, multiplier: 0, label: null };
  const cards = [c1, c2, dCard];
  const sameSuit = cards.every((c) => c.suit === c1.suit);
  const sameRank = cards.every((c) => c.rank === c1.rank);
  const straight = is3CardStraight(cards);

  if (sameRank && sameSuit) {
    return { win: true, multiplier: 100, label: 'Suited Triple (100:1)' };
  }
  if (sameSuit && straight) {
    return { win: true, multiplier: 40, label: 'Straight Flush (40:1)' };
  }
  if (sameRank) {
    return { win: true, multiplier: 30, label: '3 of a Kind (30:1)' };
  }
  if (straight) {
    return { win: true, multiplier: 10, label: 'Straight (10:1)' };
  }
  if (sameSuit) {
    return { win: true, multiplier: 5, label: 'Flush (5:1)' };
  }
  return { win: false, multiplier: 0, label: null };
}

function evaluate777(cards) {
  if (!cards || cards.length === 0) return { win: false, multiplier: 0, label: null };
  const sevens = cards.filter((c) => c.rank === '7');
  if (sevens.length === 1) {
    return { win: true, multiplier: 3, label: 'One 7 (3:1)' };
  }
  if (sevens.length === 2) {
    const sameSuit = sevens[0].suit === sevens[1].suit;
    if (sameSuit) return { win: true, multiplier: 100, label: 'Suited 77 (100:1)' };
    return { win: true, multiplier: 50, label: 'Two 7s (50:1)' };
  }
  if (sevens.length >= 3) {
    const sameSuit = sevens.every((c) => c.suit === sevens[0].suit);
    if (sameSuit) return { win: true, multiplier: 5000, label: 'Suited 777 (5,000:1)' };
    return { win: true, multiplier: 500, label: 'Three 7s (500:1)' };
  }
  return { win: false, multiplier: 0, label: null };
}

function evaluateBuster(dealerFinalCards, playerHasBJ = false) {
  const dInfo = calculateHandTotal(dealerFinalCards);
  if (!dInfo.isBust) return { win: false, multiplier: 0, label: null };

  const count = dealerFinalCards.length;
  if (count === 3 || count === 4) {
    return { win: true, multiplier: 2, label: `Buster 3-4 Cards (2:1)` };
  }
  if (count === 5) {
    return { win: true, multiplier: 4, label: `Buster 5 Cards (4:1)` };
  }
  if (count === 6) {
    return { win: true, multiplier: 15, label: `Buster 6 Cards (15:1)` };
  }
  if (count === 7) {
    return { win: true, multiplier: 50, label: `Buster 7 Cards (50:1)` };
  }
  if (count >= 8) {
    if (playerHasBJ) {
      return { win: true, multiplier: 2000, label: `Buster 8+ Cards & Player BJ (2,000:1)` };
    }
    return { win: true, multiplier: 250, label: `Buster 8+ Cards (250:1)` };
  }
  return { win: false, multiplier: 0, label: null };
}

function evaluateLuckyLucky(c1, c2, dCard) {
  if (!c1 || !c2 || !dCard) return { win: false, multiplier: 0, label: null };
  const cards = [c1, c2, dCard];
  const sameSuit = cards.every((c) => c.suit === c1.suit);

  const allSevens = cards.every((c) => c.rank === '7');
  if (allSevens) {
    if (sameSuit) return { win: true, multiplier: 200, label: 'Suited 7-7-7 (200:1)' };
    return { win: true, multiplier: 50, label: 'Unsuited 7-7-7 (50:1)' };
  }

  const ranks = cards.map((c) => c.rank).sort();
  if (JSON.stringify(ranks) === JSON.stringify(['6', '7', '8'])) {
    if (sameSuit) return { win: true, multiplier: 100, label: 'Suited 6-7-8 (100:1)' };
    return { win: true, multiplier: 30, label: 'Unsuited 6-7-8 (30:1)' };
  }

  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces++;
      sum += 11;
    } else {
      sum += cardValue(c.rank);
    }
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces--;
  }

  if (sum === 21) {
    if (sameSuit) return { win: true, multiplier: 15, label: 'Suited 21 (15:1)' };
    return { win: true, multiplier: 3, label: 'Unsuited 21 (3:1)' };
  }

  if (sum === 19 || sum === 20) {
    return { win: true, multiplier: 2, label: `Lucky ${sum} (2:1)` };
  }

  return { win: false, multiplier: 0, label: null };
}

function CardView({ card, size = 'normal', highlight = false }) {
  if (!card) return null;
  if (card.hidden) {
    return (
      <div className={`rounded-xl border-2 border-amber-400/60 bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 shadow-md flex items-center justify-center text-amber-300 font-extrabold select-none ${
        size === 'small' ? 'w-10 sm:w-11 h-14 sm:h-16 text-sm' : 'w-12 sm:w-16 h-[70px] sm:h-22 text-base'
      }`}>
        <div className="w-full h-full m-1 border border-amber-400/30 rounded-lg flex items-center justify-center bg-blue-950/40 text-lg">
          ♠
        </div>
      </div>
    );
  }
  if (card.isJoker || card.rank === 'JOKER') {
    return (
      <div className={`rounded-xl bg-gradient-to-br from-amber-50 via-yellow-50 to-purple-100 shadow-md flex flex-col items-center justify-center p-1 font-black select-none ${
        highlight
          ? 'border-2 border-amber-400 ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
          : 'border-2 border-purple-500'
      } ${
        size === 'small' ? 'w-10 sm:w-11 h-14 sm:h-16' : 'w-12 sm:w-16 h-[70px] sm:h-22'
      } text-purple-800`}>
        <span className={size === 'small' ? 'text-[8px] sm:text-[9px] font-black tracking-tighter leading-none' : 'text-[10px] sm:text-xs font-black tracking-tight leading-none'}>
          JOKER
        </span>
        <span className={size === 'small' ? 'text-base sm:text-lg leading-tight text-amber-500' : 'text-xl sm:text-2xl leading-tight text-amber-500'}>
          ★
        </span>
      </div>
    );
  }
  const isRed = card.suit === 'h' || card.suit === 'd';
  const textColor = isRed ? 'text-red-600' : 'text-slate-950';

  return (
    <div className={`rounded-xl bg-white shadow-md flex flex-col items-center justify-center p-1 font-black select-none ${
      highlight
        ? 'border-2 border-amber-400 ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
        : 'border border-slate-300'
    } ${
      size === 'small' ? 'w-10 sm:w-11 h-14 sm:h-16' : 'w-12 sm:w-16 h-[70px] sm:h-22'
    } ${textColor}`}>
      <span className={size === 'small' ? 'text-xs sm:text-sm font-extrabold leading-tight' : 'text-sm sm:text-lg font-black leading-tight'}>
        {card.rank}
      </span>
      <span className={size === 'small' ? 'text-sm sm:text-base leading-tight' : 'text-lg sm:text-2xl leading-tight'}>
        {SUIT_SYMBOL[card.suit]}
      </span>
    </div>
  );
}

const SICBO_PIP_POSITIONS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function SicBoDie({ value, size = 'md' }) {
  const pips = SICBO_PIP_POSITIONS[value] || SICBO_PIP_POSITIONS[1];
  const dimClass =
    size === 'xs'
      ? 'w-5 h-5 rounded-md'
      : size === 'sm'
      ? 'w-7 h-7 rounded-lg'
      : size === 'lg'
      ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl'
      : 'w-11 h-11 sm:w-12 sm:h-12 rounded-xl';
  const pipRadius = size === 'xs' ? 10 : size === 'sm' ? 9 : 8.5;
  const pipColor = value === 1 || value === 4 ? '#dc2626' : '#0f172a';
  return (
    <div className={`${dimClass} bg-gradient-to-br from-white via-stone-50 to-stone-200 border border-stone-300 shadow-md shrink-0 flex items-center justify-center`}>
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {pips.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={pipRadius} fill={pipColor} />
        ))}
      </svg>
    </div>
  );
}

const SICBO_TWO_DICE_COMBOS = [
  [1, 2], [1, 3], [1, 4], [1, 5], [1, 6],
  [2, 3], [2, 4], [2, 5], [2, 6],
  [3, 4], [3, 5], [3, 6],
  [4, 5], [4, 6],
  [5, 6],
];

const SICBO_TOTAL_ODDS = {
  4: { fair: 60, unfair: 50 },
  5: { fair: 30, unfair: 18 },
  6: { fair: 18, unfair: 14 },
  7: { fair: 12, unfair: 12 },
  8: { fair: 8, unfair: 8 },
  9: { fair: 6, unfair: 6 },
  10: { fair: 6, unfair: 6 },
  11: { fair: 6, unfair: 6 },
  12: { fair: 6, unfair: 6 },
  13: { fair: 8, unfair: 8 },
  14: { fair: 12, unfair: 12 },
  15: { fair: 18, unfair: 14 },
  16: { fair: 30, unfair: 18 },
  17: { fair: 60, unfair: 50 },
};

function evaluateSicBoBetOutcome(bet, dice, isUnfairMode) {
  const [d1, d2, d3] = dice;
  const sum = d1 + d2 + d3;
  const isTriple = d1 === d2 && d2 === d3;
  let win = false;
  let mult = 0;

  if (bet.type === 'small') {
    win = !isTriple && sum >= 4 && sum <= 10;
    mult = 1;
  } else if (bet.type === 'big') {
    win = !isTriple && sum >= 11 && sum <= 17;
    mult = 1;
  } else if (bet.type === 'odd') {
    win = !isTriple && sum % 2 === 1;
    mult = 1;
  } else if (bet.type === 'even') {
    win = !isTriple && sum % 2 === 0;
    mult = 1;
  } else if (bet.type === 'single') {
    const n = bet.nums[0];
    const count = dice.filter((d) => d === n).length;
    if (count > 0) {
      win = true;
      mult = count; // 1:1 (1 die), 2:1 (2 dice), 3:1 (3 dice)
    }
  } else if (bet.type === 'combo') {
    const [a, b] = bet.nums;
    win = dice.includes(a) && dice.includes(b);
    mult = isUnfairMode ? 5 : 6;
  } else if (bet.type === 'double') {
    const n = bet.nums[0];
    win = dice.filter((d) => d === n).length >= 2;
    mult = isUnfairMode ? 8 : 11;
  } else if (bet.type === 'anytriple') {
    win = isTriple;
    mult = isUnfairMode ? 24 : 30;
  } else if (bet.type === 'triple') {
    const n = bet.nums[0];
    win = isTriple && d1 === n;
    mult = isUnfairMode ? 150 : 180;
  } else if (bet.type === 'total') {
    const t = bet.nums[0];
    win = sum === t;
    const spec = SICBO_TOTAL_ODDS[t];
    mult = spec ? (isUnfairMode ? spec.unfair : spec.fair) : 0;
  }

  return {
    win,
    mult: win ? mult : 0,
    payoutReturn: win ? Math.round(bet.wager * (mult + 1)) : 0,
  };
}

// Keno Payout Tables (All payouts are FOR 1: totalReturn = Math.round(wager * mult))
const KENO_PAYOUTS_FAIR = {
  1: { 1: 3 },
  2: { 2: 12 },
  3: { 2: 1, 3: 42 },
  4: { 2: 1, 3: 3, 4: 120 },
  5: { 3: 1, 4: 12, 5: 800 },
  6: { 3: 1, 4: 3, 5: 75, 6: 1500 },
  7: { 4: 1, 5: 20, 6: 350, 7: 5000 },
  8: { 5: 10, 6: 80, 7: 1500, 8: 10000 },
  9: { 5: 5, 6: 45, 7: 300, 8: 4000, 9: 10000 },
  10: { 0: 5, 5: 2, 6: 20, 7: 140, 8: 1000, 9: 4500, 10: 10000 },
};

const KENO_PAYOUTS_UNFAIR = {
  1: { 1: 3 },
  2: { 2: 10 },
  3: { 2: 1, 3: 35 },
  4: { 2: 0.5, 3: 2, 4: 90 },
  5: { 3: 1, 4: 10, 5: 500 },
  6: { 3: 1, 4: 2, 5: 50, 6: 1000 },
  7: { 4: 1, 5: 12, 6: 200, 7: 2500 },
  8: { 5: 5, 6: 50, 7: 750, 8: 5000 },
  9: { 5: 3, 6: 25, 7: 150, 8: 2000, 9: 5000 },
  10: { 5: 1, 6: 10, 7: 60, 8: 400, 9: 2000, 10: 5000 },
};

function pickRandomKenoNumbers(count) {
  const safeCount = Math.min(80, Math.max(1, Math.round(count || 1)));
  const pool = Array.from({ length: 80 }, (_, idx) => idx + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, safeCount).sort((a, b) => a - b);
}

function draw20KenoNumbers() {
  const pool = Array.from({ length: 80 }, (_, idx) => idx + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 20);
}

function evaluateKenoOutcome(spotsCount, catchesCount, wager, isUnfairMode) {
  const table = isUnfairMode ? KENO_PAYOUTS_UNFAIR : KENO_PAYOUTS_FAIR;
  const spotMap = table[spotsCount] || {};
  const mult = Number(spotMap[catchesCount] || 0);
  const payoutReturn = mult > 0 ? Math.round(wager * mult) : 0;
  const netProfit = Math.round(payoutReturn - wager);
  return {
    mult,
    payoutReturn,
    netProfit,
    isWin: mult > 0,
  };
}


const BJ_SIDE_BET_DEFINITIONS = [
  { id: 'pairs', name: 'Pairs', label: '25:1' },
  { id: 'twentyOne', name: '21+3', label: '100:1' },
  { id: 'sevens', name: '777', label: '5k:1' },
  { id: 'buster', name: 'Buster', label: '2k:1' },
  { id: 'luckyLucky', name: 'Lucky', label: '200:1' },
];

const CRAPS_BET_NAMES = {
  passLine: 'Pass Line',
  dontPass: "Don't Pass",
  come: 'Come',
  dontCome: "Don't Come",
  takeOdds: 'Free Odds',
  layOdds: 'Lay Odds',
  field: 'Field',
  propSeven: 'Any 7',
  propCraps: 'Any Craps',
  prop11or3: 'Yo (11) / 3',
  prop2or12: '2 / 12',
  horn: 'Horn Bet',
  hard4: 'Hard 4',
  hard6: 'Hard 6',
  hard8: 'Hard 8',
  hard10: 'Hard 10',
  allSmall: 'All Small',
  allTall: 'All Tall',
  makeEmAll: "Make 'Em All",
  place2: 'Place 2',
  place3: 'Place 3',
  place4: 'Place 4',
  place5: 'Place 5',
  place6: 'Place 6',
  place8: 'Place 8',
  place9: 'Place 9',
  place10: 'Place 10',
  place11: 'Place 11',
  place12: 'Place 12',
};

export default function CasinoGames() {
  const [showGameSelector, setShowGameSelector] = useState(false);
  const [showTableGamesMenu, setShowTableGamesMenu] = useState(false);
  const [showOtherGamesMenu, setShowOtherGamesMenu] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);

  // SESSIONS STATE
  const [sessions, setSessions] = useState(() => loadSavedSessions());
  const [activeSessionId, setActiveSessionId] = useState(() => {
    const saved = localStorage.getItem(ACTIVE_SESSION_KEY);
    return saved || (sessions[0]?.id || 'session_default');
  });

  const currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const isMultiplayer = currentSession?.mode === 'friends';
  const houseRulesMode = currentSession?.houseRulesMode || 'fair';
  const isUnfair = houseRulesMode === 'unfair';
  const [activeGame, setActiveGame] = useState(() => currentSession?.lastGame || 'blackjack');

  useEffect(() => {
    if (currentSession?.lastGame) {
      setActiveGame(currentSession.lastGame);
    }
  }, [activeSessionId, currentSession?.lastGame]);

  useEffect(() => {
    const list = loadSavedSessions();
    setSessions(list);
    if (list.length === 0) {
      setShowSessionModal(true);
      return;
    }
    const savedActiveId = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (savedActiveId && list.some((s) => s.id === savedActiveId)) {
      setActiveSessionId(savedActiveId);
    } else if (list.length > 0) {
      setActiveSessionId(list[0].id);
    }
  }, []);
  const [showBustedModal, setShowBustedModal] = useState(false);
  const [bustedSessionStats, setBustedSessionStats] = useState(/** @type {any} */ (null));

  const [newSessionNameInput, setNewSessionNameInput] = useState('');
  const [editingSessionId, setEditingSessionId] = useState(/** @type {string | null} */ (null));
  const [editingSessionName, setEditingSessionName] = useState('');

  // SESSION CREATION & MULTIPLAYER STATE
  const [sessionCreateTab, setSessionCreateTab] = useState('single'); // 'single' | 'friends'
  const [friendsStartingBankroll, setFriendsStartingBankroll] = useState('1000');
  const [friendsDealerChoice, setFriendsDealerChoice] = useState('system'); // 'system' | 'random' | playerName
  const [friendsDealerIsHouse, setFriendsDealerIsHouse] = useState(true); // default ON
  const [friendNamesList, setFriendNamesList] = useState(['Player 1', 'Player 2']);

  const [mpStage, setMpStage] = useState('wager'); // 'wager' | 'action' | 'reveal' | 'results'
  const [mpCurrentBetIndex, setMpCurrentBetIndex] = useState(0);
  const [mpCurrentActionIndex, setMpCurrentActionIndex] = useState(0);
  const [mpWagersPerPlayer, setMpWagersPerPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [mpPlayerHands, setMpPlayerHands] = useState(/** @type {Record<string, any>} */ ({}));
  const [mpRoundResults, setMpRoundResults] = useState(/** @type {any[]} */ ([]));
  const [mpRoundSummaryHeader, setMpRoundSummaryHeader] = useState('');
  const [uthStage, setUthStage] = useState('betting'); // 'betting' | 'preflop' | 'flop' | 'river' | 'showdown'
  const [uthMpQueue, setUthMpQueue] = useState(/** @type {string[]} */ ([]));
  const [uthMpQueueIdx, setUthMpQueueIdx] = useState(0);
  const [msStage, setMsStage] = useState('betting'); // 'betting' | 'street3' | 'street4' | 'street5' | 'showdown'
  const [msMpQueue, setMsMpQueue] = useState(/** @type {string[]} */ ([]));
  const [msMpQueueIdx, setMsMpQueueIdx] = useState(0);

  const isDealerHouseOn = currentSession?.dealerIsHouse !== false; // default true

  const activeBettors = isMultiplayer
    ? (currentSession?.players || []).filter((p) => p.status !== 'completed' && p.name !== currentSession?.assignedDealer)
    : [];
  const currentMpBettor = isMultiplayer
    ? (activeGame === 'ultimateth' && (uthStage === 'flop' || uthStage === 'river') && uthMpQueue[uthMpQueueIdx]
        ? activeBettors.find((p) => p.id === uthMpQueue[uthMpQueueIdx]) || activeBettors[0]
        : activeGame === 'mississippistud' && (msStage === 'street4' || msStage === 'street5') && msMpQueue[msMpQueueIdx]
        ? activeBettors.find((p) => p.id === msMpQueue[msMpQueueIdx]) || activeBettors[0]
        : (mpStage === 'action' ? activeBettors[mpCurrentActionIndex] : activeBettors[mpCurrentBetIndex]) || activeBettors[0])
    : null;

  const bankroll = isMultiplayer
    ? (currentMpBettor ? currentMpBettor.bankroll : 1000)
    : (currentSession ? currentSession.bankroll : DEFAULT_STARTING_BANKROLL);

  // Switch Dealer during active session
  const handleSwitchSessionDealer = (newDealerName) => {
    clearUthTimeouts();
    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          const isHouse = newDealerName.toLowerCase() === 'system' || newDealerName.toLowerCase() === 'house';
          return {
            ...s,
            assignedDealer: isHouse ? 'House' : newDealerName,
            dealerChoice: isHouse ? 'system' : newDealerName,
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });
    setMpCurrentBetIndex(0);
    setMpCurrentActionIndex(0);
    setMpStage('wager');
    clearTcpTimeouts();
    setUthBets({ ante: 0, blind: 0, trips: 0, play: 0 });
    setUthInputTexts({ ante: '0', blind: '0', trips: '0' });
    setUthStage('betting');
    setUthPlayerCards([]);
    setUthDealerCards([]);
    setUthCommunityCards([]);
    setUthDeck([]);
    uthDeckRef.current = [];
    uthDealerCardsRef.current = [];
    uthCommunityCardsRef.current = [];
    uthMpPlayersRef.current = {};
    setUthMpPlayers({});
    setUthMpQueue([]);
    setUthMpQueueIdx(0);
    setUthCardsRevealed(true);
    setUthPlayerHandEval(null);
    setUthDealerHandEval(null);
    setUthDealerQualifies(false);
    setUthResultBanner(null);
    setUthDealing(false);
    tcpDeckRef.current = [];
    tcpDealerCardsRef.current = [];
    tcpMpPlayersRef.current = {};
    setTcpBets({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
    setTcpInputTexts({ ante: '0', pairPlus: '0', sixCard: '0' });
    setTcpStage('betting');
    setTcpPlayerCards([]);
    setTcpDealerCards([]);
    setTcpCardsRevealed(true);
    setTcpResultBanner(null);
    setTcpError('');
    setTcpDealing(false);
    setTcpMpPlayers({});
    clearVpTimeouts();
    vpDeckRef.current = [];
    vpDealtKeysRef.current = new Set();
    vpMpResultsRef.current = [];
    setVpStage('betting');
    setVpHand([]);
    setVpHeld([false, false, false, false, false]);
    setVpDealing(false);
    setVpResultBanner(null);
    setVpError('');
    clearPgTimeouts();
    pgDeckRef.current = [];
    pgDealerCardsRef.current = [];
    pgMpPlayersRef.current = {};
    setPgBets({ main: 0, aceHigh: 0, fortune: 0 });
    setPgInputTexts({ main: '0', aceHigh: '0', fortune: '0' });
    setPgStage('betting');
    setPgPlayerCards([]);
    setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
    setPgDealerCards([]);
    setPgDealerHigh([]);
    setPgDealerLow([]);
    setPgDealerSplitShown(false);
    setPgDealerAutoPush(false);
    setPgCardsRevealed(true);
    setPgResultBanner(null);
    setPgError('');
    setPgDealing(false);
    setPgMpPlayers({});
    clearMsTimeouts();
    msDeckRef.current = [];
    msCommunityCardsRef.current = [];
    msMpPlayersRef.current = {};
    setMsBets({ ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 });
    setMsInputTexts({ ante: '0', bonus3: '0' });
    setMsStage('betting');
    setMsPlayerCards([]);
    setMsCommunityCards([]);
    setMsMpPlayers({});
    setMsMpQueue([]);
    setMsMpQueueIdx(0);
    setMsCardsRevealed(true);
    setMsResultBanner(null);
    setMsError('');
    setMsDealing(false);
    clearSicboTimeouts();
    setSicboBets([]);
    setSicboInputTexts({});
    setSicboRolling(false);
    setSicboResultBanner(null);
    setSicboError('');
    clearKenoTimers();
    setKenoAutoplayMode('none');
    setKenoAutoplayRemaining(0);
    setKenoAutoplayTotal(0);
    setKenoAutoplaySummary(null);
    setKenoDrawing(false);
    setKenoDrawnNumbers([]);
    setKenoRevealedCount(0);
    setKenoResultBanner(null);
    setMpPendingKenoResults(null);
    setKenoError('');
  };

  // Toggle Dealer Is House setting
  const handleToggleDealerIsHouse = () => {
    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          const currentVal = s.dealerIsHouse !== undefined ? s.dealerIsHouse : true;
          return {
            ...s,
            dealerIsHouse: !currentVal,
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });
  };

  // Multiplayer Round Settlement Helper
  const updateMpRoundSettlement = (roundResults) => {
    const sessionMainDelta = roundResults.reduce((sum, r) => sum + Math.round(r.mainNet || 0), 0);
    const sessionSideDelta = roundResults.reduce((sum, r) => sum + Math.round(r.sideNet || 0), 0);

    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = roundResults.find((r) => r.playerId === p.id);
            if (res) {
              // p.bankroll had wagers deducted at bet time, so add totalPayout to reach bankrollBeforeBet + netProfit
              const roundedPayout = Math.round(res.totalPayout || 0);
              const roundedProfit = Math.round(res.netProfit || 0);
              const newBal = Math.max(0, Math.round(p.bankroll + roundedPayout));
              const isBust = newBal <= 0;
              dealerNetHouseChange -= roundedProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, roundedProfit > 0 ? roundedProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, roundedProfit < 0 ? Math.abs(roundedProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, activeGame, res.mainNet || 0, res.sideNet || 0, 1),
                chipHistory: [...pHist, newBal].slice(-200),
                status: isBust ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? Math.round(dealerNetHouseChange) : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.round(Math.abs(dealerNetHouseChange)) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, activeGame, -sessionMainDelta, -sessionSideDelta, 1),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, activeGame, sessionMainDelta, sessionSideDelta, 1),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });

      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    setMpRoundResults(roundResults);
    setMpStage('results');
  };

  // Session updater that tracks stats and handles busts only after all bets resolve
  const updateSessionStats = (
    netProfit,
    newBankroll,
    { checkBust = false, incrementRound = true, mainNetDelta = /** @type {number | null} */ (null), sideNetDelta = 0, gameKey = activeGame } = {}
  ) => {
    setSessions((prev) => {
      let isBusted = false;
      let finishedStats = /** @type {any} */ (null);

      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          const roundedNet = Math.round(netProfit || 0);
          const roundedBankroll = Math.max(0, Math.round(newBankroll || 0));
          const rounds = incrementRound ? (s.roundsPlayed || 0) + 1 : (s.roundsPlayed || 0);
          const bigWin = incrementRound
            ? Math.max(s.biggestWin || 0, roundedNet > 0 ? roundedNet : 0)
            : (s.biggestWin || 0);
          const bigLoss = incrementRound
            ? Math.max(s.biggestLoss || 0, roundedNet < 0 ? Math.abs(roundedNet) : 0)
            : (s.biggestLoss || 0);
          const peak = Math.max(s.peakBankroll || s.initialBankroll || DEFAULT_STARTING_BANKROLL, roundedBankroll);
          const sDelta = Math.round(sideNetDelta || 0);
          const mDelta = mainNetDelta !== null ? Math.round(mainNetDelta) : roundedNet - sDelta;
          const nextGameStats = incrementRound
            ? addGameStatDelta(s.gameStats, gameKey, mDelta, sDelta, 1)
            : normalizeGameStats(s.gameStats);
          const prevHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || DEFAULT_STARTING_BANKROLL, s.bankroll ?? DEFAULT_STARTING_BANKROLL, 400);
          const nextChipHistory = incrementRound ? [...prevHist, roundedBankroll].slice(-400) : prevHist;

          const willBust = checkBust && roundedBankroll <= 0;
          if (willBust) {
            isBusted = true;
            finishedStats = {
              name: s.name,
              roundsPlayed: rounds,
              initialBankroll: s.initialBankroll || DEFAULT_STARTING_BANKROLL,
              peakBankroll: peak,
              biggestWin: bigWin,
              biggestLoss: bigLoss,
              gameStats: nextGameStats,
              chipHistory: nextChipHistory,
            };
          }

          return {
            ...s,
            bankroll: roundedBankroll,
            roundsPlayed: rounds,
            biggestWin: bigWin,
            biggestLoss: bigLoss,
            peakBankroll: peak,
            gameStats: nextGameStats,
            chipHistory: nextChipHistory,
            status: willBust ? 'completed' : s.status || 'active',
            completedAt: willBust ? Date.now() : s.completedAt,
            lastPlayed: Date.now(),
            lastGame: activeGame,
          };
        }
        return s;
      });

      persistCasinoSessions(updated, activeSessionId);

      if (isBusted && finishedStats) {
        setBustedSessionStats(finishedStats);
        setShowBustedModal(true);
      }

      return updated;
    });
  };

  const recordBatchKenoRounds = (roundSummaries) => {
    if (!Array.isArray(roundSummaries) || roundSummaries.length === 0) return;
    setSessions((prev) => {
      let isBusted = false;
      let finishedStats = /** @type {any} */ (null);

      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          let rounds = s.roundsPlayed || 0;
          let bigWin = s.biggestWin || 0;
          let bigLoss = s.biggestLoss || 0;
          let peak = s.peakBankroll || s.initialBankroll || DEFAULT_STARTING_BANKROLL;
          let totalNet = 0;
          let finalBal = s.bankroll ?? DEFAULT_STARTING_BANKROLL;
          let hist = normalizeChipHistory(s.chipHistory, s.initialBankroll || DEFAULT_STARTING_BANKROLL, finalBal, 400);

          roundSummaries.forEach((r) => {
            const net = Math.round(r.netProfit || 0);
            const bal = Math.max(0, Math.round(r.newBankroll || 0));
            rounds += 1;
            if (net > 0) bigWin = Math.max(bigWin, net);
            if (net < 0) bigLoss = Math.max(bigLoss, Math.abs(net));
            peak = Math.max(peak, bal);
            totalNet += net;
            finalBal = bal;
            hist = [...hist, bal].slice(-400);
          });

          const nextGameStats = addGameStatDelta(s.gameStats, 'keno', totalNet, 0, roundSummaries.length);
          const willBust = finalBal <= 0;
          if (willBust) {
            isBusted = true;
            finishedStats = {
              name: s.name,
              roundsPlayed: rounds,
              initialBankroll: s.initialBankroll || DEFAULT_STARTING_BANKROLL,
              peakBankroll: peak,
              biggestWin: bigWin,
              biggestLoss: bigLoss,
              gameStats: nextGameStats,
              chipHistory: hist,
            };
          }

          return {
            ...s,
            bankroll: finalBal,
            roundsPlayed: rounds,
            biggestWin: bigWin,
            biggestLoss: bigLoss,
            peakBankroll: peak,
            gameStats: nextGameStats,
            chipHistory: hist,
            status: willBust ? 'completed' : s.status || 'active',
            completedAt: willBust ? Date.now() : s.completedAt,
            lastPlayed: Date.now(),
            lastGame: 'keno',
          };
        }
        return s;
      });

      persistCasinoSessions(updated, activeSessionId);

      if (isBusted && finishedStats) {
        setBustedSessionStats(finishedStats);
        setShowBustedModal(true);
      }

      return updated;
    });
  };

  const setBankroll = (action) => {
    if (typeof action === 'function') {
      const nextVal = action(bankroll);
      const diff = nextVal - bankroll;
      updateSessionStats(diff, nextVal, { checkBust: false, incrementRound: false });
    } else {
      const diff = action - bankroll;
      updateSessionStats(diff, action, { checkBust: false, incrementRound: false });
    }
  };

  // MODALS
  const [showBettingLimitsModal, setShowBettingLimitsModal] = useState(false);
  const [showSideBetRulesModal, setShowSideBetRulesModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [statsChartPlayerId, setStatsChartPlayerId] = useState('all');
  const [expandedStatsSessionId, setExpandedStatsSessionId] = useState(/** @type {string | null} */ (null));

  // STAKES TIERS
  const [bjTierId, setBjTierId] = useState('micro');
  const [rouletteTierId, setRouletteTierId] = useState('micro');
  const [baccaratTierId, setBaccaratTierId] = useState('micro');
  const [uthTierId, setUthTierId] = useState('micro');
  const [tcpTierId, setTcpTierId] = useState('micro');
  const [vpTierId, setVpTierId] = useState('micro');
  const [pgTierId, setPgTierId] = useState('micro');
  const [msTierId, setMsTierId] = useState('micro');
  const [sicboTierId, setSicboTierId] = useState('micro');
  const [kenoTierId, setKenoTierId] = useState('micro');

  // CRAPS STATE
  const [crapsTierId, setCrapsTierId] = useState('micro');
  const currentCrapsTier = CRAPS_TABLE_TIERS.find((t) => t.id === crapsTierId) || CRAPS_TABLE_TIERS[0];
  const [crapsSelectedChip, setCrapsSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentCrapsTier.chips[0]));
  const [crapsInputTexts, setCrapsInputTexts] = useState(/** @type {Record<string, string>} */ ({}));

  useEffect(() => {
    setCrapsSelectedChip(currentCrapsTier.chips[0]);
    if (!crapsPoint) {
      setCrapsBets({});
      setCrapsLastBets({});
      setCrapsInputTexts({});
    }
  }, [crapsTierId]);

  const [crapsPoint, setCrapsPoint] = useState(/** @type {number | null} */ (null)); // null (Off) or 4, 5, 6, 8, 9, 10
  const [crapsBets, setCrapsBets] = useState(/** @type {Record<string, number>} */ ({}));
  const [crapsLastBets, setCrapsLastBets] = useState(/** @type {Record<string, number>} */ ({}));
  const [crapsHitsTracker, setCrapsHitsTracker] = useState(() => /** @type {Set<number>} */ (new Set()));
  const [crapsLastDice, setCrapsLastDice] = useState([3, 4]);
  const [crapsRolling, setCrapsRolling] = useState(false);
  const [crapsResultBanner, setCrapsResultBanner] = useState(/** @type {any} */ (null));
  const [crapsHistory, setCrapsHistory] = useState(/** @type {any[]} */ ([]));
  const [crapsShooterStreak, setCrapsShooterStreak] = useState(0);
  const [crapsPassHits, setCrapsPassHits] = useState(0);
  const [crapsDontPassHits, setCrapsDontPassHits] = useState(0);
  const [crapsError, setCrapsError] = useState('');

  // CRAPS MULTIPLAYER BET SELECTION MODE
  const [mpCrapsBettingMode, setMpCrapsBettingMode] = useState('select_player'); // 'select_player' | 'editing_player'
  const [mpCrapsEditingPlayerId, setMpCrapsEditingPlayerId] = useState(/** @type {string | null} */ (null));

  // ULTIMATE TEXAS HOLD 'EM STATE
  const currentUthTier = UTH_TABLE_TIERS.find((t) => t.id === uthTierId) || UTH_TABLE_TIERS[0];
  const [uthSelectedChip, setUthSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentUthTier.chips[0]));

  useEffect(() => {
    setUthSelectedChip(currentUthTier.chips[0]);
  }, [uthTierId]);

  const [uthBets, setUthBets] = useState({ ante: 0, blind: 0, trips: 0, play: 0 });
  const [uthLastBets, setUthLastBets] = useState({ ante: 0, blind: 0, trips: 0, play: 0 });
  const [uthLastBetsByPlayer, setUthLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [uthInputTexts, setUthInputTexts] = useState({ ante: '0', blind: '0', trips: '0' });
  const [uthPlayerCards, setUthPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [uthDealerCards, setUthDealerCards] = useState(/** @type {any[]} */ ([]));
  const [uthCommunityCards, setUthCommunityCards] = useState(/** @type {any[]} */ ([]));
  const [uthDeck, setUthDeck] = useState(/** @type {any[]} */ ([]));
  const [uthDealing, setUthDealing] = useState(false);
  const [uthCardsRevealed, setUthCardsRevealed] = useState(true);
  const [uthPlayerHandEval, setUthPlayerHandEval] = useState(/** @type {any} */ (null));
  const [uthDealerHandEval, setUthDealerHandEval] = useState(/** @type {any} */ (null));
  const [uthDealerQualifies, setUthDealerQualifies] = useState(false);
  const [uthResultBanner, setUthResultBanner] = useState(/** @type {any} */ (null));
  const [uthError, setUthError] = useState('');
  const [uthMpPlayers, setUthMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const uthStartBankrollRef = useRef(0);
  const uthTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const uthDeckRef = useRef(/** @type {any[]} */ ([]));
  const uthDealerCardsRef = useRef(/** @type {any[]} */ ([]));
  const uthCommunityCardsRef = useRef(/** @type {any[]} */ ([]));
  const uthMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const drawUniqueUthCard = (deckArr, extraCards = []) => {
    const usedKeys = new Set();
    const register = (c) => {
      if (c && c.rank && c.suit) usedKeys.add(`${c.rank}-${c.suit}`);
    };
    uthDealerCardsRef.current.forEach(register);
    uthCommunityCardsRef.current.forEach(register);
    Object.values(uthMpPlayersRef.current).forEach((entry) => {
      (entry?.cards || []).forEach(register);
    });
    (extraCards || []).forEach(register);

    while (deckArr.length > 0) {
      const card = deckArr.pop();
      const key = `${card.rank}-${card.suit}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        return card;
      }
    }
    const fallback = create1DeckShoe().find((c) => !usedKeys.has(`${c.rank}-${c.suit}`));
    return fallback || create1DeckShoe()[0];
  };

  const clearUthTimeouts = () => {
    uthTimeoutsRef.current.forEach((id) => clearTimeout(id));
    uthTimeoutsRef.current = [];
  };

  const scheduleUth = (fn, ms) => {
    const id = setTimeout(fn, ms);
    uthTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      uthTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  // 3 CARD POKER STATE & HELPERS
  const currentTcpTier = TCP_TABLE_TIERS.find((t) => t.id === tcpTierId) || TCP_TABLE_TIERS[0];
  const [tcpSelectedChip, setTcpSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentTcpTier.chips[0]));

  useEffect(() => {
    setTcpSelectedChip(currentTcpTier.chips[0]);
  }, [tcpTierId]);

  const [tcpBets, setTcpBets] = useState({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
  const [tcpLastBets, setTcpLastBets] = useState({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
  const [tcpLastBetsByPlayer, setTcpLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [tcpInputTexts, setTcpInputTexts] = useState({ ante: '0', pairPlus: '0', sixCard: '0' });
  const [tcpStage, setTcpStage] = useState('betting'); // 'betting' | 'decision' | 'showdown'
  const [tcpPlayerCards, setTcpPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [tcpDealerCards, setTcpDealerCards] = useState(/** @type {any[]} */ ([]));
  const [tcpDealing, setTcpDealing] = useState(false);
  const [tcpCardsRevealed, setTcpCardsRevealed] = useState(true);
  const [tcpResultBanner, setTcpResultBanner] = useState(/** @type {any} */ (null));
  const [tcpError, setTcpError] = useState('');
  const [tcpMpPlayers, setTcpMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const tcpStartBankrollRef = useRef(0);
  const tcpTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const tcpDeckRef = useRef(/** @type {any[]} */ ([]));
  const tcpDealerCardsRef = useRef(/** @type {any[]} */ ([]));
  const tcpMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const clearTcpTimeouts = () => {
    tcpTimeoutsRef.current.forEach((id) => clearTimeout(id));
    tcpTimeoutsRef.current = [];
  };

  const scheduleTcp = (fn, ms) => {
    const id = setTimeout(fn, ms);
    tcpTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      tcpTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  // VIDEO POKER (JACKS OR BETTER) STATE & HELPERS
  const currentVpTier = VP_TABLE_TIERS.find((t) => t.id === vpTierId) || VP_TABLE_TIERS[0];
  const [vpCoins, setVpCoins] = useState(1);
  const [vpStage, setVpStage] = useState('betting'); // 'betting' | 'hold' | 'settled'
  const [vpHand, setVpHand] = useState(/** @type {any[]} */ ([]));
  const [vpHeld, setVpHeld] = useState([false, false, false, false, false]);
  const [vpDealing, setVpDealing] = useState(false);
  const [vpResultBanner, setVpResultBanner] = useState(/** @type {any} */ (null));
  const [vpError, setVpError] = useState('');
  const vpStartBankrollRef = useRef(0);
  const vpDeckRef = useRef(/** @type {any[]} */ ([]));
  const vpDealtKeysRef = useRef(/** @type {Set<string>} */ (new Set()));
  const vpTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const vpMpResultsRef = useRef(/** @type {any[]} */ ([]));

  const clearVpTimeouts = () => {
    vpTimeoutsRef.current.forEach((id) => clearTimeout(id));
    vpTimeoutsRef.current = [];
  };

  const scheduleVp = (fn, ms) => {
    const id = setTimeout(fn, ms);
    vpTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      vpTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    setVpError('');
  }, [vpTierId]);

  useEffect(() => {
    if (activeGame !== 'videopoker' || vpStage === 'hold' || vpDealing) return;
    if (bankroll > 0 && bankroll < currentVpTier.coinValue) {
      const affordable = [...VP_TABLE_TIERS].reverse().find((t) => bankroll >= t.coinValue) || VP_TABLE_TIERS[0];
      if (affordable.id !== vpTierId) {
        setVpTierId(affordable.id);
        return;
      }
    }
    const maxAffordable = Math.min(5, Math.max(1, Math.floor(bankroll / currentVpTier.coinValue)));
    if (vpCoins > maxAffordable) {
      setVpCoins(maxAffordable);
    }
  }, [activeGame, vpTierId, currentVpTier.coinValue, bankroll, vpStage, vpDealing, vpCoins]);

  // FACE UP PAI GOW POKER STATE & HELPERS
  const currentPgTier = PG_TABLE_TIERS.find((t) => t.id === pgTierId) || PG_TABLE_TIERS[0];
  const [pgSelectedChip, setPgSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentPgTier.chips[0]));

  useEffect(() => {
    setPgSelectedChip(currentPgTier.chips[0]);
  }, [pgTierId]);

  const [pgBets, setPgBets] = useState({ main: 0, aceHigh: 0, fortune: 0 });
  const [pgLastBets, setPgLastBets] = useState({ main: 0, aceHigh: 0, fortune: 0 });
  const [pgLastBetsByPlayer, setPgLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [pgInputTexts, setPgInputTexts] = useState({ main: '0', aceHigh: '0', fortune: '0' });
  const [pgStage, setPgStage] = useState('betting'); // 'betting' | 'setting' | 'showdown'
  const [pgPlayerCards, setPgPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [pgCardLocations, setPgCardLocations] = useState(/** @type {Array<'hi' | 'lo'>} */ (['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']));
  const [pgDealerCards, setPgDealerCards] = useState(/** @type {any[]} */ ([]));
  const [pgDealerHigh, setPgDealerHigh] = useState(/** @type {any[]} */ ([]));
  const [pgDealerLow, setPgDealerLow] = useState(/** @type {any[]} */ ([]));
  const [pgDealerSplitShown, setPgDealerSplitShown] = useState(false);
  const [pgDealerAutoPush, setPgDealerAutoPush] = useState(false);
  const [pgDealing, setPgDealing] = useState(false);
  const [pgCardsRevealed, setPgCardsRevealed] = useState(true);
  const [pgResultBanner, setPgResultBanner] = useState(/** @type {any} */ (null));
  const [pgError, setPgError] = useState('');
  const [pgMpPlayers, setPgMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const pgStartBankrollRef = useRef(0);
  const pgTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const pgDeckRef = useRef(/** @type {any[]} */ ([]));
  const pgDealerCardsRef = useRef(/** @type {any[]} */ ([]));
  const pgMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const clearPgTimeouts = () => {
    pgTimeoutsRef.current.forEach((id) => clearTimeout(id));
    pgTimeoutsRef.current = [];
  };

  const schedulePg = (fn, ms) => {
    const id = setTimeout(fn, ms);
    pgTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      pgTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const getRestorablePgBets = (prevBets, availBankroll) => {
    const main = Math.max(0, Math.round(prevBets?.main || 0));
    const aceHigh = Math.max(0, Math.round(prevBets?.aceHigh || 0));
    const fortune = Math.max(0, Math.round(prevBets?.fortune || 0));
    const needed = main + aceHigh + fortune;
    if (needed > 0 && needed <= availBankroll) {
      return {
        bets: { main, aceHigh, fortune },
        texts: { main: String(main), aceHigh: String(aceHigh), fortune: String(fortune) },
      };
    }
    return {
      bets: { main: 0, aceHigh: 0, fortune: 0 },
      texts: { main: '0', aceHigh: '0', fortune: '0' },
    };
  };

  // MISSISSIPPI STUD STATE & HELPERS
  const currentMsTier = MS_TABLE_TIERS.find((t) => t.id === msTierId) || MS_TABLE_TIERS[0];
  const [msSelectedChip, setMsSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentMsTier.chips[0]));

  useEffect(() => {
    setMsSelectedChip(currentMsTier.chips[0]);
  }, [msTierId]);

  const [msBets, setMsBets] = useState({ ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 });
  const [msLastBets, setMsLastBets] = useState({ ante: 0, bonus3: 0 });
  const [msLastBetsByPlayer, setMsLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [msInputTexts, setMsInputTexts] = useState({ ante: '0', bonus3: '0' });
  const [msPlayerCards, setMsPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [msCommunityCards, setMsCommunityCards] = useState(/** @type {any[]} */ ([]));
  const [msDealing, setMsDealing] = useState(false);
  const [msCardsRevealed, setMsCardsRevealed] = useState(true);
  const [msResultBanner, setMsResultBanner] = useState(/** @type {any} */ (null));
  const [msError, setMsError] = useState('');
  const [msMpPlayers, setMsMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const msStartBankrollRef = useRef(0);
  const msTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const msDeckRef = useRef(/** @type {any[]} */ ([]));
  const msCommunityCardsRef = useRef(/** @type {any[]} */ ([]));
  const msMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const clearMsTimeouts = () => {
    msTimeoutsRef.current.forEach((id) => clearTimeout(id));
    msTimeoutsRef.current = [];
  };

  const scheduleMs = (fn, ms) => {
    const id = setTimeout(fn, ms);
    msTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      msTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const drawUniqueMsCard = (deckArr, extraCards = []) => {
    const usedKeys = new Set();
    const register = (c) => {
      if (c && c.rank && c.suit) usedKeys.add(`${c.rank}-${c.suit}`);
    };
    msCommunityCardsRef.current.forEach(register);
    Object.values(msMpPlayersRef.current).forEach((entry) => {
      (entry?.cards || []).forEach(register);
    });
    (extraCards || []).forEach(register);

    while (deckArr.length > 0) {
      const card = deckArr.pop();
      const key = `${card.rank}-${card.suit}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        return card;
      }
    }
    const fallback = create1DeckShoe().find((c) => !usedKeys.has(`${c.rank}-${c.suit}`));
    return fallback || create1DeckShoe()[0];
  };

  const getRestorableMsBets = (prevBets, availBankroll) => {
    const ante = Math.max(0, Math.round(prevBets?.ante || 0));
    const bonus3 = Math.max(0, Math.round(prevBets?.bonus3 || 0));
    if (ante > 0 && ante + bonus3 <= availBankroll) {
      return {
        bets: { ante, bonus3, street3: 0, street4: 0, street5: 0 },
        texts: { ante: String(ante), bonus3: String(bonus3) },
      };
    }
    return {
      bets: { ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 },
      texts: { ante: '0', bonus3: '0' },
    };
  };

  const drawUniqueTcpCard = (deckArr, extraCards = []) => {
    const usedKeys = new Set();
    const register = (c) => {
      if (c && c.rank && c.suit) usedKeys.add(`${c.rank}-${c.suit}`);
    };
    tcpDealerCardsRef.current.forEach(register);
    Object.values(tcpMpPlayersRef.current).forEach((entry) => {
      (entry?.cards || []).forEach(register);
    });
    (extraCards || []).forEach(register);

    while (deckArr.length > 0) {
      const card = deckArr.pop();
      const key = `${card.rank}-${card.suit}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        return card;
      }
    }
    const fallback = create1DeckShoe().find((c) => !usedKeys.has(`${c.rank}-${c.suit}`));
    return fallback || create1DeckShoe()[0];
  };

  const getRestorableTcpBets = (prevBets, availBankroll) => {
    const ante = Math.max(0, Math.round(prevBets?.ante || 0));
    const pairPlus = Math.max(0, Math.round(prevBets?.pairPlus || 0));
    const sixCard = Math.max(0, Math.round(prevBets?.sixCard || 0));
    const needed = ante * 2 + pairPlus + sixCard;
    if ((ante > 0 || pairPlus > 0 || sixCard > 0) && needed <= availBankroll) {
      return {
        bets: { ante, pairPlus, sixCard, play: 0 },
        texts: { ante: String(ante), pairPlus: String(pairPlus), sixCard: String(sixCard) },
      };
    }
    return {
      bets: { ante: 0, pairPlus: 0, sixCard: 0, play: 0 },
      texts: { ante: '0', pairPlus: '0', sixCard: '0' },
    };
  };

  const getRestorableUthBets = (prevBets, availBankroll) => {
    const ante = Math.max(0, Math.round(prevBets?.ante || 0));
    const blind = ante;
    const trips = Math.max(0, Math.round(prevBets?.trips || 0));
    const totalReq = ante + blind + trips;
    if (ante > 0 && totalReq <= availBankroll) {
      return {
        bets: { ante, blind, trips, play: 0 },
        texts: { ante: String(ante), blind: String(blind), trips: String(trips) },
      };
    }
    return {
      bets: { ante: 0, blind: 0, trips: 0, play: 0 },
      texts: { ante: '0', blind: '0', trips: '0' },
    };
  };

  const CRAPS_MAIN_BET_KEYS = new Set([
    'passLine', 'dontPass', 'come', 'dontCome', 'takeOdds', 'layOdds',
    'place2', 'place3', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'place11', 'place12',
  ]);

  const syncCrapsInputTextsFromBets = (betsObj) => {
    const texts = {};
    Object.entries(betsObj || {}).forEach(([k, v]) => {
      if (v > 0) texts[k] = String(v);
    });
    setCrapsInputTexts(texts);
  };

  const getCrapsBetMax = (betKey, lineWager = 0) => {
    const min = currentCrapsTier.minBet;
    if (['passLine', 'dontPass', 'come', 'dontCome'].includes(betKey)) return min * 100;
    if (['place2', 'place3', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'place11', 'place12'].includes(betKey)) return min * 100;
    if (betKey === 'field') return min * 100;
    if (['propSeven', 'propCraps', 'prop11or3', 'prop2or12', 'horn'].includes(betKey)) return min * 10;
    if (['hard4', 'hard6', 'hard8', 'hard10'].includes(betKey)) return min * 10;
    if (['allSmall', 'allTall', 'makeEmAll'].includes(betKey)) return min * 5;
    if (betKey === 'takeOdds') {
      if (!crapsPoint) return 0;
      if (crapsPoint === 2 || crapsPoint === 12) return Math.round(lineWager * 2.5);
      if (crapsPoint === 3 || crapsPoint === 11) return lineWager * 3;
      if (crapsPoint === 4 || crapsPoint === 10) return lineWager * 3;
      if (crapsPoint === 5 || crapsPoint === 9) return lineWager * 4;
      if (crapsPoint === 6 || crapsPoint === 8) return lineWager * 5;
    }
    if (betKey === 'layOdds') {
      if (!crapsPoint) return 0;
      if (crapsPoint === 2 || crapsPoint === 12) return lineWager * 36;
      if (crapsPoint === 3 || crapsPoint === 11) return lineWager * 18;
      if (crapsPoint === 4 || crapsPoint === 10) return Math.round(lineWager * 12);
      if (crapsPoint === 5 || crapsPoint === 9) return Math.round(lineWager * 9);
      if (crapsPoint === 6 || crapsPoint === 8) return Math.round(lineWager * 7.2);
    }
    return min * 100;
  };

  /**
   * @param {string} betKey
   * @param {Record<string, number>} [betsObj]
   * @param {number} [bankrollCap]
   */
  const getCrapsBetConstraint = (betKey, betsObj = crapsBets, bankrollCap = bankroll) => {
    const lowChip = currentCrapsTier.chips[0];
    const isLineOrPlace = ['passLine', 'dontPass', 'come', 'dontCome', 'place2', 'place3', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'place11', 'place12'].includes(betKey);
    const step = betKey === 'horn' ? lcm(4, lowChip) : lowChip;
    const minBet = betKey === 'horn' ? step : isLineOrPlace ? currentCrapsTier.minBet : lowChip;
    const lineWager = (betsObj.passLine || 0) + (betsObj.come || 0) + (betsObj.dontPass || 0) + (betsObj.dontCome || 0);
    const maxBet = getCrapsBetMax(betKey, lineWager);
    const otherTotal = Object.entries(betsObj).reduce((s, [k, v]) => (k === betKey ? s : s + (v || 0)), 0);
    const maxBankroll = Math.max(0, bankrollCap - otherTotal);
    return { minBet, maxBet, step, maxBankroll };
  };

  /**
   * @param {Record<string, number>} betsObj
   * @param {number} [bankrollCap]
   */
  const normalizeCrapsBetsMap = (betsObj, bankrollCap = bankroll) => {
    const next = { ...betsObj };
    let runningTotal = 0;
    const orderedKeys = [
      'passLine', 'dontPass', 'come', 'dontCome',
      ...Object.keys(next).filter((k) => !['passLine', 'dontPass', 'come', 'dontCome'].includes(k)),
    ];
    /** @type {Record<string, number>} */
    const cleaned = {};
    orderedKeys.forEach((k) => {
      const val = next[k] || 0;
      if (val <= 0) return;
      const tempObj = { ...cleaned, ...next, [k]: val };
      const c = getCrapsBetConstraint(k, tempObj, bankrollCap);
      const remaining = Math.max(0, bankrollCap - runningTotal);
      const adjusted = adjustBetToConstraints(val, { ...c, maxBankroll: remaining });
      if (adjusted > 0) {
        cleaned[k] = adjusted;
        runningTotal += adjusted;
      }
    });
    return cleaned;
  };

  const handleAddCrapsBet = (betKey, amount) => {
    if (crapsRolling) return;
    if (amount === 'clear' || crapsSelectedChip === 'clear') {
      handleClearCrapsBet(betKey);
      return;
    }
    const constraint = getCrapsBetConstraint(betKey, crapsBets, bankroll);
    if (constraint.maxBet <= 0 || constraint.maxBankroll <= 0) return;

    const currentBet = crapsBets[betKey] || 0;
    let targetRaw;
    if (amount === 'max' || crapsSelectedChip === 'max') {
      targetRaw = Math.min(constraint.maxBet, constraint.maxBankroll);
    } else {
      let addAmt = Number(amount) || 0;
      if (betKey === 'horn') {
        addAmt = Math.max(constraint.step, Math.ceil(addAmt / constraint.step) * constraint.step);
      }
      targetRaw = currentBet + addAmt;
    }

    const newBet = adjustBetToConstraints(targetRaw, constraint);
    if (newBet <= 0) return;

    setCrapsBets((prev) => ({
      ...prev,
      [betKey]: newBet,
    }));
    setCrapsInputTexts((prev) => ({ ...prev, [betKey]: String(newBet) }));
    setCrapsError('');
  };

  const handleCrapsInputChange = (betKey, text) => {
    if (crapsRolling) return;
    const rawVal = parseBetInput(text);
    const constraint = getCrapsBetConstraint(betKey, crapsBets, bankroll);
    const capped = Math.min(Math.max(0, rawVal), constraint.maxBet, constraint.maxBankroll);
    setCrapsInputTexts((prev) => ({ ...prev, [betKey]: text }));
    setCrapsBets((prev) => {
      const copy = { ...prev };
      if (capped > 0) copy[betKey] = capped;
      else delete copy[betKey];
      return copy;
    });
    setCrapsError('');
  };

  const handleCrapsInputBlur = (betKey) => {
    if (crapsRolling) return;
    const rawText = crapsInputTexts[betKey];
    const rawVal = rawText !== undefined ? parseBetInput(rawText) : (crapsBets[betKey] || 0);
    if (rawVal <= 0) {
      handleClearCrapsBet(betKey);
      return;
    }
    const constraint = getCrapsBetConstraint(betKey, crapsBets, bankroll);
    const adjusted = adjustBetToConstraints(rawVal, constraint);
    setCrapsBets((prev) => {
      const copy = { ...prev };
      if (adjusted > 0) copy[betKey] = adjusted;
      else delete copy[betKey];
      return copy;
    });
    setCrapsInputTexts((prev) => ({ ...prev, [betKey]: adjusted > 0 ? String(adjusted) : '' }));
  };

  const handleClearCrapsBet = (betKey) => {
    if (crapsRolling) return;
    setCrapsBets((prev) => {
      const copy = { ...prev };
      delete copy[betKey];
      return copy;
    });
    setCrapsInputTexts((prev) => {
      const copy = { ...prev };
      delete copy[betKey];
      return copy;
    });
    setCrapsError('');
  };

  const handleClearSingleRollBets = () => {
    if (crapsRolling) return;
    const singleRollKeys = ['field', 'propSeven', 'propCraps', 'prop11or3', 'prop2or12', 'horn'];
    setCrapsBets((prev) => {
      const copy = { ...prev };
      singleRollKeys.forEach((k) => delete copy[k]);
      return copy;
    });
    setCrapsInputTexts((prev) => {
      const copy = { ...prev };
      singleRollKeys.forEach((k) => delete copy[k]);
      return copy;
    });
  };

  const handleClearAllCrapsBets = () => {
    if (crapsRolling) return;
    setCrapsBets({});
    setCrapsInputTexts({});
  };

  const handleRebetCraps = () => {
    if (crapsRolling) return;
    if (isMultiplayer && mpStage === 'wager' && mpCrapsBettingMode !== 'editing_player') return;
    const entries = Object.entries(crapsLastBets || {}).filter(([, v]) => v > 0);
    if (entries.length === 0) return;
    const totalLast = entries.reduce((s, [, v]) => s + v, 0);
    if (totalLast > bankroll) {
      setCrapsError('Insufficient bankroll for Same Bet.');
      return;
    }
    const normalized = normalizeCrapsBetsMap(crapsLastBets, bankroll);
    setCrapsBets(normalized);
    syncCrapsInputTextsFromBets(normalized);
    setCrapsError('');
  };

  const evaluateCrapsPlayerBets = (pBets, { sum, isHard, pointBeforeRoll, isUnfairMode, nextHitsTracker }) => {
    let mainNet = 0;
    let sideNet = 0;
    const nextBets = { ...pBets };
    const outcomeNotes = [];

    if (pointBeforeRoll === null) {
      if (isUnfairMode) {
        if (sum === 7) {
          if (pBets.passLine > 0) {
            mainNet += pBets.passLine;
            outcomeNotes.push(`Pass Line Win (7) +${pBets.passLine.toLocaleString()}`);
          }
          if (pBets.dontPass > 0) {
            mainNet -= pBets.dontPass;
            outcomeNotes.push(`Don't Pass Loss (7) -${pBets.dontPass.toLocaleString()}`);
            delete nextBets.dontPass;
          }
        }
      } else {
        if (sum === 7 || sum === 11) {
          if (pBets.passLine > 0) {
            mainNet += pBets.passLine;
            outcomeNotes.push(`Pass Line Win (7/11) +${pBets.passLine.toLocaleString()}`);
          }
          if (pBets.dontPass > 0) {
            mainNet -= pBets.dontPass;
            outcomeNotes.push(`Don't Pass Loss (7/11) -${pBets.dontPass.toLocaleString()}`);
            delete nextBets.dontPass;
          }
        } else if (sum === 2 || sum === 3) {
          if (pBets.passLine > 0) {
            mainNet -= pBets.passLine;
            outcomeNotes.push(`Pass Line Loss (Craps ${sum}) -${pBets.passLine.toLocaleString()}`);
            delete nextBets.passLine;
          }
          if (pBets.dontPass > 0) {
            mainNet += pBets.dontPass;
            outcomeNotes.push(`Don't Pass Win (2/3) +${pBets.dontPass.toLocaleString()}`);
          }
        } else if (sum === 12) {
          if (pBets.passLine > 0) {
            mainNet -= pBets.passLine;
            outcomeNotes.push(`Pass Line Loss (Craps 12) -${pBets.passLine.toLocaleString()}`);
            delete nextBets.passLine;
          }
          if (pBets.dontPass > 0) {
            outcomeNotes.push(`Don't Pass Push (Bar 12)`);
          }
        }
      }
    } else {
      if (sum === pointBeforeRoll) {
        if (pBets.passLine > 0) {
          mainNet += pBets.passLine;
          outcomeNotes.push(`Pass Line Point Hit! +${pBets.passLine.toLocaleString()}`);
        }
        if (pBets.takeOdds > 0) {
          let mult = 1;
          if (pointBeforeRoll === 2 || pointBeforeRoll === 12) mult = 6;
          else if (pointBeforeRoll === 3 || pointBeforeRoll === 11) mult = 3;
          else if (pointBeforeRoll === 4 || pointBeforeRoll === 10) mult = 2;
          else if (pointBeforeRoll === 5 || pointBeforeRoll === 9) mult = 1.5;
          else if (pointBeforeRoll === 6 || pointBeforeRoll === 8) mult = 1.2;
          const profit = Math.round(pBets.takeOdds * mult);
          mainNet += profit;
          outcomeNotes.push(`Take Odds Win +${profit.toLocaleString()}`);
          delete nextBets.takeOdds;
        }
        if (pBets.dontPass > 0) {
          mainNet -= pBets.dontPass;
          outcomeNotes.push(`Don't Pass Loss -${pBets.dontPass.toLocaleString()}`);
          delete nextBets.dontPass;
        }
        if (pBets.layOdds > 0) {
          mainNet -= pBets.layOdds;
          outcomeNotes.push(`Lay Odds Loss -${pBets.layOdds.toLocaleString()}`);
          delete nextBets.layOdds;
        }
      } else if (sum === 7) {
        if (pBets.passLine > 0) {
          mainNet -= pBets.passLine;
          outcomeNotes.push(`Pass Line Loss (7-Out) -${pBets.passLine.toLocaleString()}`);
          delete nextBets.passLine;
        }
        if (pBets.takeOdds > 0) {
          mainNet -= pBets.takeOdds;
          outcomeNotes.push(`Take Odds Loss -${pBets.takeOdds.toLocaleString()}`);
          delete nextBets.takeOdds;
        }
        if (pBets.dontPass > 0) {
          mainNet += pBets.dontPass;
          outcomeNotes.push(`Don't Pass Win (7-Out) +${pBets.dontPass.toLocaleString()}`);
        }
        if (pBets.layOdds > 0) {
          let mult = 0.5;
          if (pointBeforeRoll === 2 || pointBeforeRoll === 12) mult = 1 / 6;
          else if (pointBeforeRoll === 3 || pointBeforeRoll === 11) mult = 1 / 3;
          else if (pointBeforeRoll === 4 || pointBeforeRoll === 10) mult = 0.5;
          else if (pointBeforeRoll === 5 || pointBeforeRoll === 9) mult = 2 / 3;
          else if (pointBeforeRoll === 6 || pointBeforeRoll === 8) mult = 5 / 6;
          const profit = Math.round(pBets.layOdds * mult);
          mainNet += profit;
          outcomeNotes.push(`Lay Odds Win +${profit.toLocaleString()}`);
          delete nextBets.layOdds;
        }
        ['place2', 'place3', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'place11', 'place12'].forEach((pKey) => {
          if (pBets[pKey] > 0) {
            mainNet -= pBets[pKey];
            outcomeNotes.push(`Place ${pKey.replace('place', '')} Loss -${pBets[pKey].toLocaleString()}`);
            delete nextBets[pKey];
          }
        });
        ['hard4', 'hard6', 'hard8', 'hard10'].forEach((hKey) => {
          if (pBets[hKey] > 0) {
            sideNet -= pBets[hKey];
            outcomeNotes.push(`${CRAPS_BET_NAMES[hKey] || hKey} Loss -${pBets[hKey].toLocaleString()}`);
            delete nextBets[hKey];
          }
        });
        if (pBets.allSmall > 0) {
          sideNet -= pBets.allSmall;
          outcomeNotes.push(`All Small Loss -${pBets.allSmall.toLocaleString()}`);
          delete nextBets.allSmall;
        }
        if (pBets.allTall > 0) {
          sideNet -= pBets.allTall;
          outcomeNotes.push(`All Tall Loss -${pBets.allTall.toLocaleString()}`);
          delete nextBets.allTall;
        }
        if (pBets.makeEmAll > 0) {
          sideNet -= pBets.makeEmAll;
          outcomeNotes.push(`Make 'Em All Loss -${pBets.makeEmAll.toLocaleString()}`);
          delete nextBets.makeEmAll;
        }
      }
    }

    if (pBets.come > 0) {
      if (sum === 7 || sum === 11) {
        mainNet += pBets.come;
        outcomeNotes.push(`Come Win +${pBets.come.toLocaleString()}`);
      } else if (sum === 2 || sum === 3 || sum === 12) {
        mainNet -= pBets.come;
        outcomeNotes.push(`Come Loss -${pBets.come.toLocaleString()}`);
        delete nextBets.come;
      }
    }
    if (pBets.dontCome > 0) {
      if (sum === 2 || sum === 3) {
        mainNet += pBets.dontCome;
        outcomeNotes.push(`Don't Come Win +${pBets.dontCome.toLocaleString()}`);
      } else if (sum === 12) {
        outcomeNotes.push(`Don't Come Push (12)`);
      } else if (sum === 7 || sum === 11) {
        mainNet -= pBets.dontCome;
        outcomeNotes.push(`Don't Come Loss -${pBets.dontCome.toLocaleString()}`);
        delete nextBets.dontCome;
      }
    }

    // Place bets
    if (sum !== 7) {
      const placeKey = `place${sum}`;
      if (pBets[placeKey] > 0) {
        let odds = 1;
        if (sum === 2 || sum === 12) odds = 11 / 2;
        else if (sum === 3 || sum === 11) odds = 11 / 4;
        else if (sum === 4 || sum === 10) odds = 9 / 5;
        else if (sum === 5 || sum === 9) odds = 7 / 5;
        else if (sum === 6 || sum === 8) odds = 7 / 6;
        const profit = Math.round(pBets[placeKey] * odds);
        mainNet += profit;
        outcomeNotes.push(`Place ${sum} Hit! +${profit.toLocaleString()}`);
      }
    }

    // Hardways
    if (sum !== 7) {
      if (sum === 4 && pBets.hard4 > 0) {
        if (isHard) {
          const profit = Math.round(pBets.hard4 * 7);
          sideNet += profit;
          outcomeNotes.push(`Hard 4 Hit! +${profit.toLocaleString()}`);
        } else {
          sideNet -= pBets.hard4;
          outcomeNotes.push(`Hard 4 Loss -${pBets.hard4.toLocaleString()}`);
          delete nextBets.hard4;
        }
      }
      if (sum === 6 && pBets.hard6 > 0) {
        if (isHard) {
          const profit = Math.round(pBets.hard6 * 9);
          sideNet += profit;
          outcomeNotes.push(`Hard 6 Hit! +${profit.toLocaleString()}`);
        } else {
          sideNet -= pBets.hard6;
          outcomeNotes.push(`Hard 6 Loss -${pBets.hard6.toLocaleString()}`);
          delete nextBets.hard6;
        }
      }
      if (sum === 8 && pBets.hard8 > 0) {
        if (isHard) {
          const profit = Math.round(pBets.hard8 * 9);
          sideNet += profit;
          outcomeNotes.push(`Hard 8 Hit! +${profit.toLocaleString()}`);
        } else {
          sideNet -= pBets.hard8;
          outcomeNotes.push(`Hard 8 Loss -${pBets.hard8.toLocaleString()}`);
          delete nextBets.hard8;
        }
      }
      if (sum === 10 && pBets.hard10 > 0) {
        if (isHard) {
          const profit = Math.round(pBets.hard10 * 7);
          sideNet += profit;
          outcomeNotes.push(`Hard 10 Hit! +${profit.toLocaleString()}`);
        } else {
          sideNet -= pBets.hard10;
          outcomeNotes.push(`Hard 10 Loss -${pBets.hard10.toLocaleString()}`);
          delete nextBets.hard10;
        }
      }
    }

    // Bonus bets
    const smalls = [2, 3, 4, 5, 6];
    const talls = [8, 9, 10, 11, 12];
    const hasAllSmall = smalls.every((n) => nextHitsTracker.has(n));
    const hasAllTall = talls.every((n) => nextHitsTracker.has(n));

    if (pBets.allSmall > 0 && hasAllSmall) {
      const profit = Math.round(pBets.allSmall * 30);
      sideNet += profit;
      outcomeNotes.push(`ALL SMALL HIT (30:1)! +${profit.toLocaleString()}`);
      delete nextBets.allSmall;
    }
    if (pBets.allTall > 0 && hasAllTall) {
      const profit = Math.round(pBets.allTall * 30);
      sideNet += profit;
      outcomeNotes.push(`ALL TALL HIT (30:1)! +${profit.toLocaleString()}`);
      delete nextBets.allTall;
    }
    if (pBets.makeEmAll > 0 && hasAllSmall && hasAllTall) {
      const profit = Math.round(pBets.makeEmAll * 150);
      sideNet += profit;
      outcomeNotes.push(`MAKE 'EM ALL HIT (150:1)! +${profit.toLocaleString()}`);
      delete nextBets.makeEmAll;
    }

    // Single-roll bets cleared
    if (pBets.field > 0) {
      if ([3, 4, 9, 10, 11].includes(sum)) {
        const profit = Math.round(pBets.field * 1);
        sideNet += profit;
        outcomeNotes.push(`Field Win (1:1) +${profit.toLocaleString()}`);
      } else if (sum === 2) {
        const profit = Math.round(pBets.field * 2);
        sideNet += profit;
        outcomeNotes.push(`Field Win (2:1) +${profit.toLocaleString()}`);
      } else if (sum === 12) {
        const fieldMult = isUnfairMode ? 2 : 3;
        const profit = Math.round(pBets.field * fieldMult);
        sideNet += profit;
        outcomeNotes.push(`Field Win (${fieldMult}:1) +${profit.toLocaleString()}`);
      } else {
        sideNet -= pBets.field;
        outcomeNotes.push(`Field Loss -${pBets.field.toLocaleString()}`);
      }
      delete nextBets.field;
    }

    if (pBets.propSeven > 0) {
      if (sum === 7) {
        const profit = Math.round(pBets.propSeven * 4);
        sideNet += profit;
        outcomeNotes.push(`Any 7 Hit (4:1) +${profit.toLocaleString()}`);
      } else {
        sideNet -= pBets.propSeven;
        outcomeNotes.push(`Any 7 Loss -${pBets.propSeven.toLocaleString()}`);
      }
      delete nextBets.propSeven;
    }
    if (pBets.propCraps > 0) {
      if ([2, 3, 12].includes(sum)) {
        const profit = Math.round(pBets.propCraps * 7);
        sideNet += profit;
        outcomeNotes.push(`Any Craps Hit (7:1) +${profit.toLocaleString()}`);
      } else {
        sideNet -= pBets.propCraps;
        outcomeNotes.push(`Any Craps Loss -${pBets.propCraps.toLocaleString()}`);
      }
      delete nextBets.propCraps;
    }
    if (pBets.prop11or3 > 0) {
      if (sum === 11 || sum === 3) {
        const profit = Math.round(pBets.prop11or3 * 15);
        sideNet += profit;
        outcomeNotes.push(`11 / 3 Hit (15:1) +${profit.toLocaleString()}`);
      } else {
        sideNet -= pBets.prop11or3;
        outcomeNotes.push(`11 / 3 Loss -${pBets.prop11or3.toLocaleString()}`);
      }
      delete nextBets.prop11or3;
    }
    if (pBets.prop2or12 > 0) {
      if (sum === 2 || sum === 12) {
        const profit = Math.round(pBets.prop2or12 * 30);
        sideNet += profit;
        outcomeNotes.push(`2 / 12 Hit (30:1) +${profit.toLocaleString()}`);
      } else {
        sideNet -= pBets.prop2or12;
        outcomeNotes.push(`2 / 12 Loss -${pBets.prop2or12.toLocaleString()}`);
      }
      delete nextBets.prop2or12;
    }

    if (pBets.horn > 0) {
      const splitWager = pBets.horn / 4;
      if (sum === 2 || sum === 12) {
        const totalRet = Math.round(splitWager * 31);
        const netWin = Math.round(totalRet - pBets.horn);
        sideNet += netWin;
        outcomeNotes.push(`Horn Hit ${sum} ${netWin >= 0 ? `+${netWin.toLocaleString()}` : `-${Math.abs(netWin).toLocaleString()}`}`);
      } else if (sum === 3 || sum === 11) {
        const totalRet = Math.round(splitWager * 16);
        const netWin = Math.round(totalRet - pBets.horn);
        sideNet += netWin;
        outcomeNotes.push(`Horn Hit ${sum} ${netWin >= 0 ? `+${netWin.toLocaleString()}` : `-${Math.abs(netWin).toLocaleString()}`}`);
      } else {
        sideNet -= pBets.horn;
        outcomeNotes.push(`Horn Bet Loss -${pBets.horn.toLocaleString()}`);
      }
      delete nextBets.horn;
    }

    const totalBet = Object.values(pBets).reduce((s, v) => s + (v || 0), 0);
    mainNet = Math.round(mainNet);
    sideNet = Math.round(sideNet);
    const netProfit = Math.round(mainNet + sideNet);
    const returns = Math.round(totalBet + netProfit);

    return { returns, nextBets, outcomeNotes, mainNet, sideNet, netProfit };
  };

  const handleSaveCurrentCrapsPlayerBets = () => {
    if (crapsRolling) return;
    if (isMultiplayer && currentMpBettor) {
      const normalized = normalizeCrapsBetsMap(crapsBets, currentMpBettor.bankroll);
      setCrapsBets(normalized);
      syncCrapsInputTextsFromBets(normalized);
      setMpWagersPerPlayer((prev) => ({
        ...prev,
        [currentMpBettor.id]: normalized,
      }));
      setMpCrapsBettingMode('select_player');
    }
  };

  const handleRollCraps = () => {
    if (crapsRolling) return;

    if (isMultiplayer && mpStage === 'wager') {
      if (mpCrapsBettingMode !== 'editing_player') return;
      handleSaveCurrentCrapsPlayerBets();
      return;
    }

    const activeSoloBets = isMultiplayer ? crapsBets : normalizeCrapsBetsMap(crapsBets, bankroll);
    if (!isMultiplayer) {
      setCrapsBets(activeSoloBets);
      syncCrapsInputTextsFromBets(activeSoloBets);
    }

    const overallTotalBets = isMultiplayer
      ? activeBettors.reduce((sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0), 0)
      : Object.values(activeSoloBets).reduce((s, v) => s + v, 0);

    if (overallTotalBets < currentCrapsTier.minBet) {
      setCrapsError(`Minimum table wager is ${currentCrapsTier.minBet.toLocaleString()}`);
      return;
    }
    if (!isMultiplayer && overallTotalBets > bankroll) {
      setCrapsError('Total wagers exceed bankroll.');
      return;
    }

    if (!isMultiplayer) {
      setCrapsLastBets({ ...activeSoloBets });
    }
    setCrapsError('');
    setCrapsRolling(true);
    setCrapsResultBanner(null);

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const sum = d1 + d2;
    const isHard = d1 === d2;

    const rollInterval = setInterval(() => {
      setCrapsLastDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 75);

    setTimeout(() => {
      clearInterval(rollInterval);
      setCrapsLastDice([d1, d2]);
      setCrapsHistory((prev) => [{ sum, d1, d2, point: crapsPoint }, ...prev].slice(0, 18));

      setCrapsRolling(false);

      if (sum === 7) {
        setCrapsShooterStreak(0);
      } else {
        setCrapsShooterStreak((prev) => prev + 1);
      }

      const nextHitsTracker = new Set(crapsHitsTracker);
      if (sum !== 7 && sum >= 2 && sum <= 12) {
        nextHitsTracker.add(sum);
        setCrapsHitsTracker(nextHitsTracker);
      }

      // Compute table-wide Point & Pass/Don't Pass Trend counters once per roll
      let newPoint = crapsPoint;
      const tableNotes = [];
      if (crapsPoint === null) {
        if (isUnfair) {
          if (sum === 7) {
            setCrapsPassHits((prev) => prev + 1);
          } else {
            newPoint = sum;
            tableNotes.push(`Point Established: ${sum}`);
          }
        } else {
          if (sum === 7 || sum === 11) {
            setCrapsPassHits((prev) => prev + 1);
          } else if (sum === 2 || sum === 3) {
            setCrapsDontPassHits((prev) => prev + 1);
          } else if (sum !== 12) {
            newPoint = sum;
            tableNotes.push(`Point Established: ${sum}`);
          }
        }
      } else {
        if (sum === crapsPoint) {
          setCrapsPassHits((prev) => prev + 1);
          newPoint = null;
        } else if (sum === 7) {
          setCrapsDontPassHits((prev) => prev + 1);
          nextHitsTracker.clear();
          setCrapsHitsTracker(new Set());
          newPoint = null;
        }
      }

      if (isMultiplayer) {
        let totalPlayersNet = 0;
        let totalPlayersMainNet = 0;
        let totalPlayersSideNet = 0;
        const nextMpWagers = {};
        const combinedNotes = [...tableNotes];
        const playerProfitsById = {};

        activeBettors.forEach((p) => {
          const pBetsObj = mpWagersPerPlayer[p.id] || {};
          const pTotal = Object.values(pBetsObj).reduce((s, v) => s + v, 0);
          if (pTotal <= 0) {
            nextMpWagers[p.id] = {};
            playerProfitsById[p.id] = { netProfit: 0, mainNet: 0, sideNet: 0 };
            return;
          }
          const res = evaluateCrapsPlayerBets(pBetsObj, {
            sum,
            isHard,
            pointBeforeRoll: crapsPoint,
            isUnfairMode: isUnfair,
            nextHitsTracker,
          });
          totalPlayersNet += res.netProfit;
          totalPlayersMainNet += res.mainNet;
          totalPlayersSideNet += res.sideNet;
          playerProfitsById[p.id] = { netProfit: res.netProfit, mainNet: res.mainNet, sideNet: res.sideNet };

          // Ensure surviving persistent bets don't exceed player's new bankroll
          const newBalEst = Math.max(0, p.bankroll + res.netProfit);
          const nextPersistentSum = Object.values(res.nextBets).reduce((s, v) => s + v, 0);
          nextMpWagers[p.id] = nextPersistentSum <= newBalEst ? res.nextBets : {};

          if (res.outcomeNotes.length > 0) {
            combinedNotes.push(`${p.name}: ${res.outcomeNotes.join(', ')}`);
          } else {
            combinedNotes.push(`${p.name}: Bets stay working`);
          }
        });

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId && s.mode === 'friends') {
              let dealerChange = 0;
              const updatedPlayers = (s.players || []).map((p) => {
                if (Object.prototype.hasOwnProperty.call(playerProfitsById, p.id)) {
                  const { netProfit: netP, mainNet: mNet, sideNet: sNet } = playerProfitsById[p.id];
                  const newBal = Math.max(0, p.bankroll + netP);
                  dealerChange -= netP;
                  const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                  return {
                    ...p,
                    bankroll: newBal,
                    roundsPlayed: (p.roundsPlayed || 0) + 1,
                    biggestWin: Math.max(p.biggestWin || 0, netP > 0 ? netP : 0),
                    biggestLoss: Math.max(p.biggestLoss || 0, netP < 0 ? Math.abs(netP) : 0),
                    peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                    gameStats: addGameStatDelta(p.gameStats, 'craps', mNet, sNet, 1),
                    chipHistory: [...pHist, newBal].slice(-200),
                    status: newBal <= 0 ? 'completed' : p.status || 'active',
                  };
                }
                return p;
              });

              let finalPlayers = updatedPlayers;
              if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
                finalPlayers = updatedPlayers.map((p) => {
                  if (p.name === s.assignedDealer) {
                    const newBal = Math.max(0, p.bankroll + dealerChange);
                    const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                    return {
                      ...p,
                      bankroll: newBal,
                      roundsPlayed: (p.roundsPlayed || 0) + 1,
                      biggestWin: Math.max(p.biggestWin || 0, dealerChange > 0 ? dealerChange : 0),
                      biggestLoss: Math.max(p.biggestLoss || 0, dealerChange < 0 ? Math.abs(dealerChange) : 0),
                      peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                      gameStats: addGameStatDelta(p.gameStats, 'craps', -totalPlayersMainNet, -totalPlayersSideNet, 1),
                      chipHistory: [...dHist, newBal].slice(-200),
                    };
                  }
                  return p;
                });
              }

              const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
              const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

              return {
                ...s,
                players: finalPlayers,
                roundsPlayed: (s.roundsPlayed || 0) + 1,
                gameStats: addGameStatDelta(s.gameStats, 'craps', totalPlayersMainNet, totalPlayersSideNet, 1),
                chipHistory: [...sessHist, totalGroupChips].slice(-400),
                lastPlayed: Date.now(),
              };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        setMpWagersPerPlayer(nextMpWagers);
        setCrapsPoint(newPoint);
        setCrapsBets({});
        setCrapsInputTexts({});
        setCrapsResultBanner({ sum, d1, d2, netProfit: totalPlayersNet, notes: combinedNotes });

        // Pause briefly so players can see the landed dice and result banner on the table before switching to bet selection
        setTimeout(() => {
          setMpStage('wager');
          setMpCrapsBettingMode('select_player');
        }, 2200);
      } else {
        const res = evaluateCrapsPlayerBets(activeSoloBets, {
          sum,
          isHard,
          pointBeforeRoll: crapsPoint,
          isUnfairMode: isUnfair,
          nextHitsTracker,
        });
        const netProfit = res.netProfit;
        const newBal = Math.max(0, bankroll + netProfit);
        const nextPersistentSum = Object.values(res.nextBets).reduce((s, v) => s + v, 0);
        const survivingBets = nextPersistentSum <= newBal ? res.nextBets : {};
        const survivingBetSum = Object.values(survivingBets).reduce((s, v) => s + v, 0);
        updateSessionStats(netProfit, newBal, {
          checkBust: survivingBetSum === 0,
          incrementRound: true,
          mainNetDelta: res.mainNet,
          sideNetDelta: res.sideNet,
          gameKey: 'craps',
        });

        setCrapsPoint(newPoint);
        setCrapsBets(survivingBets);
        syncCrapsInputTextsFromBets(survivingBets);
        setCrapsResultBanner({
          sum,
          d1,
          d2,
          netProfit,
          notes: [...tableNotes, ...res.outcomeNotes],
        });
      }
    }, 1600);
  };

  // ==========================================
  // ULTIMATE TEXAS HOLD 'EM HANDLERS
  // ==========================================
  const evaluateUthHandOutcome = ({ pCards, dCards, commCards, bets, isFold, isUnfairMode }) => {
    const pHand = evaluate7CardPokerHand([...pCards, ...commCards]);
    const dHand = evaluate7CardPokerHand([...dCards, ...commCards]);
    const dealerQualifies = dHand.category >= 1; // Pair or better

    const anteWager = bets.ante || 0;
    const blindWager = bets.blind || 0;
    const tripsWager = bets.trips || 0;
    const playWager = bets.play || 0;
    const notes = [];

    // Trips Bet Evaluation (Always pays on player's hand regardless of dealer or fold)
    let tripsWin = 0;
    let tripsReturn = 0;
    if (tripsWager > 0) {
      if (pHand.category === 9) tripsWin = tripsWager * 50;
      else if (pHand.category === 8) tripsWin = tripsWager * 40;
      else if (pHand.category === 7) tripsWin = tripsWager * 30;
      else if (pHand.category === 6) tripsWin = tripsWager * 8;
      else if (pHand.category === 5) tripsWin = tripsWager * (isUnfairMode ? 6 : 7);
      else if (pHand.category === 4) tripsWin = tripsWager * (isUnfairMode ? 5 : 4);
      else if (pHand.category === 3) tripsWin = tripsWager * 3;

      if (tripsWin > 0) {
        tripsWin = Math.round(tripsWin);
        tripsReturn = Math.round(tripsWager + tripsWin);
        notes.push(`Trips (${pHand.name}): +${tripsWin.toLocaleString()}`);
      } else {
        notes.push(`Trips: -${tripsWager.toLocaleString()}`);
      }
    }

    let mainReturns = 0;
    let summaryText = '';
    const qualifyNote = dealerQualifies
      ? `Dealer: ${dHand.name}`
      : `Dealer: ${dHand.name} (No Qualify)`;

    if (isFold) {
      notes.push(`Folded: Ante (-${anteWager.toLocaleString()}) & Blind (-${blindWager.toLocaleString()})`);
      summaryText = 'FOLDED';
    } else {
      const pScore = pHand.score;
      const dScore = dHand.score;

      if (pScore > dScore) {
        mainReturns += playWager * 2;
        notes.push(`Play: +${playWager.toLocaleString()}`);

        if (dealerQualifies) {
          mainReturns += anteWager * 2;
          notes.push(`Ante: +${anteWager.toLocaleString()}`);
        } else {
          mainReturns += anteWager;
          notes.push('Ante: Push');
        }

        if (pHand.category >= 4) {
          let mult = 1;
          if (pHand.category === 9) mult = 500;
          else if (pHand.category === 8) mult = 50;
          else if (pHand.category === 7) mult = 10;
          else if (pHand.category === 6) mult = 3;
          else if (pHand.category === 5) mult = 1.5;
          else if (pHand.category === 4) mult = 1;
          const blindWin = Math.round(blindWager * mult);
          mainReturns += blindWager + blindWin;
          notes.push(`Blind (${pHand.name}): +${blindWin.toLocaleString()}`);
        } else {
          mainReturns += blindWager;
          notes.push('Blind: Push');
        }

        summaryText = 'WIN';
      } else if (pScore === dScore) {
        mainReturns += playWager + anteWager + blindWager;
        notes.push('Ante, Blind & Play: Push');
        summaryText = 'PUSH';
      } else {
        notes.push(`Play: -${playWager.toLocaleString()}`);
        notes.push(`Blind: -${blindWager.toLocaleString()}`);
        if (!dealerQualifies) {
          mainReturns += anteWager;
          notes.push('Ante: Push');
        } else {
          notes.push(`Ante: -${anteWager.toLocaleString()}`);
        }
        summaryText = 'LOSS';
      }
    }

    const mainInvested = anteWager + blindWager + playWager;
    const totalInvested = mainInvested + tripsWager;
    const returns = Math.round(mainReturns + tripsReturn);
    const mainNet = Math.round(mainReturns - mainInvested);
    const sideNet = Math.round(tripsReturn - tripsWager);
    const netProfit = Math.round(returns - totalInvested);

    return {
      pHand,
      dHand,
      dealerQualifies,
      returns,
      totalInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      qualifyNote,
      summaryText,
    };
  };

  const dealBoardSequentially = (existingCards, newCardsToAdd, onComplete) => {
    if (!newCardsToAdd || newCardsToAdd.length === 0) {
      uthCommunityCardsRef.current = [...existingCards];
      onComplete(existingCards);
      return;
    }
    const accumulated = [...existingCards];
    uthCommunityCardsRef.current = [...existingCards, ...newCardsToAdd];
    newCardsToAdd.forEach((card, idx) => {
      scheduleUth(() => {
        accumulated.push(card);
        setUthCommunityCards([...accumulated]);
        if (idx === newCardsToAdd.length - 1) {
          scheduleUth(() => {
            onComplete([...accumulated]);
          }, 260);
        }
      }, (idx + 1) * 320);
    });
  };

  const revealDealerCardsSequentially = (dCardsRaw, onComplete) => {
    const clean = dCardsRaw.map((c) => ({ ...c, hidden: false }));
    setUthDealerCards([{ ...clean[0], hidden: true }, { ...clean[1], hidden: true }]);
    scheduleUth(() => {
      setUthDealerCards([clean[0], { ...clean[1], hidden: true }]);
      scheduleUth(() => {
        setUthDealerCards([clean[0], clean[1]]);
        scheduleUth(() => {
          onComplete(clean);
        }, 320);
      }, 420);
    }, 320);
  };

  const handleAddUthChip = (betType, chipVal) => {
    if (uthStage !== 'betting' || uthDealing) return;
    if (uthSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearUthBet(betType);
      return;
    }
    const max = currentUthTier.maxBet;
    const lowChip = currentUthTier.chips[0];
    if (betType === 'ante' || betType === 'blind') {
      const current = uthBets.ante || 0;
      const maxBankrollAnte = Math.floor(Math.max(0, bankroll - (uthBets.trips || 0)) / 2);
      const rawTarget = (chipVal === 'max' || uthSelectedChip === 'max')
        ? Math.min(max, maxBankrollAnte)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: currentUthTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollAnte,
      });
      if (next <= 0) return;
      setUthBets((prev) => ({ ...prev, ante: next, blind: next }));
      setUthInputTexts((prev) => ({ ...prev, ante: String(next), blind: String(next) }));
    } else if (betType === 'trips') {
      const current = uthBets.trips || 0;
      const totalOthers = (uthBets.ante || 0) + (uthBets.blind || 0);
      const maxBankrollTrips = Math.max(0, bankroll - totalOthers);
      const rawTarget = (chipVal === 'max' || uthSelectedChip === 'max')
        ? Math.min(max, maxBankrollTrips)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollTrips,
      });
      if (next <= 0) return;
      setUthBets((prev) => ({ ...prev, trips: next }));
      setUthInputTexts((prev) => ({ ...prev, trips: String(next) }));
    }
    setUthError('');
  };

  const handleUthInputChange = (betType, text) => {
    if (uthStage !== 'betting' || uthDealing) return;
    const rawVal = parseBetInput(text);
    const max = currentUthTier.maxBet;
    if (betType === 'ante' || betType === 'blind') {
      const maxAllowed = Math.min(max, Math.floor(Math.max(0, bankroll - (uthBets.trips || 0)) / 2));
      const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
      setUthBets((prev) => ({ ...prev, ante: val, blind: val }));
      setUthInputTexts((prev) => ({ ...prev, ante: text, blind: text }));
    } else if (betType === 'trips') {
      const totalOthers = (uthBets.ante || 0) + (uthBets.blind || 0);
      const maxAllowed = Math.min(max, Math.max(0, bankroll - totalOthers));
      const val = Math.min(Math.max(0, rawVal), maxAllowed);
      setUthBets((prev) => ({ ...prev, trips: val }));
      setUthInputTexts((prev) => ({ ...prev, trips: text }));
    }
    setUthError('');
  };

  const handleUthInputBlur = (betType) => {
    if (uthStage !== 'betting' || uthDealing) return;
    const lowChip = currentUthTier.chips[0];
    const max = currentUthTier.maxBet;
    if (betType === 'ante' || betType === 'blind') {
      const rawVal = parseBetInput(uthInputTexts[betType]);
      if (rawVal <= 0) {
        setUthBets((prev) => ({ ...prev, ante: 0, blind: 0 }));
        setUthInputTexts((prev) => ({ ...prev, ante: '0', blind: '0' }));
        return;
      }
      const maxBankrollAnte = Math.floor(Math.max(0, bankroll - (uthBets.trips || 0)) / 2);
      const adj = adjustBetToConstraints(rawVal, {
        minBet: currentUthTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollAnte,
      });
      setUthBets((prev) => ({ ...prev, ante: adj, blind: adj }));
      setUthInputTexts((prev) => ({ ...prev, ante: String(adj), blind: String(adj) }));
    } else if (betType === 'trips') {
      const rawVal = parseBetInput(uthInputTexts.trips);
      if (rawVal <= 0) {
        setUthBets((prev) => ({ ...prev, trips: 0 }));
        setUthInputTexts((prev) => ({ ...prev, trips: '0' }));
        return;
      }
      const maxBankrollTrips = Math.max(0, bankroll - (uthBets.ante || 0) - (uthBets.blind || 0));
      const adj = adjustBetToConstraints(rawVal, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollTrips,
      });
      setUthBets((prev) => ({ ...prev, trips: adj }));
      setUthInputTexts((prev) => ({ ...prev, trips: String(adj) }));
    }
  };

  const handleClearUthBet = (betType) => {
    if (uthStage !== 'betting' || uthDealing) return;
    if (betType === 'ante' || betType === 'blind') {
      setUthBets((prev) => ({ ...prev, ante: 0, blind: 0 }));
      setUthInputTexts((prev) => ({ ...prev, ante: '0', blind: '0' }));
    } else if (betType === 'trips') {
      setUthBets((prev) => ({ ...prev, trips: 0 }));
      setUthInputTexts((prev) => ({ ...prev, trips: '0' }));
    }
    setUthError('');
  };

  const handleClearAllUthBets = () => {
    if (uthStage !== 'betting' || uthDealing) return;
    setUthBets({ ante: 0, blind: 0, trips: 0, play: 0 });
    setUthInputTexts({ ante: '0', blind: '0', trips: '0' });
    setUthError('');
  };

  const handleRebetUth = () => {
    if (uthStage !== 'betting' || uthDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (uthLastBetsByPlayer[currentMpBettor.id] || uthLastBets)
      : uthLastBets;
    const totalReq = (prevPlayerBets.ante || 0) + (prevPlayerBets.blind || 0) + (prevPlayerBets.trips || 0);
    if (totalReq <= 0) return;
    if (totalReq > bankroll) {
      setUthError('Insufficient bankroll for Same Bet');
      return;
    }
    setUthBets({ ...prevPlayerBets, play: 0 });
    setUthInputTexts({
      ante: String(prevPlayerBets.ante || 0),
      blind: String(prevPlayerBets.blind || 0),
      trips: String(prevPlayerBets.trips || 0),
    });
    setUthError('');
  };

  const finishUthMpRound = (finalPlayersMap, dCardsRaw, finalCommCards) => {
    setUthDealing(true);
    revealDealerCardsSequentially(dCardsRaw, (dRevealed) => {
      const dHand = evaluate7CardPokerHand([...dRevealed, ...finalCommCards]);
      const dealerQualifies = dHand.category >= 1;
      setUthDealerHandEval(dHand);
      setUthDealerQualifies(dealerQualifies);

      const roundResultsList = activeBettors.map((p) => {
        const pData = finalPlayersMap[p.id];
        if (!pData) {
          return {
            playerId: p.id,
            playerName: p.name,
            totalBet: 0,
            totalPayout: 0,
            mainPlaced: 0,
            mainReturns: 0,
            mainNet: 0,
            sidePlaced: 0,
            sideReturns: 0,
            sideNet: 0,
            netProfit: 0,
            summaryText: '0',
          };
        }
        const ev = evaluateUthHandOutcome({
          pCards: pData.cards,
          dCards: dRevealed,
          commCards: finalCommCards,
          bets: pData.bets,
          isFold: !!pData.folded,
          isUnfairMode: isUnfair,
        });
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: ev.totalInvested,
          totalPayout: ev.returns,
          mainPlaced: (pData.bets.ante || 0) + (pData.bets.blind || 0) + (pData.bets.play || 0),
          mainReturns: ev.mainNet + (pData.bets.ante || 0) + (pData.bets.blind || 0) + (pData.bets.play || 0),
          mainNet: ev.mainNet,
          sidePlaced: pData.bets.trips || 0,
          sideReturns: ev.sideNet + (pData.bets.trips || 0),
          sideNet: ev.sideNet,
          netProfit: ev.netProfit,
          summaryText: ev.summaryText,
        };
      });

      const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
      const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
      const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
      const playerBreakdownNotes = roundResultsList.map((r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${r.netProfit.toLocaleString()}` : `-${Math.abs(r.netProfit).toLocaleString()}`})`);

      // Update player bankrolls directly (since UTH wagers were not pre-deducted from bankroll)
      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === activeSessionId && s.mode === 'friends') {
            let dealerNetHouseChange = 0;
            const updatedPlayers = (s.players || []).map((p) => {
              const res = roundResultsList.find((r) => r.playerId === p.id);
              if (res) {
                const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
                dealerNetHouseChange -= res.netProfit;
                const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'ultimateth', res.mainNet || 0, res.sideNet || 0, 1),
                  chipHistory: [...pHist, newBal].slice(-200),
                  status: newBal <= 0 ? 'completed' : p.status || 'active',
                };
              }
              return p;
            });

            let finalPlayers = updatedPlayers;
            if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
              finalPlayers = updatedPlayers.map((p) => {
                if (p.name === s.assignedDealer) {
                  const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                  const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                  return {
                    ...p,
                    bankroll: newBal,
                    roundsPlayed: (p.roundsPlayed || 0) + 1,
                    biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                    biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                    peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                    gameStats: addGameStatDelta(p.gameStats, 'ultimateth', -tableMainNet, -tableSideNet, 1),
                    chipHistory: [...dHist, newBal].slice(-200),
                  };
                }
                return p;
              });
            }

            const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
            const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

            return {
              ...s,
              players: finalPlayers,
              roundsPlayed: (s.roundsPlayed || 0) + 1,
              gameStats: addGameStatDelta(s.gameStats, 'ultimateth', tableMainNet, tableSideNet, 1),
              chipHistory: [...sessHist, totalGroupChips].slice(-400),
              lastPlayed: Date.now(),
            };
          }
          return s;
        });
        persistCasinoSessions(updated, activeSessionId);
        return updated;
      });

      setUthResultBanner({
        type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
        netProfit: tableNet,
        totalNet: tableNet,
        text: 'Table Showdown',
        playerHandName: '',
        dealerHandName: dHand.name,
        qualifyNote: `Dealer: ${dHand.name}${dealerQualifies ? '' : ' (No Qualify)'}`,
        notes: playerBreakdownNotes,
      });

      setUthDealing(false);
      setUthStage('showdown');
      scheduleUth(() => {
        setMpRoundResults(roundResultsList);
        setMpStage('results');
      }, 1100);
    });
  };

  const handleDealUth = () => {
    if (uthDealing || uthStage !== 'betting') return;
    const lowChip = currentUthTier.chips[0];
    const max = currentUthTier.maxBet;
    const rawTrips = parseBetInput(uthInputTexts.trips) || uthBets.trips || 0;
    const rawAnte = parseBetInput(uthInputTexts.ante) || uthBets.ante || 0;
    const normAnte = adjustBetToConstraints(rawAnte, {
      minBet: currentUthTier.minBet,
      maxBet: max,
      step: lowChip,
      maxBankroll: Math.floor(bankroll / 2),
    });
    const normTrips = adjustBetToConstraints(rawTrips, {
      minBet: lowChip,
      maxBet: max,
      step: lowChip,
      maxBankroll: Math.max(0, bankroll - normAnte * 2),
    });
    const effectiveBets = { ante: normAnte, blind: normAnte, trips: normTrips, play: 0 };
    if (normAnte !== uthBets.ante || normTrips !== uthBets.trips) {
      setUthBets(effectiveBets);
      setUthInputTexts({ ante: String(normAnte), blind: String(normAnte), trips: String(normTrips) });
    }
    if (effectiveBets.ante <= 0) {
      setUthError(`Ante bet is required (Minimum ${currentUthTier.minBet.toLocaleString()})`);
      return;
    }
    if (effectiveBets.ante < currentUthTier.minBet) {
      setUthError(`Minimum Ante bet is ${currentUthTier.minBet.toLocaleString()}`);
      return;
    }
    const totalBet = effectiveBets.ante + effectiveBets.blind + effectiveBets.trips;
    if (totalBet > bankroll) {
      setUthError('Total bets exceed available bankroll.');
      return;
    }

    clearUthTimeouts();
    setUthDealing(true);
    setUthResultBanner(null);
    setUthError('');
    setUthPlayerHandEval(null);
    setUthDealerHandEval(null);
    setUthDealerQualifies(false);
    uthStartBankrollRef.current = bankroll;

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setUthLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ...effectiveBets } }));

      const isFirstMpPlayer = Object.keys(uthMpPlayersRef.current).length === 0;
      if (isFirstMpPlayer) {
        uthDealerCardsRef.current = [];
        uthCommunityCardsRef.current = [];
        uthMpPlayersRef.current = {};
        uthDeckRef.current = create1DeckShoe();
      }
      const roundDeck = uthDeckRef.current.length >= 10 ? [...uthDeckRef.current] : create1DeckShoe();
      const roundDealerCards = (!isFirstMpPlayer && uthDealerCardsRef.current.length === 2)
        ? uthDealerCardsRef.current
        : [
            { ...drawUniqueUthCard(roundDeck), hidden: true },
            { ...drawUniqueUthCard(roundDeck), hidden: true },
          ];
      if (isFirstMpPlayer || uthDealerCardsRef.current.length !== 2) {
        roundDealerCards.forEach((c) => { c.hidden = true; });
        uthDealerCardsRef.current = roundDealerCards;
      }

      const p1 = drawUniqueUthCard(roundDeck, roundDealerCards);
      const p2 = drawUniqueUthCard(roundDeck, [...roundDealerCards, p1]);
      const playerEntry = {
        bets: { ...effectiveBets, play: 0 },
        cards: [p1, p2],
        preflopAction: null,
        flopAction: null,
        riverAction: null,
        folded: false,
      };

      const nextMpPlayers = { ...uthMpPlayersRef.current, [pid]: playerEntry };
      uthMpPlayersRef.current = nextMpPlayers;
      uthDeckRef.current = roundDeck;
      setUthMpPlayers(nextMpPlayers);
      setUthDeck(roundDeck);
      if (isFirstMpPlayer) {
        setUthDealerCards([]);
        setUthCommunityCards([]);
      }
      setUthPlayerCards([]);
      setUthCardsRevealed(false);

      // Deal cards one at a time with slight delay
      if (isFirstMpPlayer) {
        scheduleUth(() => setUthPlayerCards([{ ...p1, hidden: true }]), 180);
        scheduleUth(() => setUthDealerCards([roundDealerCards[0]]), 360);
        scheduleUth(() => setUthPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]), 540);
        scheduleUth(() => {
          setUthDealerCards(roundDealerCards);
          setUthDealing(false);
          setUthStage('preflop');
        }, 720);
      } else {
        scheduleUth(() => setUthPlayerCards([{ ...p1, hidden: true }]), 200);
        scheduleUth(() => {
          setUthPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]);
          setUthDealing(false);
          setUthStage('preflop');
        }, 420);
      }
      return;
    }

    // SOLO DEAL (one card at a time)
    setUthLastBets({ ...effectiveBets });
    setUthCardsRevealed(true);

    uthDealerCardsRef.current = [];
    uthCommunityCardsRef.current = [];
    uthMpPlayersRef.current = {};

    const deck = create1DeckShoe();
    const p1 = drawUniqueUthCard(deck);
    const p2 = drawUniqueUthCard(deck, [p1]);
    const d1 = { ...drawUniqueUthCard(deck, [p1, p2]), hidden: true };
    const d2 = { ...drawUniqueUthCard(deck, [p1, p2, d1]), hidden: true };

    uthDealerCardsRef.current = [d1, d2];
    uthDeckRef.current = deck;

    setUthPlayerCards([]);
    setUthDealerCards([]);
    setUthCommunityCards([]);
    setUthDeck(deck);

    scheduleUth(() => setUthPlayerCards([p1]), 180);
    scheduleUth(() => setUthDealerCards([d1]), 360);
    scheduleUth(() => setUthPlayerCards([p1, p2]), 540);
    scheduleUth(() => {
      setUthDealerCards([d1, d2]);
      setUthDealing(false);
      setUthStage('preflop');
    }, 720);
  };

  const advanceMpAfterPreflop = (updatedPlayersMap) => {
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const restored = nextPlayer
        ? getRestorableUthBets(uthLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
        : { bets: { ante: 0, blind: 0, trips: 0, play: 0 }, texts: { ante: '0', blind: '0', trips: '0' } };
      setMpCurrentBetIndex(nextIdx);
      setUthBets(restored.bets);
      setUthInputTexts(restored.texts);
      setUthPlayerCards([]);
      setUthCardsRevealed(false);
      setUthStage('betting');
      return;
    }

    // All players placed bets & acted preflop -> deal Flop 1 card at a time!
    setMpStage('action');
    setUthDealing(true);
    setUthPlayerCards([]);
    setUthCardsRevealed(false);

    const deck = [...uthDeckRef.current];
    const c1 = drawUniqueUthCard(deck);
    const c2 = drawUniqueUthCard(deck, [c1]);
    const c3 = drawUniqueUthCard(deck, [c1, c2]);
    uthDeckRef.current = deck;
    setUthDeck(deck);

    const flopQueue = activeBettors.filter((p) => updatedPlayersMap[p.id]?.preflopAction === 'check').map((p) => p.id);

    dealBoardSequentially([], [c1, c2, c3], (flopCards) => {
      if (flopQueue.length > 0) {
        const firstId = flopQueue[0];
        const firstData = updatedPlayersMap[firstId];
        setUthMpQueue(flopQueue);
        setUthMpQueueIdx(0);
        setUthBets({ ...firstData.bets });
        setUthInputTexts({
          ante: String(firstData.bets.ante || 0),
          blind: String(firstData.bets.blind || 0),
          trips: String(firstData.bets.trips || 0),
        });
        setUthPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
        setUthCardsRevealed(false);
        setUthDealing(false);
        setUthStage('flop');
      } else {
        // Everyone played 3x/4x preflop -> deal Turn & River one at a time, then dealer reveal
        const nextDeck = [...uthDeckRef.current];
        const c4 = drawUniqueUthCard(nextDeck, flopCards);
        const c5 = drawUniqueUthCard(nextDeck, [...flopCards, c4]);
        uthDeckRef.current = nextDeck;
        setUthDeck(nextDeck);
        dealBoardSequentially(flopCards, [c4, c5], (fullComm) => {
          finishUthMpRound(updatedPlayersMap, uthDealerCardsRef.current, fullComm);
        });
      }
    });
  };

  // Preflop Actions (Check or Play 3x/4x)
  const handleUthPreflopPlay = (multiplier) => {
    if (uthDealing || uthStage !== 'preflop') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    const playWager = uthBets.ante * multiplier;
    const committed = (uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0);
    if (committed + playWager > bankroll) {
      setUthError(`Insufficient bankroll for Play ${multiplier}x (${playWager.toLocaleString()})`);
      return;
    }
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          bets: { ...uthMpPlayersRef.current[pid].bets, play: playWager },
          preflopAction: `play${multiplier}`,
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      setUthBets((prev) => ({ ...prev, play: playWager }));
      advanceMpAfterPreflop(updatedMap);
      return;
    }

    setUthBets((prev) => ({ ...prev, play: playWager }));
    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const commCards = [];
    for (let i = 0; i < 5; i++) {
      commCards.push(drawUniqueUthCard(deck, [...uthPlayerCards, ...commCards]));
    }
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially([], commCards, (fullBoard) => {
      revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
        resolveUthShowdown(uthPlayerCards, dRevealed, fullBoard, false, playWager);
      });
    });
  };

  const handleUthPreflopCheck = () => {
    if (uthDealing || uthStage !== 'preflop') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          preflopAction: 'check',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      advanceMpAfterPreflop(updatedMap);
      return;
    }

    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const flopCards = [];
    for (let i = 0; i < 3; i++) {
      flopCards.push(drawUniqueUthCard(deck, [...uthPlayerCards, ...flopCards]));
    }
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially([], flopCards, () => {
      setUthDealing(false);
      setUthStage('flop');
    });
  };

  const advanceMpAfterFlop = (updatedPlayersMap) => {
    if (uthMpQueueIdx + 1 < uthMpQueue.length) {
      const nextIdx = uthMpQueueIdx + 1;
      const nextId = uthMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setUthMpQueueIdx(nextIdx);
      setUthBets({ ...nextData.bets });
      setUthInputTexts({
        ante: String(nextData.bets.ante || 0),
        blind: String(nextData.bets.blind || 0),
        trips: String(nextData.bets.trips || 0),
      });
      setUthPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setUthCardsRevealed(false);
      return;
    }

    // Deal Turn & River one at a time
    setUthDealing(true);
    setUthPlayerCards([]);
    setUthCardsRevealed(false);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const c4 = drawUniqueUthCard(deck, existingBoard);
    const c5 = drawUniqueUthCard(deck, [...existingBoard, c4]);
    const turnRiver = [c4, c5];
    uthDeckRef.current = deck;
    setUthDeck(deck);

    const riverQueue = activeBettors.filter((p) => updatedPlayersMap[p.id]?.flopAction === 'check').map((p) => p.id);

    dealBoardSequentially(existingBoard, turnRiver, (fullBoard) => {
      if (riverQueue.length > 0) {
        const firstId = riverQueue[0];
        const firstData = updatedPlayersMap[firstId];
        setUthMpQueue(riverQueue);
        setUthMpQueueIdx(0);
        setUthBets({ ...firstData.bets });
        setUthInputTexts({
          ante: String(firstData.bets.ante || 0),
          blind: String(firstData.bets.blind || 0),
          trips: String(firstData.bets.trips || 0),
        });
        setUthPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
        setUthCardsRevealed(false);
        setUthDealing(false);
        setUthStage('river');
      } else {
        finishUthMpRound(updatedPlayersMap, uthDealerCardsRef.current, fullBoard);
      }
    });
  };

  // Flop Actions (Check or Play 2x)
  const handleUthFlopPlay = () => {
    if (uthDealing || uthStage !== 'flop') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    const playWager = uthBets.ante * 2;
    const committed = (uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0);
    if (committed + playWager > bankroll) {
      setUthError(`Insufficient bankroll for Play 2x (${playWager.toLocaleString()})`);
      return;
    }
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          bets: { ...uthMpPlayersRef.current[pid].bets, play: playWager },
          flopAction: 'play2',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      setUthBets((prev) => ({ ...prev, play: playWager }));
      advanceMpAfterFlop(updatedMap);
      return;
    }

    setUthBets((prev) => ({ ...prev, play: playWager }));
    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const c4 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard]);
    const c5 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard, c4]);
    const turnRiver = [c4, c5];
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially(existingBoard, turnRiver, (fullBoard) => {
      revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
        resolveUthShowdown(uthPlayerCards, dRevealed, fullBoard, false, playWager);
      });
    });
  };

  const handleUthFlopCheck = () => {
    if (uthDealing || uthStage !== 'flop') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          flopAction: 'check',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      advanceMpAfterFlop(updatedMap);
      return;
    }

    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const c4 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard]);
    const c5 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard, c4]);
    const turnRiver = [c4, c5];
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially(existingBoard, turnRiver, () => {
      setUthDealing(false);
      setUthStage('river');
    });
  };

  const advanceMpAfterRiver = (updatedPlayersMap) => {
    if (uthMpQueueIdx + 1 < uthMpQueue.length) {
      const nextIdx = uthMpQueueIdx + 1;
      const nextId = uthMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setUthMpQueueIdx(nextIdx);
      setUthBets({ ...nextData.bets });
      setUthInputTexts({
        ante: String(nextData.bets.ante || 0),
        blind: String(nextData.bets.blind || 0),
        trips: String(nextData.bets.trips || 0),
      });
      setUthPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setUthCardsRevealed(false);
      return;
    }
    setUthPlayerCards([]);
    setUthCardsRevealed(false);
    finishUthMpRound(updatedPlayersMap, uthDealerCardsRef.current, uthCommunityCardsRef.current);
  };

  // River Actions (Play 1x or Fold)
  const handleUthRiverPlay = () => {
    if (uthDealing || uthStage !== 'river') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    const playWager = uthBets.ante * 1;
    const committed = (uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0);
    if (committed + playWager > bankroll) {
      setUthError(`Insufficient bankroll for Play 1x (${playWager.toLocaleString()})`);
      return;
    }
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          bets: { ...uthMpPlayersRef.current[pid].bets, play: playWager },
          riverAction: 'play1',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      setUthBets((prev) => ({ ...prev, play: playWager }));
      advanceMpAfterRiver(updatedMap);
      return;
    }

    setUthBets((prev) => ({ ...prev, play: playWager }));
    setUthDealing(true);
    revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
      resolveUthShowdown(uthPlayerCards, dRevealed, uthCommunityCardsRef.current, false, playWager);
    });
  };

  const handleUthRiverFold = () => {
    if (uthDealing || uthStage !== 'river') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          riverAction: 'fold',
          folded: true,
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      advanceMpAfterRiver(updatedMap);
      return;
    }

    setUthDealing(true);
    revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
      resolveUthShowdown(uthPlayerCards, dRevealed, uthCommunityCardsRef.current, true, 0);
    });
  };

  // Solo Showdown Evaluator
  const resolveUthShowdown = (pCards, dCardsRevealed, commCards, isFold, playWager = 0) => {
    setUthDealerCards(dCardsRevealed);
    const ev = evaluateUthHandOutcome({
      pCards,
      dCards: dCardsRevealed,
      commCards,
      bets: { ...uthBets, play: playWager },
      isFold,
      isUnfairMode: isUnfair,
    });

    setUthPlayerHandEval(ev.pHand);
    setUthDealerHandEval(ev.dHand);
    setUthDealerQualifies(ev.dealerQualifies);

    const startBal = uthStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'ultimateth',
    });

    setUthResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      totalNet: ev.netProfit,
      text: ev.summaryText,
      playerHandName: ev.pHand.name,
      dealerHandName: ev.dHand.name,
      qualifyNote: ev.qualifyNote,
      notes: ev.notes,
    });

    setUthDealing(false);
    setUthStage('showdown');
  };

  const handleShowUthCards = () => {
    if (!isMultiplayer || uthDealing) return;
    const pid = currentMpBettor?.id;
    const storedCards = pid && uthMpPlayersRef.current[pid]?.cards ? uthMpPlayersRef.current[pid].cards : uthPlayerCards;
    setUthPlayerCards(storedCards.map((c) => ({ ...c, hidden: false })));
    setUthCardsRevealed(true);
  };

  const handleNextUthHand = () => {
    if (uthDealing) return;
    clearUthTimeouts();
    uthDeckRef.current = [];
    uthDealerCardsRef.current = [];
    uthCommunityCardsRef.current = [];
    uthMpPlayersRef.current = {};
    setUthDeck([]);
    setUthStage('betting');
    setUthResultBanner(null);
    setUthPlayerCards([]);
    setUthDealerCards([]);
    setUthCommunityCards([]);
    setUthPlayerHandEval(null);
    setUthDealerHandEval(null);
    setUthDealerQualifies(false);
    const restored = getRestorableUthBets(uthLastBets, bankroll);
    setUthBets(restored.bets);
    setUthInputTexts(restored.texts);
  };

  // ==========================================
  // 3 CARD POKER HANDLERS
  // ==========================================
  const getTcpBetMax = (betType) => {
    const min = currentTcpTier.minBet;
    if (betType === 'pairPlus') return Math.min(currentTcpTier.maxBet, min * 15);
    if (betType === 'sixCard') return Math.min(currentTcpTier.maxBet, min * 10);
    return currentTcpTier.maxBet;
  };

  const handleAddTcpChip = (betType, chipVal) => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    if (tcpSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearTcpBet(betType);
      return;
    }
    const lowChip = currentTcpTier.chips[0];
    const max = getTcpBetMax(betType);
    if (betType === 'ante') {
      const current = tcpBets.ante || 0;
      const maxBankrollAnte = Math.floor(Math.max(0, bankroll - (tcpBets.pairPlus || 0) - (tcpBets.sixCard || 0)) / 2);
      const rawTarget = (chipVal === 'max' || tcpSelectedChip === 'max')
        ? Math.min(max, maxBankrollAnte)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: currentTcpTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollAnte,
      });
      if (next <= 0) return;
      setTcpBets((prev) => ({ ...prev, ante: next }));
      setTcpInputTexts((prev) => ({ ...prev, ante: String(next) }));
    } else if (betType === 'pairPlus' || betType === 'sixCard') {
      const current = tcpBets[betType] || 0;
      const otherSide = betType === 'pairPlus' ? (tcpBets.sixCard || 0) : (tcpBets.pairPlus || 0);
      const committedMain = (tcpBets.ante || 0) * 2;
      const maxBankrollSide = Math.max(0, bankroll - committedMain - otherSide);
      const rawTarget = (chipVal === 'max' || tcpSelectedChip === 'max')
        ? Math.min(max, maxBankrollSide)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollSide,
      });
      if (next <= 0) return;
      setTcpBets((prev) => ({ ...prev, [betType]: next }));
      setTcpInputTexts((prev) => ({ ...prev, [betType]: String(next) }));
    }
    setTcpError('');
  };

  const handleTcpInputChange = (betType, text) => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    const rawVal = parseBetInput(text);
    const max = getTcpBetMax(betType);
    if (betType === 'ante') {
      const maxAllowed = Math.min(max, Math.floor(Math.max(0, bankroll - (tcpBets.pairPlus || 0) - (tcpBets.sixCard || 0)) / 2));
      const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
      setTcpBets((prev) => ({ ...prev, ante: val }));
      setTcpInputTexts((prev) => ({ ...prev, ante: text }));
    } else if (betType === 'pairPlus' || betType === 'sixCard') {
      const otherSide = betType === 'pairPlus' ? (tcpBets.sixCard || 0) : (tcpBets.pairPlus || 0);
      const committedMain = (tcpBets.ante || 0) * 2;
      const maxAllowed = Math.min(max, Math.max(0, bankroll - committedMain - otherSide));
      const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
      setTcpBets((prev) => ({ ...prev, [betType]: val }));
      setTcpInputTexts((prev) => ({ ...prev, [betType]: text }));
    }
    setTcpError('');
  };

  const handleTcpInputBlur = (betType) => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    const lowChip = currentTcpTier.chips[0];
    const max = getTcpBetMax(betType);
    const rawVal = parseBetInput(tcpInputTexts[betType]);
    if (rawVal <= 0) {
      setTcpBets((prev) => ({ ...prev, [betType]: 0 }));
      setTcpInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      return;
    }
    if (betType === 'ante') {
      const maxBankrollAnte = Math.floor(Math.max(0, bankroll - (tcpBets.pairPlus || 0) - (tcpBets.sixCard || 0)) / 2);
      const adj = adjustBetToConstraints(rawVal, {
        minBet: currentTcpTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollAnte,
      });
      setTcpBets((prev) => ({ ...prev, ante: adj }));
      setTcpInputTexts((prev) => ({ ...prev, ante: String(adj) }));
    } else if (betType === 'pairPlus' || betType === 'sixCard') {
      const otherSide = betType === 'pairPlus' ? (tcpBets.sixCard || 0) : (tcpBets.pairPlus || 0);
      const maxBankrollSide = Math.max(0, bankroll - (tcpBets.ante || 0) * 2 - otherSide);
      const adj = adjustBetToConstraints(rawVal, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollSide,
      });
      setTcpBets((prev) => ({ ...prev, [betType]: adj }));
      setTcpInputTexts((prev) => ({ ...prev, [betType]: String(adj) }));
    }
  };

  const handleClearTcpBet = (betType) => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    setTcpBets((prev) => ({ ...prev, [betType]: 0 }));
    setTcpInputTexts((prev) => ({ ...prev, [betType]: '0' }));
    setTcpError('');
  };

  const handleClearAllTcpBets = () => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    setTcpBets({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
    setTcpInputTexts({ ante: '0', pairPlus: '0', sixCard: '0' });
    setTcpError('');
  };

  const handleRebetTcp = () => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (tcpLastBetsByPlayer[currentMpBettor.id] || tcpLastBets)
      : tcpLastBets;
    const ante = Math.max(0, Math.round(prevPlayerBets?.ante || 0));
    const pairPlus = Math.max(0, Math.round(prevPlayerBets?.pairPlus || 0));
    const sixCard = Math.max(0, Math.round(prevPlayerBets?.sixCard || 0));
    if (ante + pairPlus + sixCard <= 0) return;
    if (ante * 2 + pairPlus + sixCard > bankroll) {
      setTcpError('Insufficient bankroll for Same Bet');
      return;
    }
    setTcpBets({ ante, pairPlus, sixCard, play: 0 });
    setTcpInputTexts({ ante: String(ante), pairPlus: String(pairPlus), sixCard: String(sixCard) });
    setTcpError('');
  };

  const evaluateTcpHandOutcome = ({ pCards, dCards, bets, isFold, isUnfairMode }) => {
    const pHand = evaluate3CardPokerHand(pCards);
    const dHand = evaluate3CardPokerHand(dCards);
    const dealerQualifies = isDealerQualifies3CP(dHand);

    const anteWager = bets.ante || 0;
    const pairPlusWager = bets.pairPlus || 0;
    const sixCardWager = bets.sixCard || 0;
    const playWager = bets.play || 0;
    const notes = [];

    // 1. Main Bets: Ante + Play + Ante Bonus
    let mainReturns = 0;
    let summaryText = '';
    const qualifyNote = dealerQualifies ? `Dealer: ${dHand.name}` : `Dealer: ${dHand.name} (No Qualify)`;

    if (anteWager > 0) {
      if (isFold) {
        notes.push(`Folded: Ante -${anteWager.toLocaleString()}`);
        summaryText = 'FOLDED';
      } else {
        // Ante Bonus (always paid when Play bet placed, regardless of dealer hand!)
        let anteBonusWin = 0;
        if (pHand.category === 5) anteBonusWin = anteWager * 5;
        else if (pHand.category === 4) anteBonusWin = anteWager * 4;
        else if (pHand.category === 3) anteBonusWin = anteWager * 1;

        if (!dealerQualifies) {
          mainReturns += anteWager * 2 + playWager;
          notes.push(`Ante: +${anteWager.toLocaleString()}`);
          notes.push('Play: Push');
          summaryText = 'WIN';
        } else if (pHand.score > dHand.score) {
          mainReturns += anteWager * 2 + playWager * 2;
          notes.push(`Ante & Play: +${(anteWager + playWager).toLocaleString()}`);
          summaryText = 'WIN';
        } else if (pHand.score === dHand.score) {
          mainReturns += anteWager + playWager;
          notes.push('Ante & Play: Push');
          summaryText = 'PUSH';
        } else {
          notes.push(`Ante & Play: -${(anteWager + playWager).toLocaleString()}`);
          summaryText = 'LOSS';
        }

        if (anteBonusWin > 0) {
          anteBonusWin = Math.round(anteBonusWin);
          mainReturns += anteBonusWin;
          notes.push(`Ante Bonus (${pHand.name}): +${anteBonusWin.toLocaleString()}`);
        }
      }
    } else {
      summaryText = 'SIDE BETS';
    }

    // 2. Pair Plus Side Bet (always evaluates on player's 3 cards even if folded or no Ante)
    let sideReturns = 0;
    if (pairPlusWager > 0) {
      const ppRes = evaluate3CardPairPlus(pCards, isUnfairMode);
      if (ppRes.win) {
        const winAmt = Math.round(pairPlusWager * ppRes.mult);
        sideReturns += pairPlusWager + winAmt;
        notes.push(`Pair Plus (${ppRes.name}): +${winAmt.toLocaleString()}`);
      } else {
        notes.push(`Pair Plus: -${pairPlusWager.toLocaleString()}`);
      }
    }

    // 3. 6-Card Bonus Side Bet (best 5-card poker hand from player 3 + dealer 3)
    if (sixCardWager > 0) {
      const sixRes = evaluate3CardSixCardBonus([...pCards, ...dCards], isUnfairMode);
      if (sixRes.win) {
        const winAmt = Math.round(sixCardWager * sixRes.mult);
        sideReturns += sixCardWager + winAmt;
        notes.push(`6-Card (${sixRes.name}): +${winAmt.toLocaleString()}`);
      } else {
        notes.push(`6-Card: -${sixCardWager.toLocaleString()}`);
      }
    }

    const mainInvested = anteWager + playWager;
    const sideInvested = pairPlusWager + sixCardWager;
    const totalInvested = mainInvested + sideInvested;
    const returns = Math.round(mainReturns + sideReturns);
    const mainNet = Math.round(mainReturns - mainInvested);
    const sideNet = Math.round(sideReturns - sideInvested);
    const netProfit = Math.round(returns - totalInvested);

    if (anteWager === 0) {
      summaryText = netProfit > 0 ? 'WIN' : netProfit < 0 ? 'LOSS' : 'PUSH';
    }

    return {
      pHand,
      dHand,
      dealerQualifies,
      returns,
      totalInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      qualifyNote,
      summaryText,
    };
  };

  const revealTcpDealerCardsSequentially = (dCardsRaw, onComplete) => {
    const clean = dCardsRaw.map((c) => ({ ...c, hidden: false }));
    setTcpDealerCards([{ ...clean[0], hidden: true }, { ...clean[1], hidden: true }, { ...clean[2], hidden: true }]);
    scheduleTcp(() => {
      setTcpDealerCards([clean[0], { ...clean[1], hidden: true }, { ...clean[2], hidden: true }]);
      scheduleTcp(() => {
        setTcpDealerCards([clean[0], clean[1], { ...clean[2], hidden: true }]);
        scheduleTcp(() => {
          setTcpDealerCards([clean[0], clean[1], clean[2]]);
          scheduleTcp(() => onComplete(clean), 280);
        }, 320);
      }, 320);
    }, 260);
  };

  const resolveTcpSoloShowdown = (pCards, dCardsRevealed, betsObj, isFold) => {
    const ev = evaluateTcpHandOutcome({
      pCards,
      dCards: dCardsRevealed,
      bets: betsObj,
      isFold,
      isUnfairMode: isUnfair,
    });
    const startBal = tcpStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'threecard',
    });
    setTcpResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      text: ev.summaryText,
      playerHandName: ev.pHand.name,
      dealerHandName: ev.dHand.name,
      qualifyNote: ev.qualifyNote,
      notes: ev.notes,
    });
    setTcpDealing(false);
    setTcpStage('showdown');
  };

  const finishTcpMpRound = (finalPlayersMap, dCardsRaw) => {
    setTcpDealing(true);
    revealTcpDealerCardsSequentially(dCardsRaw, (dRevealed) => {
      const dHand = evaluate3CardPokerHand(dRevealed);
      const dealerQualifies = isDealerQualifies3CP(dHand);

      const roundResultsList = activeBettors.map((p) => {
        const pData = finalPlayersMap[p.id];
        if (!pData) {
          return {
            playerId: p.id,
            playerName: p.name,
            totalBet: 0,
            totalPayout: 0,
            mainPlaced: 0,
            mainReturns: 0,
            mainNet: 0,
            sidePlaced: 0,
            sideReturns: 0,
            sideNet: 0,
            netProfit: 0,
            summaryText: '0',
          };
        }
        const ev = evaluateTcpHandOutcome({
          pCards: pData.cards,
          dCards: dRevealed,
          bets: pData.bets,
          isFold: !!pData.folded,
          isUnfairMode: isUnfair,
        });
        const mainPlaced = (pData.bets.ante || 0) + (pData.bets.play || 0);
        const sidePlaced = (pData.bets.pairPlus || 0) + (pData.bets.sixCard || 0);
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: ev.totalInvested,
          totalPayout: ev.returns,
          mainPlaced,
          mainReturns: ev.mainNet + mainPlaced,
          mainNet: ev.mainNet,
          sidePlaced,
          sideReturns: ev.sideNet + sidePlaced,
          sideNet: ev.sideNet,
          netProfit: ev.netProfit,
          summaryText: ev.summaryText,
        };
      });

      const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
      const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
      const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
      const playerBreakdownNotes = roundResultsList.map(
        (r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${r.netProfit.toLocaleString()}` : `-${Math.abs(r.netProfit).toLocaleString()}`})`
      );

      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === activeSessionId && s.mode === 'friends') {
            let dealerNetHouseChange = 0;
            const updatedPlayers = (s.players || []).map((p) => {
              const res = roundResultsList.find((r) => r.playerId === p.id);
              if (res) {
                const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
                dealerNetHouseChange -= res.netProfit;
                const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'threecard', res.mainNet || 0, res.sideNet || 0, 1),
                  chipHistory: [...pHist, newBal].slice(-200),
                  status: newBal <= 0 ? 'completed' : p.status || 'active',
                };
              }
              return p;
            });

            let finalPlayers = updatedPlayers;
            if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
              finalPlayers = updatedPlayers.map((p) => {
                if (p.name === s.assignedDealer) {
                  const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                  const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                  return {
                    ...p,
                    bankroll: newBal,
                    roundsPlayed: (p.roundsPlayed || 0) + 1,
                    biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                    biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                    peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                    gameStats: addGameStatDelta(p.gameStats, 'threecard', -tableMainNet, -tableSideNet, 1),
                    chipHistory: [...dHist, newBal].slice(-200),
                  };
                }
                return p;
              });
            }

            const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
            const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

            return {
              ...s,
              players: finalPlayers,
              roundsPlayed: (s.roundsPlayed || 0) + 1,
              gameStats: addGameStatDelta(s.gameStats, 'threecard', tableMainNet, tableSideNet, 1),
              chipHistory: [...sessHist, totalGroupChips].slice(-400),
              lastPlayed: Date.now(),
            };
          }
          return s;
        });
        persistCasinoSessions(updated, activeSessionId);
        return updated;
      });

      setTcpResultBanner({
        type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
        netProfit: tableNet,
        text: 'Table Showdown',
        playerHandName: '',
        dealerHandName: dHand.name,
        qualifyNote: `Dealer: ${dHand.name}${dealerQualifies ? '' : ' (No Qualify)'}`,
        notes: playerBreakdownNotes,
      });
      setTcpDealing(false);
      setTcpStage('showdown');
      scheduleTcp(() => {
        setMpRoundResults(roundResultsList);
        setMpStage('results');
      }, 1100);
    });
  };

  const advanceTcpMpTurn = (updatedMap) => {
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const restored = nextPlayer
        ? getRestorableTcpBets(tcpLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
        : { bets: { ante: 0, pairPlus: 0, sixCard: 0, play: 0 }, texts: { ante: '0', pairPlus: '0', sixCard: '0' } };
      setMpCurrentBetIndex(nextIdx);
      setTcpBets(restored.bets);
      setTcpInputTexts(restored.texts);
      setTcpPlayerCards([]);
      setTcpCardsRevealed(false);
      setTcpStage('betting');
      return;
    }
    setTcpPlayerCards([]);
    setTcpCardsRevealed(false);
    finishTcpMpRound(updatedMap, tcpDealerCardsRef.current);
  };

  const handleDealTcp = () => {
    if (tcpDealing || tcpStage !== 'betting') return;
    const lowChip = currentTcpTier.chips[0];
    const rawAnte = parseBetInput(tcpInputTexts.ante) || tcpBets.ante || 0;
    const rawPairPlus = parseBetInput(tcpInputTexts.pairPlus) || tcpBets.pairPlus || 0;
    const rawSixCard = parseBetInput(tcpInputTexts.sixCard) || tcpBets.sixCard || 0;

    const normAnte = rawAnte > 0
      ? adjustBetToConstraints(rawAnte, {
          minBet: currentTcpTier.minBet,
          maxBet: currentTcpTier.maxBet,
          step: lowChip,
          maxBankroll: Math.floor(bankroll / 2),
        })
      : 0;
    const normPairPlus = rawPairPlus > 0
      ? adjustBetToConstraints(rawPairPlus, {
          minBet: lowChip,
          maxBet: getTcpBetMax('pairPlus'),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normAnte * 2),
        })
      : 0;
    const normSixCard = rawSixCard > 0
      ? adjustBetToConstraints(rawSixCard, {
          minBet: lowChip,
          maxBet: getTcpBetMax('sixCard'),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normAnte * 2 - normPairPlus),
        })
      : 0;

    const effectiveBets = { ante: normAnte, pairPlus: normPairPlus, sixCard: normSixCard, play: 0 };
    if (normAnte !== tcpBets.ante || normPairPlus !== tcpBets.pairPlus || normSixCard !== tcpBets.sixCard) {
      setTcpBets(effectiveBets);
      setTcpInputTexts({ ante: String(normAnte), pairPlus: String(normPairPlus), sixCard: String(normSixCard) });
    }

    const totalInitial = normAnte + normPairPlus + normSixCard;
    if (totalInitial <= 0) {
      setTcpError('Place an Ante, Pair Plus, or 6-Card Bonus bet to deal.');
      return;
    }
    if (normAnte * 2 + normPairPlus + normSixCard > bankroll) {
      setTcpError('Bankroll must cover Ante (+ matching Play) and side bets.');
      return;
    }

    clearTcpTimeouts();
    setTcpDealing(true);
    setTcpResultBanner(null);
    setTcpError('');
    tcpStartBankrollRef.current = bankroll;

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setTcpLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ...effectiveBets } }));
      const isFirst = Object.keys(tcpMpPlayersRef.current).length === 0;
      if (isFirst) {
        tcpDealerCardsRef.current = [];
        tcpMpPlayersRef.current = {};
        tcpDeckRef.current = create1DeckShoe();
      }
      const roundDeck = tcpDeckRef.current.length >= 8 ? [...tcpDeckRef.current] : create1DeckShoe();
      const dCards = (!isFirst && tcpDealerCardsRef.current.length === 3)
        ? tcpDealerCardsRef.current
        : [
            { ...drawUniqueTcpCard(roundDeck), hidden: true },
            { ...drawUniqueTcpCard(roundDeck), hidden: true },
            { ...drawUniqueTcpCard(roundDeck), hidden: true },
          ];
      if (isFirst || tcpDealerCardsRef.current.length !== 3) {
        dCards.forEach((c) => { c.hidden = true; });
        tcpDealerCardsRef.current = dCards;
      }

      const p1 = drawUniqueTcpCard(roundDeck, dCards);
      const p2 = drawUniqueTcpCard(roundDeck, [...dCards, p1]);
      const p3 = drawUniqueTcpCard(roundDeck, [...dCards, p1, p2]);
      const entry = { bets: { ...effectiveBets }, cards: [p1, p2, p3], folded: false };
      const nextMap = { ...tcpMpPlayersRef.current, [pid]: entry };
      tcpMpPlayersRef.current = nextMap;
      tcpDeckRef.current = roundDeck;
      setTcpMpPlayers(nextMap);
      if (isFirst) setTcpDealerCards([]);
      setTcpPlayerCards([]);
      setTcpCardsRevealed(false);

      scheduleTcp(() => setTcpPlayerCards([{ ...p1, hidden: true }]), 150);
      if (isFirst) scheduleTcp(() => setTcpDealerCards([dCards[0]]), 280);
      scheduleTcp(() => setTcpPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]), 410);
      if (isFirst) scheduleTcp(() => setTcpDealerCards([dCards[0], dCards[1]]), 540);
      scheduleTcp(() => {
        setTcpPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }, { ...p3, hidden: true }]);
        if (isFirst) setTcpDealerCards(dCards);
        setTcpDealing(false);
        setTcpStage('decision');
      }, 670);
      return;
    }

    // SOLO DEAL
    setTcpLastBets({ ...effectiveBets });
    setTcpCardsRevealed(true);
    tcpDealerCardsRef.current = [];
    tcpMpPlayersRef.current = {};

    const deck = create1DeckShoe();
    const p1 = drawUniqueTcpCard(deck);
    const p2 = drawUniqueTcpCard(deck, [p1]);
    const p3 = drawUniqueTcpCard(deck, [p1, p2]);
    const d1 = { ...drawUniqueTcpCard(deck, [p1, p2, p3]), hidden: true };
    const d2 = { ...drawUniqueTcpCard(deck, [p1, p2, p3, d1]), hidden: true };
    const d3 = { ...drawUniqueTcpCard(deck, [p1, p2, p3, d1, d2]), hidden: true };
    tcpDealerCardsRef.current = [d1, d2, d3];
    tcpDeckRef.current = deck;

    setTcpPlayerCards([]);
    setTcpDealerCards([]);

    scheduleTcp(() => setTcpPlayerCards([p1]), 140);
    scheduleTcp(() => setTcpDealerCards([d1]), 260);
    scheduleTcp(() => setTcpPlayerCards([p1, p2]), 380);
    scheduleTcp(() => setTcpDealerCards([d1, d2]), 500);
    scheduleTcp(() => setTcpPlayerCards([p1, p2, p3]), 620);
    scheduleTcp(() => {
      setTcpDealerCards([d1, d2, d3]);
      if (effectiveBets.ante > 0) {
        setTcpDealing(false);
        setTcpStage('decision');
      } else {
        // Side-bets only: reveal dealer cards immediately for 6-Card Bonus & settle
        revealTcpDealerCardsSequentially([d1, d2, d3], (dRevealed) => {
          resolveTcpSoloShowdown([p1, p2, p3], dRevealed, effectiveBets, false);
        });
      }
    }, 740);
  };

  const handleShowTcpCards = () => {
    if (!isMultiplayer || tcpDealing) return;
    const pid = currentMpBettor?.id;
    const stored = pid && tcpMpPlayersRef.current[pid]?.cards ? tcpMpPlayersRef.current[pid].cards : tcpPlayerCards;
    setTcpPlayerCards(stored.map((c) => ({ ...c, hidden: false })));
    setTcpCardsRevealed(true);
  };

  const handleTcpPlay = () => {
    if (tcpDealing || tcpStage !== 'decision') return;
    if (isMultiplayer && !tcpCardsRevealed) return;
    const playWager = tcpBets.ante;
    if (playWager <= 0) return;
    if ((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) + playWager > bankroll) {
      setTcpError(`Insufficient bankroll for Play (${playWager.toLocaleString()})`);
      return;
    }
    setTcpError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...tcpMpPlayersRef.current,
        [pid]: {
          ...tcpMpPlayersRef.current[pid],
          bets: { ...tcpMpPlayersRef.current[pid].bets, play: playWager },
          folded: false,
        },
      };
      tcpMpPlayersRef.current = updatedMap;
      setTcpMpPlayers(updatedMap);
      setTcpBets((prev) => ({ ...prev, play: playWager }));
      advanceTcpMpTurn(updatedMap);
      return;
    }

    const updatedBets = { ...tcpBets, play: playWager };
    setTcpBets(updatedBets);
    setTcpDealing(true);
    revealTcpDealerCardsSequentially(tcpDealerCardsRef.current, (dRevealed) => {
      resolveTcpSoloShowdown(tcpPlayerCards, dRevealed, updatedBets, false);
    });
  };

  const handleTcpFold = () => {
    if (tcpDealing || tcpStage !== 'decision') return;
    if (isMultiplayer && !tcpCardsRevealed) return;
    setTcpError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...tcpMpPlayersRef.current,
        [pid]: {
          ...tcpMpPlayersRef.current[pid],
          bets: { ...tcpMpPlayersRef.current[pid].bets, play: 0 },
          folded: true,
        },
      };
      tcpMpPlayersRef.current = updatedMap;
      setTcpMpPlayers(updatedMap);
      advanceTcpMpTurn(updatedMap);
      return;
    }

    const updatedBets = { ...tcpBets, play: 0 };
    setTcpBets(updatedBets);
    setTcpDealing(true);
    revealTcpDealerCardsSequentially(tcpDealerCardsRef.current, (dRevealed) => {
      resolveTcpSoloShowdown(tcpPlayerCards, dRevealed, updatedBets, true);
    });
  };

  const handleTcpPassNext = () => {
    if (tcpDealing || tcpStage !== 'decision' || !isMultiplayer || !tcpCardsRevealed) return;
    advanceTcpMpTurn(tcpMpPlayersRef.current);
  };

  const handleNextTcpHand = () => {
    if (tcpDealing) return;
    clearTcpTimeouts();
    tcpDeckRef.current = [];
    tcpDealerCardsRef.current = [];
    tcpMpPlayersRef.current = {};
    setTcpStage('betting');
    setTcpResultBanner(null);
    setTcpPlayerCards([]);
    setTcpDealerCards([]);
    setTcpError('');
    const restored = getRestorableTcpBets(tcpLastBets, bankroll);
    setTcpBets(restored.bets);
    setTcpInputTexts(restored.texts);
  };

  // ==========================================
  // VIDEO POKER (JACKS OR BETTER) HANDLERS
  // ==========================================
  const handleSelectVpCoins = (coinCount) => {
    if (vpDealing || vpStage === 'hold') return;
    const c = Math.min(5, Math.max(1, Math.round(coinCount)));
    if (c * currentVpTier.coinValue > bankroll) {
      setVpError(`Insufficient bankroll for ${c} coin${c > 1 ? 's' : ''} (${(c * currentVpTier.coinValue).toLocaleString()})`);
      return;
    }
    setVpCoins(c);
    setVpError('');
  };

  const handleToggleVpHold = (idx) => {
    if (vpDealing || vpStage !== 'hold') return;
    setVpHeld((prev) => prev.map((val, i) => (i === idx ? !val : val)));
  };

  const handleClearVpHolds = () => {
    if (vpDealing || vpStage !== 'hold') return;
    setVpHeld([false, false, false, false, false]);
  };

  const handleDealVp = () => {
    if (vpDealing || vpStage === 'hold') return;
    const activeCoins = Math.min(5, Math.max(1, Math.round(vpCoins)));
    const wager = activeCoins * currentVpTier.coinValue;
    if (wager <= 0 || wager > bankroll) {
      setVpError(`Insufficient bankroll for ${activeCoins} coin${activeCoins > 1 ? 's' : ''} (${wager.toLocaleString()})`);
      return;
    }

    clearVpTimeouts();
    setVpError('');
    setVpResultBanner(null);
    setVpHeld([false, false, false, false, false]);
    setVpDealing(true);
    vpStartBankrollRef.current = bankroll;

    if (isMultiplayer && mpCurrentBetIndex === 0 && vpStage === 'betting') {
      vpMpResultsRef.current = [];
    }

    // Standard 52-card deck: deal 5 cards, remove them permanently from deck state so discards cannot reappear
    const fullDeck = create1DeckShoe();
    const dealt = fullDeck.slice(0, 5);
    const dealtKeys = new Set(dealt.map((c) => `${c.rank}-${c.suit}`));
    const remaining = fullDeck.slice(5).filter((c) => !dealtKeys.has(`${c.rank}-${c.suit}`));
    vpDealtKeysRef.current = dealtKeys;
    vpDeckRef.current = remaining;

    setVpHand([]);
    dealt.forEach((_, idx) => {
      scheduleVp(() => {
        setVpHand(dealt.slice(0, idx + 1));
        if (idx === 4) {
          setVpDealing(false);
          setVpStage('hold');
        }
      }, 95 * (idx + 1));
    });
  };

  const finishVpMpRound = (resultsList) => {
    const tableMainNet = Math.round(resultsList.reduce((s, r) => s + r.netProfit, 0));
    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = resultsList.find((r) => r.playerId === p.id);
            if (res) {
              const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
              dealerNetHouseChange -= res.netProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, 'videopoker', res.netProfit, 0, 1),
                chipHistory: [...pHist, newBal].slice(-200),
                status: newBal <= 0 ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'videopoker', -tableMainNet, 0, 1),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, 'videopoker', tableMainNet, 0, 1),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    setMpRoundResults(resultsList);
    setMpStage('results');
  };

  const handleDrawVp = () => {
    if (vpDealing || vpStage !== 'hold' || vpHand.length !== 5) return;
    clearVpTimeouts();
    setVpDealing(true);
    setVpError('');

    // Strictly draw from the remaining 47 cards, excluding all 5 originally dealt cards
    const dealtKeys = vpDealtKeysRef.current || new Set();
    const safePool = (vpDeckRef.current || []).filter((c) => !dealtKeys.has(`${c.rank}-${c.suit}`));
    let drawCursor = 0;
    const replacedIndices = [];
    const finalHand = vpHand.map((card, idx) => {
      if (vpHeld[idx]) return card;
      replacedIndices.push(idx);
      const nextCard = safePool[drawCursor];
      drawCursor += 1;
      return nextCard || card;
    });
    vpDeckRef.current = safePool.slice(drawCursor);

    const activeCoins = Math.min(5, Math.max(1, Math.round(vpCoins)));
    const wager = activeCoins * currentVpTier.coinValue;
    const handEval = evaluateVideoPokerHand(finalHand, isUnfair);
    const payoutCoins = getVpPayoutCoins(handEval.key, activeCoins, isUnfair);
    const totalReturn = Math.round(payoutCoins * currentVpTier.coinValue);
    const netProfit = Math.round(totalReturn - wager);

    const applySettlement = () => {
      setVpHand(finalHand);
      setVpDealing(false);
      setVpStage('settled');
      setVpResultBanner({
        handKey: handEval.key,
        handName: handEval.name,
        payoutCoins,
        totalReturn,
        wager,
        netProfit,
        winningCardIds: handEval.winningCardIds || [],
        type: netProfit > 0 ? 'win' : netProfit === 0 && payoutCoins > 0 ? 'push' : 'loss',
      });

      if (isMultiplayer && currentMpBettor) {
        const entry = {
          playerId: currentMpBettor.id,
          playerName: currentMpBettor.name,
          totalBet: wager,
          totalPayout: totalReturn,
          mainPlaced: wager,
          mainReturns: totalReturn,
          mainNet: netProfit,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit,
          summaryText: payoutCoins > 0 ? handEval.name : 'No Win',
        };
        const nextResults = [...vpMpResultsRef.current.filter((r) => r.playerId !== currentMpBettor.id), entry];
        vpMpResultsRef.current = nextResults;
      } else {
        const startBal = vpStartBankrollRef.current ?? bankroll;
        const newBal = Math.max(0, Math.round(startBal + netProfit));
        updateSessionStats(netProfit, newBal, {
          checkBust: true,
          incrementRound: true,
          mainNetDelta: netProfit,
          sideNetDelta: 0,
          gameKey: 'videopoker',
        });
      }
    };

    if (replacedIndices.length === 0) {
      applySettlement();
      return;
    }

    // Flip unheld slots face down, then deal replacement cards one at a time
    setVpHand(vpHand.map((c, idx) => (vpHeld[idx] ? c : { ...c, hidden: true })));
    const stepMs = 140;
    replacedIndices.forEach((slotIdx, stepOrder) => {
      scheduleVp(() => {
        setVpHand((prev) =>
          prev.map((c, idx) => (idx === slotIdx ? finalHand[slotIdx] : c))
        );
        if (stepOrder === replacedIndices.length - 1) {
          scheduleVp(applySettlement, 150);
        }
      }, 150 + stepOrder * stepMs);
    });
  };

  const handleAdvanceVpMp = () => {
    if (!isMultiplayer || vpDealing || vpStage !== 'settled') return;
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const nextBal = nextPlayer?.bankroll || 0;
      const maxAffordableCoins = Math.min(5, Math.max(1, Math.floor(nextBal / currentVpTier.coinValue)));
      setMpCurrentBetIndex(nextIdx);
      setVpCoins((prev) => Math.min(prev, maxAffordableCoins));
      setVpStage('betting');
      setVpHand([]);
      setVpHeld([false, false, false, false, false]);
      setVpResultBanner(null);
      setVpError('');
      return;
    }
    finishVpMpRound(vpMpResultsRef.current);
  };

  // ==========================================
  // FACE UP PAI GOW POKER HANDLERS
  // ==========================================
  const handleAddPgChip = (betType, chipVal) => {
    if (pgStage !== 'betting' || pgDealing) return;
    if (pgSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearPgBet(betType);
      return;
    }
    const lowChip = currentPgTier.chips[0];
    const maxBet = currentPgTier.maxBet;
    const otherTotal =
      (betType !== 'main' ? pgBets.main || 0 : 0) +
      (betType !== 'aceHigh' ? pgBets.aceHigh || 0 : 0) +
      (betType !== 'fortune' ? pgBets.fortune || 0 : 0);
    const maxBankrollForBet = Math.max(0, bankroll - otherTotal);
    const minForBet = betType === 'main' ? currentPgTier.minBet : lowChip;
    const current = pgBets[betType] || 0;
    const rawTarget =
      chipVal === 'max' || pgSelectedChip === 'max'
        ? Math.min(maxBet, maxBankrollForBet)
        : current + (Number(chipVal) || 0);
    const next = adjustBetToConstraints(rawTarget, {
      minBet: minForBet,
      maxBet,
      step: lowChip,
      maxBankroll: maxBankrollForBet,
    });
    if (next <= 0) return;
    setPgBets((prev) => ({ ...prev, [betType]: next }));
    setPgInputTexts((prev) => ({ ...prev, [betType]: String(next) }));
    setPgError('');
  };

  const handlePgInputChange = (betType, text) => {
    if (pgStage !== 'betting' || pgDealing) return;
    const rawVal = parseBetInput(text);
    const otherTotal =
      (betType !== 'main' ? pgBets.main || 0 : 0) +
      (betType !== 'aceHigh' ? pgBets.aceHigh || 0 : 0) +
      (betType !== 'fortune' ? pgBets.fortune || 0 : 0);
    const maxAllowed = Math.min(currentPgTier.maxBet, Math.max(0, bankroll - otherTotal));
    const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
    setPgBets((prev) => ({ ...prev, [betType]: val }));
    setPgInputTexts((prev) => ({ ...prev, [betType]: text }));
    setPgError('');
  };

  const handlePgInputBlur = (betType) => {
    if (pgStage !== 'betting' || pgDealing) return;
    const lowChip = currentPgTier.chips[0];
    const rawVal = parseBetInput(pgInputTexts[betType]);
    if (rawVal <= 0) {
      setPgBets((prev) => ({ ...prev, [betType]: 0 }));
      setPgInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      return;
    }
    const otherTotal =
      (betType !== 'main' ? pgBets.main || 0 : 0) +
      (betType !== 'aceHigh' ? pgBets.aceHigh || 0 : 0) +
      (betType !== 'fortune' ? pgBets.fortune || 0 : 0);
    const maxBankrollForBet = Math.max(0, bankroll - otherTotal);
    const adj = adjustBetToConstraints(rawVal, {
      minBet: betType === 'main' ? currentPgTier.minBet : lowChip,
      maxBet: currentPgTier.maxBet,
      step: lowChip,
      maxBankroll: maxBankrollForBet,
    });
    setPgBets((prev) => ({ ...prev, [betType]: adj }));
    setPgInputTexts((prev) => ({ ...prev, [betType]: String(adj) }));
  };

  const handleClearPgBet = (betType) => {
    if (pgStage !== 'betting' || pgDealing) return;
    setPgBets((prev) => ({ ...prev, [betType]: 0 }));
    setPgInputTexts((prev) => ({ ...prev, [betType]: '0' }));
    setPgError('');
  };

  const handleClearAllPgBets = () => {
    if (pgStage !== 'betting' || pgDealing) return;
    setPgBets({ main: 0, aceHigh: 0, fortune: 0 });
    setPgInputTexts({ main: '0', aceHigh: '0', fortune: '0' });
    setPgError('');
  };

  const handleRebetPg = () => {
    if (pgStage !== 'betting' || pgDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (pgLastBetsByPlayer[currentMpBettor.id] || pgLastBets)
      : pgLastBets;
    const main = Math.max(0, Math.round(prevPlayerBets?.main || 0));
    const aceHigh = Math.max(0, Math.round(prevPlayerBets?.aceHigh || 0));
    const fortune = Math.max(0, Math.round(prevPlayerBets?.fortune || 0));
    const needed = main + aceHigh + fortune;
    if (needed <= 0) return;
    if (needed > bankroll) {
      setPgError('Insufficient bankroll for Same Bet');
      return;
    }
    setPgBets({ main, aceHigh, fortune });
    setPgInputTexts({ main: String(main), aceHigh: String(aceHigh), fortune: String(fortune) });
    setPgError('');
  };

  const evaluatePgHandOutcome = ({ pCards, pHighCards, pLowCards, dCards, dHighCards, dLowCards, bets, isAutoPush, autoPushLabel = 'Ace-High' }) => {
    const mainWager = bets.main || 0;
    const aceHighWager = bets.aceHigh || 0;
    const fortuneWager = bets.fortune || 0;
    const notes = [];

    let mainReturns = 0;
    let summaryText = '';

    if (isAutoPush) {
      mainReturns = mainWager;
      summaryText = 'AUTO PUSH';
      notes.push(`Dealer ${autoPushLabel}: Main Bet Returned`);
    } else {
      const validSplit = isValidPaiGowSplit(pHighCards, pLowCards);
      if (!validSplit) {
        mainReturns = 0;
        summaryText = 'FOUL (LOSS)';
        notes.push(`Foul (Lo > Hi): Main -${mainWager.toLocaleString()}`);
      } else {
        const pHiEval = evaluatePaiGow5CardHand(pHighCards);
        const pLoEval = evaluatePaiGow2CardHand(pLowCards);
        const dHiEval = evaluatePaiGow5CardHand(dHighCards);
        const dLoEval = evaluatePaiGow2CardHand(dLowCards);

        // Exact ties ("Copy") go to the dealer
        const pHiWin = pHiEval.score > dHiEval.score;
        const pLoWin = pLoEval.score > dLoEval.score;

        if (pHiWin && pLoWin) {
          mainReturns = mainWager * 2;
          summaryText = 'WIN (2/2)';
          notes.push(`Main (1:1): +${mainWager.toLocaleString()}`);
        } else if (pHiWin || pLoWin) {
          mainReturns = mainWager;
          summaryText = 'PUSH (1/2)';
          notes.push(`Main: Push (${pHiWin ? 'Won Hi' : 'Won Lo'})`);
        } else {
          mainReturns = 0;
          summaryText = 'LOSS (0/2)';
          notes.push(`Main: -${mainWager.toLocaleString()}`);
        }
      }
    }

    let sideReturns = 0;
    if (aceHighWager > 0) {
      const ahRes = evaluatePaiGowAceHighSideBet(dCards, pCards, isUnfair);
      if (ahRes.win) {
        const winAmt = Math.round(aceHighWager * ahRes.mult);
        sideReturns += aceHighWager + winAmt;
        notes.push(`Ace-High (${ahRes.name}): +${winAmt.toLocaleString()}`);
      } else {
        notes.push(`Ace-High: -${aceHighWager.toLocaleString()}`);
      }
    }

    if (fortuneWager > 0) {
      const fbRes = evaluatePaiGow7CardFortuneBonus(pCards, isUnfair);
      if (fbRes.win) {
        const winAmt = Math.round(fortuneWager * fbRes.mult);
        sideReturns += fortuneWager + winAmt;
        notes.push(`Fortune (${fbRes.name}): +${winAmt.toLocaleString()}`);
      } else {
        notes.push(`Fortune: -${fortuneWager.toLocaleString()}`);
      }
    }

    const sideInvested = aceHighWager + fortuneWager;
    const totalInvested = mainWager + sideInvested;
    const returns = Math.round(mainReturns + sideReturns);
    const mainNet = Math.round(mainReturns - mainWager);
    const sideNet = Math.round(sideReturns - sideInvested);
    const netProfit = Math.round(returns - totalInvested);

    return {
      returns,
      totalInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      summaryText,
    };
  };

  const finishPgMpRound = (finalPlayersMap) => {
    const dCards = pgDealerCardsRef.current;
    const dHouseWay = computePaiGowHouseWay(dCards, isUnfair);
    const autoPushLabel = dHouseWay.autoPushRank === 13 ? 'King-High' : 'Ace-High';
    setPgDealerHigh(dHouseWay.highCards);
    setPgDealerLow(dHouseWay.lowCards);
    setPgDealerSplitShown(!dHouseWay.isAceHighAutoPush);

    const roundResultsList = activeBettors.map((p) => {
      const pData = finalPlayersMap[p.id];
      if (!pData) {
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: 0,
          totalPayout: 0,
          mainPlaced: 0,
          mainReturns: 0,
          mainNet: 0,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit: 0,
          summaryText: '0',
        };
      }
      const ev = evaluatePgHandOutcome({
        pCards: pData.cards,
        pHighCards: pData.highCards,
        pLowCards: pData.lowCards,
        dCards,
        dHighCards: dHouseWay.highCards,
        dLowCards: dHouseWay.lowCards,
        bets: pData.bets,
        isAutoPush: dHouseWay.isAceHighAutoPush,
        autoPushLabel,
      });
      const mainPlaced = pData.bets.main || 0;
      const sidePlaced = (pData.bets.aceHigh || 0) + (pData.bets.fortune || 0);
      return {
        playerId: p.id,
        playerName: p.name,
        totalBet: ev.totalInvested,
        totalPayout: ev.returns,
        mainPlaced,
        mainReturns: ev.mainNet + mainPlaced,
        mainNet: ev.mainNet,
        sidePlaced,
        sideReturns: ev.sideNet + sidePlaced,
        sideNet: ev.sideNet,
        netProfit: ev.netProfit,
        summaryText: ev.summaryText,
      };
    });

    const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
    const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
    const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
    const playerBreakdownNotes = roundResultsList.map(
      (r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${r.netProfit.toLocaleString()}` : `-${Math.abs(r.netProfit).toLocaleString()}`})`
    );

    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = roundResultsList.find((r) => r.playerId === p.id);
            if (res) {
              const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
              dealerNetHouseChange -= res.netProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, 'paigow', res.mainNet || 0, res.sideNet || 0, 1),
                chipHistory: [...pHist, newBal].slice(-200),
                status: newBal <= 0 ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'paigow', -tableMainNet, -tableSideNet, 1),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, 'paigow', tableMainNet, tableSideNet, 1),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    setPgResultBanner({
      type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
      netProfit: tableNet,
      text: dHouseWay.isAceHighAutoPush ? `AUTO PUSH (Dealer ${autoPushLabel})` : 'Table Showdown',
      notes: playerBreakdownNotes,
    });
    setPgDealing(false);
    setPgStage('showdown');
    schedulePg(() => {
      setMpRoundResults(roundResultsList);
      setMpStage('results');
    }, 1000);
  };

  const handleDealPaiGow = () => {
    if (pgDealing || pgStage !== 'betting') return;
    const lowChip = currentPgTier.chips[0];
    const rawMain = parseBetInput(pgInputTexts.main) || pgBets.main || 0;
    const rawAceHigh = parseBetInput(pgInputTexts.aceHigh) || pgBets.aceHigh || 0;
    const rawFortune = parseBetInput(pgInputTexts.fortune) || pgBets.fortune || 0;

    const normMain = rawMain > 0
      ? adjustBetToConstraints(rawMain, {
          minBet: currentPgTier.minBet,
          maxBet: currentPgTier.maxBet,
          step: lowChip,
          maxBankroll: bankroll,
        })
      : 0;
    const normAceHigh = rawAceHigh > 0
      ? adjustBetToConstraints(rawAceHigh, {
          minBet: lowChip,
          maxBet: currentPgTier.maxBet,
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normMain),
        })
      : 0;
    const normFortune = rawFortune > 0
      ? adjustBetToConstraints(rawFortune, {
          minBet: lowChip,
          maxBet: currentPgTier.maxBet,
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normMain - normAceHigh),
        })
      : 0;

    const effectiveBets = { main: normMain, aceHigh: normAceHigh, fortune: normFortune };
    if (normMain !== pgBets.main || normAceHigh !== pgBets.aceHigh || normFortune !== pgBets.fortune) {
      setPgBets(effectiveBets);
      setPgInputTexts({ main: String(normMain), aceHigh: String(normAceHigh), fortune: String(normFortune) });
    }

    if (normMain <= 0) {
      setPgError(`Place at least ${currentPgTier.minBet.toLocaleString()} on Main Bet to deal.`);
      return;
    }
    if (normMain + normAceHigh + normFortune > bankroll) {
      setPgError('Insufficient bankroll for total Pai Gow wagers.');
      return;
    }

    clearPgTimeouts();
    setPgDealing(true);
    setPgResultBanner(null);
    setPgError('');
    pgStartBankrollRef.current = bankroll;

    const draw7Cards = (deckArr, excludedIds = new Set()) => {
      if (deckArr.length < 7) {
        const fresh = createPaiGowDeck().filter((c) => !excludedIds.has(`${c.rank}-${c.suit}`));
        deckArr.splice(0, deckArr.length, ...fresh);
      }
      return deckArr.splice(0, 7);
    };

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setPgLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ...effectiveBets } }));
      const isFirst = Object.keys(pgMpPlayersRef.current).length === 0;
      if (isFirst) {
        pgDeckRef.current = createPaiGowDeck();
        pgDealerCardsRef.current = pgDeckRef.current.splice(0, 7);
        pgMpPlayersRef.current = {};
        setPgDealerSplitShown(false);
        setPgDealerAutoPush(false);
        setPgDealerHigh([]);
        setPgDealerLow([]);
      }
      const dCards = pgDealerCardsRef.current;
      const dKeySet = new Set(dCards.map((c) => `${c.rank}-${c.suit}`));
      const pCards = draw7Cards(pgDeckRef.current, dKeySet);
      const dHouseWay = computePaiGowHouseWay(dCards, isUnfair);

      setPgDealerCards(dCards);
      setPgDealerAutoPush(dHouseWay.isAceHighAutoPush);
      setPgPlayerCards(pCards);
      setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
      setPgCardsRevealed(false);

      const nextMap = {
        ...pgMpPlayersRef.current,
        [pid]: { bets: { ...effectiveBets }, cards: pCards, highCards: [], lowCards: [] },
      };
      pgMpPlayersRef.current = nextMap;
      setPgMpPlayers(nextMap);

      if (isFirst) {
        schedulePg(() => {
          if (!dHouseWay.isAceHighAutoPush) {
            setPgDealerHigh(dHouseWay.highCards);
            setPgDealerLow(dHouseWay.lowCards);
            setPgDealerSplitShown(true);
          }
          setPgDealing(false);
          setPgStage('setting');
        }, 650);
      } else {
        if (!dHouseWay.isAceHighAutoPush) {
          setPgDealerHigh(dHouseWay.highCards);
          setPgDealerLow(dHouseWay.lowCards);
          setPgDealerSplitShown(true);
        }
        setPgDealing(false);
        setPgStage('setting');
      }
      return;
    }

    setPgDealerSplitShown(false);
    setPgDealerAutoPush(false);
    setPgDealerHigh([]);
    setPgDealerLow([]);

    // SOLO DEAL
    setPgLastBets({ ...effectiveBets });
    setPgCardsRevealed(true);
    const deck = createPaiGowDeck();
    const dCards = deck.splice(0, 7);
    const pCards = deck.splice(0, 7);
    pgDeckRef.current = deck;
    pgDealerCardsRef.current = dCards;
    pgMpPlayersRef.current = {};

    const dHouseWay = computePaiGowHouseWay(dCards, isUnfair);
    const autoPushLabel = dHouseWay.autoPushRank === 13 ? 'King-High' : 'Ace-High';
    setPgDealerCards(dCards);
    setPgPlayerCards(pCards);
    setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
    setPgDealerAutoPush(dHouseWay.isAceHighAutoPush);

    if (dHouseWay.isAceHighAutoPush) {
      // Show all 7 dealer cards briefly, then trigger Automatic Push (side bets still resolve)
      schedulePg(() => {
        const ev = evaluatePgHandOutcome({
          pCards,
          pHighCards: pCards.slice(0, 5),
          pLowCards: pCards.slice(5, 7),
          dCards,
          dHighCards: dHouseWay.highCards,
          dLowCards: dHouseWay.lowCards,
          bets: effectiveBets,
          isAutoPush: true,
          autoPushLabel,
        });
        const startBal = pgStartBankrollRef.current ?? bankroll;
        const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
        updateSessionStats(ev.netProfit, newBal, {
          checkBust: true,
          incrementRound: true,
          mainNetDelta: ev.mainNet,
          sideNetDelta: ev.sideNet,
          gameKey: 'paigow',
        });
        setPgResultBanner({
          type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
          netProfit: ev.netProfit,
          text: `AUTOMATIC PUSH · Dealer ${autoPushLabel}`,
          notes: ev.notes,
        });
        setPgDealing(false);
        setPgStage('showdown');
      }, 750);
      return;
    }

    // First show all 7 dealer cards, then animate moving 2 cards into Dealer's Lo hand
    schedulePg(() => {
      setPgDealerHigh(dHouseWay.highCards);
      setPgDealerLow(dHouseWay.lowCards);
      setPgDealerSplitShown(true);
      setPgDealing(false);
      setPgStage('setting');
    }, 650);
  };

  const handleShowPgCards = () => {
    if (!isMultiplayer || pgDealing) return;
    setPgCardsRevealed(true);
  };

  const handleTogglePgCard = (idx) => {
    if (pgStage !== 'setting' || pgDealing || pgDealerAutoPush) return;
    if (isMultiplayer && !pgCardsRevealed) return;
    setPgCardLocations((prev) => {
      if (prev[idx] === 'lo') {
        return prev.map((loc, i) => (i === idx ? 'hi' : loc));
      }
      const loCount = prev.filter((loc) => loc === 'lo').length;
      if (loCount >= 2) return prev; // Already 2 cards in Lo: do nothing
      return prev.map((loc, i) => (i === idx ? 'lo' : loc));
    });
    setPgError('');
  };

  const handleApplyPgHouseWay = () => {
    if (pgStage !== 'setting' || pgDealing || pgDealerAutoPush || pgPlayerCards.length !== 7) return;
    if (isMultiplayer && !pgCardsRevealed) return;
    const hw = computePaiGowHouseWay(pgPlayerCards, isUnfair);
    const lowIds = new Set(hw.lowCards.map((c) => c.id));
    setPgCardLocations(pgPlayerCards.map((c) => (lowIds.has(c.id) ? 'lo' : 'hi')));
    setPgError('');
  };

  const handleSubmitPgHand = () => {
    if (pgStage !== 'setting' || pgDealing) return;
    if (isMultiplayer && !pgCardsRevealed) return;

    const pHighCards = pgPlayerCards.filter((_, i) => pgCardLocations[i] === 'hi');
    const pLowCards = pgPlayerCards.filter((_, i) => pgCardLocations[i] === 'lo');

    if (!pgDealerAutoPush && (pHighCards.length !== 5 || pLowCards.length !== 2)) {
      setPgError('Place exactly 5 cards in Hi (Back) and 2 cards in Lo (Front).');
      return;
    }

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...pgMpPlayersRef.current,
        [pid]: {
          ...pgMpPlayersRef.current[pid],
          highCards: pgDealerAutoPush ? pgPlayerCards.slice(0, 5) : pHighCards,
          lowCards: pgDealerAutoPush ? pgPlayerCards.slice(5, 7) : pLowCards,
        },
      };
      pgMpPlayersRef.current = updatedMap;
      setPgMpPlayers(updatedMap);

      if (mpCurrentBetIndex + 1 < activeBettors.length) {
        const nextIdx = mpCurrentBetIndex + 1;
        const nextPlayer = activeBettors[nextIdx];
        const restored = nextPlayer
          ? getRestorablePgBets(pgLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
          : { bets: { main: 0, aceHigh: 0, fortune: 0 }, texts: { main: '0', aceHigh: '0', fortune: '0' } };
        setMpCurrentBetIndex(nextIdx);
        setPgBets(restored.bets);
        setPgInputTexts(restored.texts);
        setPgPlayerCards([]);
        setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
        setPgCardsRevealed(false);
        setPgError('');
        setPgStage('betting');
        return;
      }
      setPgPlayerCards([]);
      setPgCardsRevealed(false);
      finishPgMpRound(updatedMap);
      return;
    }

    // SOLO SHOWDOWN
    const dCards = pgDealerCardsRef.current;
    const dHouseWay = computePaiGowHouseWay(dCards, isUnfair);
    const ev = evaluatePgHandOutcome({
      pCards: pgPlayerCards,
      pHighCards,
      pLowCards,
      dCards,
      dHighCards: dHouseWay.highCards,
      dLowCards: dHouseWay.lowCards,
      bets: pgBets,
      isAutoPush: false,
    });

    const startBal = pgStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'paigow',
    });

    setPgResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      text: ev.summaryText,
      notes: ev.notes,
    });
    setPgStage('showdown');
  };

  const handleNextPgHand = () => {
    if (pgDealing) return;
    clearPgTimeouts();
    pgDeckRef.current = [];
    pgDealerCardsRef.current = [];
    pgMpPlayersRef.current = {};
    setPgStage('betting');
    setPgResultBanner(null);
    setPgPlayerCards([]);
    setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
    setPgDealerCards([]);
    setPgDealerHigh([]);
    setPgDealerLow([]);
    setPgDealerSplitShown(false);
    setPgDealerAutoPush(false);
    setPgError('');
    const restored = getRestorablePgBets(pgLastBets, bankroll);
    setPgBets(restored.bets);
    setPgInputTexts(restored.texts);
  };

  // ==========================================
  // MISSISSIPPI STUD HANDLERS
  // ==========================================
  const getMsBetMax = (betType) => {
    if (betType === 'bonus3') return currentMsTier.maxBet;
    return currentMsTier.maxBet;
  };

  const handleAddMsChip = (betType, chipVal) => {
    if (msStage !== 'betting' || msDealing) return;
    const lowChip = currentMsTier.chips[0];
    const max = getMsBetMax(betType);

    if (chipVal === 'clear') {
      setMsBets((prev) => ({ ...prev, [betType]: 0 }));
      setMsInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      setMsError('');
      return;
    }

    if (betType === 'ante') {
      const availAfterBonus = Math.max(0, bankroll - (msBets.bonus3 || 0));
      if (chipVal === 'max') {
        const fourStreetMax = Math.floor(availAfterBonus / 4);
        const targetPool = fourStreetMax >= currentMsTier.minBet ? fourStreetMax : availAfterBonus;
        const maxAllowed = adjustBetToConstraints(Math.min(max, targetPool), {
          minBet: currentMsTier.minBet,
          maxBet: max,
          step: lowChip,
          maxBankroll: availAfterBonus,
        });
        if (maxAllowed <= 0) {
          setMsError(`Need at least ${currentMsTier.minBet.toLocaleString()} bankroll for Ante.`);
          return;
        }
        setMsBets((prev) => ({ ...prev, ante: maxAllowed }));
        setMsInputTexts((prev) => ({ ...prev, ante: String(maxAllowed) }));
      } else {
        const current = msBets.ante || 0;
        const rawNext = current === 0 ? Math.max(currentMsTier.minBet, chipVal) : current + chipVal;
        const next = adjustBetToConstraints(rawNext, {
          minBet: currentMsTier.minBet,
          maxBet: max,
          step: lowChip,
          maxBankroll: availAfterBonus,
        });
        if (next <= 0) {
          setMsError(`Need at least ${currentMsTier.minBet.toLocaleString()} bankroll for Ante.`);
          return;
        }
        setMsBets((prev) => ({ ...prev, ante: next }));
        setMsInputTexts((prev) => ({ ...prev, ante: String(next) }));
      }
    } else if (betType === 'bonus3') {
      const availAfterAnte = Math.max(0, bankroll - (msBets.ante || 0));
      const target = chipVal === 'max' ? Math.min(max, availAfterAnte) : (msBets.bonus3 || 0) + chipVal;
      const next = adjustBetToConstraints(target, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: availAfterAnte,
      });
      if (next <= 0) return;
      setMsBets((prev) => ({ ...prev, bonus3: next }));
      setMsInputTexts((prev) => ({ ...prev, bonus3: String(next) }));
    }
    setMsError('');
  };

  const handleMsInputChange = (betType, text) => {
    if (msStage !== 'betting' || msDealing) return;
    const rawVal = parseBetInput(text);
    const max = getMsBetMax(betType);
    if (betType === 'ante') {
      const maxAllowed = Math.min(max, Math.max(0, bankroll - (msBets.bonus3 || 0)));
      const val = Math.min(Math.max(0, rawVal), maxAllowed);
      setMsBets((prev) => ({ ...prev, ante: val }));
      setMsInputTexts((prev) => ({ ...prev, ante: text }));
    } else if (betType === 'bonus3') {
      const maxAllowed = Math.min(max, Math.max(0, bankroll - (msBets.ante || 0)));
      const val = Math.min(Math.max(0, rawVal), maxAllowed);
      setMsBets((prev) => ({ ...prev, bonus3: val }));
      setMsInputTexts((prev) => ({ ...prev, bonus3: text }));
    }
    setMsError('');
  };

  const handleMsInputBlur = (betType) => {
    if (msStage !== 'betting' || msDealing) return;
    const lowChip = currentMsTier.chips[0];
    const max = getMsBetMax(betType);
    const rawVal = parseBetInput(msInputTexts[betType]);
    if (rawVal <= 0) {
      setMsBets((prev) => ({ ...prev, [betType]: 0 }));
      setMsInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      return;
    }
    if (betType === 'ante') {
      const adj = adjustBetToConstraints(rawVal, {
        minBet: currentMsTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: Math.max(0, bankroll - (msBets.bonus3 || 0)),
      });
      setMsBets((prev) => ({ ...prev, ante: adj }));
      setMsInputTexts((prev) => ({ ...prev, ante: String(adj) }));
    } else if (betType === 'bonus3') {
      const adj = adjustBetToConstraints(rawVal, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: Math.max(0, bankroll - (msBets.ante || 0)),
      });
      setMsBets((prev) => ({ ...prev, bonus3: adj }));
      setMsInputTexts((prev) => ({ ...prev, bonus3: String(adj) }));
    }
  };

  const handleClearMsBet = (betType) => {
    if (msStage !== 'betting' || msDealing) return;
    setMsBets((prev) => ({ ...prev, [betType]: 0 }));
    setMsInputTexts((prev) => ({ ...prev, [betType]: '0' }));
    setMsError('');
  };

  const handleClearAllMsBets = () => {
    if (msStage !== 'betting' || msDealing) return;
    setMsBets({ ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 });
    setMsInputTexts({ ante: '0', bonus3: '0' });
    setMsError('');
  };

  const handleRebetMs = () => {
    if (msStage !== 'betting' || msDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (msLastBetsByPlayer[currentMpBettor.id] || msLastBets)
      : msLastBets;
    const ante = Math.max(0, Math.round(prevPlayerBets?.ante || 0));
    const bonus3 = Math.max(0, Math.round(prevPlayerBets?.bonus3 || 0));
    if (ante + bonus3 <= 0) return;
    if (ante + bonus3 > bankroll) {
      setMsError('Insufficient bankroll for Same Bet');
      return;
    }
    setMsBets({ ante, bonus3, street3: 0, street4: 0, street5: 0 });
    setMsInputTexts({ ante: String(ante), bonus3: String(bonus3) });
    setMsError('');
  };

  const evaluateMsHandOutcome = ({ pCards, commCards, bets, foldedStreet, isUnfairMode }) => {
    const anteWager = bets.ante || 0;
    const bonus3Wager = bets.bonus3 || 0;
    const street3Wager = bets.street3 || 0;
    const street4Wager = bets.street4 || 0;
    const street5Wager = bets.street5 || 0;
    const mainInvested = anteWager + street3Wager + street4Wager + street5Wager;
    const sideInvested = bonus3Wager;
    const notes = [];

    let mainReturns = 0;
    let handEval = /** @type {any} */ (null);
    let summaryText = '';

    if (foldedStreet) {
      notes.push(`Folded on ${foldedStreet}: Main -${mainInvested.toLocaleString()}`);
      summaryText = 'FOLDED';
    } else {
      handEval = evaluateMississippiStudHand([...pCards, ...commCards], isUnfairMode);
      if (handEval.win) {
        mainReturns = mainInvested * (1 + handEval.mult);
        const profit = mainInvested * handEval.mult;
        notes.push(`${handEval.handName} (${handEval.mult}:1): +${profit.toLocaleString()}`);
        summaryText = `WIN (${handEval.mult}:1)`;
      } else if (handEval.push) {
        mainReturns = mainInvested;
        notes.push(`${handEval.handName}: Push`);
        summaryText = 'PUSH';
      } else {
        mainReturns = 0;
        notes.push(`${handEval.handName}: -${mainInvested.toLocaleString()}`);
        summaryText = 'LOSS';
      }
    }

    let sideReturns = 0;
    let bonusEval = /** @type {any} */ (null);
    if (bonus3Wager > 0) {
      bonusEval = evaluateMsThreeCardBonus(commCards);
      if (bonusEval.win) {
        const winAmt = Math.round(bonus3Wager * bonusEval.mult);
        sideReturns = bonus3Wager + winAmt;
        notes.push(`3 Card Bonus (${bonusEval.name} ${bonusEval.mult}:1): +${winAmt.toLocaleString()}`);
      } else {
        notes.push(`3 Card Bonus (${bonusEval.name}): -${bonus3Wager.toLocaleString()}`);
      }
    }

    const totalInvested = mainInvested + sideInvested;
    const returns = Math.round(mainReturns + sideReturns);
    const mainNet = Math.round(mainReturns - mainInvested);
    const sideNet = Math.round(sideReturns - sideInvested);
    const netProfit = Math.round(returns - totalInvested);

    return {
      handEval,
      bonusEval,
      returns,
      totalInvested,
      mainInvested,
      sideInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      summaryText,
    };
  };

  const revealMsCommunityIndicesSequentially = (indices, onComplete) => {
    if (!indices || indices.length === 0) {
      onComplete(msCommunityCardsRef.current.map((c) => ({ ...c, hidden: false })));
      return;
    }
    setMsDealing(true);
    let stepIdx = 0;
    const revealNext = () => {
      const targetIdx = indices[stepIdx];
      const nextBoard = msCommunityCardsRef.current.map((c, idx) =>
        idx === targetIdx ? { ...c, hidden: false } : c
      );
      msCommunityCardsRef.current = nextBoard;
      setMsCommunityCards(nextBoard);
      stepIdx += 1;
      if (stepIdx < indices.length) {
        scheduleMs(revealNext, 340);
      } else {
        scheduleMs(() => onComplete(nextBoard), 260);
      }
    };
    scheduleMs(revealNext, 260);
  };

  const resolveMsSoloShowdown = (pCards, commCardsRevealed, betsObj, foldedStreet = /** @type {string | null} */ (null)) => {
    const ev = evaluateMsHandOutcome({
      pCards,
      commCards: commCardsRevealed,
      bets: betsObj,
      foldedStreet,
      isUnfairMode: isUnfair,
    });
    const startBal = msStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'mississippistud',
    });
    setMsResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      text: ev.summaryText,
      handName: ev.handEval?.handName || (foldedStreet ? `Folded (${foldedStreet})` : ''),
      bonusName: ev.bonusEval ? (ev.bonusEval.win ? `${ev.bonusEval.name} (${ev.bonusEval.mult}:1)` : ev.bonusEval.name) : '',
      notes: ev.notes,
    });
    setMsDealing(false);
    setMsStage('showdown');
  };

  const finishMsMpRound = (finalPlayersMap, commCardsRevealed) => {
    const roundResultsList = activeBettors.map((p) => {
      const pData = finalPlayersMap[p.id];
      if (!pData) {
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: 0,
          totalPayout: 0,
          mainPlaced: 0,
          mainReturns: 0,
          mainNet: 0,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit: 0,
          summaryText: '0',
        };
      }
      const ev = evaluateMsHandOutcome({
        pCards: pData.cards,
        commCards: commCardsRevealed,
        bets: pData.bets,
        foldedStreet: pData.foldedStreet || null,
        isUnfairMode: isUnfair,
      });
      return {
        playerId: p.id,
        playerName: p.name,
        totalBet: ev.totalInvested,
        totalPayout: ev.returns,
        mainPlaced: ev.mainInvested,
        mainReturns: ev.mainNet + ev.mainInvested,
        mainNet: ev.mainNet,
        sidePlaced: ev.sideInvested,
        sideReturns: ev.sideNet + ev.sideInvested,
        sideNet: ev.sideNet,
        netProfit: ev.netProfit,
        summaryText: ev.summaryText,
      };
    });

    const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
    const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
    const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
    const playerBreakdownNotes = roundResultsList.map(
      (r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${r.netProfit.toLocaleString()}` : `-${Math.abs(r.netProfit).toLocaleString()}`})`
    );

    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = roundResultsList.find((r) => r.playerId === p.id);
            if (res) {
              const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
              dealerNetHouseChange -= res.netProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, 'mississippistud', res.mainNet || 0, res.sideNet || 0, 1),
                chipHistory: [...pHist, newBal].slice(-200),
                status: newBal <= 0 ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'mississippistud', -tableMainNet, -tableSideNet, 1),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, 'mississippistud', tableMainNet, tableSideNet, 1),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    const bonusEval = evaluateMsThreeCardBonus(commCardsRevealed);
    setMsResultBanner({
      type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
      netProfit: tableNet,
      text: 'Table Showdown',
      bonusName: bonusEval.win ? `${bonusEval.name} (${bonusEval.mult}:1)` : bonusEval.name,
      notes: playerBreakdownNotes,
    });
    setMsDealing(false);
    setMsStage('showdown');
    scheduleMs(() => {
      setMpRoundResults(roundResultsList);
      setMpStage('results');
    }, 1000);
  };

  const advanceMsMpAfterStreet3 = (updatedPlayersMap) => {
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const restored = nextPlayer
        ? getRestorableMsBets(msLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
        : { bets: { ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 }, texts: { ante: '0', bonus3: '0' } };
      setMpCurrentBetIndex(nextIdx);
      setMsBets(restored.bets);
      setMsInputTexts(restored.texts);
      setMsPlayerCards([]);
      setMsCardsRevealed(false);
      setMsError('');
      setMsStage('betting');
      return;
    }

    setMpStage('action');
    setMsPlayerCards([]);
    setMsCardsRevealed(false);
    const street4Queue = activeBettors.filter((p) => !updatedPlayersMap[p.id]?.foldedStreet).map((p) => p.id);

    if (street4Queue.length === 0) {
      revealMsCommunityIndicesSequentially([0, 1, 2], (revealedBoard) => {
        finishMsMpRound(updatedPlayersMap, revealedBoard);
      });
      return;
    }

    revealMsCommunityIndicesSequentially([0], () => {
      const firstId = street4Queue[0];
      const firstData = updatedPlayersMap[firstId];
      setMsMpQueue(street4Queue);
      setMsMpQueueIdx(0);
      setMsBets({ ...firstData.bets });
      setMsInputTexts({
        ante: String(firstData.bets.ante || 0),
        bonus3: String(firstData.bets.bonus3 || 0),
      });
      setMsPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
      setMsCardsRevealed(false);
      setMsDealing(false);
      setMsStage('street4');
    });
  };

  const advanceMsMpAfterStreet4 = (updatedPlayersMap) => {
    if (msMpQueueIdx + 1 < msMpQueue.length) {
      const nextIdx = msMpQueueIdx + 1;
      const nextId = msMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setMsMpQueueIdx(nextIdx);
      setMsBets({ ...nextData.bets });
      setMsInputTexts({
        ante: String(nextData.bets.ante || 0),
        bonus3: String(nextData.bets.bonus3 || 0),
      });
      setMsPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setMsCardsRevealed(false);
      return;
    }

    setMsPlayerCards([]);
    setMsCardsRevealed(false);
    const street5Queue = activeBettors.filter((p) => !updatedPlayersMap[p.id]?.foldedStreet).map((p) => p.id);

    if (street5Queue.length === 0) {
      revealMsCommunityIndicesSequentially([1, 2], (revealedBoard) => {
        finishMsMpRound(updatedPlayersMap, revealedBoard);
      });
      return;
    }

    revealMsCommunityIndicesSequentially([1], () => {
      const firstId = street5Queue[0];
      const firstData = updatedPlayersMap[firstId];
      setMsMpQueue(street5Queue);
      setMsMpQueueIdx(0);
      setMsBets({ ...firstData.bets });
      setMsInputTexts({
        ante: String(firstData.bets.ante || 0),
        bonus3: String(firstData.bets.bonus3 || 0),
      });
      setMsPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
      setMsCardsRevealed(false);
      setMsDealing(false);
      setMsStage('street5');
    });
  };

  const advanceMsMpAfterStreet5 = (updatedPlayersMap) => {
    if (msMpQueueIdx + 1 < msMpQueue.length) {
      const nextIdx = msMpQueueIdx + 1;
      const nextId = msMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setMsMpQueueIdx(nextIdx);
      setMsBets({ ...nextData.bets });
      setMsInputTexts({
        ante: String(nextData.bets.ante || 0),
        bonus3: String(nextData.bets.bonus3 || 0),
      });
      setMsPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setMsCardsRevealed(false);
      return;
    }

    setMsPlayerCards([]);
    setMsCardsRevealed(false);
    revealMsCommunityIndicesSequentially([2], (revealedBoard) => {
      finishMsMpRound(updatedPlayersMap, revealedBoard);
    });
  };

  const handleDealMs = () => {
    if (msDealing || msStage !== 'betting') return;
    const lowChip = currentMsTier.chips[0];
    const rawAnte = parseBetInput(msInputTexts.ante) || msBets.ante || 0;
    const rawBonus3 = parseBetInput(msInputTexts.bonus3) || msBets.bonus3 || 0;

    const normAnte = rawAnte > 0
      ? adjustBetToConstraints(rawAnte, {
          minBet: currentMsTier.minBet,
          maxBet: currentMsTier.maxBet,
          step: lowChip,
          maxBankroll: bankroll,
        })
      : 0;
    const normBonus3 = rawBonus3 > 0
      ? adjustBetToConstraints(rawBonus3, {
          minBet: lowChip,
          maxBet: currentMsTier.maxBet,
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normAnte),
        })
      : 0;

    const effectiveBets = { ante: normAnte, bonus3: normBonus3, street3: 0, street4: 0, street5: 0 };
    if (normAnte !== msBets.ante || normBonus3 !== msBets.bonus3) {
      setMsBets(effectiveBets);
      setMsInputTexts({ ante: String(normAnte), bonus3: String(normBonus3) });
    }

    if (normAnte <= 0) {
      setMsError(`Place at least ${currentMsTier.minBet.toLocaleString()} on Ante to deal.`);
      return;
    }
    if (normAnte + normBonus3 > bankroll) {
      setMsError('Insufficient bankroll for Ante + 3 Card Bonus wagers.');
      return;
    }

    clearMsTimeouts();
    setMsDealing(true);
    setMsResultBanner(null);
    setMsError('');
    msStartBankrollRef.current = bankroll;

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setMsLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ante: normAnte, bonus3: normBonus3 } }));
      const isFirstMpPlayer = Object.keys(msMpPlayersRef.current).length === 0;
      if (isFirstMpPlayer) {
        msDeckRef.current = create1DeckShoe();
        msMpPlayersRef.current = {};
        const c1 = { ...drawUniqueMsCard(msDeckRef.current), hidden: true };
        const c2 = { ...drawUniqueMsCard(msDeckRef.current, [c1]), hidden: true };
        const c3 = { ...drawUniqueMsCard(msDeckRef.current, [c1, c2]), hidden: true };
        msCommunityCardsRef.current = [c1, c2, c3];
        setMsCommunityCards([]);
      }

      const roundDeck = msDeckRef.current.length >= 6 ? [...msDeckRef.current] : create1DeckShoe();
      const p1 = drawUniqueMsCard(roundDeck);
      const p2 = drawUniqueMsCard(roundDeck, [p1]);
      msDeckRef.current = roundDeck;

      const playerEntry = {
        bets: { ...effectiveBets },
        cards: [p1, p2],
        foldedStreet: null,
      };
      const nextMap = { ...msMpPlayersRef.current, [pid]: playerEntry };
      msMpPlayersRef.current = nextMap;
      setMsMpPlayers(nextMap);
      setMsPlayerCards([]);
      setMsCardsRevealed(false);

      if (isFirstMpPlayer) {
        const commHidden = msCommunityCardsRef.current;
        scheduleMs(() => setMsPlayerCards([{ ...p1, hidden: true }]), 160);
        scheduleMs(() => setMsCommunityCards([commHidden[0]]), 300);
        scheduleMs(() => setMsPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]), 440);
        scheduleMs(() => {
          setMsCommunityCards(commHidden);
          setMsDealing(false);
          setMsStage('street3');
        }, 620);
      } else {
        scheduleMs(() => setMsPlayerCards([{ ...p1, hidden: true }]), 160);
        scheduleMs(() => {
          setMsPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]);
          setMsDealing(false);
          setMsStage('street3');
        }, 360);
      }
      return;
    }

    // SOLO DEAL
    setMsLastBets({ ante: normAnte, bonus3: normBonus3 });
    setMsCardsRevealed(true);
    msMpPlayersRef.current = {};
    msCommunityCardsRef.current = [];

    const deck = create1DeckShoe();
    const p1 = drawUniqueMsCard(deck);
    const p2 = drawUniqueMsCard(deck, [p1]);
    const c1 = { ...drawUniqueMsCard(deck, [p1, p2]), hidden: true };
    const c2 = { ...drawUniqueMsCard(deck, [p1, p2, c1]), hidden: true };
    const c3 = { ...drawUniqueMsCard(deck, [p1, p2, c1, c2]), hidden: true };

    msDeckRef.current = deck;
    msCommunityCardsRef.current = [c1, c2, c3];
    setMsPlayerCards([]);
    setMsCommunityCards([]);

    scheduleMs(() => setMsPlayerCards([p1]), 160);
    scheduleMs(() => setMsCommunityCards([c1]), 300);
    scheduleMs(() => setMsPlayerCards([p1, p2]), 440);
    scheduleMs(() => {
      setMsCommunityCards([c1, c2, c3]);
      setMsDealing(false);
      setMsStage('street3');
    }, 620);
  };

  const handleShowMsCards = () => {
    if (!isMultiplayer || msDealing) return;
    const pid = currentMpBettor?.id;
    const playerCards = pid && msMpPlayersRef.current[pid]?.cards
      ? msMpPlayersRef.current[pid].cards
      : msPlayerCards.map((c) => ({ ...c, hidden: false }));
    setMsPlayerCards(playerCards.map((c) => ({ ...c, hidden: false })));
    setMsCardsRevealed(true);
  };

  const handleMsStreetBet = (multiplier) => {
    if (msDealing || !['street3', 'street4', 'street5'].includes(msStage)) return;
    if (isMultiplayer && !msCardsRevealed) return;
    const streetWager = (msBets.ante || 0) * multiplier;
    const committed = (msBets.ante || 0) + (msBets.bonus3 || 0) + (msBets.street3 || 0) + (msBets.street4 || 0) + (msBets.street5 || 0);
    if (committed + streetWager > bankroll) {
      setMsError(`Insufficient bankroll to bet ${multiplier}x (${streetWager.toLocaleString()}).`);
      return;
    }
    setMsError('');
    const nextBets = { ...msBets, [msStage]: streetWager };
    setMsBets(nextBets);

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...msMpPlayersRef.current,
        [pid]: {
          ...msMpPlayersRef.current[pid],
          bets: nextBets,
        },
      };
      msMpPlayersRef.current = updatedMap;
      setMsMpPlayers(updatedMap);
      if (msStage === 'street3') advanceMsMpAfterStreet3(updatedMap);
      else if (msStage === 'street4') advanceMsMpAfterStreet4(updatedMap);
      else advanceMsMpAfterStreet5(updatedMap);
      return;
    }

    // SOLO STREET PROGRESSION
    if (msStage === 'street3') {
      revealMsCommunityIndicesSequentially([0], () => {
        setMsDealing(false);
        setMsStage('street4');
      });
    } else if (msStage === 'street4') {
      revealMsCommunityIndicesSequentially([1], () => {
        setMsDealing(false);
        setMsStage('street5');
      });
    } else {
      revealMsCommunityIndicesSequentially([2], (revealedBoard) => {
        resolveMsSoloShowdown(msPlayerCards, revealedBoard, nextBets, null);
      });
    }
  };

  const handleMsFold = () => {
    if (msDealing || !['street3', 'street4', 'street5'].includes(msStage)) return;
    if (isMultiplayer && !msCardsRevealed) return;
    setMsError('');
    const streetLabel = msStage === 'street3' ? '3rd Street' : msStage === 'street4' ? '4th Street' : '5th Street';

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...msMpPlayersRef.current,
        [pid]: {
          ...msMpPlayersRef.current[pid],
          foldedStreet: streetLabel,
        },
      };
      msMpPlayersRef.current = updatedMap;
      setMsMpPlayers(updatedMap);
      if (msStage === 'street3') advanceMsMpAfterStreet3(updatedMap);
      else if (msStage === 'street4') advanceMsMpAfterStreet4(updatedMap);
      else advanceMsMpAfterStreet5(updatedMap);
      return;
    }

    const toReveal = msStage === 'street3' ? [0, 1, 2] : msStage === 'street4' ? [1, 2] : [2];
    revealMsCommunityIndicesSequentially(toReveal, (revealedBoard) => {
      resolveMsSoloShowdown(msPlayerCards, revealedBoard, msBets, streetLabel);
    });
  };

  const handleNextMsHand = () => {
    if (msDealing) return;
    clearMsTimeouts();
    msDeckRef.current = [];
    msCommunityCardsRef.current = [];
    msMpPlayersRef.current = {};
    setMsStage('betting');
    setMsResultBanner(null);
    setMsPlayerCards([]);
    setMsCommunityCards([]);
    setMsMpPlayers({});
    setMsMpQueue([]);
    setMsMpQueueIdx(0);
    setMsCardsRevealed(true);
    setMsError('');
    const restored = getRestorableMsBets(msLastBets, bankroll);
    setMsBets(restored.bets);
    setMsInputTexts(restored.texts);
  };


  const currentBjTier = BJ_TABLE_TIERS.find((t) => t.id === bjTierId) || BJ_TABLE_TIERS[0];
  const currentRouletteTier = ROULETTE_TABLE_TIERS.find((t) => t.id === rouletteTierId) || ROULETTE_TABLE_TIERS[0];
  const currentBaccaratTier = BACCARAT_TABLE_TIERS.find((t) => t.id === baccaratTierId) || BACCARAT_TABLE_TIERS[0];
  const currentSicboTier = SICBO_TABLE_TIERS.find((t) => t.id === sicboTierId) || SICBO_TABLE_TIERS[0];
  const currentKenoTier = KENO_TABLE_TIERS.find((t) => t.id === kenoTierId) || KENO_TABLE_TIERS[0];

  // ==========================================
  // SIC BO STATE & HANDLERS (3-DICE TABLE GAME)
  // ==========================================
  const [sicboBets, setSicboBets] = useState(/** @type {any[]} */ ([]));
  const [sicboLastBets, setSicboLastBets] = useState(/** @type {any[]} */ ([]));
  const [sicboSelectedChip, setSicboSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentSicboTier.chips[0]));
  const [sicboInputTexts, setSicboInputTexts] = useState(/** @type {Record<string, string>} */ ({}));
  const [sicboRolling, setSicboRolling] = useState(false);
  const [sicboDice, setSicboDice] = useState(/** @type {[number, number, number]} */ ([2, 4, 5]));
  const [sicboSettledDice, setSicboSettledDice] = useState(/** @type {[number, number, number] | null} */ (null));
  const [sicboHistory, setSicboHistory] = useState(/** @type {any[]} */ ([]));
  const [sicboResultBanner, setSicboResultBanner] = useState(/** @type {any} */ (null));
  const [mpPendingSicboResults, setMpPendingSicboResults] = useState(/** @type {any} */ (null));
  const [sicboError, setSicboError] = useState('');
  const sicboTimeoutsRef = useRef(/** @type {number[]} */ ([]));
  const sicboIntervalRef = useRef(/** @type {number | null} */ (null));

  const clearSicboTimeouts = () => {
    sicboTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    sicboTimeoutsRef.current = [];
    if (sicboIntervalRef.current !== null) {
      window.clearInterval(sicboIntervalRef.current);
      sicboIntervalRef.current = null;
    }
  };

  useEffect(() => {
    setSicboBets([]);
    setSicboLastBets([]);
    setSicboInputTexts({});
    setSicboSelectedChip(currentSicboTier.chips[0]);
    setSicboError('');
  }, [sicboTierId]);

  const getSicboBetKey = (type, nums) => `${type}:${Array.isArray(nums) ? nums.join('-') : ''}`;

  const syncSicboInputsFromBets = (bets) => {
    const nextMap = {};
    bets.forEach((b) => {
      nextMap[b.key] = String(b.wager || 0);
    });
    setSicboInputTexts(nextMap);
  };

  const handlePlaceSicboBet = (type, nums, label) => {
    if (sicboRolling) return;
    setSicboError('');
    const key = getSicboBetKey(type, nums);
    const betVal = sicboSelectedChip;

    if (betVal === 'clear') {
      setSicboBets((prev) => prev.filter((b) => b.key !== key));
      setSicboInputTexts((prev) => ({ ...prev, [key]: '0' }));
      return;
    }

    const maxBet = currentSicboTier.maxBet;
    const existingBet = sicboBets.find((b) => b.key === key);
    const currentWager = existingBet ? existingBet.wager : 0;
    const otherTotal = sicboBets.reduce((s, b) => s + b.wager, 0) - currentWager;
    const maxAvail = Math.max(0, bankroll - otherTotal);

    if (betVal === 'max') {
      const targetMax = adjustBetToConstraints(Math.min(maxBet, maxAvail), {
        minBet: currentSicboTier.chips[0],
        maxBet,
        step: currentSicboTier.chips[0],
        maxBankroll: maxAvail,
      });
      if (targetMax <= 0) {
        setSicboError('Insufficient bankroll for this bet.');
        return;
      }
      setSicboBets((prev) => {
        const idx = prev.findIndex((b) => b.key === key);
        if (idx >= 0) {
          return prev.map((b, i) => (i === idx ? { ...b, wager: targetMax } : b));
        }
        return [...prev, { key, type, nums, label, wager: targetMax }];
      });
      setSicboInputTexts((prev) => ({ ...prev, [key]: String(targetMax) }));
      return;
    }

    if (currentWager + betVal > maxBet) {
      setSicboError(`Max bet per spot at this tier is ${maxBet.toLocaleString()}.`);
      return;
    }

    const currentTotal = sicboBets.reduce((s, b) => s + b.wager, 0);
    if (currentTotal + betVal > bankroll) {
      setSicboError('Total wagers cannot exceed your bankroll.');
      return;
    }

    const nextWager = currentWager + betVal;
    setSicboBets((prev) => {
      const idx = prev.findIndex((b) => b.key === key);
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: nextWager } : b));
      }
      return [...prev, { key, type, nums, label, wager: nextWager }];
    });
    setSicboInputTexts((prev) => ({ ...prev, [key]: String(nextWager) }));
  };

  const handleDirectSicboBetChange = (bet, text) => {
    if (sicboRolling) return;
    setSicboError('');
    setSicboInputTexts((prev) => ({ ...prev, [bet.key]: text }));
    const parsed = parseBetInput(text);
    const otherTotal = sicboBets.reduce((s, b) => s + b.wager, 0) - bet.wager;
    const clamped = Math.min(currentSicboTier.maxBet, Math.max(0, Math.min(parsed, Math.max(0, bankroll - otherTotal))));
    setSicboBets((prev) => {
      const idx = prev.findIndex((b) => b.key === bet.key);
      if (clamped <= 0) {
        return idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: clamped } : b));
      }
      return [...prev, { ...bet, wager: clamped }];
    });
  };

  const handleDirectSicboBetBlur = (bet) => {
    if (sicboRolling) return;
    const existing = sicboBets.find((b) => b.key === bet.key);
    const raw = parseBetInput(sicboInputTexts[bet.key] ?? (existing ? existing.wager : 0));
    const otherTotal = sicboBets.reduce((s, b) => s + b.wager, 0) - (existing ? existing.wager : 0);
    const adjusted = adjustBetToConstraints(raw, {
      minBet: currentSicboTier.chips[0],
      maxBet: currentSicboTier.maxBet,
      step: currentSicboTier.chips[0],
      maxBankroll: Math.max(0, bankroll - otherTotal),
    });
    setSicboBets((prev) => {
      const idx = prev.findIndex((b) => b.key === bet.key);
      if (adjusted <= 0) {
        return idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: adjusted } : b));
      }
      return [...prev, { ...bet, wager: adjusted }];
    });
    setSicboInputTexts((prev) => ({ ...prev, [bet.key]: String(adjusted) }));
  };

  const normalizeSicboBetsBeforeRoll = () => {
    const step = currentSicboTier.chips[0];
    let rem = bankroll;
    const normalized = [];
    const nextTexts = {};
    sicboBets.forEach((b) => {
      const adjusted = adjustBetToConstraints(b.wager, {
        minBet: step,
        maxBet: currentSicboTier.maxBet,
        step,
        maxBankroll: rem,
      });
      if (adjusted > 0) {
        normalized.push({ ...b, wager: adjusted });
        nextTexts[b.key] = String(adjusted);
        rem = Math.max(0, rem - adjusted);
      }
    });
    setSicboBets(normalized);
    setSicboInputTexts(nextTexts);
    return normalized;
  };

  const handleClearSicboBets = () => {
    if (sicboRolling) return;
    setSicboError('');
    setSicboBets([]);
    setSicboInputTexts({});
  };

  const handleRebetSicbo = () => {
    if (sicboRolling) return;
    setSicboError('');
    const totalLast = sicboLastBets.reduce((s, b) => s + b.wager, 0);
    if (totalLast <= 0) return;
    if (totalLast > bankroll) {
      setSicboError('Insufficient bankroll for Same Bet.');
      return;
    }
    const cloned = JSON.parse(JSON.stringify(sicboLastBets));
    setSicboBets(cloned);
    syncSicboInputsFromBets(cloned);
  };

  const handleRollSicbo = () => {
    if (sicboRolling) return;
    setSicboError('');

    if (isMultiplayer) {
      if (mpStage === 'wager') {
        const normalizedBets = normalizeSicboBetsBeforeRoll();
        const totalWager = normalizedBets.reduce((s, b) => s + b.wager, 0);
        if (totalWager < currentSicboTier.minBet) {
          setSicboError(`Minimum total wager for this table tier is ${currentSicboTier.minBet.toLocaleString()}.`);
          return;
        }
        if (totalWager > bankroll) {
          setSicboError('Total wagers exceed bankroll.');
          return;
        }

        const currentBettor = currentMpBettor;
        setMpWagersPerPlayer((prev) => ({
          ...prev,
          [currentBettor.id]: [...normalizedBets],
        }));

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) =>
                p.id === currentBettor.id ? { ...p, bankroll: Math.round(p.bankroll - totalWager) } : p
              );
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (mpCurrentBetIndex < activeBettors.length - 1) {
          setMpCurrentBetIndex((prev) => prev + 1);
          setSicboBets([]);
          setSicboInputTexts({});
          return;
        }

        setMpStage('reveal');
        setSicboBets([]);
        setSicboInputTexts({});
        return;
      }

      if (mpStage === 'reveal') {
        clearSicboTimeouts();
        setSicboRolling(true);
        setSicboSettledDice(null);
        setSicboResultBanner(null);
        setMpPendingSicboResults(null);

        const finalDice = /** @type {[number, number, number]} */ ([
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1,
        ]);

        sicboIntervalRef.current = window.setInterval(() => {
          setSicboDice([
            Math.floor(Math.random() * 6) + 1,
            Math.floor(Math.random() * 6) + 1,
            Math.floor(Math.random() * 6) + 1,
          ]);
        }, 85);

        const tId = window.setTimeout(() => {
          if (sicboIntervalRef.current !== null) {
            window.clearInterval(sicboIntervalRef.current);
            sicboIntervalRef.current = null;
          }
          setSicboDice(finalDice);
          setSicboSettledDice(finalDice);
          setSicboRolling(false);
          const sum = finalDice[0] + finalDice[1] + finalDice[2];
          const isTriple = finalDice[0] === finalDice[1] && finalDice[1] === finalDice[2];
          setSicboHistory((prev) => [{ dice: finalDice, sum, isTriple }, ...prev].slice(0, 18));

          const roundResultsList = activeBettors.map((p) => {
            const pBets = mpWagersPerPlayer[p.id] || [];
            const playerWagerTotal = pBets.reduce((s, b) => s + b.wager, 0);
            let totalPayout = 0;
            pBets.forEach((b) => {
              totalPayout += evaluateSicBoBetOutcome(b, finalDice, isUnfair).payoutReturn;
            });
            const netWin = Math.round(totalPayout - playerWagerTotal);
            return {
              playerId: p.id,
              playerName: p.name,
              totalBet: playerWagerTotal,
              totalPayout,
              mainPlaced: playerWagerTotal,
              mainReturns: totalPayout,
              mainNet: netWin,
              sidePlaced: 0,
              sideReturns: 0,
              sideNet: 0,
              netProfit: netWin,
              summaryText: netWin > 0 ? `+${netWin.toLocaleString()}` : netWin < 0 ? `-${Math.abs(netWin).toLocaleString()}` : '0',
            };
          });

          const totalTableNet = roundResultsList.reduce((s, r) => s + r.netProfit, 0);
          const outcomeTag = isTriple ? `TRIPLE ${finalDice[0]}s!` : sum <= 10 ? 'SMALL' : 'BIG';
          setSicboResultBanner({
            type: totalTableNet > 0 ? 'win' : totalTableNet < 0 ? 'loss' : 'push',
            text: `Roll: ${finalDice.join('-')} (Total ${sum} · ${outcomeTag})`,
          });
          setMpPendingSicboResults(roundResultsList);
        }, 1050);
        sicboTimeoutsRef.current.push(tId);
        return;
      }
      return;
    }

    const normalizedBets = normalizeSicboBetsBeforeRoll();
    const totalWager = normalizedBets.reduce((s, b) => s + b.wager, 0);
    if (totalWager < currentSicboTier.minBet) {
      setSicboError(`Minimum total wager for this table tier is ${currentSicboTier.minBet.toLocaleString()}.`);
      return;
    }
    if (totalWager > bankroll) {
      setSicboError('Total wagers exceed bankroll.');
      return;
    }

    clearSicboTimeouts();
    setSicboRolling(true);
    setSicboSettledDice(null);
    setSicboResultBanner(null);
    setSicboLastBets(JSON.parse(JSON.stringify(normalizedBets)));

    const finalDice = /** @type {[number, number, number]} */ ([
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
    ]);

    sicboIntervalRef.current = window.setInterval(() => {
      setSicboDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 85);

    const tId = window.setTimeout(() => {
      if (sicboIntervalRef.current !== null) {
        window.clearInterval(sicboIntervalRef.current);
        sicboIntervalRef.current = null;
      }
      setSicboDice(finalDice);
      setSicboSettledDice(finalDice);
      setSicboRolling(false);

      const sum = finalDice[0] + finalDice[1] + finalDice[2];
      const isTriple = finalDice[0] === finalDice[1] && finalDice[1] === finalDice[2];
      setSicboHistory((prev) => [{ dice: finalDice, sum, isTriple }, ...prev].slice(0, 18));

      let totalPayout = 0;
      const winNotes = [];
      normalizedBets.forEach((b) => {
        const res = evaluateSicBoBetOutcome(b, finalDice, isUnfair);
        if (res.win) {
          totalPayout += res.payoutReturn;
          const profitAmt = Math.round(b.wager * res.mult);
          winNotes.push(`${b.label} (${res.mult}:1): +${profitAmt.toLocaleString()}`);
        }
      });

      const netWin = Math.round(totalPayout - totalWager);
      const newBal = Math.round(bankroll + netWin);
      updateSessionStats(netWin, newBal, {
        checkBust: true,
        incrementRound: true,
        mainNetDelta: netWin,
        sideNetDelta: 0,
        gameKey: 'sicbo',
      });

      const outcomeTag = isTriple ? `TRIPLE ${finalDice[0]}s (Big/Small/Odd/Even Lose)` : `${sum <= 10 ? 'Small' : 'Big'} · ${sum % 2 === 0 ? 'Even' : 'Odd'}`;
      if (netWin > 0) {
        setSicboResultBanner({
          type: 'win',
          text: `Rolled ${finalDice.join('-')} (Total ${sum} · ${outcomeTag}) — Won +${netWin.toLocaleString()}!`,
          notes: winNotes,
        });
      } else if (totalPayout > 0) {
        setSicboResultBanner({
          type: 'push',
          text: `Rolled ${finalDice.join('-')} (Total ${sum} · ${outcomeTag}) — Net ${netWin === 0 ? 'Even (0)' : `-${Math.abs(netWin).toLocaleString()}`}`,
          notes: winNotes,
        });
      } else {
        setSicboResultBanner({
          type: 'loss',
          text: `Rolled ${finalDice.join('-')} (Total ${sum} · ${outcomeTag}) — No Hits (-${totalWager.toLocaleString()})`,
          notes: [],
        });
      }
    }, 1050);
    sicboTimeoutsRef.current.push(tId);
  };

  // ==========================================
  // KENO STATE & HANDLERS (1–80 CASINO DRAW)
  // ==========================================
  const [kenoSelectedSpots, setKenoSelectedSpots] = useState(/** @type {number[]} */ ([]));
  const [kenoWager, setKenoWager] = useState(currentKenoTier.minBet);
  const [kenoWagerInput, setKenoWagerInput] = useState(String(currentKenoTier.minBet));
  const [kenoLastTicket, setKenoLastTicket] = useState(/** @type {{ spots: number[], wager: number } | null} */ (null));
  const [kenoDrawnNumbers, setKenoDrawnNumbers] = useState(/** @type {number[]} */ ([]));
  const [kenoRevealedCount, setKenoRevealedCount] = useState(0);
  const [kenoDrawing, setKenoDrawing] = useState(false);
  const [kenoResultBanner, setKenoResultBanner] = useState(/** @type {any} */ (null));
  const [kenoDrawHistory, setKenoDrawHistory] = useState(/** @type {any[]} */ ([]));
  const [kenoError, setKenoError] = useState('');
  const [mpPendingKenoResults, setMpPendingKenoResults] = useState(/** @type {any} */ (null));

  const [kenoRandomCountInput, setKenoRandomCountInput] = useState('10');
  const [kenoContinuousRandomize, setKenoContinuousRandomize] = useState(false);
  const [kenoAutoplayMode, setKenoAutoplayMode] = useState(/** @type {'none' | 'fixed' | 'endless'} */ ('none'));
  const [kenoAutoplayRemaining, setKenoAutoplayRemaining] = useState(0);
  const [kenoAutoplayTotal, setKenoAutoplayTotal] = useState(0);
  const [kenoAutoplaySummary, setKenoAutoplaySummary] = useState(/** @type {any} */ (null));

  const kenoTimeoutsRef = useRef(/** @type {number[]} */ ([]));
  const kenoIntervalRef = useRef(/** @type {number | null} */ (null));
  const kenoBankrollRef = useRef(bankroll);
  const kenoUnfairRef = useRef(isUnfair);
  const kenoIsActiveGameRef = useRef(activeGame === 'keno');
  const kenoAutoplayModeRef = useRef(/** @type {'none' | 'fixed' | 'endless'} */ ('none'));
  const kenoAutoplayRemainingRef = useRef(0);
  const kenoAutoplayNRef = useRef(10);
  const kenoAutoplayUseRandomRef = useRef(true);
  const kenoLockedSpotsRef = useRef(/** @type {number[]} */ ([]));
  const kenoLockedWagerRef = useRef(currentKenoTier.minBet);
  const kenoAutoplayStatsRef = useRef({
    rounds: 0,
    wagered: 0,
    returned: 0,
    netProfit: 0,
    bestCatch: 0,
    bestPayout: 0,
  });

  kenoBankrollRef.current = bankroll;
  kenoUnfairRef.current = isUnfair;
  kenoIsActiveGameRef.current = activeGame === 'keno';

  const clearKenoTimers = () => {
    kenoTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    kenoTimeoutsRef.current = [];
    if (kenoIntervalRef.current !== null) {
      window.clearInterval(kenoIntervalRef.current);
      kenoIntervalRef.current = null;
    }
  };

  useEffect(() => {
    clearKenoTimers();
    kenoAutoplayModeRef.current = 'none';
    setKenoAutoplayMode('none');
    setKenoAutoplayRemaining(0);
    setKenoAutoplayTotal(0);
    setKenoDrawing(false);
    const defaultW = bankroll >= currentKenoTier.minBet ? currentKenoTier.minBet : 0;
    setKenoWager(defaultW);
    setKenoWagerInput(String(defaultW));
    setKenoError('');
  }, [kenoTierId]);

  useEffect(() => {
    return () => clearKenoTimers();
  }, []);

  const getValidatedKenoN = (rawStr = kenoRandomCountInput) => {
    const parsed = parseInt(String(rawStr || '').replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(parsed)) return 5;
    return Math.min(10, Math.max(1, parsed));
  };

  const handleKenoRandomCountChange = (val) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    const digits = String(val || '').replace(/[^0-9]/g, '').slice(0, 2);
    if (digits === '') {
      setKenoRandomCountInput('');
      return;
    }
    const clamped = Math.min(10, Math.max(1, parseInt(digits, 10) || 1));
    setKenoRandomCountInput(String(clamped));
  };

  const handleKenoRandomCountBlur = () => {
    setKenoRandomCountInput(String(getValidatedKenoN(kenoRandomCountInput)));
  };

  const handleToggleKenoSpot = (num) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    setKenoAutoplaySummary(null);
    setKenoSelectedSpots((prev) => {
      if (prev.includes(num)) {
        return prev.filter((n) => n !== num);
      }
      if (prev.length >= 10) {
        setKenoError('Maximum 10 spots allowed per ticket.');
        return prev;
      }
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleQuickPickKeno = (count) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    setKenoAutoplaySummary(null);
    setKenoSelectedSpots(pickRandomKenoNumbers(count));
  };

  const handleClearKenoSpots = () => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    setKenoSelectedSpots([]);
    setKenoDrawnNumbers([]);
    setKenoRevealedCount(0);
    setKenoResultBanner(null);
  };

  const handleAddKenoChip = (chipVal) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    if (chipVal === 'clear') {
      setKenoWager(0);
      setKenoWagerInput('0');
      return;
    }
    if (chipVal === 'max') {
      const targetMax = adjustBetToConstraints(Math.min(currentKenoTier.maxBet, bankroll), {
        minBet: currentKenoTier.minBet,
        maxBet: currentKenoTier.maxBet,
        step: currentKenoTier.chips[0],
        maxBankroll: bankroll,
      });
      setKenoWager(targetMax);
      setKenoWagerInput(String(targetMax));
      return;
    }
    const next = Math.min(currentKenoTier.maxBet, Math.min(bankroll, kenoWager + chipVal));
    if (next === kenoWager && kenoWager + chipVal > currentKenoTier.maxBet) {
      setKenoError(`Maximum wager for ${currentKenoTier.name} is ${currentKenoTier.maxBet.toLocaleString()}.`);
      return;
    }
    if (next === kenoWager && kenoWager + chipVal > bankroll) {
      setKenoError('Wager cannot exceed your bankroll.');
      return;
    }
    setKenoWager(next);
    setKenoWagerInput(String(next));
  };

  const handleKenoWagerInputChange = (txt) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    setKenoWagerInput(txt);
    const parsed = parseBetInput(txt);
    const clamped = Math.min(currentKenoTier.maxBet, Math.max(0, Math.min(parsed, bankroll)));
    setKenoWager(clamped);
  };

  const handleKenoWagerInputBlur = () => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    const raw = parseBetInput(kenoWagerInput);
    const adjusted = raw <= 0
      ? 0
      : adjustBetToConstraints(raw, {
          minBet: currentKenoTier.minBet,
          maxBet: currentKenoTier.maxBet,
          step: currentKenoTier.chips[0],
          maxBankroll: bankroll,
        });
    setKenoWager(adjusted);
    setKenoWagerInput(String(adjusted));
  };

  const normalizeKenoWagerBeforePlay = () => {
    const raw = parseBetInput(kenoWagerInput);
    const adjusted = adjustBetToConstraints(raw, {
      minBet: currentKenoTier.minBet,
      maxBet: currentKenoTier.maxBet,
      step: currentKenoTier.chips[0],
      maxBankroll: bankroll,
    });
    setKenoWager(adjusted);
    setKenoWagerInput(String(adjusted));
    return adjusted;
  };

  const handleRebetKeno = () => {
    if (kenoDrawing || kenoAutoplayMode !== 'none' || !kenoLastTicket) return;
    setKenoError('');
    const targetWager = Math.min(currentKenoTier.maxBet, kenoLastTicket.wager);
    if (targetWager < currentKenoTier.minBet || targetWager > bankroll) {
      setKenoError('Insufficient bankroll for Same Bet.');
      return;
    }
    setKenoSelectedSpots([...kenoLastTicket.spots]);
    setKenoWager(targetWager);
    setKenoWagerInput(String(targetWager));
  };

  const runAnimatedKenoRound = (spots, wager, isAutoplayStep = false) => {
    clearKenoTimers();
    const sortedSpots = [...spots].sort((a, b) => a - b);
    const drawn20 = draw20KenoNumbers();

    setKenoSelectedSpots(sortedSpots);
    setKenoLastTicket({ spots: sortedSpots, wager });
    setKenoDrawnNumbers(drawn20);
    setKenoRevealedCount(0);
    setKenoDrawing(true);
    setKenoResultBanner(null);
    setKenoError('');

    let revealed = 0;
    const ballStepMs = isAutoplayStep ? 24 : 36;

    kenoIntervalRef.current = window.setInterval(() => {
      revealed += 1;
      setKenoRevealedCount(revealed);

      if (revealed >= 20) {
        if (kenoIntervalRef.current !== null) {
          window.clearInterval(kenoIntervalRef.current);
          kenoIntervalRef.current = null;
        }

        const spotSet = new Set(sortedSpots);
        const catches = drawn20.filter((n) => spotSet.has(n)).length;
        const outcome = evaluateKenoOutcome(sortedSpots.length, catches, wager, kenoUnfairRef.current);
        const liveBal = kenoBankrollRef.current;
        const newBal = Math.max(0, Math.round(liveBal + outcome.netProfit));
        kenoBankrollRef.current = newBal;

        setKenoDrawing(false);
        updateSessionStats(outcome.netProfit, newBal, {
          checkBust: true,
          incrementRound: true,
          mainNetDelta: outcome.netProfit,
          sideNetDelta: 0,
          gameKey: 'keno',
        });

        setKenoDrawHistory((prev) => [
          {
            spots: sortedSpots,
            drawn: drawn20,
            catches,
            mult: outcome.mult,
            wager,
            netProfit: outcome.netProfit,
          },
          ...prev,
        ].slice(0, 15));

        const bannerType = outcome.netProfit > 0 ? 'win' : outcome.payoutReturn > 0 ? 'push' : 'loss';
        const bannerText = outcome.isWin
          ? `${catches} of ${sortedSpots.length} Catches (${outcome.mult} for 1) — Returned ${outcome.payoutReturn.toLocaleString()} (${outcome.netProfit > 0 ? `+${outcome.netProfit.toLocaleString()}` : outcome.netProfit === 0 ? 'Push' : `-${Math.abs(outcome.netProfit).toLocaleString()}`})!`
          : `${catches} of ${sortedSpots.length} Catches — No Win (-${wager.toLocaleString()})`;

        setKenoResultBanner({
          type: bannerType,
          catches,
          spotsCount: sortedSpots.length,
          mult: outcome.mult,
          payoutReturn: outcome.payoutReturn,
          wager,
          netProfit: outcome.netProfit,
          text: bannerText,
        });

        const mode = kenoAutoplayModeRef.current;
        if (mode === 'fixed' || mode === 'endless') {
          const stats = kenoAutoplayStatsRef.current;
          stats.rounds += 1;
          stats.wagered += wager;
          stats.returned += outcome.payoutReturn;
          stats.netProfit += outcome.netProfit;
          stats.bestCatch = Math.max(stats.bestCatch, catches);
          stats.bestPayout = Math.max(stats.bestPayout, outcome.payoutReturn);

          if (mode === 'fixed') {
            kenoAutoplayRemainingRef.current = Math.max(0, kenoAutoplayRemainingRef.current - 1);
            setKenoAutoplayRemaining(kenoAutoplayRemainingRef.current);

            if (kenoAutoplayRemainingRef.current <= 0 || newBal < wager || !kenoIsActiveGameRef.current) {
              kenoAutoplayModeRef.current = 'none';
              setKenoAutoplayMode('none');
              setKenoAutoplaySummary({
                ...stats,
                stoppedReason: kenoAutoplayRemainingRef.current <= 0 ? 'Completed' : 'Stopped (Insufficient bankroll)',
              });
              return;
            }
          } else if (newBal < wager || !kenoIsActiveGameRef.current) {
            kenoAutoplayModeRef.current = 'none';
            setKenoAutoplayMode('none');
            setKenoAutoplaySummary({
              ...stats,
              stoppedReason: 'Stopped (Insufficient bankroll)',
            });
            return;
          }

          const nextDelayId = window.setTimeout(() => {
            if (kenoAutoplayModeRef.current === 'none' || !kenoIsActiveGameRef.current) return;
            const nextSpots = kenoAutoplayUseRandomRef.current
              ? pickRandomKenoNumbers(kenoAutoplayNRef.current)
              : [...kenoLockedSpotsRef.current];
            runAnimatedKenoRound(nextSpots, kenoLockedWagerRef.current, true);
          }, 260);
          kenoTimeoutsRef.current.push(nextDelayId);
        }
      }
    }, ballStepMs);
  };

  const handleStartKenoDraw = () => {
    if (kenoDrawing || kenoAutoplayModeRef.current !== 'none') return;
    setKenoError('');
    setKenoAutoplaySummary(null);

    if (isMultiplayer) {
      if (mpStage === 'wager') {
        if (kenoSelectedSpots.length < 1 || kenoSelectedSpots.length > 10) {
          setKenoError('Pick 1 to 10 spots on the board first.');
          return;
        }
        const wager = normalizeKenoWagerBeforePlay();
        if (wager < currentKenoTier.minBet) {
          setKenoError(`Minimum wager for ${currentKenoTier.name} is ${currentKenoTier.minBet.toLocaleString()}.`);
          return;
        }
        if (wager > bankroll) {
          setKenoError('Wager exceeds bankroll.');
          return;
        }

        const currentBettor = currentMpBettor;
        const ticket = { spots: [...kenoSelectedSpots].sort((a, b) => a - b), wager };
        setMpWagersPerPlayer((prev) => ({
          ...prev,
          [currentBettor.id]: ticket,
        }));

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) =>
                p.id === currentBettor.id ? { ...p, bankroll: Math.round(p.bankroll - wager) } : p
              );
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (mpCurrentBetIndex < activeBettors.length - 1) {
          setMpCurrentBetIndex((prev) => prev + 1);
          setKenoSelectedSpots([]);
          return;
        }

        setMpStage('reveal');
        setKenoSelectedSpots([]);
        return;
      }

      if (mpStage === 'reveal') {
        clearKenoTimers();
        setKenoDrawing(true);
        setKenoDrawnNumbers([]);
        setKenoRevealedCount(0);
        setKenoResultBanner(null);
        setMpPendingKenoResults(null);

        const drawn20 = draw20KenoNumbers();
        setKenoDrawnNumbers(drawn20);
        let revealed = 0;
        kenoIntervalRef.current = window.setInterval(() => {
          revealed += 1;
          setKenoRevealedCount(revealed);
          if (revealed >= 20) {
            if (kenoIntervalRef.current !== null) {
              window.clearInterval(kenoIntervalRef.current);
              kenoIntervalRef.current = null;
            }
            setKenoDrawing(false);
            const drawnSet = new Set(drawn20);
            const roundResultsList = activeBettors.map((p) => {
              const ticket = mpWagersPerPlayer[p.id];
              const pSpots = ticket?.spots || [];
              const pWager = ticket?.wager || 0;
              const catches = pSpots.filter((n) => drawnSet.has(n)).length;
              const outcome = evaluateKenoOutcome(pSpots.length, catches, pWager, isUnfair);
              return {
                playerId: p.id,
                playerName: p.name,
                totalBet: pWager,
                totalPayout: outcome.payoutReturn,
                mainPlaced: pWager,
                mainReturns: outcome.payoutReturn,
                mainNet: outcome.netProfit,
                sidePlaced: 0,
                sideReturns: 0,
                sideNet: 0,
                netProfit: outcome.netProfit,
                summaryText: `${catches}/${pSpots.length} Catches${outcome.mult > 0 ? ` (${outcome.mult}x)` : ''}`,
              };
            });
            const totalTableNet = roundResultsList.reduce((s, r) => s + r.netProfit, 0);
            setKenoResultBanner({
              type: totalTableNet > 0 ? 'win' : totalTableNet < 0 ? 'loss' : 'push',
              text: `20 Keno Numbers Drawn — Table Net: ${totalTableNet > 0 ? `+${totalTableNet.toLocaleString()}` : totalTableNet.toLocaleString()}`,
            });
            setMpPendingKenoResults(roundResultsList);
          }
        }, 36);
      }
      return;
    }

    if (kenoSelectedSpots.length < 1 || kenoSelectedSpots.length > 10) {
      setKenoError('Pick 1 to 10 spots on the board (or click Quick Pick 5 / 10).');
      return;
    }
    const wager = normalizeKenoWagerBeforePlay();
    if (wager < currentKenoTier.minBet) {
      setKenoError(`Minimum wager for ${currentKenoTier.name} is ${currentKenoTier.minBet.toLocaleString()}.`);
      return;
    }
    if (wager > bankroll) {
      setKenoError('Wager exceeds bankroll.');
      return;
    }
    runAnimatedKenoRound(kenoSelectedSpots, wager, false);
  };

  const handleStartFixedKenoAutoplay = (roundCount) => {
    if (isMultiplayer || kenoDrawing || kenoAutoplayModeRef.current !== 'none') return;
    setKenoError('');
    const wager = normalizeKenoWagerBeforePlay();
    if (wager < currentKenoTier.minBet) {
      setKenoError(`Minimum wager for ${currentKenoTier.name} is ${currentKenoTier.minBet.toLocaleString()}.`);
      return;
    }
    if (wager > bankroll) {
      setKenoError('Insufficient bankroll for wager.');
      return;
    }
    const nSpots = getValidatedKenoN(kenoRandomCountInput);
    setKenoRandomCountInput(String(nSpots));
    setKenoAutoplaySummary(null);

    kenoAutoplayModeRef.current = 'fixed';
    kenoAutoplayRemainingRef.current = roundCount;
    kenoAutoplayNRef.current = nSpots;
    kenoAutoplayUseRandomRef.current = true;
    kenoLockedWagerRef.current = wager;
    kenoAutoplayStatsRef.current = {
      rounds: 0,
      wagered: 0,
      returned: 0,
      netProfit: 0,
      bestCatch: 0,
      bestPayout: 0,
    };

    setKenoAutoplayMode('fixed');
    setKenoAutoplayRemaining(roundCount);
    setKenoAutoplayTotal(roundCount);

    const firstSpots = pickRandomKenoNumbers(nSpots);
    runAnimatedKenoRound(firstSpots, wager, true);
  };

  const handleToggleContinuousKenoAutoplay = () => {
    if (isMultiplayer) return;
    if (kenoAutoplayModeRef.current === 'endless') {
      kenoAutoplayModeRef.current = 'none';
      setKenoAutoplayMode('none');
      if (!kenoDrawing) {
        clearKenoTimers();
        if (kenoAutoplayStatsRef.current.rounds > 0) {
          setKenoAutoplaySummary({
            ...kenoAutoplayStatsRef.current,
            stoppedReason: 'Stopped by player',
          });
        }
      }
      return;
    }

    if (kenoDrawing || kenoAutoplayModeRef.current !== 'none') return;
    setKenoError('');
    const wager = normalizeKenoWagerBeforePlay();
    if (wager < currentKenoTier.minBet) {
      setKenoError(`Minimum wager for ${currentKenoTier.name} is ${currentKenoTier.minBet.toLocaleString()}.`);
      return;
    }
    if (wager > bankroll) {
      setKenoError('Insufficient bankroll for wager.');
      return;
    }

    const nSpots = getValidatedKenoN(kenoRandomCountInput);
    setKenoRandomCountInput(String(nSpots));
    const useRandomEachRound = kenoContinuousRandomize || kenoSelectedSpots.length === 0;
    const baseSpots = useRandomEachRound ? pickRandomKenoNumbers(nSpots) : [...kenoSelectedSpots].sort((a, b) => a - b);
    setKenoAutoplaySummary(null);

    kenoAutoplayModeRef.current = 'endless';
    kenoAutoplayRemainingRef.current = 0;
    kenoAutoplayNRef.current = nSpots;
    kenoAutoplayUseRandomRef.current = useRandomEachRound;
    kenoLockedSpotsRef.current = baseSpots;
    kenoLockedWagerRef.current = wager;
    kenoAutoplayStatsRef.current = {
      rounds: 0,
      wagered: 0,
      returned: 0,
      netProfit: 0,
      bestCatch: 0,
      bestPayout: 0,
    };

    setKenoAutoplayMode('endless');
    setKenoAutoplayRemaining(0);
    setKenoAutoplayTotal(0);

    runAnimatedKenoRound(baseSpots, wager, true);
  };

  const handleSkipKenoAutoplay = () => {
    if (kenoAutoplayModeRef.current !== 'fixed') return;
    clearKenoTimers();
    const remaining = kenoAutoplayRemainingRef.current;
    const wager = kenoLockedWagerRef.current;
    const nSpots = kenoAutoplayNRef.current;
    let runningBal = kenoBankrollRef.current;
    const batchRounds = [];
    const newHistEntries = [];
    let lastVisual = /** @type {any} */ (null);
    let stoppedReason = 'Completed (Skipped Animation)';

    for (let i = 0; i < remaining; i++) {
      if (runningBal < wager) {
        stoppedReason = 'Stopped early (Insufficient bankroll)';
        break;
      }
      const spots = pickRandomKenoNumbers(nSpots);
      const drawn20 = draw20KenoNumbers();
      const spotSet = new Set(spots);
      const catches = drawn20.filter((n) => spotSet.has(n)).length;
      const outcome = evaluateKenoOutcome(spots.length, catches, wager, kenoUnfairRef.current);
      runningBal = Math.max(0, Math.round(runningBal + outcome.netProfit));

      batchRounds.push({ netProfit: outcome.netProfit, newBankroll: runningBal });
      newHistEntries.push({
        spots,
        drawn: drawn20,
        catches,
        mult: outcome.mult,
        wager,
        netProfit: outcome.netProfit,
      });

      const stats = kenoAutoplayStatsRef.current;
      stats.rounds += 1;
      stats.wagered += wager;
      stats.returned += outcome.payoutReturn;
      stats.netProfit += outcome.netProfit;
      stats.bestCatch = Math.max(stats.bestCatch, catches);
      stats.bestPayout = Math.max(stats.bestPayout, outcome.payoutReturn);

      lastVisual = { spots, drawn20, catches, outcome };
    }

    kenoAutoplayModeRef.current = 'none';
    kenoAutoplayRemainingRef.current = 0;
    setKenoAutoplayMode('none');
    setKenoAutoplayRemaining(0);
    setKenoDrawing(false);

    if (batchRounds.length > 0 && lastVisual) {
      kenoBankrollRef.current = runningBal;
      recordBatchKenoRounds(batchRounds);
      setKenoDrawHistory((prev) => [...newHistEntries.slice().reverse(), ...prev].slice(0, 15));
      setKenoSelectedSpots(lastVisual.spots);
      setKenoDrawnNumbers(lastVisual.drawn20);
      setKenoRevealedCount(20);
      setKenoLastTicket({ spots: lastVisual.spots, wager });
      const bannerType = lastVisual.outcome.netProfit > 0 ? 'win' : lastVisual.outcome.payoutReturn > 0 ? 'push' : 'loss';
      setKenoResultBanner({
        type: bannerType,
        catches: lastVisual.catches,
        spotsCount: lastVisual.spots.length,
        mult: lastVisual.outcome.mult,
        payoutReturn: lastVisual.outcome.payoutReturn,
        wager,
        netProfit: lastVisual.outcome.netProfit,
        text: `Final Round: ${lastVisual.catches} of ${lastVisual.spots.length} Catches — ${lastVisual.outcome.netProfit >= 0 ? `+${lastVisual.outcome.netProfit.toLocaleString()}` : `-${Math.abs(lastVisual.outcome.netProfit).toLocaleString()}`}`,
      });
    }

    setKenoAutoplaySummary({
      ...kenoAutoplayStatsRef.current,
      stoppedReason,
    });
  };

  // ==========================================
  // BLACKJACK STATE & SHOE WITH CUT CARD
  // ==========================================
  const bjCutCardRef = useRef(getBjCutCard(isUnfair));
  const bjShoeRef = useRef(isUnfair ? create8DeckShoe() : create6DeckShoe());
  const [bjShoeCount, setBjShoeCount] = useState(bjShoeRef.current.length);
  const [activeSideBetTypes, setActiveSideBetTypes] = useState(() => ['pairs', 'twentyOne', 'buster']);
  const [bjSelectedChip, setBjSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentBjTier.chips[0]));

  const drawBjCard = (hidden = false) => {
    if (bjShoeRef.current.length <= bjCutCardRef.current) {
      bjShoeRef.current = isUnfair ? create8DeckShoe() : create6DeckShoe();
      bjCutCardRef.current = getBjCutCard(isUnfair);
    }
    const c = bjShoeRef.current.pop();
    setBjShoeCount(bjShoeRef.current.length);
    return { ...c, hidden };
  };

  const [wagers, setWagers] = useState([0, 0]);
  const [wagerInputTexts, setWagerInputTexts] = useState(['0', '0']);
  const [lastWagers, setLastWagers] = useState([0, 0]);

  const [sideWagers, setSideWagers] = useState([
    { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
  ]);
  const [bjSideInputTexts, setBjSideInputTexts] = useState([
    { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
  ]);
  const [lastSideWagers, setLastSideWagers] = useState([
    { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
  ]);

  const [gamePhase, setGamePhase] = useState('betting');
  const [dealerCards, setDealerCards] = useState(/** @type {any[]} */ ([]));
  const [dealError, setDealError] = useState('');

  useEffect(() => {
    if (gamePhase === 'betting') {
      bjShoeRef.current = isUnfair ? create8DeckShoe() : create6DeckShoe();
      bjCutCardRef.current = getBjCutCard(isUnfair);
      setBjShoeCount(bjShoeRef.current.length);
    }
  }, [isUnfair]);

  const [slots, setSlots] = useState(/** @type {any[]} */ ([
    { slotIndex: 0, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
    { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
  ]));

  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  const [activeHandIdx, setActiveHandIdx] = useState(0);
  const [resultBanner, setResultBanner] = useState(/** @type {any} */ (null));
  const [isActionPending, setIsActionPending] = useState(false);
  const roundStartBankrollRef = useRef(0);

  useEffect(() => {
    const shuffle = [...BJ_SIDE_BET_DEFINITIONS].sort(() => 0.5 - Math.random());
    const count = Math.random() > 0.5 ? 3 : 2;
    setActiveSideBetTypes(shuffle.slice(0, count).map((s) => s.id));

    setBjSelectedChip(currentBjTier.chips[0]);
    setWagers([0, 0]);
    setWagerInputTexts(['0', '0']);
    setSideWagers([
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setLastWagers([0, 0]);
    setLastSideWagers([
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setDealError('');
  }, [bjTierId]);

  // ==========================================
  // ROULETTE STATE
  // ==========================================
  const [rouletteBets, setRouletteBets] = useState(/** @type {any[]} */ ([]));
  const [lastRouletteBets, setLastRouletteBets] = useState(/** @type {any[]} */ ([]));
  const [rouletteSelectedChip, setRouletteSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentRouletteTier.chips[0]));
  const [rouletteInputTexts, setRouletteInputTexts] = useState(/** @type {Record<string, string>} */ ({}));
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [winningNumber, setWinningNumber] = useState(/** @type {string | number | null} */ (null));
  const [wheelAngle, setWheelAngle] = useState(0);
  const [rouletteResultBanner, setRouletteResultBanner] = useState(/** @type {any} */ (null));
  const [mpPendingRouletteResults, setMpPendingRouletteResults] = useState(/** @type {any} */ (null));
  const [rouletteHistory, setRouletteHistory] = useState(/** @type {any[]} */ ([]));
  const [rouletteError, setRouletteError] = useState('');

  useEffect(() => {
    setRouletteBets([]);
    setLastRouletteBets([]);
    setRouletteInputTexts({});
    setRouletteSelectedChip(currentRouletteTier.chips[0]);
    setRouletteError('');
  }, [rouletteTierId]);

  // ==========================================
  // BACCARAT STATE & 14-16 CARD CUT SHOE
  // ==========================================
  const baccaratShoeRef = useRef(create8DeckShoe());
  // Baccarat cut card threshold: strictly between 14 and 16 cards!
  const baccaratCutCardRef = useRef(Math.floor(Math.random() * (16 - 14 + 1)) + 14);
  const [baccaratShoeCount, setBaccaratShoeCount] = useState(baccaratShoeRef.current.length);
  const [baccaratSelectedChip, setBaccaratSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentBaccaratTier.chips[0]));

  const drawBaccaratCard = () => {
    if (baccaratShoeRef.current.length <= baccaratCutCardRef.current) {
      baccaratShoeRef.current = create8DeckShoe();
      baccaratCutCardRef.current = Math.floor(Math.random() * (16 - 14 + 1)) + 14;
    }
    const c = baccaratShoeRef.current.pop();
    setBaccaratShoeCount(baccaratShoeRef.current.length);
    return c;
  };

  const [baccaratOfferedSides, setBaccaratOfferedSides] = useState(['pairs', 'dragonBonus']);
  useEffect(() => {
    const all = ['pairs', 'dragonBonus', 'bigSmall'];
    const shuffled = [...all].sort(() => 0.5 - Math.random());
    setBaccaratOfferedSides(shuffled.slice(0, 2));

    setBaccaratSelectedChip(currentBaccaratTier.chips[0]);
    setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
    setBaccaratInputTexts({ player: '0', banker: '0', tie: '0', pair: '0', dragon: '0', bigSmall: '0' });
    setBaccaratPairSide({ choice: null, wager: 0 });
    setBaccaratDragonSide({ choice: null, wager: 0 });
    setBaccaratBigSmallSide({ choice: null, wager: 0 });
    setBaccaratSideResults({ pairs: null, dragon: null, bigSmall: null });
    setBaccaratError('');
  }, [baccaratTierId]);

  const [baccaratMainBets, setBaccaratMainBets] = useState({ player: 0, banker: 0, tie: 0 });
  const [baccaratLastMainBets, setBaccaratLastMainBets] = useState({ player: 0, banker: 0, tie: 0 });

  // Direct typed inputs with support for 'k' and 'm'
  const [baccaratInputTexts, setBaccaratInputTexts] = useState({
    player: '0',
    banker: '0',
    tie: '0',
    pair: '0',
    dragon: '0',
    bigSmall: '0',
  });

  // Side bets
  const [baccaratPairSide, setBaccaratPairSide] = useState(/** @type {{ choice: string | null, wager: number }} */ ({ choice: null, wager: 0 }));
  const [baccaratDragonSide, setBaccaratDragonSide] = useState(/** @type {{ choice: string | null, wager: number }} */ ({ choice: null, wager: 0 }));
  const [baccaratBigSmallSide, setBaccaratBigSmallSide] = useState(/** @type {{ choice: string | null, wager: number }} */ ({ choice: null, wager: 0 }));

  // Side bet individual profit/loss outcomes
  const [baccaratSideResults, setBaccaratSideResults] = useState(/** @type {{ pairs: any, dragon: any, bigSmall: any }} */ ({
    pairs: null,
    dragon: null,
    bigSmall: null,
  }));

  const [baccaratDealing, setBaccaratDealing] = useState(false);
  const [baccaratHandState, setBaccaratHandState] = useState(/** @type {any} */ (null));
  const [baccaratDealingStageText, setBaccaratDealingStageText] = useState('');
  const [baccaratResultBanner, setBaccaratResultBanner] = useState(/** @type {any} */ (null));
  const [baccaratRoadmap, setBaccaratRoadmap] = useState(/** @type {any[]} */ ([]));
  const [baccaratError, setBaccaratError] = useState('');

  // ==========================================
  // BLACKJACK HANDLERS
  // ==========================================
  const getBjSideSum = (sw) =>
    (sw?.pairs || 0) + (sw?.twentyOne || 0) + (sw?.sevens || 0) + (sw?.buster || 0) + (sw?.luckyLucky || 0);

  const handleWagerInputChange = (slotIdx, rawVal) => {
    if (gamePhase !== 'betting') return;
    const parsed = parseBetInput(rawVal);
    const sideSum = getBjSideSum(sideWagers[slotIdx]);
    const maxAllowed = Math.min(currentBjTier.maxBet, Math.max(0, bankroll - sideSum));
    const clamped = Math.min(maxAllowed, Math.max(0, parsed));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? rawVal : txt)));
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? clamped : w)));
    setDealError('');
  };

  const handleBjMainBlur = (slotIdx) => {
    if (gamePhase !== 'betting') return;
    const parsed = parseBetInput(wagerInputTexts[slotIdx]);
    const sideSum = getBjSideSum(sideWagers[slotIdx]);
    const adjusted = adjustBetToConstraints(parsed, {
      minBet: currentBjTier.minBet,
      maxBet: currentBjTier.maxBet,
      step: currentBjTier.chips[0],
      maxBankroll: Math.max(0, bankroll - sideSum),
    });
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? adjusted : w)));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? String(adjusted) : txt)));
    setDealError('');
  };

  const handleSideWagerChange = (slotIdx, type, val) => {
    if (gamePhase !== 'betting') return;
    const num = Math.max(0, parseBetInput(val));
    const otherSideSum = getBjSideSum(sideWagers[slotIdx]) - (sideWagers[slotIdx]?.[type] || 0);
    const maxAllowed = Math.min(currentBjTier.maxBet, Math.max(0, bankroll - (wagers[slotIdx] || 0) - otherSideSum));
    const clamped = Math.min(maxAllowed, num);
    setSideWagers((prev) =>
      prev.map((sw, i) => (i === slotIdx ? { ...sw, [type]: clamped } : sw))
    );
    setBjSideInputTexts((prev) =>
      prev.map((st, i) => (i === slotIdx ? { ...st, [type]: val } : st))
    );
    setDealError('');
  };

  const handleBjSideBlur = (slotIdx, type) => {
    if (gamePhase !== 'betting') return;
    const parsed = parseBetInput(bjSideInputTexts[slotIdx]?.[type]);
    const otherSideSum = getBjSideSum(sideWagers[slotIdx]) - (sideWagers[slotIdx]?.[type] || 0);
    const adjusted = adjustBetToConstraints(parsed, {
      minBet: currentBjTier.chips[0],
      maxBet: currentBjTier.maxBet,
      step: currentBjTier.chips[0],
      maxBankroll: Math.max(0, bankroll - (wagers[slotIdx] || 0) - otherSideSum),
    });
    setSideWagers((prev) =>
      prev.map((sw, i) => (i === slotIdx ? { ...sw, [type]: adjusted } : sw))
    );
    setBjSideInputTexts((prev) =>
      prev.map((st, i) => (i === slotIdx ? { ...st, [type]: String(adjusted) } : st))
    );
    setDealError('');
  };

  const handleClickBjMainSpot = (slotIdx) => {
    if (gamePhase !== 'betting') return;
    if (bjSelectedChip === 'clear') {
      setWagers((prev) => prev.map((w, i) => (i === slotIdx ? 0 : w)));
      setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? '0' : txt)));
      setDealError('');
      return;
    }
    if (bjSelectedChip === 'max') {
      handleMaxSlotWager(slotIdx);
      return;
    }
    handleAddChipToSlot(slotIdx, bjSelectedChip);
  };

  const handleClickBjSideSpot = (slotIdx, type) => {
    if (gamePhase !== 'betting') return;
    const sw0 = sideWagers[slotIdx] || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    const otherSideSum = getBjSideSum(sw0) - (sw0[type] || 0);
    const maxAvail = Math.max(0, bankroll - (wagers[slotIdx] || 0) - otherSideSum);

    let nextVal = sw0[type] || 0;
    if (bjSelectedChip === 'clear') {
      nextVal = 0;
    } else if (bjSelectedChip === 'max') {
      nextVal = adjustBetToConstraints(Math.min(currentBjTier.maxBet, maxAvail), {
        minBet: currentBjTier.chips[0],
        maxBet: currentBjTier.maxBet,
        step: currentBjTier.chips[0],
        maxBankroll: maxAvail,
      });
    } else {
      nextVal = adjustBetToConstraints((sw0[type] || 0) + bjSelectedChip, {
        minBet: currentBjTier.chips[0],
        maxBet: currentBjTier.maxBet,
        step: currentBjTier.chips[0],
        maxBankroll: maxAvail,
      });
    }

    setSideWagers((prev) =>
      prev.map((sw, i) => (i === slotIdx ? { ...sw, [type]: nextVal } : sw))
    );
    setBjSideInputTexts((prev) =>
      prev.map((st, i) => (i === slotIdx ? { ...st, [type]: String(nextVal) } : st))
    );
    setDealError('');
  };

  // Switch active game cleanly, refunding any partial bets if in multiplayer and resetting table state
  const handleSelectGame = (gameName) => {
    setShowTableGamesMenu(false);
    setShowOtherGamesMenu(false);
    if (activeGame === gameName) {
      setShowGameSelector(false);
      return;
    }

    if (isMultiplayer) {
      // Refund any pending wagers that were deducted from player bankrolls
      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === activeSessionId) {
            const updatedPlayers = (s.players || []).map((p) => {
              let refundAmount = 0;
              const wData = mpWagersPerPlayer[p.id];
              if (wData) {
                if (typeof wData.totalBet === 'number') {
                  refundAmount += wData.totalBet;
                } else if (typeof wData.totalAllBets === 'number') {
                  refundAmount += wData.totalAllBets;
                } else if (Array.isArray(wData)) {
                  refundAmount += wData.reduce((sum, b) => sum + (b.wager || 0), 0);
                }
              }
              if (refundAmount > 0) {
                return { ...p, bankroll: p.bankroll + refundAmount };
              }
              return p;
            });
            return { ...s, players: updatedPlayers };
          }
          return s;
        });
        persistCasinoSessions(updated, activeSessionId);
        return updated;
      });

      setMpWagersPerPlayer({});
      setMpPlayerHands({});
      setMpCurrentBetIndex(0);
      setMpCurrentActionIndex(0);
      setMpStage('wager');
      setMpRoundResults([]);
      setMpRoundSummaryHeader('');
    }

    // Reset table states for all games so new game starts completely from the beginning
    setWagers([0, 0]);
    setWagerInputTexts(['0', '0']);
    setSideWagers([
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setSlots([
      { slotIndex: 0, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
      { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
    ]);
    setDealerCards([]);
    setGamePhase('betting');
    setResultBanner(null);
    setDealError('');

    clearUthTimeouts();
    clearTcpTimeouts();
    setRouletteBets([]);
    setRouletteInputTexts({});
    setWinningNumber(null);
    setRouletteResultBanner(null);
    setRouletteSpinning(false);
    setRouletteError('');

    setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
    setBaccaratInputTexts({ player: '0', banker: '0', tie: '0', pair: '0', dragon: '0', bigSmall: '0' });
    setBaccaratPairSide({ choice: null, wager: 0 });
    setBaccaratDragonSide({ choice: null, wager: 0 });
    setBaccaratBigSmallSide({ choice: null, wager: 0 });
    setBaccaratHandState(null);
    setBaccaratResultBanner(null);
    setBaccaratSideResults({ pairs: null, dragon: null, bigSmall: null });
    setBaccaratDealing(false);
    setBaccaratError('');

    setCrapsBets({});
    setCrapsInputTexts({});
    setCrapsResultBanner(null);
    setCrapsRolling(false);
    setCrapsError('');
    setMpCrapsBettingMode('select_player');
    setMpCrapsEditingPlayerId(null);

    uthDeckRef.current = [];
    uthDealerCardsRef.current = [];
    uthCommunityCardsRef.current = [];
    uthMpPlayersRef.current = {};
    setUthDeck([]);
    setUthBets({ ante: 0, blind: 0, trips: 0, play: 0 });
    setUthInputTexts({ ante: '0', blind: '0', trips: '0' });
    setUthStage('betting');
    setUthPlayerCards([]);
    setUthDealerCards([]);
    setUthCommunityCards([]);
    setUthPlayerHandEval(null);
    setUthDealerHandEval(null);
    setUthDealerQualifies(false);
    setUthMpPlayers({});
    setUthMpQueue([]);
    setUthMpQueueIdx(0);
    setUthCardsRevealed(true);
    setUthResultBanner(null);
    setUthError('');
    setUthDealing(false);

    tcpDeckRef.current = [];
    tcpDealerCardsRef.current = [];
    tcpMpPlayersRef.current = {};
    setTcpBets({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
    setTcpInputTexts({ ante: '0', pairPlus: '0', sixCard: '0' });
    setTcpStage('betting');
    setTcpPlayerCards([]);
    setTcpDealerCards([]);
    setTcpMpPlayers({});
    setTcpCardsRevealed(true);
    setTcpResultBanner(null);
    setTcpError('');
    setTcpDealing(false);

    clearVpTimeouts();
    vpDeckRef.current = [];
    vpDealtKeysRef.current = new Set();
    vpMpResultsRef.current = [];
    setVpStage('betting');
    setVpHand([]);
    setVpHeld([false, false, false, false, false]);
    setVpResultBanner(null);
    setVpError('');
    setVpDealing(false);

    clearPgTimeouts();
    pgDeckRef.current = [];
    pgDealerCardsRef.current = [];
    pgMpPlayersRef.current = {};
    setPgBets({ main: 0, aceHigh: 0, fortune: 0 });
    setPgInputTexts({ main: '0', aceHigh: '0', fortune: '0' });
    setPgStage('betting');
    setPgPlayerCards([]);
    setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
    setPgDealerCards([]);
    setPgDealerHigh([]);
    setPgDealerLow([]);
    setPgDealerSplitShown(false);
    setPgDealerAutoPush(false);
    setPgMpPlayers({});
    setPgCardsRevealed(true);
    setPgResultBanner(null);
    setPgError('');
    setPgDealing(false);

    clearMsTimeouts();
    msDeckRef.current = [];
    msCommunityCardsRef.current = [];
    msMpPlayersRef.current = {};
    setMsBets({ ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 });
    setMsInputTexts({ ante: '0', bonus3: '0' });
    setMsStage('betting');
    setMsPlayerCards([]);
    setMsCommunityCards([]);
    setMsMpPlayers({});
    setMsMpQueue([]);
    setMsMpQueueIdx(0);
    setMsCardsRevealed(true);
    setMsResultBanner(null);
    setMsError('');
    setMsDealing(false);

    clearSicboTimeouts();
    setSicboBets([]);
    setSicboInputTexts({});
    setSicboRolling(false);
    setSicboSettledDice(null);
    setSicboResultBanner(null);
    setMpPendingSicboResults(null);
    setSicboError('');

    clearKenoTimers();
    kenoAutoplayModeRef.current = 'none';
    setKenoAutoplayMode('none');
    setKenoAutoplayRemaining(0);
    setKenoAutoplayTotal(0);
    setKenoAutoplaySummary(null);
    setKenoDrawing(false);
    setKenoDrawnNumbers([]);
    setKenoRevealedCount(0);
    setKenoResultBanner(null);
    setMpPendingKenoResults(null);
    setKenoError('');

    setActiveGame(gameName);
    setShowGameSelector(false);
  };

  const handleAddChipToSlot = (slotIdx, val) => {
    if (gamePhase !== 'betting') return;
    const current = wagers[slotIdx];
    const next = current + val;
    if (next > currentBjTier.maxBet) return;
    const totalCurrentBet = wagers.reduce((s, w) => s + w, 0) +
      sideWagers.reduce((s, sw) => s + sw.pairs + sw.twentyOne + sw.sevens + sw.buster + sw.luckyLucky, 0);
    if (totalCurrentBet + val > bankroll) return;
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? next : w)));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? String(next) : txt)));
    setDealError('');
  };

  const handleMaxSlotWager = (slotIdx) => {
    if (gamePhase !== 'betting') return;
    const currentTotalBet = wagers.reduce((s, w) => s + w, 0) +
      sideWagers.reduce((s, sw) => s + sw.pairs + sw.twentyOne + sw.sevens + sw.buster + sw.luckyLucky, 0);
    const availableForSlot = Math.max(0, bankroll - (currentTotalBet - wagers[slotIdx]));
    const maxAllowed = adjustBetToConstraints(Math.min(currentBjTier.maxBet, availableForSlot), {
      minBet: currentBjTier.minBet,
      maxBet: currentBjTier.maxBet,
      step: currentBjTier.chips[0],
      maxBankroll: availableForSlot,
    });
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? maxAllowed : w)));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? String(maxAllowed) : txt)));
    setDealError('');
  };

  const handleClearSlot = (slotIdx) => {
    if (gamePhase !== 'betting') return;
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? 0 : w)));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? '0' : txt)));
    setSideWagers((prev) => prev.map((sw, i) => (i === slotIdx ? { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 } : sw)));
    setBjSideInputTexts((prev) => prev.map((st, i) => (i === slotIdx ? { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' } : st)));
    setDealError('');
  };

  const handleClearAllWagers = () => {
    if (gamePhase !== 'betting') return;
    setWagers([0, 0]);
    setWagerInputTexts(['0', '0']);
    setSideWagers([
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setDealError('');
  };

  const handleRebet = () => {
    if (gamePhase !== 'betting') return;
    const totalLastMain = lastWagers[0] || 0;
    const sw0 = lastSideWagers[0] || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    const totalLastSide = sw0.pairs + sw0.twentyOne + sw0.sevens + sw0.buster + sw0.luckyLucky;
    const totalLast = totalLastMain + totalLastSide;
    if (totalLast <= 0 || totalLast > bankroll) return;
    setWagers([totalLastMain, 0]);
    setWagerInputTexts([String(totalLastMain), '0']);
    setSideWagers([
      { ...sw0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      {
        pairs: String(sw0.pairs || 0),
        twentyOne: String(sw0.twentyOne || 0),
        sevens: String(sw0.sevens || 0),
        buster: String(sw0.buster || 0),
        luckyLucky: String(sw0.luckyLucky || 0),
      },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setDealError('');
  };

  const handleDoubleWagers = () => {
    if (gamePhase !== 'betting') return;
    const doubled0 = Math.min(currentBjTier.maxBet, (wagers[0] || 0) * 2);
    const sw0 = sideWagers[0] || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    const doubledSide0 = {
      pairs: Math.min(currentBjTier.maxBet, sw0.pairs * 2),
      twentyOne: Math.min(currentBjTier.maxBet, sw0.twentyOne * 2),
      sevens: Math.min(currentBjTier.maxBet, sw0.sevens * 2),
      buster: Math.min(currentBjTier.maxBet, sw0.buster * 2),
      luckyLucky: Math.min(currentBjTier.maxBet, sw0.luckyLucky * 2),
    };
    const total = doubled0 + doubledSide0.pairs + doubledSide0.twentyOne + doubledSide0.sevens + doubledSide0.buster + doubledSide0.luckyLucky;
    if (total > bankroll) return;
    setWagers([doubled0, 0]);
    setWagerInputTexts([String(doubled0), '0']);
    setSideWagers([
      doubledSide0,
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      {
        pairs: String(doubledSide0.pairs || 0),
        twentyOne: String(doubledSide0.twentyOne || 0),
        sevens: String(doubledSide0.sevens || 0),
        buster: String(doubledSide0.buster || 0),
        luckyLucky: String(doubledSide0.luckyLucky || 0),
      },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setDealError('');
  };

  const isDealerNaturalBlackjack = (cards) =>
    Array.isArray(cards) &&
    cards.length === 2 &&
    calculateHandTotal(cards.map((c) => ({ ...c, hidden: false }))).total === 21;

  const settleMpDealerNaturalBlackjack = (handsMap, dCards) => {
    const revealedDealer = dCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(revealedDealer);
    setGamePhase('settled');

    const roundResultsList = activeBettors.map((p) => {
      const slot = handsMap[p.id]?.slot;
      if (!slot) {
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: 0,
          totalPayout: 0,
          mainPlaced: 0,
          mainReturns: 0,
          mainNet: 0,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit: 0,
          summaryText: 'No bets',
        };
      }

      const mainPlaced = slot.originalBet;
      let mainReturns = 0;
      let sidePlaced = 0;
      let sideReturns = 0;

      Object.values(slot.sideWagers || {}).forEach((v) => { sidePlaced += v; });
      if (slot.sideResults?.pairs?.win) sideReturns += Math.round(slot.sideWagers.pairs * (slot.sideResults.pairs.multiplier + 1));
      if (slot.sideResults?.twentyOne?.win) sideReturns += Math.round(slot.sideWagers.twentyOne * (slot.sideResults.twentyOne.multiplier + 1));
      if (slot.sideResults?.sevens?.win) sideReturns += Math.round(slot.sideWagers.sevens * (slot.sideResults.sevens.multiplier + 1));
      if (slot.sideResults?.luckyLucky?.win) sideReturns += Math.round(slot.sideWagers.luckyLucky * (slot.sideResults.luckyLucky.multiplier + 1));

      const pHand = slot.hands[0];
      const pInfo = calculateHandTotal(pHand.cards);
      if (pHand.evenMoneyAccepted) {
        mainReturns = pHand.bet * 2;
        pHand.outcome = 'win';
        pHand.payout = pHand.bet * 2;
      } else if (pInfo.isBlackjack) {
        mainReturns = pHand.bet;
        pHand.outcome = 'push';
        pHand.payout = pHand.bet;
      } else {
        mainReturns = 0;
        pHand.outcome = 'loss';
        pHand.payout = 0;
      }
      pHand.isFinished = true;
      pHand.paidOut = true;

      const insPlaced = slot.insuranceBet || 0;
      const insReturns = insPlaced > 0 ? Math.round(insPlaced * 3) : 0;
      sidePlaced += insPlaced;
      sideReturns += insReturns;

      const totalPlaced = Math.round(mainPlaced + sidePlaced);
      const totalReturns = Math.round(mainReturns + sideReturns);
      const mainNet = Math.round(mainReturns - mainPlaced);
      const sideNet = Math.round(sideReturns - sidePlaced);
      const netProfit = Math.round(totalReturns - totalPlaced);

      return {
        playerId: p.id,
        playerName: p.name,
        totalBet: totalPlaced,
        totalPayout: totalReturns,
        mainPlaced,
        mainReturns,
        mainNet,
        sidePlaced,
        sideReturns,
        sideNet,
        netProfit,
        summaryText: netProfit > 0 ? `+${netProfit.toLocaleString()}` : netProfit < 0 ? `-${Math.abs(netProfit).toLocaleString()}` : '0',
      };
    });

    const player1Slot = handsMap[activeBettors[0]?.id]?.slot;
    if (player1Slot) {
      setSlots([player1Slot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
    }
    setMpRoundSummaryHeader('Dealer has Natural Blackjack! Main bets collected, side bets resolved.');
    updateMpRoundSettlement(roundResultsList);
  };

  const normalizeBjBetsBeforeDeal = () => {
    const step = currentBjTier.chips[0];
    const sw0 = sideWagers[0] || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    const normMain = adjustBetToConstraints(wagers[0] || 0, {
      minBet: currentBjTier.minBet,
      maxBet: currentBjTier.maxBet,
      step,
      maxBankroll: bankroll,
    });
    let remBankroll = Math.max(0, bankroll - normMain);
    const normSide = { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    Object.keys(normSide).forEach((k) => {
      const val = adjustBetToConstraints(sw0[k] || 0, {
        minBet: step,
        maxBet: currentBjTier.maxBet,
        step,
        maxBankroll: remBankroll,
      });
      normSide[k] = val;
      remBankroll = Math.max(0, remBankroll - val);
    });
    setWagers([normMain, 0]);
    setWagerInputTexts([String(normMain), '0']);
    setSideWagers([normSide, { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }]);
    setBjSideInputTexts([
      {
        pairs: String(normSide.pairs),
        twentyOne: String(normSide.twentyOne),
        sevens: String(normSide.sevens),
        buster: String(normSide.buster),
        luckyLucky: String(normSide.luckyLucky),
      },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    return { mainW: normMain, sideW0: normSide };
  };

  const handleDeal = () => {
    if (gamePhase !== 'betting') return;

    const { mainW, sideW0 } = normalizeBjBetsBeforeDeal();
    const sideSum = getBjSideSum(sideW0);

    if (isMultiplayer) {
      if (mainW < currentBjTier.minBet) {
        setDealError(`Main bet must be at least ${currentBjTier.minBet.toLocaleString()}. Side bets only are not allowed.`);
        return;
      }
      const totalBet = mainW + sideSum;
      if (totalBet > bankroll) {
        setDealError('Insufficient bankroll for this bet.');
        return;
      }

      setDealError('');
      const currentBettor = currentMpBettor;
      const updatedWagersMap = {
        ...mpWagersPerPlayer,
        [currentBettor.id]: {
          mainBet: mainW,
          sideWagers: { ...sideW0 },
          totalBet,
        },
      };
      setMpWagersPerPlayer(updatedWagersMap);

      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === activeSessionId) {
            const updatedPlayers = (s.players || []).map((p) => {
              if (p.id === currentBettor.id) {
                return { ...p, bankroll: Math.round(p.bankroll - totalBet) };
              }
              return p;
            });
            return { ...s, players: updatedPlayers };
          }
          return s;
        });
        persistCasinoSessions(updated, activeSessionId);
        return updated;
      });

      if (mpCurrentBetIndex < activeBettors.length - 1) {
        setMpCurrentBetIndex((prev) => prev + 1);
        setWagers([0, 0]);
        setWagerInputTexts(['0', '0']);
        setSideWagers([
          { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
          { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
        ]);
        setBjSideInputTexts([
          { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
          { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
        ]);
        return;
      }

      setMpStage('action');
      setMpCurrentActionIndex(0);

      const dCard1 = drawBjCard();
      const dCard2 = drawBjCard(true);
      const initialDealerCards = [dCard1, dCard2];
      setDealerCards(initialDealerCards);

      // Pre-deal cards for ALL active bettors upfront
      const allPlayerHandsMap = {};
      activeBettors.forEach((bettor) => {
        const bettorWagers = updatedWagersMap[bettor.id] || { mainBet: 0, totalBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 } };
        const safeSideWagers = bettorWagers.sideWagers || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
        const pCard1 = drawBjCard();
        const pCard2 = drawBjCard();

        const pairsEval = safeSideWagers.pairs > 0 ? evaluatePerfectPairs(pCard1, pCard2) : { win: false };
        const twentyOneEval = safeSideWagers.twentyOne > 0 ? evaluate21Plus3(pCard1, pCard2, dCard1) : { win: false };
        const sevensEval = safeSideWagers.sevens > 0 ? evaluate777([pCard1, pCard2]) : { win: false };
        const luckyEval = safeSideWagers.luckyLucky > 0 ? evaluateLuckyLucky(pCard1, pCard2, dCard1) : { win: false };

        allPlayerHandsMap[bettor.id] = {
          slot: {
            slotIndex: 0,
            active: true,
            originalBet: bettorWagers.mainBet,
            insuranceBet: 0,
            sideWagers: { ...bettorWagers.sideWagers },
            sideResults: { pairs: pairsEval, twentyOne: twentyOneEval, sevens: sevensEval, luckyLucky: luckyEval, buster: { win: false, pending: true } },
            hands: [
              {
                cards: [pCard1, pCard2],
                bet: bettorWagers.mainBet,
                isSplit: false,
                isDoubled: false,
                isSurrendered: false,
                isFinished: false,
                paidOut: false,
                outcome: null,
                payout: 0,
              },
            ],
          },
        };
      });
      setMpPlayerHands(allPlayerHandsMap);

      const player1Slot = allPlayerHandsMap[activeBettors[0].id].slot;
      if (dCard1.rank === 'A') {
        setSlots([player1Slot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
        setGamePhase('insurance');
        return;
      }

      if (isDealerNaturalBlackjack(initialDealerCards)) {
        settleMpDealerNaturalBlackjack(allPlayerHandsMap, initialDealerCards);
        return;
      }

      setSlots([player1Slot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
      startPlayerTurn([player1Slot], initialDealerCards, activeBettors[0].bankroll);
      return;
    }

    if (mainW <= 0 && sideSum <= 0) {
      setDealError('Place a main bet to deal.');
      return;
    }

    if (mainW < currentBjTier.minBet) {
      setDealError(`Main bet must be at least ${currentBjTier.minBet.toLocaleString()}. Side bets only are not allowed.`);
      return;
    }

    const totalBet = mainW + sideSum;

    if (totalBet <= 0 || totalBet > bankroll) {
      setDealError('Insufficient bankroll for this bet.');
      return;
    }

    roundStartBankrollRef.current = bankroll;
    setLastWagers([mainW, 0]);
    setLastSideWagers([
      { ...sideW0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setDealError('');

    const dCard1 = drawBjCard();
    const dCard2 = drawBjCard(true);
    const initialDealerCards = [dCard1, dCard2];

    let sideWinsReturn = 0;

    const newSlots = slots.map((s, idx) => {
      const slotMainW = idx === 0 ? mainW : 0;
      const sideW = idx === 0 ? sideW0 : { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };

      if (idx === 0 && slotMainW >= currentBjTier.minBet) {
        const card1 = drawBjCard();
        const card2 = drawBjCard();

        const pairsEval = sideW.pairs > 0 ? evaluatePerfectPairs(card1, card2) : { win: false };
        const twentyOneEval = sideW.twentyOne > 0 ? evaluate21Plus3(card1, card2, dCard1) : { win: false };
        const sevensEval = sideW.sevens > 0 ? evaluate777([card1, card2]) : { win: false };
        const luckyEval = sideW.luckyLucky > 0 ? evaluateLuckyLucky(card1, card2, dCard1) : { win: false };

        if (pairsEval.win) sideWinsReturn += sideW.pairs * (pairsEval.multiplier + 1);
        if (twentyOneEval.win) sideWinsReturn += sideW.twentyOne * (twentyOneEval.multiplier + 1);
        if (sevensEval.win) sideWinsReturn += sideW.sevens * (sevensEval.multiplier + 1);
        if (luckyEval.win) sideWinsReturn += sideW.luckyLucky * (luckyEval.multiplier + 1);

        return {
          slotIndex: idx,
          active: true,
          originalBet: slotMainW,
          insuranceBet: 0,
          sideWagers: { ...sideW },
          sideResults: {
            pairs: pairsEval,
            twentyOne: twentyOneEval,
            sevens: sevensEval,
            luckyLucky: luckyEval,
            buster: { win: false, pending: true },
          },
          hands: [
            {
              cards: [card1, card2],
              bet: slotMainW,
              isSplit: false,
              isDoubled: false,
              isSurrendered: false,
              isFinished: false,
              paidOut: false,
              outcome: null,
              payout: 0,
            },
          ],
        };
      }
      return { slotIndex: idx, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] };
    });

    setActiveSlotIdx(0);
    setActiveHandIdx(0);
    setSlots(newSlots);
    setDealerCards(initialDealerCards);
    setResultBanner(null);

    // Initial deduction of total bet, plus instant return of any hit side bets (bets still active — never bust mid-hand)
    const netImmediate = sideWinsReturn - totalBet;
    const newBal = bankroll + netImmediate;
    updateSessionStats(netImmediate, newBal, { checkBust: false, incrementRound: false });

    if (dCard1.rank === 'A') {
      setGamePhase('insurance');
    } else {
      startPlayerTurn(newSlots, initialDealerCards, newBal);
    }
  };

  const startPlayerTurn = (currentSlots, currentDealerCards, currentBal = bankroll) => {
    const dealerIsBJ = isDealerNaturalBlackjack(currentDealerCards);

    if (dealerIsBJ) {
      const revealedDealer = currentDealerCards.map((c) => ({ ...c, hidden: false }));
      setDealerCards(revealedDealer);
      settleGame(currentSlots, revealedDealer, currentBal);
      return;
    }

    let totalBJReturns = 0;
    const processedSlots = currentSlots.map((slot) => {
      if (!slot.active) return slot;
      const updatedHands = slot.hands.map((h) => {
        if (h.evenMoneyAccepted) {
          return {
            ...h,
            isFinished: true,
            paidOut: true,
            outcome: 'win',
            payout: h.bet * 2,
          };
        }
        const info = calculateHandTotal(h.cards, h.isSplit);
        if (info.isBlackjack && !h.paidOut) {
          const payoutAmount = Math.round(h.bet * (isUnfair ? 2.2 : 2.5));
          totalBJReturns += payoutAmount;
          return {
            ...h,
            isFinished: true,
            paidOut: true,
            outcome: 'bj',
            payout: payoutAmount,
          };
        }
        return h;
      });
      return { ...slot, hands: updatedHands };
    });

    let liveBal = currentBal;
    if (totalBJReturns > 0) {
      liveBal += totalBJReturns;
      if (!isMultiplayer) {
        updateSessionStats(totalBJReturns, liveBal, { checkBust: false, incrementRound: false });
      }
    }
    setSlots(processedSlots);

    let firstUnfinishedSlot = -1;
    let firstUnfinishedHand = -1;

    for (let sIdx = 0; sIdx < processedSlots.length; sIdx++) {
      const slot = processedSlots[sIdx];
      if (slot.active) {
        const hIdx = slot.hands.findIndex((h) => !h.isFinished);
        if (hIdx >= 0) {
          firstUnfinishedSlot = sIdx;
          firstUnfinishedHand = hIdx;
          break;
        }
      }
    }

    if (firstUnfinishedSlot === -1) {
      if (isMultiplayer && mpStage === 'action') {
        const currentActionPlayer = activeBettors[mpCurrentActionIndex];
        const updatedHandsMap = {
          ...mpPlayerHands,
          [currentActionPlayer.id]: { slot: processedSlots[0] },
        };
        setMpPlayerHands(updatedHandsMap);

        if (mpCurrentActionIndex < activeBettors.length - 1) {
          const nextIndex = mpCurrentActionIndex + 1;
          setMpCurrentActionIndex(nextIndex);
          const nextPlayer = activeBettors[nextIndex];
          let nextSlot = updatedHandsMap[nextPlayer.id]?.slot;

          if (!nextSlot) {
            const nextPlayerWagers = mpWagersPerPlayer[nextPlayer.id] || { mainBet: 0, totalBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 } };
            const safeNextSideWagers = nextPlayerWagers.sideWagers || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
            const pCard1 = drawBjCard();
            const pCard2 = drawBjCard();
            const dCard1 = currentDealerCards[0];

            const pairsEval = safeNextSideWagers.pairs > 0 ? evaluatePerfectPairs(pCard1, pCard2) : { win: false };
            const twentyOneEval = safeNextSideWagers.twentyOne > 0 ? evaluate21Plus3(pCard1, pCard2, dCard1) : { win: false };
            const sevensEval = safeNextSideWagers.sevens > 0 ? evaluate777([pCard1, pCard2]) : { win: false };
            const luckyEval = safeNextSideWagers.luckyLucky > 0 ? evaluateLuckyLucky(pCard1, pCard2, dCard1) : { win: false };

            nextSlot = {
              slotIndex: 0,
              active: true,
              originalBet: nextPlayerWagers.mainBet,
              insuranceBet: 0,
              sideWagers: { ...nextPlayerWagers.sideWagers },
              sideResults: { pairs: pairsEval, twentyOne: twentyOneEval, sevens: sevensEval, luckyLucky: luckyEval, buster: { win: false, pending: true } },
              hands: [
                {
                  cards: [pCard1, pCard2],
                  bet: nextPlayerWagers.mainBet,
                  isSplit: false,
                  isDoubled: false,
                  isSurrendered: false,
                  isFinished: false,
                  paidOut: false,
                  outcome: null,
                  payout: 0,
                },
              ],
            };
          }

          setSlots([nextSlot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
          startPlayerTurn([nextSlot], currentDealerCards, nextPlayer.bankroll);
          return;
        }
      }
      const revealedDealer = currentDealerCards.map((c) => ({ ...c, hidden: false }));
      setDealerCards(revealedDealer);
      settleGame(processedSlots, revealedDealer, liveBal);
      return;
    }

    setActiveSlotIdx(firstUnfinishedSlot);
    setActiveHandIdx(firstUnfinishedHand);
    setGamePhase('player_turn');
  };

  const handleInsuranceDecision = (accept, slotIdx = 0) => {
    if (gamePhase !== 'insurance') return;
    const slot = slots[slotIdx];
    if (!slot || !slot.active) return;
    if (!accept) {
      handleFinishInsurancePhase(slots, bankroll);
      return;
    }
    const insBet = Math.round(slot.originalBet / 2);
    if (insBet <= 0 || insBet > bankroll) return;

    const updatedSlots = slots.map((s, idx) => (idx === slotIdx ? { ...s, insuranceBet: insBet } : s));
    setSlots(updatedSlots);

    if (isMultiplayer && mpStage === 'action') {
      const actingPlayer = activeBettors[mpCurrentActionIndex];
      const nextBal = Math.max(0, Math.round((actingPlayer?.bankroll ?? bankroll) - insBet));
      if (actingPlayer) {
        setMpPlayerHands((prev) => ({
          ...prev,
          [actingPlayer.id]: { slot: updatedSlots[0] },
        }));
        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === actingPlayer.id) {
                  return { ...p, bankroll: Math.max(0, Math.round(p.bankroll - insBet)) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });
      }
      handleFinishInsurancePhase(updatedSlots, nextBal);
    } else {
      const nextBal = bankroll - insBet;
      updateSessionStats(-insBet, nextBal, { checkBust: false, incrementRound: false });
      handleFinishInsurancePhase(updatedSlots, nextBal);
    }
  };

  const handleEvenMoneyDecision = (accept) => {
    if (gamePhase !== 'insurance') return;
    const slot = slots[0];
    if (!slot || !slot.active || !slot.hands?.[0]) return;

    const updatedSlots = accept
      ? slots.map((s, idx) =>
          idx === 0
            ? {
                ...s,
                hands: s.hands.map((h, hIdx) =>
                  hIdx === 0
                    ? {
                        ...h,
                        evenMoneyAccepted: true,
                        isFinished: true,
                        paidOut: true,
                        outcome: 'win',
                        payout: h.bet * 2,
                      }
                    : h
                ),
              }
            : s
        )
      : slots;

    setSlots(updatedSlots);

    if (isMultiplayer && mpStage === 'action') {
      handleFinishInsurancePhase(updatedSlots, bankroll);
      return;
    }

    const revealedDealer = dealerCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(revealedDealer);
    settleGame(updatedSlots, revealedDealer, bankroll);
  };

  const handleFinishInsurancePhase = (overrideSlots = slots, overrideBal = bankroll) => {
    if (isMultiplayer && mpStage === 'action') {
      const currentPlayer = activeBettors[mpCurrentActionIndex];
      const updatedHandsMap = currentPlayer
        ? { ...mpPlayerHands, [currentPlayer.id]: { slot: overrideSlots[0] } }
        : { ...mpPlayerHands };
      setMpPlayerHands(updatedHandsMap);

      if (mpCurrentActionIndex < activeBettors.length - 1) {
        const nextIndex = mpCurrentActionIndex + 1;
        setMpCurrentActionIndex(nextIndex);
        const nextPlayer = activeBettors[nextIndex];
        const nextSlot = updatedHandsMap[nextPlayer.id]?.slot;
        if (nextSlot) {
          setSlots([nextSlot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
        }
        return;
      }

      if (isDealerNaturalBlackjack(dealerCards)) {
        settleMpDealerNaturalBlackjack(updatedHandsMap, dealerCards);
        return;
      }

      setMpCurrentActionIndex(0);
      const firstPlayer = activeBettors[0];
      const firstSlot = updatedHandsMap[firstPlayer.id]?.slot || overrideSlots[0];
      setSlots([firstSlot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
      const firstBal = firstPlayer.id === currentPlayer?.id ? overrideBal : firstPlayer.bankroll;
      startPlayerTurn([firstSlot], dealerCards, firstBal);
      return;
    }

    startPlayerTurn(overrideSlots, dealerCards, overrideBal);
  };

  const activeSlot = slots[activeSlotIdx];
  const activeHand = activeSlot?.hands?.[activeHandIdx];
  const activeHandInfo = activeHand ? calculateHandTotal(activeHand.cards, activeHand.isSplit) : null;

  const advanceHand = (updatedSlots, startSlotIdx = activeSlotIdx, startHandIdx = activeHandIdx) => {
    let normalizedSlots = updatedSlots;
    let nextSlotIdx = -1;
    let nextHandIdx = -1;

    for (let sIdx = startSlotIdx; sIdx < normalizedSlots.length; sIdx++) {
      const sl = normalizedSlots[sIdx];
      if (!sl || !sl.active) continue;
      const firstH = sIdx === startSlotIdx ? startHandIdx + 1 : 0;
      for (let hIdx = firstH; hIdx < sl.hands.length; hIdx++) {
        const nextHand = sl.hands[hIdx];
        if (nextHand.isFinished) continue;
        const nextTotalInfo = calculateHandTotal(nextHand.cards, nextHand.isSplit);
        if (nextTotalInfo.total === 21 || nextTotalInfo.isBust) {
          normalizedSlots = normalizedSlots.map((s, i) =>
            i === sIdx
              ? {
                  ...s,
                  hands: s.hands.map((h, j) => (j === hIdx ? { ...h, isFinished: true } : h)),
                }
              : s
          );
          continue;
        }
        nextSlotIdx = sIdx;
        nextHandIdx = hIdx;
        break;
      }
      if (nextSlotIdx !== -1) break;
    }

    if (normalizedSlots !== updatedSlots) {
      setSlots(normalizedSlots);
    }

    if (nextSlotIdx !== -1 && nextHandIdx !== -1) {
      setActiveSlotIdx(nextSlotIdx);
      setActiveHandIdx(nextHandIdx);
      return;
    }

    if (isMultiplayer && mpStage === 'action') {
      const currentActionPlayer = activeBettors[mpCurrentActionIndex];
      const updatedHandsMap = {
        ...mpPlayerHands,
        [currentActionPlayer.id]: { slot: normalizedSlots[0] },
      };
      setMpPlayerHands(updatedHandsMap);

      if (mpCurrentActionIndex < activeBettors.length - 1) {
        const nextIndex = mpCurrentActionIndex + 1;
        setMpCurrentActionIndex(nextIndex);
        const nextPlayer = activeBettors[nextIndex];
        let nextSlot = updatedHandsMap[nextPlayer.id]?.slot;

        if (!nextSlot) {
          const nextPlayerWagers = mpWagersPerPlayer[nextPlayer.id] || { mainBet: 0, totalBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 } };
          const safeNextSideWagers = nextPlayerWagers.sideWagers || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
          const pCard1 = drawBjCard();
          const pCard2 = drawBjCard();
          const dCard1 = dealerCards[0];

          const pairsEval = safeNextSideWagers.pairs > 0 ? evaluatePerfectPairs(pCard1, pCard2) : { win: false };
          const twentyOneEval = safeNextSideWagers.twentyOne > 0 ? evaluate21Plus3(pCard1, pCard2, dCard1) : { win: false };
          const sevensEval = safeNextSideWagers.sevens > 0 ? evaluate777([pCard1, pCard2]) : { win: false };
          const luckyEval = safeNextSideWagers.luckyLucky > 0 ? evaluateLuckyLucky(pCard1, pCard2, dCard1) : { win: false };

          nextSlot = {
            slotIndex: 0,
            active: true,
            originalBet: nextPlayerWagers.mainBet,
            insuranceBet: 0,
            sideWagers: { ...nextPlayerWagers.sideWagers },
            sideResults: { pairs: pairsEval, twentyOne: twentyOneEval, sevens: sevensEval, luckyLucky: luckyEval, buster: { win: false, pending: true } },
            hands: [
              {
                cards: [pCard1, pCard2],
                bet: nextPlayerWagers.mainBet,
                isSplit: false,
                isDoubled: false,
                isSurrendered: false,
                isFinished: false,
                paidOut: false,
                outcome: null,
                payout: 0,
              },
            ],
          };
        }

        setSlots([nextSlot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
        startPlayerTurn([nextSlot], dealerCards, nextPlayer.bankroll);
        return;
      }
    }

    runDealerTurn(normalizedSlots);
  };

  const handleHit = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    const newCard = drawBjCard();
    const newCards = [...activeHand.cards, newCard];
    const totalInfo = calculateHandTotal(newCards, activeHand.isSplit);

    let extra777Payout = 0;
    let updatedSevens = /** @type {any} */ (null);
    const currentSlotData = slots[activeSlotIdx];
    if (currentSlotData?.sideWagers?.sevens > 0 && newCards.length === 3) {
      updatedSevens = evaluate777(newCards);
      const prevSevens = currentSlotData.sideResults?.sevens;
      if (updatedSevens.win) {
        const prevPayout = prevSevens?.win ? currentSlotData.sideWagers.sevens * (prevSevens.multiplier + 1) : 0;
        const newPayout = currentSlotData.sideWagers.sevens * (updatedSevens.multiplier + 1);
        extra777Payout = Math.round(newPayout - prevPayout);
      }
    }

    if (extra777Payout > 0 && !isMultiplayer) {
      updateSessionStats(extra777Payout, bankroll + extra777Payout, { checkBust: false, incrementRound: false });
    }

    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;
    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = s.hands.map((h, hIdx) => {
        if (hIdx !== curHandIdx) return h;
        const finished = totalInfo.isBust || totalInfo.total === 21;
        return {
          ...h,
          cards: newCards,
          isFinished: finished,
        };
      });
      return {
        ...s,
        sideResults: updatedSevens ? { ...s.sideResults, sevens: updatedSevens } : s.sideResults,
        hands: newHands,
      };
    });

    setSlots(updatedSlots);

    if (totalInfo.isBust || totalInfo.total === 21) {
      setIsActionPending(true);
      setTimeout(() => {
        setIsActionPending(false);
        advanceHand(updatedSlots, curSlotIdx, curHandIdx);
      }, 350);
    }
  };

  const handleStand = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;
    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = s.hands.map((h, hIdx) => {
        if (hIdx !== curHandIdx) return h;
        return { ...h, isFinished: true };
      });
      return { ...s, hands: newHands };
    });

    setSlots(updatedSlots);
    advanceHand(updatedSlots, curSlotIdx, curHandIdx);
  };

  const handleDouble = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    if (activeHand.cards.length !== 2) return;
    const extraBet = activeHand.bet;
    if (extraBet > bankroll) return;

    if (isMultiplayer) {
      const actingPlayer = activeBettors[mpCurrentActionIndex];
      if (actingPlayer) {
        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === actingPlayer.id) {
                  return { ...p, bankroll: Math.max(0, p.bankroll - extraBet) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });
      }
    } else {
      updateSessionStats(-extraBet, bankroll - extraBet, { checkBust: false, incrementRound: false });
    }

    const newCard = drawBjCard();
    const newCards = [...activeHand.cards, newCard];
    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;

    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = s.hands.map((h, hIdx) => {
        if (hIdx !== curHandIdx) return h;
        return {
          ...h,
          cards: newCards,
          bet: h.bet * 2,
          isDoubled: true,
          isFinished: true,
        };
      });
      return { ...s, hands: newHands };
    });

    setSlots(updatedSlots);

    if (isMultiplayer) {
      setIsActionPending(true);
      setTimeout(() => {
        setIsActionPending(false);
        advanceHand(updatedSlots, curSlotIdx, curHandIdx);
      }, 300);
    } else {
      advanceHand(updatedSlots, curSlotIdx, curHandIdx);
    }
  };

  const handleSurrender = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    if (activeHand.cards.length !== 2) return;
    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;

    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = s.hands.map((h, hIdx) => {
        if (hIdx !== curHandIdx) return h;
        return {
          ...h,
          isSurrendered: true,
          isFinished: true,
        };
      });
      return { ...s, hands: newHands };
    });

    setSlots(updatedSlots);
    advanceHand(updatedSlots, curSlotIdx, curHandIdx);
  };

  const handleSplit = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    if (activeHand.cards.length !== 2) return;
    if (!canSplitCards(activeHand.cards[0], activeHand.cards[1])) return;
    if (activeSlot && activeSlot.hands.length >= 4) return;
    if (isUnfair && activeHand.isSplit && activeHand.cards[0]?.rank === 'A') {
      setDealError('Resplitting Aces is not allowed under Unfair House Rules.');
      return;
    }

    const extraBet = activeHand.bet;
    if (extraBet > bankroll) return;

    if (isMultiplayer) {
      const actingPlayer = activeBettors[mpCurrentActionIndex];
      if (actingPlayer) {
        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === actingPlayer.id) {
                  return { ...p, bankroll: Math.max(0, p.bankroll - extraBet) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });
      }
    } else {
      updateSessionStats(-extraBet, bankroll - extraBet, { checkBust: false, incrementRound: false });
    }

    const cardA = activeHand.cards[0];
    const cardB = activeHand.cards[1];

    const newCardA = drawBjCard();
    const newCardB = drawBjCard();

    const infoA = calculateHandTotal([cardA, newCardA], true);
    const infoB = calculateHandTotal([cardB, newCardB], true);

    const handA = {
      cards: [cardA, newCardA],
      bet: activeHand.bet,
      isSplit: true,
      isDoubled: false,
      isSurrendered: false,
      isFinished: infoA.total === 21,
      paidOut: false,
      outcome: null,
      payout: 0,
    };

    const handB = {
      cards: [cardB, newCardB],
      bet: activeHand.bet,
      isSplit: true,
      isDoubled: false,
      isSurrendered: false,
      isFinished: infoB.total === 21,
      paidOut: false,
      outcome: null,
      payout: 0,
    };

    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;
    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = [];
      s.hands.forEach((h, hIdx) => {
        if (hIdx === curHandIdx) {
          newHands.push(handA, handB);
        } else {
          newHands.push(h);
        }
      });
      return { ...s, hands: newHands };
    });

    setSlots(updatedSlots);

    if (infoA.total === 21) {
      setIsActionPending(true);
      setTimeout(() => {
        setIsActionPending(false);
        advanceHand(updatedSlots, curSlotIdx, curHandIdx);
      }, 350);
    }
  };

  const runDealerTurn = (currentSlots) => {
    setGamePhase('dealer_turn');

    let dCards = dealerCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(dCards);

    const hasLivePlayerHand = currentSlots.some((s) =>
      s.active &&
      s.hands.some((h) => {
        if (h.paidOut) return false;
        const info = calculateHandTotal(h.cards, h.isSplit);
        return !h.isSurrendered && !info.isBust;
      })
    );

    if (!hasLivePlayerHand) {
      settleGame(currentSlots, dCards);
      return;
    }

    const drawDealerLoop = () => {
      let info = calculateHandTotal(dCards);
      const shouldDealerHit = isUnfair
        ? (info.total < 17 || (info.total === 17 && info.isSoft))
        : (info.total < 17);
      if (shouldDealerHit) {
        const c = drawBjCard();
        dCards = [...dCards, c];
        setDealerCards(dCards);
        setTimeout(drawDealerLoop, 500);
      } else {
        settleGame(currentSlots, dCards);
      }
    };

    setTimeout(drawDealerLoop, 500);
  };

  const settleGame = (finalSlots, finalDealerCards, liveBal = bankroll) => {
    setGamePhase('settled');

    const dealerInfo = calculateHandTotal(finalDealerCards);
    const dealerBJ = finalDealerCards.length === 2 && dealerInfo.total === 21;
    const bjMultiplier = isUnfair ? 2.2 : 2.5;

    if (isMultiplayer && mpStage === 'action') {
      const roundResultsList = activeBettors.map((p) => {
        const playerHandData = mpPlayerHands[p.id] || (p.id === activeBettors[activeBettors.length - 1]?.id ? { slot: finalSlots[0] } : null);
        const slot = playerHandData?.slot;
        if (!slot) return { playerId: p.id, playerName: p.name, totalBet: 0, totalPayout: 0, mainPlaced: 0, mainReturns: 0, mainNet: 0, sidePlaced: 0, sideReturns: 0, sideNet: 0, netProfit: 0, summaryText: 'No bets' };

        const handsBetSum = (slot.hands || []).reduce((s, h) => s + (h.bet || 0), 0);
        const extraFromDoubleOrSplit = Math.max(0, handsBetSum - slot.originalBet);
        const mainPlaced = slot.originalBet + extraFromDoubleOrSplit;
        let mainReturns = 0;
        let sidePlaced = 0;
        let sideReturns = 0;

        Object.values(slot.sideWagers || {}).forEach((v) => { sidePlaced += v; });

        if (slot.sideResults?.pairs?.win) sideReturns += slot.sideWagers.pairs * (slot.sideResults.pairs.multiplier + 1);
        if (slot.sideResults?.twentyOne?.win) sideReturns += slot.sideWagers.twentyOne * (slot.sideResults.twentyOne.multiplier + 1);
        if (slot.sideResults?.sevens?.win) sideReturns += slot.sideWagers.sevens * (slot.sideResults.sevens.multiplier + 1);
        if (slot.sideResults?.luckyLucky?.win) sideReturns += slot.sideWagers.luckyLucky * (slot.sideResults.luckyLucky.multiplier + 1);

        if (slot.sideWagers?.buster > 0 && dealerInfo.isBust) {
          const playerHasBJ = slot.hands.some((h) => calculateHandTotal(h.cards, h.isSplit).isBlackjack);
          const busterEval = evaluateBuster(finalDealerCards, playerHasBJ);
          if (busterEval.win) sideReturns += slot.sideWagers.buster * (busterEval.multiplier + 1);
        }

        slot.hands.forEach((h) => {
          const hInfo = calculateHandTotal(h.cards, h.isSplit);
          if (h.evenMoneyAccepted) {
            mainReturns += h.bet * 2;
          } else if (h.isSurrendered) {
            mainReturns += Math.round(h.bet / 2);
          } else if (!hInfo.isBust) {
            if (hInfo.isBlackjack) {
              if (dealerBJ) mainReturns += h.bet;
              else mainReturns += Math.round(h.bet * bjMultiplier);
            } else if (!dealerBJ) {
              if (dealerInfo.isBust || hInfo.total > dealerInfo.total) mainReturns += h.bet * 2;
              else if (hInfo.total === dealerInfo.total) mainReturns += h.bet;
            }
          }
        });

        const insPlaced = slot.insuranceBet || 0;
        const insReturns = (insPlaced > 0 && dealerBJ) ? Math.round(insPlaced * 3) : 0;
        sidePlaced += insPlaced;
        sideReturns += insReturns;

        const totalPlaced = Math.round(mainPlaced + sidePlaced);
        const totalReturns = Math.round(mainReturns + sideReturns);
        const mainNet = Math.round(mainReturns - mainPlaced);
        const sideNet = Math.round(sideReturns - sidePlaced);
        const netProfit = Math.round(totalReturns - totalPlaced);

        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: totalPlaced,
          totalPayout: totalReturns,
          mainPlaced,
          mainReturns: Math.round(mainReturns),
          mainNet,
          sidePlaced,
          sideReturns: Math.round(sideReturns),
          sideNet,
          netProfit,
          summaryText: netProfit > 0 ? `+${netProfit.toLocaleString()}` : netProfit < 0 ? `-${Math.abs(netProfit).toLocaleString()}` : '0',
        };
      });

      updateMpRoundSettlement(roundResultsList);
      return;
    }

    let mainPlaced = 0;
    let mainReturns = 0;
    let sidePlaced = 0;
    let sideReturns = 0;

    const settledSlots = finalSlots.map((slot) => {
      if (!slot.active) return slot;

      const handsBetSum = (slot.hands || []).reduce((s, h) => s + (h.bet || 0), 0);
      mainPlaced += handsBetSum;
      sidePlaced += (slot.insuranceBet || 0);
      Object.values(slot.sideWagers || {}).forEach((v) => {
        sidePlaced += v;
      });

      if (slot.sideResults?.pairs?.win) sideReturns += Math.round(slot.sideWagers.pairs * (slot.sideResults.pairs.multiplier + 1));
      if (slot.sideResults?.twentyOne?.win) sideReturns += Math.round(slot.sideWagers.twentyOne * (slot.sideResults.twentyOne.multiplier + 1));
      if (slot.sideResults?.sevens?.win) sideReturns += Math.round(slot.sideWagers.sevens * (slot.sideResults.sevens.multiplier + 1));
      if (slot.sideResults?.luckyLucky?.win) sideReturns += Math.round(slot.sideWagers.luckyLucky * (slot.sideResults.luckyLucky.multiplier + 1));

      if (slot.insuranceBet > 0 && dealerBJ) {
        sideReturns += Math.round(slot.insuranceBet * 3);
      }

      let busterEval = { win: false };
      if (slot.sideWagers?.buster > 0 && dealerInfo.isBust) {
        const playerHasBJ = slot.hands.some((h) => calculateHandTotal(h.cards, h.isSplit).isBlackjack);
        busterEval = evaluateBuster(finalDealerCards, playerHasBJ);
        if (busterEval.win) {
          sideReturns += Math.round(slot.sideWagers.buster * (busterEval.multiplier + 1));
        }
      }

      const settledHands = slot.hands.map((h) => {
        const hInfo = calculateHandTotal(h.cards, h.isSplit);
        let outcome = 'loss';
        let payout = 0;

        if (h.evenMoneyAccepted) {
          outcome = 'win';
          payout = h.bet * 2;
        } else if (h.isSurrendered) {
          outcome = 'surrender';
          payout = Math.round(h.bet / 2);
        } else if (hInfo.isBust) {
          outcome = 'bust';
          payout = 0;
        } else if (hInfo.isBlackjack) {
          if (dealerBJ) {
            outcome = 'push';
            payout = h.bet;
          } else {
            outcome = 'bj';
            payout = Math.round(h.bet * bjMultiplier);
          }
        } else if (dealerBJ) {
          outcome = 'loss';
          payout = 0;
        } else if (dealerInfo.isBust) {
          outcome = 'win';
          payout = h.bet * 2;
        } else if (hInfo.total > dealerInfo.total) {
          outcome = 'win';
          payout = h.bet * 2;
        } else if (hInfo.total === dealerInfo.total) {
          outcome = 'push';
          payout = h.bet;
        } else {
          outcome = 'loss';
          payout = 0;
        }

        mainReturns += payout;

        return {
          ...h,
          isFinished: true,
          paidOut: true,
          outcome,
          payout,
        };
      });

      return {
        ...slot,
        sideResults: {
          ...slot.sideResults,
          buster: busterEval,
        },
        hands: settledHands,
      };
    });

    setSlots(settledSlots);

    const totalReturns = Math.round(mainReturns + sideReturns);
    const totalWagersPlacedInRound = Math.round(mainPlaced + sidePlaced);
    const mainNetDelta = Math.round(mainReturns - mainPlaced);
    const sideNetDelta = Math.round(sideReturns - sidePlaced);
    const netProfit = Math.round(totalReturns - totalWagersPlacedInRound);
    const finalBal = Math.round((roundStartBankrollRef.current ?? bankroll) + netProfit);
    updateSessionStats(netProfit, finalBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta,
      sideNetDelta,
      gameKey: 'blackjack',
    });

    const outcomeLabel = netProfit > 0
      ? `Win +${netProfit.toLocaleString()}`
      : netProfit < 0
      ? `Lose -${Math.abs(netProfit).toLocaleString()}`
      : 'Push';

    setResultBanner({
      type: netProfit > 0 ? 'win' : netProfit < 0 ? 'loss' : 'push',
      text: outcomeLabel,
    });
  };

  const handleResetForNextRound = () => {
    setGamePhase('betting');
    setActiveSlotIdx(0);
    setActiveHandIdx(0);
    setDealerCards([]);
    setSlots([
      { slotIndex: 0, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
      { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
    ]);
    setResultBanner(null);
    setDealError('');
  };

  // ==========================================
  // ROULETTE HANDLERS & ACCURATE ACCOUNTING
  // ==========================================
  const getRouletteMaxBet = (type) => {
    const min = currentRouletteTier.minBet;
    if (type === 'straight') return min * 5;
    if (type === 'split') return min * 10;
    if (type === 'street' || type === 'trio') return min * 15;
    if (type === 'corner' || type === 'first4' || type === 'basket') return min * 20;
    if (type === 'sixline') return min * 30;
    if (type === 'dozen' || type === 'column') return min * 50;
    if (type === 'evenmoney') return min * 100;
    return min * 5;
  };

  const getRouletteBetKey = (type, label) => `${type}:${label}`;

  const syncRouletteInputsFromBets = (betsList) => {
    const nextMap = {};
    (betsList || []).forEach((b) => {
      nextMap[getRouletteBetKey(b.type, b.label)] = String(b.wager || 0);
    });
    setRouletteInputTexts(nextMap);
  };

  const handlePlaceRouletteBet = (type, numbers, label) => {
    if (rouletteSpinning) return;
    setRouletteError('');
    const betVal = rouletteSelectedChip;
    const sortedNums = [...numbers].sort((a, b) => String(a).localeCompare(String(b)));
    const key = getRouletteBetKey(type, label);

    if (betVal === 'clear') {
      setRouletteBets((prev) => prev.filter((b) => !(b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)))));
      setRouletteInputTexts((prev) => ({ ...prev, [key]: '0' }));
      return;
    }

    const maxBet = getRouletteMaxBet(type);
    const existingBet = rouletteBets.find((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
    const currentWager = existingBet ? existingBet.wager : 0;
    const otherTotal = rouletteBets.reduce((s, b) => s + b.wager, 0) - currentWager;
    const maxAvail = Math.max(0, bankroll - otherTotal);

    if (betVal === 'max') {
      const targetMax = adjustBetToConstraints(Math.min(maxBet, maxAvail), {
        minBet: currentRouletteTier.chips[0],
        maxBet,
        step: currentRouletteTier.chips[0],
        maxBankroll: maxAvail,
      });
      if (targetMax <= 0) {
        setRouletteError('Insufficient bankroll for this bet.');
        return;
      }
      setRouletteBets((prev) => {
        const existingIdx = prev.findIndex((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
        if (existingIdx >= 0) {
          return prev.map((b, i) => (i === existingIdx ? { ...b, wager: targetMax } : b));
        }
        return [...prev, { id: Math.random(), type, numbers: sortedNums, wager: targetMax, label }];
      });
      setRouletteInputTexts((prev) => ({ ...prev, [key]: String(targetMax) }));
      return;
    }

    if (currentWager + betVal > maxBet) {
      setRouletteError(`Max bet for ${type.toUpperCase()} at this tier is ${maxBet.toLocaleString()}.`);
      return;
    }

    const currentTotalBets = rouletteBets.reduce((s, b) => s + b.wager, 0);
    if (currentTotalBets + betVal > bankroll) {
      setRouletteError('Total wagers cannot exceed your bankroll.');
      return;
    }

    const nextWager = currentWager + betVal;
    setRouletteBets((prev) => {
      const existingIdx = prev.findIndex((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
      if (existingIdx >= 0) {
        return prev.map((b, i) => (i === existingIdx ? { ...b, wager: nextWager } : b));
      }
      return [...prev, { id: Math.random(), type, numbers: sortedNums, wager: nextWager, label }];
    });
    setRouletteInputTexts((prev) => ({ ...prev, [key]: String(nextWager) }));
  };

  const handleDirectRouletteBetChange = (type, numbers, label, text) => {
    if (rouletteSpinning) return;
    setRouletteError('');
    const key = getRouletteBetKey(type, label);
    const sortedNums = [...numbers].sort((a, b) => String(a).localeCompare(String(b)));
    setRouletteInputTexts((prev) => ({ ...prev, [key]: text }));

    const parsed = parseBetInput(text);
    const existing = rouletteBets.find((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
    const currentWager = existing ? existing.wager : 0;
    const otherTotal = rouletteBets.reduce((s, b) => s + b.wager, 0) - currentWager;
    const maxBet = getRouletteMaxBet(type);
    const clamped = Math.min(maxBet, Math.max(0, Math.min(parsed, Math.max(0, bankroll - otherTotal))));

    setRouletteBets((prev) => {
      const idx = prev.findIndex((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
      if (clamped <= 0) {
        return idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: clamped } : b));
      }
      return [...prev, { id: Math.random(), type, numbers: sortedNums, wager: clamped, label }];
    });
  };

  const handleDirectRouletteBetBlur = (type, numbers, label) => {
    if (rouletteSpinning) return;
    const key = getRouletteBetKey(type, label);
    const sortedNums = [...numbers].sort((a, b) => String(a).localeCompare(String(b)));
    const existing = rouletteBets.find((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
    const raw = parseBetInput(rouletteInputTexts[key] ?? (existing ? existing.wager : 0));
    const otherTotal = rouletteBets.reduce((s, b) => s + b.wager, 0) - (existing ? existing.wager : 0);
    const adjusted = adjustBetToConstraints(raw, {
      minBet: currentRouletteTier.chips[0],
      maxBet: getRouletteMaxBet(type),
      step: currentRouletteTier.chips[0],
      maxBankroll: Math.max(0, bankroll - otherTotal),
    });

    setRouletteBets((prev) => {
      const idx = prev.findIndex((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
      if (adjusted <= 0) {
        return idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: adjusted } : b));
      }
      return [...prev, { id: Math.random(), type, numbers: sortedNums, wager: adjusted, label }];
    });
    setRouletteInputTexts((prev) => ({ ...prev, [key]: String(adjusted) }));
  };

  const normalizeRouletteBetsBeforeSpin = () => {
    const step = currentRouletteTier.chips[0];
    let rem = bankroll;
    const normalized = [];
    const nextTexts = {};
    rouletteBets.forEach((b) => {
      const adjusted = adjustBetToConstraints(b.wager, {
        minBet: step,
        maxBet: getRouletteMaxBet(b.type),
        step,
        maxBankroll: rem,
      });
      if (adjusted > 0) {
        normalized.push({ ...b, wager: adjusted });
        nextTexts[getRouletteBetKey(b.type, b.label)] = String(adjusted);
        rem = Math.max(0, rem - adjusted);
      }
    });
    setRouletteBets(normalized);
    setRouletteInputTexts(nextTexts);
    return normalized;
  };

  const handleClearRouletteBets = () => {
    if (rouletteSpinning) return;
    setRouletteError('');
    setRouletteBets([]);
    setRouletteInputTexts({});
  };

  const handleRebetRoulette = () => {
    if (rouletteSpinning) return;
    setRouletteError('');
    const totalLast = lastRouletteBets.reduce((s, b) => s + b.wager, 0);
    if (totalLast <= 0 || totalLast > bankroll) return;
    const cloned = JSON.parse(JSON.stringify(lastRouletteBets));
    setRouletteBets(cloned);
    syncRouletteInputsFromBets(cloned);
  };

  const handleSpinRoulette = () => {
    if (rouletteSpinning) return;
    setRouletteError('');

    if (isMultiplayer) {
      if (mpStage === 'wager') {
        const normalizedBets = normalizeRouletteBetsBeforeSpin();
        const totalWager = normalizedBets.reduce((s, b) => s + b.wager, 0);
        if (totalWager < currentRouletteTier.minBet) {
          setRouletteError(`Minimum total wager for this table tier is ${currentRouletteTier.minBet.toLocaleString()}.`);
          return;
        }
        if (totalWager > bankroll) {
          setRouletteError('Total wagers exceed bankroll.');
          return;
        }

        const currentBettor = currentMpBettor;
        const updatedWagersMap = {
          ...mpWagersPerPlayer,
          [currentBettor.id]: [...normalizedBets],
        };
        setMpWagersPerPlayer(updatedWagersMap);

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === currentBettor.id) {
                  return { ...p, bankroll: Math.round(p.bankroll - totalWager) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (mpCurrentBetIndex < activeBettors.length - 1) {
          setMpCurrentBetIndex((prev) => prev + 1);
          setRouletteBets([]);
          setRouletteInputTexts({});
          return;
        }

        setMpStage('reveal');
        setRouletteBets([]);
        setRouletteInputTexts({});
        return;
      }

      if (mpStage === 'reveal') {
        setRouletteSpinning(true);
        setWinningNumber(null);
        setRouletteResultBanner(null);

        const activeNumbers = isUnfair ? AMERICAN_ROULETTE_NUMBERS : ROULETTE_NUMBERS;
        const totalPockets = activeNumbers.length;
        const randomIndex = Math.floor(Math.random() * totalPockets);
        const winningNum = activeNumbers[randomIndex];

        const pocketAngle = 360 / totalPockets;
        const targetMod = ((totalPockets - randomIndex) % totalPockets) * pocketAngle;
        const currentMod = wheelAngle % 360;
        let diff = targetMod - currentMod;
        if (diff < 0) diff += 360;

        const nextAngle = wheelAngle + 5 * 360 + diff;
        setWheelAngle(nextAngle);

        setTimeout(() => {
          setWinningNumber(winningNum);
          setRouletteSpinning(false);
          setRouletteHistory((prev) => [winningNum, ...prev].slice(0, 18));

          const roundResultsList = activeBettors.map((p) => {
            const pBets = mpWagersPerPlayer[p.id] || [];
            const playerWagerTotal = pBets.reduce((s, b) => s + b.wager, 0);
            let totalPayout = 0;

            pBets.forEach((b) => {
              if (b.numbers.map(String).includes(String(winningNum))) {
                let multiplier = 0;
                if (b.type === 'straight') multiplier = 35;
                else if (b.type === 'split') multiplier = 17;
                else if (b.type === 'street' || b.type === 'trio') multiplier = 11;
                else if (b.type === 'corner' || b.type === 'first4') multiplier = 8;
                else if (b.type === 'basket') multiplier = 6;
                else if (b.type === 'sixline') multiplier = 5;
                else if (b.type === 'dozen' || b.type === 'column') multiplier = 2;
                else if (b.type === 'evenmoney') multiplier = 1;

                totalPayout += Math.round(b.wager * (multiplier + 1));
              }
            });

            const netWin = Math.round(totalPayout - playerWagerTotal);
            return {
              playerId: p.id,
              playerName: p.name,
              totalBet: playerWagerTotal,
              totalPayout,
              mainPlaced: playerWagerTotal,
              mainReturns: totalPayout,
              mainNet: netWin,
              sidePlaced: 0,
              sideReturns: 0,
              sideNet: 0,
              netProfit: netWin,
              summaryText: netWin > 0 ? `+${netWin.toLocaleString()}` : netWin < 0 ? `-${Math.abs(netWin).toLocaleString()}` : '0',
            };
          });

          updateMpRoundSettlement(roundResultsList);
        }, 3500);
        return;
      }
    }

    const normalizedBets = normalizeRouletteBetsBeforeSpin();
    const totalWager = normalizedBets.reduce((s, b) => s + b.wager, 0);
    if (totalWager < currentRouletteTier.minBet) {
      setRouletteError(`Minimum total wager for this table tier is ${currentRouletteTier.minBet.toLocaleString()}.`);
      return;
    }
    if (totalWager > bankroll) {
      setRouletteError('Total wagers exceed bankroll.');
      return;
    }

    setRouletteSpinning(true);
    setWinningNumber(null);
    setRouletteResultBanner(null);
    setLastRouletteBets(JSON.parse(JSON.stringify(normalizedBets)));

    const activeNumbers = isUnfair ? AMERICAN_ROULETTE_NUMBERS : ROULETTE_NUMBERS;
    const totalPockets = activeNumbers.length;
    const randomIndex = Math.floor(Math.random() * totalPockets);
    const winningNum = activeNumbers[randomIndex];

    const pocketAngle = 360 / totalPockets;
    const targetMod = ((totalPockets - randomIndex) % totalPockets) * pocketAngle;
    const currentMod = wheelAngle % 360;
    let diff = targetMod - currentMod;
    if (diff < 0) diff += 360;

    const nextAngle = wheelAngle + 5 * 360 + diff;
    setWheelAngle(nextAngle);

    setTimeout(() => {
      setWinningNumber(winningNum);
      setRouletteSpinning(false);

      let totalPayout = 0;

      normalizedBets.forEach((b) => {
        if (b.numbers.map(String).includes(String(winningNum))) {
          let multiplier = 0;
          if (b.type === 'straight') multiplier = 35;
          else if (b.type === 'split') multiplier = 17;
          else if (b.type === 'street' || b.type === 'trio') multiplier = 11;
          else if (b.type === 'corner' || b.type === 'first4') multiplier = 8;
          else if (b.type === 'basket') multiplier = 6;
          else if (b.type === 'sixline') multiplier = 5;
          else if (b.type === 'dozen' || b.type === 'column') multiplier = 2;
          else if (b.type === 'evenmoney') multiplier = 1;

          const winAmount = Math.round(b.wager * (multiplier + 1));
          totalPayout += winAmount;
        }
      });

      const netWin = Math.round(totalPayout - totalWager);
      const newBal = Math.round(bankroll + netWin);
      updateSessionStats(netWin, newBal, {
        checkBust: true,
        incrementRound: true,
        mainNetDelta: netWin,
        sideNetDelta: 0,
        gameKey: 'roulette',
      });
      setRouletteHistory((prev) => [winningNum, ...prev].slice(0, 18));

      if (netWin > 0) {
        setRouletteResultBanner({ type: 'win', text: `Winning Number: ${winningNum} (${isRedNumber(winningNum) ? 'Red' : (winningNum === 0 || winningNum === '00') ? 'Green' : 'Black'}) — You Won +${netWin.toLocaleString()}!` });
      } else if (totalPayout > 0) {
        setRouletteResultBanner({ type: 'push', text: `Winning Number: ${winningNum} — Returned ${totalPayout.toLocaleString()}` });
      } else {
        setRouletteResultBanner({ type: 'loss', text: `Winning Number: ${winningNum} — No Hits (-${totalWager.toLocaleString()})` });
      }
    }, 3500);
  };

  // ==========================================
  // BACCARAT HANDLERS & SUSPENSEFUL DEALING
  // ==========================================
  const handleBaccaratMainInputChange = (side, text) => {
    if (baccaratDealing) return;
    const rawVal = parseBetInput(text);
    const totalOthers = baccaratPairSide.wager + baccaratDragonSide.wager + baccaratBigSmallSide.wager;
    const maxAllowed = Math.min(currentBaccaratTier.maxBet, Math.max(0, bankroll - totalOthers));
    const val = Math.min(rawVal, maxAllowed);

    setBaccaratMainBets({ player: 0, banker: 0, tie: 0, [side]: val });
    setBaccaratInputTexts((prev) => ({
      ...prev,
      player: side === 'player' ? text : '0',
      banker: side === 'banker' ? text : '0',
      tie: side === 'tie' ? text : '0',
    }));
    setBaccaratError('');
  };

  const handleBaccaratMainInputBlur = (side) => {
    if (baccaratDealing) return;
    const rawVal = parseBetInput(baccaratInputTexts[side]);
    const totalOthers = baccaratPairSide.wager + baccaratDragonSide.wager + baccaratBigSmallSide.wager;
    const adjusted = adjustBetToConstraints(rawVal, {
      minBet: currentBaccaratTier.minBet,
      maxBet: currentBaccaratTier.maxBet,
      step: currentBaccaratTier.chips[0],
      maxBankroll: Math.max(0, bankroll - totalOthers),
    });
    setBaccaratMainBets({ player: 0, banker: 0, tie: 0, [side]: adjusted });
    setBaccaratInputTexts((prev) => ({
      ...prev,
      player: side === 'player' ? String(adjusted) : '0',
      banker: side === 'banker' ? String(adjusted) : '0',
      tie: side === 'tie' ? String(adjusted) : '0',
    }));
    setBaccaratError('');
  };

  const handleAddBaccaratMainChip = (side, chipVal) => {
    if (baccaratDealing) return;
    const current = baccaratMainBets[side] || 0;
    const next = current + chipVal;
    if (next > currentBaccaratTier.maxBet) return;

    const totalOthers = baccaratPairSide.wager + baccaratDragonSide.wager + baccaratBigSmallSide.wager;

    if (totalOthers + next > bankroll) return;

    setBaccaratMainBets({ player: 0, banker: 0, tie: 0, [side]: next });
    setBaccaratInputTexts((prev) => ({
      ...prev,
      player: side === 'player' ? String(next) : '0',
      banker: side === 'banker' ? String(next) : '0',
      tie: side === 'tie' ? String(next) : '0',
    }));
    setBaccaratError('');
  };

  const handleMaxBaccaratMain = (side) => {
    if (baccaratDealing) return;
    const totalOthers = baccaratPairSide.wager + baccaratDragonSide.wager + baccaratBigSmallSide.wager;
    const available = Math.max(0, bankroll - totalOthers);
    const maxVal = adjustBetToConstraints(Math.min(currentBaccaratTier.maxBet, available), {
      minBet: currentBaccaratTier.minBet,
      maxBet: currentBaccaratTier.maxBet,
      step: currentBaccaratTier.chips[0],
      maxBankroll: available,
    });

    setBaccaratMainBets({ player: 0, banker: 0, tie: 0, [side]: maxVal });
    setBaccaratInputTexts((prev) => ({
      ...prev,
      player: side === 'player' ? String(maxVal) : '0',
      banker: side === 'banker' ? String(maxVal) : '0',
      tie: side === 'tie' ? String(maxVal) : '0',
    }));
    setBaccaratError('');
  };

  const handleClearSingleBaccaratBet = (side) => {
    if (baccaratDealing) return;
    setBaccaratMainBets((prev) => ({ ...prev, [side]: 0 }));
    setBaccaratInputTexts((prev) => ({ ...prev, [side]: '0' }));
    setBaccaratError('');
  };

  const handleClickBaccaratMainSpot = (side) => {
    if (baccaratDealing) return;
    if (baccaratSelectedChip === 'clear') {
      handleClearSingleBaccaratBet(side);
      return;
    }
    if (baccaratSelectedChip === 'max') {
      handleMaxBaccaratMain(side);
      return;
    }
    handleAddBaccaratMainChip(side, baccaratSelectedChip);
  };

  // Side Bet Handlers with Clear & Input
  const handleClearPairSide = () => {
    if (baccaratDealing) return;
    setBaccaratPairSide({ choice: null, wager: 0 });
    setBaccaratInputTexts((prev) => ({ ...prev, pair: '0' }));
  };

  const handleClearDragonSide = () => {
    if (baccaratDealing) return;
    setBaccaratDragonSide({ choice: null, wager: 0 });
    setBaccaratInputTexts((prev) => ({ ...prev, dragon: '0' }));
  };

  const handleClearBigSmallSide = () => {
    if (baccaratDealing) return;
    setBaccaratBigSmallSide({ choice: null, wager: 0 });
    setBaccaratInputTexts((prev) => ({ ...prev, bigSmall: '0' }));
  };

  const handleBaccaratSideInputChange = (sideKey, text) => {
    if (baccaratDealing) return;
    const rawVal = parseBetInput(text);

    if (sideKey === 'pair') {
      const choice = baccaratPairSide.choice || 'eitherPair';
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratDragonSide.wager + baccaratBigSmallSide.wager
      );
      const maxAllowed = Math.min(currentBaccaratTier.maxBet, Math.max(0, bankroll - totalOthers));
      const val = Math.min(rawVal, maxAllowed);
      setBaccaratPairSide({ choice, wager: val });
      setBaccaratInputTexts((prev) => ({ ...prev, pair: text }));
    } else if (sideKey === 'dragon') {
      const choice = baccaratDragonSide.choice || 'playerDragon';
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratPairSide.wager + baccaratBigSmallSide.wager
      );
      const maxAllowed = Math.min(currentBaccaratTier.maxBet, Math.max(0, bankroll - totalOthers));
      const val = Math.min(rawVal, maxAllowed);
      setBaccaratDragonSide({ choice, wager: val });
      setBaccaratInputTexts((prev) => ({ ...prev, dragon: text }));
    } else if (sideKey === 'bigSmall') {
      const choice = baccaratBigSmallSide.choice || 'small';
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratPairSide.wager + baccaratDragonSide.wager
      );
      const maxAllowed = Math.min(currentBaccaratTier.maxBet, Math.max(0, bankroll - totalOthers));
      const val = Math.min(rawVal, maxAllowed);
      setBaccaratBigSmallSide({ choice, wager: val });
      setBaccaratInputTexts((prev) => ({ ...prev, bigSmall: text }));
    }
    setBaccaratError('');
  };

  const handleBaccaratSideInputBlur = (sideKey) => {
    if (baccaratDealing) return;
    const step = currentBaccaratTier.chips[0];
    const mainSum = baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie;

    if (sideKey === 'pair') {
      const choice = baccaratPairSide.choice || 'eitherPair';
      const totalOthers = mainSum + baccaratDragonSide.wager + baccaratBigSmallSide.wager;
      const adjusted = adjustBetToConstraints(parseBetInput(baccaratInputTexts.pair), {
        minBet: step,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: Math.max(0, bankroll - totalOthers),
      });
      setBaccaratPairSide({ choice: adjusted > 0 ? choice : baccaratPairSide.choice, wager: adjusted });
      setBaccaratInputTexts((prev) => ({ ...prev, pair: String(adjusted) }));
    } else if (sideKey === 'dragon') {
      const choice = baccaratDragonSide.choice || 'playerDragon';
      const totalOthers = mainSum + baccaratPairSide.wager + baccaratBigSmallSide.wager;
      const adjusted = adjustBetToConstraints(parseBetInput(baccaratInputTexts.dragon), {
        minBet: step,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: Math.max(0, bankroll - totalOthers),
      });
      setBaccaratDragonSide({ choice: adjusted > 0 ? choice : baccaratDragonSide.choice, wager: adjusted });
      setBaccaratInputTexts((prev) => ({ ...prev, dragon: String(adjusted) }));
    } else if (sideKey === 'bigSmall') {
      const choice = baccaratBigSmallSide.choice || 'small';
      const totalOthers = mainSum + baccaratPairSide.wager + baccaratDragonSide.wager;
      const adjusted = adjustBetToConstraints(parseBetInput(baccaratInputTexts.bigSmall), {
        minBet: step,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: Math.max(0, bankroll - totalOthers),
      });
      setBaccaratBigSmallSide({ choice: adjusted > 0 ? choice : baccaratBigSmallSide.choice, wager: adjusted });
      setBaccaratInputTexts((prev) => ({ ...prev, bigSmall: String(adjusted) }));
    }
    setBaccaratError('');
  };

  const handleAddBaccaratSideChip = (sideKey, chipVal, forcedChoice = /** @type {string | null} */ (null)) => {
    if (baccaratDealing) return;
    if (sideKey === 'pair') {
      const choice = forcedChoice || baccaratPairSide.choice || 'eitherPair';
      const next = (baccaratPairSide.wager || 0) + chipVal;
      if (next > currentBaccaratTier.maxBet) return;
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratDragonSide.wager + baccaratBigSmallSide.wager
      );
      if (totalOthers + next > bankroll) return;
      setBaccaratPairSide({ choice, wager: next });
      setBaccaratInputTexts((prev) => ({ ...prev, pair: String(next) }));
    } else if (sideKey === 'dragon') {
      const choice = forcedChoice || baccaratDragonSide.choice || 'playerDragon';
      const next = (baccaratDragonSide.wager || 0) + chipVal;
      if (next > currentBaccaratTier.maxBet) return;
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratPairSide.wager + baccaratBigSmallSide.wager
      );
      if (totalOthers + next > bankroll) return;
      setBaccaratDragonSide({ choice, wager: next });
      setBaccaratInputTexts((prev) => ({ ...prev, dragon: String(next) }));
    } else if (sideKey === 'bigSmall') {
      const choice = forcedChoice || baccaratBigSmallSide.choice || 'small';
      const next = (baccaratBigSmallSide.wager || 0) + chipVal;
      if (next > currentBaccaratTier.maxBet) return;
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratPairSide.wager + baccaratDragonSide.wager
      );
      if (totalOthers + next > bankroll) return;
      setBaccaratBigSmallSide({ choice, wager: next });
      setBaccaratInputTexts((prev) => ({ ...prev, bigSmall: String(next) }));
    }
    setBaccaratError('');
  };

  const handleMaxBaccaratSide = (sideKey, forcedChoice = /** @type {string | null} */ (null)) => {
    if (baccaratDealing) return;
    const step = currentBaccaratTier.chips[0];
    if (sideKey === 'pair') {
      const choice = forcedChoice || baccaratPairSide.choice || 'eitherPair';
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratDragonSide.wager + baccaratBigSmallSide.wager
      );
      const available = Math.max(0, bankroll - totalOthers);
      const maxVal = adjustBetToConstraints(Math.min(currentBaccaratTier.maxBet, available), {
        minBet: step,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: available,
      });
      setBaccaratPairSide({ choice, wager: maxVal });
      setBaccaratInputTexts((prev) => ({ ...prev, pair: String(maxVal) }));
    } else if (sideKey === 'dragon') {
      const choice = forcedChoice || baccaratDragonSide.choice || 'playerDragon';
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratPairSide.wager + baccaratBigSmallSide.wager
      );
      const available = Math.max(0, bankroll - totalOthers);
      const maxVal = adjustBetToConstraints(Math.min(currentBaccaratTier.maxBet, available), {
        minBet: step,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: available,
      });
      setBaccaratDragonSide({ choice, wager: maxVal });
      setBaccaratInputTexts((prev) => ({ ...prev, dragon: String(maxVal) }));
    } else if (sideKey === 'bigSmall') {
      const choice = forcedChoice || baccaratBigSmallSide.choice || 'small';
      const totalOthers = (
        baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
        baccaratPairSide.wager + baccaratDragonSide.wager
      );
      const available = Math.max(0, bankroll - totalOthers);
      const maxVal = adjustBetToConstraints(Math.min(currentBaccaratTier.maxBet, available), {
        minBet: step,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: available,
      });
      setBaccaratBigSmallSide({ choice, wager: maxVal });
      setBaccaratInputTexts((prev) => ({ ...prev, bigSmall: String(maxVal) }));
    }
    setBaccaratError('');
  };

  const handleClickBaccaratSideSpot = (sideKey, forcedChoice = /** @type {string | null} */ (null)) => {
    if (baccaratDealing) return;
    if (baccaratSelectedChip === 'clear') {
      if (sideKey === 'pair') handleClearPairSide();
      else if (sideKey === 'dragon') handleClearDragonSide();
      else if (sideKey === 'bigSmall') handleClearBigSmallSide();
      return;
    }
    if (baccaratSelectedChip === 'max') {
      handleMaxBaccaratSide(sideKey, forcedChoice);
      return;
    }
    handleAddBaccaratSideChip(sideKey, baccaratSelectedChip, forcedChoice);
  };

  const handleClearAllBaccaratBets = () => {
    if (baccaratDealing) return;
    setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
    setBaccaratInputTexts({ player: '0', banker: '0', tie: '0', pair: '0', dragon: '0', bigSmall: '0' });
    setBaccaratPairSide({ choice: null, wager: 0 });
    setBaccaratDragonSide({ choice: null, wager: 0 });
    setBaccaratBigSmallSide({ choice: null, wager: 0 });
    setBaccaratError('');
  };

  const handleRebetBaccarat = () => {
    if (baccaratDealing) return;
    const totalLast = baccaratLastMainBets.player + baccaratLastMainBets.banker + baccaratLastMainBets.tie;
    if (totalLast <= 0 || totalLast > bankroll) return;
    setBaccaratMainBets({ ...baccaratLastMainBets });
    setBaccaratInputTexts({
      player: String(baccaratLastMainBets.player || 0),
      banker: String(baccaratLastMainBets.banker || 0),
      tie: String(baccaratLastMainBets.tie || 0),
      pair: '0',
      dragon: '0',
      bigSmall: '0',
    });
  };

  const normalizeBaccaratBetsBeforeDeal = () => {
    const step = currentBaccaratTier.chips[0];
    let rem = bankroll;
    const normMain = {
      player: 0,
      banker: 0,
      tie: 0,
    };
    const activeSide = ['player', 'banker', 'tie'].find((s) => (baccaratMainBets[s] || 0) > 0);
    if (activeSide) {
      const val = adjustBetToConstraints(baccaratMainBets[activeSide], {
        minBet: currentBaccaratTier.minBet,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: rem,
      });
      normMain[activeSide] = val;
      rem = Math.max(0, rem - val);
    }

    const normPairW = adjustBetToConstraints(baccaratPairSide.wager || 0, { minBet: step, maxBet: currentBaccaratTier.maxBet, step, maxBankroll: rem });
    rem = Math.max(0, rem - normPairW);
    const normDragonW = adjustBetToConstraints(baccaratDragonSide.wager || 0, { minBet: step, maxBet: currentBaccaratTier.maxBet, step, maxBankroll: rem });
    rem = Math.max(0, rem - normDragonW);
    const normBigSmallW = adjustBetToConstraints(baccaratBigSmallSide.wager || 0, { minBet: step, maxBet: currentBaccaratTier.maxBet, step, maxBankroll: rem });

    const normPair = { ...baccaratPairSide, wager: normPairW };
    const normDragon = { ...baccaratDragonSide, wager: normDragonW };
    const normBigSmall = { ...baccaratBigSmallSide, wager: normBigSmallW };

    setBaccaratMainBets(normMain);
    setBaccaratPairSide(normPair);
    setBaccaratDragonSide(normDragon);
    setBaccaratBigSmallSide(normBigSmall);
    setBaccaratInputTexts({
      player: String(normMain.player),
      banker: String(normMain.banker),
      tie: String(normMain.tie),
      pair: String(normPairW),
      dragon: String(normDragonW),
      bigSmall: String(normBigSmallW),
    });

    return { normMain, normPair, normDragon, normBigSmall };
  };

  // Suspenseful multi-step Deal sequence
  const handleDealBaccarat = () => {
    if (baccaratDealing) return;

    let normMain = { ...baccaratMainBets };
    let normPair = { ...baccaratPairSide };
    let normDragon = { ...baccaratDragonSide };
    let normBigSmall = { ...baccaratBigSmallSide };

    if (!isMultiplayer || mpStage === 'wager') {
      const normalized = normalizeBaccaratBetsBeforeDeal();
      normMain = normalized.normMain;
      normPair = normalized.normPair;
      normDragon = normalized.normDragon;
      normBigSmall = normalized.normBigSmall;
    }
    const totalMain = normMain.player + normMain.banker + normMain.tie;

    if (isMultiplayer) {
      if (mpStage === 'wager') {
        if (totalMain < currentBaccaratTier.minBet) {
          setBaccaratError(`At least one main bet (Player, Banker, or Tie) must meet table minimum ${currentBaccaratTier.minBet.toLocaleString()}`);
          return;
        }

        const totalAllBets = totalMain + normPair.wager + normDragon.wager + normBigSmall.wager;
        if (totalAllBets > bankroll) {
          setBaccaratError('Total wagers exceed your bankroll.');
          return;
        }

        setBaccaratError('');
        const currentBettor = currentMpBettor;
        const updatedWagersMap = {
          ...mpWagersPerPlayer,
          [currentBettor.id]: {
            mainBets: { ...normMain },
            pairSide: { ...normPair },
            dragonSide: { ...normDragon },
            bigSmallSide: { ...normBigSmall },
            totalAllBets,
          },
        };
        setMpWagersPerPlayer(updatedWagersMap);

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === currentBettor.id) {
                  return { ...p, bankroll: Math.round(p.bankroll - totalAllBets) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (mpCurrentBetIndex < activeBettors.length - 1) {
          setMpCurrentBetIndex((prev) => prev + 1);
          setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
          setBaccaratInputTexts({ player: '0', banker: '0', tie: '0', pair: '0', dragon: '0', bigSmall: '0' });
          setBaccaratPairSide({ choice: null, wager: 0 });
          setBaccaratDragonSide({ choice: null, wager: 0 });
          setBaccaratBigSmallSide({ choice: null, wager: 0 });
          return;
        }

        setMpStage('reveal');
        return;
      }
    }

    if (!isMultiplayer) {
      if (totalMain < currentBaccaratTier.minBet) {
        setBaccaratError(`At least one main bet (Player, Banker, or Tie) must meet table minimum ${currentBaccaratTier.minBet.toLocaleString()}`);
        return;
      }

      const totalAllBets = totalMain + normPair.wager + normDragon.wager + normBigSmall.wager;
      if (totalAllBets > bankroll) {
        setBaccaratError('Total wagers exceed your bankroll.');
        return;
      }
      setBaccaratLastMainBets({ ...normMain });
    }

    const totalAllBets = totalMain + normPair.wager + normDragon.wager + normBigSmall.wager;
    setBaccaratDealing(true);
    setBaccaratError('');
    setBaccaratResultBanner(null);
    setBaccaratSideResults({ pairs: null, dragon: null, bigSmall: null });

    // Step 1: Draw initial 4 cards (Player 1, Banker 1, Player 2, Banker 2)
    const p1 = drawBaccaratCard();
    const b1 = drawBaccaratCard();
    const p2 = drawBaccaratCard();
    const b2 = drawBaccaratCard();

    const pInit = (baccaratCardValue(p1.rank) + baccaratCardValue(p2.rank)) % 10;
    const bInit = (baccaratCardValue(b1.rank) + baccaratCardValue(b2.rank)) % 10;
    const isNatural = pInit >= 8 || bInit >= 8;

    let pCards = [p1, p2];
    let bCards = [b1, b2];

    setBaccaratHandState({
      playerCards: pCards,
      bankerCards: bCards,
      pFinal: pInit,
      bFinal: bInit,
      isNatural,
      winner: null,
      resolved: false,
    });
    setBaccaratDealingStageText('Dealing initial 2 cards...');

    // Function to finalize round
    const finalizeBaccarat = (finalPCards, finalBCards) => {
      const pFinal = baccaratHandTotal(finalPCards);
      const bFinal = baccaratHandTotal(finalBCards);

      let winner = 'tie';
      if (pFinal > bFinal) winner = 'player';
      else if (bFinal > pFinal) winner = 'banker';

      let mainReturns = 0;
      let sideReturns = 0;

      // 1. Main Bet resolution
      const tieMult = isUnfair ? 8 : 9;
      if (winner === 'player') {
        if (normMain.player > 0) mainReturns += normMain.player * 2;
      } else if (winner === 'banker') {
        if (normMain.banker > 0) mainReturns += Math.round(normMain.banker * 1.95);
      } else if (winner === 'tie') {
        if (normMain.tie > 0) mainReturns += normMain.tie * (tieMult + 1);
        // Pushes on tie
        mainReturns += normMain.player;
        mainReturns += normMain.banker;
      }

      // 2. Pairs Side Bet (first 2 cards)
      const pPair = p1.rank === p2.rank;
      const bPair = b1.rank === b2.rank;
      const eitherPair = pPair || bPair;
      let pairProfit = 0;
      let pairDesc = '';
      const pairMult = isUnfair ? 10 : 11;

      if (normPair.wager > 0) {
        if (normPair.choice === 'playerPair') {
          if (pPair) {
            sideReturns += normPair.wager * (pairMult + 1);
            pairProfit = normPair.wager * pairMult;
            pairDesc = 'Player Pair';
          } else {
            pairProfit = -normPair.wager;
            pairDesc = 'No Player Pair';
          }
        } else if (normPair.choice === 'bankerPair') {
          if (bPair) {
            sideReturns += normPair.wager * (pairMult + 1);
            pairProfit = normPair.wager * pairMult;
            pairDesc = 'Banker Pair';
          } else {
            pairProfit = -normPair.wager;
            pairDesc = 'No Banker Pair';
          }
        } else if (normPair.choice === 'eitherPair') {
          if (eitherPair) {
            sideReturns += normPair.wager * 6;
            pairProfit = normPair.wager * 5;
            pairDesc = 'Either Pair';
          } else {
            pairProfit = -normPair.wager;
            pairDesc = 'No Pair';
          }
        }
      }

      // 3. Dragon Bonus Side Bet
      let dragonProfit = 0;
      let dragonDesc = '';
      if (normDragon.wager > 0) {
        const dSide = normDragon.choice;
        const targetWon = (dSide === 'playerDragon' && winner === 'player') || (dSide === 'bankerDragon' && winner === 'banker');
        const targetMargin = dSide === 'playerDragon' ? pFinal - bFinal : bFinal - pFinal;

        if (isNatural) {
          if (targetWon) {
            sideReturns += normDragon.wager * 2;
            dragonProfit = normDragon.wager;
            dragonDesc = 'Natural';
          } else if (pInit === bInit) {
            sideReturns += normDragon.wager;
            dragonProfit = 0;
            dragonDesc = 'Natural Tie';
          } else {
            dragonProfit = -normDragon.wager;
            dragonDesc = 'Natural Loss';
          }
        } else if (targetWon && targetMargin >= 4) {
          let multiplier = 1;
          if (targetMargin === 9) multiplier = 30;
          else if (targetMargin === 8) multiplier = 10;
          else if (targetMargin === 7) multiplier = isUnfair ? 5 : 6;
          else if (targetMargin === 6) multiplier = 4;
          else if (targetMargin === 5) multiplier = 2;
          else if (targetMargin === 4) multiplier = 1;

          sideReturns += normDragon.wager * (multiplier + 1);
          dragonProfit = normDragon.wager * multiplier;
          dragonDesc = `Win by ${targetMargin}`;
        } else {
          dragonProfit = -normDragon.wager;
          dragonDesc = targetWon ? `Win by ${targetMargin}` : 'Loss';
        }
      }

      // 4. Big & Small Side Bet
      let bigSmallProfit = 0;
      let bigSmallDesc = '';
      const totalCardsCount = finalPCards.length + finalBCards.length;
      if (normBigSmall.wager > 0) {
        if (normBigSmall.choice === 'small') {
          if (totalCardsCount === 4) {
            const ret = Math.round(normBigSmall.wager * 2.5);
            sideReturns += ret;
            bigSmallProfit = Math.round(ret - normBigSmall.wager);
            bigSmallDesc = '4 cards';
          } else {
            bigSmallProfit = -normBigSmall.wager;
            bigSmallDesc = `${totalCardsCount} cards`;
          }
        } else if (normBigSmall.choice === 'big') {
          if (totalCardsCount === 5 || totalCardsCount === 6) {
            const ret = Math.round(normBigSmall.wager * 1.54);
            sideReturns += ret;
            bigSmallProfit = Math.round(ret - normBigSmall.wager);
            bigSmallDesc = `${totalCardsCount} cards`;
          } else {
            bigSmallProfit = -normBigSmall.wager;
            bigSmallDesc = `${totalCardsCount} cards`;
          }
        }
      }

      if (isMultiplayer) {
        const roundResultsList = activeBettors.map((p) => {
          const pData = mpWagersPerPlayer[p.id];
          if (!pData) return { playerId: p.id, playerName: p.name, totalBet: 0, totalPayout: 0, mainPlaced: 0, mainReturns: 0, mainNet: 0, sidePlaced: 0, sideReturns: 0, sideNet: 0, netProfit: 0, summaryText: 'No bets' };

          let mainReturns = 0;
          const pMain = pData.mainBets || { player: 0, banker: 0, tie: 0 };
          const mainPlaced = (pMain.player || 0) + (pMain.banker || 0) + (pMain.tie || 0);
          const pTotalBet = pData.totalAllBets;

          if (winner === 'player') {
            if (pMain.player > 0) mainReturns += pMain.player * 2;
          } else if (winner === 'banker') {
            if (pMain.banker > 0) mainReturns += Math.round(pMain.banker * 1.95);
          } else if (winner === 'tie') {
            if (pMain.tie > 0) mainReturns += pMain.tie * (tieMult + 1);
            mainReturns += (pMain.player || 0);
            mainReturns += (pMain.banker || 0);
          }

          let sideReturns = 0;
          const sidePlaced = (pData.pairSide?.wager || 0) + (pData.dragonSide?.wager || 0) + (pData.bigSmallSide?.wager || 0);

          const pPair = p1.rank === p2.rank;
          const bPair = b1.rank === b2.rank;
          const eitherPair = pPair || bPair;
          if (pData.pairSide?.wager > 0) {
            if (pData.pairSide.choice === 'playerPair' && pPair) sideReturns += Math.round(pData.pairSide.wager * (pairMult + 1));
            else if (pData.pairSide.choice === 'bankerPair' && bPair) sideReturns += Math.round(pData.pairSide.wager * (pairMult + 1));
            else if (pData.pairSide.choice === 'eitherPair' && eitherPair) sideReturns += Math.round(pData.pairSide.wager * 6);
          }

          if (pData.dragonSide?.wager > 0) {
            const dSide = pData.dragonSide.choice;
            const targetWon = (dSide === 'playerDragon' && winner === 'player') || (dSide === 'bankerDragon' && winner === 'banker');
            const targetMargin = dSide === 'playerDragon' ? pFinal - bFinal : bFinal - pFinal;
            if (isNatural) {
              if (targetWon) sideReturns += pData.dragonSide.wager * 2;
              else if (pInit === bInit) sideReturns += pData.dragonSide.wager;
            } else if (targetWon && targetMargin >= 4) {
              let mult = 1;
              if (targetMargin === 9) mult = 30;
              else if (targetMargin === 8) mult = 10;
              else if (targetMargin === 7) mult = isUnfair ? 5 : 6;
              else if (targetMargin === 6) mult = 4;
              else if (targetMargin === 5) mult = 2;
              else if (targetMargin === 4) mult = 1;
              sideReturns += Math.round(pData.dragonSide.wager * (mult + 1));
            }
          }

          const totalCardsCount = finalPCards.length + finalBCards.length;
          if (pData.bigSmallSide?.wager > 0) {
            if (pData.bigSmallSide.choice === 'small' && totalCardsCount === 4) sideReturns += Math.round(pData.bigSmallSide.wager * 2.5);
            else if (pData.bigSmallSide.choice === 'big' && (totalCardsCount === 5 || totalCardsCount === 6)) sideReturns += Math.round(pData.bigSmallSide.wager * 1.54);
          }

          mainReturns = Math.round(mainReturns);
          sideReturns = Math.round(sideReturns);
          const totalPayout = Math.round(mainReturns + sideReturns);
          const mainNet = Math.round(mainReturns - mainPlaced);
          const sideNet = Math.round(sideReturns - sidePlaced);
          const netProfit = Math.round(totalPayout - pTotalBet);
          return {
            playerId: p.id,
            playerName: p.name,
            totalBet: pTotalBet,
            totalPayout,
            mainPlaced,
            mainReturns,
            mainNet,
            sidePlaced,
            sideReturns,
            sideNet,
            netProfit,
            summaryText: netProfit > 0 ? `+${netProfit.toLocaleString()}` : netProfit < 0 ? `-${Math.abs(netProfit).toLocaleString()}` : '0',
          };
        });

        setBaccaratHandState({
          playerCards: finalPCards,
          bankerCards: finalBCards,
          pFinal,
          bFinal,
          isNatural,
          winner,
          resolved: true,
        });
        setBaccaratDealingStageText('');
        setBaccaratDealing(false);
        updateMpRoundSettlement(roundResultsList);
        return;
      }

      const sidePlaced = normPair.wager + normDragon.wager + normBigSmall.wager;
      const totalPayout = Math.round(mainReturns + sideReturns);
      const mainNetDelta = Math.round(mainReturns - totalMain);
      const sideNetDelta = Math.round(sideReturns - sidePlaced);
      const netProfit = Math.round(totalPayout - totalAllBets);
      const newBal = Math.round(bankroll + netProfit);
      updateSessionStats(netProfit, newBal, {
        checkBust: true,
        incrementRound: true,
        mainNetDelta,
        sideNetDelta,
        gameKey: 'baccarat',
      });

      setBaccaratSideResults({
        pairs: normPair?.wager > 0 ? { choice: normPair.choice, wager: normPair.wager, profit: Math.round(pairProfit), desc: pairDesc } : null,
        dragon: normDragon?.wager > 0 ? { choice: normDragon.choice, wager: normDragon.wager, profit: Math.round(dragonProfit), desc: dragonDesc } : null,
        bigSmall: normBigSmall?.wager > 0 ? { choice: normBigSmall.choice, wager: normBigSmall.wager, profit: Math.round(bigSmallProfit), desc: bigSmallDesc } : null,
      });

      // Roadmap update
      setBaccaratRoadmap((prev) => [
        ...prev.slice(-30),
        { winner, pFinal, bFinal, isNatural, isPair: pPair || bPair },
      ]);

      const winnerText = winner === 'player' ? 'Player Wins!' : winner === 'banker' ? 'Banker Wins!' : 'Tie!';
      const netStr = netProfit > 0 ? `+${netProfit.toLocaleString()}` : netProfit < 0 ? `-${Math.abs(netProfit).toLocaleString()}` : '0';

      setBaccaratResultBanner({
        type: netProfit > 0 ? 'win' : netProfit < 0 ? 'loss' : 'push',
        text: `${winnerText} (Player ${pFinal} vs Banker ${bFinal}${isNatural ? ' · Natural' : ''}) · Net: ${netStr}`,
      });

      setBaccaratHandState({
        playerCards: finalPCards,
        bankerCards: finalBCards,
        pFinal,
        bFinal,
        isNatural,
        winner,
        resolved: true,
      });
      setBaccaratDealingStageText('');
      setBaccaratDealing(false);
    };

    // Suspense sequence timer
    setTimeout(() => {
      if (isNatural) {
        // Natural! Stand immediately.
        setBaccaratDealingStageText('Natural 8 or 9! Hand stands immediately.');
        setTimeout(() => finalizeBaccarat(pCards, bCards), 600);
        return;
      }

      // Check Player Draw
      let p3 = /** @type {any} */ (null);
      if (pInit <= 5) {
        setBaccaratDealingStageText(`Player total is ${pInit} (<= 5). Drawing 3rd card...`);
        setTimeout(() => {
          p3 = drawBaccaratCard();
          pCards = [...pCards, p3];
          const updatedPTotal = baccaratHandTotal(pCards);

          setBaccaratHandState((prev) => ({
            ...prev,
            playerCards: pCards,
            pFinal: updatedPTotal,
          }));

          // Now Check Banker Draw
          setTimeout(() => {
            const p3Val = baccaratCardValue(p3.rank);
            let bDraws = false;
            if (bInit <= 2) bDraws = true;
            else if (bInit === 3) bDraws = p3Val !== 8;
            else if (bInit === 4) bDraws = [2, 3, 4, 5, 6, 7].includes(p3Val);
            else if (bInit === 5) bDraws = [4, 5, 6, 7].includes(p3Val);
            else if (bInit === 6) bDraws = [6, 7].includes(p3Val);
            else bDraws = false;

            if (bDraws) {
              setBaccaratDealingStageText(`Banker draws 3rd card against Player's 3rd card (${p3.rank})...`);
              setTimeout(() => {
                const b3 = drawBaccaratCard();
                bCards = [...bCards, b3];
                const updatedBTotal = baccaratHandTotal(bCards);
                setBaccaratHandState((prev) => ({
                  ...prev,
                  bankerCards: bCards,
                  bFinal: updatedBTotal,
                }));
                setTimeout(() => finalizeBaccarat(pCards, bCards), 800);
              }, 800);
            } else {
              setBaccaratDealingStageText(`Banker stands on ${bInit}.`);
              setTimeout(() => finalizeBaccarat(pCards, bCards), 800);
            }
          }, 800);
        }, 800);
      } else {
        // Player stands on 6 or 7
        setBaccaratDealingStageText(`Player stands on ${pInit}.`);
        setTimeout(() => {
          if (bInit <= 5) {
            setBaccaratDealingStageText(`Banker total is ${bInit} (<= 5). Drawing 3rd card...`);
            setTimeout(() => {
              const b3 = drawBaccaratCard();
              bCards = [...bCards, b3];
              const updatedBTotal = baccaratHandTotal(bCards);
              setBaccaratHandState((prev) => ({
                ...prev,
                bankerCards: bCards,
                bFinal: updatedBTotal,
              }));
              setTimeout(() => finalizeBaccarat(pCards, bCards), 800);
            }, 800);
          } else {
            setBaccaratDealingStageText(`Banker stands on ${bInit}.`);
            setTimeout(() => finalizeBaccarat(pCards, bCards), 800);
          }
        }, 800);
      }
    }, 1000);
  };

  // ==========================================
  // SESSION CREATION & MANAGEMENT
  // ==========================================
  const handleCreateSession = () => {
    let newSession;
    if (sessionCreateTab === 'friends') {
      const startBal = parseBetInput(friendsStartingBankroll) || 1000;
      const validNames = friendNamesList.map((n, i) => n.trim() || `Player ${i + 1}`);
      const players = validNames.map((name, i) => ({
        id: 'p_' + Date.now() + '_' + i,
        name,
        bankroll: startBal,
        initialBankroll: startBal,
        peakBankroll: startBal,
        roundsPlayed: 0,
        biggestWin: 0,
        biggestLoss: 0,
        gameStats: createEmptyGameStats(),
        chipHistory: [startBal],
        status: 'active',
      }));

      let assignedDealer = 'House';
      if (friendsDealerChoice === 'random') {
        const rIdx = Math.floor(Math.random() * players.length);
        assignedDealer = players[rIdx].name;
      } else if (friendsDealerChoice !== 'system') {
        assignedDealer = friendsDealerChoice;
      }

      const name = newSessionNameInput.trim() || 'Casino Night';
      const totalGroupStart = startBal * players.length;
      newSession = {
        id: 'session_' + Date.now(),
        name,
        mode: 'friends',
        bankroll: totalGroupStart,
        initialBankroll: totalGroupStart,
        peakBankroll: totalGroupStart,
        status: 'active',
        startingBankroll: startBal,
        dealerChoice: friendsDealerChoice,
        assignedDealer,
        dealerIsHouse: friendsDealerIsHouse,
        players,
        roundsPlayed: 0,
        gameStats: createEmptyGameStats(),
        chipHistory: [startBal * players.length],
        houseRulesMode: 'fair',
        lastGame: activeGame,
        createdAt: Date.now(),
        lastPlayed: Date.now(),
      };
    } else {
      const name = newSessionNameInput.trim() || `Session ${sessions.length + 1}`;
      newSession = {
        id: 'session_' + Date.now(),
        name,
        mode: 'single',
        bankroll: DEFAULT_STARTING_BANKROLL,
        initialBankroll: DEFAULT_STARTING_BANKROLL,
        peakBankroll: DEFAULT_STARTING_BANKROLL,
        status: 'active',
        biggestWin: 0,
        biggestLoss: 0,
        roundsPlayed: 0,
        gameStats: createEmptyGameStats(),
        chipHistory: [DEFAULT_STARTING_BANKROLL],
        houseRulesMode: 'fair',
        lastGame: activeGame,
        createdAt: Date.now(),
        lastPlayed: Date.now(),
      };
    }

    const updated = [...sessions, newSession];
    setSessions(updated);
    setActiveSessionId(newSession.id);
    setNewSessionNameInput('');
    setMpStage('wager');
    setMpCurrentBetIndex(0);
    setMpCurrentActionIndex(0);
    setMpWagersPerPlayer({});
    setMpRoundResults([]);
    persistCasinoSessions(updated, newSession.id);
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, newSession.id);
    } catch (_) {}
    return newSession;
  };

  const handleSelectSessionAndProceed = (sessionId) => {
    handleSwitchSession(sessionId);
    setShowSessionModal(false);
    setShowGameSelector(true);
  };

  const handleCreateSessionAndProceed = () => {
    const s = handleCreateSession();
    setShowSessionModal(false);
    setShowGameSelector(true);
    return s;
  };

  const handleSwitchSession = (id) => {
    setActiveSessionId(id);
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, id);
    } catch (_) {}
  };

  const handleDeleteSession = (id) => {
    if (sessions.length <= 1) return;
    const filtered = deleteStoredCasinoSession(id);
    setSessions(filtered);
    if (activeSessionId === id && filtered[0]) {
      setActiveSessionId(filtered[0].id);
      try {
        localStorage.setItem(ACTIVE_SESSION_KEY, filtered[0].id);
      } catch (_) {}
    }
  };

  const handleSaveRenameSession = (id) => {
    if (!editingSessionName.trim()) return;
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, name: editingSessionName.trim() } : s));
      persistCasinoSessions(updated, id);
      return updated;
    });
    setEditingSessionId(null);
  };

  const totalMainWager = wagers[0] || 0;
  const totalSideWager = (sideWagers[0]?.pairs || 0) + (sideWagers[0]?.twentyOne || 0) + (sideWagers[0]?.sevens || 0) + (sideWagers[0]?.buster || 0) + (sideWagers[0]?.luckyLucky || 0);
  const totalBjWagerPlaced = totalMainWager + totalSideWager;
  const visibleBjSlots = slots.slice(0, 1);

  const totalBaccaratWagers = baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
    baccaratPairSide.wager + baccaratDragonSide.wager + baccaratBigSmallSide.wager;

  const shortcutDispatchRef = useRef((_e) => {});
  shortcutDispatchRef.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const target = e.target;
    const tag = target?.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
    if (
      showGameSelector ||
      showSessionModal ||
      showBettingLimitsModal ||
      showSideBetRulesModal ||
      showStatsModal ||
      showBustedModal ||
      (isMultiplayer && mpStage === 'results')
    ) {
      return;
    }

    const key = e.key === 'Enter' ? 'enter' : e.key.toLowerCase();

    if (activeGame === 'blackjack') {
      if (key === 'enter') {
        if (gamePhase === 'betting') {
          e.preventDefault();
          handleDeal();
        } else if (gamePhase === 'settled') {
          e.preventDefault();
          handleResetForNextRound();
        }
        return;
      }
      if (key === 's' && gamePhase === 'betting') {
        e.preventDefault();
        handleRebet();
        return;
      }
      if (key === 'i' && gamePhase === 'insurance') {
        e.preventDefault();
        const bjOffer = Boolean(slots[0]?.hands?.[0] && calculateHandTotal(slots[0].hands[0].cards, false).isBlackjack);
        if (bjOffer) handleEvenMoneyDecision(true);
        else handleInsuranceDecision(true, 0);
        return;
      }
      if (gamePhase === 'player_turn') {
        if (key === 'h') {
          e.preventDefault();
          handleHit();
        } else if (key === 's') {
          e.preventDefault();
          handleStand();
        } else if (key === 'd') {
          e.preventDefault();
          handleDouble();
        } else if (key === 'p') {
          e.preventDefault();
          handleSplit();
        } else if (key === 'r') {
          e.preventDefault();
          handleSurrender();
        }
      }
    } else if (activeGame === 'roulette') {
      if (key === 'enter') {
        e.preventDefault();
        handleSpinRoulette();
      } else if (key === 's' && !rouletteSpinning && (!isMultiplayer || mpStage === 'wager')) {
        e.preventDefault();
        handleRebetRoulette();
      }
    } else if (activeGame === 'baccarat') {
      if (key === 'enter') {
        e.preventDefault();
        handleDealBaccarat();
      } else if (key === 's' && !baccaratDealing && (!isMultiplayer || mpStage === 'wager')) {
        e.preventDefault();
        handleRebetBaccarat();
      }
    } else if (activeGame === 'craps') {
      if (key === 'enter') {
        e.preventDefault();
        handleRollCraps();
      } else if (key === 's' && !crapsRolling && (!isMultiplayer || (mpStage === 'wager' && mpCrapsBettingMode === 'editing_player'))) {
        e.preventDefault();
        handleRebetCraps();
      }
    } else if (activeGame === 'ultimateth') {
      if (key === 'enter') {
        if (uthStage === 'betting' && !uthDealing) {
          e.preventDefault();
          handleDealUth();
        } else if (uthStage === 'showdown' && !isMultiplayer && !uthDealing) {
          e.preventDefault();
          handleNextUthHand();
        }
        return;
      }
      if (key === 's' && uthStage === 'betting' && !uthDealing) {
        e.preventDefault();
        handleRebetUth();
      } else if (key === 'b' && !uthDealing && (!isMultiplayer || uthCardsRevealed)) {
        if (uthStage === 'preflop') {
          e.preventDefault();
          handleUthPreflopPlay(4);
        } else if (uthStage === 'flop') {
          e.preventDefault();
          handleUthFlopPlay();
        } else if (uthStage === 'river') {
          e.preventDefault();
          handleUthRiverPlay();
        }
      } else if (key === 'f' && uthStage === 'river' && !uthDealing && (!isMultiplayer || uthCardsRevealed)) {
        e.preventDefault();
        handleUthRiverFold();
      }
    } else if (activeGame === 'threecard') {
      if (key === 'enter') {
        if (tcpStage === 'betting' && !tcpDealing) {
          e.preventDefault();
          handleDealTcp();
        } else if (tcpStage === 'showdown' && !isMultiplayer && !tcpDealing) {
          e.preventDefault();
          handleNextTcpHand();
        }
        return;
      }
      if (key === 's' && tcpStage === 'betting' && !tcpDealing) {
        e.preventDefault();
        handleRebetTcp();
      } else if ((key === 'b' || key === 'p') && tcpStage === 'decision' && !tcpDealing && (!isMultiplayer || tcpCardsRevealed) && tcpBets.ante > 0) {
        e.preventDefault();
        handleTcpPlay();
      } else if (key === 'f' && tcpStage === 'decision' && !tcpDealing && (!isMultiplayer || tcpCardsRevealed) && tcpBets.ante > 0) {
        e.preventDefault();
        handleTcpFold();
      }
    } else if (activeGame === 'videopoker') {
      if (key === 'enter') {
        if ((vpStage === 'betting' || (vpStage === 'settled' && !isMultiplayer)) && !vpDealing) {
          e.preventDefault();
          handleDealVp();
        } else if (vpStage === 'hold' && !vpDealing) {
          e.preventDefault();
          handleDrawVp();
        } else if (vpStage === 'settled' && isMultiplayer && !vpDealing) {
          e.preventDefault();
          handleAdvanceVpMp();
        }
        return;
      }
      if (['1', '2', '3', '4', '5'].includes(key) && !vpDealing) {
        const idx = Number(key) - 1;
        e.preventDefault();
        if (vpStage === 'hold') {
          handleToggleVpHold(idx);
        } else {
          handleSelectVpCoins(idx + 1);
        }
      }
    } else if (activeGame === 'paigow') {
      if (key === 'enter') {
        if (pgStage === 'betting' && !pgDealing) {
          e.preventDefault();
          handleDealPaiGow();
        } else if (pgStage === 'setting' && !pgDealing && (!isMultiplayer || pgCardsRevealed)) {
          const hiCount = pgCardLocations.filter((loc) => loc === 'hi').length;
          const loCount = pgCardLocations.filter((loc) => loc === 'lo').length;
          if (pgDealerAutoPush || (hiCount === 5 && loCount === 2)) {
            e.preventDefault();
            handleSubmitPgHand();
          }
        } else if (pgStage === 'showdown' && !isMultiplayer && !pgDealing) {
          e.preventDefault();
          handleNextPgHand();
        }
        return;
      }
      if (key === 's' && pgStage === 'betting' && !pgDealing) {
        e.preventDefault();
        handleRebetPg();
      } else if (key === 'h' && pgStage === 'setting' && !pgDealing && !pgDealerAutoPush && (!isMultiplayer || pgCardsRevealed)) {
        e.preventDefault();
        handleApplyPgHouseWay();
      } else if (['1', '2', '3', '4', '5', '6', '7'].includes(key) && pgStage === 'setting' && !pgDealing && !pgDealerAutoPush && (!isMultiplayer || pgCardsRevealed)) {
        e.preventDefault();
        handleTogglePgCard(Number(key) - 1);
      }
    } else if (activeGame === 'mississippistud') {
      if (key === 'enter') {
        if (msStage === 'betting' && !msDealing) {
          e.preventDefault();
          handleDealMs();
        } else if (msStage === 'showdown' && !isMultiplayer && !msDealing) {
          e.preventDefault();
          handleNextMsHand();
        }
        return;
      }
      if (key === 's' && msStage === 'betting' && !msDealing) {
        e.preventDefault();
        handleRebetMs();
      } else if (['street3', 'street4', 'street5'].includes(msStage) && !msDealing && (!isMultiplayer || msCardsRevealed)) {
        if (key === '1' || key === '2' || key === '3') {
          e.preventDefault();
          handleMsStreetBet(Number(key));
        } else if (key === 'f') {
          e.preventDefault();
          handleMsFold();
        }
      }
    } else if (activeGame === 'sicbo') {
      if (key === 'enter') {
        e.preventDefault();
        handleRollSicbo();
      } else if (key === 's' && !sicboRolling && (!isMultiplayer || mpStage === 'wager')) {
        e.preventDefault();
        handleRebetSicbo();
      }
    } else if (activeGame === 'keno') {
      if (key === 'enter' && !kenoDrawing && kenoAutoplayMode === 'none') {
        e.preventDefault();
        handleStartKenoDraw();
      } else if (key === 's' && !kenoDrawing && kenoAutoplayMode === 'none' && !isMultiplayer) {
        e.preventDefault();
        handleRebetKeno();
      }
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => shortcutDispatchRef.current?.(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[#051108] text-white flex flex-col justify-between p-2 sm:p-5 select-none relative font-sans overflow-x-hidden">
      {/* GAME SELECTOR MODAL (SHOWN AFTER SESSION IS SELECTED) */}
      {showGameSelector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="bg-[#0e2716] border-2 border-emerald-600/80 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl text-center space-y-4 relative my-auto">
            <button
              type="button"
              onClick={() => {
                setShowTableGamesMenu(false);
                setShowOtherGamesMenu(false);
                setShowGameSelector(false);
                setShowSessionModal(true);
              }}
              className="absolute top-3.5 left-3.5 text-[11px] font-bold text-amber-300 hover:text-white flex items-center gap-1 bg-amber-950/90 px-2.5 py-1.5 rounded-xl border border-amber-600/60 shadow cursor-pointer transition-colors"
            >
              <Layers size={13} /> Change Session
            </button>

            <Link
              to="/"
              className="absolute top-3.5 right-3.5 text-[11px] font-bold text-emerald-300 hover:text-white flex items-center gap-1 bg-emerald-950 px-2.5 py-1.5 rounded-xl border border-emerald-700/60"
            >
              <Home size={13} /> Exit to Home
            </Link>

            <div className="space-y-1.5 pt-7 sm:pt-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/60 text-[11px] text-emerald-300 shadow">
                <Layers size={13} className="text-amber-400" />
                <span>Session: <strong className="text-amber-300">{currentSession?.name || 'Active Session'}</strong></span>
                <span>·</span>
                <span>Bankroll: <strong className="text-emerald-300">{bankroll.toLocaleString()}</strong></span>
              </div>
              <h2 className="text-xl font-black text-amber-300">
                {showTableGamesMenu ? 'Table Games' : showOtherGamesMenu ? 'Other Games' : 'Select Casino Game'}
              </h2>
              <p className="text-[11px] text-emerald-300/80">
                {showTableGamesMenu
                  ? 'Choose a specialty poker table game'
                  : showOtherGamesMenu
                  ? 'Choose Video Poker, Sic Bo, or Keno'
                  : 'Choose a casino game or browse Table & Other Games'}
              </p>
            </div>

            {showTableGamesMenu ? (
              <div className="space-y-3 text-left">
                <button
                  type="button"
                  onClick={() => setShowTableGamesMenu(false)}
                  className="text-xs font-bold text-emerald-300 hover:text-white flex items-center gap-1 bg-[#081c10] px-3 py-1.5 rounded-xl border border-emerald-700/60 cursor-pointer transition-colors"
                >
                  ← Back to All Games
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {/* Ultimate Texas Hold 'Em */}
                  <div
                    onClick={() => handleSelectGame('ultimateth')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                      activeGame === 'ultimateth'
                        ? 'border-emerald-400 bg-gradient-to-br from-[#103822] to-[#082013]'
                        : 'border-emerald-900 bg-[#0a2215] hover:border-emerald-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-black text-white group-hover:text-emerald-300">
                          Ultimate Texas Hold 'Em
                        </span>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 uppercase">
                          52-Cards
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        {isUnfair
                          ? 'Equal Ante/Blind · 3x/4x, 2x, 1x · Trips Flush 6:1.'
                          : 'Equal Ante/Blind · 3x/4x, 2x, 1x · Trips Flush 7:1.'}
                      </p>
                    </div>
                    <div className="mt-2 text-[10px] text-emerald-400 font-bold">Play Hold 'Em →</div>
                  </div>

                  {/* 3 Card Poker */}
                  <div
                    onClick={() => handleSelectGame('threecard')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                      activeGame === 'threecard'
                        ? 'border-teal-400 bg-gradient-to-br from-[#0f3636] to-[#071f20]'
                        : 'border-teal-900 bg-[#071e1f] hover:border-teal-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-black text-white group-hover:text-teal-300">
                          3 Card Poker
                        </span>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-400/30 uppercase">
                          3-Cards
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        Ante & Play (Q+ Qualifies) · Ante Bonus · Pair Plus · 6-Card Bonus (1,000:1).
                      </p>
                    </div>
                    <div className="mt-2 text-[10px] text-teal-300 font-bold">Play 3 Card Poker →</div>
                  </div>

                  {/* Face Up Pai Gow Poker */}
                  <div
                    onClick={() => handleSelectGame('paigow')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                      activeGame === 'paigow'
                        ? 'border-emerald-400 bg-gradient-to-br from-[#0e3828] to-[#061f16]'
                        : 'border-emerald-900 bg-[#061c14] hover:border-emerald-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-black text-white group-hover:text-emerald-300">
                          Face Up Pai Gow
                        </span>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 uppercase">
                          53-Cards
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        {isUnfair
                          ? 'Semi-Wild Joker · Dealer A/K-High Push · 4,000:1 Fortune · 30:1 Ace-High.'
                          : 'Semi-Wild Joker · Dealer Ace-High Auto Push · No Commission 1:1 · Ace-High & Fortune Bonus.'}
                      </p>
                    </div>
                    <div className="mt-2 text-[10px] text-emerald-300 font-bold">Play Pai Gow →</div>
                  </div>

                  {/* Mississippi Stud */}
                  <div
                    onClick={() => handleSelectGame('mississippistud')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                      activeGame === 'mississippistud'
                        ? 'border-amber-400 bg-gradient-to-br from-[#35260b] to-[#1b1305]'
                        : 'border-amber-900 bg-[#1a1306] hover:border-amber-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-black text-white group-hover:text-amber-300">
                          Mississippi Stud
                        </span>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 uppercase">
                          52-Cards
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        {isUnfair
                          ? '3 Streets (1x–3x) · Royal 300:1 · J+ Pays 1:1 · 7–10 Push · 3 Card Bonus.'
                          : '3 Streets (1x–3x) · Royal 500:1 · J+ Pays 1:1 · 6–10 Push · 3 Card Bonus.'}
                      </p>
                    </div>
                    <div className="mt-2 text-[10px] text-amber-300 font-bold">Play Mississippi Stud →</div>
                  </div>
                </div>
              </div>
            ) : showOtherGamesMenu ? (
              <div className="space-y-3 text-left">
                <button
                  type="button"
                  onClick={() => setShowOtherGamesMenu(false)}
                  className="text-xs font-bold text-emerald-300 hover:text-white flex items-center gap-1 bg-[#081c10] px-3 py-1.5 rounded-xl border border-emerald-700/60 cursor-pointer transition-colors"
                >
                  ← Back to All Games
                </button>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {/* Video Poker */}
                  <div
                    onClick={() => handleSelectGame('videopoker')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                      activeGame === 'videopoker'
                        ? 'border-indigo-400 bg-gradient-to-br from-[#161a42] to-[#0b0e26]'
                        : 'border-indigo-900 bg-[#0b0d24] hover:border-indigo-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-black text-white group-hover:text-indigo-300">
                          Video Poker
                        </span>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 uppercase">
                          {isUnfair ? '8/5 JoB' : '9/6 JoB'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        Jacks or Better · 52-Card Draw · 1–5 Coins · 5-Coin Royal Flush Pays 4,000 for 1.
                      </p>
                    </div>
                    <div className="mt-2 text-[10px] text-indigo-300 font-bold">Play Video Poker →</div>
                  </div>

                  {/* Sic Bo */}
                  <div
                    onClick={() => handleSelectGame('sicbo')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                      activeGame === 'sicbo'
                        ? 'border-rose-400 bg-gradient-to-br from-[#3b0d17] to-[#1e060b]'
                        : 'border-rose-900 bg-[#1c070c] hover:border-rose-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-black text-white group-hover:text-rose-300">
                          Sic Bo
                        </span>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-400/30 uppercase">
                          3-Dice
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        {isUnfair
                          ? 'Big/Small & Odd/Even (Lose on Triple) · Specific Triple 150:1 · Any Triple 24:1 · Total 4/17 50:1.'
                          : 'Big/Small & Odd/Even (Lose on Triple) · Specific Triple 180:1 · Any Triple 30:1 · Total 4/17 60:1.'}
                      </p>
                    </div>
                    <div className="mt-2 text-[10px] text-rose-300 font-bold">Play Sic Bo →</div>
                  </div>

                  {/* Keno */}
                  <div
                    onClick={() => handleSelectGame('keno')}
                    className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between sm:col-span-2 ${
                      activeGame === 'keno'
                        ? 'border-violet-400 bg-gradient-to-br from-[#2a1242] to-[#140724]'
                        : 'border-violet-900 bg-[#150826] hover:border-violet-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-black text-white group-hover:text-violet-300">
                          Keno
                        </span>
                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-400/30 uppercase">
                          1–80 Board
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">
                        {isUnfair
                          ? 'Pick 1–10 Spots · 20 Drawn · Quick Pick 5/10 & Autoplay · Max 5,000 for 1.'
                          : 'Pick 1–10 Spots · 20 Drawn · Quick Pick 5/10 & Autoplay · Max 10,000 for 1.'}
                      </p>
                    </div>
                    <div className="mt-2 text-[10px] text-violet-300 font-bold">Play Keno →</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-left">
                {/* Blackjack */}
                <div
                  onClick={() => handleSelectGame('blackjack')}
                  className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                    activeGame === 'blackjack'
                      ? 'border-amber-400 bg-gradient-to-br from-[#143a21] to-[#0c2514]'
                      : 'border-emerald-800 bg-[#092213] hover:border-amber-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-black text-white group-hover:text-amber-300">
                        Blackjack
                      </span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30 uppercase">
                        {isUnfair ? '8-Deck' : '6-Deck'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      {isUnfair
                        ? '6:5 BJ · Dealer Hits Soft 17 · No Resplit Aces · 5 Side Bets.'
                        : '3:2 BJ · Dealer Stands 17 · Late Surrender · DAS · 5 Side Bets.'}
                    </p>
                  </div>
                  <div className="mt-2 text-[10px] text-amber-400 font-bold">Play Blackjack →</div>
                </div>

                {/* Roulette */}
                <div
                  onClick={() => handleSelectGame('roulette')}
                  className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                    activeGame === 'roulette'
                      ? 'border-purple-400 bg-gradient-to-br from-[#2a143a] to-[#180c25]'
                      : 'border-purple-900 bg-[#160a24] hover:border-purple-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-black text-white group-hover:text-purple-300">
                        Roulette
                      </span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-400/30 uppercase">
                        {isUnfair ? 'Double 0' : 'Single 0'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      {isUnfair
                        ? 'American Double Zero (0 & 00) · Basket Bet (6:1) · Splits, Dozens.'
                        : 'European Single Zero (0) · First 4 (8:1) · Splits, Dozens.'}
                    </p>
                  </div>
                  <div className="mt-2 text-[10px] text-purple-300 font-bold">Play Roulette →</div>
                </div>

                {/* Baccarat */}
                <div
                  onClick={() => handleSelectGame('baccarat')}
                  className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                    activeGame === 'baccarat'
                      ? 'border-red-400 bg-gradient-to-br from-[#381014] to-[#20090c]'
                      : 'border-rose-900 bg-[#1d080b] hover:border-red-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-black text-white group-hover:text-red-300">
                        Baccarat
                      </span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-400/30 uppercase">
                        8-Deck
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      {isUnfair
                        ? 'Tie 8:1 · Pairs 10:1 · Dragon Win 7 (5:1) · Big/Small.'
                        : 'Tie 9:1 · Pairs 11:1 · Dragon Win 7 (6:1) · Big/Small.'}
                    </p>
                  </div>
                  <div className="mt-2 text-[10px] text-red-400 font-bold">Play Baccarat →</div>
                </div>

                {/* Craps */}
                <div
                  onClick={() => handleSelectGame('craps')}
                  className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                    activeGame === 'craps'
                      ? 'border-cyan-400 bg-gradient-to-br from-[#102d42] to-[#081824]'
                      : 'border-cyan-900 bg-[#0b1c2b] hover:border-cyan-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-black text-white group-hover:text-cyan-300">
                        Craps
                      </span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 uppercase">
                        2-Dice
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      {isUnfair
                        ? 'Crapless Craps · Place 2-12 · Field 12 (2:1) · Free Odds.'
                        : 'Standard Craps · Pass/Don\'t Pass · Field 12 (3:1) · Free Odds.'}
                    </p>
                  </div>
                  <div className="mt-2 text-[10px] text-cyan-300 font-bold">Play Craps →</div>
                </div>

                {/* Table Games Submenu */}
                <div
                  onClick={() => {
                    setShowOtherGamesMenu(false);
                    setShowTableGamesMenu(true);
                  }}
                  className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                    ['ultimateth', 'threecard', 'paigow', 'mississippistud'].includes(activeGame)
                      ? 'border-teal-400 bg-gradient-to-br from-[#0e3830] to-[#061e1a]'
                      : 'border-teal-900 bg-[#071e19] hover:border-teal-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-black text-white group-hover:text-teal-300">
                        Table Games
                      </span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-400/30 uppercase">
                        4 Games
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      Ultimate Texas Hold 'Em · 3 Card Poker · Face Up Pai Gow · Mississippi Stud.
                    </p>
                  </div>
                  <div className="mt-2 text-[10px] text-teal-300 font-bold">Browse Table Games →</div>
                </div>

                {/* Other Games Submenu */}
                <div
                  onClick={() => {
                    setShowTableGamesMenu(false);
                    setShowOtherGamesMenu(true);
                  }}
                  className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                    ['videopoker', 'sicbo', 'keno'].includes(activeGame)
                      ? 'border-violet-400 bg-gradient-to-br from-[#231245] to-[#110824]'
                      : 'border-violet-900 bg-[#120926] hover:border-violet-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-black text-white group-hover:text-violet-300">
                        Other Games
                      </span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-400/30 uppercase">
                        3 Games
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-snug">
                      Video Poker (Jacks or Better) · Sic Bo (3-Dice) · Keno (1–80 Draw).
                    </p>
                  </div>
                  <div className="mt-2 text-[10px] text-violet-300 font-bold">Browse Other Games →</div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <Link
                to="/"
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs shadow transition-colors text-center"
              >
                ← Exit to Home
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* BUSTED / SESSION COMPLETED MODAL */}
      {showBustedModal && bustedSessionStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="bg-[#1a0808] border-2 border-rose-500/90 rounded-3xl w-full max-w-md p-6 shadow-2xl text-center space-y-5 relative">
            <div className="w-16 h-16 rounded-full bg-rose-500/20 border-2 border-rose-500 flex items-center justify-center text-rose-400 mx-auto shadow-lg">
              <AlertTriangle size={36} />
            </div>

            <div>
              <h2 className="text-2xl font-black text-rose-300">Session Ended: Bankroll Busted</h2>
              <p className="text-xs text-slate-400 mt-1">Your balance reached 0. This session has been moved to Completed Sessions.</p>
            </div>

            {/* Session Stats Grid */}
            <div className="bg-[#0e0404] p-4 rounded-2xl border border-rose-900/60 grid grid-cols-2 gap-3 text-left font-mono text-xs">
              <div>
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Session Name</span>
                <span className="font-bold text-white">{bustedSessionStats.name}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Rounds Played</span>
                <span className="font-bold text-amber-300">{bustedSessionStats.roundsPlayed}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Peak Bankroll</span>
                <span className="font-bold text-emerald-400">{bustedSessionStats.peakBankroll.toLocaleString()}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Biggest Win</span>
                <span className="font-bold text-emerald-400">+{bustedSessionStats.biggestWin.toLocaleString()}</span>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] text-slate-400 uppercase block font-sans">Biggest Loss</span>
                <span className="font-bold text-rose-400">-{bustedSessionStats.biggestLoss.toLocaleString()}</span>
              </div>
            </div>

            <ChipsHistoryChart
              history={bustedSessionStats.chipHistory}
              initialBankroll={bustedSessionStats.initialBankroll || DEFAULT_STARTING_BANKROLL}
              currentBankroll={0}
              roundsPlayed={bustedSessionStats.roundsPlayed || 0}
              compact
            />

            {(() => {
              const summary = summarizeGameStats(bustedSessionStats.gameStats);
              return (
                <div className="bg-[#0e0404] p-3 rounded-2xl border border-rose-900/60 text-left space-y-1.5">
                  <div className="text-[10px] font-black text-rose-300 uppercase tracking-wider">Per-Game Breakdown</div>
                  <div className="grid grid-cols-5 text-[10px] font-bold text-slate-400 border-b border-rose-900/40 pb-1">
                    <span>Game</span>
                    <span className="text-center">Rnds</span>
                    <span className="text-right">Main</span>
                    <span className="text-right">Side</span>
                    <span className="text-right">Total</span>
                  </div>
                  <div className="space-y-1 text-[10px] font-mono">
                    {GAME_KEYS.filter((gk) => summary.byGame[gk].rounds > 0).map((gk) => {
                      const gs = summary.byGame[gk];
                      return (
                        <div key={gk} className="grid grid-cols-5 items-center">
                          <span className="text-slate-200 font-sans font-bold truncate">{GAME_DISPLAY_NAMES[gk]}</span>
                          <span className="text-center text-amber-300">{gs.rounds}</span>
                          <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {gs.mainNet > 0 ? `+${gs.mainNet.toLocaleString()}` : gs.mainNet.toLocaleString()}
                          </span>
                          <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {gs.sideNet > 0 ? `+${gs.sideNet.toLocaleString()}` : gs.sideNet.toLocaleString()}
                          </span>
                          <span className={`text-right font-bold ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {gs.totalNet > 0 ? `+${gs.totalNet.toLocaleString()}` : gs.totalNet.toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                    <div className="grid grid-cols-5 items-center border-t border-rose-900/50 pt-1 font-black">
                      <span className="text-amber-300 font-sans">TOTAL</span>
                      <span className="text-center text-amber-300">{summary.totalRounds}</span>
                      <span className={`text-right ${summary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalMainNet > 0 ? `+${summary.totalMainNet.toLocaleString()}` : summary.totalMainNet.toLocaleString()}
                      </span>
                      <span className={`text-right ${summary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalSideNet > 0 ? `+${summary.totalSideNet.toLocaleString()}` : summary.totalSideNet.toLocaleString()}
                      </span>
                      <span className={`text-right ${summary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalNet > 0 ? `+${summary.totalNet.toLocaleString()}` : summary.totalNet.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowBustedModal(false);
                  handleCreateSessionAndProceed();
                }}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:brightness-110 text-black font-black text-sm shadow cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
              >
                <Plus size={16} /> Start New Session (1,000)
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBustedModal(false);
                  setShowSessionModal(true);
                }}
                className="w-full py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer shadow"
              >
                Select Another Session / View Logs
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SESSION SELECTOR / MANAGER MODAL */}
      {showSessionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="bg-[#0c2214] border-2 border-emerald-500/80 rounded-3xl w-full max-w-xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto">
            {/* Top Navigation */}
            <div className="flex items-center justify-between pb-3 border-b border-emerald-800">
              <Link
                to="/"
                className="text-xs font-bold text-emerald-300 hover:text-white flex items-center gap-1 bg-emerald-950 px-3 py-1.5 rounded-xl border border-emerald-700/60"
              >
                <Home size={14} /> Exit to Home
              </Link>

              <button
                type="button"
                onClick={() => {
                  setShowSessionModal(false);
                  setShowTableGamesMenu(false);
                  setShowOtherGamesMenu(false);
                  setShowGameSelector(true);
                }}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Continue"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-300 font-black text-xl">
                <Layers size={22} className="text-amber-400" />
                <span>Select Casino Session</span>
              </div>
              <p className="text-xs text-emerald-300/80">
                Choose an active session or create a new one (1,000 Starting Bankroll)
              </p>
            </div>

            {/* ACTIVE SESSIONS SECTION */}
            <div className="space-y-2">
              <span className="text-[11px] font-black text-emerald-400 uppercase tracking-wider block">
                Active Sessions ({sessions.filter((s) => s.status !== 'completed').length})
              </span>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {sessions.filter((s) => s.status !== 'completed').map((s) => {
                  const isActive = s.id === activeSessionId;
                  const isEditing = editingSessionId === s.id;
                  const isExpanded = expandedStatsSessionId === s.id;
                  const sSummary = summarizeGameStats(s.gameStats);

                  return (
                    <div
                      key={s.id}
                      onClick={(e) => {
                        const targetEl = /** @type {HTMLElement | null} */ (e.target);
                        if (targetEl?.closest('button') || targetEl?.closest('input')) return;
                        handleSelectSessionAndProceed(s.id);
                      }}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col gap-2 cursor-pointer group ${
                        isActive
                          ? 'border-amber-400 bg-[#0f341c] ring-2 ring-amber-400/40 shadow-lg'
                          : 'border-emerald-800/80 bg-[#081a0e] hover:border-emerald-600 hover:bg-[#0c2615]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editingSessionName}
                                onChange={(e) => setEditingSessionName(e.target.value)}
                                className="bg-black/40 border border-amber-400 rounded px-2 py-0.5 text-xs text-amber-300 font-bold"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRenameSession(s.id)}
                                className="p-1 rounded bg-amber-500 text-black font-bold"
                              >
                                <Check size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-sm text-white group-hover:text-amber-300 transition-colors truncate">
                                {s.name}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingSessionId(s.id);
                                  setEditingSessionName(s.name);
                                }}
                                className="text-slate-400 hover:text-amber-300 cursor-pointer"
                                title="Rename session"
                              >
                                <Edit2 size={12} />
                              </button>
                              {isActive && (
                                <span className="text-[9px] px-1.5 py-0.2 bg-amber-400 text-black font-black rounded uppercase">
                                  Selected
                                </span>
                              )}
                            </div>
                          )}
                          <div className="text-[11px] text-emerald-400 font-mono mt-1">
                            Bankroll: <span className="font-black text-amber-300 text-xs">{s.bankroll.toLocaleString()}</span> · Rounds: {s.roundsPlayed || 0}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedStatsSessionId((prev) => (prev === s.id ? null : s.id));
                            }}
                            className={`px-2.5 py-1.5 rounded-xl font-bold text-xs cursor-pointer border transition-colors ${
                              isExpanded
                                ? 'bg-emerald-600 text-white border-emerald-400'
                                : 'bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border-emerald-700/60'
                            }`}
                          >
                            Stats
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectSessionAndProceed(s.id)}
                            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow transition-transform active:scale-95 flex items-center gap-1"
                          >
                            Play Game →
                          </button>
                          {sessions.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSession(s.id);
                              }}
                              className="p-1.5 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-600/40 cursor-pointer"
                              title="Delete session"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="bg-[#051209] p-2.5 rounded-xl border border-emerald-800/60 text-[10px] space-y-2 cursor-default"
                        >
                          <ChipsHistoryChart
                            history={s.chipHistory}
                            initialBankroll={
                              s.mode === 'friends' && Array.isArray(s.players) && s.players.length > 0
                                ? s.players.reduce((sum, p) => sum + (p.initialBankroll || s.startingBankroll || 1000), 0)
                                : (s.initialBankroll || DEFAULT_STARTING_BANKROLL)
                            }
                            currentBankroll={s.mode === 'friends' ? (s.players || []).reduce((sum, p) => sum + (p.bankroll || 0), 0) : (s.bankroll || 0)}
                            roundsPlayed={s.roundsPlayed || 0}
                            compact
                          />
                          <div className="grid grid-cols-5 font-bold text-emerald-400 border-b border-emerald-900/60 pb-1">
                            <span>Game</span>
                            <span className="text-center">Rounds</span>
                            <span className="text-right">Main P/L</span>
                            <span className="text-right">Side P/L</span>
                            <span className="text-right">Total P/L</span>
                          </div>
                          {GAME_KEYS.filter((gk) => sSummary.byGame[gk].rounds > 0).length === 0 ? (
                            <div className="text-slate-400 font-sans text-center py-1">No games played yet in this session.</div>
                          ) : (
                            GAME_KEYS.filter((gk) => sSummary.byGame[gk].rounds > 0).map((gk) => {
                              const gs = sSummary.byGame[gk];
                              return (
                                <div key={gk} className="grid grid-cols-5 font-mono items-center">
                                  <span className="text-slate-200 font-sans font-semibold">{GAME_DISPLAY_NAMES[gk]}</span>
                                  <span className="text-center text-amber-300">{gs.rounds}</span>
                                  <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {gs.mainNet > 0 ? `+${gs.mainNet.toLocaleString()}` : gs.mainNet.toLocaleString()}
                                  </span>
                                  <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {gs.sideNet > 0 ? `+${gs.sideNet.toLocaleString()}` : gs.sideNet.toLocaleString()}
                                  </span>
                                  <span className={`text-right font-bold ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {gs.totalNet > 0 ? `+${gs.totalNet.toLocaleString()}` : gs.totalNet.toLocaleString()}
                                  </span>
                                </div>
                              );
                            })
                          )}
                          <div className="grid grid-cols-5 font-mono items-center border-t border-emerald-900/60 pt-1 font-black">
                            <span className="text-amber-300 font-sans">TOTAL</span>
                            <span className="text-center text-amber-300">{sSummary.totalRounds}</span>
                            <span className={`text-right ${sSummary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {sSummary.totalMainNet > 0 ? `+${sSummary.totalMainNet.toLocaleString()}` : sSummary.totalMainNet.toLocaleString()}
                            </span>
                            <span className={`text-right ${sSummary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {sSummary.totalSideNet > 0 ? `+${sSummary.totalSideNet.toLocaleString()}` : sSummary.totalSideNet.toLocaleString()}
                            </span>
                            <span className={`text-right ${sSummary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {sSummary.totalNet > 0 ? `+${sSummary.totalNet.toLocaleString()}` : sSummary.totalNet.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CREATE NEW SESSION MODE TOGGLE */}
            <div className="pt-3 border-t border-emerald-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-emerald-400 uppercase tracking-wider block">
                  Create New Session
                </span>
                <div className="flex items-center gap-1 bg-[#06180c] p-1 rounded-xl border border-emerald-700/60">
                  <button
                    type="button"
                    onClick={() => setSessionCreateTab('single')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      sessionCreateTab === 'single'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Single Player
                  </button>
                  <button
                    type="button"
                    onClick={() => setSessionCreateTab('friends')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      sessionCreateTab === 'friends'
                        ? 'bg-amber-500 text-black shadow'
                        : 'text-slate-400 hover:text-amber-300'
                    }`}
                  >
                    <Users size={14} /> Play with Friends
                  </button>
                </div>
              </div>

              {sessionCreateTab === 'single' ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="New session name (starts at 1,000)..."
                    value={newSessionNameInput}
                    onChange={(e) => setNewSessionNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateSessionAndProceed();
                    }}
                    className="flex-1 bg-[#06180c] border border-emerald-700/60 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={handleCreateSessionAndProceed}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:brightness-110 text-black font-black text-xs flex items-center gap-1 cursor-pointer shadow"
                  >
                    <Plus size={14} /> Create & Play
                  </button>
                </div>
              ) : (
                /* PLAY WITH FRIENDS SETUP */
                <div className="bg-[#071d0e] p-4 rounded-2xl border border-amber-500/50 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-amber-300 uppercase block mb-1">
                        Session Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Casino Night"
                        value={newSessionNameInput}
                        onChange={(e) => setNewSessionNameInput(e.target.value)}
                        className="w-full bg-[#041209] border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-amber-300 uppercase block mb-1">
                        Starting Bankroll per Player
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 1000, 500, 2500"
                        value={friendsStartingBankroll}
                        onChange={(e) => setFriendsStartingBankroll(e.target.value)}
                        className="w-full bg-[#041209] border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  {/* FRIEND NAMES INPUT LIST */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold text-amber-300 uppercase">
                        Players ({friendNamesList.length})
                      </label>
                      {friendNamesList.length < 6 && (
                        <button
                          type="button"
                          onClick={() => setFriendNamesList((prev) => [...prev, `Player ${prev.length + 1}`])}
                          className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                        >
                          <UserPlus size={12} /> Add Friend
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {friendNamesList.map((name, idx) => (
                        <div key={idx} className="flex items-center gap-1 bg-[#041209] p-1.5 rounded-xl border border-amber-900/40">
                          <span className="text-[10px] text-amber-400 font-bold px-1.5">{idx + 1}.</span>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => {
                              const updated = [...friendNamesList];
                              updated[idx] = e.target.value;
                              setFriendNamesList(updated);
                            }}
                            className="flex-1 bg-transparent text-xs text-white focus:outline-none font-bold"
                          />
                          {friendNamesList.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setFriendNamesList((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-rose-400 p-1 hover:text-rose-300 cursor-pointer"
                              title="Remove player"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SELECT DEALER */}
                  <div className="space-y-1 pt-1">
                    <label className="text-[10px] font-bold text-amber-300 uppercase block">
                      Select Dealer
                    </label>
                    <select
                      value={friendsDealerChoice}
                      onChange={(e) => setFriendsDealerChoice(e.target.value)}
                      className="w-full bg-[#041209] border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs font-bold text-amber-300 focus:outline-none cursor-pointer"
                    >
                      <option value="system">House</option>
                      <option value="random">Random Player</option>
                      {friendNamesList.map((n, i) => {
                        const val = n.trim() || `Player ${i + 1}`;
                        return (
                          <option key={i} value={val}>
                            {val}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* DEALER HOUSE BANKROLL SETTING (DEFAULT ON) */}
                  <div className="pt-2 border-t border-amber-900/40 space-y-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={friendsDealerIsHouse}
                        onChange={(e) => setFriendsDealerIsHouse(e.target.checked)}
                        className="w-4 h-4 rounded text-amber-500 bg-black/40 border-amber-500/50 focus:ring-0 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-amber-200">
                        Dealer acts as House (Dealer pays wins & collects player losses)
                      </span>
                    </label>
                    <p className="text-[10px] text-slate-400 leading-relaxed ml-6">
                      Default ON. When ON, non-dealer player wins come out of the Dealer player's bankroll and losses go to the Dealer. When OFF, the system house handles all payouts.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateSessionAndProceed}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-xs shadow-lg cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Users size={14} /> Start Friends Session →
                  </button>
                </div>
              )}
            </div>

            {/* BUTTON TO PROCEED WITH CURRENT ACTIVE SESSION */}
            {currentSession && currentSession.bankroll > 0 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSessionModal(false);
                    setShowTableGamesMenu(false);
                    setShowOtherGamesMenu(false);
                    setShowGameSelector(true);
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-2"
                >
                  Continue to Select Game ({currentSession.name} · {bankroll.toLocaleString()}) →
                </button>
              </div>
            )}

            {/* COMPLETED / BUSTED SESSIONS SECTION */}
            {sessions.some((s) => s.status === 'completed') && (
              <div className="pt-3 border-t border-emerald-800/80 space-y-2">
                <span className="text-[11px] font-black text-rose-400 uppercase tracking-wider block">
                  Completed / Busted Sessions ({sessions.filter((s) => s.status === 'completed').length})
                </span>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {sessions.filter((s) => s.status === 'completed').map((s) => {
                    const isExpanded = expandedStatsSessionId === s.id;
                    const sSummary = summarizeGameStats(s.gameStats);
                    return (
                      <div
                        key={s.id}
                        className="p-2.5 rounded-xl border border-rose-950 bg-[#160808] flex flex-col gap-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-200 truncate">{s.name}</span>
                              <span className="text-[8px] px-1 bg-rose-900/60 text-rose-300 rounded uppercase font-bold">Busted 0</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {s.roundsPlayed || 0} rounds · Peak: {s.peakBankroll?.toLocaleString() || DEFAULT_STARTING_BANKROLL} · Best: +{s.biggestWin?.toLocaleString() || 0}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExpandedStatsSessionId((prev) => (prev === s.id ? null : s.id))}
                              className={`px-2 py-1 rounded-lg font-bold text-[10px] cursor-pointer border ${
                                isExpanded
                                  ? 'bg-rose-700 text-white border-rose-400'
                                  : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-800/60'
                              }`}
                            >
                              Stats
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSession(s.id)}
                              className="p-1 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-400 border border-rose-700/40 cursor-pointer"
                              title="Delete log"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="bg-[#0e0404] p-2 rounded-lg border border-rose-900/60 text-[10px] space-y-2">
                            <ChipsHistoryChart
                              history={s.chipHistory}
                              initialBankroll={
                                s.mode === 'friends' && Array.isArray(s.players) && s.players.length > 0
                                  ? s.players.reduce((sum, p) => sum + (p.initialBankroll || s.startingBankroll || 1000), 0)
                                  : (s.initialBankroll || DEFAULT_STARTING_BANKROLL)
                              }
                              currentBankroll={s.mode === 'friends' ? (s.players || []).reduce((sum, p) => sum + (p.bankroll || 0), 0) : (s.bankroll || 0)}
                              roundsPlayed={s.roundsPlayed || 0}
                              compact
                            />
                            <div className="grid grid-cols-5 font-bold text-rose-300 border-b border-rose-900/40 pb-1">
                              <span>Game</span>
                              <span className="text-center">Rounds</span>
                              <span className="text-right">Main P/L</span>
                              <span className="text-right">Side P/L</span>
                              <span className="text-right">Total P/L</span>
                            </div>
                            {GAME_KEYS.filter((gk) => sSummary.byGame[gk].rounds > 0).length === 0 ? (
                              <div className="text-slate-400 font-sans text-center py-1">No games played yet in this session.</div>
                            ) : (
                              GAME_KEYS.filter((gk) => sSummary.byGame[gk].rounds > 0).map((gk) => {
                                const gs = sSummary.byGame[gk];
                                return (
                                  <div key={gk} className="grid grid-cols-5 font-mono items-center">
                                    <span className="text-slate-200 font-sans font-semibold">{GAME_DISPLAY_NAMES[gk]}</span>
                                    <span className="text-center text-amber-300">{gs.rounds}</span>
                                    <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {gs.mainNet > 0 ? `+${gs.mainNet.toLocaleString()}` : gs.mainNet.toLocaleString()}
                                    </span>
                                    <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {gs.sideNet > 0 ? `+${gs.sideNet.toLocaleString()}` : gs.sideNet.toLocaleString()}
                                    </span>
                                    <span className={`text-right font-bold ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {gs.totalNet > 0 ? `+${gs.totalNet.toLocaleString()}` : gs.totalNet.toLocaleString()}
                                    </span>
                                  </div>
                                );
                              })
                            )}
                            <div className="grid grid-cols-5 font-mono items-center border-t border-rose-900/50 pt-1 font-black">
                              <span className="text-amber-300 font-sans">TOTAL</span>
                              <span className="text-center text-amber-300">{sSummary.totalRounds}</span>
                              <span className={`text-right ${sSummary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {sSummary.totalMainNet > 0 ? `+${sSummary.totalMainNet.toLocaleString()}` : sSummary.totalMainNet.toLocaleString()}
                              </span>
                              <span className={`text-right ${sSummary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {sSummary.totalSideNet > 0 ? `+${sSummary.totalSideNet.toLocaleString()}` : sSummary.totalSideNet.toLocaleString()}
                              </span>
                              <span className={`text-right ${sSummary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {sSummary.totalNet > 0 ? `+${sSummary.totalNet.toLocaleString()}` : sSummary.totalNet.toLocaleString()}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BETTING LIMITS MODAL POPUP */}
      {showBettingLimitsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0c2214] border-2 border-amber-500/80 rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4 relative">
            <button
              type="button"
              onClick={() => setShowBettingLimitsModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-amber-300 font-black text-lg border-b border-emerald-800 pb-2">
              <Info size={20} />
              <span>Table Betting Limits & Rules</span>
            </div>

            {activeGame === 'blackjack' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-sm">{currentBjTier.name} ({currentBjTier.minBet.toLocaleString()}-{currentBjTier.maxBet.toLocaleString()})</div>
                  <div>Minimum Main Bet: <span className="text-amber-400 font-bold">{currentBjTier.minBet.toLocaleString()}</span></div>
                  <div>Maximum Main Bet: <span className="text-amber-400 font-bold">{currentBjTier.maxBet.toLocaleString()}</span></div>
                  <div>Shoe: <span className="text-emerald-300 font-bold">{isUnfair ? '8 Decks (Cut 78-104)' : '6 Decks (Cut 52-78)'}</span></div>
                  <div>Chip Denominations: {currentBjTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                </div>

                <div className="space-y-1 text-[11px] text-emerald-300/90 leading-relaxed">
                  <p>• <strong>Blackjack Payout:</strong> {isUnfair ? '6:5' : '3:2'} on initial natural 21.</p>
                  <p>• <strong>Dealer Rule:</strong> {isUnfair ? 'Dealer hits soft 17 (H17). No resplitting Aces.' : 'Dealer stands on all 17s (S17).'}</p>
                  <p>• <strong>Insurance:</strong> Pays 2:1 (strictly 1/2 of main bet when dealer upcard is Ace).</p>
                  <p>• <strong>Double After Split (DAS):</strong> Allowed on any initial 2 cards.</p>
                  <p>• <strong>Split Limit:</strong> Up to 4 split hands per hand slot.</p>
                  <p>• <strong>Late Surrender:</strong> Forfeit half of main bet against dealer non-BJ.</p>
                </div>
              </div>
            ) : activeGame === 'roulette' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#120824] p-3 rounded-xl border border-purple-700/60 font-mono space-y-1">
                  <div className="text-purple-300 font-bold text-sm">{currentRouletteTier.name} ({currentRouletteTier.minBet.toLocaleString()}-{currentRouletteTier.maxBet.toLocaleString()})</div>
                  <div>Table Minimum Wager: <span className="text-amber-400 font-bold">{currentRouletteTier.minBet.toLocaleString()}</span></div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                  <div className="bg-[#190c33] p-2 rounded-lg border border-purple-900/60">
                    <span className="text-amber-300 font-bold">Straight Up (35:1):</span> Max {getRouletteMaxBet('straight').toLocaleString()} (5x)
                  </div>
                  <div className="bg-[#190c33] p-2 rounded-lg border border-purple-900/60">
                    <span className="text-amber-300 font-bold">Split (17:1):</span> Max {getRouletteMaxBet('split').toLocaleString()} (10x)
                  </div>
                  <div className="bg-[#190c33] p-2 rounded-lg border border-purple-900/60">
                    <span className="text-amber-300 font-bold">Street / Trio (11:1):</span> Max {getRouletteMaxBet('street').toLocaleString()} (15x)
                  </div>
                  <div className="bg-[#190c33] p-2 rounded-lg border border-purple-900/60">
                    <span className="text-amber-300 font-bold">{isUnfair ? 'Corner (8:1) / Basket (6:1):' : 'Corner / First 4 (8:1):'}</span> Max {getRouletteMaxBet('corner').toLocaleString()} (20x)
                  </div>
                  <div className="bg-[#190c33] p-2 rounded-lg border border-purple-900/60">
                    <span className="text-amber-300 font-bold">Six Line (5:1):</span> Max {getRouletteMaxBet('sixline').toLocaleString()} (30x)
                  </div>
                  <div className="bg-[#190c33] p-2 rounded-lg border border-purple-900/60">
                    <span className="text-amber-300 font-bold">Dozen / Column (2:1):</span> Max {getRouletteMaxBet('dozen').toLocaleString()} (50x)
                  </div>
                  <div className="bg-[#190c33] p-2 rounded-lg border border-purple-900/60 col-span-2">
                    <span className="text-amber-300 font-bold">Even Money (1:1):</span> Max {getRouletteMaxBet('evenmoney').toLocaleString()} (100x)
                  </div>
                </div>
              </div>
            ) : activeGame === 'craps' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 font-mono space-y-1">
                  <div className="text-cyan-300 font-bold text-sm">{currentCrapsTier.name} ({currentCrapsTier.minBet.toLocaleString()}-{currentCrapsTier.maxBet.toLocaleString()})</div>
                  <div>Table Minimum Wager: <span className="text-amber-400 font-bold">{currentCrapsTier.minBet.toLocaleString()}</span></div>
                  <div>Line, Place, Odds & Field Max: <span className="text-amber-400 font-bold">{currentCrapsTier.maxBet.toLocaleString()}</span></div>
                  <div>Hardways & Props Max: <span className="text-amber-400 font-bold">{Math.min(currentCrapsTier.maxBet, currentCrapsTier.minBet * 10).toLocaleString()}</span></div>
                  <div>Bonus Bets Max: <span className="text-amber-400 font-bold">{Math.min(currentCrapsTier.maxBet, currentCrapsTier.minBet * 5).toLocaleString()}</span></div>
                  <div>Chip Denominations: {currentCrapsTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                </div>

                <div className="space-y-1 text-[11px] text-cyan-200/90 leading-relaxed">
                  <p>• <strong>Pass Line:</strong> Wins on Come-Out 7/11, loses on 2/3/12. Come-out establishes Point. Hits Point before 7 wins 1:1.</p>
                  <p>• <strong>Don't Pass:</strong> Wins on Come-Out 2/3, pushes on 12 (Bar 12), loses on 7/11. 7 before Point wins 1:1.</p>
                  <p>• <strong>Free Odds:</strong> True odds added behind Pass Line when Point is set (4/10 = 2:1, 5/9 = 3:2, 6/8 = 6:5).</p>
                  <p>• <strong>Place Bets:</strong> Bet on 4, 5, 6, 8, 9, 10 to hit before 7. Stays on felt across rolls.</p>
                  <p>• <strong>Single-Roll Bets:</strong> Field, Props & Horn bet clear after every single roll.</p>
                </div>
              </div>
            ) : activeGame === 'baccarat' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#24080b] p-3 rounded-xl border border-red-700/60 font-mono space-y-1">
                  <div className="text-red-300 font-bold text-sm">{currentBaccaratTier.name} ({currentBaccaratTier.minBet.toLocaleString()}-{currentBaccaratTier.maxBet.toLocaleString()})</div>
                  <div>Minimum Main Bet: <span className="text-amber-400 font-bold">{currentBaccaratTier.minBet.toLocaleString()}</span></div>
                  <div>Maximum Main Bet: <span className="text-amber-400 font-bold">{currentBaccaratTier.maxBet.toLocaleString()}</span></div>
                  <div>Chip Denominations: {currentBaccaratTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                </div>

                <div className="space-y-1 text-[11px] text-red-200/90 leading-relaxed">
                  <p>• <strong>Player Bet:</strong> Pays 1:1. Pushes on Tie.</p>
                  <p>• <strong>Banker Bet:</strong> Pays 0.95:1 (5% house commission). Pushes on Tie.</p>
                  <p>• <strong>Tie Bet:</strong> {isUnfair ? 'Pays 8:1.' : 'Pays 9:1.'}</p>
                  <p>• <strong>Card Values:</strong> 10, J, Q, K = 0; Ace = 1; 2-9 = face value. Total = sum % 10.</p>
                </div>
              </div>
            ) : activeGame === 'ultimateth' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#0b2416] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-emerald-300 font-bold text-sm">{currentUthTier.name} ({currentUthTier.minBet.toLocaleString()}-{currentUthTier.maxBet.toLocaleString()})</div>
                  <div>Minimum Ante Wager: <span className="text-amber-400 font-bold">{currentUthTier.minBet.toLocaleString()}</span></div>
                  <div>Maximum Ante Wager: <span className="text-amber-400 font-bold">{currentUthTier.maxBet.toLocaleString()}</span></div>
                  <div>Chip Denominations: {currentUthTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                </div>

                <div className="space-y-1 text-[11px] text-emerald-200/90 leading-relaxed">
                  <p>• <strong>Ante & Blind Bets:</strong> Must be equal. Dealer qualifies with Pair or better (otherwise Ante pushes).</p>
                  <p>• <strong>Play Bet Options:</strong> Pre-flop (3x or 4x Ante), Flop (2x Ante), River (1x Ante or Fold).</p>
                  <p>• <strong>Blind Bet Payouts:</strong> Paid when player wins with Straight or better (Royal 500:1, Straight Flush 50:1, Quads 10:1, Full House 3:1, Flush 3:2, Straight 1:1). Pushes on less than Straight or Tie.</p>
                  <p>• <strong>Trips Bet:</strong> Evaluated on player's best 5-card hand (Royal 50:1, Straight Flush 40:1, Quads 30:1, Full House 8:1, Flush {isUnfair ? '6:1' : '7:1'}, Straight {isUnfair ? '5:1' : '4:1'}, Trips 3:1).</p>
                </div>
              </div>
            ) : activeGame === 'videopoker' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#0b0e26] p-3 rounded-xl border border-indigo-700/60 font-mono space-y-1">
                  <div className="text-indigo-300 font-bold text-sm">{currentVpTier.name} (Coin: {currentVpTier.coinValue.toLocaleString()})</div>
                  <div>Coin Value: <span className="text-amber-400 font-bold">{currentVpTier.coinValue.toLocaleString()}</span></div>
                  <div>Wager Range (1–5 Coins): <span className="text-amber-400 font-bold">{currentVpTier.coinValue.toLocaleString()} – {(currentVpTier.coinValue * 5).toLocaleString()}</span></div>
                  <div>Max-Coin Royal Flush (4,000 for 1): <span className="text-amber-400 font-bold">{(currentVpTier.coinValue * 4000).toLocaleString()}</span></div>
                  <div>Deck: <span className="text-indigo-300 font-bold">Standard 52-Card Deck (Fresh Shuffle Each Hand)</span></div>
                </div>

                <div className="space-y-1 text-[11px] text-indigo-200/90 leading-relaxed">
                  <p>• <strong>Coins (1 to 5):</strong> Choose 1 to 5 coins. Betting 5 coins (MAX) unlocks the 4,000-coin Royal Flush jackpot.</p>
                  <p>• <strong>Hold & Draw:</strong> Tap cards to HOLD, then hit Draw. Discarded cards are permanently removed from the 52-card deck so they cannot reappear on the draw.</p>
                  <p>• <strong>For-1 Payouts:</strong> All payouts are FOR 1 (total return includes your wager). A Pair of Jacks or Better returns 1x your bet.</p>
                </div>
              </div>
            ) : activeGame === 'paigow' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#061f16] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-emerald-300 font-bold text-sm">{currentPgTier.name} ({currentPgTier.minBet.toLocaleString()}-{currentPgTier.maxBet.toLocaleString()})</div>
                  <div>Minimum Main Wager: <span className="text-amber-400 font-bold">{currentPgTier.minBet.toLocaleString()}</span></div>
                  <div>Maximum Wager: <span className="text-amber-400 font-bold">{currentPgTier.maxBet.toLocaleString()}</span></div>
                  <div>Chip Denominations: {currentPgTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                  <div>Deck: <span className="text-emerald-300 font-bold">53 Cards (52 Standard + 1 Semi-Wild Joker)</span></div>
                </div>

                <div className="space-y-1 text-[11px] text-emerald-200/90 leading-relaxed">
                  <p>• <strong>Face Up & Auto-Push:</strong> Dealer's 7 cards are dealt face up and split per House Way. If Dealer's best 5-card hand is {isUnfair ? 'Ace-High or King-High' : 'strictly Ace-High'} (no pair, straight, or flush), all Main bets automatically push (side bets still resolve).</p>
                  <p>• <strong>Set 5 Hi & 2 Lo:</strong> Your 5-card Hi hand must beat or tie your 2-card Lo hand (no 2-card flushes/straights in Lo). Submitting Lo &gt; Hi is a Foul (Main bet loses).</p>
                  <p>• <strong>No Commission & Copies:</strong> Winning both Hi and Lo pays 1:1 (no 5% commission). Winning one &amp; losing one pushes. Exact ties ("Copies") go to the Dealer.</p>
                  <p>• <strong>Semi-Wild Joker &amp; Wheel:</strong> Joker completes a Straight, Flush, Straight Flush, or Royal Flush; otherwise it acts strictly as an Ace (4 Aces + Joker = Five Aces). A-2-3-4-5 is the 2nd-highest straight.</p>
                </div>
              </div>
            ) : activeGame === 'mississippistud' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#181105] p-3 rounded-xl border border-amber-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-sm">{currentMsTier.name} ({currentMsTier.minBet.toLocaleString()}-{currentMsTier.maxBet.toLocaleString()})</div>
                  <div>Minimum Ante Wager: <span className="text-amber-400 font-bold">{currentMsTier.minBet.toLocaleString()}</span></div>
                  <div>Maximum Ante / 3 Card Bonus: <span className="text-amber-400 font-bold">{currentMsTier.maxBet.toLocaleString()}</span></div>
                  <div>Chip Denominations: {currentMsTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                  <div>Deck: <span className="text-amber-300 font-bold">Standard 52-Card Deck</span></div>
                </div>

                <div className="space-y-1 text-[11px] text-amber-100/90 leading-relaxed">
                  <p>• <strong>3 Betting Streets:</strong> Receive 2 hole cards face up and 3 face-down community cards. On 3rd, 4th, and 5th Streets, bet 1x, 2x, or 3x your Ante (or Fold).</p>
                  <p>• <strong>Unified Paytable:</strong> Every active wager (Ante + 3rd + 4th + 5th Street) pays the same odds at showdown — Royal Flush {isUnfair ? '300:1' : '500:1'}, Straight Flush 100:1, Quads 40:1, down to Pair of Jacks or Better 1:1.</p>
                  <p>• <strong>Push Range:</strong> Pair of {isUnfair ? '7s–10s' : '6s–10s'} pushes ({isUnfair ? '6s and 2s–5s lose' : '2s–5s lose'}).</p>
                  <p>• <strong>3 Card Bonus:</strong> Evaluated strictly on the 3 community cards (even if you fold your main hand).</p>
                </div>
              </div>
            ) : activeGame === 'sicbo' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#23090f] p-3 rounded-xl border border-rose-700/60 font-mono space-y-1">
                  <div className="text-rose-300 font-bold text-sm">{currentSicboTier.name} ({currentSicboTier.minBet.toLocaleString()}-{currentSicboTier.maxBet.toLocaleString()})</div>
                  <div>Minimum Total Roll Wager: <span className="text-amber-400 font-bold">{currentSicboTier.minBet.toLocaleString()}</span></div>
                  <div>Maximum Per Spot: <span className="text-amber-400 font-bold">{currentSicboTier.maxBet.toLocaleString()}</span></div>
                  <div>Chip Denominations: {currentSicboTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                  <div>Equipment: <span className="text-rose-300 font-bold">3 Six-Sided Dice (Electronic Shaker)</span></div>
                </div>

                <div className="space-y-1 text-[11px] text-rose-100/90 leading-relaxed">
                  <p>• <strong>Triple Rule:</strong> If any Triple (e.g., 2-2-2) is rolled, Big, Small, Odd, and Even bets automatically lose.</p>
                  <p>• <strong>Single Number (1–6):</strong> Pays 1:1 if 1 die matches, 2:1 if 2 dice match, or 3:1 if all 3 dice match.</p>
                  <p>• <strong>Multiple Bets:</strong> Place chips across any combination of outcomes on a single shake.</p>
                </div>
              </div>
            ) : activeGame === 'keno' ? (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#1b0b2d] p-3 rounded-xl border border-violet-700/60 font-mono space-y-1">
                  <div className="text-violet-300 font-bold text-sm">{currentKenoTier.name} ({currentKenoTier.minBet.toLocaleString()}-{currentKenoTier.maxBet.toLocaleString()})</div>
                  <div>Minimum Ticket Wager: <span className="text-amber-400 font-bold">{currentKenoTier.minBet.toLocaleString()}</span></div>
                  <div>Maximum Ticket Wager: <span className="text-amber-400 font-bold">{currentKenoTier.maxBet.toLocaleString()}</span></div>
                  <div>Chip Denominations: {currentKenoTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                  <div>Board &amp; Draw: <span className="text-violet-300 font-bold">80 Numbers · Pick 1–10 Spots · 20 Drawn</span></div>
                </div>

                <div className="space-y-1 text-[11px] text-violet-100/90 leading-relaxed">
                  <p>• <strong>For 1 Payouts:</strong> All Keno payouts are quoted <em>for 1</em> (returned amount includes your stake; e.g. 1 for 1 returns your wager).</p>
                  <p>• <strong>20 Drawn Without Replacement:</strong> Each draw picks 20 unique numbers out of 80 (25% of the board).</p>
                  <p>• <strong>Quick Pick &amp; Autoplay:</strong> Pick 5 or 10 instantly, or run 10/25/continuous automated rounds with optional Skip.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-slate-200">
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 font-mono space-y-1">
                  <div className="text-teal-300 font-bold text-sm">{currentTcpTier.name} ({currentTcpTier.minBet.toLocaleString()}-{currentTcpTier.maxBet.toLocaleString()})</div>
                  <div>Minimum Ante Wager: <span className="text-amber-400 font-bold">{currentTcpTier.minBet.toLocaleString()}</span></div>
                  <div>Maximum Ante Wager: <span className="text-amber-400 font-bold">{currentTcpTier.maxBet.toLocaleString()}</span></div>
                  <div>Pair Plus Max: <span className="text-amber-400 font-bold">{getTcpBetMax('pairPlus').toLocaleString()}</span> · 6-Card Bonus Max: <span className="text-amber-400 font-bold">{getTcpBetMax('sixCard').toLocaleString()}</span></div>
                  <div>Chip Denominations: {currentTcpTier.chips.map((c) => formatChipLabel(c)).join(', ')}</div>
                </div>

                <div className="space-y-1 text-[11px] text-teal-200/90 leading-relaxed">
                  <p>• <strong>Initial Bets:</strong> Place Ante, Pair Plus, 6-Card Bonus, or any combination (side bets can be played without an Ante).</p>
                  <p>• <strong>Play or Fold:</strong> Place Play equal to Ante to challenge the dealer, or Fold to forfeit Ante (side bets still stay live).</p>
                  <p>• <strong>Dealer Qualification:</strong> Dealer qualifies with Queen-high or better. If dealer doesn't qualify, Ante pays 1:1 and Play pushes.</p>
                  <p>• <strong>Ante Bonus:</strong> Paid when Play bet is placed (even on loss or non-qualifying dealer): Straight Flush 5:1, Three of a Kind 4:1, Straight 1:1.</p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowBettingLimitsModal(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* SIDE BET RULES MODAL POPUP */}
      {showSideBetRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0c2214] border-2 border-amber-500/80 rounded-3xl w-full max-w-xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowSideBetRulesModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-amber-300 font-black text-lg border-b border-emerald-800 pb-2">
              <HelpCircle size={20} />
              <span>
                {activeGame === 'baccarat'
                  ? 'Baccarat Side Bets & Payouts'
                  : activeGame === 'craps'
                  ? 'Craps Bets & Payouts Guide'
                  : activeGame === 'ultimateth'
                  ? 'Ultimate Texas Hold \'Em Bets & Payouts'
                  : activeGame === 'threecard'
                  ? '3 Card Poker Side Bets & Payouts'
                  : activeGame === 'videopoker'
                  ? 'Video Poker Paytable (For 1)'
                  : activeGame === 'paigow'
                  ? 'Face Up Pai Gow Side Bets & Payouts'
                  : activeGame === 'mississippistud'
                  ? 'Mississippi Stud Paytable & 3 Card Bonus'
                  : activeGame === 'sicbo'
                  ? 'Sic Bo Bets & Payouts'
                  : activeGame === 'keno'
                  ? `Keno Paytable (${isUnfair ? 'Unfair' : 'Fair'} · All Payouts FOR 1)`
                  : 'Blackjack Side Bets & Payouts'}
              </span>
            </div>

            {activeGame === 'keno' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#150826] p-3 rounded-xl border border-violet-700/60 space-y-2 overflow-x-auto">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-300 font-bold text-sm">
                      {isUnfair ? 'Unfair Rules Paytable' : 'Fair Rules Paytable'}
                    </span>
                    <span className="text-[10px] font-mono text-violet-300">All payouts FOR 1</span>
                  </div>
                  <table className="w-full text-[10px] font-mono text-right border-collapse">
                    <thead>
                      <tr className="border-b border-violet-800/80 text-violet-300">
                        <th className="py-1 pr-2 text-left font-sans">Hits</th>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sp) => (
                          <th key={`kph-${sp}`} className="py-1 px-1 text-center">{sp}S</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-violet-900/40">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((hits) => {
                        const t = isUnfair ? KENO_PAYOUTS_UNFAIR : KENO_PAYOUTS_FAIR;
                        return (
                          <tr key={`kpr-${hits}`}>
                            <td className="py-1 pr-2 text-left font-bold text-slate-300">{hits}</td>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sp) => {
                              const val = t[sp]?.[hits];
                              return (
                                <td key={`kpc-${hits}-${sp}`} className={`py-1 px-1 text-center ${val ? 'text-amber-300 font-bold' : 'text-slate-600'}`}>
                                  {hits > sp ? '' : val ? val.toLocaleString() : '—'}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : activeGame === 'baccarat' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#1c080b] p-3 rounded-xl border border-red-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Player Pair & Banker Pair (First 2 Cards)</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Player Pair:</strong> {isUnfair ? '10:1' : '11:1'}</li>
                    <li><strong className="text-amber-300">Banker Pair:</strong> {isUnfair ? '10:1' : '11:1'}</li>
                    <li><strong className="text-amber-300">Either Pair:</strong> 5:1</li>
                  </ul>
                </div>

                <div className="bg-[#1c080b] p-3 rounded-xl border border-red-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Dragon Bonus</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Win by 9 Points:</strong> 30:1</li>
                    <li><strong className="text-amber-300">Win by 8 Points:</strong> 10:1</li>
                    <li><strong className="text-amber-300">Win by 7 Points:</strong> {isUnfair ? '5:1' : '6:1'}</li>
                    <li><strong className="text-amber-300">Win by 6 Points:</strong> 4:1</li>
                    <li><strong className="text-amber-300">Win by 5 Points:</strong> 2:1</li>
                    <li><strong className="text-amber-300">Win by 4 Points:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Natural Winner (8 or 9):</strong> 1:1</li>
                    <li><strong className="text-amber-300">Natural Tie:</strong> PUSH (0)</li>
                  </ul>
                </div>

                <div className="bg-[#1c080b] p-3 rounded-xl border border-red-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Big & Small</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Small (4 cards total dealt):</strong> 1.5:1</li>
                    <li><strong className="text-amber-300">Big (5 or 6 cards total dealt):</strong> 0.54:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'craps' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Line Bets & Free/Lay Odds</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-cyan-300">Pass Line / Come:</strong> 1:1</li>
                    <li><strong className="text-cyan-300">Don't Pass / Don't Come:</strong> 1:1 (Push on 12)</li>
                    <li><strong className="text-cyan-300">Taking Odds (4/10):</strong> 2:1 (Max 3x line bet)</li>
                    <li><strong className="text-cyan-300">Taking Odds (5/9):</strong> 3:2 (Max 4x line bet)</li>
                    <li><strong className="text-cyan-300">Taking Odds (6/8):</strong> 6:5 (Max 5x line bet)</li>
                    <li><strong className="text-cyan-300">Laying Odds (4/10):</strong> 1:2 (Max bet wins 6x line)</li>
                    <li><strong className="text-cyan-300">Laying Odds (5/9):</strong> 2:3 (Max bet wins 6x line)</li>
                    <li><strong className="text-cyan-300">Laying Odds (6/8):</strong> 5:6 (Max bet wins 6x line)</li>
                  </ul>
                </div>

                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">
                    {isUnfair ? '2. Place Bets (Crapless 2-12)' : '2. Place Bets (Stays across rolls)'}
                  </div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    {isUnfair && <li><strong className="text-cyan-300">Place 2 / Place 12:</strong> 11:2</li>}
                    {isUnfair && <li><strong className="text-cyan-300">Place 3 / Place 11:</strong> 11:4</li>}
                    <li><strong className="text-cyan-300">Place 4 / Place 10:</strong> 9:5</li>
                    <li><strong className="text-cyan-300">Place 5 / Place 9:</strong> 7:5</li>
                    <li><strong className="text-cyan-300">Place 6 / Place 8:</strong> 7:6</li>
                  </ul>
                </div>

                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Single-Roll Bets</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-cyan-300">Field (3, 4, 9, 10, 11):</strong> 1:1</li>
                    <li><strong className="text-cyan-300">Field (2):</strong> 2:1</li>
                    <li><strong className="text-cyan-300">Field (12):</strong> {isUnfair ? '2:1' : '3:1'}</li>
                    <li><strong className="text-cyan-300">Any 7:</strong> 4:1</li>
                    <li><strong className="text-cyan-300">Any Craps (2, 3, 12):</strong> 7:1</li>
                    <li><strong className="text-cyan-300">11 or 3:</strong> 15:1</li>
                    <li><strong className="text-cyan-300">2 or 12:</strong> 30:1</li>
                  </ul>
                </div>

                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. Hardways & Bonus Bets</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-cyan-300">Hard 4 / Hard 10:</strong> 7:1</li>
                    <li><strong className="text-cyan-300">Hard 6 / Hard 8:</strong> 9:1</li>
                    <li><strong className="text-cyan-300">All Small (2-6 before 7):</strong> 30:1</li>
                    <li><strong className="text-cyan-300">All Tall (8-12 before 7):</strong> 30:1</li>
                    <li><strong className="text-cyan-300">Make 'Em All (2-6 & 8-12 before 7):</strong> 150:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'ultimateth' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#0b2416] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Trips Side Bet Payouts</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> 50:1</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> 40:1</li>
                    <li><strong className="text-amber-300">Four of a Kind (Quads):</strong> 30:1</li>
                    <li><strong className="text-amber-300">Full House:</strong> 8:1</li>
                    <li><strong className="text-amber-300">Flush:</strong> {isUnfair ? '6:1' : '7:1'}</li>
                    <li><strong className="text-amber-300">Straight:</strong> {isUnfair ? '5:1' : '4:1'}</li>
                    <li><strong className="text-amber-300">Three of a Kind (Trips):</strong> 3:1</li>
                  </ul>
                </div>

                <div className="bg-[#0b2416] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Blind Bet Payouts (When Player Wins)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> 500:1</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> 50:1</li>
                    <li><strong className="text-amber-300">Four of a Kind (Quads):</strong> 10:1</li>
                    <li><strong className="text-amber-300">Full House:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Flush:</strong> 3:2</li>
                    <li><strong className="text-amber-300">Straight:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Less than Straight:</strong> Push (0)</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'threecard' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Ante Bonus (Paid When Playing)</div>
                  <ul className="text-teal-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Straight Flush:</strong> 5:1</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 4:1</li>
                    <li><strong className="text-amber-300">Straight:</strong> 1:1</li>
                  </ul>
                </div>

                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Pair Plus (Player's 3 Cards)</div>
                  <ul className="text-teal-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Mini Royal (A-K-Q Suited):</strong> {isUnfair ? '40:1' : '50:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> {isUnfair ? '35:1' : '40:1'}</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 30:1</li>
                    <li><strong className="text-amber-300">Straight:</strong> {isUnfair ? '5:1' : '6:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Pair:</strong> 1:1</li>
                  </ul>
                </div>

                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. 6-Card Bonus (Best 5-Card Hand of 6)</div>
                  <ul className="text-teal-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> 1,000:1</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> 200:1</li>
                    <li><strong className="text-amber-300">Four of a Kind:</strong> 50:1</li>
                    <li><strong className="text-amber-300">Full House:</strong> {isUnfair ? '20:1' : '25:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> 15:1</li>
                    <li><strong className="text-amber-300">Straight:</strong> 10:1</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 7:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'videopoker' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#0b0e26] p-3 rounded-xl border border-indigo-700/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-amber-300 font-bold text-sm">
                      Jacks or Better ({isUnfair ? '8/5 Unfair' : '9/6 Full Pay'})
                    </span>
                    <span className="text-[10px] font-mono text-indigo-300">All payouts FOR 1</span>
                  </div>
                  <div className="grid grid-cols-6 text-[11px] font-black text-indigo-300 border-b border-indigo-800/80 pb-1 text-right">
                    <span className="text-left">Hand</span>
                    <span>1</span>
                    <span>2</span>
                    <span>3</span>
                    <span>4</span>
                    <span className="text-amber-300">5 MAX</span>
                  </div>
                  <div className="space-y-1 text-[11px] font-mono">
                    {getVpPaytableRows(isUnfair).map((row) => (
                      <div key={row.key} className="grid grid-cols-6 text-right items-center">
                        <span className="text-left font-sans font-bold text-slate-200">{row.label}</span>
                        <span>{row.perCoin}</span>
                        <span>{row.perCoin * 2}</span>
                        <span>{row.perCoin * 3}</span>
                        <span>{row.perCoin * 4}</span>
                        <span className="font-black text-amber-300">{row.fiveCoin.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : activeGame === 'paigow' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#061f16] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Ace-High Side Bet</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Both Player &amp; Dealer Ace-High:</strong> {isUnfair ? '30:1' : '40:1'}</li>
                    <li><strong className="text-amber-300">Dealer Ace-High (No J, Q, K):</strong> 15:1</li>
                    <li><strong className="text-amber-300">Dealer Ace-High (Any):</strong> 5:1</li>
                  </ul>
                </div>

                <div className="bg-[#061f16] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Fortune Bonus (Player's 7 Cards)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">7-Card Straight Flush (No Joker):</strong> {isUnfair ? '4,000:1' : '5,000:1'}</li>
                    <li><strong className="text-amber-300">Royal Flush + Royal Match (Suited K-Q):</strong> 2,000:1</li>
                    <li><strong className="text-amber-300">7-Card Straight Flush (With Joker):</strong> 1,000:1</li>
                    <li><strong className="text-amber-300">Five Aces:</strong> 400:1</li>
                    <li><strong className="text-amber-300">Royal Flush:</strong> 150:1</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> 50:1</li>
                    <li><strong className="text-amber-300">Four of a Kind:</strong> 25:1</li>
                    <li><strong className="text-amber-300">Full House:</strong> 5:1</li>
                    <li><strong className="text-amber-300">Flush:</strong> 4:1</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Straight:</strong> 2:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'mississippistud' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#181105] p-3 rounded-xl border border-amber-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Hand Paytable (All Active Bets)</div>
                  <ul className="text-amber-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> {isUnfair ? '300:1' : '500:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> 100:1</li>
                    <li><strong className="text-amber-300">Four of a Kind:</strong> 40:1</li>
                    <li><strong className="text-amber-300">Full House:</strong> 10:1</li>
                    <li><strong className="text-amber-300">Flush:</strong> 6:1</li>
                    <li><strong className="text-amber-300">Straight:</strong> 4:1</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Two Pair:</strong> 2:1</li>
                    <li><strong className="text-amber-300">Pair of J, Q, K, or A:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Pair of {isUnfair ? '7s–10s' : '6s–10s'}:</strong> Push (0)</li>
                    <li><strong className="text-rose-300">Pair of {isUnfair ? '2s–6s' : '2s–5s'} / High Card:</strong> Lose</li>
                  </ul>
                </div>

                <div className="bg-[#181105] p-3 rounded-xl border border-amber-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. 3 Card Bonus (3 Community Cards Only)</div>
                  <ul className="text-amber-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Mini Royal (A-K-Q Suited):</strong> 50:1</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> 40:1</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 30:1</li>
                    <li><strong className="text-amber-300">Straight:</strong> 6:1</li>
                    <li><strong className="text-amber-300">Flush:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Pair:</strong> 1:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'sicbo' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#23090f] p-3 rounded-xl border border-rose-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main &amp; Single-Number Bets</div>
                  <ul className="text-rose-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Small (Total 4–10) / Big (11–17):</strong> 1:1 (Loses on any Triple)</li>
                    <li><strong className="text-amber-300">Odd / Even:</strong> 1:1 (Loses on any Triple)</li>
                    <li><strong className="text-amber-300">Single Number (1–6):</strong> 1:1 (1 die), 2:1 (2 dice), 3:1 (3 dice)</li>
                    <li><strong className="text-amber-300">Two-Dice Combo:</strong> {isUnfair ? '5:1' : '6:1'}</li>
                    <li><strong className="text-amber-300">Specific Double (Pair):</strong> {isUnfair ? '8:1' : '11:1'}</li>
                    <li><strong className="text-amber-300">Any Triple:</strong> {isUnfair ? '24:1' : '30:1'}</li>
                    <li><strong className="text-amber-300">Specific Triple:</strong> {isUnfair ? '150:1' : '180:1'}</li>
                  </ul>
                </div>

                <div className="bg-[#23090f] p-3 rounded-xl border border-rose-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Total Sum Bets</div>
                  <ul className="text-rose-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Total 4 or 17:</strong> {isUnfair ? '50:1' : '60:1'}</li>
                    <li><strong className="text-amber-300">Total 5 or 16:</strong> {isUnfair ? '18:1' : '30:1'}</li>
                    <li><strong className="text-amber-300">Total 6 or 15:</strong> {isUnfair ? '14:1' : '18:1'}</li>
                    <li><strong className="text-amber-300">Total 7 or 14:</strong> 12:1</li>
                    <li><strong className="text-amber-300">Total 8 or 13:</strong> 8:1</li>
                    <li><strong className="text-amber-300">Total 9, 10, 11, or 12:</strong> 6:1</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Perfect Pairs</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Perfect Pair (Same Rank & Suit):</strong> 25:1</li>
                    <li><strong>Colored Pair (Same Rank & Color):</strong> 12:1</li>
                    <li><strong>Mixed Pair (Same Rank, Diff Color):</strong> 6:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. 21+3 Poker Hand</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Suited Triple:</strong> 100:1</li>
                    <li><strong>Straight Flush:</strong> 40:1</li>
                    <li><strong>Three of a Kind:</strong> 30:1</li>
                    <li><strong>Straight:</strong> 10:1</li>
                    <li><strong>Flush:</strong> 5:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. 777 (Lucky Sevens)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Suited 7-7-7:</strong> 5,000:1</li>
                    <li><strong>Three 7s:</strong> 500:1</li>
                    <li><strong>Suited 7-7:</strong> 100:1</li>
                    <li><strong>Two 7s:</strong> 50:1</li>
                    <li><strong>One 7:</strong> 3:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. Buster Blackjack (Dealer Busts)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>8+ Cards Bust & Player BJ:</strong> 2,000:1</li>
                    <li><strong>8+ Cards Bust:</strong> 250:1</li>
                    <li><strong>7 Cards Bust:</strong> 50:1</li>
                    <li><strong>6 Cards Bust:</strong> 15:1</li>
                    <li><strong>5 Cards Bust:</strong> 4:1</li>
                    <li><strong>3-4 Cards Bust:</strong> 2:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">5. Lucky Lucky</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Suited 7-7-7:</strong> 200:1</li>
                    <li><strong>Unsuited 7-7-7:</strong> 50:1</li>
                    <li><strong>Suited 6-7-8:</strong> 100:1</li>
                    <li><strong>Unsuited 6-7-8:</strong> 30:1</li>
                    <li><strong>Suited 21:</strong> 15:1</li>
                    <li><strong>Unsuited 21:</strong> 3:1</li>
                    <li><strong>19 or 20 Total:</strong> 2:1</li>
                  </ul>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowSideBetRulesModal(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* SESSION STATS MODAL */}
      {showStatsModal && currentSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0c2214] border-2 border-emerald-500/80 rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowStatsModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-amber-300 font-black text-lg border-b border-emerald-800 pb-2">
              <TrendingUp size={20} className="text-emerald-400" />
              <span>Session Stats: {currentSession.name}</span>
            </div>

            {(() => {
              const summary = summarizeGameStats(currentSession.gameStats);
              const mpPlayersList = isMultiplayer && Array.isArray(currentSession.players) ? currentSession.players : [];
              const selectedChartPlayer = statsChartPlayerId && statsChartPlayerId !== 'group'
                ? mpPlayersList.find((p) => p.id === statsChartPlayerId) || null
                : null;
              const chartHistory = selectedChartPlayer ? selectedChartPlayer.chipHistory : currentSession.chipHistory;
              const chartInitial = selectedChartPlayer
                ? (selectedChartPlayer.initialBankroll || currentSession.startingBankroll || 1000)
                : isMultiplayer && mpPlayersList.length > 0
                ? mpPlayersList.reduce((sum, p) => sum + (p.initialBankroll || currentSession.startingBankroll || 1000), 0)
                : (currentSession.initialBankroll || DEFAULT_STARTING_BANKROLL);
              const chartCurrent = selectedChartPlayer
                ? (selectedChartPlayer.bankroll || 0)
                : isMultiplayer
                ? mpPlayersList.reduce((sum, p) => sum + (p.bankroll || 0), 0)
                : (currentSession.bankroll || 0);
              const chartRounds = selectedChartPlayer
                ? (selectedChartPlayer.roundsPlayed || 0)
                : (summary.totalRounds || currentSession.roundsPlayed || 0);

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
                    <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-800/60">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Total Rounds</span>
                      <span className="font-black text-amber-300 text-sm">{summary.totalRounds || currentSession.roundsPlayed || 0}</span>
                    </div>
                    <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-800/60">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Main Bets P/L</span>
                      <span className={`font-black text-sm ${summary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalMainNet > 0 ? `+${summary.totalMainNet.toLocaleString()}` : summary.totalMainNet.toLocaleString()}
                      </span>
                    </div>
                    <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-800/60">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Side Bets P/L</span>
                      <span className={`font-black text-sm ${summary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalSideNet > 0 ? `+${summary.totalSideNet.toLocaleString()}` : summary.totalSideNet.toLocaleString()}
                      </span>
                    </div>
                    <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-800/60">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Total P/L</span>
                      <span className={`font-black text-sm ${summary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalNet > 0 ? `+${summary.totalNet.toLocaleString()}` : summary.totalNet.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* CHIPS OVER TIME GRAPH */}
                  <div className="space-y-2">
                    {mpPlayersList.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setStatsChartPlayerId('group')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                            !selectedChartPlayer
                              ? 'bg-amber-400 text-black border-amber-300'
                              : 'bg-[#06180c] text-emerald-300 border-emerald-800 hover:border-emerald-500'
                          }`}
                        >
                          Table Total
                        </button>
                        {mpPlayersList.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setStatsChartPlayerId(p.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                              selectedChartPlayer?.id === p.id
                                ? 'bg-amber-400 text-black border-amber-300'
                                : 'bg-[#06180c] text-emerald-300 border-emerald-800 hover:border-emerald-500'
                            }`}
                          >
                            {p.name}
                          </button>
                        ))}
                      </div>
                    )}
                    <ChipsHistoryChart
                      history={chartHistory}
                      initialBankroll={chartInitial}
                      currentBankroll={chartCurrent}
                      roundsPlayed={chartRounds}
                    />
                  </div>

                  <div className="bg-[#06180c] p-4 rounded-2xl border border-emerald-700/60 space-y-2">
                    <div className="grid grid-cols-5 text-[11px] font-black text-emerald-400 uppercase border-b border-emerald-800/80 pb-1.5">
                      <span>Game</span>
                      <span className="text-center">Rounds</span>
                      <span className="text-right">Main P/L</span>
                      <span className="text-right">Side P/L</span>
                      <span className="text-right">Total P/L</span>
                    </div>
                    <div className="space-y-1.5 text-xs font-mono">
                      {GAME_KEYS.filter((gk) => summary.byGame[gk].rounds > 0).length === 0 ? (
                        <div className="text-slate-400 font-sans text-center py-2">
                          Play at least 1 round to see per-game stats.
                        </div>
                      ) : (
                        GAME_KEYS.filter((gk) => summary.byGame[gk].rounds > 0).map((gk) => {
                          const gs = summary.byGame[gk];
                          return (
                            <div key={gk} className="grid grid-cols-5 items-center py-0.5">
                              <span className="text-white font-sans font-bold">{GAME_DISPLAY_NAMES[gk]}</span>
                              <span className="text-center text-amber-300 font-bold">{gs.rounds}</span>
                              <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {gs.mainNet > 0 ? `+${gs.mainNet.toLocaleString()}` : gs.mainNet.toLocaleString()}
                              </span>
                              <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {gs.sideNet > 0 ? `+${gs.sideNet.toLocaleString()}` : gs.sideNet.toLocaleString()}
                              </span>
                              <span className={`text-right font-black ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {gs.totalNet > 0 ? `+${gs.totalNet.toLocaleString()}` : gs.totalNet.toLocaleString()}
                              </span>
                            </div>
                          );
                        })
                      )}
                      <div className="grid grid-cols-5 items-center border-t border-emerald-800 pt-2 font-black text-sm">
                        <span className="text-amber-300 font-sans">TOTAL</span>
                        <span className="text-center text-amber-300">{summary.totalRounds}</span>
                        <span className={`text-right ${summary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {summary.totalMainNet > 0 ? `+${summary.totalMainNet.toLocaleString()}` : summary.totalMainNet.toLocaleString()}
                        </span>
                        <span className={`text-right ${summary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {summary.totalSideNet > 0 ? `+${summary.totalSideNet.toLocaleString()}` : summary.totalSideNet.toLocaleString()}
                        </span>
                        <span className={`text-right ${summary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {summary.totalNet > 0 ? `+${summary.totalNet.toLocaleString()}` : summary.totalNet.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isMultiplayer && Array.isArray(currentSession.players) && currentSession.players.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-black text-amber-300 uppercase tracking-wider">Player Breakdown</div>
                      <div className="space-y-2">
                        {currentSession.players.map((p) => {
                          const pSum = summarizeGameStats(p.gameStats);
                          return (
                            <div key={p.id} className="bg-[#071a0e] p-3 rounded-xl border border-emerald-800/60 space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-white">{p.name}</span>
                                <span className="font-mono text-amber-300">Bankroll: {p.bankroll?.toLocaleString()}</span>
                              </div>
                              <div className="grid grid-cols-5 text-[10px] font-bold text-slate-400 border-b border-emerald-900/60 pb-1">
                                <span>Game</span>
                                <span className="text-center">Rnds</span>
                                <span className="text-right">Main P/L</span>
                                <span className="text-right">Side P/L</span>
                                <span className="text-right">Total P/L</span>
                              </div>
                              <div className="space-y-0.5 text-[10px] font-mono">
                                {GAME_KEYS.filter((gk) => pSum.byGame[gk].rounds > 0).map((gk) => {
                                  const gs = pSum.byGame[gk];
                                  return (
                                    <div key={gk} className="grid grid-cols-5 items-center">
                                      <span className="text-slate-300 font-sans">{GAME_DISPLAY_NAMES[gk]}</span>
                                      <span className="text-center text-amber-300">{gs.rounds}</span>
                                      <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {gs.mainNet > 0 ? `+${gs.mainNet.toLocaleString()}` : gs.mainNet.toLocaleString()}
                                      </span>
                                      <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {gs.sideNet > 0 ? `+${gs.sideNet.toLocaleString()}` : gs.sideNet.toLocaleString()}
                                      </span>
                                      <span className={`text-right font-bold ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {gs.totalNet > 0 ? `+${gs.totalNet.toLocaleString()}` : gs.totalNet.toLocaleString()}
                                      </span>
                                    </div>
                                  );
                                })}
                                <div className="grid grid-cols-5 items-center border-t border-emerald-900/50 pt-1 font-black">
                                  <span className="text-amber-300 font-sans">TOTAL</span>
                                  <span className="text-center text-amber-300">{pSum.totalRounds}</span>
                                  <span className={`text-right ${pSum.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {pSum.totalMainNet > 0 ? `+${pSum.totalMainNet.toLocaleString()}` : pSum.totalMainNet.toLocaleString()}
                                  </span>
                                  <span className={`text-right ${pSum.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {pSum.totalSideNet > 0 ? `+${pSum.totalSideNet.toLocaleString()}` : pSum.totalSideNet.toLocaleString()}
                                  </span>
                                  <span className={`text-right ${pSum.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {pSum.totalNet > 0 ? `+${pSum.totalNet.toLocaleString()}` : pSum.totalNet.toLocaleString()}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <button
              type="button"
              onClick={() => setShowStatsModal(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* MULTIPLAYER ROUND SUMMARY & LEADERBOARD MODAL */}
      {isMultiplayer && mpStage === 'results' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="bg-[#0e2216] border-2 border-amber-400 rounded-3xl w-full max-w-xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto text-center">
            <div className="w-14 h-14 rounded-full bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 mx-auto shadow-lg">
              <Trophy size={32} />
            </div>

            <div>
              <h2 className="text-2xl font-black text-amber-300">Round Summary & Leaderboard</h2>
              <p className="text-xs text-emerald-300/80 mt-1">
                Session: <strong className="text-white">{currentSession?.name}</strong> · Game: <strong className="text-amber-300 uppercase">{activeGame}</strong>
              </p>
            </div>

            <div className="bg-[#07180d] p-4 rounded-2xl border border-emerald-700/60 space-y-3 text-left">
              <div className="grid grid-cols-5 text-[11px] font-black text-amber-300 uppercase pb-2 border-b border-emerald-800 text-center">
                <span className="text-left">Player</span>
                <span>Main Bet</span>
                <span>Side Bets</span>
                <span>Total Net</span>
                <span className="text-right">Bankroll</span>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(currentSession?.players || []).map((p) => {
                  const res = mpRoundResults.find((r) => r.playerId === p.id);
                  const isDealer = p.name === currentSession?.assignedDealer;
                  const mainNet = res ? (res.mainNet || 0) : 0;
                  const sideNet = res ? (res.sideNet || 0) : 0;
                  const profit = res ? res.netProfit : (isDealer && isDealerHouseOn ? mpRoundResults.reduce((sum, r) => sum - r.netProfit, 0) : 0);

                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border grid grid-cols-5 items-center text-xs font-bold ${
                        isDealer
                          ? 'bg-amber-950/40 border-amber-500/60'
                          : 'bg-[#0a2012] border-emerald-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-left">
                        <span className="text-white text-sm truncate">{p.name}</span>
                        {isDealer && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400 text-black font-black uppercase flex items-center gap-1 shrink-0">
                            <Crown size={10} /> Dealer
                          </span>
                        )}
                      </div>

                      <div className={`text-center font-mono ${mainNet > 0 ? 'text-emerald-400' : mainNet < 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                        {mainNet > 0 ? `+${mainNet.toLocaleString()}` : mainNet < 0 ? `-${Math.abs(mainNet).toLocaleString()}` : '0'}
                      </div>

                      <div className={`text-center font-mono ${sideNet > 0 ? 'text-emerald-400' : sideNet < 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                        {sideNet > 0 ? `+${sideNet.toLocaleString()}` : sideNet < 0 ? `-${Math.abs(sideNet).toLocaleString()}` : '0'}
                      </div>

                      <div className={`text-center font-mono font-black ${profit > 0 ? 'text-emerald-400' : profit < 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                        {profit > 0 ? `+${profit.toLocaleString()}` : profit < 0 ? `-${Math.abs(profit).toLocaleString()}` : '0'}
                      </div>

                      <div className="text-right font-mono text-amber-300 font-extrabold text-sm">
                        {p.bankroll.toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                clearUthTimeouts();
                clearTcpTimeouts();
                uthDeckRef.current = [];
                uthDealerCardsRef.current = [];
                uthCommunityCardsRef.current = [];
                uthMpPlayersRef.current = {};
                tcpDeckRef.current = [];
                tcpDealerCardsRef.current = [];
                tcpMpPlayersRef.current = {};
                setUthDeck([]);
                setMpStage('wager');
                setMpCurrentBetIndex(0);
                setMpCurrentActionIndex(0);
                setDealerCards([]);
                setSlots([
                  { slotIndex: 0, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
                  { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
                ]);
                setMpPlayerHands({});
                setMpWagersPerPlayer({});
                setWagers([0, 0]);
                setWagerInputTexts(['0', '0']);
                setSideWagers([
                  { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
                  { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
                ]);
                setBjSideInputTexts([
                  { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
                  { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
                ]);
                setRouletteBets([]);
                setRouletteInputTexts({});
                setCrapsInputTexts({});
                setWinningNumber(null);
                setRouletteError('');
                setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
                setBaccaratInputTexts({ player: '0', banker: '0', tie: '0', pair: '0', dragon: '0', bigSmall: '0' });
                setBaccaratPairSide({ choice: null, wager: 0 });
                setBaccaratDragonSide({ choice: null, wager: 0 });
                setBaccaratBigSmallSide({ choice: null, wager: 0 });
                setBaccaratHandState(null);
                setBaccaratSideResults({ pairs: null, dragon: null, bigSmall: null });
                setUthStage('betting');
                setUthResultBanner(null);
                setUthPlayerCards([]);
                setUthDealerCards([]);
                setUthCommunityCards([]);
                setUthPlayerHandEval(null);
                setUthDealerHandEval(null);
                setUthDealerQualifies(false);
                const firstBettor = activeBettors[0];
                const restoredUth = firstBettor
                  ? getRestorableUthBets(uthLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { ante: 0, blind: 0, trips: 0, play: 0 }, texts: { ante: '0', blind: '0', trips: '0' } };
                setUthBets(restoredUth.bets);
                setUthInputTexts(restoredUth.texts);
                setUthMpPlayers({});
                setUthMpQueue([]);
                setUthMpQueueIdx(0);
                setUthCardsRevealed(true);
                setUthError('');
                setUthDealing(false);
                const restoredTcp = firstBettor
                  ? getRestorableTcpBets(tcpLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { ante: 0, pairPlus: 0, sixCard: 0, play: 0 }, texts: { ante: '0', pairPlus: '0', sixCard: '0' } };
                setTcpBets(restoredTcp.bets);
                setTcpInputTexts(restoredTcp.texts);
                setTcpStage('betting');
                setTcpResultBanner(null);
                setTcpPlayerCards([]);
                setTcpDealerCards([]);
                setTcpMpPlayers({});
                setTcpCardsRevealed(true);
                setTcpError('');
                setTcpDealing(false);
                clearVpTimeouts();
                vpDeckRef.current = [];
                vpDealtKeysRef.current = new Set();
                vpMpResultsRef.current = [];
                setVpStage('betting');
                setVpHand([]);
                setVpHeld([false, false, false, false, false]);
                setVpResultBanner(null);
                setVpError('');
                setVpDealing(false);
                clearPgTimeouts();
                pgDeckRef.current = [];
                pgDealerCardsRef.current = [];
                pgMpPlayersRef.current = {};
                setPgMpPlayers({});
                setPgStage('betting');
                setPgPlayerCards([]);
                setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
                setPgDealerCards([]);
                setPgDealerHigh([]);
                setPgDealerLow([]);
                setPgDealerSplitShown(false);
                setPgDealerAutoPush(false);
                setPgDealing(false);
                setPgCardsRevealed(true);
                setPgResultBanner(null);
                setPgError('');
                const firstPgRestored = firstBettor
                  ? getRestorablePgBets(pgLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { main: 0, aceHigh: 0, fortune: 0 }, texts: { main: '0', aceHigh: '0', fortune: '0' } };
                setPgBets(firstPgRestored.bets);
                setPgInputTexts(firstPgRestored.texts);
                clearMsTimeouts();
                msDeckRef.current = [];
                msCommunityCardsRef.current = [];
                msMpPlayersRef.current = {};
                setMsMpPlayers({});
                setMsMpQueue([]);
                setMsMpQueueIdx(0);
                setMsStage('betting');
                setMsPlayerCards([]);
                setMsCommunityCards([]);
                setMsDealing(false);
                setMsCardsRevealed(true);
                setMsResultBanner(null);
                setMsError('');
                const firstMsRestored = firstBettor
                  ? getRestorableMsBets(msLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 }, texts: { ante: '0', bonus3: '0' } };
                setMsBets(firstMsRestored.bets);
                setMsInputTexts(firstMsRestored.texts);
                setGamePhase('betting');
                setResultBanner(null);
                setRouletteResultBanner(null);
                setBaccaratResultBanner(null);
                clearKenoTimers();
                setKenoDrawing(false);
                setKenoDrawnNumbers([]);
                setKenoRevealedCount(0);
                setKenoResultBanner(null);
                setMpPendingKenoResults(null);
                setKenoError('');
                setKenoSelectedSpots([]);
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-2"
            >
              Start Next Round →
            </button>
          </div>
        </div>
      )}

      {/* HEADER BAR */}
      <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-3 flex-wrap bg-[#0c2214] p-3.5 sm:p-4 rounded-2xl border border-emerald-800/60 shadow-2xl z-10">
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            to="/"
            className="p-2 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 transition-colors shadow flex items-center gap-1.5 text-xs font-bold"
            title="Return to Poker Tracker home"
          >
            <Home size={16} /> Home
          </Link>
          <button
            type="button"
            onClick={() => {
              setShowTableGamesMenu(false);
              setShowOtherGamesMenu(false);
              setShowGameSelector(true);
            }}
            className="p-2 rounded-xl bg-amber-950/80 hover:bg-amber-900 border border-amber-600/60 text-amber-300 transition-colors shadow flex items-center gap-1 text-xs font-bold cursor-pointer"
          >
            Switch Game
          </button>

          <div>
            <h1 className="text-base sm:text-xl font-black text-amber-300 flex items-center gap-2 flex-wrap">
              <Coins size={20} className="text-amber-400 shrink-0" />
              {activeGame === 'blackjack' ? (
                <>
                  <span>{isUnfair ? 'Casino Blackjack 6:5' : 'Casino Blackjack 3:2'}</span>
                  <span className="text-[11px] sm:text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-lg border border-emerald-700/60">
                    Shoe: {bjShoeCount} cards (Cut: {bjCutCardRef.current})
                  </span>
                </>
              ) : activeGame === 'roulette' ? (
                <span>{isUnfair ? 'American Roulette (Double Zero 00)' : 'European Roulette (Single Zero 0)'}</span>
              ) : activeGame === 'craps' ? (
                <span>{isUnfair ? 'Crapless Craps (Dice Table)' : 'Craps (Dice Table)'}</span>
              ) : activeGame === 'baccarat' ? (
                <>
                  <span>Baccarat (Punto Banco)</span>
                  <span className="text-[11px] sm:text-xs font-mono font-bold text-red-400 bg-rose-950 px-2 py-0.5 rounded-lg border border-red-700/60">
                    Shoe: {baccaratShoeCount} cards (Cut: {baccaratCutCardRef.current})
                  </span>
                </>
              ) : activeGame === 'ultimateth' ? (
                <span>Ultimate Texas Hold 'Em</span>
              ) : activeGame === 'videopoker' ? (
                <span>Video Poker (Jacks or Better)</span>
              ) : activeGame === 'paigow' ? (
                <span>Face Up Pai Gow Poker</span>
              ) : activeGame === 'mississippistud' ? (
                <span>Mississippi Stud</span>
              ) : activeGame === 'sicbo' ? (
                <span>Sic Bo (3-Dice Table)</span>
              ) : activeGame === 'keno' ? (
                <span>Keno (1–80 Casino Draw)</span>
              ) : (
                <span>3 Card Poker</span>
              )}
            </h1>
            <p className="text-[11px] text-emerald-400/80 font-semibold">
              {activeGame === 'blackjack'
                ? (isUnfair ? 'H17 · 6:5 BJ · No Resplit Aces · DAS · Multi-Side Bets' : 'S17 · 3:2 BJ · DAS · Late Surrender · Multi-Side Bets')
                : activeGame === 'roulette'
                ? (isUnfair ? 'Double Zero 0/00 · Basket Bet 6:1 · Straight, Split, Corner, Street' : 'Single Zero 0 · First 4 8:1 · Straight, Split, Corner, Street')
                : activeGame === 'craps'
                ? (isUnfair ? 'Crapless Craps (2,3,11,12 Points) · Place 2-12 · Field 12 (2:1)' : 'Standard Craps · Pass Line · Free Odds · Place Bets · Field 12 (3:1)')
                : activeGame === 'baccarat'
                ? (isUnfair ? 'Player 1:1 · Banker 0.95:1 · Tie 8:1 · Pairs 10:1 · Dragon Win 7 (5:1)' : 'Player 1:1 · Banker 0.95:1 · Tie 9:1 · Pairs 11:1 · Dragon Win 7 (6:1)')
                : activeGame === 'ultimateth'
                ? (isUnfair ? 'Equal Ante & Blind · Preflop 3x/4x, Flop 2x, River 1x · Trips Flush 6:1, Straight 5:1' : 'Equal Ante & Blind · Preflop 3x/4x, Flop 2x, River 1x · Trips Flush 7:1, Straight 4:1')
                : activeGame === 'videopoker'
                ? (isUnfair ? '8/5 Jacks or Better · 52-Card Draw · Payouts For 1 · 5-Coin Royal 4,000' : '9/6 Jacks or Better · 52-Card Draw · Payouts For 1 · 5-Coin Royal 4,000')
                : activeGame === 'paigow'
                ? (isUnfair
                    ? '53 Cards · Semi-Wild Joker · Dealer A/K-High Push · 4,000:1 7-Card SF · 30:1 Both Ace-High'
                    : '53 Cards · Semi-Wild Joker · Dealer Ace-High Push · No Commission 1:1 · Ace-High & Fortune Bonus')
                : activeGame === 'mississippistud'
                ? (isUnfair
                    ? '3 Streets (1x–3x) · Royal 300:1 · J+ 1:1 · 7–10 Push (6s Lose) · 3 Card Bonus'
                    : '3 Streets (1x–3x) · Royal 500:1 · J+ 1:1 · 6–10 Push · 3 Card Bonus (50:1)')
                : activeGame === 'sicbo'
                ? (isUnfair
                    ? 'Big/Small/Odd/Even 1:1 · Specific Triple 150:1 · Any Triple 24:1 · Total 4/17 50:1'
                    : 'Big/Small/Odd/Even 1:1 · Specific Triple 180:1 · Any Triple 30:1 · Total 4/17 60:1')
                : activeGame === 'keno'
                ? (isUnfair
                    ? 'Pick 1–10 Spots · 20 Drawn · Payouts FOR 1 · Quick Pick 5/10 & Autoplay · Max 5,000'
                    : 'Pick 1–10 Spots · 20 Drawn · Payouts FOR 1 · Quick Pick 5/10 & Autoplay · Max 10,000')
                : 'Ante & Play 1:1 (Q-High Qualifies) · Ante Bonus · Pair Plus · 6-Card Bonus'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Active Session Button */}
          <button
            type="button"
            onClick={() => setShowSessionModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#081a0e] hover:bg-emerald-950 border border-emerald-600/60 text-xs font-bold text-emerald-300 cursor-pointer shadow"
            title="Manage casino sessions"
          >
            <Layers size={14} className="text-amber-400" />
            <span className="truncate max-w-[100px]">{currentSession?.name || 'Session'}</span>
          </button>

          {/* Table Tier Selector */}
          <div className="flex items-center gap-2 bg-[#06180c] px-2.5 sm:px-3 py-1.5 rounded-xl border border-emerald-700/60 max-w-full">
            <span className="text-xs text-emerald-300 font-bold shrink-0">Stakes:</span>
            <select
              value={activeGame === 'blackjack' ? bjTierId : activeGame === 'roulette' ? rouletteTierId : activeGame === 'craps' ? crapsTierId : activeGame === 'baccarat' ? baccaratTierId : activeGame === 'ultimateth' ? uthTierId : activeGame === 'videopoker' ? vpTierId : activeGame === 'paigow' ? pgTierId : activeGame === 'mississippistud' ? msTierId : activeGame === 'sicbo' ? sicboTierId : activeGame === 'keno' ? kenoTierId : tcpTierId}
              onChange={(e) => {
                if (activeGame === 'blackjack') setBjTierId(e.target.value);
                else if (activeGame === 'roulette') setRouletteTierId(e.target.value);
                else if (activeGame === 'craps') setCrapsTierId(e.target.value);
                else if (activeGame === 'baccarat') setBaccaratTierId(e.target.value);
                else if (activeGame === 'ultimateth') setUthTierId(e.target.value);
                else if (activeGame === 'videopoker') setVpTierId(e.target.value);
                else if (activeGame === 'paigow') setPgTierId(e.target.value);
                else if (activeGame === 'mississippistud') setMsTierId(e.target.value);
                else if (activeGame === 'sicbo') setSicboTierId(e.target.value);
                else if (activeGame === 'keno') setKenoTierId(e.target.value);
                else setTcpTierId(e.target.value);
              }}
              disabled={
                (activeGame === 'blackjack' && gamePhase !== 'betting') ||
                (activeGame === 'roulette' && rouletteSpinning) ||
                (activeGame === 'baccarat' && baccaratDealing) ||
                (activeGame === 'craps' && crapsRolling) ||
                (activeGame === 'ultimateth' && (uthDealing || uthStage !== 'betting' || (isMultiplayer && Object.keys(uthMpPlayers).length > 0))) ||
                (activeGame === 'threecard' && (tcpDealing || tcpStage !== 'betting' || (isMultiplayer && Object.keys(tcpMpPlayers).length > 0))) ||
                (activeGame === 'videopoker' && (vpDealing || vpStage === 'hold')) ||
                (activeGame === 'paigow' && (pgDealing || pgStage !== 'betting' || (isMultiplayer && Object.keys(pgMpPlayers).length > 0))) ||
                (activeGame === 'mississippistud' && (msDealing || msStage !== 'betting' || (isMultiplayer && Object.keys(msMpPlayers).length > 0))) ||
                (activeGame === 'sicbo' && sicboRolling) ||
                (activeGame === 'keno' && (kenoDrawing || kenoAutoplayMode !== 'none'))
              }
              className="bg-[#0c2214] border border-emerald-600/60 rounded-lg px-2 py-1 text-xs font-bold text-amber-300 focus:outline-none cursor-pointer disabled:opacity-50 max-w-[175px] sm:max-w-none truncate"
            >
              {(activeGame === 'blackjack' ? BJ_TABLE_TIERS : activeGame === 'roulette' ? ROULETTE_TABLE_TIERS : activeGame === 'craps' ? CRAPS_TABLE_TIERS : activeGame === 'baccarat' ? BACCARAT_TABLE_TIERS : activeGame === 'ultimateth' ? UTH_TABLE_TIERS : activeGame === 'videopoker' ? VP_TABLE_TIERS : activeGame === 'paigow' ? PG_TABLE_TIERS : activeGame === 'mississippistud' ? MS_TABLE_TIERS : activeGame === 'sicbo' ? SICBO_TABLE_TIERS : activeGame === 'keno' ? KENO_TABLE_TIERS : TCP_TABLE_TIERS).map((tier) => {
                const isUnlocked = bankroll >= tier.unlock;
                return (
                  <option key={tier.id} value={tier.id} disabled={!isUnlocked}>
                    {activeGame === 'videopoker'
                      ? `${tier.name} (Coin: ${formatChipLabel(tier.coinValue)})`
                      : `${tier.name} (${tier.minBet.toLocaleString()}-${tier.maxBet.toLocaleString()})`}
                    {!isUnlocked ? ' 🔒' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Session Stats */}
          <button
            type="button"
            onClick={() => setShowStatsModal(true)}
            className="px-2.5 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <TrendingUp size={14} /> Stats
          </button>

          {/* Table Limits & Rules */}
          <button
            type="button"
            onClick={() => setShowBettingLimitsModal(true)}
            className="px-2.5 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-amber-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <Info size={14} /> Limits
          </button>

          {activeGame !== 'roulette' && (
            <button
              type="button"
              onClick={() => setShowSideBetRulesModal(true)}
              className="px-2.5 py-1.5 rounded-xl bg-amber-950/70 hover:bg-amber-900 border border-amber-600/60 text-amber-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
            >
              <HelpCircle size={14} /> {activeGame === 'videopoker' || activeGame === 'sicbo' || activeGame === 'keno' ? 'Paytable' : 'Side Bets'}
            </button>
          )}

          {/* Bankroll Counter */}
          <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/50 px-3.5 py-1.5 rounded-xl shadow">
            <Coins size={16} className="text-amber-400" />
            <div className="text-left">
              <div className="text-[9px] text-amber-300/80 uppercase font-black">
                {isMultiplayer ? (currentMpBettor?.name || 'Bankroll') : 'Bankroll'}
              </div>
              <div className="text-base font-black font-mono text-amber-300 leading-none">
                {bankroll.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MULTIPLAYER / PASS & PLAY TURN BANNER */}
      {isMultiplayer && (
        <div className="max-w-6xl mx-auto w-full mt-3 bg-gradient-to-r from-[#170a24] via-[#0d1c12] to-[#170a24] p-3.5 rounded-2xl border-2 border-amber-400/80 shadow-2xl flex items-center justify-between gap-3 flex-wrap z-10 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow">
              <Users size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black text-amber-300 uppercase tracking-widest flex items-center gap-1">
                  👥 Play with Friends: {currentSession.name}
                </span>

                {/* SWITCH DEALER DROPDOWN */}
                <div className="flex items-center gap-1 bg-amber-950/90 px-2 py-0.5 rounded-lg border border-amber-500/50 text-[11px]">
                  <Crown size={12} className="text-amber-400" />
                  <span className="text-amber-300 font-bold">Dealer:</span>
                  <select
                    value={currentSession.assignedDealer || 'House'}
                    onChange={(e) => handleSwitchSessionDealer(e.target.value)}
                    className="bg-[#0c2214] text-amber-300 font-bold text-[11px] rounded px-1 py-0.5 border border-amber-400/40 focus:outline-none cursor-pointer"
                  >
                    <option value="House">House</option>
                    {(currentSession.players || []).map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* DEALER IS HOUSE TOGGLE BUTTON */}
                <button
                  type="button"
                  onClick={handleToggleDealerIsHouse}
                  className={`text-[10px] px-2 py-0.5 rounded-md font-extrabold border transition-colors cursor-pointer ${
                    isDealerHouseOn
                      ? 'bg-amber-500 text-black border-amber-300 shadow'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                  title="Toggle whether dealer wins/pays non-dealer players"
                >
                  Dealer is House: {isDealerHouseOn ? 'ON (Dealer Pays/Wins)' : 'OFF (System Pays/Wins)'}
                </button>
              </div>

              <div className="text-sm font-black text-white flex items-center gap-2 mt-1">
                {currentMpBettor ? (
                  <>
                    <span>Current Turn:</span>
                    <span className="text-amber-300 font-mono underline decoration-amber-400">{currentMpBettor.name}</span>
                    <span className="text-xs font-mono text-emerald-400 font-bold bg-black/40 px-2 py-0.5 rounded border border-emerald-500/40">
                      Bankroll: {currentMpBettor.bankroll.toLocaleString()}
                    </span>
                  </>
                ) : (
                  <span>All Active Players</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-amber-300 bg-amber-950/80 px-3 py-1.5 rounded-xl border border-amber-600/60 shadow">
              {activeGame === 'ultimateth'
                ? (uthStage === 'showdown'
                    ? 'Showdown'
                    : uthStage === 'flop'
                    ? `Flop Action (${uthMpQueueIdx + 1}/${Math.max(1, uthMpQueue.length)})`
                    : uthStage === 'river'
                    ? `River Action (${uthMpQueueIdx + 1}/${Math.max(1, uthMpQueue.length)})`
                    : `Bet & Preflop (${mpCurrentBetIndex + 1}/${activeBettors.length})`)
                : activeGame === 'threecard'
                ? (tcpStage === 'showdown'
                    ? 'Showdown'
                    : `Player Turn (${mpCurrentBetIndex + 1}/${activeBettors.length})`)
                : activeGame === 'videopoker'
                ? `Player Turn (${mpCurrentBetIndex + 1}/${activeBettors.length}) · ${vpStage === 'hold' ? 'Hold & Draw' : vpStage === 'settled' ? 'Result' : 'Bet'}`
                : activeGame === 'paigow'
                ? (pgStage === 'showdown'
                    ? 'Showdown'
                    : `Player Turn (${mpCurrentBetIndex + 1}/${activeBettors.length}) · ${pgStage === 'setting' ? 'Set Hi & Lo' : 'Bet'}`)
                : activeGame === 'mississippistud'
                ? (msStage === 'showdown'
                    ? 'Showdown'
                    : msStage === 'street4'
                    ? `4th Street (${msMpQueueIdx + 1}/${Math.max(1, msMpQueue.length)})`
                    : msStage === 'street5'
                    ? `5th Street (${msMpQueueIdx + 1}/${Math.max(1, msMpQueue.length)})`
                    : `Bet & 3rd Street (${mpCurrentBetIndex + 1}/${activeBettors.length})`)
                : (mpStage === 'wager' ? `Betting (${mpCurrentBetIndex + 1}/${activeBettors.length})` : mpStage === 'action' ? `Hand Action (${mpCurrentActionIndex + 1}/${activeBettors.length})` : mpStage === 'reveal' ? 'Show Bets' : 'Round Results')}
            </span>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* GAME VIEW 1: CASINO BLACKJACK FELT                            */}
      {/* ============================================================== */}
      {activeGame === 'blackjack' ? (
        <div className="max-w-6xl mx-auto w-full my-2 sm:my-4 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0e4422] via-[#0b381b] to-[#06200f] border-4 sm:border-8 border-[#15532b] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="text-center pointer-events-none select-none space-y-0.5 z-0 pt-1">
            <div className="text-amber-300 font-serif font-black tracking-wider sm:tracking-[0.25em] text-xs sm:text-base uppercase drop-shadow-md">
              {isUnfair ? 'BLACKJACK PAYS 6 TO 5' : 'BLACKJACK PAYS 3 TO 2'}
            </div>
            <div className="text-emerald-200 font-mono font-bold text-[10px] sm:text-xs tracking-wide sm:tracking-widest uppercase drop-shadow px-2">
              {isUnfair
                ? 'DEALER DRAWS TO 16 AND HITS SOFT 17 · INSURANCE PAYS 2 TO 1'
                : 'DEALER DRAWS TO 16 AND STANDS ON ALL 17S · INSURANCE PAYS 2 TO 1'}
            </div>
          </div>

          <div className="hidden sm:block absolute inset-x-8 top-16 h-72 border-t-2 border-dashed border-amber-400/30 rounded-t-full pointer-events-none" />

          {/* DEALER AREA */}
          <div className="text-center space-y-2 z-10 pt-3 sm:pt-6">
            {dealerCards.length > 0 && (
              <div className="space-y-1.5 animate-fade-in">
                <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
                  {dealerCards.map((c, i) => (
                    <CardView key={i} card={c} />
                  ))}
                </div>
                <div className="text-xs font-mono font-black text-amber-300">
                  Total: {calculateHandTotal(dealerCards).total}
                </div>
              </div>
            )}
          </div>

          {/* ERROR ALERT */}
          {dealError && (
            <div className="my-2 z-20 text-center animate-shake">
              <span className="inline-block px-5 py-2 rounded-xl bg-rose-900 border-2 border-rose-500 text-rose-100 font-bold text-xs shadow-2xl">
                ⚠️ {dealError}
              </span>
            </div>
          )}

          {/* PAYOUT RESULT BANNER */}
          {resultBanner && (
            <div className="my-2 z-20 text-center animate-bounce">
              <span className={`inline-block px-6 py-2 rounded-2xl font-black text-base shadow-2xl border ${
                resultBanner.type === 'win'
                  ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.6)]'
                  : resultBanner.type === 'loss'
                  ? 'bg-rose-950 text-rose-200 border-rose-500'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}>
                {resultBanner.text}
              </span>
            </div>
          )}

          {/* INSURANCE / EVEN MONEY BANNER (CENTERED SINGLE HAND) */}
          {gamePhase === 'insurance' && (() => {
            const insSlot = slots[0];
            const firstHand = insSlot?.hands?.[0];
            const hasPlayerBJ = Boolean(firstHand && calculateHandTotal(firstHand.cards, false).isBlackjack);
            const insCost = insSlot ? Math.round(insSlot.originalBet / 2) : 0;
            const playerLabel = isMultiplayer ? `${activeBettors[mpCurrentActionIndex]?.name}'s Hand` : 'Your Hand';

            return (
              <div className="my-2 bg-[#120e06] p-4 rounded-2xl border-2 border-amber-500 text-center space-y-3 z-20 animate-fade-in max-w-md mx-auto w-full shadow-2xl">
                {hasPlayerBJ ? (
                  <>
                    <div className="text-amber-300 font-black text-sm uppercase">
                      Dealer Ace vs Your Blackjack!
                    </div>
                    <div className="text-xs text-slate-200">
                      {playerLabel}: Take guaranteed <span className="text-emerald-300 font-bold">Even Money (1:1)</span> or decline and check dealer card?
                    </div>
                    <div className="flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleEvenMoneyDecision(true)}
                        className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow"
                      >
                        Even Money (1:1) [I]
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEvenMoneyDecision(false)}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs cursor-pointer shadow"
                      >
                        Decline
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-amber-300 font-black text-sm uppercase">
                      Dealer Upcard is Ace! Take Insurance? (Pays 2:1)
                    </div>
                    {insSlot?.active && insSlot.originalBet > 0 && (
                      <div className="bg-[#1e170a] p-3 rounded-xl border border-amber-500/40 text-xs flex items-center justify-between gap-3">
                        <span className="font-bold text-white">
                          {playerLabel} ({insSlot.originalBet.toLocaleString()})
                        </span>
                        <span className="text-amber-400 font-mono font-bold">
                          Cost: {insCost.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleInsuranceDecision(true, 0)}
                        disabled={!insSlot?.active || insCost <= 0 || insCost > bankroll || insSlot.insuranceBet > 0}
                        className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black font-black text-xs cursor-pointer shadow"
                      >
                        {insCost > bankroll ? 'Insufficient Bankroll' : `Take Insurance (${insCost.toLocaleString()}) [I]`}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsuranceDecision(false, 0)}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs cursor-pointer shadow"
                      >
                        No Insurance
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* SINGLE HAND FELT PLAYING AREA */}
          <div className="w-full max-w-xl mx-auto my-3 z-10">
            {visibleBjSlots.map((slot) => {
              const slotIdx = slot.slotIndex;
              const isCurrentSlot = gamePhase === 'player_turn' && activeSlotIdx === slotIdx;
              const showClearSlotBtn = gamePhase === 'betting' && (wagers[slotIdx] > 0 || Object.values(sideWagers[slotIdx]).some((v) => v > 0));
              const hasActiveCards = slot.active && slot.hands.length > 0;
              const focalHandIdx = hasActiveCards
                ? Math.min(Math.max(0, activeHandIdx), slot.hands.length - 1)
                : 0;
              const focalHand = hasActiveCards ? slot.hands[focalHandIdx] : null;
              const otherSplits = hasActiveCards && slot.hands.length > 1
                ? slot.hands.map((h, idx) => ({ h, idx })).filter(({ idx }) => idx !== focalHandIdx)
                : [];

              return (
                <div
                  key={slotIdx}
                  className={`rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 border-2 transition-all flex flex-col gap-2.5 sm:gap-3 relative ${
                    gamePhase === 'betting' ? 'min-h-[220px] sm:min-h-[260px] justify-between' : ''
                  } ${
                    isCurrentSlot
                      ? 'border-amber-400 bg-[#0c361c] ring-4 ring-amber-400/40 shadow-[0_0_30px_rgba(245,158,11,0.35)]'
                      : slot.active
                      ? 'border-emerald-600/80 bg-[#092b16]'
                      : 'border-emerald-700/50 bg-[#061d0e]/80'
                  }`}
                >
                  {showClearSlotBtn && (
                    <button
                      type="button"
                      onClick={() => handleClearSlot(slotIdx)}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors shadow z-20"
                      title="Clear this hand's bets"
                    >
                      <Trash2 size={12} /> Clear
                    </button>
                  )}

                  <div className={`flex items-center justify-between gap-2 text-xs font-extrabold text-amber-300 pb-1.5 border-b border-emerald-800/60 ${showClearSlotBtn ? 'pr-16' : ''}`}>
                    <span className="truncate">
                      {isMultiplayer
                        ? (mpStage === 'action'
                            ? `${activeBettors[mpCurrentActionIndex]?.name}'s Hand`
                            : `${currentMpBettor?.name}'s Wager`)
                        : `Hand ${slotIdx + 1}`}
                    </span>
                    {slot.active && (
                      <span className="font-mono text-emerald-300 shrink-0">
                        Main Bet: {slot.originalBet.toLocaleString()}
                      </span>
                    )}
                  </div>

                  {/* BETTING PHASE */}
                  {gamePhase === 'betting' && (
                    <div className="my-auto space-y-3 sm:space-y-4 text-center pt-1 sm:pt-2">
                      <div className="flex items-center justify-center gap-1.5 sm:gap-3 flex-wrap">
                        {activeSideBetTypes.map((sideId) => {
                          const sideDef = BJ_SIDE_BET_DEFINITIONS.find((d) => d.id === sideId);
                          if (!sideDef) return null;

                          return (
                            <div key={sideId} className="flex flex-col items-center">
                              <div
                                onClick={() => handleClickBjSideSpot(slotIdx, sideId)}
                                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 bg-[#0b2413] flex flex-col items-center justify-center shadow-lg cursor-pointer transition-all hover:scale-105 ${
                                  (sideWagers[slotIdx]?.[sideId] || 0) > 0
                                    ? 'border-amber-400 ring-2 ring-amber-400/30'
                                    : 'border-amber-400/60 hover:border-amber-300'
                                }`}
                                title={`Click to apply ${bjSelectedChip === 'clear' ? 'Clear' : bjSelectedChip === 'max' ? 'MAX' : formatChipLabel(bjSelectedChip)} to ${sideDef.name}`}
                              >
                                <span className="text-[8px] sm:text-[9px] font-black text-amber-300 uppercase leading-none">{sideDef.name}</span>
                                <span className="text-[8px] text-emerald-400 font-bold">{sideDef.label}</span>
                                <input
                                  type="text"
                                  value={bjSideInputTexts[slotIdx]?.[sideId] ?? ''}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => handleSideWagerChange(slotIdx, sideId, e.target.value)}
                                  onBlur={() => handleBjSideBlur(slotIdx, sideId)}
                                  placeholder="0"
                                  className="w-10 sm:w-12 bg-black/40 rounded text-center font-mono font-bold text-amber-300 text-[11px] sm:text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-col items-center">
                        <div
                          onClick={() => handleClickBjMainSpot(slotIdx)}
                          className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 bg-gradient-to-b from-[#0d3b1f] to-[#072412] shadow-2xl flex flex-col items-center justify-center space-y-1 relative group cursor-pointer transition-all hover:scale-105 ${
                            wagers[slotIdx] > 0
                              ? 'border-amber-400 ring-4 ring-amber-400/30'
                              : 'border-amber-400/70 hover:border-amber-300'
                          }`}
                          title={`Click to apply ${bjSelectedChip === 'clear' ? 'Clear' : bjSelectedChip === 'max' ? 'MAX' : formatChipLabel(bjSelectedChip)} to Main Bet`}
                        >
                          <span className="text-[9px] font-black text-amber-300 uppercase tracking-widest">Main Bet</span>
                          <input
                            type="text"
                            value={wagerInputTexts[slotIdx]}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => handleWagerInputChange(slotIdx, e.target.value)}
                            onBlur={() => handleBjMainBlur(slotIdx)}
                            placeholder="0"
                            className="w-18 sm:w-20 bg-black/40 border border-amber-400/40 rounded-lg py-0.5 text-center font-mono font-black text-amber-300 text-sm sm:text-base focus:outline-none focus:border-amber-300"
                          />
                          <span className="text-[8px] text-emerald-300/80 font-bold">
                            {bjSelectedChip === 'clear' ? 'Tap to Clear' : bjSelectedChip === 'max' ? 'Tap for MAX' : `+${formatChipLabel(bjSelectedChip)}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ACTIVE HAND DISPLAY (ONE FOCAL HAND + OTHER SPLITS COMPACT ON SIDE) */}
                  {hasActiveCards && focalHand && (() => {
                    const hInfo = calculateHandTotal(focalHand.cards, focalHand.isSplit);
                    const handProfit = focalHand.payout - focalHand.bet;
                    const isFocalActive = isCurrentSlot && activeHandIdx === focalHandIdx;

                    return (
                      <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch justify-between">
                        <div className="flex-1 min-w-0">
                          <div
                            className={`p-2.5 sm:p-3 rounded-2xl border transition-all ${
                              isFocalActive
                                ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400'
                                : 'bg-[#0e2c18] border-emerald-700/60'
                            }`}
                          >
                            {slot.hands.length > 1 && (
                              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 text-center mb-1.5">
                                Hand {focalHandIdx + 1} of {slot.hands.length}
                              </div>
                            )}
                            <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
                              {focalHand.cards.map((c, ci) => (
                                <CardView key={ci} card={c} size="small" />
                              ))}
                            </div>

                            <div className="text-center mt-2 flex items-center justify-center gap-1.5 flex-wrap text-xs font-mono font-bold">
                              <span className={hInfo.isBust ? 'text-rose-400' : 'text-emerald-300'}>
                                {hInfo.isBust ? `Bust (${hInfo.total})` : `Total: ${hInfo.total}`}
                              </span>
                              {focalHand.isDoubled && <span className="text-amber-300 text-[10px] px-1.5 rounded bg-amber-950 border border-amber-500/40">2x</span>}

                              {focalHand.outcome === 'win' && <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-extrabold">Win (+{handProfit.toLocaleString()})</span>}
                              {focalHand.outcome === 'bj' && <span className="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-400/60 text-amber-300 font-black">Blackjack (+{handProfit.toLocaleString()})</span>}
                              {focalHand.outcome === 'push' && <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200 font-bold">Push (0)</span>}
                              {focalHand.outcome === 'surrender' && <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 font-bold">Surrender (-{Math.abs(handProfit).toLocaleString()})</span>}
                              {focalHand.outcome === 'bust' && <span className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-500/40 text-rose-300 font-bold">Bust (-{focalHand.bet.toLocaleString()})</span>}
                              {focalHand.outcome === 'loss' && <span className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-500/40 text-rose-300 font-bold">Loss (-{focalHand.bet.toLocaleString()})</span>}
                            </div>
                          </div>
                        </div>

                        {(otherSplits.length > 0 || Object.values(slot.sideWagers).some((v) => v > 0)) && (
                          <div className="w-full sm:w-40 flex flex-col gap-2 shrink-0">
                            {otherSplits.length > 0 && (
                              <div className="bg-[#061e0e] border border-emerald-700/60 rounded-2xl p-2 space-y-1.5">
                                <div className="font-extrabold text-amber-300 uppercase tracking-wider text-[9px] pb-1 border-b border-emerald-800/60">
                                  Other Splits
                                </div>
                                {otherSplits.map(({ h: sh, idx: sIdx }) => {
                                  const sProfit = sh.payout - sh.bet;
                                  return (
                                    <button
                                      key={sIdx}
                                      type="button"
                                      onClick={() => {
                                        if (gamePhase === 'settled') setActiveHandIdx(sIdx);
                                      }}
                                      className={`w-full text-left bg-[#0b2916] rounded-lg px-2 py-1 border border-emerald-800/60 flex flex-col gap-1 ${
                                        gamePhase === 'settled' ? 'cursor-pointer hover:border-amber-400/60' : 'cursor-default'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between text-[10px]">
                                        <span className="font-bold text-slate-300">Hand {sIdx + 1}</span>
                                        {sh.outcome && (
                                          <span className={`font-mono font-bold ${
                                            sProfit > 0 ? 'text-emerald-400' : sProfit < 0 ? 'text-rose-400' : 'text-slate-300'
                                          }`}>
                                            {sProfit > 0 ? `+${sProfit.toLocaleString()}` : sProfit < 0 ? `-${Math.abs(sProfit).toLocaleString()}` : '0'}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        {sh.cards.map((c, ci) => {
                                          const isRed = c.suit === 'h' || c.suit === 'd';
                                          return (
                                            <span
                                              key={ci}
                                              className={`px-1 py-0.2 rounded bg-white text-[10px] font-mono font-black leading-tight ${
                                                isRed ? 'text-red-600' : 'text-slate-950'
                                              }`}
                                            >
                                              {c.rank}{SUIT_SYMBOL[c.suit]}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {Object.values(slot.sideWagers).some((v) => v > 0) && (
                              <div className="bg-[#061e0e] border border-amber-500/30 rounded-2xl p-2.5 text-[11px] space-y-1.5">
                                <div className="font-extrabold text-amber-300 uppercase tracking-wider text-[10px] pb-1 border-b border-amber-500/20">
                                  Side Bets
                                </div>

                                {Object.entries(slot.sideWagers).map(([sideId, wVal]) => {
                                  if (wVal <= 0) return null;
                                  const res = slot.sideResults?.[sideId];
                                  const sideDef = BJ_SIDE_BET_DEFINITIONS.find((d) => d.id === sideId);

                                  return (
                                    <div key={sideId} className="flex justify-between items-center text-slate-300">
                                      <span>{sideDef?.name || sideId}:</span>
                                      <span className={res?.win ? 'text-amber-400 font-black' : 'text-rose-400 font-bold'}>
                                        {res?.win ? `+${Math.round(wVal * res.multiplier).toLocaleString()}` : `-${wVal.toLocaleString()}`}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>

          {/* BOTTOM ACTION BAR */}
          <div className="z-20 bg-[#091a0e] p-2.5 sm:p-4 rounded-2xl border border-emerald-700/80 shadow-2xl">
            {gamePhase === 'betting' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-emerald-300 mr-0.5">Chip:</span>
                  {currentBjTier.chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setBjSelectedChip(chip)}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                        bjSelectedChip === chip
                          ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                          : 'bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border-emerald-700'
                      }`}
                    >
                      {formatChipLabel(chip)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setBjSelectedChip('max')}
                    className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                      bjSelectedChip === 'max'
                        ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                        : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60'
                    }`}
                  >
                    MAX
                  </button>
                  <button
                    type="button"
                    onClick={() => setBjSelectedChip('clear')}
                    className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                      bjSelectedChip === 'clear'
                        ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg'
                        : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-700'
                    }`}
                  >
                    CLEAR
                  </button>

                  <button
                    type="button"
                    onClick={handleClearAllWagers}
                    disabled={totalBjWagerPlaced === 0}
                    className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Clear Wagers
                  </button>
                  <button
                    type="button"
                    onClick={handleRebet}
                    disabled={lastWagers.reduce((s, w) => s + w, 0) === 0}
                    className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-emerald-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Same Bet [S]
                  </button>
                  <button
                    type="button"
                    onClick={handleDoubleWagers}
                    disabled={totalBjWagerPlaced === 0}
                    className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-emerald-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    2x Bets
                  </button>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0 border-t sm:border-t-0 border-emerald-800/50">
                  <div className="text-left sm:text-right">
                    <div className="text-[10px] text-slate-400 font-bold">Total Wager</div>
                    <div className="text-sm sm:text-base font-black font-mono text-amber-300">
                      {totalBjWagerPlaced.toLocaleString()}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDeal}
                    disabled={totalBjWagerPlaced <= 0 || totalBjWagerPlaced > bankroll}
                    className="px-5 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm sm:text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    {isMultiplayer && mpStage === 'wager' ? (
                      mpCurrentBetIndex < activeBettors.length - 1 ? (
                        <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                      ) : (
                        <>Start Hands →</>
                      )
                    ) : (
                      'Deal Cards'
                    )}
                  </button>
                </div>
              </div>
            ) : gamePhase === 'player_turn' && activeHand ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="text-xs font-bold text-amber-300">
                  {isMultiplayer
                    ? `${activeBettors[mpCurrentActionIndex]?.name}'s Hand${activeSlot?.hands?.length > 1 ? ` ${activeHandIdx + 1}` : ''} · Playing (Total: ${activeHandInfo?.total})`
                    : `Hand ${activeSlot?.hands?.length > 1 ? activeHandIdx + 1 : 1} · Playing (Total: ${activeHandInfo?.total})`}
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleHit}
                    disabled={isActionPending || activeHand.isFinished}
                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                  >
                    Hit [H]
                  </button>

                  <button
                    type="button"
                    onClick={handleStand}
                    disabled={isActionPending || activeHand.isFinished}
                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                  >
                    Stand [S]
                  </button>

                  <button
                    type="button"
                    onClick={handleDouble}
                    disabled={isActionPending || activeHand.isFinished || activeHand.cards.length !== 2 || activeHand.bet > bankroll}
                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                  >
                    Double ({activeHand.bet.toLocaleString()}) [D]
                  </button>

                  {activeHand.cards.length === 2 && canSplitCards(activeHand.cards[0], activeHand.cards[1]) && (
                    <button
                      type="button"
                      onClick={handleSplit}
                      disabled={isActionPending || activeHand.isFinished || activeHand.bet > bankroll || (activeSlot && activeSlot.hands.length >= 4) || (isUnfair && activeHand.isSplit && activeHand.cards[0]?.rank === 'A')}
                      className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Split ({activeHand.bet.toLocaleString()}) [P]
                    </button>
                  )}

                  {activeHand.cards.length === 2 && (
                    <button
                      type="button"
                      onClick={handleSurrender}
                      disabled={isActionPending || activeHand.isFinished}
                      className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950 disabled:opacity-40 text-rose-300 border border-rose-500/40 font-bold text-xs cursor-pointer transition-colors"
                    >
                      Surrender [R]
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="text-xs text-slate-300 font-bold">
                  Round Complete
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleResetForNextRound}
                    className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm sm:text-base shadow-xl cursor-pointer transition-transform active:scale-95"
                  >
                    Deal Next Hand
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : activeGame === 'roulette' ? (
        /* ============================================================== */
        /* GAME VIEW 2: EUROPEAN ROULETTE FELT                            */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-4 flex-1 rounded-3xl bg-gradient-to-b from-[#180e29] via-[#110822] to-[#080412] border-8 border-[#321752] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          {rouletteError && (
            <div className="mb-3 p-2.5 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
              ⚠️ {rouletteError}
            </div>
          )}
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 my-2 z-10">
            <div className="flex flex-col items-center gap-3 shrink-0">
              <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
                <div
                  className="w-full h-full rounded-full border-4 border-amber-400 shadow-2xl transition-all duration-[3500ms] cubic-bezier(0.15, 0.85, 0.35, 1.05)"
                  style={{ transform: `rotate(${wheelAngle}deg)` }}
                >
                  {(() => {
                    const activeWheelNumbers = isUnfair ? AMERICAN_ROULETTE_NUMBERS : ROULETTE_NUMBERS;
                    const pocketCount = activeWheelNumbers.length;
                    return (
                      <svg viewBox="0 0 100 100" className="w-full h-full rounded-full">
                        <circle cx="50" cy="50" r="48" fill="#080412" stroke="#f59e0b" strokeWidth="2" />
                        {activeWheelNumbers.map((num, i) => {
                          const angle = (i * 360) / pocketCount;
                          const rad = (angle * Math.PI) / 180;
                          const color = (num === 0 || num === '00') ? '#10b981' : isRedNumber(num) ? '#dc2626' : '#18181b';

                          return (
                            <g key={String(num)}>
                              <path
                                d={`M 50 50 L ${50 + 46 * Math.sin(((i - 0.5) * 360 / pocketCount) * Math.PI / 180)} ${50 - 46 * Math.cos(((i - 0.5) * 360 / pocketCount) * Math.PI / 180)} A 46 46 0 0 1 ${50 + 46 * Math.sin(((i + 0.5) * 360 / pocketCount) * Math.PI / 180)} ${50 - 46 * Math.cos(((i + 0.5) * 360 / pocketCount) * Math.PI / 180)} Z`}
                                fill={color}
                                stroke="#3f3f46"
                                strokeWidth="0.5"
                              />
                              <text
                                x={50 + 36 * Math.sin(rad)}
                                y={50 - 36 * Math.cos(rad)}
                                fill="#ffffff"
                                fontSize={pocketCount > 37 ? '2.8' : '3.5'}
                                fontWeight="bold"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                transform={`rotate(${angle}, ${50 + 36 * Math.sin(rad)}, ${50 - 36 * Math.cos(rad)})`}
                              >
                                {num}
                              </text>
                            </g>
                          );
                        })}
                        <circle cx="50" cy="50" r="16" fill="#180e29" stroke="#f59e0b" strokeWidth="1.5" />
                      </svg>
                    );
                  })()}
                </div>

                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-4 h-5 bg-amber-400 border border-amber-600 shadow-xl z-20 polygon-triangle clip-triangle" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }} />
              </div>

              <button
                type="button"
                onClick={handleSpinRoulette}
                disabled={(mpStage === 'wager' && rouletteBets.length === 0) || rouletteSpinning}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-xs shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-1.5"
              >
                <Play size={16} />
                {rouletteSpinning ? 'Spinning...' : 'Spin Wheel 🎲'}
              </button>
            </div>

            <div className="flex-1 text-center md:text-left space-y-3">
              <div className="bg-[#120824]/90 border border-purple-800/80 rounded-2xl p-3 space-y-2 text-xs">
                <div className="text-amber-300 font-black uppercase tracking-wider text-[11px] pb-1 border-b border-purple-800 flex justify-between items-center">
                  <span>{isUnfair ? 'American Roulette (0 & 00)' : 'European Roulette (0)'} Payouts & Limits</span>
                  <span className="text-emerald-400 font-mono text-[10px]">Tier: {currentRouletteTier.name} ({currentRouletteTier.minBet.toLocaleString()}-{currentRouletteTier.maxBet.toLocaleString()})</span>
                </div>
                <div className="grid grid-cols-1 gap-1 text-[11px] font-mono">
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Straight (35:1)</span>
                    <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('straight').toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Split (17:1)</span>
                    <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('split').toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Street / Trio (11:1)</span>
                    <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('street').toLocaleString()}</span>
                  </div>
                  {isUnfair ? (
                    <>
                      <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                        <span>Corner (8:1)</span>
                        <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('corner').toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                        <span className="text-amber-300 font-bold">Basket (0-00-1-2-3) (6:1)</span>
                        <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('basket').toLocaleString()}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                      <span>Corner / First 4 (8:1)</span>
                      <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('corner').toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Six Line (5:1)</span>
                    <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('sixline').toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Dozen / Column (2:1)</span>
                    <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('dozen').toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300">
                    <span>Even Money (1:1)</span>
                    <span className="text-amber-300 font-bold">Max: {getRouletteMaxBet('evenmoney').toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {winningNumber !== null && (
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl text-white shadow-2xl border-2 ${
                    winningNumber === 0 || winningNumber === '00' ? 'bg-emerald-600 border-emerald-400' : isRedNumber(winningNumber) ? 'bg-red-600 border-red-400' : 'bg-slate-900 border-slate-600'
                  }`}>
                    {winningNumber}
                  </div>
                  <div>
                    <div className="text-base font-black text-amber-300">
                      {winningNumber === 0 ? 'Green Zero' : winningNumber === '00' ? 'Green Double Zero' : isRedNumber(winningNumber) ? 'Red' : 'Black'}
                    </div>
                    <div className="text-xs text-slate-300 font-mono">
                      {winningNumber === 0 || winningNumber === '00'
                        ? 'Zero'
                        : `${Number(winningNumber) % 2 === 0 ? 'Even' : 'Odd'} · ${Number(winningNumber) <= 18 ? 'Low (1-18)' : 'High (19-36)'}`}
                    </div>
                  </div>
                </div>
              )}

              {rouletteResultBanner && (
                <div className={`p-3.5 rounded-2xl border text-sm font-black shadow-xl flex flex-col items-center gap-2 ${
                  rouletteResultBanner.type === 'win'
                    ? 'bg-amber-400 text-black border-amber-300'
                    : rouletteResultBanner.type === 'loss'
                    ? 'bg-rose-950 text-rose-200 border-rose-500'
                    : 'bg-purple-950 text-purple-200 border-purple-500'
                }`}>
                  <div>{rouletteResultBanner.text}</div>
                  {isMultiplayer && mpPendingRouletteResults && (
                    <button
                      type="button"
                      onClick={() => {
                        updateMpRoundSettlement(mpPendingRouletteResults);
                        setMpPendingRouletteResults(null);
                      }}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black text-xs hover:brightness-110 cursor-pointer shadow-lg animate-pulse"
                    >
                      View Leaderboard →
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RECENT NUMBERS MARQUEE (LAST 18 HIT NUMBERS) */}
          <div className="my-2 z-10 bg-[#120921] p-3 rounded-2xl border border-purple-800/80 shadow-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-black text-purple-300 uppercase tracking-wider">Recent (Last 18):</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5">
              {rouletteHistory.length === 0 ? (
                <span className="text-[10px] text-slate-500 italic font-mono">No spins recorded yet</span>
              ) : (
                rouletteHistory.map((num, i) => {
                  const isZero = num === 0 || num === '00';
                  const isRed = isRedNumber(num);
                  return (
                    <div
                      key={i}
                      className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs text-white shadow shrink-0 border-2 transition-transform hover:scale-110 ${
                        isZero
                          ? 'bg-emerald-600 border-emerald-400'
                          : isRed
                          ? 'bg-red-600 border-red-400 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                          : 'bg-slate-950 border-slate-700'
                      }`}
                      title={`Spin #${rouletteHistory.length - i}: ${num} (${isZero ? 'Green' : isRed ? 'Red' : 'Black'})`}
                    >
                      {num}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ALL PLAYERS ROULETTE BETS DISPLAY IN MULTIPLAYER REVEAL STAGE */}
          {isMultiplayer && mpStage === 'reveal' && (
            <div className="my-2 z-10 bg-[#130724] p-3.5 rounded-2xl border border-purple-500/60 shadow-xl space-y-2">
              <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center border-b border-purple-900/40 pb-1">
                All Players Placed Bets — Ready to Spin Wheel!
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {activeBettors.map((p) => {
                  const pBets = mpWagersPerPlayer[p.id] || [];
                  const playerTotal = pBets.reduce((s, b) => s + b.wager, 0);
                  const betItems = pBets.map((b) => `${b.label}: ${b.wager.toLocaleString()}`);
                  return (
                    <div key={p.id} className="bg-[#1b0a33] p-2.5 rounded-xl border border-purple-800/60 flex flex-col gap-1">
                      <div className="flex justify-between font-bold text-white border-b border-purple-900/40 pb-0.5">
                        <span>{p.name}:</span>
                        <span className="text-amber-300 font-extrabold">{playerTotal.toLocaleString()}</span>
                      </div>
                      <div className="text-[11px] text-purple-200/90 leading-tight">
                        {betItems.length > 0 ? betItems.join(' · ') : 'No bets'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ROULETTE GRID */}
          <div className="my-2 z-10 overflow-x-auto">
            <div className="min-w-[760px] bg-[#0d0718] p-4 rounded-3xl border-2 border-purple-500/50 shadow-2xl space-y-3">
              <div className="flex border-2 border-purple-400/80 rounded-2xl overflow-hidden font-mono text-sm font-bold relative bg-purple-950/40">
                {/* 0 / 00 COLUMN */}
                <div className={`bg-emerald-900 border-r-2 border-purple-400/80 flex flex-col justify-between relative p-1 ${isUnfair ? 'w-24' : 'w-20'}`}>
                  <div className="relative h-[208px] flex flex-col">
                    {isUnfair ? (
                      <div className="flex-1 flex flex-col gap-2 h-full">
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('straight', ['00'], 'Double Zero (00)')}
                          className="flex-1 w-full hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-500/40"
                        >
                          <span>00</span>
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Double Zero (00)');
                            return b ? (
                              <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                {b.wager}
                              </span>
                            ) : null;
                          })()}
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('straight', [0], 'Zero (0)')}
                          className="flex-1 w-full hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-500/40"
                        >
                          <span>0</span>
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Zero (0)');
                            return b ? (
                              <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                {b.wager}
                              </span>
                            ) : null;
                          })()}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePlaceRouletteBet('straight', [0], 'Zero (0)')}
                        className="flex-1 w-full h-full hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-500/40"
                      >
                        <span>0</span>
                        {(() => {
                          const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Zero (0)');
                          return b ? (
                            <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                              {b.wager}
                            </span>
                          ) : null;
                        })()}
                      </button>
                    )}

                    {/* SPLIT & TRIO BUTTONS CENTERED ON BORDER / INTERSECTIONS */}
                    {isUnfair ? (
                      <>
                        {/* Split 00/3 (centered on Row 3: 32px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', ['00', 3], 'Split 00-3')}
                          className="absolute top-[32px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-7 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 00-3 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 00-3');
                            return b ? `${b.wager}` : '00/3';
                          })()}
                        </button>

                        {/* Trio 00-2-3 (intersection of 00, 2, 3: 68px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('trio', ['00', 2, 3], 'Trio 00-2-3')}
                          className="absolute top-[68px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-7 h-4 bg-emerald-950/95 hover:bg-amber-400 border border-amber-400 text-amber-300 hover:text-black rounded-full z-30 flex items-center justify-center text-[6px] font-black cursor-pointer shadow"
                          title="Trio 00-2-3 (11:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'trio' && bet.label === 'Trio 00-2-3');
                            return b ? `${b.wager}` : '0023';
                          })()}
                        </button>

                        {/* Split 00/2 (centered on overlap of 00 & Row 2: 86px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', ['00', 2], 'Split 00-2')}
                          className="absolute top-[86px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-7 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 00-2 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 00-2');
                            return b ? `${b.wager}` : '00/2';
                          })()}
                        </button>

                        {/* Split 0/2 (centered on overlap of 0 & Row 2: 122px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 2], 'Split 0-2')}
                          className="absolute top-[122px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-2 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-2');
                            return b ? `${b.wager}` : '0/2';
                          })()}
                        </button>

                        {/* Trio 0-1-2 (intersection of 0, 1, 2: 140px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('trio', [0, 1, 2], 'Trio 0-1-2')}
                          className="absolute top-[140px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-emerald-950/95 hover:bg-amber-400 border border-amber-400 text-amber-300 hover:text-black rounded-full z-30 flex items-center justify-center text-[6px] font-black cursor-pointer shadow"
                          title="Trio 0-1-2 (11:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'trio' && bet.label === 'Trio 0-1-2');
                            return b ? `${b.wager}` : '012';
                          })()}
                        </button>

                        {/* Split 0/1 (centered on Row 1: 176px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 1], 'Split 0-1')}
                          className="absolute top-[176px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-1 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-1');
                            return b ? `${b.wager}` : '0/1';
                          })()}
                        </button>
                      </>
                    ) : (
                      <>
                        {/* Split 0/3 (centered on Row 3: 32px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 3], 'Split 0-3')}
                          className="absolute top-[32px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-3 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-3');
                            return b ? `${b.wager}` : '0/3';
                          })()}
                        </button>

                        {/* Trio 0-2-3 (intersection corner of 0, 2, 3: 68px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('trio', [0, 2, 3], 'Trio 0-2-3')}
                          className="absolute top-[68px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-emerald-950/95 hover:bg-amber-400 border border-amber-400 text-amber-300 hover:text-black rounded-full z-30 flex items-center justify-center text-[6px] font-black cursor-pointer shadow"
                          title="Trio 0-2-3 (11:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'trio' && bet.label === 'Trio 0-2-3');
                            return b ? `${b.wager}` : '023';
                          })()}
                        </button>

                        {/* Split 0/2 (centered on Row 2: 104px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 2], 'Split 0-2')}
                          className="absolute top-[104px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-2 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-2');
                            return b ? `${b.wager}` : '0/2';
                          })()}
                        </button>

                        {/* Trio 0-1-2 (intersection corner of 0, 1, 2: 140px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('trio', [0, 1, 2], 'Trio 0-1-2')}
                          className="absolute top-[140px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-emerald-950/95 hover:bg-amber-400 border border-amber-400 text-amber-300 hover:text-black rounded-full z-30 flex items-center justify-center text-[6px] font-black cursor-pointer shadow"
                          title="Trio 0-1-2 (11:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'trio' && bet.label === 'Trio 0-1-2');
                            return b ? `${b.wager}` : '012';
                          })()}
                        </button>

                        {/* Split 0/1 (centered on Row 1: 176px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 1], 'Split 0-1')}
                          className="absolute top-[176px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-1 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-1');
                            return b ? `${b.wager}` : '0/1';
                          })()}
                        </button>
                      </>
                    )}
                  </div>

                  {/* BASKET / FIRST 4 ALIGNED WITH STREET ROW */}
                  <div className="pt-2 border-t border-emerald-700/40">
                    {isUnfair ? (
                      <button
                        type="button"
                        onClick={() => handlePlaceRouletteBet('basket', [0, '00', 1, 2, 3], 'Basket (0-00-1-2-3)')}
                        className="w-full py-1.5 text-[9px] bg-emerald-950 hover:bg-amber-400 hover:text-black border border-amber-400/60 text-amber-300 font-black rounded-lg cursor-pointer shadow relative"
                        title="Basket Bet (0, 00, 1, 2, 3) 6:1"
                      >
                        {(() => {
                          const b = rouletteBets.find((bet) => bet.type === 'basket' && bet.label === 'Basket (0-00-1-2-3)');
                          return b ? `Basket ${b.wager}` : 'Basket (6:1)';
                        })()}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePlaceRouletteBet('first4', [0, 1, 2, 3], 'First 4 (0-1-2-3)')}
                        className="w-full py-1.5 text-[9px] bg-emerald-950 hover:bg-amber-400 hover:text-black border border-amber-400/60 text-amber-300 font-black rounded-lg cursor-pointer shadow relative"
                        title="First 4 (0,1,2,3) 8:1"
                      >
                        {(() => {
                          const b = rouletteBets.find((bet) => bet.type === 'first4' && bet.label === 'First 4 (0-1-2-3)');
                          return b ? `First 4 ${b.wager}` : 'First 4 (8:1)';
                        })()}
                      </button>
                    )}
                  </div>
                </div>

                {/* 12 COLUMNS */}
                <div className="flex-1 flex flex-col justify-between bg-purple-950/30 p-1 space-y-2">
                  {[3, 2, 1].map((rIndex) => (
                    <div key={rIndex} className="grid grid-cols-12 gap-2 relative">
                      {Array.from({ length: 12 }, (_, colIdx) => {
                        const cIndex = colIdx + 1;
                        const num = getStraightNum(rIndex, cIndex);
                        const isRed = isRedNumber(num);

                        const straightBet = rouletteBets.find((b) => b.type === 'straight' && b.label === `Straight #${num}`);
                        const vertNums = rIndex < 3 ? getVertSplitNums(rIndex, cIndex) : null;
                        const vertBet = vertNums ? rouletteBets.find((b) => b.type === 'split' && b.label === `Split ${vertNums.join('-')}`) : null;

                        const horizNums = cIndex < 12 ? getHorizSplitNums(rIndex, cIndex) : null;
                        const horizBet = horizNums ? rouletteBets.find((b) => b.type === 'split' && b.label === `Split ${horizNums.join('-')}`) : null;

                        const cornerNums = (rIndex < 3 && cIndex < 12) ? getCornerNums(rIndex, cIndex) : null;
                        const cornerBet = cornerNums ? rouletteBets.find((b) => b.type === 'corner' && b.label === `Corner ${cornerNums.join(',')}`) : null;

                        return (
                          <div key={num} className="relative h-16">
                            <button
                              type="button"
                              onClick={() => handlePlaceRouletteBet('straight', [num], `Straight #${num}`)}
                              className={`w-full h-full flex items-center justify-center transition-transform hover:scale-105 cursor-pointer font-black border border-purple-900/60 rounded-xl shadow relative ${
                                isRed ? 'bg-red-700 hover:bg-red-600 text-white' : 'bg-slate-900 hover:bg-slate-800 text-white'
                              }`}
                            >
                              <span>{num}</span>
                              {straightBet && (
                                <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                  {straightBet.wager}
                                </span>
                              )}
                            </button>

                            {vertNums && (
                              <button
                                type="button"
                                onClick={() => handlePlaceRouletteBet('split', vertNums, `Split ${vertNums.join('-')}`)}
                                className={`absolute -top-[4px] left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-4 rounded z-20 flex items-center justify-center text-[7px] font-black cursor-pointer shadow transition-all ${
                                  vertBet
                                    ? 'bg-amber-400 text-black ring-1 ring-amber-300'
                                    : 'bg-purple-950/85 hover:bg-amber-400 hover:text-black border border-amber-400/50 text-amber-300'
                                }`}
                                title={`Split ${vertNums.join('-')} (17:1)`}
                              >
                                {vertBet ? `${vertBet.wager}` : 'S'}
                              </button>
                            )}

                            {horizNums && (
                              <button
                                type="button"
                                onClick={() => handlePlaceRouletteBet('split', horizNums, `Split ${horizNums.join('-')}`)}
                                className={`absolute top-1/2 -right-[4px] translate-x-1/2 -translate-y-1/2 w-4 h-8 rounded z-20 flex items-center justify-center text-[7px] font-black cursor-pointer shadow transition-all ${
                                  horizBet
                                    ? 'bg-amber-400 text-black ring-1 ring-amber-300'
                                    : 'bg-purple-950/85 hover:bg-amber-400 hover:text-black border border-amber-400/50 text-amber-300'
                                }`}
                                title={`Split ${horizNums.join('-')} (17:1)`}
                              >
                                {horizBet ? `${horizBet.wager}` : 'S'}
                              </button>
                            )}

                            {cornerNums && (
                              <button
                                type="button"
                                onClick={() => handlePlaceRouletteBet('corner', cornerNums, `Corner ${cornerNums.join(',')}`)}
                                className={`absolute -top-[4px] -right-[4px] translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full z-30 flex items-center justify-center text-[7px] font-black cursor-pointer shadow transition-all ${
                                  cornerBet
                                    ? 'bg-amber-400 text-black ring-2 ring-amber-300'
                                    : 'bg-purple-950 hover:bg-amber-400 hover:text-black border border-amber-400 text-amber-300'
                                }`}
                                title={`Corner ${cornerNums.join(',')} (8:1)`}
                              >
                                {cornerBet ? `${cornerBet.wager}` : 'C'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}

                  {/* STREET & SIX LINE ROW */}
                  <div className="grid grid-cols-12 gap-2 pt-2 border-t border-purple-800/40 relative">
                    {Array.from({ length: 12 }, (_, colIdx) => {
                      const cIndex = colIdx + 1;
                      const streetNums = getStreetNums(cIndex);
                      const streetBet = rouletteBets.find((b) => b.type === 'street' && b.label === `Street ${streetNums[0]}-${streetNums[2]}`);

                      const sixLineNums = cIndex < 12 ? getSixLineNums(cIndex) : null;
                      const sixLineBet = sixLineNums ? rouletteBets.find((b) => b.type === 'sixline' && b.label === `Six Line ${sixLineNums[0]}-${sixLineNums[5]}`) : null;

                      return (
                        <div key={cIndex} className="relative text-center">
                          <button
                            type="button"
                            onClick={() => handlePlaceRouletteBet('street', streetNums, `Street ${streetNums[0]}-${streetNums[2]}`)}
                            className={`w-full py-1.5 rounded-lg text-[9px] font-black cursor-pointer border shadow transition-colors ${
                              streetBet
                                ? 'bg-amber-400 text-black border-amber-300'
                                : 'bg-[#1a0c33] hover:bg-purple-800 text-purple-200 border-purple-600/60'
                            }`}
                            title={`Street ${streetNums[0]}-${streetNums[2]} (11:1)`}
                          >
                            {streetBet ? `${streetBet.wager}` : `St ${streetNums[0]}`}
                          </button>

                          {sixLineNums && (
                            <button
                              type="button"
                              onClick={() => handlePlaceRouletteBet('sixline', sixLineNums, `Six Line ${sixLineNums[0]}-${sixLineNums[5]}`)}
                              className={`absolute -right-[4px] top-1/2 translate-x-1/2 -translate-y-1/2 w-5 h-6 rounded z-30 flex items-center justify-center text-[7px] font-black cursor-pointer shadow transition-all ${
                                sixLineBet
                                  ? 'bg-amber-400 text-black ring-1 ring-amber-300'
                                  : 'bg-purple-950 hover:bg-amber-400 hover:text-black border border-amber-400/80 text-amber-300'
                              }`}
                              title={`Six Line ${sixLineNums[0]}-${sixLineNums[5]} (5:1)`}
                            >
                              {sixLineBet ? `${sixLineBet.wager}` : '6L'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* COLUMN BETS */}
                <div className="w-20 flex flex-col justify-between border-l-2 border-purple-400/80 bg-[#120824] p-1 space-y-1">
                  {[3, 2, 1].map((colRow) => {
                    const colNums = Array.from({ length: 12 }, (_, i) => i * 3 + colRow);
                    const colLabel = `Column ${colRow}`;
                    const colBet = rouletteBets.find((b) => b.type === 'column' && b.label === colLabel);
                    const colKey = getRouletteBetKey('column', colLabel);

                    return (
                      <div
                        key={colRow}
                        onClick={() => handlePlaceRouletteBet('column', colNums, colLabel)}
                        className={`flex-1 rounded-xl border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer relative transition-colors ${
                          colBet
                            ? 'border-amber-400 bg-purple-900/60 text-amber-200'
                            : 'border-purple-700/60 hover:bg-purple-800 text-purple-200'
                        }`}
                      >
                        <span className="font-bold text-[10px]">2:1</span>
                        <input
                          type="text"
                          disabled={rouletteSpinning}
                          value={rouletteInputTexts[colKey] ?? (colBet ? String(colBet.wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleDirectRouletteBetChange('column', colNums, colLabel, e.target.value)}
                          onBlur={() => handleDirectRouletteBetBlur('column', colNums, colLabel)}
                          placeholder="0"
                          className="w-14 bg-black/50 border border-purple-500/40 rounded text-center font-mono font-black text-amber-300 text-[10px] py-0.5 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* DOZENS */}
              <div className="grid grid-cols-3 gap-2 font-bold text-xs">
                {[
                  { label: '1st 12', nums: Array.from({ length: 12 }, (_, i) => i + 1) },
                  { label: '2nd 12', nums: Array.from({ length: 12 }, (_, i) => i + 13) },
                  { label: '3rd 12', nums: Array.from({ length: 12 }, (_, i) => i + 25) },
                ].map((doz, i) => {
                  const dozBet = rouletteBets.find((b) => b.type === 'dozen' && b.label === doz.label);
                  const dozKey = getRouletteBetKey('dozen', doz.label);

                  return (
                    <div
                      key={i}
                      onClick={() => handlePlaceRouletteBet('dozen', doz.nums, doz.label)}
                      className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-between gap-2 cursor-pointer shadow transition-colors ${
                        dozBet
                          ? 'bg-purple-900/70 border-amber-400 text-white'
                          : 'bg-[#1d0d38] hover:bg-purple-800 border-purple-500/50 text-purple-200'
                      }`}
                    >
                      <span>{doz.label}</span>
                      <input
                        type="text"
                        disabled={rouletteSpinning}
                        value={rouletteInputTexts[dozKey] ?? (dozBet ? String(dozBet.wager) : '0')}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleDirectRouletteBetChange('dozen', doz.nums, doz.label, e.target.value)}
                        onBlur={() => handleDirectRouletteBetBlur('dozen', doz.nums, doz.label)}
                        placeholder="0"
                        className="w-20 bg-black/50 border border-purple-500/40 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  );
                })}
              </div>

              {/* EVEN MONEY */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 font-bold text-xs">
                {[
                  { label: '1-18', nums: Array.from({ length: 18 }, (_, i) => i + 1) },
                  { label: 'Even', nums: Array.from({ length: 36 }, (_, i) => i + 1).filter((n) => n % 2 === 0) },
                  { label: 'Red', nums: Array.from(RED_NUMBERS) },
                  { label: 'Black', nums: Array.from({ length: 36 }, (_, i) => i + 1).filter((n) => !RED_NUMBERS.has(n)) },
                  { label: 'Odd', nums: Array.from({ length: 36 }, (_, i) => i + 1).filter((n) => n % 2 !== 0) },
                  { label: '19-36', nums: Array.from({ length: 18 }, (_, i) => i + 19) },
                ].map((em, i) => {
                  const emBet = rouletteBets.find((b) => b.type === 'evenmoney' && b.label === em.label);
                  const emKey = getRouletteBetKey('evenmoney', em.label);

                  return (
                    <div
                      key={i}
                      onClick={() => handlePlaceRouletteBet('evenmoney', em.nums, em.label)}
                      className={`py-2 px-2 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer font-extrabold text-xs shadow transition-colors ${
                        em.label === 'Red'
                          ? 'bg-red-800 hover:bg-red-700 border-red-500 text-white'
                          : em.label === 'Black'
                          ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-white'
                          : 'bg-[#1d0d38] hover:bg-purple-800 border-purple-500/50 text-purple-200'
                      } ${emBet ? 'ring-2 ring-amber-400' : ''}`}
                    >
                      <span>{em.label}</span>
                      <input
                        type="text"
                        disabled={rouletteSpinning}
                        value={rouletteInputTexts[emKey] ?? (emBet ? String(emBet.wager) : '0')}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleDirectRouletteBetChange('evenmoney', em.nums, em.label, e.target.value)}
                        onBlur={() => handleDirectRouletteBetBlur('evenmoney', em.nums, em.label)}
                        placeholder="0"
                        className="w-16 bg-black/50 border border-white/20 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  );
                })}
              </div>

              {/* EDITABLE PLACED BETS STRIP (SUPPORTS TYPING FOR EVERY STRAIGHT/SPLIT/STREET/CORNER/LINE BET) */}
              {rouletteBets.length > 0 && (
                <div className="bg-[#120822] border border-purple-700/60 rounded-2xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                    Active Bets (Edit Amount Directly)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {rouletteBets.map((b) => {
                      const bKey = getRouletteBetKey(b.type, b.label);
                      return (
                        <div
                          key={b.id || bKey}
                          className="flex items-center gap-1.5 bg-[#1b0b33] border border-amber-500/40 rounded-xl px-2 py-1 text-[11px]"
                        >
                          <span className="font-bold text-purple-100">{b.label}</span>
                          <input
                            type="text"
                            disabled={rouletteSpinning}
                            value={rouletteInputTexts[bKey] ?? String(b.wager || 0)}
                            onChange={(e) => handleDirectRouletteBetChange(b.type, b.numbers, b.label, e.target.value)}
                            onBlur={() => handleDirectRouletteBetBlur(b.type, b.numbers, b.label)}
                            className="w-16 bg-black/50 border border-amber-400/50 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-300"
                          />
                          <button
                            type="button"
                            disabled={rouletteSpinning}
                            onClick={() => handleDirectRouletteBetChange(b.type, b.numbers, b.label, '0')}
                            className="text-rose-400 hover:text-rose-300 font-black text-xs px-1 cursor-pointer"
                            title={`Remove ${b.label}`}
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM ROULETTE CONTROLS */}
          <div className="z-20 bg-[#120822] p-4 rounded-2xl border border-purple-700/80 shadow-2xl flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-purple-300">Chip:</span>
              {currentRouletteTier.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setRouletteSelectedChip(chip)}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                    rouletteSelectedChip === chip
                      ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                      : 'bg-purple-950 hover:bg-purple-900 text-purple-200 border-purple-700'
                  }`}
                >
                  {formatChipLabel(chip)}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setRouletteSelectedChip('max')}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  rouletteSelectedChip === 'max'
                    ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                    : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60'
                }`}
              >
                MAX
              </button>

              <button
                type="button"
                onClick={() => setRouletteSelectedChip('clear')}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  rouletteSelectedChip === 'clear'
                    ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg'
                    : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-700'
                }`}
              >
                CLEAR
              </button>

              <button
                type="button"
                onClick={handleClearRouletteBets}
                disabled={rouletteBets.length === 0 || rouletteSpinning}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer ml-2"
              >
                Clear Bets
              </button>
              <button
                type="button"
                onClick={handleRebetRoulette}
                disabled={lastRouletteBets.length === 0 || rouletteSpinning}
                className="px-3 py-1.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-purple-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Same Bet [S]
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[10px] text-slate-400 font-bold">Total Wager</div>
                <div className="text-base font-black font-mono text-amber-300">
                  {rouletteBets.reduce((s, b) => s + b.wager, 0).toLocaleString()}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSpinRoulette}
                disabled={(mpStage === 'wager' && rouletteBets.length === 0) || rouletteSpinning}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
              >
                <Play size={18} />
                {isMultiplayer ? (
                  mpStage === 'wager' ? (
                    mpCurrentBetIndex < activeBettors.length - 1 ? (
                      <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                    ) : (
                      <>Show Bets →</>
                    )
                  ) : (
                    <>Spin Wheel</>
                  )
                ) : (
                  'Spin Wheel'
                )}
              </button>
            </div>
          </div>
        </div>
      ) : activeGame === 'baccarat' ? (
        /* ============================================================== */
        /* GAME VIEW 3: BACCARAT (PUNTO BANCO) FELT                       */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-4 flex-1 rounded-3xl bg-gradient-to-b from-[#2e0b10] via-[#1a060a] to-[#0c0305] border-8 border-[#4d141b] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          {/* HIGH-VISIBILITY FELT RULES */}
          <div className="absolute inset-x-0 top-3 text-center pointer-events-none select-none space-y-1 z-0">
            <div className="text-amber-300 font-serif font-black tracking-[0.25em] text-sm sm:text-base uppercase drop-shadow-md">
              BACCARAT · PUNTO BANCO
            </div>
            <div className="text-red-300 font-mono font-bold text-xs tracking-widest uppercase drop-shadow">
              {isUnfair ? 'BANKER PAYS 0.95 TO 1 · PLAYER PAYS 1 TO 1 · TIE PAYS 8 TO 1' : 'BANKER PAYS 0.95 TO 1 · PLAYER PAYS 1 TO 1 · TIE PAYS 9 TO 1'}
            </div>
          </div>

          {/* ROADMAP BEAD PLATE DISPLAY & TOP DEAL BUTTON */}
          <div className="my-2 z-10 flex flex-wrap items-center justify-between gap-3 bg-[#130406] p-2.5 rounded-2xl border border-red-800/50">
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-black text-red-300 uppercase tracking-wider">Roadmap:</span>
              <div className="flex items-center gap-1 overflow-x-auto max-w-[340px] py-1">
                {baccaratRoadmap.length === 0 ? (
                  <span className="text-[10px] text-slate-500 italic">No hands played yet</span>
                ) : (
                  baccaratRoadmap.map((r, i) => (
                    <div
                      key={i}
                      className={`w-5 h-5 rounded-full flex items-center justify-center font-black text-[9px] text-white shadow shrink-0 ${
                        r.winner === 'banker'
                          ? 'bg-red-600 border border-red-400'
                          : r.winner === 'player'
                          ? 'bg-blue-600 border border-blue-400'
                          : 'bg-emerald-600 border border-emerald-400'
                      }`}
                      title={`${r.winner.toUpperCase()} (${r.pFinal} vs ${r.bFinal})`}
                    >
                      {r.winner === 'banker' ? 'B' : r.winner === 'player' ? 'P' : 'T'}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="text-[10px] font-mono text-red-300/80 flex items-center gap-3">
                <span>Player: <strong className="text-blue-400">{baccaratRoadmap.filter((r) => r.winner === 'player').length}</strong></span>
                <span>Banker: <strong className="text-red-400">{baccaratRoadmap.filter((r) => r.winner === 'banker').length}</strong></span>
                <span>Tie: <strong className="text-emerald-400">{baccaratRoadmap.filter((r) => r.winner === 'tie').length}</strong></span>
              </div>

              {/* TOP DEAL HAND BUTTON */}
              <button
                type="button"
                onClick={handleDealBaccarat}
                disabled={(mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing}
                className={`px-4 py-1.5 rounded-xl font-extrabold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                  (mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.5)] active:scale-95'
                }`}
              >
                <span>🎴</span>
                <span>
                  {isMultiplayer ? (
                    mpStage === 'wager' ? (
                      mpCurrentBetIndex < activeBettors.length - 1 ? (
                        <>Lock Wager & Pass →</>
                      ) : (
                        <>Lock Wager & Show Bets →</>
                      )
                    ) : (
                      <>Deal Hand</>
                    )
                  ) : (
                    'Deal Hand'
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* SUSPENSE STAGE BANNER */}
          {baccaratDealingStageText && (
            <div className="z-20 text-center animate-pulse my-1">
              <span className="inline-block px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 font-mono font-bold text-xs shadow-lg">
                ⏳ {baccaratDealingStageText}
              </span>
            </div>
          )}

          {/* BACCARAT HAND CARDS AREA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8 my-2 z-10 max-w-3xl mx-auto w-full">
            {/* Player Hand Box */}
            <div className={`p-4 rounded-3xl border-2 flex flex-col items-center justify-between min-h-[170px] transition-all shadow-xl ${
              baccaratHandState?.winner === 'player'
                ? 'bg-[#0f1f3a] border-blue-400 ring-4 ring-blue-400/40 shadow-[0_0_25px_rgba(59,130,246,0.4)]'
                : 'bg-[#18080c] border-red-900/60'
            }`}>
              <div className="text-xs font-black text-blue-300 uppercase tracking-widest mb-2 flex items-center gap-2">
                <span>PLAYER</span>
                {baccaratHandState && (
                  <span className="px-2 py-0.5 rounded-lg bg-blue-950 border border-blue-500/40 font-mono text-sm text-blue-300">
                    {baccaratHandState.pFinal}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-center gap-2 min-h-[88px]">
                {baccaratHandState?.playerCards?.map((c, i) => (
                  <CardView key={i} card={c} />
                )) || (
                  <div className="flex gap-2 opacity-40">
                    <div className="w-14 h-20 rounded-xl border border-dashed border-red-900 flex items-center justify-center text-xs text-red-900 font-bold">1</div>
                    <div className="w-14 h-20 rounded-xl border border-dashed border-red-900 flex items-center justify-center text-xs text-red-900 font-bold">2</div>
                  </div>
                )}
              </div>
              <div className="text-xs font-mono font-bold text-blue-200 mt-2">
                {baccaratHandState?.isNatural && baccaratHandState.pFinal >= 8 ? 'Natural 8/9' : ''}
              </div>
            </div>

            {/* Banker Hand Box */}
            <div className={`p-4 rounded-3xl border-2 flex flex-col items-center justify-between min-h-[170px] transition-all shadow-xl ${
              baccaratHandState?.winner === 'banker'
                ? 'bg-[#330f14] border-red-400 ring-4 ring-red-400/40 shadow-[0_0_25px_rgba(239,68,68,0.4)]'
                : 'bg-[#18080c] border-red-900/60'
            }`}>
              <div className="text-xs font-black text-red-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                <span>BANKER</span>
                {baccaratHandState && (
                  <span className="px-2 py-0.5 rounded-lg bg-red-950 border border-red-500/40 font-mono text-sm text-red-300">
                    {baccaratHandState.bFinal}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-center gap-2 min-h-[88px]">
                {baccaratHandState?.bankerCards?.map((c, i) => (
                  <CardView key={i} card={c} />
                )) || (
                  <div className="flex gap-2 opacity-40">
                    <div className="w-14 h-20 rounded-xl border border-dashed border-red-900 flex items-center justify-center text-xs text-red-900 font-bold">1</div>
                    <div className="w-14 h-20 rounded-xl border border-dashed border-red-900 flex items-center justify-center text-xs text-red-900 font-bold">2</div>
                  </div>
                )}
              </div>
              <div className="text-xs font-mono font-bold text-red-300 mt-2">
                {baccaratHandState?.isNatural && baccaratHandState.bFinal >= 8 ? 'Natural 8/9' : ''}
              </div>
            </div>
          </div>

          {/* ALL PLAYERS WAGERS DISPLAY IN MULTIPLAYER REVEAL STAGE */}
          {isMultiplayer && mpStage === 'reveal' && (
            <div className="my-2 z-10 max-w-3xl mx-auto w-full bg-[#120508] p-3.5 rounded-2xl border border-amber-500/60 shadow-xl space-y-2">
              <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center border-b border-amber-900/40 pb-1">
                All Players Placed Wagers — Ready to Deal Cards!
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {activeBettors.map((p) => {
                  const pWagers = mpWagersPerPlayer[p.id];
                  if (!pWagers) return null;
                  const betsList = [];
                  if (pWagers.mainBets?.player > 0) betsList.push(`Player: ${pWagers.mainBets.player.toLocaleString()}`);
                  if (pWagers.mainBets?.banker > 0) betsList.push(`Banker: ${pWagers.mainBets.banker.toLocaleString()}`);
                  if (pWagers.mainBets?.tie > 0) betsList.push(`Tie: ${pWagers.mainBets.tie.toLocaleString()}`);

                  if (pWagers.pairSide?.wager > 0) {
                    const pChoice = pWagers.pairSide.choice === 'playerPair' ? 'Player Pair' : pWagers.pairSide.choice === 'bankerPair' ? 'Banker Pair' : 'Either Pair';
                    betsList.push(`${pChoice}: ${pWagers.pairSide.wager.toLocaleString()}`);
                  }
                  if (pWagers.dragonSide?.wager > 0) {
                    const dChoice = pWagers.dragonSide.choice === 'playerDragon' ? 'Player Dragon' : 'Banker Dragon';
                    betsList.push(`${dChoice}: ${pWagers.dragonSide.wager.toLocaleString()}`);
                  }
                  if (pWagers.bigSmallSide?.wager > 0) {
                    const bsChoice = pWagers.bigSmallSide.choice === 'big' ? 'Big' : 'Small';
                    betsList.push(`${bsChoice}: ${pWagers.bigSmallSide.wager.toLocaleString()}`);
                  }

                  const playerTotal = (pWagers.mainBets?.player || 0) + (pWagers.mainBets?.banker || 0) + (pWagers.mainBets?.tie || 0) + (pWagers.pairSide?.wager || 0) + (pWagers.dragonSide?.wager || 0) + (pWagers.bigSmallSide?.wager || 0);

                  return (
                    <div key={p.id} className="bg-[#1c080b] p-2.5 rounded-xl border border-red-900/60 flex flex-col gap-1">
                      <div className="flex justify-between font-bold text-white border-b border-red-900/40 pb-0.5">
                        <span>{p.name}:</span>
                        <span className="text-amber-300 font-extrabold">{playerTotal.toLocaleString()}</span>
                      </div>
                      <div className="text-[11px] text-rose-200/90 leading-tight">
                        {betsList.length > 0 ? betsList.join(' · ') : 'No bets'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ERROR ALERT */}
          {baccaratError && (
            <div className="my-1.5 z-20 text-center animate-shake">
              <span className="inline-block px-5 py-1.5 rounded-xl bg-rose-900 border-2 border-rose-500 text-rose-100 font-bold text-xs shadow-2xl">
                ⚠️ {baccaratError}
              </span>
            </div>
          )}

          {/* RESULT BANNER */}
          {baccaratResultBanner && (
            <div className="my-1.5 z-20 text-center animate-bounce">
              <span className={`inline-block px-6 py-2 rounded-2xl font-black text-base shadow-2xl border ${
                baccaratResultBanner.type === 'win'
                  ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.6)]'
                  : baccaratResultBanner.type === 'loss'
                  ? 'bg-rose-950 text-rose-200 border-rose-500'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}>
                {baccaratResultBanner.text}
              </span>
            </div>
          )}

          {/* BACCARAT FELT BETTING AREAS: SELECT CHIP FIRST OR TYPE DIRECTLY */}
          <div className="my-2 z-10 max-w-4xl mx-auto w-full space-y-3">
            {/* MAIN 3 BETTING CIRCLES */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* PLAYER BET CIRCLE */}
              <div
                onClick={() => handleClickBaccaratMainSpot('player')}
                className={`bg-[#120508] p-4 rounded-3xl border-2 flex flex-col justify-between text-center relative group shadow-xl cursor-pointer transition-all hover:scale-[1.01] ${
                  baccaratMainBets.player > 0
                    ? 'border-blue-400 ring-2 ring-blue-400/40'
                    : 'border-blue-500/70 hover:border-blue-400'
                }`}
              >
                {baccaratMainBets.player > 0 && !baccaratDealing && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearSingleBaccaratBet('player');
                    }}
                    className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-600/50 text-rose-300 text-[10px] font-bold cursor-pointer"
                    title="Clear Player Bet"
                  >
                    <Trash2 size={12} />
                  </button>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-black text-blue-400 uppercase tracking-widest block">PLAYER (1:1)</span>

                  <div className="flex items-center justify-center gap-0.5 my-1">
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.player}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratMainInputChange('player', e.target.value)}
                      onBlur={() => handleBaccaratMainInputBlur('player')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-blue-500/50 rounded-lg text-center font-mono font-black text-white text-base py-1 focus:outline-none focus:border-blue-400"
                    />
                  </div>
                  <div className="text-[10px] text-blue-300/70 font-semibold">
                    {baccaratSelectedChip === 'clear' ? 'Tap card to Clear' : baccaratSelectedChip === 'max' ? 'Tap card for MAX' : `Tap to add ${formatChipLabel(baccaratSelectedChip)}`}
                  </div>
                </div>
              </div>

              {/* TIE BET CIRCLE */}
              <div
                onClick={() => handleClickBaccaratMainSpot('tie')}
                className={`bg-[#120508] p-4 rounded-3xl border-2 flex flex-col justify-between text-center relative group shadow-xl cursor-pointer transition-all hover:scale-[1.01] ${
                  baccaratMainBets.tie > 0
                    ? 'border-emerald-400 ring-2 ring-emerald-400/40'
                    : 'border-emerald-500/70 hover:border-emerald-400'
                }`}
              >
                {baccaratMainBets.tie > 0 && !baccaratDealing && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearSingleBaccaratBet('tie');
                    }}
                    className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-600/50 text-rose-300 text-[10px] font-bold cursor-pointer"
                    title="Clear Tie Bet"
                  >
                    <Trash2 size={12} />
                  </button>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-black text-emerald-400 uppercase tracking-widest block">{isUnfair ? 'TIE (8:1)' : 'TIE (9:1)'}</span>

                  <div className="flex items-center justify-center gap-0.5 my-1">
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.tie}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratMainInputChange('tie', e.target.value)}
                      onBlur={() => handleBaccaratMainInputBlur('tie')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-emerald-500/50 rounded-lg text-center font-mono font-black text-white text-base py-1 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="text-[10px] text-emerald-300/70 font-semibold">
                    {baccaratSelectedChip === 'clear' ? 'Tap card to Clear' : baccaratSelectedChip === 'max' ? 'Tap card for MAX' : `Tap to add ${formatChipLabel(baccaratSelectedChip)}`}
                  </div>
                </div>
              </div>

              {/* BANKER BET CIRCLE */}
              <div
                onClick={() => handleClickBaccaratMainSpot('banker')}
                className={`bg-[#120508] p-4 rounded-3xl border-2 flex flex-col justify-between text-center relative group shadow-xl cursor-pointer transition-all hover:scale-[1.01] ${
                  baccaratMainBets.banker > 0
                    ? 'border-red-400 ring-2 ring-red-400/40'
                    : 'border-red-500/70 hover:border-red-400'
                }`}
              >
                {baccaratMainBets.banker > 0 && !baccaratDealing && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearSingleBaccaratBet('banker');
                    }}
                    className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-600/50 text-rose-300 text-[10px] font-bold cursor-pointer"
                    title="Clear Banker Bet"
                  >
                    <Trash2 size={12} />
                  </button>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-black text-red-400 uppercase tracking-widest block">BANKER (0.95:1)</span>

                  <div className="flex items-center justify-center gap-0.5 my-1">
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.banker}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratMainInputChange('banker', e.target.value)}
                      onBlur={() => handleBaccaratMainInputBlur('banker')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-red-500/50 rounded-lg text-center font-mono font-black text-white text-base py-1 focus:outline-none focus:border-red-400"
                    />
                  </div>
                  <div className="text-[10px] text-red-300/70 font-semibold">
                    {baccaratSelectedChip === 'clear' ? 'Tap card to Clear' : baccaratSelectedChip === 'max' ? 'Tap card for MAX' : `Tap to add ${formatChipLabel(baccaratSelectedChip)}`}
                  </div>
                </div>
              </div>
            </div>

            {/* SIDE BETS WITH INDIVIDUAL PROFIT/LOSS & DIRECT TYPING / CLICK TO APPLY SELECTED CHIP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* PAIRS SIDE BET */}
              {baccaratOfferedSides.includes('pairs') && (
                <div className="bg-[#120508] p-3 rounded-2xl border border-amber-500/40 flex flex-col justify-between text-xs space-y-2 relative">
                  <div className="flex justify-between items-center text-amber-300 font-bold gap-2">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      Pairs Side Bet
                      {baccaratSideResults?.pairs && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-black ${
                          baccaratSideResults.pairs.profit > 0 ? 'bg-emerald-500 text-black' : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}>
                          {baccaratSideResults.pairs.profit > 0 ? `+${baccaratSideResults.pairs.profit.toLocaleString()}` : `-${Math.abs(baccaratSideResults.pairs.profit).toLocaleString()}`} {baccaratSideResults.pairs.desc}
                        </span>
                      )}
                    </span>
                    {baccaratPairSide.wager > 0 && !baccaratDealing && (
                      <button
                        type="button"
                        onClick={handleClearPairSide}
                        className="p-1 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-[10px] cursor-pointer"
                        title="Clear Pairs Bet"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'playerPair', name: 'Player Pair', label: isUnfair ? '10:1' : '11:1' },
                      { id: 'bankerPair', name: 'Banker Pair', label: isUnfair ? '10:1' : '11:1' },
                      { id: 'eitherPair', name: 'Either Pair', label: '5:1' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={baccaratDealing}
                        onClick={() => handleClickBaccaratSideSpot('pair', opt.id)}
                        className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                          baccaratPairSide.choice === opt.id
                            ? 'bg-amber-400 text-black border-amber-300 font-black shadow-md'
                            : 'bg-black/30 border-red-900/60 text-slate-300 hover:bg-black/50'
                        }`}
                      >
                        <div className="text-[10px] leading-tight">{opt.name}</div>
                        <div className="text-[9px] font-mono font-bold mt-0.5">{opt.label}</div>
                        {baccaratPairSide.choice === opt.id && (
                          <div className="text-[10px] font-mono font-black mt-1">{baccaratPairSide.wager.toLocaleString()}</div>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-900/40">
                    <span className="text-[10px] text-amber-300/80 font-semibold">Wager:</span>
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.pair}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratSideInputChange('pair', e.target.value)}
                      onBlur={() => handleBaccaratSideInputBlur('pair')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-amber-500/50 rounded text-center font-mono font-bold text-white text-xs py-0.5 focus:outline-none focus:border-amber-400"
                      title="Type wager (e.g. 25, 5k, 1m)"
                    />
                  </div>
                </div>
              )}

              {/* DRAGON BONUS SIDE BET */}
              {baccaratOfferedSides.includes('dragonBonus') && (
                <div className="bg-[#120508] p-3 rounded-2xl border border-amber-500/40 flex flex-col justify-between text-xs space-y-2 relative">
                  <div className="flex justify-between items-center text-amber-300 font-bold gap-2">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      Dragon Bonus (30:1)
                      {baccaratSideResults?.dragon && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-black ${
                          baccaratSideResults.dragon.profit > 0
                            ? 'bg-emerald-500 text-black'
                            : baccaratSideResults.dragon.profit === 0
                            ? 'bg-slate-800 text-slate-200'
                            : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}>
                          {baccaratSideResults.dragon.profit > 0
                            ? `+${baccaratSideResults.dragon.profit.toLocaleString()}`
                            : baccaratSideResults.dragon.profit === 0
                            ? '0'
                            : `-${Math.abs(baccaratSideResults.dragon.profit).toLocaleString()}`} {baccaratSideResults.dragon.desc}
                        </span>
                      )}
                    </span>
                    {baccaratDragonSide.wager > 0 && !baccaratDealing && (
                      <button
                        type="button"
                        onClick={handleClearDragonSide}
                        className="p-1 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-[10px] cursor-pointer"
                        title="Clear Dragon Bet"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'playerDragon', name: 'Player Dragon', desc: 'Win 4-9 / Natural' },
                      { id: 'bankerDragon', name: 'Banker Dragon', desc: 'Win 4-9 / Natural' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={baccaratDealing}
                        onClick={() => handleClickBaccaratSideSpot('dragon', opt.id)}
                        className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                          baccaratDragonSide.choice === opt.id
                            ? 'bg-amber-400 text-black border-amber-300 font-black shadow-md'
                            : 'bg-black/30 border-red-900/60 text-slate-300 hover:bg-black/50'
                        }`}
                      >
                        <div className="text-[11px] leading-tight font-bold">{opt.name}</div>
                        <div className="text-[9px] text-slate-400 mt-0.5">{opt.desc}</div>
                        {baccaratDragonSide.choice === opt.id && (
                          <div className="text-[10px] font-mono font-black mt-1">{baccaratDragonSide.wager.toLocaleString()}</div>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-900/40">
                    <span className="text-[10px] text-amber-300/80 font-semibold">Wager:</span>
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.dragon}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratSideInputChange('dragon', e.target.value)}
                      onBlur={() => handleBaccaratSideInputBlur('dragon')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-amber-500/50 rounded text-center font-mono font-bold text-white text-xs py-0.5 focus:outline-none focus:border-amber-400"
                      title="Type wager (e.g. 25, 5k, 1m)"
                    />
                  </div>
                </div>
              )}

              {/* BIG & SMALL SIDE BET */}
              {baccaratOfferedSides.includes('bigSmall') && (
                <div className="bg-[#120508] p-3 rounded-2xl border border-amber-500/40 flex flex-col justify-between text-xs space-y-2 relative">
                  <div className="flex justify-between items-center text-amber-300 font-bold gap-2">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      Big & Small
                      {baccaratSideResults?.bigSmall && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-black ${
                          baccaratSideResults.bigSmall.profit > 0 ? 'bg-emerald-500 text-black' : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}>
                          {baccaratSideResults.bigSmall.profit > 0 ? `+${baccaratSideResults.bigSmall.profit.toLocaleString()}` : `-${Math.abs(baccaratSideResults.bigSmall.profit).toLocaleString()}`} {baccaratSideResults.bigSmall.desc}
                        </span>
                      )}
                    </span>
                    {baccaratBigSmallSide.wager > 0 && !baccaratDealing && (
                      <button
                        type="button"
                        onClick={handleClearBigSmallSide}
                        className="p-1 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-[10px] cursor-pointer"
                        title="Clear Big/Small Bet"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'small', name: 'Small (1.5:1)', desc: '4 cards total' },
                      { id: 'big', name: 'Big (0.54:1)', desc: '5-6 cards total' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={baccaratDealing}
                        onClick={() => handleClickBaccaratSideSpot('bigSmall', opt.id)}
                        className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                          baccaratBigSmallSide.choice === opt.id
                            ? 'bg-amber-400 text-black border-amber-300 font-black shadow-md'
                            : 'bg-black/30 border-red-900/60 text-slate-300 hover:bg-black/50'
                        }`}
                      >
                        <div className="text-[11px] leading-tight font-bold">{opt.name}</div>
                        <div className="text-[9px] text-slate-400 mt-0.5">{opt.desc}</div>
                        {baccaratBigSmallSide.choice === opt.id && (
                          <div className="text-[10px] font-mono font-black mt-1">{baccaratBigSmallSide.wager.toLocaleString()}</div>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-900/40">
                    <span className="text-[10px] text-amber-300/80 font-semibold">Wager:</span>
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.bigSmall}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratSideInputChange('bigSmall', e.target.value)}
                      onBlur={() => handleBaccaratSideInputBlur('bigSmall')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-amber-500/50 rounded text-center font-mono font-bold text-white text-xs py-0.5 focus:outline-none focus:border-amber-400"
                      title="Type wager (e.g. 25, 5k, 1m)"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM BACCARAT BAR */}
          <div className="z-20 bg-[#160608] p-3.5 sm:p-4 rounded-2xl border border-red-700/80 shadow-2xl flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-red-300 mr-1">Chip:</span>
              {currentBaccaratTier.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={baccaratDealing}
                  onClick={() => setBaccaratSelectedChip(chip)}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                    baccaratSelectedChip === chip
                      ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                      : 'bg-red-950 hover:bg-red-900 text-red-200 border-red-700'
                  }`}
                >
                  {formatChipLabel(chip)}
                </button>
              ))}
              <button
                type="button"
                disabled={baccaratDealing}
                onClick={() => setBaccaratSelectedChip('max')}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  baccaratSelectedChip === 'max'
                    ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                    : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60'
                }`}
              >
                MAX
              </button>
              <button
                type="button"
                disabled={baccaratDealing}
                onClick={() => setBaccaratSelectedChip('clear')}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  baccaratSelectedChip === 'clear'
                    ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg'
                    : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-700'
                }`}
              >
                CLEAR
              </button>

              <button
                type="button"
                onClick={handleClearAllBaccaratBets}
                disabled={totalBaccaratWagers === 0 || baccaratDealing}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer ml-1"
              >
                Clear All Bets
              </button>
              <button
                type="button"
                onClick={handleRebetBaccarat}
                disabled={(baccaratLastMainBets.player + baccaratLastMainBets.banker + baccaratLastMainBets.tie) === 0 || baccaratDealing}
                className="px-3 py-1.5 rounded-xl bg-red-950 hover:bg-red-900 text-red-200 border border-red-800 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Same Bet [S]
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[10px] text-slate-400 font-bold">Total Wager</div>
                <div className="text-base font-black font-mono text-amber-300">
                  {totalBaccaratWagers.toLocaleString()}
                </div>
              </div>

              <button
                type="button"
                onClick={handleDealBaccarat}
                disabled={(mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-red-600 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
              >
                <Play size={18} />
                {baccaratDealing ? (
                  'Dealing...'
                ) : isMultiplayer ? (
                  mpStage === 'wager' ? (
                    mpCurrentBetIndex < activeBettors.length - 1 ? (
                      <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                    ) : (
                      <>Show Bets →</>
                    )
                  ) : (
                    <>Deal Cards</>
                  )
                ) : (
                  'Deal Hand'
                )}
              </button>
            </div>
          </div>
        </div>
      ) : activeGame === 'craps' ? (
        /* ============================================================== */
        /* GAME VIEW 4: CRAPS (DICE) FELT LAYOUT                          */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-4 flex-1 rounded-3xl bg-gradient-to-b from-[#082030] via-[#051622] to-[#020b12] border-8 border-[#0e3b56] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden text-white font-sans">
          
          {/* 3D DICE THROW ANIMATION OVERLAY WHEN ROLLING */}
          {crapsRolling && (
            <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center space-y-5 animate-fade-in pointer-events-none">
              <div className="text-amber-300 font-serif font-black tracking-[0.2em] text-xl uppercase animate-pulse">
                🎲 Shooter Throwing Dice Across Felt...
              </div>
              <div className="flex items-center gap-8">
                <div className="dice-throw-1 w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 via-red-600 to-rose-950 border-4 border-white text-white font-black font-mono flex items-center justify-center text-4xl shadow-[0_0_35px_rgba(239,68,68,0.9)]">
                  {crapsLastDice[0]}
                </div>
                <div className="dice-throw-2 w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 via-red-600 to-rose-950 border-4 border-white text-white font-black font-mono flex items-center justify-center text-4xl shadow-[0_0_35px_rgba(239,68,68,0.9)]">
                  {crapsLastDice[1]}
                </div>
              </div>
              <div className="text-xs font-mono font-bold text-cyan-300 tracking-wider">
                Rolling: {crapsLastDice[0]} + {crapsLastDice[1]} = {crapsLastDice[0] + crapsLastDice[1]}
              </div>
            </div>
          )}

          {/* TABLE HEADER: SHOOTER BADGE, POINT PUCK & DICE HISTORY */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-800/60 pb-3 mb-3 z-10">
            <div className="flex items-center gap-3 flex-wrap">
              {/* SHOOTER BADGE (DEALER IS SHOOTER IN MULTIPLAYER) */}
              <div className="flex items-center gap-2 bg-[#041624] border border-cyan-500/60 px-3.5 py-1.5 rounded-2xl shadow">
                <span className="text-base">🎲</span>
                <div>
                  <div className="text-[9px] text-cyan-400 font-black uppercase tracking-wider">Shooter (Dealer)</div>
                  <div className="text-xs font-black text-amber-300">
                    {isMultiplayer ? (currentSession?.assignedDealer || 'House Dealer') : 'Shooter'}
                    {isMultiplayer && <span className="text-[9px] text-slate-400 ml-1 font-normal">(Does Not Bet)</span>}
                  </div>
                </div>
              </div>

              {/* POINT PUCK */}
              <div className={`px-4 py-2 rounded-2xl border-2 shadow-lg flex items-center gap-2 font-black ${
                crapsPoint !== null ? 'bg-amber-400 text-black border-amber-300 animate-pulse' : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}>
                <div className="text-xs uppercase tracking-wider">{crapsPoint !== null ? 'POINT ON' : 'OFF (COME OUT)'}</div>
                {crapsPoint !== null && (
                  <div className="text-xl font-mono font-black bg-black text-amber-300 px-2.5 py-0.5 rounded-xl">
                    {crapsPoint}
                  </div>
                )}
              </div>

              {/* RECENT DICE ROLL DISPLAY */}
              <div className="flex items-center gap-2 bg-[#04111c] border border-cyan-900/60 px-3 py-1.5 rounded-2xl">
                <span className="text-[10px] text-cyan-400 uppercase font-black">Last Roll:</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-7 h-7 rounded-lg bg-rose-600 border border-white text-white font-black font-mono flex items-center justify-center text-sm shadow">
                    {crapsLastDice[0]}
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-rose-600 border border-white text-white font-black font-mono flex items-center justify-center text-sm shadow">
                    {crapsLastDice[1]}
                  </div>
                  <span className="text-base font-black text-amber-300 font-mono ml-1">
                    ({crapsLastDice[0] + crapsLastDice[1]})
                  </span>
                </div>
              </div>

              {/* TOP ROLL DICE BUTTON */}
              <button
                type="button"
                onClick={handleRollCraps}
                disabled={
                  crapsRolling ||
                  (isMultiplayer
                    ? (mpStage === 'wager'
                        ? mpCrapsBettingMode !== 'editing_player'
                        : activeBettors.reduce((sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0), 0) <= 0)
                    : Object.values(crapsBets).reduce((s, v) => s + v, 0) <= 0)
                }
                className={`px-4 py-1.5 rounded-xl font-extrabold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                  crapsRolling ||
                  (isMultiplayer
                    ? (mpStage === 'wager'
                        ? mpCrapsBettingMode !== 'editing_player'
                        : activeBettors.reduce((sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0), 0) <= 0)
                    : Object.values(crapsBets).reduce((s, v) => s + v, 0) <= 0)
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : 'bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(20,184,166,0.5)] active:scale-95'
                }`}
              >
                <span>🎲</span>
                <span>
                  {isMultiplayer
                    ? (mpStage === 'wager'
                        ? (mpCrapsBettingMode === 'editing_player' ? 'Done Adjusting Bets ✓' : 'Select Player Below')
                        : 'Shooter Roll Dice 🎲')
                    : 'Roll Dice 🎲'}
                </span>
              </button>
            </div>

            {/* RECENT ROLL HISTORY TRACKER */}
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-xs py-1">
              {crapsHistory.map((item, idx) => (
                <div key={idx} className="flex flex-col items-center bg-[#092233] border border-cyan-800/40 px-2 py-0.5 rounded-lg shrink-0">
                  <span className="text-xs font-black font-mono text-amber-300">{item.sum}</span>
                  <span className="text-[8px] font-mono text-cyan-400">{item.d1}+{item.d2}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ALL PLAYERS CRAPS BETS DISPLAY IN MULTIPLAYER REVEAL STAGE */}
          {isMultiplayer && mpStage === 'reveal' && (
            <div className="my-2 z-10 bg-[#061726] p-3.5 rounded-2xl border border-cyan-500/60 shadow-xl space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-cyan-900/40 pb-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMpStage('wager');
                    setMpCrapsBettingMode('select_player');
                  }}
                  disabled={crapsRolling}
                  className="px-3 py-1 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-[11px] font-bold cursor-pointer disabled:opacity-40"
                >
                  ← Change Bets
                </button>
                <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center">
                  All Players Placed Bets — Ready for Shooter Roll!
                </div>
                <div className="w-20 hidden sm:block" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {activeBettors.map((p) => {
                  const pBetsObj = mpWagersPerPlayer[p.id] || {};
                  const betEntries = Object.entries(pBetsObj).filter(([_, v]) => v > 0);
                  const playerTotal = betEntries.reduce((s, [_, v]) => s + v, 0);
                  const betItems = betEntries.map(([k, v]) => `${CRAPS_BET_NAMES[k] || k}: ${v.toLocaleString()}`);
                  return (
                    <div key={p.id} className="bg-[#092235] p-2.5 rounded-xl border border-cyan-800/60 flex flex-col gap-1">
                      <div className="flex justify-between font-bold text-white border-b border-cyan-900/40 pb-0.5">
                        <span>{p.name}:</span>
                        <span className="text-amber-300 font-extrabold">{playerTotal.toLocaleString()}</span>
                      </div>
                      <div className="text-[11px] text-cyan-200/90 leading-tight">
                        {betItems.length > 0 ? betItems.join(' · ') : 'No bets'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MULTIPLAYER CRAPS PLAYER SELECTION SCREEN & ACTIVE EDITING BANNER */}
          {isMultiplayer && mpStage === 'wager' && mpCrapsBettingMode === 'select_player' ? (
            <div className="z-30 bg-[#061826]/95 backdrop-blur-md p-6 rounded-3xl border-2 border-cyan-500/80 shadow-2xl flex flex-col gap-5 my-4 animate-fade-in">
              <div className="text-center space-y-1">
                <div className="text-xs font-black text-cyan-400 uppercase tracking-widest">
                  🎲 Play With Friends — Craps Betting Phase
                </div>
                <h3 className="text-xl font-black text-amber-300 font-serif">
                  Select a Player to Change or Place Bets
                </h3>
                <p className="text-xs text-slate-300">
                  Each player can click their name below to adjust wagers on the felt, then press Done.
                </p>
              </div>

              {crapsResultBanner && (
                <div className="bg-[#092235] border border-cyan-700/80 rounded-2xl p-3 text-xs font-mono text-center space-y-1">
                  <div className="font-black text-amber-300">
                    Last Roll: {crapsResultBanner.d1} + {crapsResultBanner.d2} = {crapsResultBanner.sum} ·{' '}
                    <span className={crapsResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      Table Net: {crapsResultBanner.netProfit >= 0 ? `+${crapsResultBanner.netProfit.toLocaleString()}` : `-${Math.abs(crapsResultBanner.netProfit).toLocaleString()}`}
                    </span>
                  </div>
                  {crapsResultBanner.notes?.length > 0 && (
                    <div className="text-[11px] text-cyan-200/90">{crapsResultBanner.notes.join(' · ')}</div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {activeBettors.map((p, idx) => {
                  const pBetsObj = mpWagersPerPlayer[p.id] || {};
                  const betEntries = Object.entries(pBetsObj).filter(([_, v]) => v > 0);
                  const playerTotal = betEntries.reduce((s, [_, v]) => s + v, 0);
                  const betItems = betEntries.map(([k, v]) => `${CRAPS_BET_NAMES[k] || k}: ${v.toLocaleString()}`);

                  return (
                    <div
                      key={p.id}
                      className="bg-[#0a2336] p-4 rounded-2xl border border-cyan-700/80 hover:border-amber-400 transition-all flex flex-col justify-between gap-3 shadow-lg"
                    >
                      <div>
                        <div className="flex justify-between items-center border-b border-cyan-900/60 pb-2 mb-2">
                          <span className="font-extrabold text-white text-sm flex items-center gap-2">
                            <span>👤</span> {p.name}
                          </span>
                          <span className="text-xs font-mono font-bold text-cyan-300 bg-[#04111c] px-2 py-0.5 rounded-lg border border-cyan-800">
                            {p.bankroll?.toLocaleString()}
                          </span>
                        </div>
                        <div className="text-xs font-mono space-y-1">
                          <div className="text-slate-400 text-[11px]">Active Wagers:</div>
                          <div className="text-amber-300 font-bold min-h-[32px] text-[11px] leading-tight">
                            {betItems.length > 0 ? betItems.join(' · ') : 'No bets placed yet'}
                          </div>
                          <div className="text-cyan-400 font-black text-xs pt-1 border-t border-cyan-950">
                            Total Wager: {playerTotal.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setCrapsError('');
                          setMpCrapsEditingPlayerId(p.id);
                          setMpCurrentBetIndex(idx);
                          const existingBets = { ...(mpWagersPerPlayer[p.id] || {}) };
                          setCrapsBets(existingBets);
                          syncCrapsInputTextsFromBets(existingBets);
                          setMpCrapsBettingMode('editing_player');
                        }}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                      >
                        <span>🎲</span> Change / Place Bets
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const totalAll = activeBettors.reduce(
                      (sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0),
                      0
                    );
                    if (totalAll < currentCrapsTier.minBet) {
                      setCrapsError(`At least ${currentCrapsTier.minBet.toLocaleString()} in total bets must be placed before rolling.`);
                      return;
                    }
                    setCrapsError('');
                    setMpStage('reveal');
                    setMpCrapsBettingMode('ready_to_roll');
                  }}
                  className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                >
                  <span>🎲</span> All Players Done — Return to Table & Roll →
                </button>
              </div>
            </div>
          ) : isMultiplayer && mpStage === 'wager' && mpCrapsBettingMode === 'editing_player' ? (
            <div className="my-1.5 z-10 bg-gradient-to-r from-cyan-900 via-[#0a273c] to-cyan-900 p-3 rounded-2xl border-2 border-amber-400/80 text-center flex items-center justify-between gap-3 flex-wrap shadow-xl">
              <div className="text-xs font-black text-amber-300 flex items-center gap-2">
                <span className="text-base">👤</span>
                <span>Currently Editing Bets For: <strong className="text-white text-sm uppercase tracking-wide">{currentMpBettor?.name || 'Player'}</strong></span>
              </div>
              <button
                type="button"
                onClick={handleSaveCurrentCrapsPlayerBets}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95 flex items-center gap-1.5"
              >
                <span>✓</span> Done Adjusting Bets
              </button>
            </div>
          ) : null}

          {/* TRENDS PANEL: SHOOTER STREAK, GLOWING ALL TALL/SMALL GRID & PASS vs DON'T PASS RATIO */}
          <div className="my-2 z-10 bg-[#061726] p-3 rounded-2xl border border-cyan-800/80 shadow-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              
              {/* SHOOTER STREAK */}
              <div className="flex items-center gap-2 bg-[#09243b] px-3 py-1.5 rounded-xl border border-cyan-700/60 font-mono">
                <span className="text-amber-400 font-black">🔥 Shooter Streak:</span>
                <span className="text-amber-300 font-black text-sm">{crapsShooterStreak} Rolls</span>
                <span className="text-[10px] text-cyan-400/80 font-normal">Without 7</span>
              </div>

              {/* PASS vs DON'T PASS RATIO PERCENTAGE BAR */}
              {(() => {
                const totalHits = crapsPassHits + crapsDontPassHits;
                const passPct = totalHits > 0 ? Math.round((crapsPassHits / totalHits) * 100) : 50;
                const dontPct = totalHits > 0 ? 100 - passPct : 50;

                return (
                  <div className="flex-1 min-w-[200px] bg-[#030d17] p-2 rounded-xl border border-cyan-900/60 space-y-1">
                    <div className="flex justify-between text-[10px] font-black font-mono">
                      <span className="text-emerald-400">Pass Line {passPct}% ({crapsPassHits} {crapsPassHits === 1 ? 'hit' : 'hits'})</span>
                      <span className="text-rose-400">Don't Pass {dontPct}% ({crapsDontPassHits} {crapsDontPassHits === 1 ? 'hit' : 'hits'})</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden flex">
                      <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${passPct}%` }} />
                      <div className="bg-rose-500 h-full transition-all duration-300" style={{ width: `${dontPct}%` }} />
                    </div>
                  </div>
                );
              })()}

            </div>

            {/* GLOWING ALL SMALL / ALL TALL / MAKE 'EM ALL TRACKER GRID */}
            <div className="space-y-1 pt-1 border-t border-cyan-900/60">
              <div className="flex justify-between items-center text-[10px] font-black text-cyan-300 uppercase tracking-wider">
                <span>All Small (2-6) & All Tall (8-12) Live Sequence Tracker</span>
                <span className="text-amber-400 font-mono font-bold">
                  {crapsHitsTracker.size}/10 Numbers Hit
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 overflow-x-auto py-1">
                {/* SMALL NUMBERS: 2, 3, 4, 5, 6 */}
                <div className="flex items-center gap-1 bg-[#092235] p-1.5 rounded-xl border border-emerald-900/60">
                  <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mr-1">SMALL</span>
                  {[2, 3, 4, 5, 6].map((num) => {
                    const hit = crapsHitsTracker.has(num);
                    return (
                      <div
                        key={num}
                        className={`w-8 h-8 rounded-xl font-mono flex flex-col items-center justify-center transition-all ${
                          hit
                            ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600 text-black font-black shadow-[0_0_15px_rgba(245,158,11,0.9)] border-2 border-amber-300 scale-105'
                            : 'bg-black/50 text-slate-500 font-bold border border-cyan-900/60 opacity-60'
                        }`}
                      >
                        <span className="text-[9px] leading-none font-black">{hit ? '✓' : '•'}</span>
                        <span className="text-xs font-black">{num}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="text-xs text-slate-500 font-bold px-1">7 (Reset)</div>

                {/* TALL NUMBERS: 8, 9, 10, 11, 12 */}
                <div className="flex items-center gap-1 bg-[#092235] p-1.5 rounded-xl border border-purple-900/60">
                  <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest mr-1">TALL</span>
                  {[8, 9, 10, 11, 12].map((num) => {
                    const hit = crapsHitsTracker.has(num);
                    return (
                      <div
                        key={num}
                        className={`w-8 h-8 rounded-xl font-mono flex flex-col items-center justify-center transition-all ${
                          hit
                            ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600 text-black font-black shadow-[0_0_15px_rgba(245,158,11,0.9)] border-2 border-amber-300 scale-105'
                            : 'bg-black/50 text-slate-500 font-bold border border-cyan-900/60 opacity-60'
                        }`}
                      >
                        <span className="text-[9px] leading-none font-black">{hit ? '✓' : '•'}</span>
                        <span className="text-xs font-black">{num}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

          </div>

          {/* RESULT BANNER */}
          {crapsResultBanner && (
            <div className={`p-3 rounded-2xl border-2 mb-3 text-center shadow-xl space-y-1 z-10 ${
              crapsResultBanner.netProfit > 0
                ? 'bg-emerald-950/90 border-emerald-500 text-emerald-200'
                : crapsResultBanner.netProfit < 0
                ? 'bg-rose-950/90 border-rose-500 text-rose-200'
                : 'bg-slate-900/90 border-amber-500/60 text-amber-300'
            }`}>
              <div className="text-base font-black flex items-center justify-center gap-2">
                <span>Rolled {crapsResultBanner.d1} + {crapsResultBanner.d2} = <strong className="text-amber-300 font-mono text-lg">{crapsResultBanner.sum}</strong></span>
                <span className="text-sm font-extrabold font-mono">
                  ({crapsResultBanner.netProfit >= 0 ? `+${crapsResultBanner.netProfit.toLocaleString()}` : `-${Math.abs(crapsResultBanner.netProfit).toLocaleString()}`})
                </span>
              </div>
              {crapsResultBanner.notes?.length > 0 && (
                <div className="text-xs text-slate-300 flex flex-wrap justify-center gap-2 pt-1 font-mono">
                  {crapsResultBanner.notes.map((note, nIdx) => (
                    <span key={nIdx} className="bg-black/40 px-2 py-0.5 rounded border border-white/10">{note}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MAIN CRAPS FELT BETTING GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 my-2 z-10">
            
            {/* COLUMN 1: PLACE BETS & LINE BETS */}
            <div className="space-y-4 lg:col-span-2">
              
              {/* PLACE BETS (4, 5, 6, 8, 9, 10 + 2, 3, 11, 12 in Unfair Crapless Craps) */}
              <div>
                <div className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>{isUnfair ? 'Place Bets (Crapless Craps 2-12)' : 'Place Bets (Stays across rolls)'}</span>
                  <span className="text-[10px] text-cyan-400/80 font-normal">Max {currentCrapsTier.maxBet.toLocaleString()}</span>
                </div>
                <div className={`grid gap-2 ${isUnfair ? 'grid-cols-5 sm:grid-cols-10' : 'grid-cols-6'}`}>
                  {(isUnfair
                    ? [
                        { num: 2, odds: '11:2', key: 'place2' },
                        { num: 3, odds: '11:4', key: 'place3' },
                        { num: 4, odds: '9:5', key: 'place4' },
                        { num: 5, odds: '7:5', key: 'place5' },
                        { num: 6, odds: '7:6', key: 'place6' },
                        { num: 8, odds: '7:6', key: 'place8' },
                        { num: 9, odds: '7:5', key: 'place9' },
                        { num: 10, odds: '9:5', key: 'place10' },
                        { num: 11, odds: '11:4', key: 'place11' },
                        { num: 12, odds: '11:2', key: 'place12' },
                      ]
                    : [
                        { num: 4, odds: '9:5', key: 'place4' },
                        { num: 5, odds: '7:5', key: 'place5' },
                        { num: 6, odds: '7:6', key: 'place6' },
                        { num: 8, odds: '7:6', key: 'place8' },
                        { num: 9, odds: '7:5', key: 'place9' },
                        { num: 10, odds: '9:5', key: 'place10' },
                      ]
                  ).map((item) => {
                    const wager = crapsBets[item.key] || 0;
                    const isPoint = crapsPoint === item.num;
                    return (
                      <div
                        key={item.key}
                        onClick={() => handleAddCrapsBet(item.key, crapsSelectedChip)}
                        className={`p-2 rounded-2xl border-2 flex flex-col items-center justify-between cursor-pointer transition-all shadow-md relative group ${
                          isPoint
                            ? 'bg-amber-950/80 border-amber-400 text-amber-300'
                            : wager > 0
                            ? 'bg-cyan-950 border-cyan-400 text-white'
                            : 'bg-[#081a28] border-cyan-800/60 text-cyan-200 hover:border-cyan-400'
                        }`}
                      >
                        {isPoint && (
                          <span className="absolute -top-2.5 bg-amber-400 text-black text-[9px] font-black px-1.5 py-0.2 rounded-full uppercase">
                            POINT
                          </span>
                        )}
                        <span className="text-xl sm:text-2xl font-black font-mono">{item.num}</span>
                        <span className="text-[9px] font-mono text-cyan-300 font-bold">{item.odds}</span>
                        <input
                          type="text"
                          disabled={crapsRolling}
                          value={crapsInputTexts[item.key] ?? (wager > 0 ? String(wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleCrapsInputChange(item.key, e.target.value)}
                          onBlur={() => handleCrapsInputBlur(item.key)}
                          placeholder="0"
                          className="w-full mt-1 bg-black/50 border border-cyan-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* LINE BETS & ODDS */}
              <div className="grid grid-cols-2 gap-3">
                {/* PASS LINE */}
                <div
                  onClick={() => handleAddCrapsBet('passLine', crapsSelectedChip)}
                  className={`p-4 rounded-2xl border-2 flex flex-col justify-between cursor-pointer transition-all shadow-md ${
                    (crapsBets.passLine || 0) > 0
                      ? 'bg-emerald-950 border-emerald-400 text-white'
                      : 'bg-[#061c16] border-emerald-800/60 text-emerald-200 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-black text-sm text-emerald-300 uppercase">PASS LINE</span>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">1:1</span>
                  </div>
                  <p className="text-[10px] text-slate-300 my-1">
                    {crapsPoint === null ? (isUnfair ? 'Win 7 · Points 2-6, 8-12' : 'Win 7/11 · Lose 2/3/12') : `Win on ${crapsPoint} · Lose on 7`}
                  </p>
                  <div className="flex justify-between items-center gap-2 pt-1.5 border-t border-emerald-800/40">
                    <span className="text-[10px] text-emerald-400 font-bold">Wager:</span>
                    <input
                      type="text"
                      disabled={crapsRolling}
                      value={crapsInputTexts.passLine ?? ((crapsBets.passLine || 0) > 0 ? String(crapsBets.passLine) : '0')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleCrapsInputChange('passLine', e.target.value)}
                      onBlur={() => handleCrapsInputBlur('passLine')}
                      placeholder="0"
                      className="w-24 bg-black/50 border border-emerald-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* DON'T PASS */}
                <div
                  onClick={() => handleAddCrapsBet('dontPass', crapsSelectedChip)}
                  className={`p-4 rounded-2xl border-2 flex flex-col justify-between cursor-pointer transition-all shadow-md ${
                    (crapsBets.dontPass || 0) > 0
                      ? 'bg-rose-950 border-rose-400 text-white'
                      : 'bg-[#1c080b] border-rose-800/60 text-rose-200 hover:border-rose-400'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-black text-sm text-rose-300 uppercase">DON'T PASS</span>
                    <span className="text-[10px] font-mono text-rose-400 font-bold">1:1</span>
                  </div>
                  <p className="text-[10px] text-slate-300 my-1">
                    {crapsPoint === null ? (isUnfair ? 'Lose 7 · Points 2-6, 8-12' : 'Win 2/3 · Push 12 · Lose 7/11') : `Win on 7 · Lose on ${crapsPoint}`}
                  </p>
                  <div className="flex justify-between items-center gap-2 pt-1.5 border-t border-rose-800/40">
                    <span className="text-[10px] text-rose-400 font-bold">Wager:</span>
                    <input
                      type="text"
                      disabled={crapsRolling}
                      value={crapsInputTexts.dontPass ?? ((crapsBets.dontPass || 0) > 0 ? String(crapsBets.dontPass) : '0')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleCrapsInputChange('dontPass', e.target.value)}
                      onBlur={() => handleCrapsInputBlur('dontPass')}
                      placeholder="0"
                      className="w-24 bg-black/50 border border-rose-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* FREE ODDS */}
                <div
                  onClick={() => {
                    if (crapsPoint !== null) handleAddCrapsBet('takeOdds', crapsSelectedChip);
                  }}
                  className={`p-3 rounded-2xl border-2 flex flex-col justify-between transition-all shadow-md ${
                    crapsPoint === null
                      ? 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-800'
                      : (crapsBets.takeOdds || 0) > 0
                      ? 'bg-amber-950 border-amber-400 text-white cursor-pointer'
                      : 'bg-[#1a1406] border-amber-700/60 text-amber-200 hover:border-amber-400 cursor-pointer'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-black text-xs text-amber-300 uppercase">FREE ODDS</span>
                    <span className="text-[9px] font-mono text-amber-400 font-bold">
                      {crapsPoint === 2 || crapsPoint === 12
                        ? '6:1 (2.5x Line)'
                        : crapsPoint === 3 || crapsPoint === 11
                        ? '3:1 (3x Line)'
                        : crapsPoint === 4 || crapsPoint === 10
                        ? '2:1 (3x Line)'
                        : crapsPoint === 5 || crapsPoint === 9
                        ? '3:2 (4x Line)'
                        : '6:5 (5x Line)'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-2 pt-1.5 border-t border-amber-800/40 mt-1">
                    <span className="text-[10px] text-amber-400 font-bold">Wager:</span>
                    <input
                      type="text"
                      disabled={crapsRolling || crapsPoint === null}
                      value={crapsInputTexts.takeOdds ?? ((crapsBets.takeOdds || 0) > 0 ? String(crapsBets.takeOdds) : '0')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleCrapsInputChange('takeOdds', e.target.value)}
                      onBlur={() => handleCrapsInputBlur('takeOdds')}
                      placeholder="0"
                      className="w-20 bg-black/50 border border-amber-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* LAY ODDS */}
                <div
                  onClick={() => {
                    if (crapsPoint !== null) handleAddCrapsBet('layOdds', crapsSelectedChip);
                  }}
                  className={`p-3 rounded-2xl border-2 flex flex-col justify-between transition-all shadow-md ${
                    crapsPoint === null
                      ? 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-800'
                      : (crapsBets.layOdds || 0) > 0
                      ? 'bg-purple-950 border-purple-400 text-white cursor-pointer'
                      : 'bg-[#180624] border-purple-700/60 text-purple-200 hover:border-purple-400 cursor-pointer'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-black text-xs text-purple-300 uppercase">LAYING ODDS</span>
                    <span className="text-[9px] font-mono text-purple-400 font-bold">
                      {crapsPoint === 2 || crapsPoint === 12
                        ? '1:6'
                        : crapsPoint === 3 || crapsPoint === 11
                        ? '1:3'
                        : crapsPoint === 4 || crapsPoint === 10
                        ? '1:2'
                        : crapsPoint === 5 || crapsPoint === 9
                        ? '2:3'
                        : '5:6'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center gap-2 pt-1.5 border-t border-purple-800/40 mt-1">
                    <span className="text-[10px] text-purple-400 font-bold">Wager:</span>
                    <input
                      type="text"
                      disabled={crapsRolling || crapsPoint === null}
                      value={crapsInputTexts.layOdds ?? ((crapsBets.layOdds || 0) > 0 ? String(crapsBets.layOdds) : '0')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleCrapsInputChange('layOdds', e.target.value)}
                      onBlur={() => handleCrapsInputBlur('layOdds')}
                      placeholder="0"
                      className="w-20 bg-black/50 border border-purple-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>

              {/* FIELD BET (SINGLE ROLL) */}
              <div
                onClick={() => handleAddCrapsBet('field', crapsSelectedChip)}
                className={`p-4 rounded-2xl border-2 flex flex-col justify-between cursor-pointer transition-all shadow-md ${
                  (crapsBets.field || 0) > 0
                    ? 'bg-amber-950 border-amber-400 text-white'
                    : 'bg-[#140f04] border-amber-600/60 text-amber-200 hover:border-amber-400'
                }`}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-black text-base text-amber-300 tracking-wider">FIELD BET (SINGLE ROLL)</span>
                  <div className="flex gap-2 text-xs font-mono font-bold flex-wrap">
                    <span className="bg-amber-500 text-black px-2 py-0.5 rounded">2 (2:1)</span>
                    <span className="bg-cyan-900 text-cyan-200 px-2 py-0.5 rounded">3,4,9,10,11 (1:1)</span>
                    <span className="bg-purple-600 text-white px-2 py-0.5 rounded">
                      {isUnfair ? '12 (2:1)' : '12 (3:1)'}
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-center gap-2 pt-2 border-t border-amber-700/40 mt-2">
                  <span className="text-xs text-amber-300 font-bold">Field Wager (Tap card or type):</span>
                  <input
                    type="text"
                    disabled={crapsRolling}
                    value={crapsInputTexts.field ?? ((crapsBets.field || 0) > 0 ? String(crapsBets.field) : '0')}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleCrapsInputChange('field', e.target.value)}
                    onBlur={() => handleCrapsInputBlur('field')}
                    placeholder="0"
                    className="w-28 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-amber-300 text-sm py-0.5 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

            </div>

            {/* COLUMN 2: HARDWAYS, PROPS, HORN BET & BONUS BETS */}
            <div className="space-y-4">
              
              {/* HARDWAYS (4, 6, 8, 10) */}
              <div>
                <div className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider mb-1.5 flex justify-between">
                  <span>Hardways (Stays across rolls)</span>
                  <span className="text-[10px] text-cyan-400/80 font-normal">Max {(currentCrapsTier.minBet * 10).toLocaleString()}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Hard 4 (2+2)', odds: '7:1', key: 'hard4' },
                    { label: 'Hard 6 (3+3)', odds: '9:1', key: 'hard6' },
                    { label: 'Hard 8 (4+4)', odds: '9:1', key: 'hard8' },
                    { label: 'Hard 10 (5+5)', odds: '7:1', key: 'hard10' },
                  ].map((hw) => {
                    const wager = crapsBets[hw.key] || 0;
                    return (
                      <div
                        key={hw.key}
                        onClick={() => handleAddCrapsBet(hw.key, crapsSelectedChip)}
                        className={`p-3 rounded-2xl border-2 flex flex-col justify-between gap-1.5 cursor-pointer transition-all shadow-md ${
                          wager > 0
                            ? 'bg-cyan-950 border-cyan-400 text-white'
                            : 'bg-[#081a28] border-cyan-800/60 text-cyan-200 hover:border-cyan-400'
                        }`}
                      >
                        <div className="flex justify-between items-center text-xs font-bold">
                          <span>{hw.label}</span>
                          <span className="font-mono text-amber-300">{hw.odds}</span>
                        </div>
                        <input
                          type="text"
                          disabled={crapsRolling}
                          value={crapsInputTexts[hw.key] ?? (wager > 0 ? String(wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleCrapsInputChange(hw.key, e.target.value)}
                          onBlur={() => handleCrapsInputBlur(hw.key)}
                          placeholder="0"
                          className="w-full bg-black/50 border border-cyan-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SINGLE-ROLL PROPS & DEDICATED HORN BET BOX */}
              <div>
                <div className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider mb-1.5 flex justify-between">
                  <span>Single-Roll Props & Horn Bet</span>
                  <span className="text-[10px] text-cyan-400/80 font-normal">Cleared after roll (Max {(currentCrapsTier.minBet * 10).toLocaleString()})</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Any 7', odds: '4:1', key: 'propSeven' },
                    { label: 'Any Craps (2,3,12)', odds: '7:1', key: 'propCraps' },
                    { label: '11 or 3', odds: '15:1', key: 'prop11or3' },
                    { label: '2 or 12', odds: '30:1', key: 'prop2or12' },
                  ].map((pr) => {
                    const wager = crapsBets[pr.key] || 0;
                    return (
                      <div
                        key={pr.key}
                        onClick={() => handleAddCrapsBet(pr.key, crapsSelectedChip)}
                        className={`p-3 rounded-2xl border-2 flex flex-col justify-between gap-1.5 cursor-pointer transition-all shadow-md ${
                          wager > 0
                            ? 'bg-amber-950 border-amber-400 text-white'
                            : 'bg-[#181105] border-amber-700/60 text-amber-200 hover:border-amber-400'
                        }`}
                      >
                        <div className="flex justify-between items-center text-xs font-bold">
                          <span>{pr.label}</span>
                          <span className="font-mono text-amber-300">{pr.odds}</span>
                        </div>
                        <input
                          type="text"
                          disabled={crapsRolling}
                          value={crapsInputTexts[pr.key] ?? (wager > 0 ? String(wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleCrapsInputChange(pr.key, e.target.value)}
                          onBlur={() => handleCrapsInputBlur(pr.key)}
                          placeholder="0"
                          className="w-full bg-black/50 border border-amber-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}

                  {/* DEDICATED HORN BET BOX */}
                  <div
                    onClick={() => handleAddCrapsBet('horn', crapsSelectedChip)}
                    className={`p-3 rounded-2xl border-2 col-span-2 flex items-center justify-between gap-2 cursor-pointer transition-all shadow-md ${
                      (crapsBets.horn || 0) > 0
                        ? 'bg-amber-950 border-amber-400 text-white ring-2 ring-amber-400/50'
                        : 'bg-[#1f1604] border-amber-500/70 text-amber-200 hover:border-amber-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-xs text-amber-300 uppercase">HORN BET (2, 3, 11, 12)</span>
                        <span className="text-[10px] font-mono font-bold bg-amber-500 text-black px-1.5 py-0.2 rounded">
                          15:1 / 30:1 (x4 Split)
                        </span>
                      </div>
                      <div className="text-[9px] text-slate-300 mt-0.5">
                        Splits wager equally across 2, 3, 11 & 12 (auto-rounds to multiple of 4)
                      </div>
                    </div>
                    <input
                      type="text"
                      disabled={crapsRolling}
                      value={crapsInputTexts.horn ?? ((crapsBets.horn || 0) > 0 ? String(crapsBets.horn) : '0')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleCrapsInputChange('horn', e.target.value)}
                      onBlur={() => handleCrapsInputBlur('horn')}
                      placeholder="0"
                      className="w-24 shrink-0 bg-black/50 border border-amber-500/50 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-1 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* BONUS BETS (ALL SMALL / ALL TALL / MAKE 'EM ALL) */}
              <div>
                <div className="text-xs font-extrabold text-cyan-300 uppercase tracking-wider mb-1.5 flex justify-between">
                  <span>Bonus Craps Bets (Max {(currentCrapsTier.minBet * 5).toLocaleString()})</span>
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'All Small (2-6 before 7)', odds: '30:1', key: 'allSmall', nums: [2,3,4,5,6] },
                    { label: 'All Tall (8-12 before 7)', odds: '30:1', key: 'allTall', nums: [8,9,10,11,12] },
                    { label: "Make 'Em All (2-12 before 7)", odds: '150:1', key: 'makeEmAll', nums: [2,3,4,5,6,8,9,10,11,12] },
                  ].map((bBet) => {
                    const wager = crapsBets[bBet.key] || 0;
                    const hitCount = bBet.nums.filter((n) => crapsHitsTracker.has(n)).length;
                    return (
                      <div
                        key={bBet.key}
                        onClick={() => handleAddCrapsBet(bBet.key, crapsSelectedChip)}
                        className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2 cursor-pointer transition-all shadow-md ${
                          wager > 0
                            ? 'bg-purple-950 border-purple-400 text-white'
                            : 'bg-[#12081f] border-purple-800/60 text-purple-200 hover:border-purple-400'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-purple-300">{bBet.label}</span>
                            <span className="text-[10px] font-mono font-bold text-amber-300 bg-amber-950 px-1.5 py-0.2 rounded border border-amber-600/40">
                              {bBet.odds}
                            </span>
                          </div>
                          <div className="text-[9px] text-slate-300 mt-0.5">
                            Progress: {hitCount}/{bBet.nums.length} hit ({bBet.nums.map(n => crapsHitsTracker.has(n) ? `✓${n}` : n).join(' ')})
                          </div>
                        </div>
                        <input
                          type="text"
                          disabled={crapsRolling}
                          value={crapsInputTexts[bBet.key] ?? (wager > 0 ? String(wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleCrapsInputChange(bBet.key, e.target.value)}
                          onBlur={() => handleCrapsInputBlur(bBet.key)}
                          placeholder="0"
                          className="w-24 shrink-0 bg-black/50 border border-purple-500/40 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-1 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>

          </div>

          {/* BOTTOM CONTROL BAR: CHIP SELECTOR, CLEARS & ROLL DICE BUTTON */}
          <div className="mt-4 pt-4 border-t border-cyan-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 z-10">
            
            {/* CHIP SELECTOR */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-cyan-300 uppercase">Select Chip:</span>
              {currentCrapsTier.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={crapsRolling}
                  onClick={() => setCrapsSelectedChip(chip)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow ${
                    crapsSelectedChip === chip
                      ? 'bg-amber-400 text-black border-2 border-amber-300 scale-105'
                      : 'bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-700/60'
                  }`}
                >
                  {formatChipLabel(chip)}
                </button>
              ))}
              <button
                type="button"
                disabled={crapsRolling}
                onClick={() => setCrapsSelectedChip('max')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow ${
                  crapsSelectedChip === 'max'
                    ? 'bg-amber-400 text-black border-2 border-amber-300 scale-105'
                    : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border border-rose-500/60'
                }`}
              >
                MAX
              </button>
              <button
                type="button"
                disabled={crapsRolling}
                onClick={() => setCrapsSelectedChip('clear')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow ${
                  crapsSelectedChip === 'clear'
                    ? 'bg-rose-500 text-white border-2 border-rose-300 scale-105'
                    : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-700/60'
                }`}
              >
                CLEAR
              </button>
            </div>

            {/* BET CONTROLS & ROLL BUTTON */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleClearSingleRollBets}
                disabled={crapsRolling}
                className="px-3 py-1.5 rounded-xl bg-purple-950 hover:bg-purple-900 border border-purple-700/60 text-purple-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Clear Single-Roll
              </button>

              <button
                type="button"
                onClick={handleRebetCraps}
                disabled={
                  crapsRolling ||
                  Object.values(crapsLastBets).reduce((s, v) => s + v, 0) === 0 ||
                  (isMultiplayer && mpStage === 'wager' && mpCrapsBettingMode !== 'editing_player')
                }
                className="px-3 py-1.5 rounded-xl bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Same Bet [S]
              </button>

              <button
                type="button"
                onClick={handleClearAllCrapsBets}
                disabled={crapsRolling}
                className="px-3 py-1.5 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-700/60 text-rose-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Clear All
              </button>

              <button
                type="button"
                onClick={handleRollCraps}
                disabled={
                  crapsRolling ||
                  (isMultiplayer
                    ? (mpStage === 'wager'
                        ? mpCrapsBettingMode !== 'editing_player'
                        : activeBettors.reduce((sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0), 0) <= 0)
                    : Object.values(crapsBets).reduce((s, v) => s + v, 0) <= 0)
                }
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
              >
                <Play size={18} />
                {crapsRolling ? (
                  'Shooter Rolling...'
                ) : isMultiplayer ? (
                  mpStage === 'wager' ? (
                    mpCrapsBettingMode === 'editing_player' ? (
                      <>Done Adjusting Bets ✓</>
                    ) : (
                      <>Select Player Above</>
                    )
                  ) : (
                    <>Shooter Roll Dice 🎲</>
                  )
                ) : (
                  'Roll Dice 🎲'
                )}
              </button>
            </div>

          </div>

        </div>
      ) : activeGame === 'ultimateth' ? (
        /* ============================================================== */
        /* GAME VIEW 5: ULTIMATE TEXAS HOLD 'EM FELT LAYOUT               */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-3xl bg-gradient-to-b from-[#140b2b] via-[#0e0720] to-[#080314] border-8 border-[#3b1c66] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-3 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

          {/* ERROR BANNER */}
          {uthError && (
            <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
              ⚠️ {uthError}
            </div>
          )}

          {/* COMPACT TOP ROW: DEALER HOLE CARDS + COMMUNITY BOARD SIDE BY SIDE */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 bg-[#120726]/70 border border-purple-800/50 rounded-2xl p-2.5 z-10">
            {/* DEALER CARDS */}
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-widest text-purple-300 font-black">Dealer</span>
                {uthDealerHandEval && (
                  <span className="text-[11px] font-bold text-amber-300 font-mono">
                    ({uthDealerHandEval.name}){!uthDealerQualifies ? ' · No Qualify' : ''}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {uthDealerCards.length > 0 ? (
                  uthDealerCards.map((c, i) => (
                    <CardView
                      key={`d-card-${i}`}
                      card={c}
                      size="small"
                      highlight={uthStage === 'showdown' && !!uthDealerHandEval?.bestCardIds?.includes(c.id)}
                    />
                  ))
                ) : (
                  <>
                    <CardView key="d-back-1" card={{ hidden: true }} size="small" />
                    <CardView key="d-back-2" card={{ hidden: true }} size="small" />
                  </>
                )}
              </div>
            </div>

            <div className="hidden md:block w-px h-16 bg-purple-800/60" />

            {/* COMMUNITY CARDS */}
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[10px] uppercase font-black tracking-widest text-amber-400">Board</span>
              <div className="flex items-center justify-center gap-2">
                {Array.from({ length: 5 }).map((_, idx) => {
                  const card = uthCommunityCards[idx];
                  return card ? (
                    <CardView
                      key={`comm-${idx}`}
                      card={card}
                      size="small"
                      highlight={uthStage === 'showdown' && !!uthDealerHandEval?.bestCardIds?.includes(card.id)}
                    />
                  ) : (
                    <div key={idx} className="w-11 h-16 rounded-xl border-2 border-dashed border-purple-800/80 bg-[#0d041c] flex items-center justify-center text-purple-500 font-black text-[9px]">
                      {idx < 3 ? 'FLOP' : idx === 3 ? 'TURN' : 'RIVER'}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* COMPACT SHOWDOWN RESULT BANNER */}
          {uthResultBanner && (
            <div className="p-2.5 rounded-2xl bg-gradient-to-r from-purple-950 via-[#1b0a33] to-purple-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-amber-300">🏆 {uthResultBanner.text}</span>
                <span className="text-purple-200 font-mono text-[11px]">{uthResultBanner.qualifyNote}</span>
              </div>
              <div className={`text-sm font-mono font-black ${uthResultBanner.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {uthResultBanner.totalNet >= 0 ? `+${uthResultBanner.totalNet.toLocaleString()}` : `-${Math.abs(uthResultBanner.totalNet).toLocaleString()}`}
              </div>
              {uthResultBanner.notes?.length > 0 && (
                <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-purple-800/60 pt-1">
                  {uthResultBanner.notes.map((note, i) => (
                    <span key={i}><span className="text-amber-400">▪</span> {note}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MAIN COMPACT 2-COLUMN WORKSPACE: NARROW LEFT BETTING LAYOUT + RIGHT PLAYER CARDS & ACTIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

            {/* LEFT COLUMN: NARROW BETTING LAYOUT (TRIPS TOP, ANTE/BLIND MID, PLAY BOTTOM) */}
            <div className="lg:col-span-5 bg-[#160933] p-3 rounded-2xl border-2 border-purple-600/60 shadow-2xl flex flex-col justify-center gap-2.5">
              {/* TRIPS (TOP) */}
              <div
                onClick={() => handleAddUthChip('trips', uthSelectedChip)}
                className={`w-48 mx-auto py-2 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow ${
                  uthBets.trips > 0
                    ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                    : 'bg-[#0f0521] border-purple-700/60 hover:border-purple-400'
                }`}
              >
                <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">TRIPS</span>
                <input
                  type="text"
                  disabled={uthStage !== 'betting' || uthDealing}
                  value={uthInputTexts.trips}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => handleUthInputChange('trips', e.target.value)}
                  onBlur={() => handleUthInputBlur('trips')}
                  placeholder="0"
                  className="w-28 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                />
              </div>

              {/* MIDDLE: ANTE (LEFT) & BLIND (RIGHT) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  onClick={() => handleAddUthChip('ante', uthSelectedChip)}
                  className={`py-2.5 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow ${
                    uthBets.ante > 0
                      ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]'
                      : 'bg-[#0f0521] border-purple-700/60 hover:border-purple-400'
                  }`}
                >
                  <span className="text-[11px] font-black text-cyan-300 tracking-wider uppercase">ANTE</span>
                  <input
                    type="text"
                    disabled={uthStage !== 'betting' || uthDealing}
                    value={uthInputTexts.ante}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleUthInputChange('ante', e.target.value)}
                    onBlur={() => handleUthInputBlur('ante')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-cyan-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-cyan-300 disabled:opacity-70"
                  />
                </div>

                <div
                  onClick={() => handleAddUthChip('blind', uthSelectedChip)}
                  className={`py-2.5 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow ${
                    uthBets.blind > 0
                      ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.35)]'
                      : 'bg-[#0f0521] border-purple-700/60 hover:border-purple-400'
                  }`}
                >
                  <span className="text-[11px] font-black text-emerald-300 tracking-wider uppercase">BLIND</span>
                  <input
                    type="text"
                    disabled={uthStage !== 'betting' || uthDealing}
                    value={uthInputTexts.blind}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleUthInputChange('blind', e.target.value)}
                    onBlur={() => handleUthInputBlur('blind')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-emerald-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-emerald-300 disabled:opacity-70"
                  />
                </div>
              </div>

              {/* PLAY (BOTTOM) */}
              <div
                className={`w-48 mx-auto py-2 px-3 rounded-xl border-2 flex flex-col items-center justify-center shadow ${
                  uthBets.play > 0
                    ? 'bg-amber-400/20 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                    : 'bg-[#0d041c] border-purple-900/80'
                }`}
              >
                <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">PLAY</span>
                <span className="text-base font-mono font-black text-amber-300">
                  {(uthBets.play || 0).toLocaleString()}
                </span>
              </div>
            </div>

            {/* RIGHT COLUMN: PLAYER HOLE CARDS + FOLD/CHECK/1X/2X/3X/4X + BETTING CHIPS */}
            <div className="lg:col-span-7 bg-[#120726]/90 p-3 rounded-2xl border border-purple-700/60 shadow-2xl flex flex-col justify-between gap-2.5">

              {/* PLAYER HOLE CARDS + SHOW CARDS BUTTON */}
              <div className="flex items-center justify-between gap-3 bg-[#0c041a] p-2.5 rounded-xl border border-purple-800/60">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-purple-300 font-black">
                    {isMultiplayer && currentMpBettor ? `${currentMpBettor.name}'s Cards` : 'Player Cards'}
                  </span>
                  {uthCardsRevealed && uthPlayerCards.length > 0 && uthCommunityCards.length >= 3 && (
                    <span className="text-xs font-bold text-emerald-400 font-mono">
                      {evaluate7CardPokerHand([...uthPlayerCards, ...uthCommunityCards]).name}
                    </span>
                  )}
                  {isMultiplayer && !uthCardsRevealed && (uthStage === 'preflop' || uthStage === 'flop' || uthStage === 'river') && (
                    <button
                      type="button"
                      onClick={handleShowUthCards}
                      disabled={uthDealing}
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Show Cards
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {uthPlayerCards.length > 0 ? (
                    uthPlayerCards.map((c, i) => <CardView key={`p-card-${i}`} card={c} size="small" />)
                  ) : (
                    <>
                      <CardView key="p-back-1" card={{ hidden: true }} size="small" />
                      <CardView key="p-back-2" card={{ hidden: true }} size="small" />
                    </>
                  )}
                </div>
              </div>

              {/* STREET-SPECIFIC AVAILABLE ACTIONS ONLY */}
              {!uthDealing && (!isMultiplayer || uthCardsRevealed) && (uthStage === 'preflop' || uthStage === 'flop' || uthStage === 'river') && (
                <div className={`grid gap-2 ${uthStage === 'preflop' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {uthStage === 'preflop' && (
                    <>
                      <button
                        type="button"
                        onClick={handleUthPreflopCheck}
                        className="py-2.5 px-2 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUthPreflopPlay(3)}
                        disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 3 > bankroll}
                        className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-cyan-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                      >
                        <span>3x</span>
                        {uthBets.ante > 0 && <span className="text-[10px] font-mono">{(uthBets.ante * 3).toLocaleString()}</span>}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUthPreflopPlay(4)}
                        disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 4 > bankroll}
                        className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                      >
                        <span>4x [B]</span>
                        {uthBets.ante > 0 && <span className="text-[10px] font-mono">{(uthBets.ante * 4).toLocaleString()}</span>}
                      </button>
                    </>
                  )}

                  {uthStage === 'flop' && (
                    <>
                      <button
                        type="button"
                        onClick={handleUthFlopCheck}
                        className="py-2.5 px-2 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        onClick={handleUthFlopPlay}
                        disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 2 > bankroll}
                        className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                      >
                        <span>2x [B]</span>
                        {uthBets.ante > 0 && <span className="text-[10px] font-mono">{(uthBets.ante * 2).toLocaleString()}</span>}
                      </button>
                    </>
                  )}

                  {uthStage === 'river' && (
                    <>
                      <button
                        type="button"
                        onClick={handleUthRiverFold}
                        className="py-2.5 px-2 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Fold [F]
                      </button>
                      <button
                        type="button"
                        onClick={handleUthRiverPlay}
                        disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 1 > bankroll}
                        className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                      >
                        <span>1x [B]</span>
                        {uthBets.ante > 0 && <span className="text-[10px] font-mono">{(uthBets.ante * 1).toLocaleString()}</span>}
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* BOTTOM RIGHT CONTROLS: BETTING CHIPS + DEAL HAND OR SHOWDOWN NEXT HAND */}
              {uthStage === 'betting' ? (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b0416] p-2.5 rounded-xl border border-purple-800/80">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setUthSelectedChip('clear')}
                      className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        uthSelectedChip === 'clear'
                          ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                          : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                      }`}
                    >
                      ✕ Clear
                    </button>

                    <button
                      type="button"
                      onClick={() => setUthSelectedChip('max')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        uthSelectedChip === 'max'
                          ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                          : 'bg-rose-900/80 text-rose-100 border border-rose-500/60 hover:bg-rose-800'
                      }`}
                    >
                      MAX
                    </button>

                    {currentUthTier.chips.map((chipVal) => (
                      <button
                        key={chipVal}
                        type="button"
                        onClick={() => setUthSelectedChip(chipVal)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                          uthSelectedChip === chipVal
                            ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                            : 'bg-[#211042] text-purple-200 border border-purple-700 hover:bg-[#2e175b]'
                        }`}
                      >
                        {formatChipLabel(chipVal)}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={handleClearAllUthBets}
                      disabled={uthDealing || (uthBets.ante <= 0 && uthBets.trips <= 0)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                    >
                      Clear All
                    </button>
                    <button
                      type="button"
                      onClick={handleRebetUth}
                      disabled={
                        uthDealing ||
                        ((isMultiplayer && currentMpBettor
                          ? (uthLastBetsByPlayer[currentMpBettor.id]?.ante || 0)
                          : (uthLastBets.ante || 0)) <= 0)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-purple-900 hover:bg-purple-800 disabled:opacity-40 text-purple-200 text-[11px] font-bold cursor-pointer"
                    >
                      Same Bet [S]
                    </button>
                    <button
                      type="button"
                      onClick={handleDealUth}
                      disabled={uthDealing || uthBets.ante <= 0}
                      className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                        uthDealing || uthBets.ante <= 0
                          ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                          : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                      }`}
                    >
                      <Play size={14} />
                      <span>{uthDealing ? 'Dealing...' : 'Deal Hand'}</span>
                    </button>
                  </div>
                </div>
              ) : uthStage === 'showdown' ? (
                <div className="flex items-center justify-end gap-2 bg-[#0b0416] p-2.5 rounded-xl border border-purple-800/80">
                  {isMultiplayer ? (
                    <button
                      type="button"
                      onClick={() => setMpStage('results')}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      View Leaderboard →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextUthHand}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Start Next Hand →
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between bg-[#0b0416] px-3 py-2 rounded-xl border border-purple-800/80 text-xs font-mono text-purple-200">
                  <span>
                    {uthDealing
                      ? 'Dealing cards...'
                      : isMultiplayer && !uthCardsRevealed
                      ? `Pass device to ${currentMpBettor?.name || 'next player'} and click Show Cards`
                      : uthStage === 'preflop'
                      ? 'Choose Check, 3x, or 4x'
                      : uthStage === 'flop'
                      ? 'Choose Check or 2x'
                      : 'Choose Fold or 1x'}
                  </span>
                  <span className="font-black text-amber-300">
                    Total In: {((uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0) + (uthBets.play || 0)).toLocaleString()}
                  </span>
                </div>
              )}

            </div>
          </div>
        </div>
      ) : activeGame === 'threecard' ? (
        /* ============================================================== */
        /* GAME VIEW 6: 3 CARD POKER FELT LAYOUT                          */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0a2d2d] via-[#072122] to-[#041415] border-4 sm:border-8 border-[#134e4e] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

          {/* ERROR BANNER */}
          {tcpError && (
            <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
              ⚠️ {tcpError}
            </div>
          )}

          {/* TOP ROW: DEALER HAND & QUICK RULE STRIP */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 bg-[#061c1d]/80 border border-teal-800/60 rounded-2xl p-2.5 sm:p-3 z-10">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                <span className="text-[10px] uppercase tracking-widest text-teal-300 font-black">Dealer</span>
                {tcpStage === 'showdown' && tcpDealerCards.length === 3 && !tcpDealerCards[0]?.hidden && (() => {
                  const dEval = evaluate3CardPokerHand(tcpDealerCards);
                  const qualifies = isDealerQualifies3CP(dEval);
                  return (
                    <span className="text-[11px] font-bold text-amber-300 font-mono">
                      ({dEval.name}){!qualifies ? ' · No Qualify' : ''}
                    </span>
                  );
                })()}
              </div>
              <div className="flex items-center gap-2">
                {tcpDealerCards.length > 0 ? (
                  tcpDealerCards.map((c, i) => (
                    <CardView key={`tcp-d-${i}`} card={c} size="small" />
                  ))
                ) : (
                  <>
                    <CardView key="tcp-db-1" card={{ hidden: true }} size="small" />
                    <CardView key="tcp-db-2" card={{ hidden: true }} size="small" />
                    <CardView key="tcp-db-3" card={{ hidden: true }} size="small" />
                  </>
                )}
              </div>
            </div>

            <div className="hidden md:block w-px h-16 bg-teal-800/60" />

            <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
              <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
                Queen-High Qualifies · Ante Bonus Always Live With Play
              </div>
              <div className="text-[11px] text-teal-200/90 font-mono flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-0.5">
                <span>Ante Bonus: SF 5:1 · Trips 4:1 · Str 1:1</span>
                <span>Pair Plus: up to {isUnfair ? '40:1' : '50:1'}</span>
                <span>6-Card: up to 1,000:1</span>
              </div>
            </div>
          </div>

          {/* SHOWDOWN RESULT BANNER */}
          {tcpResultBanner && (
            <div className="p-2.5 rounded-2xl bg-gradient-to-r from-teal-950 via-[#082c2c] to-teal-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-amber-300">🏆 {tcpResultBanner.text}</span>
                <span className="text-teal-200 font-mono text-[11px]">{tcpResultBanner.qualifyNote}</span>
              </div>
              <div className={`text-sm font-mono font-black ${tcpResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {tcpResultBanner.netProfit >= 0 ? `+${tcpResultBanner.netProfit.toLocaleString()}` : `-${Math.abs(tcpResultBanner.netProfit).toLocaleString()}`}
              </div>
              {tcpResultBanner.notes?.length > 0 && (
                <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-teal-800/60 pt-1">
                  {tcpResultBanner.notes.map((note, i) => (
                    <span key={i}><span className="text-amber-400">▪</span> {note}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MAIN WORKSPACE: LEFT BETTING LAYOUT + RIGHT PLAYER CARDS & ACTIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

            {/* LEFT COLUMN: PAIR PLUS, 6-CARD BONUS, ANTE, PLAY */}
            <div className="lg:col-span-5 bg-[#082425] p-3 rounded-2xl border-2 border-teal-600/60 shadow-2xl flex flex-col justify-center gap-2.5">
              {/* TOP ROW: SIDE BETS (PAIR PLUS + 6-CARD BONUS) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  onClick={() => handleAddTcpChip('pairPlus', tcpSelectedChip)}
                  className={`py-2 px-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                    tcpBets.pairPlus > 0
                      ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                      : 'bg-[#041819] border-teal-700/60 hover:border-teal-400'
                  }`}
                >
                  {tcpStage === 'betting' && !tcpDealing && tcpBets.pairPlus > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearTcpBet('pairPlus');
                      }}
                      className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                      title="Clear Pair Plus"
                    >
                      <X size={11} />
                    </button>
                  )}
                  <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">PAIR PLUS</span>
                  <input
                    type="text"
                    disabled={tcpStage !== 'betting' || tcpDealing}
                    value={tcpInputTexts.pairPlus}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleTcpInputChange('pairPlus', e.target.value)}
                    onBlur={() => handleTcpInputBlur('pairPlus')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                  />
                </div>

                <div
                  onClick={() => handleAddTcpChip('sixCard', tcpSelectedChip)}
                  className={`py-2 px-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                    tcpBets.sixCard > 0
                      ? 'bg-purple-500/20 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                      : 'bg-[#041819] border-teal-700/60 hover:border-teal-400'
                  }`}
                >
                  {tcpStage === 'betting' && !tcpDealing && tcpBets.sixCard > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearTcpBet('sixCard');
                      }}
                      className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                      title="Clear 6-Card Bonus"
                    >
                      <X size={11} />
                    </button>
                  )}
                  <span className="text-[11px] font-black text-purple-300 tracking-wider uppercase">6-CARD BONUS</span>
                  <input
                    type="text"
                    disabled={tcpStage !== 'betting' || tcpDealing}
                    value={tcpInputTexts.sixCard}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleTcpInputChange('sixCard', e.target.value)}
                    onBlur={() => handleTcpInputBlur('sixCard')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-purple-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-purple-400 disabled:opacity-70"
                  />
                </div>
              </div>

              {/* BOTTOM ROW: ANTE & PLAY */}
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  onClick={() => handleAddTcpChip('ante', tcpSelectedChip)}
                  className={`py-2.5 px-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                    tcpBets.ante > 0
                      ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]'
                      : 'bg-[#041819] border-teal-700/60 hover:border-teal-400'
                  }`}
                >
                  {tcpStage === 'betting' && !tcpDealing && tcpBets.ante > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearTcpBet('ante');
                      }}
                      className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                      title="Clear Ante"
                    >
                      <X size={11} />
                    </button>
                  )}
                  <span className="text-[11px] font-black text-cyan-300 tracking-wider uppercase">ANTE</span>
                  <input
                    type="text"
                    disabled={tcpStage !== 'betting' || tcpDealing}
                    value={tcpInputTexts.ante}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleTcpInputChange('ante', e.target.value)}
                    onBlur={() => handleTcpInputBlur('ante')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-cyan-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-cyan-300 disabled:opacity-70"
                  />
                </div>

                <div
                  className={`py-2.5 px-2.5 rounded-xl border-2 flex flex-col items-center justify-center shadow ${
                    tcpBets.play > 0
                      ? 'bg-amber-400/20 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                      : 'bg-[#031314] border-teal-900/80'
                  }`}
                >
                  <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">PLAY</span>
                  <span className="text-base font-mono font-black text-amber-300">
                    {(tcpBets.play || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: PLAYER 3 CARDS + PLAY/FOLD + CHIP CONTROLS */}
            <div className="lg:col-span-7 bg-[#061c1d]/90 p-3 rounded-2xl border border-teal-700/60 shadow-2xl flex flex-col justify-between gap-2.5">

              {/* PLAYER CARDS + SHOW CARDS */}
              <div className="flex items-center justify-between gap-3 bg-[#041415] p-2.5 rounded-xl border border-teal-800/60">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-teal-300 font-black">
                    {isMultiplayer && currentMpBettor ? `${currentMpBettor.name}'s Cards` : 'Player Cards'}
                  </span>
                  {tcpCardsRevealed && tcpPlayerCards.length === 3 && !tcpPlayerCards[0]?.hidden && (
                    <span className="text-xs font-bold text-emerald-400 font-mono">
                      {evaluate3CardPokerHand(tcpPlayerCards).name}
                    </span>
                  )}
                  {isMultiplayer && !tcpCardsRevealed && tcpStage === 'decision' && (
                    <button
                      type="button"
                      onClick={handleShowTcpCards}
                      disabled={tcpDealing}
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Show Cards
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {tcpPlayerCards.length > 0 ? (
                    tcpPlayerCards.map((c, i) => <CardView key={`tcp-p-${i}`} card={c} size="small" />)
                  ) : (
                    <>
                      <CardView key="tcp-pb-1" card={{ hidden: true }} size="small" />
                      <CardView key="tcp-pb-2" card={{ hidden: true }} size="small" />
                      <CardView key="tcp-pb-3" card={{ hidden: true }} size="small" />
                    </>
                  )}
                </div>
              </div>

              {/* DECISION BUTTONS */}
              {!tcpDealing && tcpStage === 'decision' && (!isMultiplayer || tcpCardsRevealed) && (
                tcpBets.ante > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleTcpFold}
                      className="py-2.5 px-3 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                    >
                      Fold (Forfeit Ante) [F]
                    </button>
                    <button
                      type="button"
                      onClick={handleTcpPlay}
                      disabled={(tcpBets.ante || 0) * 2 + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) > bankroll}
                      className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                    >
                      <span>Play [P]</span>
                      <span className="text-[10px] font-mono">{tcpBets.ante.toLocaleString()}</span>
                    </button>
                  </div>
                ) : isMultiplayer ? (
                  <button
                    type="button"
                    onClick={handleTcpPassNext}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                  >
                    {mpCurrentBetIndex < activeBettors.length - 1
                      ? `Side Bets Locked · Pass to ${activeBettors[mpCurrentBetIndex + 1]?.name} →`
                      : 'Reveal Dealer Hand →'}
                  </button>
                ) : null
              )}

              {/* BOTTOM CONTROLS */}
              {tcpStage === 'betting' ? (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#041415] p-2.5 rounded-xl border border-teal-800/80">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setTcpSelectedChip('clear')}
                      className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        tcpSelectedChip === 'clear'
                          ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                          : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                      }`}
                    >
                      ✕ Clear
                    </button>

                    <button
                      type="button"
                      onClick={() => setTcpSelectedChip('max')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        tcpSelectedChip === 'max'
                          ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                          : 'bg-rose-900/80 text-rose-100 border border-rose-500/60 hover:bg-rose-800'
                      }`}
                    >
                      MAX
                    </button>

                    {currentTcpTier.chips.map((chipVal) => (
                      <button
                        key={chipVal}
                        type="button"
                        onClick={() => setTcpSelectedChip(chipVal)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                          tcpSelectedChip === chipVal
                            ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                            : 'bg-[#0d3335] text-teal-200 border border-teal-700 hover:bg-[#14474a]'
                        }`}
                      >
                        {formatChipLabel(chipVal)}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={handleClearAllTcpBets}
                      disabled={tcpDealing || ((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) <= 0)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                    >
                      Clear All
                    </button>
                    <button
                      type="button"
                      onClick={handleRebetTcp}
                      disabled={
                        tcpDealing ||
                        ((() => {
                          const prevB = isMultiplayer && currentMpBettor
                            ? (tcpLastBetsByPlayer[currentMpBettor.id] || {})
                            : tcpLastBets;
                          return (prevB.ante || 0) + (prevB.pairPlus || 0) + (prevB.sixCard || 0) <= 0;
                        })())
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-teal-900 hover:bg-teal-800 disabled:opacity-40 text-teal-200 text-[11px] font-bold cursor-pointer"
                    >
                      Same Bet [S]
                    </button>
                    <button
                      type="button"
                      onClick={handleDealTcp}
                      disabled={tcpDealing || ((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) <= 0)}
                      className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                        tcpDealing || ((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) <= 0)
                          ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                          : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                      }`}
                    >
                      <Play size={14} />
                      <span>{tcpDealing ? 'Dealing...' : 'Deal Hand'}</span>
                    </button>
                  </div>
                </div>
              ) : tcpStage === 'showdown' ? (
                <div className="flex items-center justify-end gap-2 bg-[#041415] p-2.5 rounded-xl border border-teal-800/80">
                  {isMultiplayer ? (
                    <button
                      type="button"
                      onClick={() => setMpStage('results')}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      View Leaderboard →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleNextTcpHand}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Start Next Hand →
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between bg-[#041415] px-3 py-2 rounded-xl border border-teal-800/80 text-xs font-mono text-teal-200">
                  <span>
                    {tcpDealing
                      ? 'Dealing cards...'
                      : isMultiplayer && !tcpCardsRevealed
                      ? `Pass device to ${currentMpBettor?.name || 'next player'} and click Show Cards`
                      : tcpBets.ante > 0
                      ? 'Choose Play [P] or Fold [F]'
                      : 'Side bets active · Advance when ready'}
                  </span>
                  <span className="font-black text-amber-300">
                    Total In: {((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) + (tcpBets.play || 0)).toLocaleString()}
                  </span>
                </div>
              )}

            </div>
          </div>
        </div>
      ) : activeGame === 'videopoker' ? (
        /* ============================================================== */
        /* GAME VIEW 7: VIDEO POKER (JACKS OR BETTER) MACHINE             */
        /* ============================================================== */
        (() => {
          const paytableRows = getVpPaytableRows(isUnfair);
          const activeCoins = Math.min(5, Math.max(1, Math.round(vpCoins)));
          const totalWager = activeCoins * currentVpTier.coinValue;
          const liveEval = vpHand.length === 5 && vpHand.every((c) => !c.hidden)
            ? evaluateVideoPokerHand(vpHand, isUnfair)
            : null;
          const winningKey = vpStage === 'settled' && vpResultBanner ? vpResultBanner.handKey : null;
          const winningIdSet = new Set(vpStage === 'settled' && vpResultBanner ? vpResultBanner.winningCardIds : []);

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#12163b] via-[#0c0f29] to-[#07081a] border-4 sm:border-8 border-[#252b69] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-5 flex flex-col justify-between gap-3 relative overflow-hidden text-white font-sans">

              {/* ERROR BANNER */}
              {vpError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {vpError}
                </div>
              )}

              {/* PAYTABLE DISPLAY (ALL PAYOUTS FOR 1) */}
              <div className="bg-[#07091e] border-2 border-indigo-600/60 rounded-2xl p-2 sm:p-3.5 shadow-xl z-10">
                <div className="flex items-center justify-between mb-2 gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <span className="text-[11px] sm:text-sm font-black text-amber-300 uppercase tracking-wider">
                      Jacks or Better ({isUnfair ? '8/5' : '9/6'})
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-mono font-bold text-indigo-300 bg-indigo-950/90 px-1.5 sm:px-2 py-0.5 rounded border border-indigo-700/60">
                      FOR 1 (Coins)
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-mono text-indigo-200 flex items-center gap-2 sm:gap-3 tabular-nums">
                    <span>Coin: <strong className="text-amber-300">{currentVpTier.coinValue.toLocaleString()}</strong></span>
                    <span>Bet: <strong className="text-amber-300">{totalWager.toLocaleString()}</strong></span>
                  </div>
                </div>

                <div className="w-full text-[10px] sm:text-xs font-mono tabular-nums">
                  <div className="grid grid-cols-[minmax(0,2.1fr)_repeat(4,minmax(0,0.75fr))_minmax(0,1.25fr)] gap-x-0.5 sm:gap-x-1.5 items-center border-b border-indigo-800/80 pb-1 text-[9px] sm:text-[11px] font-black text-indigo-300">
                    <span className="font-sans uppercase truncate">Hand</span>
                    {[1, 2, 3, 4, 5].map((col) => {
                      const isColActive = activeCoins === col;
                      return (
                        <button
                          key={`vp-col-${col}`}
                          type="button"
                          disabled={vpDealing || vpStage === 'hold' || col * currentVpTier.coinValue > bankroll}
                          onClick={() => handleSelectVpCoins(col)}
                          className={`py-0.5 px-1 sm:px-1.5 rounded text-right transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap ${
                            isColActive
                              ? 'bg-amber-400 text-black font-black shadow'
                              : 'hover:text-amber-300'
                          }`}
                        >
                          {col === 5 ? (
                            <>
                              <span className="sm:hidden">5 MAX</span>
                              <span className="hidden sm:inline">5 (MAX)</span>
                            </>
                          ) : (
                            <>
                              <span className="sm:hidden">{col}c</span>
                              <span className="hidden sm:inline">{col} Coin{col > 1 ? 's' : ''}</span>
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="divide-y divide-indigo-900/40">
                    {paytableRows.map((row) => {
                      const isRowWin = winningKey === row.key;
                      return (
                        <div
                          key={row.key}
                          className={`grid grid-cols-[minmax(0,2.1fr)_repeat(4,minmax(0,0.75fr))_minmax(0,1.25fr)] gap-x-0.5 sm:gap-x-1.5 items-center py-0.5 px-0.5 sm:px-1 rounded transition-colors ${
                            isRowWin
                              ? 'bg-amber-400/20 text-amber-300 font-black ring-1 ring-amber-400/70'
                              : 'text-slate-200'
                          }`}
                        >
                          <span className="font-sans font-bold text-[10px] sm:text-xs truncate pr-1">
                            {row.label}
                          </span>
                          {[1, 2, 3, 4, 5].map((col) => {
                            const coinsPayout = row.key === 'royalFlush' && col === 5 ? 4000 : row.perCoin * col;
                            const isCellActive = activeCoins === col;
                            return (
                              <span
                                key={`${row.key}-${col}`}
                                className={`text-right px-0.5 sm:px-1 truncate ${
                                  isRowWin && isCellActive
                                    ? 'text-amber-300 font-black underline'
                                    : isCellActive
                                    ? 'bg-indigo-800/40 text-amber-300 font-black rounded'
                                    : col === 5 && row.key === 'royalFlush'
                                    ? 'text-amber-300 font-bold'
                                    : ''
                                }`}
                              >
                                {coinsPayout.toLocaleString()}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RESULT BANNER / HAND STATUS */}
              <div className="flex flex-col items-center justify-center gap-1.5 z-10 min-h-[38px]">
                {vpResultBanner ? (
                  <div
                    className={`w-full max-w-2xl px-4 py-2 rounded-2xl border-2 shadow-xl flex items-center justify-between gap-3 flex-wrap text-xs sm:text-sm ${
                      vpResultBanner.payoutCoins > 0
                        ? 'bg-gradient-to-r from-indigo-950 via-[#191d4f] to-indigo-950 border-amber-400'
                        : 'bg-[#120b24] border-rose-500/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-black ${vpResultBanner.payoutCoins > 0 ? 'text-amber-300' : 'text-rose-300'}`}>
                        {vpResultBanner.payoutCoins > 0 ? `🏆 ${vpResultBanner.handName}` : vpResultBanner.handName}
                      </span>
                      {vpResultBanner.payoutCoins > 0 && (
                        <span className="text-[11px] font-mono text-indigo-200">
                          Pays {vpResultBanner.payoutCoins.toLocaleString()} coin{vpResultBanner.payoutCoins > 1 ? 's' : ''} ({vpResultBanner.totalReturn.toLocaleString()} returned)
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-mono font-black text-sm sm:text-base ${
                        vpResultBanner.netProfit > 0
                          ? 'text-emerald-400'
                          : vpResultBanner.netProfit === 0
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {vpResultBanner.netProfit > 0
                        ? `+${vpResultBanner.netProfit.toLocaleString()}`
                        : vpResultBanner.netProfit < 0
                        ? `-${Math.abs(vpResultBanner.netProfit).toLocaleString()}`
                        : '0 (Push)'}
                    </span>
                  </div>
                ) : vpStage === 'hold' ? (
                  <div className="flex items-center gap-2 flex-wrap justify-center">
                    <span className="px-3 py-1 rounded-xl bg-indigo-950/90 border border-indigo-500/60 text-xs font-bold text-indigo-200">
                      Tap cards (or press 1–5) to HOLD, then press DRAW
                    </span>
                    {liveEval && liveEval.perCoin > 0 && (
                      <span className="px-3 py-1 rounded-xl bg-amber-400/20 border border-amber-400 text-xs font-black text-amber-300">
                        Dealt: {liveEval.name}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs font-bold text-indigo-300/90">
                    Select 1 to 5 coins and press Deal [Enter]
                  </span>
                )}
              </div>

              {/* 5-CARD DISPLAY & HOLD TOGGLE AREA */}
              <div className="grid grid-cols-5 justify-items-center gap-1.5 sm:flex sm:items-center sm:justify-center sm:gap-4 my-1 z-10">
                {[0, 1, 2, 3, 4].map((idx) => {
                  const card = vpHand[idx] || { hidden: true };
                  const isHeld = vpStage === 'hold' && vpHeld[idx];
                  const isWinHighlight = winningIdSet.has(card.id);
                  const canToggle = vpStage === 'hold' && !vpDealing && !card.hidden;

                  return (
                    <button
                      key={`vp-card-slot-${idx}`}
                      type="button"
                      disabled={!canToggle}
                      onClick={() => canToggle && handleToggleVpHold(idx)}
                      className={`flex flex-col items-center gap-1 sm:gap-1.5 transition-transform focus:outline-none ${
                        canToggle ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default'
                      } ${isHeld ? '-translate-y-2' : ''}`}
                    >
                      <div className="h-5 flex items-center justify-center">
                        {isHeld ? (
                          <span className="px-2 sm:px-2.5 py-0.5 rounded-md bg-amber-400 text-black text-[9px] sm:text-[10px] font-black tracking-widest uppercase shadow">
                            HELD
                          </span>
                        ) : vpStage === 'hold' ? (
                          <span className="text-[10px] font-mono font-bold text-indigo-300/70">
                            [{idx + 1}]
                          </span>
                        ) : null}
                      </div>

                      <div
                        className={`rounded-xl transition-all ${
                          isHeld
                            ? 'ring-2 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.65)]'
                            : isWinHighlight
                            ? 'ring-2 ring-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.65)]'
                            : ''
                        }`}
                      >
                        <CardView card={card} highlight={isHeld || isWinHighlight} />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* BOTTOM CONTROLS: 5 COIN BUTTONS + DEAL / DRAW */}
              <div className="bg-[#07091e] p-2.5 sm:p-3 rounded-2xl border border-indigo-700/70 flex flex-wrap items-center justify-between gap-2.5 z-10">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-black text-indigo-300 uppercase mr-1">Coins:</span>
                  {[1, 2, 3, 4, 5].map((coinNum) => {
                    const isMaxBtn = coinNum === 5;
                    const isSelected = activeCoins === coinNum;
                    const cost = coinNum * currentVpTier.coinValue;
                    const isDisabled = vpDealing || vpStage === 'hold' || cost > bankroll;
                    return (
                      <button
                        key={`vp-coin-btn-${coinNum}`}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleSelectVpCoins(coinNum)}
                        className={`px-3 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          isSelected
                            ? 'bg-amber-400 text-black ring-2 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                            : isMaxBtn
                            ? 'bg-indigo-800 hover:bg-indigo-700 text-amber-300 border border-amber-400/60'
                            : 'bg-[#111642] hover:bg-[#19205e] text-indigo-100 border border-indigo-700'
                        }`}
                      >
                        {isMaxBtn ? '5 (MAX)' : `${coinNum}`}
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-mono text-indigo-200">
                    Total Wager: <strong className="text-amber-300">{totalWager.toLocaleString()}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  {vpStage === 'hold' ? (
                    <>
                      <button
                        type="button"
                        onClick={handleClearVpHolds}
                        disabled={vpDealing || vpHeld.every((h) => !h)}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        Clear Holds
                      </button>
                      <button
                        type="button"
                        onClick={handleDrawVp}
                        disabled={vpDealing}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                      >
                        <Play size={14} />
                        <span>{vpDealing ? 'Drawing...' : 'Draw [Enter]'}</span>
                      </button>
                    </>
                  ) : vpStage === 'settled' && isMultiplayer ? (
                    <button
                      type="button"
                      onClick={handleAdvanceVpMp}
                      disabled={vpDealing}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs shadow-lg cursor-pointer transition-all active:scale-95"
                    >
                      {mpCurrentBetIndex + 1 < activeBettors.length
                        ? `Next Player: ${activeBettors[mpCurrentBetIndex + 1]?.name} →`
                        : 'View Leaderboard →'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDealVp}
                      disabled={vpDealing || totalWager > bankroll}
                      className={`px-5 py-2 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                        vpDealing || totalWager > bankroll
                          ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                          : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                      }`}
                    >
                      <Play size={14} />
                      <span>{vpDealing ? 'Dealing...' : vpStage === 'settled' ? 'Deal Next Hand [Enter]' : 'Deal [Enter]'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()
      ) : activeGame === 'paigow' ? (
        /* ============================================================== */
        /* GAME VIEW 8: FACE UP PAI GOW POKER FELT LAYOUT                 */
        /* ============================================================== */
        (() => {
          const indexedPlayerCards = pgPlayerCards.map((card, idx) => ({
            card,
            idx,
            loc: pgCardLocations[idx] || 'hi',
          }));
          const playerHiItems = indexedPlayerCards.filter((item) => item.loc === 'hi');
          const playerLoItems = indexedPlayerCards.filter((item) => item.loc === 'lo');
          const playerHiCards = playerHiItems.map((item) => item.card);
          const playerLoCards = playerLoItems.map((item) => item.card);
          const isSplitComplete = playerHiCards.length === 5 && playerLoCards.length === 2;
          const playerHiEval = playerHiCards.length === 5 ? evaluatePaiGow5CardHand(playerHiCards) : null;
          const playerLoEval = playerLoCards.length === 2 ? evaluatePaiGow2CardHand(playerLoCards) : null;
          const isSplitFoul = isSplitComplete && !isValidPaiGowSplit(playerHiCards, playerLoCards);
          const dealerHiEval = pgDealerHigh.length === 5 ? evaluatePaiGow5CardHand(pgDealerHigh) : null;
          const dealerLoEval = pgDealerLow.length === 2 ? evaluatePaiGow2CardHand(pgDealerLow) : null;
          const totalPgBet = (pgBets.main || 0) + (pgBets.aceHigh || 0) + (pgBets.fortune || 0);

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0b3324] via-[#07241a] to-[#04140e] border-4 sm:border-8 border-[#14533c] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* ERROR BANNER */}
              {pgError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {pgError}
                </div>
              )}

              {/* DEALER AREA (7 FACE-UP CARDS -> ANIMATES INTO 5 HI BLACK BACKDROP + 2 LO) */}
              <div className="bg-[#051a12]/85 border border-emerald-700/60 rounded-2xl p-2.5 sm:p-3 z-10 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] uppercase tracking-widest text-emerald-300 font-black">
                      Dealer (Face Up)
                    </span>
                    {pgDealerAutoPush && (pgStage === 'setting' || pgStage === 'showdown') && (
                      <span className="text-[10px] sm:text-xs font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/60">
                        DEALER {pgDealerCards.length === 7 && evaluatePaiGow7CardBest5(pgDealerCards).tie[0] === 13 ? 'KING-HIGH' : 'ACE-HIGH'} · AUTOMATIC PUSH ON MAIN BET
                      </span>
                    )}
                    {!pgDealerAutoPush && pgDealerSplitShown && dealerHiEval && dealerLoEval && (
                      <span className="text-[11px] font-mono text-amber-300 font-bold">
                        Hi: {dealerHiEval.name} · Lo: {dealerLoEval.name}
                      </span>
                    )}
                    {!pgDealerAutoPush && pgDealing && pgDealerCards.length === 7 && !pgDealerSplitShown && (
                      <span className="text-[11px] font-mono text-emerald-300 animate-pulse">
                        Setting House Way...
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-emerald-300/80">
                    53-Card Deck · Copy = Dealer · No 5% Commission
                  </span>
                </div>

                {pgDealerSplitShown && !pgDealerAutoPush ? (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5">
                    {/* Dealer 5-Card Hi Hand (Black Backdrop) */}
                    <div className="bg-black/80 border-2 border-amber-500/50 rounded-2xl px-3 py-2 flex flex-col items-center gap-1.5 shadow-inner">
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-black text-amber-300">
                        <span>Dealer Hi (Back · 5)</span>
                        {dealerHiEval && (
                          <span className="font-mono text-emerald-300">({dealerHiEval.name})</span>
                        )}
                      </div>
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {pgDealerHigh.map((c, i) => (
                          <CardView key={c.id || `pg-dh-${i}`} card={c} size="small" />
                        ))}
                      </div>
                    </div>

                    {/* Dealer 2-Card Lo Hand */}
                    <div className="bg-[#08261b] border border-emerald-600/60 rounded-2xl px-3 py-2 flex flex-col items-center gap-1.5 shadow">
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-black text-emerald-300">
                        <span>Dealer Lo (Front · 2)</span>
                        {dealerLoEval && (
                          <span className="font-mono text-amber-300">({dealerLoEval.name})</span>
                        )}
                      </div>
                      <div className="flex items-center justify-center gap-1.5">
                        {pgDealerLow.map((c, i) => (
                          <CardView key={c.id || `pg-dl-${i}`} card={c} size="small" />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {pgDealerCards.length > 0 ? (
                      pgDealerCards.map((c, i) => (
                        <CardView key={c.id || `pg-d-${i}`} card={c} size="small" />
                      ))
                    ) : (
                      Array.from({ length: 7 }).map((_, i) => (
                        <CardView key={`pg-db-${i}`} card={{ hidden: true }} size="small" />
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* SHOWDOWN RESULT BANNER */}
              {pgResultBanner && (
                <div className="p-2.5 rounded-2xl bg-gradient-to-r from-emerald-950 via-[#082c1e] to-emerald-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-amber-300">🏆 {pgResultBanner.text}</span>
                  </div>
                  <div className={`text-sm font-mono font-black ${pgResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {pgResultBanner.netProfit >= 0
                      ? `+${pgResultBanner.netProfit.toLocaleString()}`
                      : `-${Math.abs(pgResultBanner.netProfit).toLocaleString()}`}
                  </div>
                  {pgResultBanner.notes?.length > 0 && (
                    <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-emerald-800/60 pt-1">
                      {pgResultBanner.notes.map((note, i) => (
                        <span key={i}><span className="text-amber-400">▪</span> {note}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MAIN WORKSPACE: LEFT BETTING LAYOUT + RIGHT PLAYER HI/LO BOARD */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

                {/* LEFT COLUMN: BETS, CHIPS & ROUND ACTIONS */}
                <div className="lg:col-span-5 bg-[#072419] p-3 rounded-2xl border-2 border-emerald-600/60 shadow-2xl flex flex-col justify-between gap-2.5">
                  <div className="space-y-2.5">
                    {/* MAIN BET */}
                    <div
                      onClick={() => handleAddPgChip('main', pgSelectedChip)}
                      className={`py-2.5 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                        pgBets.main > 0
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.35)]'
                          : 'bg-[#041710] border-emerald-700/60 hover:border-emerald-400'
                      }`}
                    >
                      {pgStage === 'betting' && !pgDealing && pgBets.main > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearPgBet('main');
                          }}
                          className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                          title="Clear Main Bet"
                        >
                          <X size={11} />
                        </button>
                      )}
                      <span className="text-[11px] font-black text-emerald-300 tracking-wider uppercase">
                        MAIN PAI GOW BET (1:1 · No Comm)
                      </span>
                      <input
                        type="text"
                        disabled={pgStage !== 'betting' || pgDealing}
                        value={pgInputTexts.main}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handlePgInputChange('main', e.target.value)}
                        onBlur={() => handlePgInputBlur('main')}
                        placeholder="0"
                        className="w-28 bg-black/50 border border-emerald-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-emerald-400 disabled:opacity-70"
                      />
                    </div>

                    {/* SIDE BETS: ACE-HIGH & FORTUNE BONUS */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div
                        onClick={() => handleAddPgChip('aceHigh', pgSelectedChip)}
                        className={`py-2 px-2 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                          pgBets.aceHigh > 0
                            ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                            : 'bg-[#041710] border-emerald-700/60 hover:border-amber-400'
                        }`}
                      >
                        {pgStage === 'betting' && !pgDealing && pgBets.aceHigh > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearPgBet('aceHigh');
                            }}
                            className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                            title="Clear Ace-High"
                          >
                            <X size={11} />
                          </button>
                        )}
                        <span className="text-[10px] font-black text-amber-300 tracking-wider uppercase">
                          ACE-HIGH ({isUnfair ? '30:1' : '40:1'})
                        </span>
                        <input
                          type="text"
                          disabled={pgStage !== 'betting' || pgDealing}
                          value={pgInputTexts.aceHigh}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handlePgInputChange('aceHigh', e.target.value)}
                          onBlur={() => handlePgInputBlur('aceHigh')}
                          placeholder="0"
                          className="w-24 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                        />
                      </div>

                      <div
                        onClick={() => handleAddPgChip('fortune', pgSelectedChip)}
                        className={`py-2 px-2 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                          pgBets.fortune > 0
                            ? 'bg-purple-500/20 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                            : 'bg-[#041710] border-emerald-700/60 hover:border-purple-400'
                        }`}
                      >
                        {pgStage === 'betting' && !pgDealing && pgBets.fortune > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearPgBet('fortune');
                            }}
                            className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                            title="Clear Fortune Bonus"
                          >
                            <X size={11} />
                          </button>
                        )}
                        <span className="text-[10px] font-black text-purple-300 tracking-wider uppercase">
                          FORTUNE ({isUnfair ? '4K:1' : '5K:1'})
                        </span>
                        <input
                          type="text"
                          disabled={pgStage !== 'betting' || pgDealing}
                          value={pgInputTexts.fortune}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handlePgInputChange('fortune', e.target.value)}
                          onBlur={() => handlePgInputBlur('fortune')}
                          placeholder="0"
                          className="w-24 bg-black/50 border border-purple-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-purple-400 disabled:opacity-70"
                        />
                      </div>
                    </div>
                  </div>

                  {/* CHIPS / DEAL CONTROLS */}
                  {pgStage === 'betting' ? (
                    <div className="space-y-2.5 bg-[#04150e] p-2.5 rounded-xl border border-emerald-800/70">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setPgSelectedChip('clear')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            pgSelectedChip === 'clear'
                              ? 'bg-rose-500 text-white shadow ring-2 ring-rose-300'
                              : 'bg-rose-950 text-rose-300 border border-rose-700 hover:bg-rose-900'
                          }`}
                        >
                          Clear
                        </button>
                        <button
                          type="button"
                          onClick={() => setPgSelectedChip('max')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            pgSelectedChip === 'max'
                              ? 'bg-amber-400 text-black shadow ring-2 ring-amber-200'
                              : 'bg-amber-950 text-amber-300 border border-amber-700 hover:bg-amber-900'
                          }`}
                        >
                          MAX
                        </button>
                        {currentPgTier.chips.map((chipVal) => (
                          <button
                            key={chipVal}
                            type="button"
                            onClick={() => setPgSelectedChip(chipVal)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                              pgSelectedChip === chipVal
                                ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                                : 'bg-[#0c3525] text-emerald-200 border border-emerald-700 hover:bg-[#134a35]'
                            }`}
                          >
                            {formatChipLabel(chipVal)}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleClearAllPgBets}
                            disabled={pgDealing || totalPgBet <= 0}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                          >
                            Clear All
                          </button>
                          <button
                            type="button"
                            onClick={handleRebetPg}
                            disabled={
                              pgDealing ||
                              ((() => {
                                const prevB = isMultiplayer && currentMpBettor
                                  ? (pgLastBetsByPlayer[currentMpBettor.id] || {})
                                  : pgLastBets;
                                return (prevB.main || 0) + (prevB.aceHigh || 0) + (prevB.fortune || 0) <= 0;
                              })())
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 disabled:opacity-40 text-emerald-200 text-[11px] font-bold cursor-pointer"
                          >
                            Same Bet [S]
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleDealPaiGow}
                          disabled={pgDealing || (pgBets.main || 0) <= 0}
                          className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ml-auto ${
                            pgDealing || (pgBets.main || 0) <= 0
                              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                              : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                          }`}
                        >
                          <Play size={14} />
                          <span>{pgDealing ? 'Dealing...' : 'Deal [Enter]'}</span>
                        </button>
                      </div>
                    </div>
                  ) : pgStage === 'showdown' ? (
                    <div className="flex items-center justify-between gap-2 bg-[#04150e] p-2.5 rounded-xl border border-emerald-800/80">
                      <span className="text-xs font-mono font-black text-amber-300">
                        Total Wagered: {totalPgBet.toLocaleString()}
                      </span>
                      {isMultiplayer ? (
                        <button
                          type="button"
                          onClick={() => setMpStage('results')}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          View Leaderboard →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleNextPgHand}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          Start Next Hand [Enter] →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-[#04150e] px-3 py-2 rounded-xl border border-emerald-800/80 text-xs font-mono text-emerald-200">
                      <span>
                        {pgDealing
                          ? 'Dealing...'
                          : isMultiplayer && !pgCardsRevealed
                          ? `Pass to ${currentMpBettor?.name || 'player'} & Show Cards`
                          : pgDealerAutoPush
                          ? 'Dealer Ace-High · Auto Push'
                          : 'Tap 2 cards (or 1–7) to move to Lo'}
                      </span>
                      <span className="font-black text-amber-300">
                        In: {totalPgBet.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN: PLAYER LO (FRONT 2) & PLAYER HI (BACK 5 IN BLACK BACKDROP) */}
                <div className="lg:col-span-7 bg-[#061f16]/90 p-3 rounded-2xl border-2 border-emerald-600/60 shadow-2xl flex flex-col justify-between gap-3">
                  {pgPlayerCards.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-8 text-center gap-3">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {Array.from({ length: 7 }).map((_, i) => (
                          <CardView key={`pg-pb-${i}`} card={{ hidden: true }} size="small" />
                        ))}
                      </div>
                      <p className="text-xs text-emerald-300/80 font-mono">
                        Place your Main Bet (and optional Ace-High / Fortune Bonus) to deal 7 cards.
                      </p>
                    </div>
                  ) : isMultiplayer && !pgCardsRevealed && pgStage === 'setting' ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-8 text-center gap-3">
                      <div className="text-xs font-black uppercase tracking-widest text-amber-300">
                        {currentMpBettor?.name}'s Hand (Hidden)
                      </div>
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {Array.from({ length: 7 }).map((_, i) => (
                          <CardView key={`pg-mp-h-${i}`} card={{ hidden: true }} size="small" />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleShowPgCards}
                        className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow-lg cursor-pointer transition-transform active:scale-95"
                      >
                        Show {currentMpBettor?.name}'s Cards
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* TOP: PLAYER LO HAND (FRONT · 2 CARDS) */}
                      <div className="bg-[#082b1e] border border-emerald-600/60 rounded-2xl p-2.5 sm:p-3 flex flex-col items-center gap-2">
                        <div className="w-full flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] uppercase tracking-wider font-black text-emerald-300">
                            Lo Hand (Front · 2 Cards)
                          </span>
                          <span className="text-[11px] font-mono font-bold text-amber-300">
                            {playerLoEval ? playerLoEval.name : `${playerLoItems.length} / 2 Selected`}
                          </span>
                        </div>

                        <div className="flex items-center justify-center gap-2 sm:gap-3 min-h-[76px] sm:min-h-[92px]">
                          {playerLoItems.map(({ card, idx }) => (
                            <button
                              key={card.id || `pg-lo-${idx}`}
                              type="button"
                              disabled={pgStage !== 'setting' || pgDealing || pgDealerAutoPush}
                              onClick={() => handleTogglePgCard(idx)}
                              className="relative group cursor-pointer disabled:cursor-default transition-transform hover:-translate-y-0.5 active:scale-95"
                              title={pgStage === 'setting' ? 'Move back to Hi' : undefined}
                            >
                              <CardView card={card} highlight={pgStage === 'setting'} />
                              {pgStage === 'setting' && !pgDealerAutoPush && (
                                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-black font-black text-[9px] flex items-center justify-center shadow">
                                  {idx + 1}
                                </span>
                              )}
                            </button>
                          ))}
                          {Array.from({ length: Math.max(0, 2 - playerLoItems.length) }).map((_, slotIdx) => (
                            <div
                              key={`pg-lo-empty-${slotIdx}`}
                              className="w-12 sm:w-16 h-[70px] sm:h-22 rounded-xl border-2 border-dashed border-emerald-500/40 bg-black/25 flex items-center justify-center text-[10px] font-mono text-emerald-400/60"
                            >
                              LO
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* FOUL WARNING */}
                      {pgStage === 'setting' && isSplitFoul && (
                        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-black shadow">
                          ⚠️ FOUL: Your Lo hand beats your Hi hand! Main bet will lose unless fixed.
                        </div>
                      )}

                      {/* BOTTOM: PLAYER HI HAND (BACK · 5 CARDS ON BLACK BACKDROP) */}
                      <div className="bg-black/85 border-2 border-amber-500/55 rounded-2xl p-2.5 sm:p-3.5 flex flex-col items-center gap-2 shadow-inner">
                        <div className="w-full flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] uppercase tracking-wider font-black text-amber-300">
                            Hi Hand (Back · 5 Cards)
                          </span>
                          <span className="text-[11px] font-mono font-bold text-emerald-300">
                            {playerHiEval ? playerHiEval.name : `${playerHiItems.length} / 5 Cards (Pick ${Math.max(0, 2 - playerLoItems.length)} for Lo)`}
                          </span>
                        </div>

                        <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap min-h-[76px] sm:min-h-[92px]">
                          {playerHiItems.map(({ card, idx }) => {
                            const loFull = playerLoItems.length >= 2;
                            const canClick = pgStage === 'setting' && !pgDealing && !pgDealerAutoPush && !loFull;
                            return (
                              <button
                                key={card.id || `pg-hi-${idx}`}
                                type="button"
                                disabled={!canClick}
                                onClick={() => handleTogglePgCard(idx)}
                                className={`relative transition-transform ${
                                  canClick
                                    ? 'cursor-pointer hover:-translate-y-1 active:scale-95'
                                    : 'cursor-default opacity-95'
                                }`}
                                title={canClick ? 'Move to Lo hand' : undefined}
                              >
                                <CardView card={card} />
                                {pgStage === 'setting' && !pgDealerAutoPush && (
                                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-slate-800 border border-amber-400/70 text-amber-300 font-black text-[9px] flex items-center justify-center shadow">
                                    {idx + 1}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* PLAYER SETTING ACTIONS */}
                      {pgStage === 'setting' && (
                        <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                          {!pgDealerAutoPush ? (
                            <>
                              <button
                                type="button"
                                onClick={handleApplyPgHouseWay}
                                disabled={pgDealing}
                                className="px-4 py-2 rounded-xl bg-[#0e3828] hover:bg-[#15523b] border border-emerald-500/60 text-emerald-200 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                              >
                                House Way [H]
                              </button>
                              <button
                                type="button"
                                onClick={handleSubmitPgHand}
                                disabled={pgDealing || !isSplitComplete}
                                className={`px-6 py-2 rounded-xl font-black text-xs shadow-lg transition-all ml-auto ${
                                  pgDealing || !isSplitComplete
                                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                                    : isSplitFoul
                                    ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer active:scale-95'
                                    : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 cursor-pointer active:scale-95'
                                }`}
                              >
                                {isSplitFoul ? 'Submit Foul [Enter]' : 'Done [Enter]'}
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={handleSubmitPgHand}
                              disabled={pgDealing}
                              className="px-6 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs shadow-lg cursor-pointer ml-auto active:scale-95"
                            >
                              Continue (Auto Push) [Enter] →
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })()
      ) : activeGame === 'mississippistud' ? (
        /* ============================================================== */
        /* GAME VIEW 9: MISSISSIPPI STUD FELT LAYOUT                      */
        /* ============================================================== */
        (() => {
          const allCommRevealed = msCommunityCards.length === 3 && msCommunityCards.every((c) => !c.hidden);
          const revealedCommCount = msCommunityCards.filter((c) => !c.hidden).length;
          const totalMsInvested = (msBets.ante || 0) + (msBets.bonus3 || 0) + (msBets.street3 || 0) + (msBets.street4 || 0) + (msBets.street5 || 0);
          const street1xCost = msBets.ante || 0;
          const street2xCost = (msBets.ante || 0) * 2;
          const street3xCost = (msBets.ante || 0) * 3;
          const liveEval = msCardsRevealed && msPlayerCards.length === 2 && allCommRevealed
            ? evaluateMississippiStudHand([...msPlayerCards, ...msCommunityCards], isUnfair)
            : null;
          const bonusEval = allCommRevealed ? evaluateMsThreeCardBonus(msCommunityCards) : null;

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#2b1f09] via-[#1b1407] to-[#100c04] border-4 sm:border-8 border-[#5c4317] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* ERROR BANNER */}
              {msError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {msError}
                </div>
              )}

              {/* TOP BAR: 3 COMMUNITY CARDS + QUICK PAYOUT REFERENCE */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-[#120d04]/85 border border-amber-700/60 rounded-2xl p-2.5 sm:p-3 z-10">
                <div className="flex flex-col items-center md:items-start gap-1.5 w-full md:w-auto">
                  <div className="flex items-center gap-2 flex-wrap justify-center md:justify-start">
                    <span className="text-[10px] uppercase tracking-widest text-amber-300 font-black">
                      Community Cards ({revealedCommCount}/3 Revealed)
                    </span>
                    {bonusEval && bonusEval.win && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/50">
                        3 Card Bonus: {bonusEval.name} ({bonusEval.mult}:1)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 justify-center">
                    {msCommunityCards.length > 0 ? (
                      msCommunityCards.map((c, i) => (
                        <div key={`ms-c-${i}`} className="flex flex-col items-center gap-0.5">
                          <CardView card={c} size="small" />
                          <span className="text-[9px] font-mono text-amber-300/70">
                            {i === 0 ? '3rd Street' : i === 1 ? '4th Street' : '5th Street'}
                          </span>
                        </div>
                      ))
                    ) : (
                      ['3rd Street', '4th Street', '5th Street'].map((lbl, i) => (
                        <div key={`ms-cb-${i}`} className="flex flex-col items-center gap-0.5">
                          <CardView card={{ hidden: true }} size="small" />
                          <span className="text-[9px] font-mono text-amber-300/60">{lbl}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-center md:items-end gap-1 text-center md:text-right">
                  <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
                    All Active Bets Pay Same Odds · J+ 1:1 · {isUnfair ? '7–10 Push' : '6–10 Push'}
                  </div>
                  <div className="text-[10px] text-amber-100/85 font-mono flex flex-wrap justify-center md:justify-end gap-x-2.5 gap-y-0.5">
                    <span>RF {isUnfair ? '300:1' : '500:1'}</span>
                    <span>SF 100:1</span>
                    <span>4K 40:1</span>
                    <span>FH 10:1</span>
                    <span>FL 6:1</span>
                    <span>ST 4:1</span>
                    <span>3K 3:1</span>
                    <span>2P 2:1</span>
                  </div>
                </div>
              </div>

              {/* SHOWDOWN RESULT BANNER */}
              {msResultBanner && (
                <div className="p-2.5 rounded-2xl bg-gradient-to-r from-amber-950 via-[#2a1d06] to-amber-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-amber-300">🏆 {msResultBanner.text}</span>
                    {msResultBanner.handName && (
                      <span className="text-amber-100 font-mono text-[11px]">{msResultBanner.handName}</span>
                    )}
                  </div>
                  <div className={`text-sm font-mono font-black ${msResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {msResultBanner.netProfit >= 0
                      ? `+${msResultBanner.netProfit.toLocaleString()}`
                      : `-${Math.abs(msResultBanner.netProfit).toLocaleString()}`}
                  </div>
                  {msResultBanner.notes?.length > 0 && (
                    <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-amber-800/60 pt-1">
                      {msResultBanner.notes.map((note, i) => (
                        <span key={i}><span className="text-amber-400">▪</span> {note}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MAIN TABLE WORKSPACE: LEFT BET SPOTS + RIGHT PLAYER CARDS & ACTIONS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

                {/* LEFT COLUMN: ANTE, 3 CARD BONUS, AND 3RD/4TH/5TH STREET BET SPOTS */}
                <div className="lg:col-span-5 bg-[#161005]/90 p-3 rounded-2xl border-2 border-amber-700/60 shadow-2xl flex flex-col justify-between gap-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* ANTE SPOT */}
                    <div
                      onClick={() => handleAddMsChip('ante', msSelectedChip)}
                      className={`py-2.5 px-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                        msBets.ante > 0
                          ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                          : 'bg-[#0e0a03] border-amber-800/60 hover:border-amber-400'
                      }`}
                    >
                      {msStage === 'betting' && !msDealing && msBets.ante > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearMsBet('ante');
                          }}
                          className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                          title="Clear Ante"
                        >
                          <X size={11} />
                        </button>
                      )}
                      <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">ANTE</span>
                      <input
                        type="text"
                        disabled={msStage !== 'betting' || msDealing}
                        value={msInputTexts.ante}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleMsInputChange('ante', e.target.value)}
                        onBlur={() => handleMsInputBlur('ante')}
                        placeholder="0"
                        className="w-24 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                      />
                    </div>

                    {/* 3 CARD BONUS SIDE BET */}
                    <div
                      onClick={() => handleAddMsChip('bonus3', msSelectedChip)}
                      className={`py-2.5 px-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                        msBets.bonus3 > 0
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.35)]'
                          : 'bg-[#0e0a03] border-amber-800/60 hover:border-emerald-400'
                      }`}
                    >
                      {msStage === 'betting' && !msDealing && msBets.bonus3 > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearMsBet('bonus3');
                          }}
                          className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                          title="Clear 3 Card Bonus"
                        >
                          <X size={11} />
                        </button>
                      )}
                      <span className="text-[10px] font-black text-emerald-300 tracking-wider uppercase">3 CARD BONUS (50:1)</span>
                      <input
                        type="text"
                        disabled={msStage !== 'betting' || msDealing}
                        value={msInputTexts.bonus3}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleMsInputChange('bonus3', e.target.value)}
                        onBlur={() => handleMsInputBlur('bonus3')}
                        placeholder="0"
                        className="w-24 bg-black/50 border border-emerald-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-emerald-400 disabled:opacity-70"
                      />
                    </div>
                  </div>

                  {/* 3RD / 4TH / 5TH STREET BET SPOTS */}
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'street3', label: '3rd Street', stageKey: 'street3' },
                      { key: 'street4', label: '4th Street', stageKey: 'street4' },
                      { key: 'street5', label: '5th Street', stageKey: 'street5' },
                    ].map((spot) => {
                      const amt = msBets[spot.key] || 0;
                      const isCurrentStreet = msStage === spot.stageKey;
                      return (
                        <div
                          key={spot.key}
                          className={`py-2 px-2 rounded-xl border-2 flex flex-col items-center justify-center shadow ${
                            amt > 0
                              ? 'bg-amber-400/20 border-amber-400'
                              : isCurrentStreet
                              ? 'bg-cyan-500/15 border-cyan-400 animate-pulse'
                              : 'bg-[#0b0802] border-amber-900/70'
                          }`}
                        >
                          <span className="text-[10px] font-black text-amber-200 uppercase tracking-wide">{spot.label}</span>
                          <span className="text-sm font-mono font-black text-amber-300">
                            {amt.toLocaleString()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT COLUMN: PLAYER HOLE CARDS + STREET ACTIONS / CHIPS */}
                <div className="lg:col-span-7 bg-[#161005]/90 p-3 rounded-2xl border border-amber-700/60 shadow-2xl flex flex-col justify-between gap-2.5">

                  {/* PLAYER HOLE CARDS + SHOW CARDS BUTTON */}
                  <div className="flex items-center justify-between gap-3 bg-[#0c0802] p-2.5 rounded-xl border border-amber-800/60">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] uppercase tracking-widest text-amber-300 font-black">
                        {isMultiplayer && currentMpBettor ? `${currentMpBettor.name}'s Hole Cards` : 'Your Hole Cards'}
                      </span>
                      {liveEval ? (
                        <span className={`text-xs font-bold font-mono ${liveEval.win ? 'text-emerald-400' : liveEval.push ? 'text-amber-300' : 'text-rose-400'}`}>
                          {liveEval.handName} · {liveEval.outcomeLabel}
                        </span>
                      ) : msCardsRevealed && msPlayerCards.length === 2 ? (
                        <span className="text-[11px] font-mono text-amber-200/80">
                          {msStage === 'street3'
                            ? '3rd Street: Bet 1x, 2x, 3x or Fold'
                            : msStage === 'street4'
                            ? '4th Street: Bet 1x, 2x, 3x or Fold'
                            : msStage === 'street5'
                            ? '5th Street: Bet 1x, 2x, 3x or Fold'
                            : ''}
                        </span>
                      ) : null}
                      {isMultiplayer && !msCardsRevealed && ['street3', 'street4', 'street5'].includes(msStage) && (
                        <button
                          type="button"
                          onClick={handleShowMsCards}
                          disabled={msDealing}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow cursor-pointer transition-transform active:scale-95 w-fit"
                        >
                          Show Cards
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {msPlayerCards.length > 0 ? (
                        msPlayerCards.map((c, i) => <CardView key={`ms-p-${i}`} card={c} size="small" />)
                      ) : (
                        <>
                          <CardView key="ms-pb-1" card={{ hidden: true }} size="small" />
                          <CardView key="ms-pb-2" card={{ hidden: true }} size="small" />
                        </>
                      )}
                    </div>
                  </div>

                  {/* STREET DECISION BUTTONS */}
                  {!msDealing && (!isMultiplayer || msCardsRevealed) && ['street3', 'street4', 'street5'].includes(msStage) && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={handleMsFold}
                        className="py-2.5 px-2 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Fold [F]
                      </button>
                      {[1, 2, 3].map((mult) => {
                        const cost = mult === 1 ? street1xCost : mult === 2 ? street2xCost : street3xCost;
                        const cantAfford = totalMsInvested + cost > bankroll;
                        return (
                          <button
                            key={mult}
                            type="button"
                            onClick={() => handleMsStreetBet(mult)}
                            disabled={cantAfford}
                            className={`py-2.5 px-2 rounded-xl font-black text-xs shadow transition-all flex flex-col items-center justify-center leading-tight ${
                              cantAfford
                                ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                                : mult === 3
                                ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 border border-amber-300/60 text-slate-950 cursor-pointer active:scale-95'
                                : mult === 2
                                ? 'bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 border border-emerald-300/60 text-slate-950 cursor-pointer active:scale-95'
                                : 'bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-110 border border-cyan-300/60 text-slate-950 cursor-pointer active:scale-95'
                            }`}
                          >
                            <span>Bet {mult}x [{mult}]</span>
                            {msBets.ante > 0 && <span className="text-[10px] font-mono">{cost.toLocaleString()}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* BOTTOM CONTROLS: CHIPS + DEAL OR SHOWDOWN NEXT HAND */}
                  {msStage === 'betting' ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0c0802] p-2.5 rounded-xl border border-amber-800/80">
                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setMsSelectedChip('clear')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            msSelectedChip === 'clear'
                              ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                              : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                          }`}
                        >
                          ✕ Clear
                        </button>

                        <button
                          type="button"
                          onClick={() => setMsSelectedChip('max')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            msSelectedChip === 'max'
                              ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                              : 'bg-amber-950 text-amber-200 border border-amber-600/60 hover:bg-amber-900'
                          }`}
                        >
                          MAX
                        </button>

                        {currentMsTier.chips.map((chipVal) => (
                          <button
                            key={chipVal}
                            type="button"
                            onClick={() => setMsSelectedChip(chipVal)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                              msSelectedChip === chipVal
                                ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                                : 'bg-[#2a1d07] text-amber-200 border border-amber-700 hover:bg-[#3c2a0a]'
                            }`}
                          >
                            {formatChipLabel(chipVal)}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={handleClearAllMsBets}
                          disabled={msDealing || (msBets.ante <= 0 && msBets.bonus3 <= 0)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          Clear All
                        </button>
                        <button
                          type="button"
                          onClick={handleRebetMs}
                          disabled={
                            msDealing ||
                            ((isMultiplayer && currentMpBettor
                              ? (msLastBetsByPlayer[currentMpBettor.id]?.ante || 0)
                              : (msLastBets.ante || 0)) <= 0)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-amber-900 hover:bg-amber-800 disabled:opacity-40 text-amber-200 text-[11px] font-bold cursor-pointer"
                        >
                          Same Bet [S]
                        </button>
                        <button
                          type="button"
                          onClick={handleDealMs}
                          disabled={msDealing || msBets.ante <= 0}
                          className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                            msDealing || msBets.ante <= 0
                              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                              : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                          }`}
                        >
                          <Play size={14} />
                          <span>{msDealing ? 'Dealing...' : 'Deal Hand [Enter]'}</span>
                        </button>
                      </div>
                    </div>
                  ) : msStage === 'showdown' ? (
                    <div className="flex items-center justify-between gap-2 bg-[#0c0802] p-2.5 rounded-xl border border-amber-800/80">
                      <span className="text-xs font-mono font-black text-amber-300">
                        Total Wagered: {totalMsInvested.toLocaleString()}
                      </span>
                      {isMultiplayer ? (
                        <button
                          type="button"
                          onClick={() => setMpStage('results')}
                          className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          View Leaderboard →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleNextMsHand}
                          className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          Next Hand [Enter] →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-[#0c0802] px-3 py-2 rounded-xl border border-amber-800/80 text-xs font-mono text-amber-200">
                      <span>
                        {msDealing
                          ? 'Revealing cards...'
                          : isMultiplayer && !msCardsRevealed
                          ? `Pass device to ${currentMpBettor?.name || 'next player'} and click Show Cards`
                          : 'Choose Bet 1x, 2x, 3x or Fold'}
                      </span>
                      <span className="font-black text-amber-300">
                        Total In: {totalMsInvested.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()
      ) : activeGame === 'sicbo' ? (
        /* ============================================================== */
        /* GAME VIEW 10: SIC BO (3-DICE TABLE GAME) FELT LAYOUT           */
        /* ============================================================== */
        (() => {
          const totalSicboWager = sicboBets.reduce((s, b) => s + b.wager, 0);
          const displayDice = sicboSettledDice || sicboDice;
          const displaySum = displayDice[0] + displayDice[1] + displayDice[2];
          const displayIsTriple = displayDice[0] === displayDice[1] && displayDice[1] === displayDice[2];
          const getBetAmt = (type, nums) => {
            const k = getSicboBetKey(type, nums);
            return sicboBets.find((b) => b.key === k)?.wager || 0;
          };
          const isWinnerSpot = (type, nums) => {
            if (!sicboSettledDice || sicboRolling) return false;
            return evaluateSicBoBetOutcome({ type, nums, wager: 1 }, sicboSettledDice, isUnfair).win;
          };

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#2b0912] via-[#19050b] to-[#0d0205] border-4 sm:border-8 border-[#5c1627] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* ANIMATED DICE SHAKER OVERLAY */}
              {sicboRolling && (
                <div className="absolute inset-0 z-40 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-4 pointer-events-none animate-fade-in">
                  <div className="text-amber-300 font-serif font-black tracking-[0.2em] text-base sm:text-xl uppercase animate-pulse">
                    Shaking Sic Bo Dome...
                  </div>
                  <div className="p-5 sm:p-6 rounded-full bg-gradient-to-b from-amber-500/20 to-rose-950/60 border-4 border-amber-400/80 shadow-[0_0_50px_rgba(251,191,36,0.45)] flex items-center gap-4 sm:gap-6">
                    <SicBoDie value={sicboDice[0]} size="lg" />
                    <SicBoDie value={sicboDice[1]} size="lg" />
                    <SicBoDie value={sicboDice[2]} size="lg" />
                  </div>
                  <div className="text-xs font-mono font-bold text-amber-200 tracking-wider">
                    Rolling: {sicboDice[0]} + {sicboDice[1]} + {sicboDice[2]} = {sicboDice[0] + sicboDice[1] + sicboDice[2]}
                  </div>
                </div>
              )}

              {/* ERROR BANNER */}
              {sicboError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {sicboError}
                </div>
              )}

              {/* TOP BAR: LIVE DICE SHAKER DISPLAY + RESULT BANNER + HISTORY */}
              <div className="flex flex-col lg:flex-row items-center justify-between gap-3 bg-[#140409]/90 border border-rose-800/70 rounded-2xl p-3 z-10">
                <div className="flex items-center gap-3 flex-wrap justify-center">
                  <div className="flex items-center gap-2 bg-[#230910] border border-amber-500/40 rounded-2xl px-3 py-2 shadow-inner">
                    <SicBoDie value={displayDice[0]} size="md" />
                    <SicBoDie value={displayDice[1]} size="md" />
                    <SicBoDie value={displayDice[2]} size="md" />
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="text-[10px] uppercase tracking-widest font-black text-rose-300/80">
                      {sicboSettledDice ? 'Settled Roll' : 'Sic Bo Shaker'}
                    </div>
                    <div className="text-lg font-black font-mono text-amber-300 leading-tight">
                      Total: {displaySum}
                    </div>
                    <div className="text-[11px] font-bold text-rose-200">
                      {displayIsTriple
                        ? `Triple ${displayDice[0]}s · Big/Small/Odd/Even Lose`
                        : `${displaySum <= 10 ? 'Small (4–10)' : 'Big (11–17)'} · ${displaySum % 2 === 0 ? 'Even' : 'Odd'}`}
                    </div>
                  </div>
                </div>

                {/* RESULT BANNER */}
                {sicboResultBanner && (
                  <div className={`px-3.5 py-2 rounded-xl border text-center space-y-1 flex-1 max-w-md ${
                    sicboResultBanner.type === 'win'
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                      : sicboResultBanner.type === 'push'
                      ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                      : 'bg-rose-950/90 border-rose-500 text-rose-200'
                  }`}>
                    <div className="text-xs font-black">{sicboResultBanner.text}</div>
                    {sicboResultBanner.notes && sicboResultBanner.notes.length > 0 && (
                      <div className="text-[10px] font-mono text-amber-300">
                        {sicboResultBanner.notes.join(' · ')}
                      </div>
                    )}
                    {isMultiplayer && mpPendingSicboResults && (
                      <button
                        type="button"
                        onClick={() => {
                          updateMpRoundSettlement(mpPendingSicboResults);
                          setMpPendingSicboResults(null);
                        }}
                        className="mt-1 px-5 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black text-xs hover:brightness-110 cursor-pointer shadow animate-pulse"
                      >
                        View Leaderboard →
                      </button>
                    )}
                  </div>
                )}

                {/* RECENT HISTORY */}
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-full lg:max-w-xs py-0.5">
                  {sicboHistory.length === 0 ? (
                    <span className="text-[10px] text-rose-300/60 font-mono">No shakes yet</span>
                  ) : (
                    sicboHistory.map((h, i) => (
                      <div
                        key={i}
                        className={`flex flex-col items-center px-2 py-1 rounded-lg border shrink-0 font-mono ${
                          h.isTriple
                            ? 'bg-amber-950/80 border-amber-400 text-amber-300'
                            : h.sum <= 10
                            ? 'bg-sky-950/80 border-sky-700 text-sky-200'
                            : 'bg-rose-950/80 border-rose-700 text-rose-200'
                        }`}
                        title={`Roll #${sicboHistory.length - i}: ${h.dice.join('-')} (${h.sum})`}
                      >
                        <span className="text-xs font-black leading-none">{h.sum}</span>
                        <span className="text-[9px] opacity-80 leading-tight">{h.dice.join('-')}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* MULTIPLAYER ALL PLAYERS BETS IN REVEAL STAGE */}
              {isMultiplayer && mpStage === 'reveal' && (
                <div className="bg-[#18060b] p-3 rounded-2xl border border-rose-500/60 shadow-xl space-y-2 z-10">
                  <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center border-b border-rose-900/50 pb-1">
                    All Players Placed Bets — Ready to Shake Dice!
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                    {activeBettors.map((p) => {
                      const pBets = mpWagersPerPlayer[p.id] || [];
                      const playerTotal = pBets.reduce((s, b) => s + b.wager, 0);
                      return (
                        <div key={p.id} className="bg-[#260912] p-2 rounded-xl border border-rose-800/60 flex flex-col gap-1">
                          <div className="flex justify-between font-bold text-white border-b border-rose-900/40 pb-0.5">
                            <span>{p.name}:</span>
                            <span className="text-amber-300 font-black">{playerTotal.toLocaleString()}</span>
                          </div>
                          <div className="text-[11px] text-rose-200/90 leading-tight">
                            {pBets.length > 0 ? pBets.map((b) => `${b.label}: ${b.wager.toLocaleString()}`).join(' · ') : 'No bets'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SIC BO BETTING FELT */}
              <div className="space-y-2.5 z-10">
                {/* SECTION 1: SMALL / ODD / SPECIFIC DOUBLES / TRIPLES / EVEN / BIG */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-12 gap-2">
                  {/* SMALL */}
                  {(() => {
                    const amt = getBetAmt('small', []);
                    const won = isWinnerSpot('small', []);
                    return (
                      <button
                        type="button"
                        disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handlePlaceSicboBet('small', [], 'Small (4–10)')}
                        className={`lg:col-span-2 p-2.5 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative ${
                          won
                            ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                            : amt > 0
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-[#1f070e] border-rose-700/70 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-base sm:text-lg font-black text-amber-300 tracking-wide">SMALL</span>
                        <span className="text-[10px] font-mono text-rose-200">Total 4–10 · 1:1</span>
                        <span className="text-[9px] text-rose-300/75">Lose on Triple</span>
                        {amt > 0 && (
                          <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-400 text-black font-mono font-black text-[10px]">
                            {amt.toLocaleString()}
                          </span>
                        )}
                      </button>
                    );
                  })()}

                  {/* ODD */}
                  {(() => {
                    const amt = getBetAmt('odd', []);
                    const won = isWinnerSpot('odd', []);
                    return (
                      <button
                        type="button"
                        disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handlePlaceSicboBet('odd', [], 'Odd')}
                        className={`lg:col-span-1 p-2.5 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative ${
                          won
                            ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                            : amt > 0
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-[#1f070e] border-rose-700/70 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-sm sm:text-base font-black text-white">ODD</span>
                        <span className="text-[10px] font-mono text-rose-200">1:1</span>
                        <span className="text-[8px] text-rose-300/75">No Triple</span>
                        {amt > 0 && (
                          <span className="mt-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-black font-mono font-black text-[10px]">
                            {amt.toLocaleString()}
                          </span>
                        )}
                      </button>
                    );
                  })()}

                  {/* CENTER BLOCK: SPECIFIC DOUBLES + ANY TRIPLE + SPECIFIC TRIPLES */}
                  <div className="col-span-2 sm:col-span-4 lg:col-span-6 bg-[#150409] border border-rose-800/80 rounded-xl p-2 space-y-1.5">
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                      {[1, 2, 3, 4, 5, 6].map((n) => {
                        const amt = getBetAmt('double', [n]);
                        const won = isWinnerSpot('double', [n]);
                        return (
                          <button
                            key={`dbl-${n}`}
                            type="button"
                            disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                            onClick={() => handlePlaceSicboBet('double', [n], `Double ${n}-${n}`)}
                            className={`p-1.5 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                              won
                                ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                                : amt > 0
                                ? 'bg-amber-500/20 border-amber-400'
                                : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                            }`}
                            title={`Specific Double ${n}-${n} (${isUnfair ? '8:1' : '11:1'})`}
                          >
                            <div className="flex items-center gap-0.5">
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                            </div>
                            <span className="text-[9px] font-mono font-bold text-amber-300 mt-0.5">
                              {isUnfair ? '8:1' : '11:1'}
                            </span>
                            {amt > 0 && (
                              <span className="mt-0.5 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                                {formatChipLabel(amt)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-7 gap-1 items-stretch">
                      {[1, 2, 3].map((n) => {
                        const amt = getBetAmt('triple', [n]);
                        const won = isWinnerSpot('triple', [n]);
                        return (
                          <button
                            key={`trp-${n}`}
                            type="button"
                            disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                            onClick={() => handlePlaceSicboBet('triple', [n], `Triple ${n}-${n}-${n}`)}
                            className={`p-1 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                              won
                                ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                                : amt > 0
                                ? 'bg-amber-500/20 border-amber-400'
                                : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                            }`}
                            title={`Specific Triple ${n}-${n}-${n} (${isUnfair ? '150:1' : '180:1'})`}
                          >
                            <div className="flex items-center gap-0.5">
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                            </div>
                            <span className="text-[9px] font-mono font-bold text-amber-300 mt-0.5">
                              {isUnfair ? '150:1' : '180:1'}
                            </span>
                            {amt > 0 && (
                              <span className="mt-0.5 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                                {formatChipLabel(amt)}
                              </span>
                            )}
                          </button>
                        );
                      })}

                      {/* ANY TRIPLE */}
                      {(() => {
                        const amt = getBetAmt('anytriple', []);
                        const won = isWinnerSpot('anytriple', []);
                        return (
                          <button
                            type="button"
                            disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                            onClick={() => handlePlaceSicboBet('anytriple', [], 'Any Triple')}
                            className={`p-1 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer transition-all ${
                              won
                                ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                                : amt > 0
                                ? 'bg-amber-500/20 border-amber-400'
                                : 'bg-amber-950/40 border-amber-500/60 hover:border-amber-300'
                            }`}
                            title={`Any Triple (${isUnfair ? '24:1' : '30:1'})`}
                          >
                            <span className="text-[9px] font-black text-amber-300 uppercase leading-tight text-center">
                              Any Triple
                            </span>
                            <span className="text-[10px] font-mono font-black text-white">
                              {isUnfair ? '24:1' : '30:1'}
                            </span>
                            {amt > 0 && (
                              <span className="mt-0.5 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                                {formatChipLabel(amt)}
                              </span>
                            )}
                          </button>
                        );
                      })()}

                      {[4, 5, 6].map((n) => {
                        const amt = getBetAmt('triple', [n]);
                        const won = isWinnerSpot('triple', [n]);
                        return (
                          <button
                            key={`trp-${n}`}
                            type="button"
                            disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                            onClick={() => handlePlaceSicboBet('triple', [n], `Triple ${n}-${n}-${n}`)}
                            className={`p-1 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                              won
                                ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                                : amt > 0
                                ? 'bg-amber-500/20 border-amber-400'
                                : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                            }`}
                            title={`Specific Triple ${n}-${n}-${n} (${isUnfair ? '150:1' : '180:1'})`}
                          >
                            <div className="flex items-center gap-0.5">
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                            </div>
                            <span className="text-[9px] font-mono font-bold text-amber-300 mt-0.5">
                              {isUnfair ? '150:1' : '180:1'}
                            </span>
                            {amt > 0 && (
                              <span className="mt-0.5 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                                {formatChipLabel(amt)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* EVEN */}
                  {(() => {
                    const amt = getBetAmt('even', []);
                    const won = isWinnerSpot('even', []);
                    return (
                      <button
                        type="button"
                        disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handlePlaceSicboBet('even', [], 'Even')}
                        className={`lg:col-span-1 p-2.5 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative ${
                          won
                            ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                            : amt > 0
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-[#1f070e] border-rose-700/70 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-sm sm:text-base font-black text-white">EVEN</span>
                        <span className="text-[10px] font-mono text-rose-200">1:1</span>
                        <span className="text-[8px] text-rose-300/75">No Triple</span>
                        {amt > 0 && (
                          <span className="mt-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-black font-mono font-black text-[10px]">
                            {amt.toLocaleString()}
                          </span>
                        )}
                      </button>
                    );
                  })()}

                  {/* BIG */}
                  {(() => {
                    const amt = getBetAmt('big', []);
                    const won = isWinnerSpot('big', []);
                    return (
                      <button
                        type="button"
                        disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handlePlaceSicboBet('big', [], 'Big (11–17)')}
                        className={`lg:col-span-2 p-2.5 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative ${
                          won
                            ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                            : amt > 0
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-[#1f070e] border-rose-700/70 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-base sm:text-lg font-black text-amber-300 tracking-wide">BIG</span>
                        <span className="text-[10px] font-mono text-rose-200">Total 11–17 · 1:1</span>
                        <span className="text-[9px] text-rose-300/75">Lose on Triple</span>
                        {amt > 0 && (
                          <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-400 text-black font-mono font-black text-[10px]">
                            {amt.toLocaleString()}
                          </span>
                        )}
                      </button>
                    );
                  })()}
                </div>

                {/* SECTION 2: TOTAL SUM (4 TO 17) */}
                <div className="bg-[#150409] border border-rose-800/80 rounded-xl p-2 space-y-1.5">
                  <div className="text-[10px] uppercase tracking-widest font-black text-amber-300/90">
                    Total Sum Bets (4–17)
                  </div>
                  <div className="grid grid-cols-7 lg:grid-cols-14 gap-1">
                    {[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((tot) => {
                      const amt = getBetAmt('total', [tot]);
                      const won = isWinnerSpot('total', [tot]);
                      const oddsSpec = SICBO_TOTAL_ODDS[tot];
                      const oddsVal = isUnfair ? oddsSpec.unfair : oddsSpec.fair;
                      return (
                        <button
                          key={`tot-${tot}`}
                          type="button"
                          disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handlePlaceSicboBet('total', [tot], `Total ${tot}`)}
                          className={`py-1.5 px-1 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                            won
                              ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                              : amt > 0
                              ? 'bg-amber-500/20 border-amber-400'
                              : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                          }`}
                        >
                          <span className="text-sm font-black font-mono text-white leading-none">{tot}</span>
                          <span className="text-[9px] font-mono text-amber-300 font-bold mt-0.5">{oddsVal}:1</span>
                          {amt > 0 && (
                            <span className="mt-0.5 px-1 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                              {formatChipLabel(amt)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION 3: TWO-DICE COMBOS (15 PAIRS) */}
                <div className="bg-[#150409] border border-rose-800/80 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-widest font-black text-amber-300/90">
                      Two-Dice Combos ({isUnfair ? '5:1' : '6:1'})
                    </span>
                    <span className="text-[10px] font-mono text-rose-300/75">Both selected numbers appear on dice</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-15 gap-1">
                    {SICBO_TWO_DICE_COMBOS.map(([a, b]) => {
                      const amt = getBetAmt('combo', [a, b]);
                      const won = isWinnerSpot('combo', [a, b]);
                      return (
                        <button
                          key={`cmb-${a}-${b}`}
                          type="button"
                          disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handlePlaceSicboBet('combo', [a, b], `Combo ${a}&${b}`)}
                          className={`p-1.5 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                            won
                              ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                              : amt > 0
                              ? 'bg-amber-500/20 border-amber-400'
                              : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                          }`}
                        >
                          <div className="flex items-center gap-0.5">
                            <SicBoDie value={a} size="xs" />
                            <SicBoDie value={b} size="xs" />
                          </div>
                          {amt > 0 && (
                            <span className="mt-1 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                              {formatChipLabel(amt)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION 4: SINGLE NUMBERS (1 TO 6) */}
                <div className="bg-[#150409] border border-rose-800/80 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="text-[10px] uppercase tracking-widest font-black text-amber-300/90">
                      Single Number Bets (1–6)
                    </span>
                    <span className="text-[10px] font-mono text-rose-300/75">1:1 (1 die) · 2:1 (2 dice) · 3:1 (3 dice)</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map((n) => {
                      const amt = getBetAmt('single', [n]);
                      const won = isWinnerSpot('single', [n]);
                      return (
                        <button
                          key={`sgl-${n}`}
                          type="button"
                          disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handlePlaceSicboBet('single', [n], `Single ${n}`)}
                          className={`p-2 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                            won
                              ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                              : amt > 0
                              ? 'bg-amber-500/20 border-amber-400'
                              : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                          }`}
                        >
                          <SicBoDie value={n} size="sm" />
                          <div className="text-left">
                            <div className="text-xs font-black text-white">No. {n}</div>
                            {amt > 0 ? (
                              <div className="text-[10px] font-mono font-black text-amber-300">{amt.toLocaleString()}</div>
                            ) : (
                              <div className="text-[9px] font-mono text-rose-300/80">1x–3x</div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ACTIVE PLACED BETS QUICK EDIT STRIP */}
                {sicboBets.length > 0 && (
                  <div className="bg-[#120408] p-2.5 rounded-xl border border-rose-800/70 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-black text-amber-300 uppercase tracking-wider">
                      <span>Active Bets ({sicboBets.length})</span>
                      <span className="text-rose-300/75 font-normal">Edit amounts directly or click × to remove</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sicboBets.map((b) => (
                        <div key={b.key} className="flex items-center gap-1.5 bg-[#250811] border border-rose-700/60 px-2 py-1 rounded-lg text-xs">
                          <span className="font-bold text-rose-100 text-[11px]">{b.label}</span>
                          <input
                            type="text"
                            disabled={sicboRolling}
                            value={sicboInputTexts[b.key] ?? String(b.wager || 0)}
                            onChange={(e) => handleDirectSicboBetChange(b, e.target.value)}
                            onBlur={() => handleDirectSicboBetBlur(b)}
                            className="w-16 bg-black/50 border border-amber-400/50 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-300"
                          />
                          <button
                            type="button"
                            disabled={sicboRolling}
                            onClick={() => handleDirectSicboBetChange(b, '0')}
                            className="text-rose-400 hover:text-rose-300 font-black text-xs px-1 cursor-pointer"
                            title={`Remove ${b.label}`}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* BOTTOM CONTROLS: CHIPS + SHAKE DICE */}
              <div className="z-20 bg-[#120408] p-3 rounded-2xl border border-rose-800/80 shadow-2xl flex items-center justify-between gap-2.5 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-rose-300 mr-1">Chip:</span>
                  {currentSicboTier.chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={sicboRolling}
                      onClick={() => setSicboSelectedChip(chip)}
                      className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                        sicboSelectedChip === chip
                          ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                          : 'bg-rose-950 hover:bg-rose-900 text-rose-200 border-rose-700'
                      }`}
                    >
                      {formatChipLabel(chip)}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={sicboRolling}
                    onClick={() => setSicboSelectedChip('max')}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                      sicboSelectedChip === 'max'
                        ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                        : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60'
                    }`}
                  >
                    MAX
                  </button>

                  <button
                    type="button"
                    disabled={sicboRolling}
                    onClick={() => setSicboSelectedChip('clear')}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                      sicboSelectedChip === 'clear'
                        ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg'
                        : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-700'
                    }`}
                  >
                    CLEAR
                  </button>

                  <button
                    type="button"
                    onClick={handleClearSicboBets}
                    disabled={sicboBets.length === 0 || sicboRolling}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer ml-1"
                  >
                    Clear Bets
                  </button>
                  <button
                    type="button"
                    onClick={handleRebetSicbo}
                    disabled={sicboLastBets.length === 0 || sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                    className="px-3 py-1.5 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-200 border border-rose-800 text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Same Bet [S]
                  </button>
                </div>

                <div className="flex items-center gap-4 ml-auto">
                  <div className="text-right">
                    <div className="text-[10px] text-rose-300/80 font-bold">Total Wager</div>
                    <div className="text-base font-black font-mono text-amber-300">
                      {totalSicboWager.toLocaleString()}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRollSicbo}
                    disabled={(mpStage === 'wager' && sicboBets.length === 0) || sicboRolling}
                    className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                  >
                    <Play size={16} />
                    {sicboRolling ? (
                      'Shaking...'
                    ) : isMultiplayer ? (
                      mpStage === 'wager' ? (
                        mpCurrentBetIndex < activeBettors.length - 1 ? (
                          <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                        ) : (
                          <>Show Bets →</>
                        )
                      ) : (
                        <>Shake Dice [Enter]</>
                      )
                    ) : (
                      'Shake Dice [Enter]'
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })()
      ) : activeGame === 'keno' ? (
        /* ============================================================== */
        /* GAME VIEW 11: KENO (1–80 CASINO DRAW & AUTOPLAY)               */
        /* ============================================================== */
        (() => {
          const revealedDrawn = kenoDrawnNumbers.slice(0, kenoRevealedCount);
          const revealedSet = new Set(revealedDrawn);
          const selectedSet = new Set(kenoSelectedSpots);
          const liveCatches = kenoSelectedSpots.filter((n) => revealedSet.has(n)).length;
          const activeSpotCount = kenoSelectedSpots.length;
          const paytableMap = (isUnfair ? KENO_PAYOUTS_UNFAIR : KENO_PAYOUTS_FAIR)[activeSpotCount] || {};
          const payRows = Object.entries(paytableMap)
            .map(([c, m]) => ({ catches: Number(c), mult: Number(m) }))
            .sort((a, b) => b.catches - a.catches);
          const isControlsLocked = kenoDrawing || kenoAutoplayMode !== 'none';
          const fixedCurrentRound = kenoAutoplayMode === 'fixed'
            ? Math.min(kenoAutoplayTotal, kenoAutoplayTotal - kenoAutoplayRemaining + 1)
            : 0;

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#200c36] via-[#130624] to-[#080212] border-4 sm:border-8 border-[#43196e] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* TOP STATUS / AUTOPLAY BAR / BANNERS */}
              <div className="space-y-2 z-10">
                {kenoError && (
                  <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg">
                    ⚠️ {kenoError}
                  </div>
                )}

                {kenoAutoplayMode !== 'none' && (
                  <div className="p-2.5 rounded-xl bg-[#1a0a2e] border-2 border-amber-400/80 flex items-center justify-between gap-3 flex-wrap shadow-xl">
                    <div className="flex items-center gap-2.5 flex-wrap text-xs">
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-black font-black uppercase text-[10px] animate-pulse">
                        {kenoAutoplayMode === 'fixed'
                          ? `Autoplay ${fixedCurrentRound}/${kenoAutoplayTotal}`
                          : `Autoplay ON (${kenoAutoplayStatsRef.current.rounds + (kenoDrawing ? 1 : 0)})`}
                      </span>
                      <span className="font-mono text-violet-200">
                        N={kenoAutoplayNRef.current} · Wager: <strong className="text-amber-300">{kenoLockedWagerRef.current.toLocaleString()}</strong>
                      </span>
                      <span className="font-mono text-xs">
                        Session Net:{' '}
                        <strong className={kenoAutoplayStatsRef.current.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                          {kenoAutoplayStatsRef.current.netProfit >= 0
                            ? `+${kenoAutoplayStatsRef.current.netProfit.toLocaleString()}`
                            : `-${Math.abs(kenoAutoplayStatsRef.current.netProfit).toLocaleString()}`}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      {kenoAutoplayMode === 'fixed' && (
                        <button
                          type="button"
                          onClick={handleSkipKenoAutoplay}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer shadow transition-transform active:scale-95"
                        >
                          Skip Remaining ({kenoAutoplayRemaining}) ⏭
                        </button>
                      )}
                      {kenoAutoplayMode === 'endless' && (
                        <button
                          type="button"
                          onClick={handleToggleContinuousKenoAutoplay}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer shadow"
                        >
                          Stop Autoplay
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {kenoAutoplaySummary && (
                  <div className="p-3 rounded-xl bg-[#160829] border border-emerald-500/70 flex items-center justify-between gap-3 flex-wrap shadow-lg text-xs">
                    <div className="space-y-0.5">
                      <div className="font-black text-amber-300 flex items-center gap-2 flex-wrap">
                        <span>Autoplay Summary ({kenoAutoplaySummary.rounds} Rounds)</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-violet-950 border border-violet-600/60 text-violet-200">
                          {kenoAutoplaySummary.stoppedReason}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-200 flex items-center gap-3 flex-wrap">
                        <span>Wagered: <strong className="text-white">{kenoAutoplaySummary.wagered.toLocaleString()}</strong></span>
                        <span>Returned: <strong className="text-amber-300">{kenoAutoplaySummary.returned.toLocaleString()}</strong></span>
                        <span>
                          Net P/L:{' '}
                          <strong className={kenoAutoplaySummary.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {kenoAutoplaySummary.netProfit >= 0
                              ? `+${kenoAutoplaySummary.netProfit.toLocaleString()}`
                              : `-${Math.abs(kenoAutoplaySummary.netProfit).toLocaleString()}`}
                          </strong>
                        </span>
                        <span>Best Catch: <strong className="text-cyan-300">{kenoAutoplaySummary.bestCatch}</strong></span>
                        <span>Best Payout: <strong className="text-emerald-300">{kenoAutoplaySummary.bestPayout.toLocaleString()}</strong></span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setKenoAutoplaySummary(null)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* RESULT / MULTIPLAYER REVEAL BANNER */}
                {kenoResultBanner && (
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className={`px-4 py-1.5 rounded-xl border text-center font-black text-xs sm:text-sm shadow-lg ${
                        kenoResultBanner.type === 'win'
                          ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                          : kenoResultBanner.type === 'push'
                          ? 'bg-amber-950/90 border-amber-400 text-amber-300'
                          : 'bg-rose-950/90 border-rose-500 text-rose-200'
                      }`}
                    >
                      {kenoResultBanner.text}
                    </div>

                    {isMultiplayer && mpPendingKenoResults && (
                      <button
                        type="button"
                        onClick={() => {
                          updateMpRoundSettlement(mpPendingKenoResults);
                          setMpPendingKenoResults(null);
                        }}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-xs shadow-xl cursor-pointer transition-transform active:scale-95"
                      >
                        View Round Results &amp; Next →
                      </button>
                    )}
                  </div>
                )}

                {/* 20-BALL DRAW TICKER */}
                <div className="bg-[#0e041b] border border-violet-800/70 rounded-xl p-2 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-wider text-violet-300 mr-1">
                      Drawn ({kenoRevealedCount}/20):
                    </span>
                    {revealedDrawn.length === 0 ? (
                      <span className="text-[11px] text-slate-400 italic">
                        Pick 1–10 spots or Quick Pick, then click Draw
                      </span>
                    ) : (
                      revealedDrawn.map((num, idx) => {
                        const isCatch = selectedSet.has(num);
                        return (
                          <span
                            key={`kball-${num}-${idx}`}
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono font-black border ${
                              isCatch
                                ? 'bg-amber-400 text-black border-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                                : 'bg-violet-900/80 text-violet-100 border-violet-500/60'
                            }`}
                          >
                            {num}
                          </span>
                        );
                      })
                    )}
                  </div>

                  {activeSpotCount > 0 && kenoRevealedCount > 0 && (
                    <div className="text-xs font-mono font-black text-amber-300 shrink-0 ml-auto">
                      Catches: {liveCatches}/{activeSpotCount}
                    </div>
                  )}
                </div>
              </div>

              {/* MAIN CONTENT: 1–80 KENO BOARD + PAYTABLE / AUTOPLAY SIDEBAR */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start z-10">

                {/* LEFT: 1–80 BOARD */}
                <div className="lg:col-span-8 bg-[#0e041b] border-2 border-violet-700/70 rounded-2xl p-2 sm:p-3 space-y-2 shadow-inner">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-violet-300 px-0.5">
                    <span>Top (1–40)</span>
                    <div className="flex items-center gap-3 text-[10px] font-semibold normal-case">
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 border border-indigo-300 inline-block" /> Spot
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600/70 border border-emerald-400 inline-block" /> Drawn
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 border border-amber-200 inline-block" /> Catch
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
                    {Array.from({ length: 40 }, (_, i) => i + 1).map((num) => {
                      const isSelected = selectedSet.has(num);
                      const isDrawn = revealedSet.has(num);
                      const isCatch = isSelected && isDrawn;
                      return (
                        <button
                          key={`knum-${num}`}
                          type="button"
                          disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handleToggleKenoSpot(num)}
                          className={`h-8 sm:h-10 rounded-lg font-mono font-black text-xs sm:text-sm border transition-all flex items-center justify-center relative cursor-pointer disabled:cursor-default ${
                            isCatch
                              ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-black border-amber-100 scale-[1.03] shadow-[0_0_12px_rgba(251,191,36,0.75)] ring-1 ring-emerald-300'
                              : isSelected
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-300 shadow-md'
                              : isDrawn
                              ? 'bg-emerald-900/75 text-emerald-200 border-emerald-400/80'
                              : 'bg-[#1a0a2e] hover:bg-[#271045] text-violet-200 border-violet-800/70'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-violet-700/60 pt-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-violet-300 px-0.5">
                    <span>Bottom (41–80)</span>
                    <span className="font-mono text-amber-300">
                      Selected: {activeSpotCount}/10 Spots
                    </span>
                  </div>

                  <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
                    {Array.from({ length: 40 }, (_, i) => i + 41).map((num) => {
                      const isSelected = selectedSet.has(num);
                      const isDrawn = revealedSet.has(num);
                      const isCatch = isSelected && isDrawn;
                      return (
                        <button
                          key={`knum-${num}`}
                          type="button"
                          disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handleToggleKenoSpot(num)}
                          className={`h-8 sm:h-10 rounded-lg font-mono font-black text-xs sm:text-sm border transition-all flex items-center justify-center relative cursor-pointer disabled:cursor-default ${
                            isCatch
                              ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-black border-amber-100 scale-[1.03] shadow-[0_0_12px_rgba(251,191,36,0.75)] ring-1 ring-emerald-300'
                              : isSelected
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-300 shadow-md'
                              : isDrawn
                              ? 'bg-emerald-900/75 text-emerald-200 border-emerald-400/80'
                              : 'bg-[#1a0a2e] hover:bg-[#271045] text-violet-200 border-violet-800/70'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT: QUICK PICK, AUTOPLAY & LIVE PAYTABLE */}
                <div className="lg:col-span-4 space-y-2.5">
                  {/* QUICK PICK & SPOT CONTROLS */}
                  <div className="bg-[#0e041b] border border-violet-700/70 rounded-2xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                        Ticket Tools
                      </span>
                      <span className="text-[10px] font-mono text-violet-300">
                        {isUnfair ? 'Unfair Odds' : 'Fair Odds'} · FOR 1
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handleQuickPickKeno(5)}
                        className="py-1.5 px-2 rounded-xl bg-violet-900 hover:bg-violet-800 border border-violet-500/70 text-white font-black text-xs cursor-pointer disabled:opacity-40"
                      >
                        Quick Pick 5
                      </button>
                      <button
                        type="button"
                        disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handleQuickPickKeno(10)}
                        className="py-1.5 px-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 border border-indigo-500/70 text-white font-black text-xs cursor-pointer disabled:opacity-40"
                      >
                        Quick Pick 10
                      </button>
                      <button
                        type="button"
                        disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                        onClick={handleClearKenoSpots}
                        className="py-1.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-200 font-bold text-xs cursor-pointer disabled:opacity-40"
                      >
                        Clear Board
                      </button>
                    </div>

                    {/* AUTOPLAY CONTROLS (SOLO) */}
                    {!isMultiplayer && (
                      <div className="pt-2 border-t border-violet-800/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] font-bold text-violet-200">
                            Random Spots (N):
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              inputMode="numeric"
                              disabled={isControlsLocked}
                              value={kenoRandomCountInput}
                              onChange={(e) => handleKenoRandomCountChange(e.target.value)}
                              onBlur={handleKenoRandomCountBlur}
                              className="w-12 bg-black/50 border border-amber-400/60 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-1 focus:outline-none focus:border-amber-300 disabled:opacity-50"
                            />
                            <span className="text-[10px] text-violet-300/80">(1–10)</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            disabled={isControlsLocked}
                            onClick={() => handleStartFixedKenoAutoplay(10)}
                            className="py-1.5 px-2 rounded-xl bg-amber-950/90 hover:bg-amber-900 border border-amber-500/70 text-amber-200 font-black text-xs cursor-pointer disabled:opacity-40"
                          >
                            Autoplay 10
                          </button>
                          <button
                            type="button"
                            disabled={isControlsLocked}
                            onClick={() => handleStartFixedKenoAutoplay(25)}
                            className="py-1.5 px-2 rounded-xl bg-amber-950/90 hover:bg-amber-900 border border-amber-500/70 text-amber-200 font-black text-xs cursor-pointer disabled:opacity-40"
                          >
                            Autoplay 25
                          </button>
                          <button
                            type="button"
                            disabled={kenoAutoplayMode === 'fixed' || (kenoDrawing && kenoAutoplayMode !== 'endless')}
                            onClick={handleToggleContinuousKenoAutoplay}
                            className={`py-1.5 px-2 rounded-xl border font-black text-xs cursor-pointer disabled:opacity-40 ${
                              kenoAutoplayMode === 'endless'
                                ? 'bg-emerald-500 text-black border-emerald-300 shadow-lg'
                                : 'bg-violet-950 hover:bg-violet-900 border-violet-600/70 text-violet-200'
                            }`}
                          >
                            Auto: {kenoAutoplayMode === 'endless' ? 'ON' : 'OFF'}
                          </button>
                        </div>

                        <label className="flex items-center gap-2 text-[10px] text-violet-300/90 cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={isControlsLocked}
                            checked={kenoContinuousRandomize}
                            onChange={(e) => setKenoContinuousRandomize(e.target.checked)}
                            className="rounded text-amber-400 bg-black/50 border-violet-600 focus:ring-0 cursor-pointer"
                          />
                          <span>Auto ON picks {getValidatedKenoN(kenoRandomCountInput)} random spots each round</span>
                        </label>
                      </div>
                    )}
                  </div>

                  {/* LIVE PAYTABLE FOR CURRENT SPOT COUNT */}
                  <div className="bg-[#0e041b] border border-violet-700/70 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                        {activeSpotCount > 0 ? `${activeSpotCount}-Spot Paytable` : 'Select 1–10 Spots'}
                      </span>
                      <span className="text-[10px] font-mono text-violet-300">
                        {activeSpotCount > 0 ? 'Hits · For 1 · Payout' : ''}
                      </span>
                    </div>

                    {activeSpotCount === 0 ? (
                      <div className="text-[11px] text-slate-400 py-2 text-center">
                        Click numbers on the 1–80 board or use Quick Pick 5 / 10 to view live payouts.
                      </div>
                    ) : (
                      <div className="space-y-1 text-xs font-mono">
                        {payRows.map((row) => {
                          const isHitNow = kenoRevealedCount === 20 && liveCatches === row.catches;
                          const estReturn = Math.round(kenoWager * row.mult);
                          return (
                            <div
                              key={`kpt-${row.catches}`}
                              className={`flex items-center justify-between px-2 py-1 rounded-lg border ${
                                isHitNow
                                  ? 'bg-amber-400 text-black border-amber-200 font-black shadow'
                                  : 'bg-[#17092b] text-slate-200 border-violet-900/60'
                              }`}
                            >
                              <span>{row.catches} {row.catches === 1 ? 'Hit' : 'Hits'}</span>
                              <span>{row.mult.toLocaleString()} for 1</span>
                              <span className={isHitNow ? 'text-black font-black' : 'text-amber-300 font-bold'}>
                                {estReturn.toLocaleString()}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* RECENT DRAWS HISTORY */}
                  {kenoDrawHistory.length > 0 && (
                    <div className="bg-[#0e041b] border border-violet-700/70 rounded-2xl p-3 space-y-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-violet-300 block">
                        Recent Draws
                      </span>
                      <div className="space-y-1 max-h-28 overflow-y-auto pr-1 text-[11px] font-mono">
                        {kenoDrawHistory.slice(0, 6).map((h, idx) => (
                          <div key={`kh-${idx}`} className="flex items-center justify-between px-2 py-0.5 rounded bg-[#160829]">
                            <span className="text-violet-200">
                              {h.catches}/{h.spots.length} hits {h.mult > 0 ? `(${h.mult}x)` : ''}
                            </span>
                            <span className={h.netProfit > 0 ? 'text-emerald-400 font-bold' : h.netProfit === 0 ? 'text-amber-300 font-bold' : 'text-rose-400'}>
                              {h.netProfit > 0 ? `+${h.netProfit.toLocaleString()}` : h.netProfit === 0 ? '0' : `-${Math.abs(h.netProfit).toLocaleString()}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* BOTTOM WAGER & DRAW CONTROLS */}
              <div className="z-20 bg-[#0e041b] p-3 rounded-2xl border border-violet-800/80 shadow-2xl flex items-center justify-between gap-2.5 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-violet-300 mr-1">Wager:</span>
                  {currentKenoTier.chips.map((chip) => (
                    <button
                      key={`kchip-${chip}`}
                      type="button"
                      disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                      onClick={() => handleAddKenoChip(chip)}
                      className="px-2.5 py-1.5 rounded-xl font-black text-xs cursor-pointer border bg-violet-950 hover:bg-violet-900 text-violet-100 border-violet-700 disabled:opacity-40"
                    >
                      +{formatChipLabel(chip)}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                    onClick={() => handleAddKenoChip('max')}
                    className="px-2.5 py-1.5 rounded-xl font-black text-xs cursor-pointer border bg-violet-900/80 hover:bg-violet-800 text-amber-300 border-violet-500/70 disabled:opacity-40"
                  >
                    MAX
                  </button>

                  <button
                    type="button"
                    disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                    onClick={() => handleAddKenoChip('clear')}
                    className="px-2.5 py-1.5 rounded-xl font-black text-xs cursor-pointer border bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600 disabled:opacity-40"
                  >
                    CLEAR
                  </button>

                  <input
                    type="text"
                    disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                    value={kenoWagerInput}
                    onChange={(e) => handleKenoWagerInputChange(e.target.value)}
                    onBlur={handleKenoWagerInputBlur}
                    className="w-24 bg-black/50 border border-amber-400/60 rounded-xl text-center font-mono font-black text-amber-300 text-xs py-1.5 focus:outline-none focus:border-amber-300 disabled:opacity-50"
                  />

                  {!isMultiplayer && (
                    <button
                      type="button"
                      disabled={!kenoLastTicket || isControlsLocked}
                      onClick={handleRebetKeno}
                      className="px-3 py-1.5 rounded-xl bg-violet-950 hover:bg-violet-900 text-violet-200 border border-violet-800 text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Same Bet [S]
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4 ml-auto">
                  <div className="text-right">
                    <div className="text-[10px] text-violet-300/80 font-bold">Ticket Wager</div>
                    <div className="text-base font-black font-mono text-amber-300">
                      {kenoWager.toLocaleString()}
                    </div>
                  </div>

                  {kenoAutoplayMode === 'fixed' ? (
                    <button
                      type="button"
                      onClick={handleSkipKenoAutoplay}
                      className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                    >
                      Skip Remaining ({kenoAutoplayRemaining}) ⏭
                    </button>
                  ) : kenoAutoplayMode === 'endless' ? (
                    <button
                      type="button"
                      onClick={handleToggleContinuousKenoAutoplay}
                      className="px-6 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                    >
                      Stop Autoplay
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={kenoDrawing || ((isMultiplayer ? mpStage === 'wager' : true) && (kenoSelectedSpots.length < 1 || kenoWager <= 0))}
                      onClick={handleStartKenoDraw}
                      className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                    >
                      <Play size={16} />
                      {kenoDrawing ? (
                        'Drawing 20 Balls...'
                      ) : isMultiplayer ? (
                        mpStage === 'wager' ? (
                          mpCurrentBetIndex < activeBettors.length - 1 ? (
                            <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                          ) : (
                            <>Lock Tickets →</>
                          )
                        ) : (
                          <>Draw 20 Balls [Enter]</>
                        )
                      ) : (
                        'Draw [Enter]'
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()
      ) : null}
    </div>
  );
}
