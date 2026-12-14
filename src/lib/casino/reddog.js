// Red Dog — two cards with a gap, then a third card decides whether the gap
// was worth calling or raising. Aces are high (A=14) and Kings next (K=13).

const REDDOG_RANK_VALUES = {
  A: 14,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
  10: 10,
  J: 11,
  Q: 12,
  K: 13,
};

// Third-card multiplier on the Ante and Raise. A 1-card spread pays 5:1,
// 2 cards 4:1, 3 cards 2:1, and everything wider pays even money.
export function getReddogMultiplier(spread, { isRigged = false } = {}) {
  if (spread === 1) return 5;
  if (spread === 2) return isRigged ? 3 : 4;
  if (spread === 3) return 2;
  if (spread >= 4 && spread <= 11) return 1;
  return 0;
}

export function reddogRankValue(card) {
  if (!card || card.hidden) return 0;
  return REDDOG_RANK_VALUES[String(card.rank)] || 0;
}

export function reddogRankText(card) {
  if (!card || card.hidden) return '—';
  return String(card.rank);
}

// 0 = consecutive, null = pair, 1-11 = number of ranks strictly between.
export function getReddogSpread(firstCard, secondCard) {
  const a = reddogRankValue(firstCard);
  const b = reddogRankValue(secondCard);
  if (!a || !b) return null;
  if (a === b) return null;
  return Math.abs(a - b) - 1;
}

export function isReddogPair(firstCard, secondCard) {
  const a = reddogRankValue(firstCard);
  return Boolean(a) && a === reddogRankValue(secondCard);
}

export function isReddogConsecutive(firstCard, secondCard) {
  return getReddogSpread(firstCard, secondCard) === 0;
}

// The Raise spot takes 1x the Ante, or up to 2x on a 7-11 spread in Advantage.
export function getReddogRaiseCap(ante, spread, { isAdvantage = false } = {}) {
  const safeAnte = Math.max(0, Math.round(Number(ante) || 0));
  if (!safeAnte || !spread) return 0;
  return isAdvantage && spread >= 7 ? safeAnte * 2 : safeAnte;
}

export function canReddogRaise(spread, { isUnfair = false, isAdvantage = false } = {}) {
  if (!spread) return false;
  if (isUnfair && spread >= 7) return false;
  return true;
}

function sameColor(a, b) {
  const red = (card) => card.suit === 'h' || card.suit === 'd';
  return red(a) === red(b);
}

function payout(bet, multiplier) {
  return bet > 0 ? bet * (multiplier + 1) : 0;
}

/**
 * Settle a Red Dog round.
 * `thirdCard` is null for consecutive hands; pair hands always deal one.
 */
