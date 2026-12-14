function evaluate7CardPokerHand(cards) {
  if (!cards || cards.length < 5) return { category: 0, name: 'High Card', score: 0, tie: [], bestCardIds: [] };

  const getRankVal = (r) => {
    if (r === 'A') return 14;
    if (r === 'K') return 13;
    if (r === 'Q') return 12;
    if (r === 'J') return 11;
    return Number(r);
  };

  const get5CardCombos = (arr) => {
    const results = [];
    const f = (start, combo) => {
      if (combo.length === 5) {
        results.push(combo);
        return;
      }
      for (let i = start; i < arr.length; i++) {
        f(i + 1, [...combo, arr[i]]);
      }
    };
    f(0, []);
    return results;
  };

  const eval5Card = (fiveCards) => {
    const bestCardIds = fiveCards.map((c) => c.id);
    const sorted = [...fiveCards].map(c => ({ rankVal: getRankVal(c.rank), suit: c.suit, rank: c.rank }))
                               .sort((a, b) => b.rankVal - a.rankVal);

    const isFlush = sorted.every(c => c.suit === sorted[0].suit);

    let isStraight = false;
    let straightHigh = 0;
    const vals = sorted.map(c => c.rankVal);
    if (vals[0] - vals[4] === 4 && new Set(vals).size === 5) {
      isStraight = true;
      straightHigh = vals[0];
    } else if (JSON.stringify(vals) === JSON.stringify([14, 5, 4, 3, 2])) {
      isStraight = true;
      straightHigh = 5;
    }

    const counts = {};
    vals.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
    const freq = Object.entries(counts).map(([v, count]) => ({ val: Number(v), count }))
                                      .sort((a, b) => b.count - a.count || b.val - a.val);

    if (isFlush && isStraight) {
      if (straightHigh === 14) return { category: 9, name: 'Royal Flush', score: 9000000 + straightHigh, tie: [straightHigh], bestCardIds };
      return { category: 8, name: 'Straight Flush', score: 8000000 + straightHigh, tie: [straightHigh], bestCardIds };
    }
    if (freq[0].count === 4) {
      return { category: 7, name: 'Four of a Kind', score: 7000000 + freq[0].val * 100 + freq[1].val, tie: [freq[0].val, freq[1].val], bestCardIds };
    }
    if (freq[0].count === 3 && freq[1].count === 2) {
      return { category: 6, name: 'Full House', score: 6000000 + freq[0].val * 100 + freq[1].val, tie: [freq[0].val, freq[1].val], bestCardIds };
    }
    if (isFlush) {
      const score = 5000000 + vals[0] * 65536 + vals[1] * 4096 + vals[2] * 256 + vals[3] * 16 + vals[4];
      return { category: 5, name: 'Flush', score, tie: vals, bestCardIds };
    }
    if (isStraight) {
      return { category: 4, name: 'Straight', score: 4000000 + straightHigh, tie: [straightHigh], bestCardIds };
    }
    if (freq[0].count === 3) {
      const kickers = [freq[1].val, freq[2].val];
      return { category: 3, name: 'Three of a Kind', score: 3000000 + freq[0].val * 4096 + kickers[0] * 16 + kickers[1], tie: [freq[0].val, ...kickers], bestCardIds };
    }
    if (freq[0].count === 2 && freq[1].count === 2) {
      const kicker = freq[2].val;
      return { category: 2, name: 'Two Pair', score: 2000000 + freq[0].val * 4096 + freq[1].val * 16 + kicker, tie: [freq[0].val, freq[1].val, kicker], bestCardIds };
    }
    if (freq[0].count === 2) {
      const kickers = [freq[1].val, freq[2].val, freq[3].val];
      return { category: 1, name: 'One Pair', score: 1000000 + freq[0].val * 4096 + kickers[0] * 256 + kickers[1] * 16 + kickers[2], tie: [freq[0].val, ...kickers], bestCardIds };
    }
    return { category: 0, name: 'High Card', score: vals[0] * 65536 + vals[1] * 4096 + vals[2] * 256 + vals[3] * 16 + vals[4], tie: vals, bestCardIds };
  };

  const combos = get5CardCombos(cards);
  let best = /** @type {any} */ (null);
  for (const c of combos) {
    const res = eval5Card(c);
    if (!best || res.score > best.score) {
      best = res;
    }
  }
  return best || { category: 0, name: 'High Card', score: 0, tie: [], bestCardIds: [] };
}

