// Crazy 4 Poker: five cards each, the best four-card hand counts.
// Ranking: High Card < Pair < Two Pair < Three of a Kind < Straight
// < Flush < Straight Flush < Four of a Kind.

const getRankVal = (r) => {
  if (r === 'A') return 14;
  if (r === 'K') return 13;
  if (r === 'Q') return 12;
  if (r === 'J') return 11;
  return Number(r) || 0;
};

const CATEGORY_NAMES = [
  'High Card',
  'Pair',
  'Two Pair',
  'Three of a Kind',
  'Straight',
  'Flush',
  'Straight Flush',
  'Four of a Kind',
];

const CAT = { HIGH: 0, PAIR: 1, TWO_PAIR: 2, TRIPS: 3, STRAIGHT: 4, FLUSH: 5, STRAIGHT_FLUSH: 6, QUADS: 7 };

export const CRAZY4_HAND_ROWS = [
  { category: CAT.QUADS, name: 'Four of a Kind' },
  { category: CAT.STRAIGHT_FLUSH, name: 'Straight Flush' },
  { category: CAT.TRIPS, name: 'Three of a Kind' },
  { category: CAT.FLUSH, name: 'Flush' },
  { category: CAT.STRAIGHT, name: 'Straight' },
  { category: CAT.TWO_PAIR, name: 'Two Pair' },
  { category: CAT.PAIR, name: 'Pair' },
  { category: CAT.HIGH, name: 'High Card' },
];

const SUPER_BONUS_PAYTABLES = {
  fair: { aces: 200, 7: 30, 6: 15, 3: 2, 5: 1.5, 4: 1 },
  unfair: { aces: 100, 7: 20, 6: 10, 3: 2, 5: 1.5, 4: 1 },
};

const QUEENS_UP_PAYTABLES = {
  fair: { 7: 50, 6: 40, 3: 8, 5: 4, 4: 3, 2: 2, 1: 1 },
  unfair: { 7: 50, 6: 40, 3: 7, 5: 4, 4: 3, 2: 2, 1: 1 },
};

export const CRAZY4_DIAMONDZ_ROWS = [10, 9, 8, 7, 6, 5, 4];

const DIAMONDZ_PAYTABLES = {
  fair: { 10: 1000, 9: 400, 8: 200, 7: 100, 6: 15, 5: 4, 4: 2 },
  unfair: { 10: 1000, 9: 400, 8: 200, 7: 100, 6: 12, 5: 3, 4: 2 },
  rigged: { 10: 1000, 9: 400, 8: 200, 7: 100, 6: 12, 5: 3, 4: 2 },
};

export const getCrazy4SuperBonusPaytable = (isUnfairMode = false) =>
  isUnfairMode ? SUPER_BONUS_PAYTABLES.unfair : SUPER_BONUS_PAYTABLES.fair;

export const getCrazy4QueensUpPaytable = (isUnfairMode = false) =>
  isUnfairMode ? QUEENS_UP_PAYTABLES.unfair : QUEENS_UP_PAYTABLES.fair;

export const getCrazy4DiamondzPaytable = ({ isUnfair = false, isRigged = false } = {}) =>
  isRigged ? DIAMONDZ_PAYTABLES.rigged : isUnfair ? DIAMONDZ_PAYTABLES.unfair : DIAMONDZ_PAYTABLES.fair;

export const getCrazy4SuperBonusMultiplier = (hand, isUnfairMode = false) => {
  if (!hand) return 0;
  const table = getCrazy4SuperBonusPaytable(isUnfairMode);
  if (hand.category === CAT.QUADS && hand.isFourAces) return table.aces;
  return table[hand.category] || 0;
};

export const getCrazy4QueensUpMultiplier = (hand, isUnfairMode = false) => {
  if (!hand) return 0;
  const table = getCrazy4QueensUpPaytable(isUnfairMode);
  if (hand.category === CAT.PAIR) return hand.tie[0] >= 12 ? table[1] : 0;
  return table[hand.category] || 0;
};

export function evaluateCrazy4Diamondz(playerCards = [], dealerCards = [], { isAdvantage = false, isUnfair = false, isRigged = false } = {}) {
  const pool = [...(playerCards || []).slice(0, 5), ...(dealerCards || []).slice(0, 5)];
  const diamonds = pool.filter((c) => c && c.suit === 'd');
  const count = diamonds.length;
  const table = getCrazy4DiamondzPaytable({ isUnfair, isRigged });
  const mult = table[count] || 0;
  const hasAceOrKingDiamond = diamonds.some((c) => c.rank === 'A' || c.rank === 'K');

  if (mult > 0) {
    return {
      count,
      outcome: 'win',
      isForOne: Boolean(isRigged),
      mult,
      returnMultiplier: isRigged ? mult : mult + 1,
      profitMultiplier: isRigged ? mult - 1 : mult,
    };
  }
  if (isAdvantage && count === 3 && hasAceOrKingDiamond) {
    return {
      count,
      outcome: 'push',
      isForOne: false,
      mult: 0,
      returnMultiplier: 1,
      profitMultiplier: 0,
    };
  }
  return {
    count,
    outcome: 'loss',
    isForOne: Boolean(isRigged),
    mult: 0,
    returnMultiplier: 0,
    profitMultiplier: -1,
  };
}

