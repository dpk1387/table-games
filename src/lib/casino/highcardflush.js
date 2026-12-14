// High Card Flush: seven cards each, and only suits matter.
// Your hand is your longest flush (the suit you hold most cards in); a longer
// flush always beats a shorter one, then the highest card, then the next, etc.
// Pairs, trips and straights add no value to the Ante/Raise game.

const SUITS = ['s', 'h', 'd', 'c'];

const getRankVal = (r) => {
  if (r === 'A') return 14;
  if (r === 'K') return 13;
  if (r === 'Q') return 12;
  if (r === 'J') return 11;
  return Number(r) || 0;
};

const RANK_NAMES = { 14: 'Ace', 13: 'King', 12: 'Queen', 11: 'Jack' };
const rankName = (v) => RANK_NAMES[v] || String(v);

export const HCF_MAX_RAISE_ROWS = [
  { label: '6 or 7-card flush', mult: 3 },
  { label: '5-card flush', mult: 2 },
  { label: '2, 3 or 4-card flush', mult: 1 },
];

export const HCF_FLUSH_BONUS_ROWS = [
  { length: 7, mult: 300 },
  { length: 6, mult: 100 },
  { length: 5, mult: 10 },
  { length: 4, mult: 1 },
];

export const HCF_STRAIGHT_FLUSH_ROWS = [
  { length: 7, mult: 8000 },
  { length: 6, mult: 1000 },
  { length: 5, mult: 100 },
  { length: 4, mult: 60 },
  { length: 3, mult: 7 },
];

const compareFlushes = (a, b) => {
  if (a.length !== b.length) return a.length - b.length;
  for (let i = 0; i < Math.max(a.tie.length, b.tie.length); i++) {
    const av = a.tie[i] || 0;
    const bv = b.tie[i] || 0;
    if (av !== bv) return av - bv;
  }
  return 0;
};

const EMPTY = {
  length: 0,
  suit: null,
  cards: [],
  tie: [],
  score: 0,
  name: 'No Flush',
  isFlushHand: false,
};

export function evaluateFlushHand(cards) {
  if (!cards || cards.length < 2) return { ...EMPTY };
  let best = null;
  SUITS.forEach((suit) => {
    const suited = cards.filter((c) => c.suit === suit);
    if (suited.length < 2) return;
    const tie = suited.map((c) => getRankVal(c.rank)).sort((a, b) => b - a);
    const cand = { length: suited.length, suit, cards: suited, tie };
    if (!best || compareFlushes(cand, best) > 0) best = cand;
  });
  if (!best) return { ...EMPTY };

  // Score only orders hands of this game: length first, then ranks.
  const score = best.length * 1e10 + best.tie.reduce((acc, v) => acc * 15 + v, 0);
  return {
    ...best,
    score,
    name: `${rankName(best.tie[0])}-high ${best.length}-card flush`,
    isFlushHand: true,
  };
}

export const compareFlushHands = (a, b) => (a && b ? compareFlushes(a, b) : 0);

// Longest run of consecutive ranks inside one suit (Ace plays high and low).
export function getLongestStraightFlush(cards) {
  if (!cards) return { length: 0, suit: null };
  let best = { length: 0, suit: null };
  SUITS.forEach((suit) => {
    const vals = new Set();
    cards.filter((c) => c.suit === suit).forEach((c) => {
      const v = getRankVal(c.rank);
      vals.add(v);
      if (v === 14) vals.add(1); // Ace low
    });
    const sorted = [...vals].sort((a, b) => b - a);
    let run = 0;
    let prev = null;
    sorted.forEach((v) => {
      run = prev !== null && v === prev - 1 ? run + 1 : 1;
      prev = v;
      if (run > best.length) best = { length: run, suit };
    });
  });
  return best;
}

export const getHcfFlushBonusMultiplier = (flushLength) =>
  HCF_FLUSH_BONUS_ROWS.find((r) => r.length === flushLength)?.mult || 0;

export const getHcfStraightFlushMultiplier = (sfLength) =>
  HCF_STRAIGHT_FLUSH_ROWS.find((r) => r.length === sfLength)?.mult || 0;

// Raise ceiling scales with flush length; each mode nips or extends it.
export function getHcfMaxRaise(hand, { isAdvantage = false, isUnfair = false, isRigged = false } = {}) {
  if (!hand || !hand.length) return 1;
  if (isRigged) return 1;
  if (isAdvantage) {
    if (hand.length >= 6) return 4;
    if (hand.length === 5) return 3;
    if (hand.length === 4) return 2;
    return 1;
  }
  if (isUnfair) return hand.length >= 5 ? 2 : 1;
  if (hand.length >= 6) return 3;
  if (hand.length === 5) return 2;
  return 1;
}

