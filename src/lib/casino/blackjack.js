import { cardValue, calculateHandTotal } from './cards';
import { sideBetCap } from './bets';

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

function evaluate777(arg1, arg2, arg3) {
  let cards = [];
  if (Array.isArray(arg1)) {
    cards = arg1;
  } else if (arg1 && arg2 && arg3) {
    cards = [arg1, arg2, arg3];
  } else if (arg1 && arg2) {
    cards = [arg1, arg2];
  }
  if (cards.length === 0) return { win: false, multiplier: 0, label: null };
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

// Power Blackjack's Any Pair only pays exact ranks, so J-K is not a pair.
function evaluatePowerAnyPair(c1, c2) {
  if (!c1 || !c2 || c1.rank !== c2.rank) return { win: false, multiplier: 0, label: null };
  if (c1.suit === c2.suit) return { win: true, multiplier: 25, label: 'Suited Pair (25:1)' };
  return { win: true, multiplier: 8, label: 'Unsuited Pair (8:1)' };
}

// Hot 3 totals the player's two cards plus the dealer upcard, with each Ace
// counted as 11 when that keeps the hand at 21 or below.
function evaluateHot3(c1, c2, dCard) {
  if (!c1 || !c2 || !dCard) return { win: false, multiplier: 0, label: null };
  const cards = [c1, c2, dCard];
  if (cards.every((c) => c.rank === '7')) return { win: true, multiplier: 100, label: '7-7-7 (100:1)' };
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces += 1;
      sum += 11;
    } else {
      sum += cardValue(c.rank);
    }
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  if (sum === 21) {
    const suited = cards.every((c) => c.suit === c1.suit);
    return suited
      ? { win: true, multiplier: 20, label: 'Suited 21 (20:1)' }
      : { win: true, multiplier: 4, label: 'Unsuited 21 (4:1)' };
  }
  if (sum === 20) return { win: true, multiplier: 2, label: 'Total 20 (2:1)' };
  if (sum === 19) return { win: true, multiplier: 1, label: 'Total 19 (1:1)' };
  return { win: false, multiplier: 0, label: null };
}

