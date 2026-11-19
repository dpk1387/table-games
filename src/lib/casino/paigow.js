function createPaiGowDeck() {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (const s of suits) {
    for (const r of ranks) {
      deck.push({ rank: r, suit: s, isJoker: false, id: `pg-${s}-${r}-${Math.random()}` });
    }
  }
  deck.push({ rank: 'JOKER', suit: 'j', isJoker: true, id: `pg-joker-${Math.random()}` });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function getPaiGowRankVal(rank) {
  if (rank === 'JOKER' || rank === 'A') return 14;
  if (rank === 'K') return 13;
  if (rank === 'Q') return 12;
  if (rank === 'J') return 11;
  return Number(rank) || 0;
}

function formatPaiGowRankLabel(val) {
  if (val === 14) return 'A';
  if (val === 13) return 'K';
  if (val === 12) return 'Q';
  if (val === 11) return 'J';
  return String(val);
}

// Pai Gow Straight order: A-K-Q-J-10 (14) > A-2-3-4-5 Wheel (13) > K-Q-J-10-9 (12) > ... > 6-5-4-3-2 (5)
function getPaiGowStraightOrder(sortedDescDistinctVals) {
  if (sortedDescDistinctVals.length !== 5) return 0;
  if (
    sortedDescDistinctVals[0] === 14 &&
    sortedDescDistinctVals[1] === 13 &&
    sortedDescDistinctVals[2] === 12 &&
    sortedDescDistinctVals[3] === 11 &&
    sortedDescDistinctVals[4] === 10
  ) {
    return 14;
  }
  if (
    sortedDescDistinctVals[0] === 14 &&
    sortedDescDistinctVals[1] === 5 &&
    sortedDescDistinctVals[2] === 4 &&
    sortedDescDistinctVals[3] === 3 &&
    sortedDescDistinctVals[4] === 2
  ) {
    return 13;
  }
  if (
    sortedDescDistinctVals[0] - sortedDescDistinctVals[4] === 4 &&
    new Set(sortedDescDistinctVals).size === 5
  ) {
    return sortedDescDistinctVals[0] - 1;
  }
  return 0;
}

function scorePaiGowTie(category, tie = []) {
  const t0 = tie[0] || 0;
  const t1 = tie[1] || 0;
  const t2 = tie[2] || 0;
  const t3 = tie[3] || 0;
  const t4 = tie[4] || 0;
  return category * 10000000 + t0 * 65536 + t1 * 4096 + t2 * 256 + t3 * 16 + t4;
}

function evalStandardPaiGow5CardNoWild(vals, suits, allowFiveAces = false) {
  const sorted = [...vals].sort((a, b) => b - a);
  const counts = {};
  sorted.forEach((v) => {
    counts[v] = (counts[v] || 0) + 1;
  });
  const freq = Object.entries(counts)
    .map(([v, count]) => ({ val: Number(v), count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  if (allowFiveAces && freq[0]?.count === 5 && freq[0]?.val === 14) {
    const tie = [14];
    return { category: 10, name: 'Five Aces', tie, score: scorePaiGowTie(10, tie) };
  }

  const allSameSuit = suits.every((s) => s === suits[0] && s !== 'j');
  const uniqueVals = new Set(sorted);
  const straightOrder = uniqueVals.size === 5 ? getPaiGowStraightOrder(sorted) : 0;

  if (allSameSuit && straightOrder > 0) {
    if (straightOrder === 14) {
      return { category: 9, name: 'Royal Flush', tie: [14], score: scorePaiGowTie(9, [14]) };
    }
    return {
      category: 8,
      name: straightOrder === 13 ? 'Straight Flush (Wheel)' : 'Straight Flush',
      tie: [straightOrder],
      score: scorePaiGowTie(8, [straightOrder]),
    };
  }
  if (freq[0].count === 4) {
    const tie = [freq[0].val, freq[1].val];
    return { category: 7, name: `Four ${formatPaiGowRankLabel(freq[0].val)}s`, tie, score: scorePaiGowTie(7, tie) };
  }
  if (freq[0].count === 3 && freq[1]?.count === 2) {
    const tie = [freq[0].val, freq[1].val];
    return { category: 6, name: 'Full House', tie, score: scorePaiGowTie(6, tie) };
  }
  if (allSameSuit) {
    return { category: 5, name: 'Flush', tie: sorted, score: scorePaiGowTie(5, sorted) };
  }
  if (straightOrder > 0) {
    return {
      category: 4,
      name: straightOrder === 13 ? 'Straight (Wheel)' : 'Straight',
      tie: [straightOrder],
      score: scorePaiGowTie(4, [straightOrder]),
    };
  }
  if (freq[0].count === 3) {
    const tie = [freq[0].val, freq[1].val, freq[2].val];
    return { category: 3, name: `Three ${formatPaiGowRankLabel(freq[0].val)}s`, tie, score: scorePaiGowTie(3, tie) };
  }
  if (freq[0].count === 2 && freq[1]?.count === 2) {
    const tie = [freq[0].val, freq[1].val, freq[2].val];
    return { category: 2, name: 'Two Pair', tie, score: scorePaiGowTie(2, tie) };
  }
  if (freq[0].count === 2) {
    const tie = [freq[0].val, freq[1].val, freq[2].val, freq[3].val];
    return { category: 1, name: `Pair of ${formatPaiGowRankLabel(freq[0].val)}s`, tie, score: scorePaiGowTie(1, tie) };
  }
  return {
    category: 0,
    name: `${formatPaiGowRankLabel(sorted[0])}-High`,
    tie: sorted,
    score: scorePaiGowTie(0, sorted),
  };
}

function evaluatePaiGow5CardHand(fiveCards) {
  if (!fiveCards || fiveCards.length !== 5) {
    return { category: 0, name: 'Incomplete', tie: [0], score: 0 };
  }
  const jokerCard = fiveCards.find((c) => c.isJoker || c.rank === 'JOKER');
  if (!jokerCard) {
    return evalStandardPaiGow5CardNoWild(
      fiveCards.map((c) => getPaiGowRankVal(c.rank)),
      fiveCards.map((c) => c.suit),
      false
    );
  }

  const nonJokers = fiveCards.filter((c) => c !== jokerCard);
  const njVals = nonJokers.map((c) => getPaiGowRankVal(c.rank));
  const njSuits = nonJokers.map((c) => c.suit);

  // Option A: Semi-wild Joker strictly as Ace (can make Five Aces, Quads Aces, Full House, etc.)
  let best = evalStandardPaiGow5CardNoWild([...njVals, 14], [...njSuits, 'j'], true);

  // Option B: Semi-wild Joker completing Straight, Flush, Straight Flush, or Royal Flush
  const sameSuitNonJokers = njSuits.every((s) => s === njSuits[0]);
  const njUnique = new Set(njVals);

  if (njUnique.size === 4) {
    // Try completing a Straight (and Straight Flush if sameSuitNonJokers)
    const windows = [
      [14, 13, 12, 11, 10],
      [14, 5, 4, 3, 2],
      [13, 12, 11, 10, 9],
      [12, 11, 10, 9, 8],
      [11, 10, 9, 8, 7],
      [10, 9, 8, 7, 6],
      [9, 8, 7, 6, 5],
      [8, 7, 6, 5, 4],
      [7, 6, 5, 4, 3],
      [6, 5, 4, 3, 2],
    ];
    for (const w of windows) {
      const missing = w.filter((x) => !njUnique.has(x));
      if (missing.length === 1) {
        const candSuit = sameSuitNonJokers ? njSuits[0] : 'j';
        const cand = evalStandardPaiGow5CardNoWild([...njVals, missing[0]], [...njSuits, candSuit], false);
        if (cand.score > best.score) best = cand;
        break;
      }
    }
  }

  // Try completing a Flush (highest missing rank of that suit)
  if (sameSuitNonJokers) {
    for (let rVal = 14; rVal >= 2; rVal--) {
      if (!njUnique.has(rVal)) {
        const cand = evalStandardPaiGow5CardNoWild([...njVals, rVal], [...njSuits, njSuits[0]], false);
        if (cand.score > best.score) best = cand;
        break;
      }
    }
  }

  return best;
}

function evaluatePaiGow2CardHand(twoCards) {
  if (!twoCards || twoCards.length !== 2) {
    return { category: 0, name: 'Incomplete', tie: [0, 0], score: 0 };
  }
  const vals = twoCards.map((c) => getPaiGowRankVal(c.rank)).sort((a, b) => b - a);
  if (vals[0] === vals[1]) {
    const tie = [vals[0], vals[0]];
    return {
      category: 1,
      name: `Pair of ${formatPaiGowRankLabel(vals[0])}s`,
      tie,
      score: scorePaiGowTie(1, tie),
    };
  }
  return {
    category: 0,
    name: `${formatPaiGowRankLabel(vals[0])}-${formatPaiGowRankLabel(vals[1])} High`,
    tie: vals,
    score: scorePaiGowTie(0, vals),
  };
}

function isValidPaiGowSplit(high5, low2) {
  if (!high5 || !low2 || high5.length !== 5 || low2.length !== 2) return false;
  return evaluatePaiGow5CardHand(high5).score >= evaluatePaiGow2CardHand(low2).score;
}

function getAllPaiGowSplits(sevenCards) {
  const splits = [];
  const n = sevenCards.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const lowCards = [sevenCards[i], sevenCards[j]];
      const highCards = sevenCards.filter((_, idx) => idx !== i && idx !== j);
      splits.push({ highCards, lowCards });
    }
  }
  return splits;
}

function evaluatePaiGow7CardBest5(sevenCards) {
  const splits = getAllPaiGowSplits(sevenCards);
  let best = /** @type {any} */ (null);
  for (const sp of splits) {
    const ev = evaluatePaiGow5CardHand(sp.highCards);
    if (!best || ev.score > best.score) best = ev;
  }
  return best || { category: 0, name: 'High Card', tie: [0], score: 0 };
}

function evaluatePaiGowAceHighSideBet(dealer7, player7, isUnfairMode = false, isRiggedMode = false) {
  if (!dealer7 || dealer7.length < 5 || !player7 || player7.length < 5) {
    return { win: false, mult: 0, name: null };
  }
  const dBest = evaluatePaiGow7CardBest5(dealer7);
  if (dBest.category !== 0 || dBest.tie[0] !== 14) {
    return { win: false, mult: 0, name: null };
  }
  const pBest = evaluatePaiGow7CardBest5(player7);
  if (pBest.category === 0 && pBest.tie[0] === 14) {
    const bothMult = isUnfairMode ? 30 : 40;
    return { win: true, mult: bothMult, name: `Player & Dealer Ace-High (${bothMult}:1)` };
  }
  const dealerNoFace = dealer7.every((c) => !['J', 'Q', 'K'].includes(c.rank));
  if (dealerNoFace) {
    const noFaceMult = isRiggedMode ? 10 : 15;
    return { win: true, mult: noFaceMult, name: `Dealer Ace-High No Face (${noFaceMult}:1)` };
  }
  const anyMult = isRiggedMode ? 3 : 5;
  return { win: true, mult: anyMult, name: `Dealer Ace-High (${anyMult}:1)` };
}

function evaluatePaiGow7CardFortuneBonus(sevenCards, isUnfairMode = false, isRiggedMode = false) {
  if (!sevenCards || sevenCards.length !== 7) {
    return { win: false, mult: 0, name: null };
  }
  const joker = sevenCards.find((c) => c.isJoker || c.rank === 'JOKER');
  const nonJokers = sevenCards.filter((c) => c !== joker);
  const allNonJokersSameSuit = nonJokers.every((c) => c.suit === nonJokers[0].suit);

  const is7CardWindow = (vals, expectedCount) => {
    const uniq = new Set(vals);
    if (uniq.size !== expectedCount) return false;
    const windows7 = [
      [14, 13, 12, 11, 10, 9, 8],
      [13, 12, 11, 10, 9, 8, 7],
      [12, 11, 10, 9, 8, 7, 6],
      [11, 10, 9, 8, 7, 6, 5],
      [10, 9, 8, 7, 6, 5, 4],
      [9, 8, 7, 6, 5, 4, 3],
      [8, 7, 6, 5, 4, 3, 2],
      [14, 7, 6, 5, 4, 3, 2],
    ];
    return windows7.some((w) => vals.every((v) => w.includes(v)));
  };

  if (!joker && allNonJokersSameSuit) {
    const vals7 = nonJokers.map((c) => getPaiGowRankVal(c.rank));
    if (is7CardWindow(vals7, 7)) {
      const sf7NoJokerMult = isRiggedMode ? 2500 : isUnfairMode ? 4000 : 5000;
      return {
        win: true,
        mult: sf7NoJokerMult,
        name: `7-Card Straight Flush No Joker (${sf7NoJokerMult}:1)`,
      };
    }
  }

  const splits = getAllPaiGowSplits(sevenCards);
  const royalMatchMult = isRiggedMode ? 1500 : 2000;
  for (const sp of splits) {
    const ev5 = evaluatePaiGow5CardHand(sp.highCards);
    if (ev5.category === 9 && sp.lowCards.length === 2) {
      const [l0, l1] = sp.lowCards;
      if (!l0.isJoker && !l1.isJoker && l0.suit === l1.suit) {
        const rPair = [l0.rank, l1.rank].sort().join(',');
        if (rPair === 'K,Q') {
          return { win: true, mult: royalMatchMult, name: `Royal Flush + Royal Match (${royalMatchMult}:1)` };
        }
      }
    }
  }

  if (joker && allNonJokersSameSuit) {
    const vals6 = nonJokers.map((c) => getPaiGowRankVal(c.rank));
    if (is7CardWindow(vals6, 6)) {
      const sf7JokerMult = isRiggedMode ? 800 : 1000;
      return { win: true, mult: sf7JokerMult, name: `7-Card Straight Flush With Joker (${sf7JokerMult}:1)` };
    }
  }

  // Note: Three of a Kind (3:1) pays MORE than Straight (2:1), so scan all 21 5-card subsets for highest payout
  let bestPayout = /** @type {{ win: boolean, mult: number, name: string | null }} */ ({
    win: false,
    mult: 0,
    name: null,
  });
  const consider = (mult, name) => {
    if (mult > bestPayout.mult) {
      bestPayout = { win: true, mult, name };
    }
  };

  const fiveAcesMult = isRiggedMode ? 300 : 400;
  const rfMult = isRiggedMode ? 100 : 150;
  const flushMult = isRiggedMode ? 3 : 4;

  for (const sp of splits) {
    const ev5 = evaluatePaiGow5CardHand(sp.highCards);
    if (ev5.category === 10) consider(fiveAcesMult, `Five Aces (${fiveAcesMult}:1)`);
    else if (ev5.category === 9) consider(rfMult, `Royal Flush (${rfMult}:1)`);
    else if (ev5.category === 8) consider(50, 'Straight Flush (50:1)');
    else if (ev5.category === 7) consider(25, 'Four of a Kind (25:1)');
    else if (ev5.category === 6) consider(5, 'Full House (5:1)');
    else if (ev5.category === 5) consider(flushMult, `Flush (${flushMult}:1)`);
    else if (ev5.category === 3) consider(3, 'Three of a Kind (3:1)');
    else if (ev5.category === 4) consider(2, 'Straight (2:1)');
  }

  return bestPayout;
}

function computePaiGowHouseWay(sevenCards, isUnfairMode = false, isRiggedMode = false) {
  if (!sevenCards || sevenCards.length !== 7) {
    return { highCards: sevenCards.slice(0, 5), lowCards: sevenCards.slice(5, 7), isAceHighAutoPush: false, autoPushRank: 0 };
  }

  const best5Overall = evaluatePaiGow7CardBest5(sevenCards);
  // Strictly Ace-High in fair mode; King-High also pushes in unfair mode; Queen-High also pushes in rigged mode
  const isAceHighAutoPush =
    best5Overall.category === 0 &&
    (best5Overall.tie[0] === 14 || (isUnfairMode && best5Overall.tie[0] === 13) || (isRiggedMode && best5Overall.tie[0] === 12));
  const autoPushRank = isAceHighAutoPush ? best5Overall.tie[0] : 0;

  const splits = getAllPaiGowSplits(sevenCards);
  const validSplits = splits
    .map((sp) => ({
      ...sp,
      hEval: evaluatePaiGow5CardHand(sp.highCards),
      lEval: evaluatePaiGow2CardHand(sp.lowCards),
    }))
    .filter((sp) => sp.hEval.score >= sp.lEval.score);

  const pickFallback = () => {
    const sorted = [...validSplits].sort((a, b) => b.lEval.score - a.lEval.score || b.hEval.score - a.hEval.score);
    const chosen = sorted[0] || splits[0];
    return { highCards: chosen.highCards, lowCards: chosen.lowCards, isAceHighAutoPush, autoPushRank };
  };

  const ensureValid = (highCards, lowCards) => {
    if (isValidPaiGowSplit(highCards, lowCards)) {
      return { highCards, lowCards, isAceHighAutoPush, autoPushRank };
    }
    return pickFallback();
  };

  // Group cards by rank value (Joker acts as Ace = 14 for non-S/F/SF counting)
  const enriched = sevenCards.map((card, idx) => ({
    card,
    idx,
    val: getPaiGowRankVal(card.rank),
  }));
  const byValMap = /** @type {Record<number, any[]>} */ ({});
  enriched.forEach((item) => {
    if (!byValMap[item.val]) byValMap[item.val] = [];
    byValMap[item.val].push(item);
  });

  const groups = Object.entries(byValMap)
    .map(([v, items]) => ({ val: Number(v), count: items.length, cards: items.map((x) => x.card) }))
    .sort((a, b) => b.count - a.count || b.val - a.val);

  const pairs = groups.filter((g) => g.count === 2);
  const trips = groups.filter((g) => g.count === 3);
  const quads = groups.filter((g) => g.count === 4);
  const fives = groups.filter((g) => g.count >= 5);
  const singles = groups.filter((g) => g.count === 1).map((g) => ({ val: g.val, card: g.cards[0] })).sort((a, b) => b.val - a.val);

  // Rule 10: Five Aces (4 Aces + Joker)
  if (fives.length > 0 && fives[0].val === 14) {
    const fiveAceCards = fives[0].cards.slice(0, 5);
    const others = sevenCards.filter((c) => !fiveAceCards.includes(c));
    if (others.length === 2 && getPaiGowRankVal(others[0].rank) === 13 && getPaiGowRankVal(others[1].rank) === 13) {
      return ensureValid(fiveAceCards, others);
    }
    const lowCards = fiveAceCards.slice(0, 2);
    const highCards = [...fiveAceCards.slice(2), ...others];
    return ensureValid(highCards, lowCards);
  }

  // Rule 9: Four of a Kind
  if (quads.length > 0) {
    const qGroup = quads[0];
    const qVal = qGroup.val;
    const restCards = sevenCards.filter((c) => !qGroup.cards.includes(c));
    const hasSepPair = pairs.length > 0 || trips.length > 0;
    const sepLowPair = trips.length > 0 ? trips[0].cards.slice(0, 2) : pairs.length > 0 ? pairs[0].cards : null;
    const restSingles = [...singles].sort((a, b) => b.val - a.val);
    const topSingleVal = restSingles[0]?.val || 0;

    const splitQuads = () => {
      const lowCards = qGroup.cards.slice(0, 2);
      const highCards = [...qGroup.cards.slice(2), ...restCards];
      return ensureValid(highCards, lowCards);
    };
    const keepQuads = () => {
      if (sepLowPair) {
        const highCards = [...qGroup.cards, ...restCards.filter((c) => !sepLowPair.includes(c))];
        return ensureValid(highCards, sepLowPair);
      }
      const lowCards = [restSingles[0].card, restSingles[1].card];
      const highCards = [...qGroup.cards, restSingles[2].card];
      return ensureValid(highCards, lowCards);
    };

    if (qVal >= 12) {
      // A, K, Q: Always split into two pair (or keep quads if a higher pair A-A sits outside? A/K/Q says always split)
      return splitQuads();
    }
    if (qVal >= 9) {
      // J, 10, 9: Split unless separate pair or Ace kicker
      if (hasSepPair || topSingleVal === 14) return keepQuads();
      return splitQuads();
    }
    if (qVal >= 6) {
      // 8, 7, 6: Keep together if King or Ace kicker or separate pair
      if (hasSepPair || topSingleVal >= 13) return keepQuads();
      return splitQuads();
    }
    // 5, 4, 3, 2: Always keep Quads in High
    return keepQuads();
  }

  // Rule 6: Two Sets of Trips
  if (trips.length >= 2) {
    const highTrips = trips[0];
    const lowTrips = trips[1];
    const lowCards = highTrips.cards.slice(0, 2);
    const highCards = [...lowTrips.cards, highTrips.cards[2], ...singles.map((s) => s.card)];
    return ensureValid(highCards, lowCards);
  }

  // Rule 8: Full House (Trips + Pair or Trips + 2 Pairs)
  if (trips.length === 1 && pairs.length >= 1) {
    if (pairs.length >= 2) {
      // Exception: Trips + Two Pairs -> keep Full House (Trips + lower pair) in High, higher pair in Low
      const higherPair = pairs[0];
      const lowerPair = pairs[1];
      return ensureValid([...trips[0].cards, ...lowerPair.cards], higherPair.cards);
    }
    // Standard Full House: Always split (Trips in High, Pair in Low)
    const lowCards = pairs[0].cards;
    const highCards = [...trips[0].cards, ...singles.map((s) => s.card)];
    return ensureValid(highCards, lowCards);
  }

  // Check Straight / Flush / Straight Flush / Royal Flush candidates
  const sfSplits = validSplits
    .filter((sp) => [4, 5, 8, 9].includes(sp.hEval.category))
    .sort((a, b) => b.lEval.score - a.lEval.score || b.hEval.score - a.hEval.score);
  const bestSf = sfSplits[0] || null;

  // Rule 5: Three of a Kind (no Full House)
  if (trips.length === 1) {
    if (bestSf && bestSf.lEval.category === 1) {
      return ensureValid(bestSf.highCards, bestSf.lowCards);
    }
    const tGroup = trips[0];
    if (tGroup.val === 14) {
      // Three Aces: Always split (AA + 3 singles in High, A + highest single in Low)
      const lowCards = [tGroup.cards[0], singles[0].card];
      const highCards = [tGroup.cards[1], tGroup.cards[2], singles[1].card, singles[2].card, singles[3].card];
      return ensureValid(highCards, lowCards);
    }
    // KKK - 222: Keep all 3 in High, 2 highest singles in Low
    const lowCards = [singles[0].card, singles[1].card];
    const highCards = [...tGroup.cards, singles[2].card, singles[3].card];
    return ensureValid(highCards, lowCards);
  }

  // Rule 4: Three Pair
  if (pairs.length >= 3) {
    const highestPair = pairs[0];
    const highCards = [...pairs[1].cards, ...pairs[2].cards, singles[0].card];
    return ensureValid(highCards, highestPair.cards);
  }

  // Rule 3: Two Pair (+ Rule 7 S/F/SF interaction)
  if (pairs.length === 2) {
    const p1 = pairs[0];
    const p2 = pairs[1];
    const tier = (v) => (v >= 11 ? 'high' : v >= 7 ? 'med' : 'low');
    const t1 = tier(p1.val);
    const t2 = tier(p2.val);
    const s1Val = singles[0]?.val || 0;

    if (bestSf) {
      const isLowLow = t1 === 'low' && t2 === 'low';
      const isMedLow = t1 === 'med' && t2 === 'low';
      if ((isLowLow || isMedLow) && s1Val < 13) {
        return ensureValid(bestSf.highCards, bestSf.lowCards);
      }
    }

    const keepTwoPairTogether = () => {
      const lowCards = [singles[0].card, singles[1].card];
      const highCards = [...p1.cards, ...p2.cards, singles[2].card];
      return ensureValid(highCards, lowCards);
    };
    const splitTwoPair = () => {
      const lowCards = p2.cards;
      const highCards = [...p1.cards, singles[0].card, singles[1].card, singles[2].card];
      return ensureValid(highCards, lowCards);
    };

    if (s1Val === 14) return keepTwoPairTogether();
    if (t1 === 'high' && t2 === 'high') return splitTwoPair();
    if (t1 === 'med' && t2 === 'low') {
      return s1Val >= 13 ? keepTwoPairTogether() : splitTwoPair();
    }
    if (t1 === 'low' && t2 === 'low') {
      return s1Val >= 12 ? keepTwoPairTogether() : splitTwoPair();
    }
    return splitTwoPair();
  }

  // Rule 2 & Rule 7: One Pair (+ S/F/SF check)
  if (pairs.length === 1) {
    const pGroup = pairs[0];
    const pairLowCards = [singles[0].card, singles[1].card];
    const pairLowEval = evaluatePaiGow2CardHand(pairLowCards);

    if (bestSf && bestSf.lEval.score > pairLowEval.score) {
      return ensureValid(bestSf.highCards, bestSf.lowCards);
    }
    const pairHighCards = [...pGroup.cards, singles[2].card, singles[3].card, singles[4].card];
    return ensureValid(pairHighCards, pairLowCards);
  }

  // Rule 7 (No Pair with S/F/SF)
  if (bestSf) {
    return ensureValid(bestSf.highCards, bestSf.lowCards);
  }

  // Rule 1: No Pair (High Card)
  const lowCards = [singles[1].card, singles[2].card];
  const highCards = [singles[0].card, singles[3].card, singles[4].card, singles[5].card, singles[6].card];
  return ensureValid(highCards, lowCards);
}

// BLACKJACK CARD VALUE & TOTALS

export { createPaiGowDeck, getPaiGowRankVal, formatPaiGowRankLabel, getPaiGowStraightOrder, scorePaiGowTie, evalStandardPaiGow5CardNoWild, evaluatePaiGow5CardHand, evaluatePaiGow2CardHand, isValidPaiGowSplit, getAllPaiGowSplits, evaluatePaiGow7CardBest5, evaluatePaiGowAceHighSideBet, evaluatePaiGow7CardFortuneBonus, computePaiGowHouseWay };
