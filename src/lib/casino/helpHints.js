// Help Mode: standard basic-strategy / hold advice. Deliberately plain
// strategy (9/6 Jacks-style, standard blackjack chart) — each hint carries
// a one-line reason so it teaches rather than just answering.

function rankValue(rank) {
  if (rank === 'A') return 11;
  if (['K', 'Q', 'J', '10'].includes(rank)) return 10;
  return Number(rank) || 0;
}

function handInfo(cards) {
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (!c || c.hidden) continue;
    if (c.rank === 'A') { aces++; sum += 11; } else sum += rankValue(c.rank);
  }
  while (sum > 21 && aces > 0) { sum -= 10; aces--; }
  return { total: sum, isSoft: aces > 0 && sum <= 21, pairValue: cards.length === 2 && rankValue(cards[0].rank) === rankValue(cards[1].rank) ? rankValue(cards[0].rank) : null, isPairAces: cards.length === 2 && cards[0].rank === 'A' && cards[1].rank === 'A' };
}

/** Blackjack basic strategy. dealerUp is the dealer's visible card rank. */
export function getBlackjackHint(cards, dealerUp, opts = {}) {
  const canDouble = opts.canDouble !== false;
  const canSplit = opts.canSplit !== false;
  const { total, isSoft, pairValue } = handInfo(cards);
  const d = typeof dealerUp === 'object' ? rankValue(dealerUp.rank) : rankValue(dealerUp);
  const dbl = (reason) => (canDouble ? { action: 'Double', reason } : { action: 'Hit', reason: `${reason} (doubling unavailable, so hit)` });

  if (canSplit && pairValue !== null) {
    if (pairValue === 11) return { action: 'Split', reason: 'Always split Aces — two hands starting at 11 beat one soft 12.' };
    if (pairValue === 8) return { action: 'Split', reason: 'Always split 8s — a hard 16 loses most of the time; two hands starting at 8 win far more often.' };
    if (pairValue === 10) return { action: 'Stand', reason: 'Never split 10s — 20 is the best hand you can make, keep it.' };
    if (pairValue === 5) return dbl(`Never split 5s vs ${d >= 2 && d <= 9 ? '2–9' : 'the dealer'} — treat it as a hard 10 and double.`);
    if (pairValue === 4 && d >= 5 && d <= 6) return { action: 'Split', reason: 'Split 4s only against a 5 or 6, when the dealer busts often.' };
    if (pairValue === 2 || pairValue === 3) {
      if (d >= 2 && d <= 7) return { action: 'Split', reason: `Split ${pairValue}s against ${d} — the dealer is weak here.` };
      return dbl(`Play ${pairValue}s as a hard ${pairValue * 2} against ${d >= 8 ? '8 or better' : 'the dealer'}.`);
    }
    if (pairValue === 6 && d >= 2 && d <= 6) return { action: 'Split', reason: `Split 6s against ${d} — you want a hand started at 6 while the dealer is likely to bust.` };
    if (pairValue === 7 && d >= 2 && d <= 7) return { action: 'Split', reason: `Split 7s against ${d} — starting at 7 beats playing hard 14.` };
    if (pairValue === 9 && !(d === 7 || d === 10 || d === 11)) return { action: 'Split', reason: `Split 9s against ${d} — two shots at 19+ beat a single 18 against most upcards.` };
    return { action: 'Stand', reason: `Keep your ${pairValue * 2} — splitting ${pairValue}s against ${d} gives up too much.` };
  }

  if (isSoft) {
    if (total <= 14) return dbl(`Soft ${total} cannot bust on one card — double against ${d >= 5 && d <= 6 ? '5–6' : 'a weak upcard'}, otherwise hit and improve for free.`);
    if (total === 15 || total === 16) return d >= 4 && d <= 6 ? dbl(`Double soft ${total} against ${d} — the dealer busts often and you can't bust.`) : { action: 'Hit', reason: `Hit soft ${total} against ${d} — one card can only help you.` };
    if (total === 17) return d >= 3 && d <= 6 ? dbl(`Double soft 17 against ${d} — never leave 17 as-is against a weak card.`) : { action: 'Hit', reason: `Hit soft 17 against ${d} — standing on 17 loses to most dealer hands.` };
    if (total === 18) {
      if (d >= 3 && d <= 6) return dbl(`Double soft 18 against ${d} — the best spot to raise.`);
      if (d === 2 || d === 7 || d === 8) return { action: 'Stand', reason: `Soft 18 stands against ${d} — hitting risks turning a likely winner into a loser.` };
      return { action: 'Hit', reason: `Hit soft 18 against ${d} — the dealer makes 19–21 too often to stand.` };
    }
    return { action: 'Stand', reason: `Soft ${total} is made — stand.` };
  }

  if (total <= 8) return { action: 'Hit', reason: `Hard ${total} cannot bust — hit and take a free card.` };
  if (total === 9) return d >= 3 && d <= 6 ? dbl(`Double hard 9 against ${d} — one card makes 19 often and the dealer is weak.`) : { action: 'Hit', reason: `Hit hard 9 against ${d} — you need a bigger hand first.` };
  if (total === 10) return d <= 9 ? dbl(`Double hard 10 against ${d} — a 10-value card makes 20, the strongest one-card improvement.`) : { action: 'Hit', reason: `Hit hard 10 against ${d} — doubling into a 10/Ace upcard loses too often.` };
  if (total === 11) return dbl('Double any hard 11 — every ten-value card makes 21, and no single card busts you.');
  if (total === 12) return d >= 4 && d <= 6 ? { action: 'Stand', reason: `Stand on 12 against ${d} — hit busts 4 times in 13, while the dealer busts often.` } : { action: 'Hit', reason: `Hit hard 12 against ${d} — standing only wins if the dealer busts, and ${d >= 8 ? 'a strong upcard rarely does' : 'the dealer is not weak enough here'}.` };
  if (total <= 16) return d <= 6 ? { action: 'Stand', reason: `Stand on ${total} against ${d} — hitting busts more often than the dealer's weak hand beats you.` } : { action: 'Hit', reason: `Hit hard ${total} against ${d} — bad hand, but standing loses even more often against a strong upcard.` };
  return { action: 'Stand', reason: `Hard ${total} is made — stand.` };
}

