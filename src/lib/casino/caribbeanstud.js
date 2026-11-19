import { evaluate7CardPokerHand } from './poker';

// Raise paytable by hand category (1 = pair ... 9 = royal flush)
const RAISE_PAYTABLES = {
  fair: { 0: 1, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 7, 7: 20, 8: 50, 9: 100 },
  unfair: { 0: 1, 1: 1, 2: 1.5, 3: 2, 4: 3, 5: 4, 6: 6, 7: 15, 8: 40, 9: 70 },
  rigged: { 0: 1, 1: 1, 2: 1.5, 3: 2, 4: 3, 5: 4, 6: 5, 7: 12, 8: 30, 9: 50 },
};

// Lowest pair rank that still collects the bonus: pair of 8s in fair play,
// pair of 9s in unfair, pair of 10s in rigged.
const MIN_PAIR_RANK = { fair: 8, unfair: 9, rigged: 10 };

const caribbeanMode = (isUnfairMode, isRiggedMode) => (isRiggedMode ? 'rigged' : isUnfairMode ? 'unfair' : 'fair');

// Bonus multiplier for a player hand, 0 when the hand does not qualify.
export const getCaribbeanBonusMultiplier = (hand, isUnfairMode = false, isRiggedMode = false) => {
  if (!hand) return 0;
  const mode = caribbeanMode(isUnfairMode, isRiggedMode);
  if (hand.category === 1 && (hand.tie?.[0] || 0) < MIN_PAIR_RANK[mode]) return 0;
  return RAISE_PAYTABLES[mode][hand.category] || 0;
};

export const CARIBBEAN_RAISE_ROWS = [
  { category: 9, name: 'Royal Flush' },
  { category: 8, name: 'Straight Flush' },
  { category: 7, name: 'Four of a Kind' },
  { category: 6, name: 'Full House' },
  { category: 5, name: 'Flush' },
  { category: 4, name: 'Straight' },
  { category: 3, name: 'Three of a Kind' },
  { category: 2, name: 'Two Pair' },
  { category: 1, name: 'Pair' },
];

export const getCaribbeanPaytable = (isUnfairMode = false, isRiggedMode = false) =>
  RAISE_PAYTABLES[caribbeanMode(isUnfairMode, isRiggedMode)];

// Lexicographic compare of a hand's ordered rank tie-breakers against a target
const compareTie = (tie = [], target = []) => {
  for (let i = 0; i < Math.min(tie.length, target.length); i++) {
    if (tie[i] !== target[i]) return tie[i] > target[i] ? 1 : -1;
  }
  return 0;
};

// Fair/unfair: Ace-King high qualifies. Rigged: only a pair. Advantage: any Ace qualifies.
export const isCaribbeanDealerQualified = (dealerHand, { isRigged = false, isAdvantage = false } = {}) => {
  if (!dealerHand) return false;
  if (isRigged) return dealerHand.category >= 1;
  if (dealerHand.category >= 1) return true;
  if (isAdvantage) return (dealerHand.tie?.[0] || 0) >= 14;
  return compareTie(dealerHand.tie, [14, 13]) >= 0;
};

// Display helper: 1.5 reads as 3:2, and a dropped hand reads as "Loses".
export const formatCaribbeanPay = (mult, isUnfairMode = false, isRiggedMode = false, category = null) => {
  const mode = caribbeanMode(isUnfairMode, isRiggedMode);
  const minimum = MIN_PAIR_RANK[mode];
  if (mult === 0) return 'Loses';
  if (mult === 1.5) return '3:2';
  if (category === 1 && minimum > 8) return `${mult}:1 (pair of ${minimum}s+)`;
  return `${mult}:1`;
};

export function evaluateCaribbeanStud({
  playerCards,
  dealerCards,
  ante = 0,
  bonus = 0,
  raise = 0,
  isFold = false,
  isUnfairMode = false,
  isRiggedMode = false,
  isAdvantageMode = false,
}) {
  const pHand = evaluate7CardPokerHand(playerCards);
  const dHand = evaluate7CardPokerHand(dealerCards);
  const dealerQualifies = isCaribbeanDealerQualified(dHand, {
    isRigged: isRiggedMode,
    isAdvantage: isAdvantageMode,
  });
  const notes = [];

  // Bonus side bet always settles against the player's own hand.
  let bonusReturn = 0;
  if (bonus > 0) {
    // The Bonus bet pays only from the qualifying pair rank up.
    const mult = getCaribbeanBonusMultiplier(pHand, isUnfairMode, isRiggedMode);
    bonusReturn = mult > 0 ? bonus * (mult + 1) : 0;
    notes.push(mult > 0 ? `Bonus (${pHand.name}): +${bonus * mult}` : `Bonus: -${bonus}`);
  }

  let mainReturns = 0;
  let summaryText = '';

  if (isFold) {
    notes.push(`Folded: Ante -${ante}`);
    summaryText = 'FOLDED';
  } else if (!dealerQualifies) {
    if (isRiggedMode && pHand.category < 2) {
      notes.push(`No Qualify · under Two Pair: Ante -${ante}`);
    } else {
      mainReturns += ante * 2;
      notes.push(`Dealer No Qualify: Ante +${ante}`);
    }
    mainReturns += raise;
    notes.push('Raise: Push');
    summaryText = pHand.category < 2 && isRiggedMode ? 'ANTE LOST' : 'WIN';
  } else if (pHand.score > dHand.score) {
    // A winning Raise always pays at least 1:1; the paytable adds the extra above that.
    const mult = Math.max(1, getCaribbeanBonusMultiplier(pHand, isUnfairMode, isRiggedMode));
    mainReturns += ante * 2;
    mainReturns += raise + Math.round(raise * mult);
    notes.push(`Ante +${ante}`);
    notes.push(`Raise (${pHand.name}): +${Math.round(raise * mult)}`);
    summaryText = 'WIN';
  } else if (pHand.score === dHand.score) {
    mainReturns += ante + raise;
    notes.push('Ante & Raise: Push');
    summaryText = 'PUSH';
  } else {
    notes.push(`Ante -${ante}`);
    notes.push(`Raise -${raise}`);
    summaryText = 'LOSS';
  }

  const mainInvested = ante + raise;
  const totalInvested = mainInvested + bonus;
  const returns = Math.round(mainReturns + bonusReturn);
  const mainNet = Math.round(mainReturns - mainInvested);
  const sideNet = Math.round(bonusReturn - bonus);

  return {
    pHand,
    dHand,
    dealerQualifies,
    returns,
    totalInvested,
    mainNet,
    sideNet,
    netProfit: Math.round(returns - totalInvested),
    notes,
    qualifyNote: dealerQualifies ? `Dealer: ${dHand.name}` : `Dealer: ${dHand.name} (No Qualify)`,
    summaryText,
  };
}
