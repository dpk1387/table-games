// DJ Wild Poker: single 52-card deck plus a joker. Twos and the joker are wild.
// Ranking: High Card < Pair < Two Pair < Three of a Kind < Straight < Flush
// < Full House < Four of a Kind < Straight Flush < Five of a Kind < Royal Flush
// < Five Wilds. The dealer always qualifies.

export const DJ = {
  HIGH: 0,
  PAIR: 1,
  TWO_PAIR: 2,
  TRIPS: 3,
  STRAIGHT: 4,
  FLUSH: 5,
  FULL_HOUSE: 6,
  QUADS: 7,
  STRAIGHT_FLUSH: 8,
  FIVE_KIND: 9,
  ROYAL: 10,
  FIVE_WILDS: 11,
};

export const DJ_HAND_NAMES = [
  'High Card',
  'Pair',
  'Two Pair',
  'Three of a Kind',
  'Straight',
  'Flush',
  'Full House',
  'Four of a Kind',
  'Straight Flush',
  'Five of a Kind',
  'Royal Flush',
  'Five Wilds',
];

export const DJ_HAND_ROWS = [
  { category: DJ.FIVE_WILDS, name: 'Five Wilds' },
  { category: DJ.ROYAL, name: 'Royal Flush' },
  { category: DJ.FIVE_KIND, name: 'Five of a Kind' },
  { category: DJ.STRAIGHT_FLUSH, name: 'Straight Flush' },
  { category: DJ.QUADS, name: 'Four of a Kind' },
  { category: DJ.FULL_HOUSE, name: 'Full House' },
  { category: DJ.FLUSH, name: 'Flush' },
  { category: DJ.STRAIGHT, name: 'Straight' },
  { category: DJ.TRIPS, name: 'Three of a Kind' },
  { category: DJ.TWO_PAIR, name: 'Two Pair' },
  { category: DJ.PAIR, name: 'Pair' },
  { category: DJ.HIGH, name: 'High Card' },
];