// ---------- Video Poker hold advice (Jacks-or-Better hierarchy) ----------

const VP_HIGH = new Set(['J', 'Q', 'K', 'A']);
const VP_RANK_NUM = { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10, J: 11, Q: 12, K: 13, A: 14 };

function vpGroups(cards) {
  const byRank = new Map();
  cards.forEach((c, i) => {
    if (!byRank.has(c.rank)) byRank.set(c.rank, []);
    byRank.get(c.rank).push(i);
  });
  return [...byRank.entries()].map(([rank, idx]) => ({ rank, idx })).sort((a, b) => b.idx.length - a.idx.length);
}

export function getVpHoldHint(cards) {
  if (!cards || cards.length !== 5 || cards.some((c) => c.hidden)) return null;
  const groups = vpGroups(cards);
  const nums = cards.map((c) => VP_RANK_NUM[c.rank]);
  const suitOf = (i) => cards[i].suit;
  const isFlushDraw = (idx) => idx.length >= 3 && idx.every((i) => suitOf(i) === suitOf(idx[0]));
  const bySuit = new Map();
  cards.forEach((c, i) => { if (!bySuit.has(c.suit)) bySuit.set(c.suit, []); bySuit.get(c.suit).push(i); });
  const flushGroups = [...bySuit.values()].filter((g) => g.length >= 3);

  const has = (r) => cards.some((c) => c.rank === r);
  // 4 to a royal flush
  const royalRanks = ['10', 'J', 'Q', 'K', 'A'];
  for (const g of flushGroups) {
    const royalIdx = g.filter((i) => royalRanks.includes(cards[i].rank));
    if (royalIdx.length === 4) return { hold: royalIdx, reason: 'Four to the royal flush — the biggest payout on the paytable is worth chasing.' };
    if (g.length === 4) {
      const sf = g.map((i) => nums[i]).sort((a, b) => a - b);
      const consecutive = sf.every((n, k) => k === 0 || n === sf[k - 1] + 1 || (n === 14 && sf[k - 1] === 5));
      if (consecutive) return { hold: g, reason: 'Four to a straight flush — a made adding card pays 25:1 or better.' };
    }
  }
  if (groups[0].idx.length === 4) return { hold: groups[0].idx, reason: 'Four of a kind is made — hold all four and take the 25:1.' };
  if (groups[0].idx.length === 3 && groups[1] && groups[1].idx.length === 2) return { hold: [0, 1, 2, 3, 4], reason: 'Full house is made — hold everything.' };
  if (groups[0].idx.length === 3) return { hold: groups[0].idx, reason: 'Three of a kind is made — hold the trips and draw for a full house or quads.' };
  const pairs = groups.filter((g) => g.idx.length === 2);
  if (pairs.length === 2) return { hold: [...pairs[0].idx, ...pairs[1].idx], reason: 'Two pair — hold both pairs and draw one card for the full house.' };
  const earlyHighPair = pairs.find((p) => VP_HIGH.has(p.rank));
  if (earlyHighPair) return { hold: earlyHighPair.idx, reason: `Pair of ${earlyHighPair.rank}s already pays — hold the pair and draw.` };
  for (const g of flushGroups) {
    if (g.length === 4) return { hold: g, reason: 'Four to the flush — 9 outs to a flush that pays 5:1.' };
  }
  // 4 to an open-ended straight (4 distinct consecutive ranks)
  const distinct = [...new Set(nums)].sort((a, b) => a - b);
  if (distinct.length === 4) {
    const lowAce = distinct[0] === 14 ? [2, 3, 4, 5, 14] : null;
    const seq = lowAce || distinct;
    const isConsec = seq.every((n, k) => k === 0 || n === seq[k - 1] + 1);
    if (isConsec) {
      const hold = cards.map((c, i) => i).filter((i) => distinct.includes(nums[i]));
      return { hold, reason: 'Open-ended straight draw — 8 outs (4 at each end) to complete the straight.' };
    }
  }
  const highPair = pairs.find((p) => VP_HIGH.has(p.rank));
  if (highPair) return { hold: highPair.idx, reason: `Pair of ${highPair.rank}s already pays — hold the pair and draw.` };
  for (const g of flushGroups) {
    const royalIdx = g.filter((i) => royalRanks.includes(cards[i].rank));
    if (royalIdx.length === 3) return { hold: royalIdx, reason: 'Three to the royal flush — a long-shot draw, but the 250:1 makes it worth it over a low pair.' };
  }
  if (pairs.length === 1) return { hold: pairs[0].idx, reason: `Pair of ${pairs[0].rank}s — the most reliable draw on the machine.` };
  // 4 to an inside straight only if it contains a high card
  if (distinct.length === 4 && distinct.some((n) => n >= 11)) {
    const hold = cards.map((c, i) => i).filter((i) => distinct.includes(nums[i]));
    return { hold, reason: 'Inside straight draw with a high card — 4 outs, upgraded by the high card.' };
  }
  const highIdx = cards.map((c, i) => i).filter((i) => VP_HIGH.has(cards[i].rank));
  if (highIdx.length >= 3) return { hold: highIdx, reason: `Keep your ${highIdx.length} high cards — each is a chance at a Jacks-or-better pair.` };
  if (highIdx.length === 2) {
    const suited = suitOf(highIdx[0]) === suitOf(highIdx[1]);
    return { hold: highIdx, reason: suited ? 'Two suited high cards — a cheap two-card royal/flush chase.' : 'Two high cards — the best rebuilding chance left in this hand.' };
  }
  if (highIdx.length === 1) return { hold: highIdx, reason: 'One high card — hold it and draw four; anything else is a coin flip.' };
  if (flushGroups.length) return { hold: flushGroups[0], reason: 'Three-flush draw — the only draw worth keeping.' };
  return { hold: [], reason: 'Nothing worth keeping — draw all five and hope for a fresh hand.' };
}

