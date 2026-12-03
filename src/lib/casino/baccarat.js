import { sideBetCap } from './bets';
function baccaratCardValue(rank) {
  if (['10', 'J', 'Q', 'K'].includes(rank)) return 0;
  if (rank === 'A') return 1;
  return Number(rank) || 0;
}

function baccaratHandTotal(cards) {
  if (!cards || cards.length === 0) return 0;
  const sum = cards.reduce((acc, c) => acc + baccaratCardValue(c.rank), 0);
  return sum % 10;
}

const BACCARAT_SIDE_BET_KEYS = [
  'playerPair',
  'bankerPair',
  'eitherPair',
  'perfectPair',
  'playerDragon',
  'bankerDragon',
  'fortune7',
  'panda8',
  'heavenly9',
  'blazing7s',
  'coverAll',
];

const BACCARAT_SIDE_BET_LABELS = {
  playerPair: 'Player Pair',
  bankerPair: 'Banker Pair',
  eitherPair: 'Either Pair',
  perfectPair: 'Perfect Pair',
  playerDragon: 'Player Dragon Bonus',
  bankerDragon: 'Banker Dragon Bonus',
  fortune7: 'Fortune 7',
  panda8: 'Panda 8',
  heavenly9: 'Heavenly 9',
  blazing7s: 'Blazing 7s',
  coverAll: 'Cover All',
};

// Side-bet caps as a percentage of the table maximum.
const BACCARAT_SIDE_BET_MAX_PCT = {
  blazing7s: 25,
  fortune7: 25,
  panda8: 50,
  heavenly9: 50,
  playerDragon: 50,
  bankerDragon: 50,
  playerPair: 50,
  bankerPair: 50,
  eitherPair: 50,
  perfectPair: 20,
};

function getBaccaratSideBetMax(sideKey, tier) {
  if (!tier) return 0;
  if (sideKey === 'coverAll') return tier.sideCap != null ? Math.min(tier.sideCap, tier.maxBet) : tier.maxBet;
  const pct = BACCARAT_SIDE_BET_MAX_PCT[sideKey];
  if (!pct) return tier.maxBet;
  return sideBetCap(tier, pct);
}

function createEmptyBaccaratSideBets() {
  return {
    playerPair: 0,
    bankerPair: 0,
    eitherPair: 0,
    perfectPair: 0,
    playerDragon: 0,
    bankerDragon: 0,
    fortune7: 0,
    panda8: 0,
    heavenly9: 0,
    blazing7s: 0,
    coverAll: 0,
  };
}

function createEmptyBaccaratInputTexts() {
  return {
    player: '0',
    banker: '0',
    tie: '0',
    playerPair: '0',
    bankerPair: '0',
    eitherPair: '0',
    perfectPair: '0',
    playerDragon: '0',
    bankerDragon: '0',
    fortune7: '0',
    panda8: '0',
    heavenly9: '0',
    blazing7s: '0',
    coverAll: '0',
  };
}

function sumBaccaratSideBets(sideBets = {}) {
  return BACCARAT_SIDE_BET_KEYS.reduce((sum, key) => sum + (Number(sideBets?.[key]) || 0), 0);
}

function hasAnyRankPair(cards = []) {
  const seen = new Set();
  for (const c of cards) {
    if (!c?.rank) continue;
    if (seen.has(c.rank)) return true;
    seen.add(c.rank);
  }
  return false;
}