export function evaluateReddog({
  ante = 0,
  raise = 0,
  firstCard,
  secondCard,
  thirdCard = null,
  sideBets = { colorMatch: 0, pairTrips: 0, narrowSpread: 0 },
  isRigged = false,
  isUnfair = false,
  isAdvantage = false,
}) {
  const pair = isReddogPair(firstCard, secondCard);
  const spread = getReddogSpread(firstCard, secondCard);
  const consecutive = spread === 0;
  const mainWager = ante + raise;
  const cards = [firstCard, secondCard, thirdCard].filter(Boolean);
  const notes = [];

  let mainReturns = 0;
  let outcome = 'lose';
  let headline = '';
  let detail = '';

  if (pair) {
    const trips = thirdCard && reddogRankValue(thirdCard) === reddogRankValue(firstCard);
    if (trips) {
      outcome = 'win';
      mainReturns = payout(ante, 11);
      headline = 'THREE OF A KIND';
      detail = `Trips pays 11:1 (+${ante * 11})`;
      notes.push(`Three of a kind: Ante pays 11:1 (+${ante * 11})`);
    } else {
      outcome = 'push';
      mainReturns = ante;
      headline = 'PAIR · TIE';
      detail = 'Third card missed the pair — Ante pushes';
      notes.push('Pair did not improve: Ante pushes');
    }
  } else if (consecutive) {
    if (isRigged) {
      outcome = 'lose';
      mainReturns = 0;
      headline = 'CONS · LOST';
      detail = 'Consecutive ranks lose under Rigged rules';
      notes.push('Consecutive ranks: Ante loses');
    } else {
      outcome = 'push';
      mainReturns = ante;
      headline = 'CONS · TIE';
      detail = 'Consecutive ranks cannot be beaten — Ante pushes';
      notes.push('Consecutive ranks: Ante pushes');
    }
  } else {
    const low = Math.min(reddogRankValue(firstCard), reddogRankValue(secondCard));
    const high = Math.max(reddogRankValue(firstCard), reddogRankValue(secondCard));
    const thirdValue = reddogRankValue(thirdCard);
    const inside = thirdValue > low && thirdValue < high;
    if (inside) {
      const mult = getReddogMultiplier(spread, { isRigged });
      outcome = 'win';
      mainReturns = payout(mainWager, mult);
      headline = `${spread}-CARD SPREAD WINS`;
      detail = `Third card landed inside — pays ${mult === 1 ? 'even money' : `${mult}:1`} (+${mainWager * mult})`;
      notes.push(`${spread}-card spread: Ante${raise ? ' + Raise' : ''} pay${mult === 1 ? ' even money' : ` ${mult}:1`} (+${mainWager * mult})`);
    } else {
      outcome = 'lose';
      mainReturns = 0;
      headline = 'OUTSIDE THE SPREAD';
      detail = 'Third card missed the spread — Ante and Raise lose';
      notes.push('Third card outside the spread: wagers lose');
    }
  }

  // Side bets settle independently of the main hand.
  const sideReturns = {};
  const sideProfits = {};
  const colorBet = sideBets.colorMatch || 0;
  const pairBet = sideBets.pairTrips || 0;
  const narrowBet = sideBets.narrowSpread || 0;

  if (consecutive) {
    // No third card is drawn, so colour has no result. Pair / Trips needs a
    // pair among the cards and loses; Narrow Spread is decided by the opening
    // two cards alone, and a consecutive gap of 0 still pays 4:1.
    sideReturns.colorMatch = colorBet;
    sideReturns.pairTrips = 0;
    sideReturns.narrowSpread = narrowBet > 0 ? payout(narrowBet, 4) : 0;
    if (narrowBet > 0) notes.push(`Narrow Spread insurance pays 4:1 (+${narrowBet * 4})`);
    if (pairBet > 0) notes.push('Consecutive hand: Pair / Trips loses');
    if (colorBet > 0) notes.push('Consecutive hand: colour bet pushes (no third card)');
  } else {
    if (colorBet > 0) {
      if (cards.length === 3) {
        const sameSuit = cards.every((card) => card.suit === cards[0].suit);
        const sameSuitColor = cards.every((card) => sameColor(card, cards[0]));
        const mult = sameSuit ? 7 : sameSuitColor ? 3 : 0;
        sideReturns.colorMatch = payout(colorBet, mult);
        if (mult) notes.push(`Color Match pays ${mult}:1 (+${colorBet * mult})`);
      } else {
        sideReturns.colorMatch = colorBet;
      }
    }

    if (pairBet > 0) {
      if (cards.length === 3) {
        const ranks = cards.map((card) => reddogRankValue(card));
        const trips = ranks[0] === ranks[1] && ranks[1] === ranks[2];
        const anyPair = ranks[0] === ranks[1] || ranks[1] === ranks[2] || ranks[0] === ranks[2];
        const mult = trips ? 30 : anyPair ? 5 : 0;
        sideReturns.pairTrips = payout(pairBet, mult);
        if (mult) notes.push(`Pair / Trips pays ${mult}:1 (+${pairBet * mult})`);
      } else {
        sideReturns.pairTrips = pairBet;
      }
    }

    if (narrowBet > 0) {
      const mult = spread >= 1 && spread <= 3 ? 4 : 0;
      sideReturns.narrowSpread = payout(narrowBet, mult);
      if (mult) notes.push(`Narrow Spread insurance pays 4:1 (+${narrowBet * 4})`);
    }
  }

  for (const key of ['colorMatch', 'pairTrips', 'narrowSpread']) {
    sideReturns[key] = sideReturns[key] || 0;
    sideProfits[key] = sideReturns[key] - (sideBets[key] || 0);
  }

  const sideStake = colorBet + pairBet + narrowBet;
  const sideReturnsTotal = sideReturns.colorMatch + sideReturns.pairTrips + sideReturns.narrowSpread;
  const mainProfit = mainReturns - mainWager;
  const sideProfit = sideReturnsTotal - sideStake;

  return {
    outcome,
    pair,
    consecutive,
    spread,
    headline,
    detail,
    notes,
    mainWager,
    mainReturns,
    mainProfit,
    sideReturns,
    sideProfits,
    sideStake,
    sideReturnsTotal,
    sideProfit,
    totalProfit: mainProfit + sideProfit,
    thirdCard,
    canRaise: canReddogRaise(spread, { isUnfair, isAdvantage }),
  };
}