// ---------- Casino Hold'em call advice (3 community cards face-up) ----------

export function getCasinoHoldemHint(playerCards, community3) {
  const all = [...(playerCards || []), ...(community3 || [])];
  // Count pairs among the 3 player cards (community only helps straights/flushes)
  const ranks = (playerCards || []).map((c) => c.rank);
  const counts = {};
  ranks.forEach((r) => { counts[r] = (counts[r] || 0) + 1; });
  if (Object.values(counts).some((n) => n >= 2)) {
    return { action: 'Call', reason: 'You already hold a pair — calling 2x is the correct play.' };
  }
  if (ranks.includes('A')) {
    const suited = (playerCards || []).filter((c) => c.suit === playerCards[0].suit).length;
    const nums = [...new Set(all.map((c) => VP_RANK_NUM[c.rank] === 14 ? 14 : VP_RANK_NUM[c.rank]))];
    const spread = Math.max(...nums) - Math.min(...nums);
    if (suited >= 2 || spread <= 5) return { action: 'Call', reason: 'Ace-high with a draw (suited cards or a straight/flush chance) — worth the 2x call.' };
    return { action: 'Call', reason: 'Ace-high wins often enough here that the 2x call is marginal-positive — Ace-high alone qualifies against weak dealer hands sometimes.' };
  }
  if (ranks.includes('K') && (playerCards || []).filter((c) => c.suit === playerCards[0].suit).length >= 2) {
    return { action: 'Call', reason: 'King-high suited — the flush draw plus high-card equity makes the call correct.' };
  }
  return { action: 'Fold', reason: 'No pair and no Ace — you need pair-of-4s-or-better territory to win, and the draw odds do not justify 2x.' };
}