export function evaluate4CardHand(cards) {
  const empty = { category: CAT.HIGH, name: CATEGORY_NAMES[CAT.HIGH], score: 0, tie: [], usedCardIds: [] };
  if (!cards || cards.length !== 4) return empty;

  const usedCardIds = cards.map((c) => c.id);
  const sorted = cards.map((c) => ({ rankVal: getRankVal(c.rank), suit: c.suit })).sort((a, b) => b.rankVal - a.rankVal);
  const vals = sorted.map((c) => c.rankVal);
  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);
  const distinct = new Set(vals).size === 4;

  let straightHigh = 0;
  if (distinct && vals[0] - vals[3] === 3) straightHigh = vals[0];
  // A-2-3-4 plays as a four-high straight.
  else if (JSON.stringify(vals) === JSON.stringify([14, 4, 3, 2])) straightHigh = 4;

  const counts = {};
  vals.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
  const freq = Object.entries(counts)
    .map(([v, count]) => ({ val: Number(v), count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  let category = CAT.HIGH;
  let tie = vals;
  if (isFlush && straightHigh) {
    category = CAT.STRAIGHT_FLUSH;
    tie = [straightHigh];
  } else if (freq[0].count === 4) {
    category = CAT.QUADS;
    tie = [freq[0].val];
  } else if (freq[0].count === 3) {
    category = CAT.TRIPS;
    tie = [freq[0].val, freq[1].val];
  } else if (isFlush) {
    category = CAT.FLUSH;
    tie = vals;
  } else if (straightHigh) {
    category = CAT.STRAIGHT;
    tie = [straightHigh];
  } else if (freq[0].count === 2 && freq[1].count === 2) {
    category = CAT.TWO_PAIR;
    tie = [freq[0].val, freq[1].val];
  } else if (freq[0].count === 2) {
    category = CAT.PAIR;
    tie = [freq[0].val, ...vals.filter((v) => v !== freq[0].val)];
  }

  return {
    category,
    name: CATEGORY_NAMES[category],
    score: category * 1e6 + tie.reduce((acc, v) => acc * 15 + v, 0),
    tie,
    usedCardIds,
    isFourAces: category === CAT.QUADS && freq[0].val === 14,
    isPairOfAces: category === CAT.PAIR && freq[0].val === 14,
  };
}

const FOUR_OF_FIVE = (cards) => {
  const combos = [];
  for (let skip = 0; skip < 5; skip++) combos.push(cards.filter((_, i) => i !== skip));
  return combos;
};

// Best four-card hand out of the five dealt cards; the fifth card is discarded.
export function best4CardHand(cards) {
  if (!cards || cards.length < 4) return { category: CAT.HIGH, name: CATEGORY_NAMES[CAT.HIGH], score: 0, tie: [], usedCardIds: [] };
  const pool = cards.slice(0, 5);
  const combos = pool.length === 5 ? FOUR_OF_FIVE(pool) : [pool.slice(0, 4)];
  let best = null;
  let bestCards = [];
  combos.forEach((combo) => {
    const hand = evaluate4CardHand(combo);
    if (!best || hand.score > best.score) {
      best = hand;
      bestCards = combo;
    }
  });
  return { ...best, handCards: bestCards, discardedCard: pool.find((c) => !bestCards.includes(c)) || null };
}

// Fair/unfair: King-high qualifies. Rigged: Ace-high qualifies.
export const isCrazy4DealerQualified = (dealerHand, { isRigged = false } = {}) => {
  if (!dealerHand) return false;
  if (dealerHand.category >= CAT.PAIR) return true;
  return (dealerHand.tie?.[0] || 0) >= (isRigged ? 14 : 13);
};

// Play may be 1x on any hand, up to 3x on a pair of Aces or better (two pair or
// better in unfair mode, 2x max in rigged mode).
export const getCrazy4MaxPlayMultiplier = (hand, { isUnfair = false, isRigged = false } = {}) => {
  if (!hand) return 1;
  if (isRigged) return hand.category >= CAT.TWO_PAIR ? 2 : 1;
  if (isUnfair) return hand.category >= CAT.TWO_PAIR ? 3 : 1;
  return hand.isPairOfAces || hand.category >= CAT.TWO_PAIR ? 3 : 1;
};

export function evaluateCrazy4({
  playerCards,
  dealerCards,
  ante = 0,
  superBonus = 0,
  queensUp = 0,
  diamondz = 0,
  play = 0,
  isFold = false,
  isUnfairMode = false,
  isRiggedMode = false,
  isAdvantageMode = false,
  format = (v) => String(v),
}) {
  const pBest = best4CardHand(playerCards);
  const dBest = best4CardHand(dealerCards);
  const pHand = pBest;
  const dHand = dBest;
  const dealerQualifies = isCrazy4DealerQualified(dHand, { isRigged: isRiggedMode });
  const notes = [];

  // Queens Up pays on the player's own hand, win or lose.
  let queensReturn = 0;
  const queensMult = getCrazy4QueensUpMultiplier(pHand, isUnfairMode);
  if (queensUp > 0) {
    queensReturn = queensMult > 0 ? queensUp * (queensMult + 1) : 0;
    notes.push(queensMult > 0 ? `Queens Up (${pHand.name}): +${format(Math.round(queensUp * queensMult))}` : `Queens Up: -${format(queensUp)}`);
  }

  // DiamondZ counts diamonds across all 10 dealt cards, independent of fold/main hand.
  let diamondzReturn = 0;
  const diamondzEval = evaluateCrazy4Diamondz(playerCards, dealerCards, {
    isAdvantage: isAdvantageMode,
    isUnfair: isUnfairMode,
    isRigged: isRiggedMode,
  });
  if (diamondz > 0) {
    diamondzReturn = Math.round(diamondz * diamondzEval.returnMultiplier);
    if (diamondzEval.outcome === 'win') {
      const profit = Math.round(diamondzReturn - diamondz);
      notes.push(`DiamondZ (${diamondzEval.count}♦): +${format(profit)}`);
    } else if (diamondzEval.outcome === 'push') {
      notes.push(`DiamondZ (${diamondzEval.count}♦ A/K): Push`);
    } else {
      notes.push(`DiamondZ (${diamondzEval.count}♦): -${format(diamondz)}`);
    }
  }

  // Super Bonus is mandatory and matches the Ante.
  let superReturn = 0;
  const straightPlus = pHand.category >= CAT.STRAIGHT;
  const superMult = getCrazy4SuperBonusMultiplier(pHand, isUnfairMode);
  if (straightPlus && superMult > 0) {
    superReturn = superBonus * (superMult + 1);
    notes.push(`Super Bonus (${pHand.isFourAces ? 'Four Aces' : pHand.name}): +${format(Math.round(superBonus * superMult))}`);
  } else if (isFold) {
    notes.push(`Super Bonus: -${format(superBonus)}`);
  } else if (!dealerQualifies) {
    if (isRiggedMode) {
      notes.push(`Super Bonus: -${format(superBonus)}`);
    } else {
      superReturn = superBonus;
      notes.push('Super Bonus: Push');
    }
  } else if (pHand.score >= dHand.score) {
    superReturn = superBonus;
    notes.push('Super Bonus: Push');
  } else {
    notes.push(`Super Bonus: -${format(superBonus)}`);
  }

  let mainReturns = 0;
  let playReturns = 0;
  let summaryText = '';

  if (isFold) {
    notes.push(`Folded: Ante -${format(ante)}`);
    summaryText = 'FOLDED';
  } else if (!dealerQualifies) {
    mainReturns += ante;
    mainReturns += play * 2;
    playReturns = play * 2;
    notes.push('Dealer No Qualify: Ante Push');
    notes.push(`Play +${format(play)}`);
    summaryText = 'WIN';
  } else if (pHand.score > dHand.score) {
    mainReturns += ante * 2 + play * 2;
    playReturns = play * 2;
    notes.push(`Ante +${format(ante)}`);
    notes.push(`Play +${format(play)}`);
    summaryText = 'WIN';
  } else if (pHand.score === dHand.score) {
    mainReturns += ante + play;
    playReturns = play;
    notes.push('Ante & Play: Push');
    summaryText = 'PUSH';
  } else {
    notes.push(`Ante -${format(ante)}`);
    notes.push(`Play -${format(play)}`);
    summaryText = 'LOSS';
  }

  const mainInvested = ante + play;
  const sideInvested = superBonus + queensUp + diamondz;
  const mainNet = Math.round(mainReturns - mainInvested);
  const playNet = Math.round(playReturns - play);
  const sideNet = Math.round(superReturn + queensReturn + diamondzReturn - sideInvested);
  const returns = Math.round(mainReturns + superReturn + queensReturn + diamondzReturn);

  return {
    pHand,
    dHand,
    dealerQualifies,
    diamondCount: diamondzEval.count,
    returns,
    totalInvested: mainInvested + sideInvested,
    mainNet,
    playNet,
    sideNet,
    netProfit: Math.round(returns - (mainInvested + sideInvested)),
    maxPlayMultiplier: getCrazy4MaxPlayMultiplier(pHand, { isUnfair: isUnfairMode, isRigged: isRiggedMode }),
    notes,
    qualifyNote: dealerQualifies ? `Dealer: ${dHand.name}` : `Dealer: ${dHand.name} (No Qualify)`,
    summaryText,
  };
}
