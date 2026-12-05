import { roundUnits } from './bets';
import { evaluate7CardPokerHand } from './poker';

// Casino Hold'em: two hole cards each, a five-card board, and one fold-or-call
// decision. The Ante bonus uses the standard 100:1 top end; the AA Bonus is
// settled on the player's two hole cards plus the three flop cards only.

export const CH_ANTE_ROWS = [
  { category: 9, name: 'Royal Flush', fair: 100, unfair: 50, rigged: 25 },
  { category: 8, name: 'Straight Flush', fair: 20, unfair: 15, rigged: 10 },
  { category: 7, name: 'Four of a Kind', fair: 10, unfair: 8, rigged: 5 },
  { category: 6, name: 'Full House', fair: 3, unfair: 2, rigged: 1 },
  { category: 5, name: 'Flush', fair: 2, unfair: 1, rigged: 1 },
  { category: 4, name: 'Straight or less', fair: 1, unfair: 1, rigged: 1 },
];

export const CH_AA_ROWS = [
  { category: 9, name: 'Royal Flush', fair: 100, unfair: 100, rigged: 100 },
  { category: 8, name: 'Straight Flush', fair: 50, unfair: 50, rigged: 50 },
  { category: 7, name: 'Four of a Kind', fair: 40, unfair: 40, rigged: 40 },
  { category: 6, name: 'Full House', fair: 30, unfair: 30, rigged: 30 },
  { category: 5, name: 'Flush', fair: 20, unfair: 20, rigged: 20 },
  { category: 3, name: 'Trips / Two Pair / Pair of Aces', fair: 7, unfair: 5, rigged: 7 },
];

const modeKey = ({ isUnfair = false, isRigged = false } = {}) => (isRigged ? 'rigged' : isUnfair ? 'unfair' : 'fair');

/** Call is 2x the Ante; rigged tables demand 3x. */
export const getChCallMultiplier = ({ isRigged = false } = {}) => (isRigged ? 3 : 2);

/** Dealer qualifies with a pair of 4s (8s unfair, Jacks rigged); advantage always qualifies. */
export const getChQualifyRank = ({ isUnfair = false, isRigged = false, isAdvantage = false } = {}) => {
  if (isAdvantage) return 0;
  if (isRigged) return 11;
  if (isUnfair) return 8;
  return 4;
};

export const isChDealerQualified = (hand, opts = {}) => {
  if (opts.isAdvantage) return true;
  if (!hand) return false;
  const minRank = getChQualifyRank(opts);
  if (hand.category >= 2) return true; // two pair and up always contain a qualifying pair
  return hand.category === 1 && (hand.tie?.[0] || 0) >= minRank;
};

export const getChAnteMultiplier = (hand, opts = {}) => {
  if (!hand) return 0;
  const key = modeKey(opts);
  if (hand.category >= 6) {
    const row = CH_ANTE_ROWS.find((r) => r.category === hand.category);
    return row ? row[key] : 1;
  }
  if (hand.category === 5) return CH_ANTE_ROWS[4][key];
  return 1; // straight or less still pays 1:1 on a qualifying win
};

export const getChAaMultiplier = (hand, opts = {}) => {
  if (!hand) return 0;
  const key = modeKey(opts);
  if (hand.category >= 5) {
    const row = CH_AA_ROWS.find((r) => r.category === hand.category);
    return row ? row[key] : 0;
  }
  if (hand.category === 3 || hand.category === 2) return CH_AA_ROWS[5][key];
  if (hand.category === 1 && (hand.tie?.[0] || 0) === 14) return CH_AA_ROWS[5][key];
  return 0;
};

/** AA Bonus hand: the player's two hole cards plus the three flop cards. */
export const evaluateChAaBonus = (cards, opts = {}) => {
  const evaluated = evaluate7CardPokerHand(cards);
  const mult = getChAaMultiplier(evaluated, opts);
  return { ...evaluated, mult };
};