// ---------- Poker / Red Dog decision advice ----------

const rv = (rank) => VP_RANK_NUM[rank] || 0;

function rankCounts(cards) {
  const counts = {};
  for (const c of cards) counts[c.rank] = (counts[c.rank] || 0) + 1;
  return counts;
}
function hasPair(cards) { return Object.values(rankCounts(cards)).some((n) => n >= 2); }
function sortedNums(cards) { return cards.map((c) => rv(c.rank)).sort((a, b) => a - b); }
function isFlushDraw(cards, n = 4) {
  const bySuit = {};
  for (const c of cards) bySuit[c.suit] = (bySuit[c.suit] || 0) + 1;
  return Math.max(...Object.values(bySuit)) >= n;
}

/** Red Dog after the two cards are dealt. spread = cards between the two ranks. */
export function getRedDogHint(cards, opts = {}) {
  if (!cards || cards.length !== 2 || cards.some((c) => c.hidden)) return null;
  const [a, b] = cards;
  if (a.rank === b.rank) return { action: 'Pair pays 11:1 — no decision', reason: 'A pair draws a third card: match it for 11:1, anything else pushes.' };
  const lo = Math.min(rv(a.rank), rv(b.rank));
  const hi = Math.max(rv(a.rank), rv(b.rank));
  const spread = hi - lo - 1;
  if (spread === 0) return { action: 'Consecutive — push', reason: 'Back-to-back ranks can never win; the hand pushes automatically.' };
  const maxRaise = opts.maxRaise ?? 1;
  if (spread <= 2) return { action: `Raise the max (${maxRaise}x)`, reason: `Only ${spread} card${spread === 1 ? '' : 's'} between — you win on almost every third card, and they pay 4:1–5:1.` };
  if (spread <= 4) return { action: `Raise ${maxRaise === 2 ? '1x–2x' : '1x'}`, reason: `${spread} cards between still win more often than they lose — a full raise earns the most.` };
  if (spread <= 6) return { action: 'Raise 1x (or stand if cautious)', reason: `${spread} cards between is roughly a coin flip plus the payout — a small raise is right, a big one is not.` };
  return { action: 'Stand (call)', reason: `${spread} cards between wins less than half the time and only pays 1:1 — even money is not worth doubling into.` };
}

/** Three Card Poker: play Queen-6 or better. */
export function getThreeCardHint(cards) {
  if (!cards || cards.length !== 3 || cards.some((c) => c.hidden)) return null;
  const nums = sortedNums(cards);
  if (hasPair(cards)) return { action: 'Play', reason: 'A pair already beats the Queen-high qualification line on its own.' };
  const suited = cards.every((c) => c.suit === cards[0].suit);
  const straight = (nums[2] - nums[0] === 2 && new Set(nums).size === 3) || (nums[0] === 2 && nums[1] === 3 && nums[2] === 14);
  if (straight || (suited && nums[2] >= 12)) return { action: 'Play', reason: 'Queen-high-or-better territory — straight and flush outs make this a clear play.' };
  const [hi, mid] = [nums[2], nums[1]];
  if (hi === 14 || (hi === 13 && mid >= 3) || (hi === 12 && mid >= 6)) {
    return { action: 'Play', reason: 'Queen-6 or better is the classic play line — you win or push often enough to cover the ante.' };
  }
  return { action: 'Fold', reason: 'Below Queen-6 you lose the ante more than the salary of wins pays back — fold and keep the bonus bet honest.' };
}