function evaluateBaccaratRound({
  finalPCards,
  finalBCards,
  mainBets = {},
  sideBets = {},
  isAdvantage = false,
  isUnfair = false,
  isRigged = false,
}) {
  const p1 = finalPCards[0];
  const p2 = finalPCards[1];
  const b1 = finalBCards[0];
  const b2 = finalBCards[1];

  const pInit = (baccaratCardValue(p1.rank) + baccaratCardValue(p2.rank)) % 10;
  const bInit = (baccaratCardValue(b1.rank) + baccaratCardValue(b2.rank)) % 10;
  const isNatural = pInit >= 8 || bInit >= 8;

  const pFinal = baccaratHandTotal(finalPCards);
  const bFinal = baccaratHandTotal(finalBCards);

  let winner = 'tie';
  if (pFinal > bFinal) winner = 'player';
  else if (bFinal > pFinal) winner = 'banker';

  // 1. Main Bets
  let mainReturns = 0;
  const tieMult = isRigged ? 7 : isUnfair ? 8 : 9;
  const pWager = mainBets.player || 0;
  const bWager = mainBets.banker || 0;
  const tWager = mainBets.tie || 0;

  if (winner === 'player') {
    if (pWager > 0) {
      const playerNaturalNine = isAdvantage && pFinal === 9 && finalPCards.length === 2;
      mainReturns += Math.round(pWager * (playerNaturalNine ? 2.5 : 2));
    }
  } else if (winner === 'banker') {
    if (bWager > 0) {
      if (isAdvantage) {
        const bankerNaturalEight = bFinal === 8 && finalBCards.length === 2;
        mainReturns += Math.round(bWager * (bankerNaturalEight ? 2.5 : 2));
      } else if (isRigged && bFinal === 7) {
        mainReturns += bWager;
      } else if (isRigged && bFinal === 6) {
        mainReturns += Math.round(bWager * 1.5);
      } else {
        mainReturns += Math.round(bWager * 1.95);
      }
    }
  } else if (winner === 'tie') {
    if (tWager > 0) mainReturns += tWager * (tieMult + 1);
    mainReturns += pWager;
    mainReturns += bWager;
  }

  // 2. Pair Evaluations
  const pPair2 = p1.rank === p2.rank;
  const bPair2 = b1.rank === b2.rank;
  const pPerfect = pPair2 && p1.suit === p2.suit;
  const bPerfect = bPair2 && b1.suit === b2.suit;
  const eitherPairHit = isAdvantage
    ? hasAnyRankPair(finalPCards) || hasAnyRankPair(finalBCards)
    : pPair2 || bPair2;
  const pairMult = isRigged ? 9 : isUnfair ? 10 : 11;

  // 3. 5 Treasures Evaluations
  const fortune7Win = winner === 'banker' && finalBCards.length === 3 && bFinal === 7;
  const panda8Win = winner === 'player' && finalPCards.length === 3 && pFinal === 8;

  const p3Card9 = finalPCards.length === 3 && pFinal === 9;
  const b3Card9 = finalBCards.length === 3 && bFinal === 9;
  const rigged99TieVoid = isRigged && pFinal === 9 && bFinal === 9;
  const heavenlyBoth9 = !rigged99TieVoid && p3Card9 && b3Card9;
  const heavenlyOne9 = !rigged99TieVoid && (p3Card9 || b3Card9) && !heavenlyBoth9;
  const heavenly9Win = heavenlyBoth9 || heavenlyOne9;

  const is7Tie = winner === 'tie' && pFinal === 7 && bFinal === 7;
  const blazing2Card7 = is7Tie && finalPCards.length === 2 && finalBCards.length === 2;
  const blazing3Card7 = is7Tie && finalPCards.length === 3 && finalBCards.length === 3;
  const blazing7sWin = blazing2Card7 || blazing3Card7;

  const treasureHitCount = [fortune7Win, panda8Win, heavenly9Win, blazing7sWin].filter(Boolean).length;
  const has3Card6 =
    (finalPCards.length === 3 && pFinal === 6) ||
    (finalBCards.length === 3 && bFinal === 6);

  const sideResults = {};
  let sideReturns = 0;

  const recordSide = (key, wager, outcome, mult, desc) => {
    if (!wager || wager <= 0) return;
    let ret = 0;
    let profit = -wager;
    if (outcome === 'win') {
      ret = Math.round(wager * (mult + 1));
      profit = Math.round(ret - wager);
    } else if (outcome === 'push') {
      ret = wager;
      profit = 0;
    }
    sideReturns += ret;
    sideResults[key] = {
      wager,
      returns: ret,
      profit,
      outcome,
      desc,
    };
  };

  // Evaluate Pair Spots
  recordSide(
    'playerPair',
    sideBets.playerPair,
    pPair2 ? 'win' : 'loss',
    pairMult,
    pPair2 ? `Player Pair (${pairMult}:1)` : 'No Pair',
  );
  recordSide(
    'bankerPair',
    sideBets.bankerPair,
    bPair2 ? 'win' : 'loss',
    pairMult,
    bPair2 ? `Banker Pair (${pairMult}:1)` : 'No Pair',
  );
  recordSide(
    'eitherPair',
    sideBets.eitherPair,
    eitherPairHit ? 'win' : 'loss',
    5,
    eitherPairHit ? 'Either Pair (5:1)' : 'No Pair',
  );
  recordSide(
    'perfectPair',
    sideBets.perfectPair,
    pPerfect && bPerfect ? 'win' : pPerfect || bPerfect ? 'win' : 'loss',
    pPerfect && bPerfect ? 200 : 25,
    pPerfect && bPerfect ? 'Double Perfect (200:1)' : pPerfect || bPerfect ? 'Perfect Pair (25:1)' : 'No Suited Pair',
  );

  // Evaluate Dragon Bonus Spots
  const evaluateDragonSpot = (key, dSide, wager) => {
    if (!wager || wager <= 0) return;
    const targetWon = (dSide === 'playerDragon' && winner === 'player') || (dSide === 'bankerDragon' && winner === 'banker');
    const targetMargin = dSide === 'playerDragon' ? pFinal - bFinal : bFinal - pFinal;

    if (isNatural) {
      if (targetWon) {
        recordSide(key, wager, 'win', 1, 'Natural (1:1)');
      } else if (pInit === bInit) {
        recordSide(key, wager, 'push', 0, 'Natural Tie');
      } else {
        recordSide(key, wager, 'loss', 0, 'Natural Loss');
      }
      return;
    }

    if (targetWon && targetMargin >= 4) {
      let mult = 1;
      if (targetMargin === 9) mult = 30;
      else if (targetMargin === 8) mult = 10;
      else if (targetMargin === 7) mult = isUnfair ? 5 : 6;
      else if (targetMargin === 6) mult = 4;
      else if (targetMargin === 5) mult = 2;
      else if (targetMargin === 4) mult = 1;
      recordSide(key, wager, 'win', mult, `Win by ${targetMargin} (${mult}:1)`);
      return;
    }

    if (isAdvantage && targetWon && targetMargin === 3) {
      recordSide(key, wager, 'push', 0, 'Win by 3 (Push)');
      return;
    }

    recordSide(key, wager, 'loss', 0, targetWon ? `Win by ${targetMargin}` : 'Loss');
  };

  evaluateDragonSpot('playerDragon', 'playerDragon', sideBets.playerDragon);
  evaluateDragonSpot('bankerDragon', 'bankerDragon', sideBets.bankerDragon);

  // Evaluate 5 Treasures
  if (sideBets.fortune7 > 0) {
    const mult = isRigged ? 35 : 40;
    if (fortune7Win) {
      recordSide('fortune7', sideBets.fortune7, 'win', mult, `3-Card 7 (${mult}:1)`);
    } else if (isAdvantage && winner === 'tie') {
      recordSide('fortune7', sideBets.fortune7, 'push', 0, 'Tie Push');
    } else {
      recordSide('fortune7', sideBets.fortune7, 'loss', 0, 'Miss');
    }
  }

  if (sideBets.panda8 > 0) {
    const mult = isRigged ? 20 : 25;
    if (panda8Win) {
      recordSide('panda8', sideBets.panda8, 'win', mult, `3-Card 8 (${mult}:1)`);
    } else if (isAdvantage && winner === 'tie') {
      recordSide('panda8', sideBets.panda8, 'push', 0, 'Tie Push');
    } else {
      recordSide('panda8', sideBets.panda8, 'loss', 0, 'Miss');
    }
  }

  if (sideBets.heavenly9 > 0) {
    if (rigged99TieVoid) {
      recordSide('heavenly9', sideBets.heavenly9, 'loss', 0, '9-9 Tie (Void)');
    } else if (heavenlyBoth9) {
      const mult = isRigged ? 50 : 75;
      recordSide('heavenly9', sideBets.heavenly9, 'win', mult, `Both 3-Card 9 (${mult}:1)`);
    } else if (heavenlyOne9) {
      const mult = isRigged ? 8 : 10;
      recordSide('heavenly9', sideBets.heavenly9, 'win', mult, `3-Card 9 (${mult}:1)`);
    } else if (isAdvantage && winner === 'tie') {
      recordSide('heavenly9', sideBets.heavenly9, 'push', 0, 'Tie Push');
    } else {
      recordSide('heavenly9', sideBets.heavenly9, 'loss', 0, 'Miss');
    }
  }

  if (sideBets.blazing7s > 0) {
    if (blazing3Card7) {
      recordSide('blazing7s', sideBets.blazing7s, 'win', 200, '3-Card 7 Tie (200:1)');
    } else if (blazing2Card7) {
      const mult = isUnfair ? 40 : 50;
      recordSide('blazing7s', sideBets.blazing7s, 'win', mult, `2-Card 7 Tie (${mult}:1)`);
    } else if (isAdvantage && winner === 'tie') {
      recordSide('blazing7s', sideBets.blazing7s, 'push', 0, 'Tie Push');
    } else {
      recordSide('blazing7s', sideBets.blazing7s, 'loss', 0, 'Miss');
    }
  }

  if (sideBets.coverAll > 0) {
    if (treasureHitCount >= 1) {
      const mult = isRigged ? 5 : isUnfair ? (treasureHitCount >= 2 ? 12 : 5) : 6;
      recordSide(
        'coverAll',
        sideBets.coverAll,
        'win',
        mult,
        treasureHitCount >= 2 ? `${treasureHitCount} Treasures (${mult}:1)` : `Treasure Hit (${mult}:1)`,
      );
    } else if (isAdvantage && (winner === 'tie' || has3Card6)) {
      recordSide(
        'coverAll',
        sideBets.coverAll,
        'push',
        0,
        has3Card6 ? '3-Card 6 (Push)' : 'Tie Push',
      );
    } else {
      recordSide('coverAll', sideBets.coverAll, 'loss', 0, 'Miss');
    }
  }

  return {
    pInit,
    bInit,
    pFinal,
    bFinal,
    isNatural,
    winner,
    pPair2,
    bPair2,
    mainReturns: Math.round(mainReturns),
    sideReturns: Math.round(sideReturns),
    sideResults,
    treasuresHit: {
      fortune7: fortune7Win,
      panda8: panda8Win,
      heavenly9: heavenly9Win,
      blazing7s: blazing7sWin,
      count: treasureHitCount,
    },
  };
}

export {
  baccaratCardValue,
  baccaratHandTotal,
  BACCARAT_SIDE_BET_KEYS,
  BACCARAT_SIDE_BET_LABELS,
  getBaccaratSideBetMax,
  createEmptyBaccaratSideBets,
  createEmptyBaccaratInputTexts,
  sumBaccaratSideBets,
  evaluateBaccaratRound,
};