const POWER_BUST_IT_PAYS = { 3: 1, 4: 2, 5: 9, 6: 50, 7: 100 };
function evaluatePowerBustIt(dealerFinalCards = []) {
  const info = calculateHandTotal(dealerFinalCards);
  if (!info.isBust) return { win: false, multiplier: 0, label: null };
  const count = dealerFinalCards.length;
  if (count >= 8) return { win: true, multiplier: 250, label: 'Dealer busts with 8+ cards (250:1)' };
  const multiplier = POWER_BUST_IT_PAYS[count];
  if (!multiplier) return { win: false, multiplier: 0, label: null };
  return { win: true, multiplier, label: `Dealer busts with ${count} cards (${multiplier}:1)` };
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

function getBjSideBetMax(type, tier) {
  if (type === 'pairs' || type === 'twentyOne' || type === 'triLux') return sideBetCap(tier, 50);
  if (type === 'potOfGold') return sideBetCap(tier, 20);
  return sideBetCap(tier, 25);
}


// Spanish 21 automatic 21 bonuses (void when the hand was doubled).
// Returns the win ratio: 1.5 = 3:2, 2 = 2:1, 3 = 3:1. Super Bonus is separate.
function evaluateSpanish21Bonus(cards = [], dealerUpcard = null) {
  const n = cards.length;
  const ranks = cards.map((c) => c.rank).sort().join(',');
  const suits = cards.map((c) => c.suit);
  const oneSuit = suits.every((s) => s === suits[0]);

  if (n === 3 && ranks === '7,7,7' && oneSuit && suits[0] === 's' && dealerUpcard?.rank === '7') {
    return { win: true, type: 'super', multiplier: 0, label: 'Super Bonus (Suited 7-7-7 vs dealer 7)' };
  }
  if (n === 3 && (ranks === '6,7,8' || ranks === '7,7,7')) {
    if (oneSuit && suits[0] === 's') return { win: true, type: 'hand', multiplier: 3, label: 'Suited 6-7-8 / 7-7-7 in Spades (3:1)' };
    if (oneSuit) return { win: true, type: 'hand', multiplier: 2, label: 'Suited 6-7-8 / 7-7-7 (2:1)' };
    return { win: true, type: 'hand', multiplier: 1.5, label: '6-7-8 / 7-7-7 (3:2)' };
  }
  if (n >= 7) return { win: true, type: 'hand', multiplier: 3, label: '7+ Card 21 (3:1)' };
  if (n === 6) return { win: true, type: 'hand', multiplier: 2, label: '6-Card 21 (2:1)' };
  if (n === 5) return { win: true, type: 'hand', multiplier: 1.5, label: '5-Card 21 (3:2)' };
  return { win: false, type: null, multiplier: 0, label: null };
}

const POT_OF_GOLD_PAYS = { 1: 3, 2: 10, 3: 30, 4: 60, 5: 100 };

function evaluatePotOfGold(tokens = 0) {
  const t = Math.max(0, Math.round(tokens));
  if (t <= 0) return { win: false, multiplier: 0, label: null };
  if (t >= 6) return { win: true, multiplier: 300, label: '6+ Free Bet tokens (300:1)' };
  const mult = POT_OF_GOLD_PAYS[t];
  return { win: true, multiplier: mult, label: `${t} Free Bet token${t > 1 ? 's' : ''} (${mult}:1)` };
}

// TriLux pays a flat 9:1 for any flush, straight, three of a kind or straight flush
// made by the player's two cards plus the dealer's upcard.
function evaluateTriLux(c1, c2, dCard) {
  const base = evaluate21Plus3(c1, c2, dCard);
  if (!base.win) return { win: false, multiplier: 0, label: null };
  return { win: true, multiplier: 9, label: `TriLux ${base.label} (9:1)` };
}

// Spanish 21 "Match the Dealer": each of the player's two cards is compared with the
// dealer upcard by exact rank, so a 10 never matches a Jack. Suited matches pay more.
const MATCH_DEALER_PAYS = {
  fair: { unsuited: 4, suited: 9 },
  unfair: { unsuited: 3, suited: 11 },
  rigged: { unsuited: 3, suited: 9 },
};

function evaluateMatchTheDealer(playerCards = [], dealerUpcard = null, { isUnfair = false, isRigged = false } = {}) {
  if (!dealerUpcard || !playerCards || playerCards.length < 2) return { win: false, multiplier: 0, label: null };
  const pays = isRigged ? MATCH_DEALER_PAYS.rigged : isUnfair ? MATCH_DEALER_PAYS.unfair : MATCH_DEALER_PAYS.fair;
  let matches = 0;
  let multiplier = 0;
  playerCards.slice(0, 2).forEach((c) => {
    if (!c || c.rank !== dealerUpcard.rank) return;
    matches += 1;
    multiplier += c.suit === dealerUpcard.suit ? pays.suited : pays.unsuited;
  });
  if (matches === 0) return { win: false, multiplier: 0, label: null };
  return { win: true, multiplier, label: `Match the Dealer ${matches > 1 ? 'x2' : ''} (${multiplier}:1)` };
}

const BJ_SIDE_BET_DEFINITIONS = [
  { id: 'pairs', name: 'Pairs', label: '25:1' },
  { id: 'twentyOne', name: '21+3', label: '100:1' },
  { id: 'sevens', name: '777', label: '5k:1' },
  { id: 'buster', name: 'Buster', label: '2k:1' },
  { id: 'luckyLucky', name: 'Lucky', label: '200:1' },
  { id: 'potOfGold', name: 'Pot of Gold', label: '300:1' },
  { id: 'triLux', name: 'TriLux', label: '9:1' },
  { id: 'matchDealer', name: 'Match Dealer', label: '4/9' },
  // Power Blackjack: two or three of these are offered at random each shoe.
  { id: 'anyPair', name: 'Any Pair', label: '25:1' },
  { id: 'hot3', name: 'Hot 3', label: '100:1' },
  { id: 'bustIt', name: 'Bust It', label: '250:1' },
];

export { evaluateMatchTheDealer, evaluateSpanish21Bonus, evaluatePerfectPairs, is3CardStraight, evaluate21Plus3, evaluate777, evaluateBuster, evaluateLuckyLucky, evaluatePotOfGold, evaluateTriLux, evaluatePowerAnyPair, evaluateHot3, evaluatePowerBustIt, getBjSideBetMax, BJ_SIDE_BET_DEFINITIONS, POT_OF_GOLD_PAYS };