// The dealer needs at least a 3-card 9-high flush; each mode moves that bar.
export function isHcfDealerQualified(hand, { isAdvantage = false, isUnfair = false, isRigged = false } = {}) {
  if (!hand) return false;
  if (hand.length >= 4) return true;
  if (hand.length < 3) return false;
  const minTop = isAdvantage ? 7 : isUnfair ? 11 : isRigged ? 13 : 9;
  return (hand.tie?.[0] || 0) >= minTop;
}

export const getHcfQualifyLabel = ({ isAdvantage = false, isUnfair = false, isRigged = false } = {}) =>
  isAdvantage ? '3-card 7-high (7-3-2)' : isUnfair ? '3-card Jack-high (J-3-2)' : isRigged ? '3-card King-high (K-3-2)' : '3-card 9-high (9-3-2)';

export function evaluateHighCardFlush({
  playerCards,
  dealerCards,
  ante = 0,
  flushBonus = 0,
  straightFlushBonus = 0,
  raise = 0,
  isFold = false,
  isAdvantage = false,
  isUnfair = false,
  isRigged = false,
  format = (v) => String(v),
}) {
  const pHand = evaluateFlushHand(playerCards);
  const dHand = evaluateFlushHand(dealerCards);
  const dealerQualifies = isHcfDealerQualified(dHand, { isAdvantage, isUnfair, isRigged });
  const notes = [];

  const sf = getLongestStraightFlush(playerCards);
  const flushMult = getHcfFlushBonusMultiplier(pHand.length);
  const sfMult = getHcfStraightFlushMultiplier(sf.length);

  let flushReturn = 0;
  if (flushBonus > 0) {
    flushReturn = isFold || flushMult <= 0 ? 0 : flushBonus * (flushMult + 1);
    notes.push(flushMult > 0 && !isFold ? `Flush Bonus (${pHand.length}-card): +${format(Math.round(flushBonus * flushMult))}` : `Flush Bonus: -${format(flushBonus)}`);
  }

  let sfReturn = 0;
  if (straightFlushBonus > 0) {
    sfReturn = isFold || sfMult <= 0 ? 0 : straightFlushBonus * (sfMult + 1);
    notes.push(sfMult > 0 && !isFold ? `Straight Flush Bonus (${sf.length}-card): +${format(Math.round(straightFlushBonus * sfMult))}` : `Straight Flush Bonus: -${format(straightFlushBonus)}`);
  }

  const cmp = compareFlushHands(pHand, dHand);
  let mainReturns = 0;
  let raiseReturns = 0;
  let summaryText = '';

  if (isFold) {
    notes.push(`Folded: Ante -${format(ante)}`);
    summaryText = 'FOLDED';
  } else if (!dealerQualifies) {
    if (isRigged) {
      if (cmp > 0) {
        mainReturns += ante + raise;
        raiseReturns = raise;
        notes.push('Dealer No Qualify: Ante & Raise Push');
        summaryText = 'NO QUALIFY · PUSH';
      } else {
        notes.push(`Ante -${format(ante)}`);
        notes.push('Raise Push');
        mainReturns += raise;
        raiseReturns = raise;
        summaryText = 'LOSS';
      }
    } else {
      mainReturns += ante * 2 + raise;
      raiseReturns = raise;
      notes.push(`Ante +${format(ante)} (dealer no qualify)`);
      notes.push('Raise Push');
      summaryText = 'DEALER NO QUALIFY · WIN';
    }
  } else if (cmp > 0) {
    mainReturns += ante * 2 + raise * 2;
    raiseReturns = raise * 2;
    notes.push(`Ante +${format(ante)}`);
    notes.push(`Raise +${format(raise)}`);
    summaryText = 'WIN';
  } else if (cmp === 0) {
    if (isRigged) {
      notes.push('Exact tie: dealer wins');
      summaryText = 'LOSS';
    } else {
      mainReturns += ante + raise;
      raiseReturns = raise;
      notes.push('Ante & Raise Push');
      summaryText = 'PUSH';
    }
  } else {
    notes.push(`Ante -${format(ante)}`);
    notes.push(`Raise -${format(raise)}`);
    summaryText = 'LOSS';
  }

  const mainInvested = ante + raise;
  const sideInvested = flushBonus + straightFlushBonus;
  const mainNet = Math.round(mainReturns - mainInvested);
  const raiseNet = Math.round(raiseReturns - raise);
  const sideNet = Math.round(flushReturn + sfReturn - sideInvested);

  return {
    pHand,
    dHand,
    dealerQualifies,
    mainNet,
    raiseNet,
    sideNet,
    netProfit: mainNet + sideNet,
    maxRaiseMultiplier: getHcfMaxRaise(pHand, { isAdvantage, isUnfair, isRigged }),
    flushMultiplier: flushMult,
    straightFlushLength: sf.length,
    straightFlushMultiplier: sfMult,
    notes,
    qualifyNote: dealerQualifies ? `Dealer: ${dHand.name}` : `Dealer: ${dHand.name} (No Qualify)`,
    summaryText,
  };
}