// 3 CARD POKER HAND & BONUS EVALUATORS
function evaluate3CardPokerHand(cards) {
  if (!cards || cards.length < 3) {
    return { category: 0, name: 'High Card', score: 0, highVal: 0, isMiniRoyal: false };
  }
  const getRankVal = (r) => {
    if (r === 'A') return 14;
    if (r === 'K') return 13;
    if (r === 'Q') return 12;
    if (r === 'J') return 11;
    return Number(r) || 0;
  };
  const vals = cards.slice(0, 3).map((c) => getRankVal(c.rank)).sort((a, b) => b - a);
  const isFlush = cards[0].suit === cards[1].suit && cards[1].suit === cards[2].suit;
  const isThreeKind = vals[0] === vals[1] && vals[1] === vals[2];

  let isStraight = false;
  let straightHigh = 0;
  if (vals[0] - vals[1] === 1 && vals[1] - vals[2] === 1) {
    isStraight = true;
    straightHigh = vals[0];
  } else if (vals[0] === 14 && vals[1] === 3 && vals[2] === 2) {
    isStraight = true;
    straightHigh = 3;
  }

  const isMiniRoyal = isFlush && isStraight && straightHigh === 14;

  // In 3 Card Poker: Straight Flush (5) > Three of a Kind (4) > Straight (3) > Flush (2) > Pair (1) > High Card (0)
  if (isFlush && isStraight) {
    return {
      category: 5,
      name: isMiniRoyal ? 'Mini Royal' : 'Straight Flush',
      score: 5000000 + straightHigh * 4096,
      highVal: straightHigh,
      isMiniRoyal,
    };
  }
  if (isThreeKind) {
    return {
      category: 4,
      name: 'Three of a Kind',
      score: 4000000 + vals[0] * 4096,
      highVal: vals[0],
      isMiniRoyal: false,
    };
  }
  if (isStraight) {
    return {
      category: 3,
      name: 'Straight',
      score: 3000000 + straightHigh * 4096,
      highVal: straightHigh,
      isMiniRoyal: false,
    };
  }
  if (isFlush) {
    return {
      category: 2,
      name: 'Flush',
      score: 2000000 + vals[0] * 4096 + vals[1] * 256 + vals[2] * 16,
      highVal: vals[0],
      isMiniRoyal: false,
    };
  }
  if (vals[0] === vals[1] || vals[1] === vals[2]) {
    const pairVal = vals[0] === vals[1] ? vals[0] : vals[1];
    const kicker = vals[0] === vals[1] ? vals[2] : vals[0];
    return {
      category: 1,
      name: 'Pair',
      score: 1000000 + pairVal * 4096 + kicker * 256,
      highVal: vals[0],
      isMiniRoyal: false,
    };
  }
  return {
    category: 0,
    name: `${cards.find((c) => getRankVal(c.rank) === vals[0])?.rank || vals[0]}-High`,
    score: vals[0] * 4096 + vals[1] * 256 + vals[2] * 16,
    highVal: vals[0],
    isMiniRoyal: false,
  };
}

function isDealerQualifies3CP(dealerHandEval, isRiggedMode = false) {
  if (!dealerHandEval) return false;
  return dealerHandEval.category >= 1 || dealerHandEval.highVal >= (isRiggedMode ? 13 : 12);
}

function evaluate3CardPairPlus(cards, isUnfairMode = false, isRiggedMode = false) {
  const hand = evaluate3CardPokerHand(cards);
  if (hand.isMiniRoyal) return { win: true, mult: isRiggedMode ? 30 : isUnfairMode ? 40 : 50, name: 'Mini Royal' };
  if (hand.category === 5) return { win: true, mult: isRiggedMode ? 25 : isUnfairMode ? 35 : 40, name: 'Straight Flush' };
  if (hand.category === 4) return { win: true, mult: isRiggedMode ? 20 : 30, name: 'Three of a Kind' };
  if (hand.category === 3) return { win: true, mult: isUnfairMode ? 5 : 6, name: 'Straight' };
  if (hand.category === 2) return { win: true, mult: 3, name: 'Flush' };
  if (hand.category === 1) return { win: true, mult: 1, name: 'Pair' };
  return { win: false, mult: 0, name: hand.name };
}

function evaluate3CardSixCardBonus(sixCards, isUnfairMode = false, isRiggedMode = false) {
  const best5 = evaluate7CardPokerHand(sixCards);
  if (best5.category === 9) return { win: true, mult: isRiggedMode ? 500 : 1000, name: 'Royal Flush' };
  if (best5.category === 8) return { win: true, mult: isRiggedMode ? 150 : 200, name: 'Straight Flush' };
  if (best5.category === 7) return { win: true, mult: isRiggedMode ? 40 : 50, name: 'Four of a Kind' };
  if (best5.category === 6) return { win: true, mult: isUnfairMode ? 20 : 25, name: 'Full House' };
  if (best5.category === 5) return { win: true, mult: 15, name: 'Flush' };
  if (best5.category === 4) return { win: true, mult: 10, name: 'Straight' };
  if (best5.category === 3) return { win: true, mult: 7, name: 'Three of a Kind' };
  return { win: false, mult: 0, name: best5.name };
}

