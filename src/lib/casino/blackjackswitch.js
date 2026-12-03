import { calculateHandTotal } from './cards';
import { best4CardHand } from './crazy4poker';
import { roundUnits } from './bets';

// Four-card poker hand made from both starting hands (settled before the switch).
const SUPER_MATCH_PAYS = {
  fair: { 1: 1, 2: 8, 3: 5, 7: 40 },
  unfair: { 1: 1, 2: 7, 3: 4, 7: 40 },
  rigged: { 1: 1, 2: 5, 3: 3, 7: 25 },
};

const modeOf = ({ isUnfair = false, isRigged = false } = {}) => (isRigged ? 'rigged' : isUnfair ? 'unfair' : 'fair');

export const getSuperMatchPays = (opts = {}) => SUPER_MATCH_PAYS[modeOf(opts)];

export function evaluateSuperMatch(cards = [], opts = {}) {
  if (cards.length < 4) return { win: false, multiplier: 0, label: null, hand: null };
  const hand = best4CardHand(cards.slice(0, 4));
  const multiplier = SUPER_MATCH_PAYS[modeOf(opts)][hand.category] || 0;
  return multiplier > 0
    ? { win: true, multiplier, label: `${hand.name} (${multiplier}:1)`, hand }
    : { win: false, multiplier: 0, label: hand.name, hand };
}

export const isNaturalBlackjack = (cards = []) =>
  cards.length === 2 && calculateHandTotal(cards).total === 21;

// Push 22 pays when the dealer's final total is exactly 22.
export const evaluatePush22 = (dealerCards = [], bet = 0) => {
  const total = dealerCards.length ? calculateHandTotal(dealerCards).total : 0;
  return { win: total === 22, multiplier: total === 22 ? 11 : 0, total };
};

export const dealerPushTotals = ({ isRigged = false } = {}) => (isRigged ? [22, 23] : [22]);

// Fair/unfair deal H17; advantage stands on soft 17.
export const dealerShouldHit = (cards = [], { isAdvantage = false } = {}) => {
  const info = calculateHandTotal(cards);
  if (info.total < 17) return true;
  if (info.total === 17 && !isAdvantage && info.isSoft) return true;
  return false;
};

// Settlement for one hand. `bet` is the full amount staked on the hand (split
// staves included); `payout` is the returned chips including the stake.
export function settleSwitchHand({
  hand,
  dealerCards,
  dealerHasBlackjack = false,
  isAdvantage = false,
  isUnfair = false,
  isRigged = false,
  format = (v) => String(v),
}) {
  const stake = hand.bet || 0;
  const info = calculateHandTotal(hand.cards);
  const dealerInfo = calculateHandTotal(dealerCards);
  const pushTotals = dealerPushTotals({ isRigged });
  const bjReturn = isAdvantage ? 2.5 : 2;
  // Callers pass isNatural explicitly: a switched 21 is not a natural.
  const natural = hand.isNatural === undefined ? isNaturalBlackjack(hand.cards) && !hand.isSplit : hand.isNatural;
  const notes = [];

  if (hand.isSurrendered) {
    notes.push(`Surrender: -${format(roundUnits(stake / 2))}`);
    return { net: -roundUnits(stake / 2), payout: roundUnits(stake / 2), notes, outcome: 'SURRENDER' };
  }
  if (info.isBust) {
    notes.push(`Bust: -${format(stake)}`);
    return { net: -stake, payout: 0, notes, outcome: 'BUST' };
  }
  if (natural) {
    if (dealerHasBlackjack && isUnfair) {
      notes.push('Blackjack pushes dealer Blackjack');
      return { net: 0, payout: stake, notes, outcome: 'PUSH' };
    }
    const payout = roundUnits(stake * bjReturn);
    notes.push(`Blackjack: +${format(payout - stake)}`);
    return { net: payout - stake, payout, notes, outcome: 'BLACKJACK' };
  }
  if (pushTotals.includes(dealerInfo.total)) {
    notes.push(`Dealer ${dealerInfo.total}: Push`);
    return { net: 0, payout: stake, notes, outcome: 'PUSH' };
  }
  if (dealerInfo.isBust) {
    notes.push(`Dealer bust (${dealerInfo.total}): +${format(stake)}`);
    return { net: stake, payout: stake * 2, notes, outcome: 'WIN' };
  }
  if (info.total > dealerInfo.total) {
    notes.push(`Win ${info.total} vs ${dealerInfo.total}: +${format(stake)}`);
    return { net: stake, payout: stake * 2, notes, outcome: 'WIN' };
  }
  if (info.total === dealerInfo.total) {
    notes.push(`Push ${info.total}`);
    return { net: 0, payout: stake, notes, outcome: 'PUSH' };
  }
  notes.push(`Loss ${info.total} vs ${dealerInfo.total}: -${format(stake)}`);
  return { net: -stake, payout: 0, notes, outcome: 'LOSS' };
}
