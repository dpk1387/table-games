import { calculateHandTotal } from './cards';
import { roundUnits, sideBetCap } from './bets';

// Double Down Madness: one starting card, unlimited hits and repeated doubles,
// no splits or surrender. A dealer 22 pushes the main wager and its doubles.

const RANK_HIGH = { A: 14, K: 13, Q: 12, J: 11, '10': 10, 9: 9, 8: 8, 7: 7, 6: 6, 5: 5, 4: 4, 3: 3, 2: 2 };

const rankHigh = (card) => RANK_HIGH[card?.rank] || 0;
const rankLow = (card) => (card?.rank === 'A' ? 1 : rankHigh(card));

const isPair = (a, b) => a && b && a.rank === b.rank;
const isSuited = (a, b) => a && b && a.suit === b.suit;
const isConsecutive = (a, b) => {
  const diff = Math.abs(rankHigh(a) - rankHigh(b));
  if (diff === 1) return true;
  return (a.rank === 'A' && b.rank === '2') || (a.rank === '2' && b.rank === 'A');
};
const isAceKing = (a, b) =>
  (a?.rank === 'A' && b?.rank === 'K') || (a?.rank === 'K' && b?.rank === 'A');

export const ddmRules = ({ isUnfair = false, isRigged = false, isAdvantage = false } = {}) => ({
  decks: isAdvantage ? 4 : isUnfair ? 8 : 6,
  // Advantage stands on soft 17; every other table hits it.
  hitSoft17: !isAdvantage,
  bjSuited: isUnfair && !isRigged && !isAdvantage ? 1.5 : 2,
  bjUnsuited: isRigged && !isAdvantage ? 1.2 : 1.5,
  maxDoubles: isRigged && !isAdvantage ? 1 : isUnfair && !isAdvantage ? 2 : Infinity,
  // Rigged pays the Push 22 bet less than the unfair table.
  // Unfair: no double down on a hard 9 (the first double).
  noDoubleHard9: isUnfair && !isRigged && !isAdvantage,
  charlie: isAdvantage,
  pushTotals: isRigged && !isAdvantage ? [22, 23] : [22],
  push22Pay: isRigged && !isAdvantage ? 9 : isUnfair ? 10 : 11,
  push22On23: isAdvantage,
  // Advantage: a dealer 22 only pushes when every dealer card shares a suit.
  push22OnlySuited: isAdvantage,
});

export const DDM_SIDE_BETS = ['push22', 'matchmaker', 'war', 'housemoney'];

