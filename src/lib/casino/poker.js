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

// VIDEO POKER (JACKS OR BETTER / RIGGED QUEENS OR BETTER / ADVANTAGE JOKER WILD) PAYTABLE & EVALUATOR
function getVpPaytableRows(isUnfairMode = false, isRiggedMode = false) {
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

function getVpPayoutCoins(handKey, coins, isUnfairMode = false, isRiggedMode = false) {
  const c = Math.min(5, Math.max(1, Math.round(Number(coins) || 1)));
  const rows = getVpPaytableRows(isUnfairMode, isRiggedMode);
  const row = rows.find((r) => r.key === handKey);
  if (!row) return 0;
  if (handKey === 'royalFlush' && c === 5) return isRiggedMode ? 2000 : 4000;
  return row.perCoin * c;
}

function evaluateStandardVideoPokerHand(cards, isUnfairMode = false, isRiggedMode = false) {
  if (!cards || cards.length < 5) {
    return { key: 'none', name: 'No Hand', perCoin: 0, winningCardIds: [] };
  }
  const getRankVal = (r) => {
    if (r === 'A') return 14;
    if (r === 'K') return 13;
    if (r === 'Q') return 12;
    if (r === 'J') return 11;
    return Number(r) || 0;
  };
  const enriched = cards.slice(0, 5).map((c) => ({
    ...c,
    rankVal: getRankVal(c.rank),
  }));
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
    } else if (
      sortedVals[0] === 14 &&
      sortedVals[1] === 5 &&
      sortedVals[2] === 4 &&
      sortedVals[3] === 3 &&
      sortedVals[4] === 2
    ) {
      isStraight = true;
    }
  }

  const counts = {};
  enriched.forEach((c) => {
    counts[c.rankVal] = (counts[c.rankVal] || 0) + 1;
  });
  const freq = Object.entries(counts)
    .map(([v, count]) => ({ val: Number(v), count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  if (isFlush && isRoyal) {
    return { key: 'royalFlush', name: 'Royal Flush', perCoin: 250, winningCardIds: allIds };
  }
  if (isFlush && isStraight) {
    return { key: 'straightFlush', name: 'Straight Flush', perCoin: 50, winningCardIds: allIds };
  }
  if (freq[0].count === 4) {
    return {
      key: 'fourKind',
      name: '4 of a Kind',
      perCoin: 25,
      winningCardIds: enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id),
    };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    return { key: 'fullHouse', name: 'Full House', perCoin: isRiggedMode ? 6 : isUnfairMode ? 8 : 9, winningCardIds: allIds };
  }
  if (isFlush) {
    return { key: 'flush', name: 'Flush', perCoin: isRiggedMode ? 5 : isUnfairMode ? 5 : 6, winningCardIds: allIds };
  }
  if (isStraight) {
    return { key: 'straight', name: 'Straight', perCoin: 4, winningCardIds: allIds };
  }
  if (freq[0].count === 3) {
    return {
      key: 'threeKind',
      name: '3 of a Kind',
      perCoin: 3,
      winningCardIds: enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id),
    };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const pairVals = new Set([freq[0].val, freq[1].val]);
    return {
      key: 'twoPair',
      name: 'Two Pair',
      perCoin: isRiggedMode ? 1 : 2,
      winningCardIds: enriched.filter((c) => pairVals.has(c.rankVal)).map((c) => c.id),
    };
  }
  if (freq[0].count === 2) {
    const minPairRank = isRiggedMode ? 12 : 11;
    if (freq[0].val >= minPairRank) {
      return {
        key: 'jacksOrBetter',
        name: isRiggedMode ? 'Queens or Better' : 'Jacks or Better',
        perCoin: 1,
        winningCardIds: enriched.filter((c) => c.rankVal === freq[0].val).map((c) => c.id),
      };
    }
    return { key: 'lowPair', name: isRiggedMode ? 'Low Pair (2-J)' : 'Low Pair (2-10)', perCoin: 0, winningCardIds: [] };
  }
  return { key: 'highCard', name: 'High Card', perCoin: 0, winningCardIds: [] };
}

function evaluateVideoPokerHand(cards, isUnfairMode = false, isRiggedMode = false) {
  if (!cards || cards.length < 5) {
    return { key: 'none', name: 'No Hand', perCoin: 0, winningCardIds: [] };
  }
  const jIdx = cards.slice(0, 5).findIndex((c) => c && (c.isJoker || c.rank === 'JOKER'));
  if (jIdx === -1) {
    return evaluateStandardVideoPokerHand(cards, isUnfairMode, isRiggedMode);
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
      const ev = evaluateStandardVideoPokerHand(subCards, isUnfairMode, isRiggedMode);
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

export { evaluate7CardPokerHand, evaluate3CardPokerHand, isDealerQualifies3CP, evaluate3CardPairPlus, evaluate3CardSixCardBonus, evaluateMississippiStudHand, evaluateMsThreeCardBonus, evaluateLirThreeCardBonus, evaluateLetItRideHand, getVpPaytableRows, getVpPayoutCoins, evaluateStandardVideoPokerHand, evaluateVideoPokerHand };
