// Casino War — one card each, highest rank wins, ties go to a war.
// Suits never matter; ranks run 2 (low) to Ace (high).

export const WAR_RANK_LABELS = {
  A: 'Ace',
  K: 'King',
  Q: 'Queen',
  J: 'Jack',
  10: 'Ten',
  9: 'Nine',
  8: 'Eight',
  7: 'Seven',
  6: 'Six',
  5: 'Five',
  4: 'Four',
  3: 'Three',
  2: 'Two',
};

const RANK_VALUES = { 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, 10: 10, J: 11, Q: 12, K: 13, A: 14 };

export function warRankValue(card) {
  if (!card || card.hidden) return 0;
  return RANK_VALUES[String(card.rank)] || 0;
}

export function warRankLabel(card) {
  const val = warRankValue(card);
  return WAR_RANK_LABELS[val] || '—';
}

export function roundToChip(amount, chip) {
  const step = Math.max(1, Math.round(Number(chip) || 1));
  return Math.round(Math.round(Number(amount) || 0) / step) * step;
}

// Tie bet pays 10:1, 9:1 when the house is unfriendly (rigged keeps 10:1).
export function getWarTieMultiplier({ isUnfair = false, isRigged = false } = {}) {
  return isUnfair && !isRigged ? 9 : 10;
}

// Surrender forfeits half the main bet; rigged houses take 75% of it.
// Unfair tables offer no surrender at all.
export function getWarSurrenderLoss(mainBet, { isUnfair = false, isRigged = false } = {}, chip = 1) {
  // Rigged tables still offer surrender (at 75%), so it wins over the unfair flag.
  if (isRigged) return Math.min(mainBet, roundToChip(mainBet * 0.75, chip));
  if (isUnfair) return null;
  return Math.round(mainBet / 2);
}

/**
 * Settle a Casino War round.
 * `surrendered` applies to the initial tie only; otherwise supply the war cards.
 */
export function evaluateCasinoWar({
  playerCard,
  dealerCard,
  warPlayerCard = null,
  warDealerCard = null,
  mainBet = 0,
  tieBet = 0,
  warBet = 0,
  surrendered = false,
  chip = 1,
  isAdvantage = false,
  isUnfair = false,
  isRigged = false,
  format = (v) => String(v),
}) {
  const pRank = warRankValue(playerCard);
  const dRank = warRankValue(dealerCard);
  const pName = warRankLabel(playerCard);
  const dName = warRankLabel(dealerCard);
  const notes = [];

  let mainReturns = 0;
  let tieReturns = 0;
  let mainInvested = mainBet;
  let summaryText = '';
  let wentToWar = false;
  let warOutcome = null;

  if (pRank > dRank) {
    mainReturns += mainBet * 2;
    notes.push(`Your ${pName} beats the dealer's ${dName}: Main +${format(mainBet)}`);
    if (tieBet > 0) notes.push(`Tie Bet -${format(tieBet)}`);
    summaryText = 'PLAYER WINS';
  } else if (dRank > pRank) {
    notes.push(`Dealer's ${dName} beats your ${pName}: Main -${format(mainBet)}`);
    if (tieBet > 0) notes.push(`Tie Bet -${format(tieBet)}`);
    summaryText = 'DEALER WINS';
  } else {
    // Exact tie: the tie bet pays, then the main bet is surrendered or doubled into a war.
    const tieMult = getWarTieMultiplier({ isUnfair, isRigged });
    tieReturns += tieBet * (tieMult + 1);
    if (tieBet > 0) notes.push(`Tie Bet pays ${tieMult}:1 (+${format(tieBet * tieMult)})`);

    if (surrendered) {
      const loss = getWarSurrenderLoss(mainBet, { isUnfair, isRigged }, chip) ?? Math.round(mainBet / 2);
      mainReturns += mainBet - loss;
      notes.push(`Surrendered: Main -${format(loss)} of ${format(mainBet)}`);
      summaryText = 'SURRENDERED';
    } else {
      wentToWar = true;
      mainInvested = mainBet + warBet;
      const wpRank = warRankValue(warPlayerCard);
      const wdRank = warRankValue(warDealerCard);
      const wpName = warRankLabel(warPlayerCard);
      const wdName = warRankLabel(warDealerCard);
      // Unfair houses give a second tie to the dealer.
      const dealerWinsWar = wdRank > wpRank || (wdRank === wpRank && isUnfair);

      if (dealerWinsWar) {
        notes.push(`War: dealer's ${wdName} beats your ${wpName} - Main & War lost`);
        summaryText = 'WAR LOST';
        warOutcome = 'loss';
      } else {
        const bonus = wdRank === wpRank && isAdvantage ? chip : 0;
        const warProfit = isRigged ? roundToChip(warBet / 2, chip) : warBet;
        mainReturns += mainBet + warBet + warProfit + bonus;
        notes.push('Tie: Main pushes');
        if (wdRank === wpRank) notes.push(`War tie: your ${wpName} matches the dealer's ${wdName}`);
        notes.push(
          isRigged
            ? `War pays 1:2 on the raise (+${format(warProfit)})`
            : `War pays 1:1 on the raise (+${format(warProfit)})`
        );
        if (bonus > 0) notes.push(`Second-tie bonus +${format(bonus)}`);
        summaryText = wdRank === wpRank ? 'WAR TIED · RAISE PAID' : 'WAR WON';
        warOutcome = 'win';
      }
    }
  }

  const mainNet = Math.round(mainReturns - mainInvested);
  const sideNet = Math.round(tieReturns - tieBet);

  return {
    pRank,
    dRank,
    pName,
    dName,
    isTie: pRank === dRank,
    wentToWar,
    warOutcome,
    mainNet,
    sideNet,
    netProfit: mainNet + sideNet,
    surrenderLoss: getWarSurrenderLoss(mainBet, { isUnfair, isRigged }, chip),
    tieMultiplier: getWarTieMultiplier({ isUnfair, isRigged }),
    summaryText,
    notes,
  };
}