/** Caribbean Stud: raise with a pair or Ace-King high. */
export function getCaribbeanStudHint(cards) {
  if (!cards || cards.length !== 5 || cards.some((c) => c.hidden)) return null;
  const nums = sortedNums(cards);
  const counts = rankCounts(cards);
  const topPair = Object.entries(counts).find(([, n]) => n >= 2);
  if (topPair) return { action: `Raise ${topPair[1] >= 3 ? '3x' : '2x'}`, reason: `Pair of ${topPair[0]}s is already made — raising builds the pot you are favourite in.` };
  const suited = cards.every((c) => c.suit === cards[0].suit);
  if (nums[4] === 14 && nums[3] === 13) return { action: 'Raise 2x', reason: 'Ace-King high — you need a Jack or better to qualify, and A-K wins most non-qualifying hands.' };
  if (suited && nums[4] === 14) return { action: 'Raise 1x', reason: 'Ace-high suited — flush outs plus Ace equity justify a small raise.' };
  return { action: 'Fold', reason: 'No pair and no Ace-King — the dealer qualifies too often, and a 2x raise just doubles the loss.' };
}

/** Casino War: surrender low cards, war with anything decent. */
export function getCasinoWarHint(playerCard, dealerCard) {
  if (!playerCard || !dealerCard || playerCard.hidden || dealerCard.hidden) return null;
  const p = rv(playerCard.rank);
  if (p <= 6) return { action: 'Surrender', reason: `${playerCard.rank} loses to most of the deck — surrendering caps the loss at half instead of risking a full war.` };
  if (p <= 9) return { action: 'Go to war', reason: `${playerCard.rank} beats the bottom half of the deck — the tie re-deal is worth more than giving up half.` };
  return { action: 'Go to war', reason: `${playerCard.rank} is a strong war card — fight for the tie and the win.` };
}

/** Ultimate Texas Hold 'Em: preflop and postflop heuristics. */
export function getUthHint(playerCards, communityCards, stage) {
  const board = (communityCards || []).filter((c) => c && !c.hidden);
  const seen = [...(playerCards || []), ...board];
  if (!playerCards || playerCards.length !== 2 || playerCards.some((c) => c.hidden)) return null;
  const nums = sortedNums(playerCards);
  const suited = playerCards[0].suit === playerCards[1].suit;
  const pair = playerCards[0].rank === playerCards[1].rank;
  if (!stage || stage === 'preflop' || board.length === 0) {
    if (pair && nums[0] >= 8) return { action: 'Play 2x', reason: `Pocket ${playerCards[0].rank}s — strong enough to bet the full 2x before the flop.` };
    if (pair) return { action: 'Play 1x', reason: `Pocket ${playerCards[0].rank}s — a made pair on the flop wins often; 1x now, more later if it holds.` };
    if (nums[1] === 14 || (nums[1] === 13 && nums[0] >= 10) || (suited && nums[1] >= 12)) {
      return { action: 'Play 1x', reason: 'Big cards (Ace / King with a kicker / suited face cards) — enough equity to play for 1x.' };
    }
    if (nums[1] === 12 && nums[0] >= 10) return { action: 'Play 1x (borderline)', reason: 'Queen-high with a 10 kicker is the weakest playable hand — 1x only.' };
    return { action: 'Check', reason: 'Weak starting hand — check the flop for free instead of committing antes behind.' };
  }
  if (hasPair(seen)) return { action: 'Bet 2x', reason: 'You hold a pair — pair hands win the majority of the time here, so bet the full 2x.' };
  if (board.length >= 3) {
    const set = new Set(seen.map((c) => rv(c.rank)));
    if (set.has(14)) set.add(1);
    let straightDraw = false;
    for (let lo = 2; lo <= 10 && !straightDraw; lo++) {
      let n = 0;
      for (let k = lo; k < lo + 4; k++) if (set.has(k)) n++;
      if (n === 4) straightDraw = true;
    }
    if ((isFlushDraw(seen, 4) || straightDraw) && nums[1] >= 12) {
      return { action: 'Bet 1x', reason: 'A four-card straight/flush draw with a face card — worth 1x, not the full bet.' };
    }
  }
  return { action: 'Check', reason: 'Nothing made yet — checking is free, and you can still bet later streets if the hand improves.' };
}