const SUITS = ['s', 'h', 'd', 'c'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

const getRankVal = (r) => {
  if (r === 'A') return 14;
  if (r === 'K') return 13;
  if (r === 'Q') return 12;
  if (r === 'J') return 11;
  return Number(r) || 0;
};

export const isDjWildCard = (card) => !!card && (card.isJoker || card.rank === 'JOKER' || card.rank === '2');

// Rigged tables remove the joker; advantage tables add a second one.
export function createDjWildShoe({ includeJoker = true, secondJoker = false } = {}) {
  const deck = [];
  for (const s of SUITS) {
    for (const r of RANKS) deck.push({ rank: r, suit: s, id: `dj-${s}-${r}-${Math.random()}` });
  }
  if (includeJoker) deck.push({ rank: 'JOKER', suit: 'j', isJoker: true, id: `dj-joker-${Math.random()}` });
  if (includeJoker && secondJoker) deck.push({ rank: 'JOKER', suit: 'j', isJoker: true, id: `dj-joker2-${Math.random()}` });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Straight windows as rank sets; the wheel (A-2-3-4-5) plays with a five-high.
const STRAIGHT_WINDOWS = [
  { ranks: [14, 13, 12, 11, 10], high: 14, royal: true },
  { ranks: [13, 12, 11, 10, 9], high: 13 },
  { ranks: [12, 11, 10, 9, 8], high: 12 },
  { ranks: [11, 10, 9, 8, 7], high: 11 },
  { ranks: [10, 9, 8, 7, 6], high: 10 },
  { ranks: [9, 8, 7, 6, 5], high: 9 },
  { ranks: [8, 7, 6, 5, 4], high: 8 },
  { ranks: [7, 6, 5, 4, 3], high: 7 },
  { ranks: [6, 5, 4, 3, 2], high: 6 },
  { ranks: [14, 5, 4, 3, 2], high: 5 },
];

const straightHigh = (vals) => {
  if (new Set(vals).size !== 5) return 0;
  const hit = STRAIGHT_WINDOWS.find((w) => w.ranks.every((r) => vals.includes(r)));
  return hit ? hit.high : 0;
};

const encodeTie = (tie) => tie.reduce((acc, v) => acc * 15 + v, 0);
const scoreOf = (category, tie) => category * 1e9 + encodeTie(tie);

// Best rank-only hand for a set of five rank values (no flush consideration).
function rankOnlyHand(vals) {
  const sorted = [...vals].sort((a, b) => b - a);
  const counts = {};
  sorted.forEach((v) => { counts[v] = (counts[v] || 0) + 1; });
  const freq = Object.entries(counts)
    .map(([v, count]) => ({ val: Number(v), count }))
    .sort((a, b) => b.count - a.count || b.val - a.val);
  const kickers = freq.slice(1).map((f) => f.val);
  const high = straightHigh(sorted);

  if (freq[0].count === 5) return { category: DJ.FIVE_KIND, tie: [freq[0].val] };
  if (freq[0].count === 4) return { category: DJ.QUADS, tie: [freq[0].val, freq[1].val] };
  if (freq[0].count === 3 && freq[1]?.count === 2) return { category: DJ.FULL_HOUSE, tie: [freq[0].val, freq[1].val] };
  if (high) return { category: DJ.STRAIGHT, tie: [high] };
  if (freq[0].count === 3) return { category: DJ.TRIPS, tie: [freq[0].val, ...kickers] };
  if (freq[0].count === 2 && freq[1]?.count === 2) return { category: DJ.TWO_PAIR, tie: [freq[0].val, freq[1].val, freq[2].val] };
  if (freq[0].count === 2) return { category: DJ.PAIR, tie: [freq[0].val, ...kickers] };
  return { category: DJ.HIGH, tie: sorted };
}

// Rank combinations with repetition (order-insensitive) for k wild cards.
function rankCombos(k) {
  const out = [];
  const values = RANKS.map(getRankVal);
  const rec = (start, acc) => {
    if (acc.length === k) { out.push([...acc]); return; }
    for (let i = start; i < values.length; i++) {
      acc.push(values[i]);
      rec(i, acc);
      acc.pop();
    }
  };
  rec(0, []);
  return out;
}

export function evaluateDjWildHand(cards) {
  const empty = { category: DJ.HIGH, name: DJ_HAND_NAMES[DJ.HIGH], score: 0, tie: [], isNatural: false, hasWild: false };
  if (!Array.isArray(cards) || cards.length !== 5) return empty;

  const wilds = cards.filter(isDjWildCard);
  const nonWild = cards.filter((c) => !isDjWildCard(c));
  const hasWild = wilds.length > 0;
  const isNatural = !hasWild;

  let best = { category: DJ.HIGH, tie: [0] };

  if (wilds.length === 5) {
    best = { category: DJ.FIVE_WILDS, tie: [0] };
  } else {
    const baseVals = nonWild.map((c) => getRankVal(c.rank));
    rankCombos(wilds.length).forEach((combo) => {
      const hand = rankOnlyHand([...baseVals, ...combo]);
      if (hand.category > best.category || (hand.category === best.category && encodeTie(hand.tie) > encodeTie(best.tie))) {
        best = hand;
      }
    });

    // Flush family: every card must share one suit, so wilds can only help when
    // all the natural cards already share a suit.
    const suits = new Set(nonWild.map((c) => c.suit));
    if (suits.size <= 1) {
      const used = new Set(baseVals);
      let flushBest = null;
      STRAIGHT_WINDOWS.forEach((window) => {
        if (!baseVals.every((v) => window.ranks.includes(v))) return;
        const category = window.royal ? DJ.ROYAL : DJ.STRAIGHT_FLUSH;
        const tie = [window.high];
        if (!flushBest || category > flushBest.category || (category === flushBest.category && encodeTie(tie) > encodeTie(flushBest.tie))) {
          flushBest = { category, tie };
        }
      });
      if (!flushBest) {
        const spare = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].filter((v) => !used.has(v));
        const filled = [...baseVals, ...spare.slice(0, wilds.length)].sort((a, b) => b - a);
        flushBest = { category: DJ.FLUSH, tie: filled };
      }
      if (flushBest.category > best.category || (flushBest.category === best.category && encodeTie(flushBest.tie) > encodeTie(best.tie))) {
        best = flushBest;
      }
    }
  }

  return {
    category: best.category,
    name: DJ_HAND_NAMES[best.category],
    score: scoreOf(best.category, best.tie),
    tie: best.tie,
    isNatural,
    hasWild,
  };
}

const BLIND_TABLES = {
  fair: {
    [DJ.FIVE_WILDS]: 1000,
    [DJ.ROYAL]: 50,
    [DJ.FIVE_KIND]: 10,
    [DJ.STRAIGHT_FLUSH]: 9,
    [DJ.QUADS]: 4,
    [DJ.FULL_HOUSE]: 3,
    [DJ.FLUSH]: 2,
    [DJ.STRAIGHT]: 1,
  },
  unfair: {
    [DJ.FIVE_WILDS]: 1000,
    [DJ.ROYAL]: 25,
    [DJ.FIVE_KIND]: 8,
    [DJ.STRAIGHT_FLUSH]: 6,
    [DJ.QUADS]: 3,
    [DJ.FULL_HOUSE]: 2,
    [DJ.FLUSH]: 1,
  },
  rigged: {
    [DJ.FIVE_WILDS]: 1000,
    [DJ.ROYAL]: 50,
    [DJ.FIVE_KIND]: 10,
    [DJ.STRAIGHT_FLUSH]: 9,
    [DJ.QUADS]: 4,
  },
};

const blindTableFor = (isUnfair, isRigged) => (isRigged ? BLIND_TABLES.rigged : isUnfair ? BLIND_TABLES.unfair : BLIND_TABLES.fair);

export const getDjWildBlindPaytable = (isUnfair = false, isRigged = false) => blindTableFor(isUnfair, isRigged);

// Blind only resolves when the player wins: returns a multiplier, or 'push'.
export function getDjWildBlindResult(hand, { isUnfair = false, isRigged = false } = {}) {
  if (!hand) return 'push';
  const mult = blindTableFor(isUnfair, isRigged)[hand.category];
  return typeof mult === 'number' ? mult : 'push';
}

const TRIPS_PAYS = {
  [DJ.FIVE_WILDS]: { base: 2000, natural: 0 },
  [DJ.ROYAL]: { base: 90, natural: 1000 },
  [DJ.FIVE_KIND]: { base: 70, natural: 0 },
  [DJ.STRAIGHT_FLUSH]: { base: 25, natural: 200 },
  [DJ.QUADS]: { base: 6, natural: 60 },
  [DJ.FULL_HOUSE]: { base: 5, natural: 30 },
  [DJ.FLUSH]: { base: 4, natural: 25 },
  [DJ.STRAIGHT]: { base: 3, natural: 20 },
  [DJ.TRIPS]: { base: 1, natural: 6 },
};

export const getDjWildTripsPay = (category) => TRIPS_PAYS[category] || null;

export function getDjWildTripsMultiplier(hand) {
  if (!hand) return 0;
  const pay = TRIPS_PAYS[hand.category];
  if (!pay) return 0;
  return hand.isNatural && pay.natural > 0 ? pay.natural : pay.base;
}

const BAD_BEAT_PAYS = {
  [DJ.FIVE_WILDS]: 10000,
  [DJ.ROYAL]: 10000,
  [DJ.FIVE_KIND]: 10000,
  [DJ.STRAIGHT_FLUSH]: 5000,
  [DJ.QUADS]: 500,
  [DJ.FULL_HOUSE]: 400,
  [DJ.FLUSH]: 300,
  [DJ.STRAIGHT]: 100,
  [DJ.TRIPS]: 9,
};

export const DJ_BAD_BEAT_MIN_CATEGORY = DJ.TRIPS;

export const getDjWildBadBeatPay = (category) => BAD_BEAT_PAYS[category] || 0;

export function getDjWildBadBeatMultiplier(loserHand) {
  if (!loserHand || loserHand.category < DJ.TRIPS) return 0;
  return BAD_BEAT_PAYS[loserHand.category] || 0;
}

const labelFor = (mult) => (mult >= 1000 ? `${mult.toLocaleString('en-US')}:1` : `${mult}:1`);

export function evaluateDjWild({
  playerCards,
  dealerCards,
  ante = 0,
  blind = 0,
  play = 0,
  trips = 0,
  badBeat = 0,
  isFold = false,
  isUnfairMode = false,
  isRiggedMode = false,
  format = (v) => String(v),
}) {
  const pHand = evaluateDjWildHand(playerCards);
  const dHand = evaluateDjWildHand(dealerCards);
  const notes = [];

  // Trips pays on the player's own hand regardless of the main result.
  const tripsMult = getDjWildTripsMultiplier(pHand);
  const tripsReturn = tripsMult > 0 ? trips * (tripsMult + 1) : 0;
  if (trips > 0) {
    notes.push(tripsMult > 0 ? `Trips (${pHand.name}${pHand.isNatural ? ' natural' : ''}): +${format(trips * tripsMult)}` : `Trips: -${format(trips)}`);
  }

  // Two-Way Bad Beat needs both hands at three of a kind or better; ties lose.
  let badBeatReturn = 0;
  if (badBeat > 0) {
    const bothQualify = pHand.category >= DJ.TRIPS && dHand.category >= DJ.TRIPS;
    if (!bothQualify) {
      notes.push(`Bad Beat: -${format(badBeat)}`);
    } else if (pHand.score === dHand.score) {
      notes.push(`Bad Beat: -${format(badBeat)} (tie)`);
    } else {
      const loser = pHand.score < dHand.score ? pHand : dHand;
      const bbMult = getDjWildBadBeatMultiplier(loser);
      badBeatReturn = bbMult > 0 ? badBeat * (bbMult + 1) : 0;
      notes.push(bbMult > 0 ? `Bad Beat (${loser.name}): +${format(badBeat * bbMult)}` : `Bad Beat: -${format(badBeat)}`);
    }
  }

  let mainReturns = 0;
  let summaryText = '';

  if (isFold) {
    notes.push(`Folded: Ante -${format(ante)}, Blind -${format(blind)}`);
    summaryText = 'FOLDED';
  } else if (pHand.score > dHand.score) {
    mainReturns += ante * 2 + play * 2;
    const blindResult = getDjWildBlindResult(pHand, { isUnfair: isUnfairMode, isRigged: isRiggedMode });
    if (blindResult === 'push') {
      mainReturns += blind;
      notes.push(`Ante +${format(ante)}`);
      notes.push(`Play +${format(play)}`);
      notes.push('Blind: Push (below a straight)');
    } else {
      mainReturns += blind * (blindResult + 1);
      notes.push(`Ante +${format(ante)}`);
      notes.push(`Play +${format(play)}`);
      notes.push(`Blind (${labelFor(blindResult)}): +${format(blind * blindResult)}`);
    }
    summaryText = 'WIN';
  } else if (pHand.score === dHand.score && !isRiggedMode) {
    mainReturns += ante + blind + play;
    notes.push('Ante, Blind & Play: Push');
    summaryText = 'PUSH';
  } else {
    notes.push(`Ante -${format(ante)}, Blind -${format(blind)}${play > 0 ? `, Play -${format(play)}` : ''}`);
    summaryText = isRiggedMode && pHand.score === dHand.score ? 'LOSS (tie)' : 'LOSS';
  }

  const mainInvested = ante + blind + play;
  const sideInvested = trips + badBeat;
  const returns = Math.round(mainReturns + tripsReturn + badBeatReturn);

  return {
    pHand,
    dHand,
    returns,
    totalInvested: mainInvested + sideInvested,
    mainNet: Math.round(mainReturns - mainInvested),
    sideNet: Math.round(tripsReturn + badBeatReturn - sideInvested),
    netProfit: Math.round(returns - (mainInvested + sideInvested)),
    notes,
    summaryText,
  };
}