export const pickDdmSideBets = (rng = Math.random) => {
  const pool = [...DDM_SIDE_BETS];
  const chosen = [];
  while (chosen.length < 2 && pool.length) {
    chosen.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return chosen;
};

export const ddmSideBetMax = (key, tier) => {
  if (!tier) return 0;
  if (key === 'war') return tier.sideCap != null ? Math.min(tier.sideCap, tier.maxBet) : tier.maxBet;
  return sideBetCap(tier, 25);
};

export function evaluateDdmMatchmaker(playerCard, dealerCard, opts = {}) {
  if (!playerCard || !dealerCard) return { win: false, multiplier: 0, label: null };
  const suited = isSuited(playerCard, dealerCard);
  const pair = isPair(playerCard, dealerCard);
  const isUnfair = opts.isUnfair && !opts.isAdvantage;
  const isRigged = opts.isRigged && !opts.isAdvantage;
  if (suited && pair && playerCard.rank === 'A') {
    const mult = isRigged ? 30 : isUnfair ? 40 : 50;
    return { win: true, multiplier: mult, label: `Suited Aces (${mult}:1)` };
  }
  if (suited && pair) {
    const mult = isRigged ? 8 : isUnfair ? 9 : 10;
    return { win: true, multiplier: mult, label: `Suited Pair (${mult}:1)` };
  }
  if (pair) {
    return { win: true, multiplier: isRigged ? 2 : 3, label: `Pair (${isRigged ? 2 : 3}:1)` };
  }
  if (suited) {
    return { win: true, multiplier: 1, label: '2-Card Flush (1:1)' };
  }
  return { win: false, multiplier: 0, label: null };
}

export function evaluateDdmWar(playerCard, dealerCard, opts = {}) {
  if (!playerCard || !dealerCard) return { win: false, multiplier: 0, label: null };
  const isUnfair = opts.isUnfair && !opts.isAdvantage;
  const isRigged = opts.isRigged && !opts.isAdvantage;
  const isAdvantage = !!opts.isAdvantage;
  const mine = isUnfair ? rankLow(playerCard) : rankHigh(playerCard);
  const theirs = isUnfair ? rankLow(dealerCard) : rankHigh(dealerCard);
  if (mine === theirs) {
    if (isAdvantage) return { win: true, multiplier: 0.5, label: 'Tie (1:2)' };
    return { win: false, multiplier: 0, label: 'Tie' };
  }
  const margin = isRigged ? 2 : 1;
  if (mine >= theirs + margin) {
    return { win: true, multiplier: 1, label: 'Higher Card (1:1)' };
  }
  return { win: false, multiplier: 0, label: mine > theirs ? 'Won by 1' : 'Lost' };
}

export function evaluateDdmHouseMoney(playerCard, dealerCard, opts = {}) {
  if (!playerCard || !dealerCard) return { win: false, multiplier: 0, label: null };
  const isUnfair = opts.isUnfair && !opts.isAdvantage;
  const suited = isSuited(playerCard, dealerCard);
  if (suited && isAceKing(playerCard, dealerCard)) {
    const mult = isUnfair ? 8 : 9;
    return { win: true, multiplier: mult, label: `AK Suited (${mult}:1)` };
  }
  if (suited && isConsecutive(playerCard, dealerCard)) {
    return { win: true, multiplier: 4, label: 'Straight Flush (4:1)' };
  }
  if (isPair(playerCard, dealerCard)) {
    return { win: true, multiplier: 3, label: 'Pair (3:1)' };
  }
  if (isConsecutive(playerCard, dealerCard)) {
    return { win: true, multiplier: 1, label: 'Straight (1:1)' };
  }
  return { win: false, multiplier: 0, label: null };
}

export const evaluateDdmSideBet = (key, playerCard, dealerCard, opts = {}) => {
  if (key === 'matchmaker') return evaluateDdmMatchmaker(playerCard, dealerCard, opts);
  if (key === 'war') return evaluateDdmWar(playerCard, dealerCard, opts);
  if (key === 'housemoney') return evaluateDdmHouseMoney(playerCard, dealerCard, opts);
  return { win: false, multiplier: 0, label: null };
};

export const evaluateDdmPush22 = (dealerCards, opts = {}) => {
  const rules = ddmRules(opts);
  const total = dealerCards.length ? calculateHandTotal(dealerCards).total : 0;
  const hit = total === 22 || (rules.push22On23 && total === 23);
  return { win: hit, multiplier: hit ? rules.push22Pay : 0, total };
};

// The dealer pushes a total of 22 (and 23 in rigged) unless the table rule
// narrows it to suited hands.
export function ddmDealerPushes(dealerCards, opts = {}) {
  const rules = ddmRules(opts);
  const total = calculateHandTotal(dealerCards).total;
  if (!rules.pushTotals.includes(total)) return false;
  if (rules.push22OnlySuited && total === 22) {
    return dealerCards.every((c) => c.suit === dealerCards[0].suit);
  }
  return true;
}

export const ddmDealerShouldHit = (cards, opts = {}) => {
  const rules = ddmRules(opts);
  const info = calculateHandTotal(cards);
  if (info.total < 17) return true;
  if (info.total === 17 && info.isSoft && rules.hitSoft17) return true;
  return false;
};

// `stake` is every chip wagered on the hand (main wager plus all doubles).
export function settleDdmHand({ cards, stake, dealerCards, opts = {} }) {
  const rules = ddmRules(opts);
  const info = calculateHandTotal(cards);
  const dInfo = calculateHandTotal(dealerCards);
  const natural = cards.length === 2 && info.total === 21;
  const dealerNatural = dealerCards.length === 2 && dInfo.total === 21;

  if (info.isBust) return { outcome: 'BUST', net: -stake, total: info.total, dealerTotal: dInfo.total, natural };
  if (rules.charlie && cards.length >= 5) {
    return { outcome: 'CHARLIE', net: stake, total: info.total, dealerTotal: dInfo.total, natural };
  }
  if (natural) {
    if (dealerNatural) return { outcome: 'PUSH', net: 0, total: info.total, dealerTotal: dInfo.total, natural };
    const ratio = isSuited(cards[0], cards[1]) ? rules.bjSuited : rules.bjUnsuited;
    return {
      outcome: isSuited(cards[0], cards[1]) ? 'SUITED BJ' : 'BLACKJACK',
      net: roundUnits(stake * ratio),
      total: info.total,
      dealerTotal: dInfo.total,
      natural,
    };
  }
  if (ddmDealerPushes(dealerCards, opts)) {
    return { outcome: 'PUSH', net: 0, total: info.total, dealerTotal: dInfo.total, natural };
  }
  if (dInfo.isBust) return { outcome: 'WIN', net: stake, total: info.total, dealerTotal: dInfo.total, natural };
  if (info.total > dInfo.total) return { outcome: 'WIN', net: stake, total: info.total, dealerTotal: dInfo.total, natural };
  if (info.total === dInfo.total) return { outcome: 'PUSH', net: 0, total: info.total, dealerTotal: dInfo.total, natural };
  return { outcome: 'LOSS', net: -stake, total: info.total, dealerTotal: dInfo.total, natural };
}