export function evaluateCasinoHoldem({
  playerCards = [],
  dealerCards = [],
  communityCards = [],
  flopCards = [],
  ante = 0,
  call = 0,
  aaBonus = 0,
  isFold = false,
  isUnfairMode = false,
  isRiggedMode = false,
  isAdvantageMode = false,
  format = (v) => String(v),
}) {
  const opts = { isUnfair: isUnfairMode, isRigged: isRiggedMode, isAdvantage: isAdvantageMode };
  const pHand = evaluate7CardPokerHand([...playerCards, ...communityCards]);
  const dHand = evaluate7CardPokerHand([...dealerCards, ...communityCards]);
  const dealerQualifies = isChDealerQualified(dHand, opts);
  const anteMult = getChAnteMultiplier(pHand, opts);
  const aaHand = evaluateChAaBonus([...playerCards, ...flopCards], opts);

  const notes = [];
  let aaReturn = 0;
  if (aaBonus > 0) {
    if (aaHand.mult > 0) {
      aaReturn = roundUnits(aaBonus * (aaHand.mult + 1));
      notes.push(`AA Bonus (${aaHand.name}): +${format(roundUnits(aaBonus * aaHand.mult))}`);
    } else {
      notes.push(`AA Bonus (${aaHand.name}): -${format(aaBonus)}`);
    }
  }

  let mainReturns = 0;
  let callReturn = 0;
  let summaryText = 'FOLDED';

  if (isFold) {
    notes.push(`Folded: Ante -${format(ante)}`);
  } else if (!dealerQualifies) {
    mainReturns = roundUnits(ante * 2 + call);
    callReturn = call;
    notes.push('Dealer No Qualify: Ante +1:1');
    notes.push(`Call Push (+${format(call)})`);
    summaryText = 'WIN';
  } else if (pHand.score > dHand.score) {
    mainReturns = roundUnits(ante * (1 + anteMult) + call * 2);
    callReturn = call * 2;
    notes.push(`Ante +${format(roundUnits(ante * anteMult))} (${anteMult}:1)`);
    notes.push(`Call +${format(call)}`);
    summaryText = 'WIN';
  } else if (pHand.score === dHand.score) {
    if (isRiggedMode) {
      notes.push(`Dealer Wins Ties: -${format(ante + call)}`);
      summaryText = 'LOSS';
    } else if (isUnfairMode) {
      mainReturns = roundUnits(ante + call / 2);
      callReturn = call / 2;
      notes.push(`Tie: Ante Push · Call -${format(roundUnits(call / 2))}`);
      summaryText = 'LOSS';
    } else if (isAdvantageMode) {
      mainReturns = roundUnits(ante * (1 + anteMult) + call);
      callReturn = call;
      notes.push(`Tie: Ante Paid ${anteMult}:1 · Call Push`);
      summaryText = 'PUSH';
    } else {
      mainReturns = roundUnits(ante + call);
      callReturn = call;
      notes.push('Ante & Call: Push');
      summaryText = 'PUSH';
    }
  } else {
    notes.push(`Ante -${format(ante)}`);
    notes.push(`Call -${format(call)}`);
    summaryText = 'LOSS';
  }

  const mainNet = roundUnits(mainReturns - (isFold ? ante : ante + call));
  const callNet = isFold ? 0 : roundUnits(callReturn - call);
  const sideNet = roundUnits(aaReturn - aaBonus);
  const returns = roundUnits(mainReturns + aaReturn);

  return {
    pHand,
    dHand,
    aaHand,
    dealerQualifies,
    anteMult,
    aaMult: aaHand.mult,
    mainNet,
    callNet,
    sideNet,
    netProfit: roundUnits(mainNet + sideNet),
    returns,
    notes,
    summaryText,
    qualifyNote: dealerQualifies
      ? `Dealer: ${dHand.name} (Qualifies)`
      : `Dealer: ${dHand.name} (No Qualify)`,
  };
}