/** Crazy 4 Poker: Queen-high+ plays 1x, pairs and made hands raise. */
export function getCrazy4Hint(cards) {
  if (!cards || cards.length !== 4 || cards.some((c) => c.hidden)) return null;
  const nums = sortedNums(cards);
  const counts = rankCounts(cards);
  const sizes = Object.values(counts).sort((a, b) => b - a);
  if (sizes[0] >= 3) return { action: 'Raise 3x', reason: 'Trips or better is made — raise the full 3x and let the Super Bonus chase quads.' };
  if (sizes[0] === 2 && sizes[1] === 2) return { action: 'Raise 2x', reason: 'Two pair is a strong four-card hand — 2x is the right build.' };
  if (sizes[0] === 2) {
    const pairRank = Object.entries(counts).find(([, n]) => n === 2)[0];
    return { action: pairRank === 'A' ? 'Raise 2x' : 'Raise 1x', reason: `Pair of ${pairRank}s in four cards — ${rv(pairRank) === 14 ? 'an Ace pair raises bigger' : 'a small raise keeps the pot honest'}.` };
  }
  const suited = cards.every((c) => c.suit === cards[0].suit);
  const straight = new Set(nums).size === 4 && (nums[3] - nums[0] === 3 || nums.join() === '2,3,4,14');
  if (straight) return { action: 'Raise 1x', reason: 'Four-card straight is already a made hand — play it for 1x.' };
  if (suited && nums[3] >= 12) return { action: 'Raise 1x', reason: 'Queen-high or better suited — the flush draw plus high cards justify 1x.' };
  if (nums[3] >= 12) return { action: 'Raise 1x', reason: 'Queen-high or better — the standard play line for Crazy 4.' };
  if (nums[3] === 11 && nums[2] >= 9) return { action: 'Raise 1x (borderline)', reason: 'Jack-high with a 9 kicker is the borderline play — 1x only.' };
  return { action: 'Fold', reason: 'Jack-high or worse with no draw — folding saves the raise; the 5-card bonus still pays if the fifth card is kind.' };
}

/** DJ Wild Poker: pairs play, wild 2s count everywhere. */
export function getDjWildHint(cards) {
  if (!cards || cards.length !== 5 || cards.some((c) => c.hidden)) return null;
  const wilds = cards.filter((c) => c.rank === '2').length;
  const natural = cards.filter((c) => c.rank !== '2');
  const counts = rankCounts(natural);
  const sizes = Object.values(counts).sort((a, b) => b - a);
  const made = (sizes[0] || 0) + wilds;
  if (made >= 4) return { action: 'Raise 3x', reason: 'Four of a kind or better (2s are wild) — bet the full 3x.' };
  if (made === 3) return { action: 'Raise 2x', reason: 'Three of a kind with wild help — a strong made hand, raise 2x.' };
  if (made === 2) return { action: 'Raise 1x', reason: 'A pair (counting wild 2s) — the minimum playing hand, raise 1x.' };
  const nums = sortedNums(natural);
  if (nums.includes(14) && (natural.every((c) => c.suit === natural[0].suit) || nums.includes(13))) {
    return { action: 'Raise 1x', reason: 'Ace-high with wild-card help — too much equity to fold.' };
  }
  return { action: 'Fold', reason: 'No pair even with the wild 2s — fold; DJ Wild needs at least a pair to compete.' };
}

/** High Card Flush: quads+ and strong draws play. */
export function getHighCardFlushHint(cards) {
  if (!cards || cards.length !== 7 || cards.some((c) => c.hidden)) return null;
  const counts = rankCounts(cards);
  const sizes = Object.values(counts).sort((a, b) => b - a);
  const bySuit = {};
  for (const c of cards) bySuit[c.suit] = (bySuit[c.suit] || 0) + 1;
  const flushN = Math.max(...Object.values(bySuit));
  if (sizes[0] >= 3 || flushN >= 5) return { action: 'Play', reason: 'Trips or a made flush in seven cards — a clear play.' };
  if (sizes[0] === 2) return { action: 'Play', reason: 'A pair in seven cards usually completes to trips-or-better equity — play it.' };
  const nums = sortedNums(cards).reverse();
  if (flushN >= 4 && nums[0] >= 12) return { action: 'Play', reason: 'Four to a flush with a face card — the draw is worth playing.' };
  if (new Set(cards.map((c) => rv(c.rank))).size >= 5 && nums[0] >= 13) return { action: 'Play (borderline)', reason: 'King-high with a spread of ranks — straight outs make this borderline playable.' };
  return { action: 'Fold', reason: 'No pair, no flush draw worth having — seven low unmatched cards rarely qualify, fold.' };
}