// MISSISSIPPI STUD, LET IT RIDE & 3 CARD BONUS EVALUATORS
function evaluateMississippiStudHand(fiveCards, isUnfairMode = false, isRiggedMode = false, isAdvantageMode = false) {
  if (!fiveCards || fiveCards.length < 5) {
    return { win: false, push: false, mult: 0, handName: 'Incomplete', outcomeLabel: 'LOSS' };
  }
  const hand = evaluate7CardPokerHand(fiveCards);
  if (hand.category === 9) {
    const mult = isRiggedMode ? 200 : isUnfairMode ? 300 : 500;
    return { win: true, push: false, mult, handName: 'Royal Flush', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 8) {
    const mult = isRiggedMode ? 80 : 100;
    return { win: true, push: false, mult, handName: 'Straight Flush', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 7) {
    const mult = isRiggedMode ? 35 : 40;
    return { win: true, push: false, mult, handName: 'Four of a Kind', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 6) {
    const mult = isRiggedMode ? 8 : 10;
    return { win: true, push: false, mult, handName: 'Full House', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 5) {
    const mult = isRiggedMode ? 5 : 6;
    return { win: true, push: false, mult, handName: 'Flush', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 4) return { win: true, push: false, mult: 4, handName: 'Straight', outcomeLabel: 'WIN (4:1)' };
  if (hand.category === 3) return { win: true, push: false, mult: 3, handName: 'Three of a Kind', outcomeLabel: 'WIN (3:1)' };
  if (hand.category === 2) {
    const mult = isRiggedMode ? 1.5 : 2;
    return { win: true, push: false, mult, handName: 'Two Pair', outcomeLabel: isRiggedMode ? 'WIN (3:2)' : 'WIN (2:1)' };
  }
  if (hand.category === 1) {
    const pairVal = hand.tie[0] || 0;
    const rankText = pairVal === 14 ? 'Aces' : pairVal === 13 ? 'Kings' : pairVal === 12 ? 'Queens' : pairVal === 11 ? 'Jacks' : `${pairVal}s`;
    if (pairVal >= (isRiggedMode ? 12 : isAdvantageMode ? 10 : 11)) {
      return { win: true, push: false, mult: 1, handName: `Pair of ${rankText}`, outcomeLabel: 'WIN (1:1)' };
    }
    const isPushPair = isRiggedMode ? pairVal >= 9 : isUnfairMode ? pairVal >= 7 : pairVal >= 6;
    if (isPushPair) {
      return { win: false, push: true, mult: 0, handName: `Pair of ${rankText}`, outcomeLabel: 'PUSH' };
    }
    return { win: false, push: false, mult: 0, handName: `Pair of ${rankText}`, outcomeLabel: 'LOSS' };
  }
  return { win: false, push: false, mult: 0, handName: 'High Card', outcomeLabel: 'LOSS' };
}

function evaluateMsThreeCardBonus(comm3Cards, isUnfairMode = false, isRiggedMode = false) {
  if (isRiggedMode) {
    const hand = evaluate3CardPokerHand(comm3Cards);
    if (hand.isMiniRoyal) return { win: true, mult: 35, name: 'Mini Royal' };
    if (hand.category === 5) return { win: true, mult: 25, name: 'Straight Flush' };
    if (hand.category === 4) return { win: true, mult: 20, name: 'Three of a Kind' };
    if (hand.category === 3) return { win: true, mult: 5, name: 'Straight' };
    if (hand.category === 2) return { win: true, mult: 3, name: 'Flush' };
    if (hand.category === 1) return { win: true, mult: 1, name: 'Pair' };
    return { win: false, mult: 0, name: hand.name };
  }
  return evaluate3CardPairPlus(comm3Cards, isUnfairMode && false, false);
}

function evaluateLirThreeCardBonus(cards, isUnfairMode = false, isRiggedMode = false) {
  const hand = evaluate3CardPokerHand(cards);
  if (hand.isMiniRoyal) return { win: true, mult: isRiggedMode ? 30 : isUnfairMode ? 40 : 50, name: 'Mini Royal' };
  if (hand.category === 5) return { win: true, mult: isRiggedMode ? 25 : isUnfairMode ? 30 : 40, name: 'Straight Flush' };
  if (hand.category === 4) return { win: true, mult: isRiggedMode ? 20 : isUnfairMode ? 25 : 30, name: 'Three of a Kind' };
  if (hand.category === 3) return { win: true, mult: isRiggedMode ? 5 : isUnfairMode ? 5 : 6, name: 'Straight' };
  if (hand.category === 2) return { win: true, mult: isRiggedMode ? 2 : isUnfairMode ? 3 : 3, name: 'Flush' };
  if (hand.category === 1) return { win: true, mult: 1, name: 'Pair' };
  return { win: false, mult: 0, name: hand.name };
}

function evaluateLetItRideHand(fiveCards, isUnfairMode = false, isRiggedMode = false, isAdvantageMode = false) {
  if (!fiveCards || fiveCards.length < 5) {
    return { win: false, mult: 0, handName: 'Incomplete', outcomeLabel: 'LOSS' };
  }
  const hand = evaluate7CardPokerHand(fiveCards);
  if (hand.category === 9) {
    const mult = isRiggedMode ? 300 : isUnfairMode ? 500 : 1000;
    return { win: true, mult, handName: 'Royal Flush', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 8) {
    const mult = isRiggedMode ? 100 : 200;
    return { win: true, mult, handName: 'Straight Flush', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 7) {
    const mult = isRiggedMode ? 40 : 50;
    return { win: true, mult, handName: 'Four of a Kind', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 6) {
    const mult = isRiggedMode ? 8 : isUnfairMode ? 10 : 11;
    return { win: true, mult, handName: 'Full House', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 5) {
    const mult = isRiggedMode ? 6 : isUnfairMode ? 7 : 8;
    return { win: true, mult, handName: 'Flush', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 4) {
    const mult = isRiggedMode ? 4 : 5;
    return { win: true, mult, handName: 'Straight', outcomeLabel: `WIN (${mult}:1)` };
  }
  if (hand.category === 3) return { win: true, mult: 3, handName: 'Three of a Kind', outcomeLabel: 'WIN (3:1)' };
  if (hand.category === 2) return { win: true, mult: 2, handName: 'Two Pair', outcomeLabel: 'WIN (2:1)' };
  if (hand.category === 1) {
    const pairVal = hand.tie[0] || 0;
    const rankText = pairVal === 14 ? 'Aces' : pairVal === 13 ? 'Kings' : pairVal === 12 ? 'Queens' : pairVal === 11 ? 'Jacks' : `${pairVal}s`;
    const minVal = isRiggedMode ? 11 : isAdvantageMode ? 8 : 10;
    if (pairVal >= minVal) {
      return { win: true, mult: 1, handName: `Pair of ${rankText}`, outcomeLabel: 'WIN (1:1)' };
    }
    return { win: false, mult: 0, handName: `Pair of ${rankText}`, outcomeLabel: 'LOSS' };
  }
  return { win: false, mult: 0, handName: 'High Card', outcomeLabel: 'LOSS' };
}

// VIDEO POKER PAYTABLES & EVALUATORS (JACKS OR BETTER / DOUBLE DOUBLE BONUS / TRIPLE DOUBLE BONUS / DEUCES WILD)
const VP_RANK_VAL = (r) => {
  if (r === 'A') return 14;
  if (r === 'K') return 13;
  if (r === 'Q') return 12;
  if (r === 'J') return 11;
  return Number(r) || 0;
};

function getVpPaytableRows(isUnfairMode = false, isRiggedMode = false, variant = 'jacks', isAdvantage = false) {
  if (variant === 'deuceswild') {
    const rows = [
      { key: 'naturalRoyalFlush', label: 'Natural Royal Flush', perCoin: 250, fiveCoin: 4000 },
      { key: 'fourDeuces', label: 'Four Deuces', perCoin: isRiggedMode ? 100 : 200, fiveCoin: (isRiggedMode ? 100 : 200) * 5 },
      { key: 'wildRoyalFlush', label: 'Wild Royal Flush', perCoin: isRiggedMode ? 15 : 25, fiveCoin: (isRiggedMode ? 15 : 25) * 5 },
      { key: 'fiveOfKind', label: 'Five of a Kind', perCoin: isRiggedMode ? 10 : isUnfairMode ? 15 : 16, fiveCoin: (isRiggedMode ? 10 : isUnfairMode ? 15 : 16) * 5 },
      { key: 'straightFlush', label: 'Straight Flush', perCoin: isRiggedMode ? 6 : isUnfairMode ? 9 : 10, fiveCoin: (isRiggedMode ? 6 : isUnfairMode ? 9 : 10) * 5 },
      { key: 'fourKind', label: '4 of a Kind', perCoin: 4, fiveCoin: 20 },
      { key: 'fullHouse', label: 'Full House', perCoin: isUnfairMode ? 3 : 4, fiveCoin: (isUnfairMode ? 3 : 4) * 5 },
      { key: 'flush', label: 'Flush', perCoin: isUnfairMode ? 2 : 3, fiveCoin: (isUnfairMode ? 2 : 3) * 5 },
      { key: 'straight', label: 'Straight', perCoin: isRiggedMode ? 1 : 2, fiveCoin: (isRiggedMode ? 1 : 2) * 5 },
      { key: 'threeKind', label: '3 of a Kind', perCoin: isRiggedMode ? 0 : 1, fiveCoin: isRiggedMode ? 0 : 5 },
    ];
    if (isAdvantage) rows.push({ key: 'pushTwoPair', label: 'Natural Two Pair (Push)', perCoin: 1, fiveCoin: 5 });
    return rows;
  }
  if (variant === 'doubledoublebonus' || variant === 'tripledoublebonus') {
    const isTriple = variant === 'tripledoublebonus';
    const fh = isRiggedMode ? 5 : isUnfairMode ? 6 : 9;
    const fl = isRiggedMode ? 4 : isUnfairMode ? 5 : 6;
    const st = isRiggedMode ? 3 : 4;
    const tk = isTriple ? (isRiggedMode ? 1 : 2) : isRiggedMode ? 2 : 3;
    const acesLow = isTriple ? 800 : isRiggedMode ? 250 : 400;
    const lowLow = isTriple ? 400 : isRiggedMode ? 100 : 160;
    const acesLowLabel = isAdvantage ? (isTriple ? '4 Aces + 2–6' : '4 Aces + 2–5') : '4 Aces + 2–4';
    const lowLowLabel = isAdvantage ? (isTriple ? '4 2s–4s + A–6' : '4 2s–4s + A–5') : '4 2s–4s + A–4';
    const rows = [
      { key: 'royalFlush', label: 'Royal Flush', perCoin: 250, fiveCoin: isTriple && isRiggedMode ? 1250 : 4000 },
      { key: 'straightFlush', label: 'Straight Flush', perCoin: 50, fiveCoin: 250 },
      { key: 'fourAcesLow', label: acesLowLabel, perCoin: acesLow, fiveCoin: acesLow * 5 },
      { key: 'fourLowLow', label: lowLowLabel, perCoin: lowLow, fiveCoin: lowLow * 5 },
      { key: 'fourAces', label: '4 Aces', perCoin: 160, fiveCoin: 800 },
      { key: 'fourLow', label: '4 2s–4s', perCoin: 80, fiveCoin: 400 },
      { key: 'fourKind', label: '4 of a Kind (5s–Kings)', perCoin: 50, fiveCoin: 250 },
      { key: 'fullHouse', label: 'Full House', perCoin: fh, fiveCoin: fh * 5 },
      { key: 'flush', label: 'Flush', perCoin: fl, fiveCoin: fl * 5 },
      { key: 'straight', label: 'Straight', perCoin: st, fiveCoin: st * 5 },
      { key: 'threeKind', label: '3 of a Kind', perCoin: tk, fiveCoin: tk * 5 },
      { key: 'twoPair', label: 'Two Pair', perCoin: 1, fiveCoin: 5 },
      { key: 'jacksOrBetter', label: 'Jacks or Better', perCoin: 1, fiveCoin: 5 },
    ];
    if (isAdvantage && !isTriple) rows.push({ key: 'pushPair', label: 'Pair of 9s / 10s (Push)', perCoin: 1, fiveCoin: 5 });
    return rows;
  }
  const fhPerCoin = isRiggedMode ? 6 : isUnfairMode ? 8 : 9;
  const flPerCoin = isRiggedMode ? 5 : isUnfairMode ? 5 : 6;
  const twoPairPerCoin = isRiggedMode ? 1 : 2;
  return [
    { key: 'royalFlush', label: 'Royal Flush', perCoin: 250, fiveCoin: isRiggedMode ? 2000 : 4000 },
    { key: 'straightFlush', label: 'Straight Flush', perCoin: 50, fiveCoin: 250 },
    { key: 'fourKind', label: '4 of a Kind', perCoin: 25, fiveCoin: 125 },
    { key: 'fullHouse', label: 'Full House', perCoin: fhPerCoin, fiveCoin: fhPerCoin * 5 },
    { key: 'flush', label: 'Flush', perCoin: flPerCoin, fiveCoin: flPerCoin * 5 },
    { key: 'straight', label: 'Straight', perCoin: 4, fiveCoin: 20 },
    { key: 'threeKind', label: '3 of a Kind', perCoin: 3, fiveCoin: 15 },
    { key: 'twoPair', label: 'Two Pair', perCoin: twoPairPerCoin, fiveCoin: twoPairPerCoin * 5 },
    { key: 'jacksOrBetter', label: isRiggedMode ? 'Queens or Better' : 'Jacks or Better', perCoin: 1, fiveCoin: 5 },
  ];
}

function getVpPayoutCoins(handKey, coins, isUnfairMode = false, isRiggedMode = false, variant = 'jacks', isAdvantage = false) {
  const c = Math.min(5, Math.max(1, Math.round(Number(coins) || 1)));
  const rows = getVpPaytableRows(isUnfairMode, isRiggedMode, variant, isAdvantage);
  const row = rows.find((r) => r.key === handKey);
  if (!row) return 0;
  if (c === 5 && row.fiveCoin) return row.fiveCoin;
  return row.perCoin * c;
}

function vpQuadTier(quadVal, kickerVal, variant, isRiggedMode, isAdvantage) {
  const isTriple = variant === 'tripledoublebonus';
  const lowMaxKicker = isAdvantage ? (isTriple ? 6 : 5) : 4;
  if (quadVal === 14) {
    const low = kickerVal >= 2 && kickerVal <= lowMaxKicker;
    return low
      ? { key: 'fourAcesLow', name: `4 Aces + ${isAdvantage ? (isTriple ? '2–6' : '2–5') : '2–4'}`, perCoin: isTriple ? 800 : isRiggedMode ? 250 : 400 }
      : { key: 'fourAces', name: '4 Aces', perCoin: 160 };
  }
  if (quadVal >= 2 && quadVal <= 4) {
    const lowKickers = [14, 2, 3, 4, ...(isAdvantage ? (isTriple ? [5, 6] : [5]) : [])];
    const low = lowKickers.includes(kickerVal);
    return low
      ? { key: 'fourLowLow', name: `4 ${quadVal}s + ${isAdvantage ? (isTriple ? 'A–6' : 'A–5') : 'A–4'}`, perCoin: isTriple ? 400 : isRiggedMode ? 100 : 160 }
      : { key: 'fourLow', name: `4 ${quadVal}s`, perCoin: 80 };
  }
  return { key: 'fourKind', name: '4 of a Kind', perCoin: 50 };
}

function evaluateStandardVideoPokerHand(cards, isUnfairMode = false, isRiggedMode = false, opts = {}) {
  const variant = opts.variant || 'jacks';
  const isAdvantage = !!opts.isAdvantage;
  const isBonus = variant === 'doubledoublebonus' || variant === 'tripledoublebonus';
  const isTriple = variant === 'tripledoublebonus';
  if (!cards || cards.length < 5) {
    return { key: 'none', name: 'No Hand', perCoin: 0, winningCardIds: [] };
  }
  const enriched = cards.slice(0, 5).map((c) => ({ ...c, rankVal: VP_RANK_VAL(c.rank) }));
  const sortedVals = enriched.map((c) => c.rankVal).sort((a, b) => b - a);
  const allIds = enriched.map((c) => c.id);
  const isFlush = enriched.every((c) => c.suit === enriched[0].suit);
  const uniqueVals = new Set(sortedVals);
  let isStraight = false;
  let isRoyal = false;
  if (uniqueVals.size === 5) {
    if (sortedVals[0] - sortedVals[4] === 4) {
      isStraight = true;
      if (sortedVals[0] === 14 && sortedVals[4] === 10) isRoyal = true;
    } else if (sortedVals[0] === 14 && sortedVals[1] === 5 && sortedVals[2] === 4 && sortedVals[3] === 3 && sortedVals[4] === 2) {
      isStraight = true;
    }
  }
  const counts = {};
  enriched.forEach((c) => { counts[c.rankVal] = (counts[c.rankVal] || 0) + 1; });
  const freq = Object.entries(counts).map(([v, count]) => ({ val: Number(v), count })).sort((a, b) => b.count - a.count || b.val - a.val);
  const fhPer = isBonus ? (isRiggedMode ? 5 : isUnfairMode ? 6 : 9) : isRiggedMode ? 6 : isUnfairMode ? 8 : 9;
  const flPer = isBonus ? (isRiggedMode ? 4 : isUnfairMode ? 5 : 6) : isRiggedMode ? 5 : isUnfairMode ? 5 : 6;
  const stPer = isBonus && isRiggedMode ? 3 : 4;
  const tkPer = isBonus ? (isTriple ? (isRiggedMode ? 1 : 2) : isRiggedMode ? 2 : 3) : 3;

  if (isFlush && isRoyal) return { key: 'royalFlush', name: 'Royal Flush', perCoin: 250, winningCardIds: allIds };
  if (isFlush && isStraight) return { key: 'straightFlush', name: 'Straight Flush', perCoin: 50, winningCardIds: allIds };
  if (freq[0].count === 4) {
    const quadIds = enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id);
    if (isBonus) {
      const kicker = enriched.find((c) => c.rankVal !== freq[0].val);
      const tier = vpQuadTier(freq[0].val, kicker ? kicker.rankVal : 0, variant, isRiggedMode, isAdvantage);
      return { key: tier.key, name: tier.name, perCoin: tier.perCoin, winningCardIds: quadIds };
    }
    return { key: 'fourKind', name: '4 of a Kind', perCoin: 25, winningCardIds: quadIds };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    return { key: 'fullHouse', name: 'Full House', perCoin: fhPer, winningCardIds: allIds };
  }
  if (isFlush) return { key: 'flush', name: 'Flush', perCoin: flPer, winningCardIds: allIds };
  if (isStraight) return { key: 'straight', name: 'Straight', perCoin: stPer, winningCardIds: allIds };
  if (freq[0].count === 3) {
    return { key: 'threeKind', name: '3 of a Kind', perCoin: tkPer, winningCardIds: enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id) };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const pairVals = new Set([freq[0].val, freq[1].val]);
    return { key: 'twoPair', name: 'Two Pair', perCoin: isBonus ? 1 : isRiggedMode ? 1 : 2, winningCardIds: enriched.filter((c) => pairVals.has(c.rankVal)).map((c) => c.id) };
  }
  if (freq[0].count === 2) {
    const pairIds = enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id);
    if (isBonus && variant === 'doubledoublebonus' && isAdvantage && (freq[0].val === 9 || freq[0].val === 10)) {
      return { key: 'pushPair', name: `Pair of ${freq[0].val}s (Push)`, perCoin: 1, winningCardIds: pairIds };
    }
    const minPairRank = isRiggedMode && !isBonus ? 12 : 11;
    if (freq[0].val >= minPairRank) {
      return { key: 'jacksOrBetter', name: isRiggedMode && !isBonus ? 'Queens or Better' : 'Jacks or Better', perCoin: 1, winningCardIds: pairIds };
    }
    return { key: 'lowPair', name: 'Low Pair', perCoin: 0, winningCardIds: [] };
  }
  return { key: 'highCard', name: 'High Card', perCoin: 0, winningCardIds: [] };
}

function evaluateDeucesWildHand(cards, isUnfairMode = false, isRiggedMode = false, isAdvantage = false) {
  if (!cards || cards.length < 5) return { key: 'none', name: 'No Hand', perCoin: 0, winningCardIds: [] };
  const hand = cards.slice(0, 5);
  const isWild = (c) => !!c && (c.isJoker || c.rank === 'JOKER' || c.rank === '2');
  const wilds = hand.filter(isWild);
  const nat = hand.filter((c) => !isWild(c));
  const allIds = hand.map((c) => c.id);
  const vals = nat.map((c) => VP_RANK_VAL(c.rank));
  const distinctVals = [...new Set(vals)];
  const sameSuit = nat.every((c) => c.suit === nat[0]?.suit);
  const counts = {};
  nat.forEach((c) => { const v = VP_RANK_VAL(c.rank); counts[v] = (counts[v] || 0) + 1; });
  const freq = Object.entries(counts).map(([v, count]) => ({ val: Number(v), count })).sort((a, b) => b.count - a.count || b.val - a.val);
  const maxCount = freq[0]?.count || 0;
  const deuceCount = hand.filter((c) => c.rank === '2').length;
  const P = {
    naturalRoyalFlush: { name: 'Natural Royal Flush', perCoin: 250 },
    fourDeuces: { name: 'Four Deuces', perCoin: isRiggedMode ? 100 : 200 },
    wildRoyalFlush: { name: 'Wild Royal Flush', perCoin: isRiggedMode ? 15 : 25 },
    fiveOfKind: { name: 'Five of a Kind', perCoin: isRiggedMode ? 10 : isUnfairMode ? 15 : 16 },
    straightFlush: { name: 'Straight Flush', perCoin: isRiggedMode ? 6 : isUnfairMode ? 9 : 10 },
    fourKind: { name: '4 of a Kind', perCoin: 4 },
    fullHouse: { name: 'Full House', perCoin: isUnfairMode ? 3 : 4 },
    flush: { name: 'Flush', perCoin: isUnfairMode ? 2 : 3 },
    straight: { name: 'Straight', perCoin: isRiggedMode ? 1 : 2 },
    threeKind: { name: '3 of a Kind', perCoin: isRiggedMode ? 0 : 1 },
  };
  const make = (key, ids) => ({ key, name: P[key].name, perCoin: P[key].perCoin, winningCardIds: ids || allIds });
  const inWindow = (valsArr) => {
    if (new Set(valsArr).size !== valsArr.length) return false;
    for (let lo = 2; lo <= 10; lo++) {
      if (valsArr.every((v) => v >= lo && v <= lo + 4)) return true;
    }
    return valsArr.every((v) => [14, 5, 4, 3, 2].includes(v));
  };

  if (deuceCount === 4) return make('fourDeuces');
  if (wilds.length === 5) return make('fourDeuces');

  if (wilds.length === 0) {
    const std = evaluateStandardVideoPokerHand(hand, isUnfairMode, isRiggedMode);
    if (std.key === 'royalFlush') return make('naturalRoyalFlush');
    if (std.key === 'straightFlush') return make('straightFlush');
    if (std.key === 'fourKind') return make('fourKind', std.winningCardIds);
    if (std.key === 'fullHouse') return make('fullHouse');
    if (std.key === 'flush') return make('flush');
    if (std.key === 'straight') return make('straight');
    if (std.key === 'threeKind') return make('threeKind', std.winningCardIds);
    if (std.key === 'twoPair' && isAdvantage) return { key: 'pushTwoPair', name: 'Natural Two Pair (Push)', perCoin: 1, winningCardIds: std.winningCardIds };
    return { key: 'none', name: std.name, perCoin: 0, winningCardIds: [] };
  }

  if (distinctVals.length === 1 && nat.length + wilds.length === 5) return make('fiveOfKind');
  const royalVals = [10, 11, 12, 13, 14];
  if (sameSuit && distinctVals.every((v) => royalVals.includes(v)) && distinctVals.length === vals.length) return make('wildRoyalFlush');
  if (sameSuit && inWindow(vals)) return make('straightFlush');
  if (maxCount + wilds.length >= 4) {
    const qv = freq[0].val;
    return make('fourKind', [...nat.filter((c) => VP_RANK_VAL(c.rank) === qv).map((c) => c.id), ...wilds.map((c) => c.id)]);
  }
  // Full house: split wilds between two ranks (natural ranks or one fresh rank).
  let isFH = false;
  const rankOptions = [...distinctVals, 99];
  for (const a of rankOptions) {
    for (const b of rankOptions) {
      if (a === b) continue;
      const ca = counts[a] || 0;
      const cb = counts[b] || 0;
      for (let useA = 0; useA <= wilds.length; useA++) {
        if (ca + useA >= 3 && cb + (wilds.length - useA) >= 2) isFH = true;
        if (ca + useA >= 2 && cb + (wilds.length - useA) >= 3) isFH = true;
      }
    }
  }
  if (isFH) return make('fullHouse');
  if (sameSuit) return make('flush');
  if (inWindow(vals)) return make('straight');
  if (maxCount + wilds.length >= 3) {
    const tv = freq[0].val;
    return make('threeKind', [...nat.filter((c) => VP_RANK_VAL(c.rank) === tv).map((c) => c.id), ...wilds.map((c) => c.id)]);
  }
  return { key: 'none', name: 'No Win', perCoin: 0, winningCardIds: [] };
}

function evaluateVideoPokerHand(cards, isUnfairMode = false, isRiggedMode = false, opts = {}) {
  const variant = opts.variant || 'jacks';
  const isAdvantage = !!opts.isAdvantage;
  if (!cards || cards.length < 5) {
    return { key: 'none', name: 'No Hand', perCoin: 0, winningCardIds: [] };
  }
  if (variant === 'deuceswild') return evaluateDeucesWildHand(cards, isUnfairMode, isRiggedMode, isAdvantage);
  const jIdx = cards.slice(0, 5).findIndex((c) => c && (c.isJoker || c.rank === 'JOKER'));
  if (jIdx === -1) {
    return evaluateStandardVideoPokerHand(cards, isUnfairMode, isRiggedMode, opts);
  }
  if (variant !== 'jacks') {
    // No joker deck in the bonus variants; treat defensively as a plain card.
    return evaluateStandardVideoPokerHand(cards, isUnfairMode, isRiggedMode, opts);
  }
  const jokerCard = cards[jIdx];
  const others = cards.slice(0, 5).filter((_, idx) => idx !== jIdx);
  const existingKeys = new Set(others.map((c) => `${c.rank}-${c.suit}`));
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  let best = /** @type {any} */ (null);
  let bestScore = -1;
  for (const s of suits) {
    for (const r of ranks) {
      if (existingKeys.has(`${r}-${s}`)) continue;
      const subCards = cards.slice(0, 5).map((c, idx) =>
        idx === jIdx ? { rank: r, suit: s, id: jokerCard.id } : c
      );
      const ev = evaluateStandardVideoPokerHand(subCards, isUnfairMode, isRiggedMode, opts);
      const payScore = ev.perCoin * 100 + (ev.key === 'royalFlush' ? 50 : 0);
      if (!best || payScore > bestScore) {
        best = ev;
        bestScore = payScore;
      }
    }
  }
  return best || { key: 'highCard', name: 'High Card', perCoin: 0, winningCardIds: [] };
}

// FACE UP PAI GOW POKER (53-CARD DECK WITH SEMI-WILD JOKER & HOUSE WAY)

export { evaluate7CardPokerHand, evaluate3CardPokerHand, isDealerQualifies3CP, evaluate3CardPairPlus, evaluate3CardSixCardBonus, evaluateMississippiStudHand, evaluateMsThreeCardBonus, evaluateLirThreeCardBonus, evaluateLetItRideHand, getVpPaytableRows, getVpPayoutCoins, evaluateStandardVideoPokerHand, evaluateVideoPokerHand, evaluateDeucesWildHand };
