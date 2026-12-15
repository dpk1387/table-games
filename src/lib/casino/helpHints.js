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