/** Mississippi Stud street advice. known = cards seen so far. */
export function getMississippiHint(knownCards, street) {
  if (!knownCards || knownCards.length === 0 || knownCards.some((c) => c.hidden)) return null;
  const counts = rankCounts(knownCards);
  const sizes = Object.values(counts).sort((a, b) => b - a);
  const highs = knownCards.filter((c) => rv(c.rank) >= 11).length;
  const mids = knownCards.filter((c) => rv(c.rank) >= 6 && rv(c.rank) <= 10).length;
  const tag = street === 1 ? '3rd street' : street === 2 ? '4th street' : '5th street';
  if (sizes[0] >= 2) return { action: `Raise ${street === 3 ? '3x' : '2x'}`, reason: `Pair on ${tag} — a made pair usually pays, raise ${street === 3 ? 'the full 3x' : '2x'}.` };
  if (highs >= 1 && mids >= 2) return { action: `Raise ${street === 3 ? '2x' : '1x'}`, reason: `Two mid cards plus a high on ${tag} — enough outs (pair or better) to keep playing.` };
  if (highs + mids >= 4) return { action: 'Raise 1x', reason: `Enough high/mid cards on ${tag} to hit a paying pair by the river.` };
  if (highs >= 2) return { action: 'Raise 1x (borderline)', reason: `Two high cards on ${tag} — borderline, but two chances at a high pair is worth 1x.` };
  return { action: 'Fold', reason: `Too little on ${tag} — low unmatched cards need a miracle twice over, fold and save the street bets.` };
}

/** Let It Ride: ten-plus cards and four-card draws stay in. */
export function getLetItRideHint(cards, communityCount) {
  if (!cards || cards.length !== 3 || cards.some((c) => c.hidden)) return null;
  const nums = sortedNums(cards);
  const tensPlus = nums.filter((n) => n >= 10).length;
  const suited3 = cards.every((c) => c.suit === cards[0].suit);
  const spread = nums[2] - nums[0];
  const pair = new Set(nums).size < 3;
  if (pair) return { action: 'Play', reason: 'A pair already pays 10s-or-better — keep all three bets working.' };
  if (tensPlus === 3) return { action: 'Play', reason: 'Three ten-plus cards — any pair among the last two pays.' };
  if (suited3 && tensPlus >= 2) return { action: 'Keep $1 bets (draw)', reason: 'Three to a flush with two-or-better ten-plus cards — the draw is alive.' };
  if (spread <= 4 && tensPlus >= 2) return { action: 'Keep $1 bets (draw)', reason: 'Four-card straight territory with ten-plus cards — keep the $1 bets on the draw.' };
  if (communityCount >= 1 && tensPlus >= 2) return { action: 'Keep $1 bets', reason: 'Two ten-plus cards still have pair outs on the last card.' };
  return { action: 'Pull back', reason: 'Fewer than two ten-plus cards and no draw — take the middle bets back and lose only the $1.' };
}

/** Face Up Pai Gow: describe the recommended set. */
export function getPaiGowHint(cards) {
  if (!cards || cards.length !== 7 || cards.some((c) => c.hidden)) return null;
  const counts = rankCounts(cards);
  const pairs = Object.entries(counts).filter(([, n]) => n >= 2).sort((a, b) => rv(b[0]) - rv(a[0]));
  const nums = sortedNums(cards);
  const straight = new Set(nums).size === 7 && (nums[6] - nums[0] === 6 || nums.join() === '2,3,4,5,6,7,14');
  const suitCounts = {};
  for (const c of cards) suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1;
  const suited = Math.max(...Object.values(suitCounts)) >= 5;
  if (counts['A'] >= 2 || pairs.length >= 2) {
    return { action: 'Split the top pair(s)', reason: 'Two pair (or pair of Aces): split pairs so both hands have a chance — a pair of Aces must be split, never kept together.' };
  }
  if (pairs.length === 1) {
    const [rank, n] = pairs[0];
    return { action: n >= 3 ? 'Trips high, pair low' : 'Put the pair high', reason: `One pair of ${rank}s — set trips high if you have them, and never foul by making the low hand stronger than the high.` };
  }
  if (straight) return { action: 'Keep the straight', reason: 'Seven-card straight: play it in the high hand and the best five cards low.' };
  if (suited) return { action: 'Chase the flush high', reason: 'Five suited cards: the flush belongs in the high hand.' };
  return { action: 'Aces high low, best kickers high', reason: 'No pair: put your Ace(s) where they work hardest and keep the high hand above the low — never set a foul.' };
}


