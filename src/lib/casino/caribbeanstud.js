import { evaluate7CardPokerHand } from './poker';

// Raise paytable by hand category (0 = high card, 1 = pair ... 9 = royal flush)
const RAISE_PAYTABLES = {
  fair: { 0: 1, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 7, 7: 20, 8: 50, 9: 100 },
  unfair: { 0: 1, 1: 1, 2: 1.5, 3: 2, 4: 3, 5: 4, 6: 6, 7: 15, 8: 40, 9: 70 },
  rigged: { 0: 1, 1: 1, 2: 1.5, 3: 2, 4: 3, 5: 4, 6: 5, 7: 12, 8: 30, 9: 50 },
};

const caribbeanMode = (isUnfairMode, isRiggedMode) => (isRiggedMode ? 'rigged' : isUnfairMode ? 'unfair' : 'fair');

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

// Display helper: 1.5 reads as 3:2.
export const formatCaribbeanPay = (mult) => {
  if (!mult) return 'Loses';
  if (mult === 1.5) return '3:2';
  return `${mult}:1`;
};

export function evaluateCaribbeanStud({
  playerCards,
  dealerCards,
  ante = 0,
  raise = 0,
  isFold = false,
  isUnfairMode = false,
  isRiggedMode = false,
  isAdvantageMode = false,
  format = (v) => String(v),
}) {
  const pHand = evaluate7CardPokerHand(playerCards);
  const dHand = evaluate7CardPokerHand(dealerCards);
  const dealerQualifies = isCaribbeanDealerQualified(dHand, {
    isRigged: isRiggedMode,
    isAdvantage: isAdvantageMode,
  });
  const notes = [];

  let mainReturns = 0;
  let summaryText = '';

  if (isFold) {
    notes.push(`Folded: Ante -${format(ante)}`);
    summaryText = 'FOLDED';
  } else if (!dealerQualifies) {
    if (isRiggedMode && pHand.category < 2) {
      notes.push(`No Qualify · under Two Pair: Ante -${format(ante)}`);
    } else {
      mainReturns += ante * 2;
      notes.push(`Dealer No Qualify: Ante +${format(ante)}`);
    }
    mainReturns += raise;
    notes.push('Raise: Push');
    summaryText = pHand.category < 2 && isRiggedMode ? 'ANTE LOST' : 'WIN';
  } else if (pHand.score > dHand.score) {
    const paytable = getCaribbeanPaytable(isUnfairMode, isRiggedMode);
    const mult = Math.max(1, paytable[pHand.category] || 1);
    mainReturns += ante * 2;
    mainReturns += raise + Math.round(raise * mult);
    notes.push(`Ante +${format(ante)}`);
    notes.push(`Raise (${pHand.name}): +${format(Math.round(raise * mult))}`);
    summaryText = 'WIN';
  } else if (pHand.score === dHand.score) {
    mainReturns += ante + raise;
    notes.push('Ante & Raise: Push');
    summaryText = 'PUSH';
  } else {
    notes.push(`Ante -${format(ante)}`);
    notes.push(`Raise -${format(raise)}`);
    summaryText = 'LOSS';
  }

  const totalInvested = ante + raise;
  const returns = Math.round(mainReturns);
  const mainNet = Math.round(mainReturns - totalInvested);

  return {
    pHand,
    dHand,
    dealerQualifies,
    returns,
    totalInvested,
    mainNet,
    sideNet: 0,
    netProfit: mainNet,
    notes,
    qualifyNote: dealerQualifies ? `Dealer: ${dHand.name}` : `Dealer: ${dHand.name} (No Qualify)`,
    summaryText,
  };
}
