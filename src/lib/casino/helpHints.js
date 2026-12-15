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


function rv(rank) { if (rank === 'A') return 14; if (rank === 'K') return 13; if (rank === 'Q') return 12; if (rank === 'J') return 11; return Number(rank) || 0; }
function rankCounts(cards) { const m = {}; for (const c of cards) if (c) m[rv(c.rank)] = (m[rv(c.rank)] || 0) + 1; return m; }
function sortedNums(cards) { return cards.map((c) => rv(c.rank)).sort((a, b) => b - a); }
function isFlushDraw(cards, n = 4) {
  const suits = {};
  for (const c of cards) if (c) suits[c.suit] = (suits[c.suit] || 0) + 1;
  return Object.values(suits).some((v) => v >= n);
}

/** Blackjack basic strategy. dealerUp is the dealer's visible card rank. */
export function getBlackjackHint(playerCards = [], dealerUpcard = null, opts = {}) {
  const d = dealerUpcard ? (typeof dealerUpcard === 'string' ? (dealerUpcard === 'A' ? 11 : Math.min(10, rankValue(dealerUpcard))) : (dealerUpcard.rank === 'A' ? 11 : Math.min(10, rankValue(dealerUpcard.rank)))) : null;
  const canDouble = opts.canDouble !== false && playerCards.length === 2;
  const dbl = (reason) => canDouble ? { action: 'Double', reason } : { action: 'Hit', reason: `${reason} (doubling is not available here, so hit instead.)` };
  const { total, isSoft, pairValue } = handInfo(playerCards);
  if (pairValue && opts.canSplit !== false) {
    if (pairValue === 11) return { action: 'Split', reason: 'Always split Aces — two hands starting at 11 beat one soft 12.' };
    if (pairValue === 8) return { action: 'Split', reason: 'Always split 8s — 16 is the worst hand in blackjack; two hands starting at 8 win far more often.' };
    if (pairValue === 10) return { action: 'Stand', reason: 'Never split 10s — a made 20 wins more often than two hands of 10.' };
    if (pairValue === 5) return dbl('Hard 10 doubles beautifully against weak-to-mid upcards — never split 5s.');
    if (pairValue === 4 && d !== null && d >= 5 && d <= 6) return { action: 'Split', reason: 'Split 4s only against 5–6; otherwise play them as hard 8.' };
    if (pairValue === 2 || pairValue === 3) {
      if (d !== null && d >= 2 && d <= 7) return { action: 'Split', reason: `Split ${pairValue}s against ${d === 11 ? 'Ace' : d} or lower — cheap pairs play better split while the dealer is weak.` };
      return { action: 'Hit', reason: `Play ${pairValue} as hard ${pairValue * 2} against a strong upcard instead of splitting.` };
    }
    if (pairValue === 6) {
      if (d !== null && d >= 2 && d <= 6) return { action: 'Split', reason: 'Split 6s against a weak upcard (2–6) and let the dealer bust.' };
      return { action: 'Hit', reason: 'Play 6s as hard 12 against 7+ instead of splitting.' };
    }
    if (pairValue === 7) return { action: 'Split', reason: 'Split 7s against 2–7; against 8+ just hit the 14.' };
    if (pairValue === 9) {
      if (d === 7 || d === 10 || d === 11) return { action: 'Stand', reason: 'Play pair of 9s as 18 against 7, 10 or Ace.' };
      return { action: 'Split', reason: 'Split 9s against 2–6 and 8–9.' };
    }
  }
  if (opts.canSurrender && playerCards.length === 2 && !isSoft && d !== null && ((total === 16 && d >= 9) || (total === 15 && d === 10))) {
    return { action: 'Surrender', reason: `Surrender hard ${total} against ${d === 11 ? 'Ace' : d} — you lose only half the bet instead of the whole hand most of the time.` };
  }
  if (isSoft) {
    if (total >= 19) return { action: 'Stand', reason: `Stand on soft ${total} — it cannot bust and beats most dealer totals.` };
    if (total === 18) {
      if (d >= 7) return dbl('Soft 18 doubles against 9, 10 or Ace — you are behind now but can improve without busting.');
      if (d >= 3 && d <= 6) return dbl('Soft 18 doubles against 3–6 — the dealer busts often and your hand can only improve.');
      return { action: 'Stand', reason: 'Stand on soft 18 against a weak upcard (2 or 7+ is a hit/double — see chart).' };
    }
    if (total === 17) return (d >= 3 && d <= 6) ? dbl('Soft 17 doubles against 3–6 — never just stand on it.') : { action: 'Hit', reason: 'Hit soft 17 — standing loses to almost everything the dealer makes.' };
    if (total <= 16) return (d >= 4 && d <= 6) ? dbl(`Soft ${total} doubles against 4–6.`) : { action: 'Hit', reason: `Hit soft ${total} — you cannot bust, so take the free card.` };
    return { action: 'Stand', reason: `Stand on soft ${total}.` };
  }
  if (total >= 17) return { action: 'Stand', reason: `Stand on hard ${total} — hitting busts more often than it helps.` };
  if (total === 16) {
    if (d >= 2 && d <= 6) return { action: 'Stand', reason: 'Stand on 16 against 2–6 — let the dealer bust instead of busting yourself.' };
    return { action: 'Hit', reason: `Hit hard 16 against ${d === 11 ? 'Ace' : d} — bad hand, but standing loses even more often against a strong upcard.` };
  }
  if (total === 15) {
    if (d >= 2 && d <= 6) return { action: 'Stand', reason: 'Stand on 15 against a weak upcard.' };
    return { action: 'Hit', reason: 'Hit hard 15 against 7+.' };
  }
  if (total === 13 || total === 14) {
    if (d >= 2 && d <= 6) return { action: 'Stand', reason: `Stand on ${total} against ${d} — make the dealer draw.` };
    return { action: 'Hit', reason: `Hit ${total} against ${d === 11 ? 'Ace' : d}.` };
  }
  if (total === 12) {
    if (d >= 4 && d <= 6) return { action: 'Stand', reason: 'Stand on 12 only against 4–6; hit it against everything else.' };
    return { action: 'Hit', reason: `Hit 12 against ${d === 11 ? 'Ace' : d} — only 4, 5 or 6 make standing correct.` };
  }
  if (total === 11) return dbl('11 is the best doubling hand in blackjack — double against everything except an Ace.');
  if (total === 10) return (d !== null && d <= 9) ? dbl('Double hard 10 against 9 or lower.') : { action: 'Hit', reason: 'Hit hard 10 against 10 or Ace.' };
  if (total === 9) return (d !== null && d >= 3 && d <= 6) ? dbl('Double hard 9 against 3–6.') : { action: 'Hit', reason: 'Hit hard 9.' };
  return { action: 'Hit', reason: `Hit hard ${total} — it cannot bust yet.` };
}


export function getVpHoldHint(cards = [], variant = 'jacksorbetter') {
  const nums = cards.map((c) => rv(c.rank));
  const counts = {};
  nums.forEach((n) => { counts[n] = (counts[n] || 0) + 1; });
  const holdOf = (idxs, reason) => ({ hold: [...new Set(idxs)].sort((a, b) => a - b), reason });
  const pricey = (n) => n === 14 || n === 13;
  const dw = variant === 'deuceswild';
  const wildIdx = dw ? cards.map((c, i) => (c.rank === '2' ? i : -1)).filter((i) => i >= 0) : [];
  const pairNums = Object.entries(counts).filter(([, n]) => n >= 2).map(([k]) => Number(k));
  const tripsIdx = cards.map((c, i) => i).filter((i) => counts[nums[i]] >= 3);
  const quadsIdx = cards.map((c, i) => i).filter((i) => counts[nums[i]] >= 4);
  const fourTo = (target) => {
    const ranks = [14, 13, 12, 11, 10];
    const suited = cards.filter((c) => c.suit === target.suit && ranks.includes(rv(c.rank)));
    if (suited.length === 4 && suited.some((c) => rv(c.rank) === 14)) return cards.map((c, i) => i).filter((i) => suited.includes(cards[i]));
    return null;
  };
  if (dw) {
    const natRoyal = cards.map((c, i) => i).filter((i) => rv(cards[i].rank) >= 10 && cards.slice().filter((x) => x.suit === cards[i].suit && rv(x.rank) >= 10).length === 5);
    if (natRoyal.length === 5) return holdOf(natRoyal, 'Deuces Wild: a natural royal flush — hold all five.');
    if (quadsIdx.length >= 4) {
      const q = quadsIdx.slice(0, 4);
      const kicker = cards.findIndex((c, i) => !q.includes(i));
      return holdOf(kicker >= 0 ? [...q, kicker] : q, 'Deuces Wild: four of a kind pays 4:1 — hold the quads (and the kicker costs nothing).');
    }
    if (tripsIdx.length >= 3) return holdOf(tripsIdx, 'Deuces Wild: Three of a Kind is the minimum payout here — hold the trips and draw for quads/full house.');
    if (wildIdx.length >= 2) return holdOf(wildIdx, `Deuces Wild: ${wildIdx.length} wild deuces — hold every 2; each one matches any card you draw.`);
    // Deuce + natural pair: the deuce IS the third of a kind, the minimum payout.
    const bestPair = pairNums.sort((a, b) => b - a)[0];
    if (wildIdx.length === 1 && bestPair) return holdOf([...wildIdx, ...cards.map((c, i) => i).filter((i) => nums[i] === bestPair)], 'Deuces Wild: pair plus a wild deuce makes Three of a Kind — the minimum payout — so hold pair + deuce and draw for quads or a full house.');
    const fr = fourTo({ suit: cards.find((c) => counts[nums[cards.indexOf(c)]] === 1 && rv(c.rank) >= 10)?.suit });
    if (fr && fr.length === 4) return holdOf([...fr, ...wildIdx], 'Deuces Wild: four to the royal plus a wild deuce — the deuce completes any royal card, so hold all five.');
    const suitN = {}; cards.forEach((c) => { suitN[c.suit] = (suitN[c.suit] || 0) + 1; });
    const fSuit = Object.entries(suitN).find(([, n]) => n >= 4)?.[0];
    if (fSuit) return holdOf([...cards.map((c, i) => i).filter((i) => cards[i].suit === fSuit), ...wildIdx], 'Deuces Wild: four to the flush (plus any wild deuce) — the flush pays 3:1 and the deuce matches the missing suit.');
    if (wildIdx.length === 1) return holdOf(wildIdx, 'Deuces Wild: hold the wild deuce alone — it becomes whatever rank you need, including pairs and trips on the draw.');
    if (bestPair) return holdOf(cards.map((c, i) => i).filter((i) => nums[i] === bestPair), `Deuces Wild: hold the pair of ${bestPair === 14 ? 'Aces' : bestPair}s — pairs pay at least Three of a Kind territory with better draws.`);
    return holdOf([], 'Deuces Wild: no wilds, no pair — draw five; any 2 you catch is wild and Three of a Kind pays.');
  }
  if (quadsIdx.length >= 4) return holdOf(quadsIdx.slice(0, 4), 'Four of a kind — hold the quads.');
  // DDB/TDB kicker-aware: A-5 quads keep the kicker for the bonus.
  if (variant === 'doubledoublebonus' || variant === 'tripledoublebonus') {
    const quadNums = nums.filter((n, i) => counts[n] === 4);
    if (quadNums.length) {
      const qn = quadNums[0];
      const kickerIdx = cards.findIndex((c, i) => nums[i] !== qn);
      const withKicker = (qn >= 2 && qn <= 5) || (variant === 'tripledoublebonus' && qn === 6) || (variant === 'doubledoublebonus' && qn >= 12);
      if (withKicker && kickerIdx >= 0) return holdOf([...cards.map((c, i) => i).filter((i) => nums[i] === qn), kickerIdx], `Hold the kicker with ${qn}s — Aces-through-5s quads pay the bonus with any kicker.`);
    }
  }
  const trips = pairNums.filter((n) => counts[n] === 3)[0];
  if (trips) return holdOf(cards.map((c, i) => i).filter((i) => nums[i] === trips), 'Three of a kind — hold the trips and draw for quads or a full house.');
  const twoPairNums = pairNums.filter((n) => counts[n] === 2);
  if (twoPairNums.length >= 2) {
    const idxs = cards.map((c, i) => i).filter((i) => twoPairNums.includes(nums[i]));
    const kicker = cards.findIndex((c, i) => !idxs.includes(i) && pricey(nums[i]));
    return holdOf(kicker >= 0 ? [...idxs, kicker] : idxs, 'Two pair — hold both pairs (add a high kicker if you have one).');
  }
  if (pairNums.length) {
    const best = pairNums.sort((a, b) => b - a)[0];
    return holdOf(cards.map((c, i) => i).filter((i) => nums[i] === best), `Hold the pair of ${best === 14 ? 'Aces' : best}s.`);
  }
  const royalDraw = fourTo({ suit: cards[0].suit });
  if (royalDraw) return holdOf(royalDraw, 'Four to the royal flush — hold the four.');

  const suitCounts = {};
  cards.forEach((c) => { suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1; });
  const flushSuit = Object.entries(suitCounts).find(([, n]) => n >= 4)?.[0];
  if (flushSuit) {
    const idxs = cards.map((c, i) => i).filter((i) => cards[i].suit === flushSuit);
    return holdOf(idxs, 'Four to the flush — 9 outs to a flush that pays 5:1.');
  }
  const straightDrawIdx = (() => {
    const uniq = [...new Set(nums)].sort((a, b) => b - a);
    const windows = [[14,5,4,3,2],[14,13,12,11,10],[13,12,11,10,9],[12,11,10,9,8],[11,10,9,8,7],[10,9,8,7,6],[9,8,7,6,5],[8,7,6,5,4],[7,6,5,4,3],[6,5,4,3,2]];
    for (const w of windows) {
      const have = w.filter((n) => uniq.includes(n));
      if (have.length === 4 && !have.includes(14) || (have.length === 4 && w[0] === 14 && w[1] === 5)) {
        const open = have.length === 4 && (w.includes(Math.max(...have) + 1) && w.includes(Math.min(...have) - 1));
        if (have.length === 4) return { idxs: cards.map((c, i) => i).filter((i) => have.includes(nums[i]) && counts[nums[i]] === 1), open };
      }
    }
    return null;
  })();
  if (straightDrawIdx && straightDrawIdx.idxs.length === 4 && straightDrawIdx.open) return holdOf(straightDrawIdx.idxs, 'Open-ended straight draw — 8 outs to a straight.');
  const jacksBetter = cards.map((c, i) => i).filter((i) => nums[i] === 14 || nums[i] === 13);
  if (jacksBetter.length) return holdOf(jacksBetter, 'Hold the Jacks-or-better (Jacks and Aces pay by themselves).');
  if (straightDrawIdx && straightDrawIdx.idxs.length === 4) return holdOf(straightDrawIdx.idxs, 'Four to the straight — one-ended, but still a straight draw.');
  const tenIdx = cards.map((c, i) => i).filter((i) => nums[i] === 10);
  if (tenIdx.length >= 3 && cards.some((c) => c.suit === cards[tenIdx[0]].suit)) {
    const s = cards[tenIdx[0]].suit;
    const idxs = cards.map((c, i) => i).filter((i) => cards[i].suit === s && nums[i] >= 10);
    if (idxs.length >= 3) return holdOf(idxs, 'Three high cards to the royal — hold the royal cards.');
  }
  return holdOf([], 'Nothing worth holding — draw five new cards.');
}

export function getCasinoHoldemHint(playerCards = [], communityCards = [], opts = {}) {
  const all = [...playerCards, ...communityCards];
  const nums = all.map((c) => rv(c.rank));
  const counts = rankCounts(all);
  const pair = Object.entries(counts).find(([, n]) => n >= 2);
  const top = Math.max(...nums, 0);
  if (pair) return { action: 'Call', reason: Number(pair[0]) >= 11 ? `Pair of ${Number(pair[0]) === 14 ? 'Aces' : Number(pair[0])}s or better — call the full 2x.` : 'You have a pair — call 2x; pairs win the majority of qualifying showdowns.' };
  if (top === 14 || (top === 13 && nums.filter((n) => n >= 11).length >= 2)) return { action: 'Call', reason: 'Ace-high (or King-high with Broadway support) — call 1x and let the board help.' };
  if (isFlushDraw(all, 4)) return { action: 'Call', reason: 'Four to a flush on the board — call 1x for the draw.' };
  return { action: 'Fold', reason: 'No pair, no high cards — fold and lose only the Ante.' };
}

export function getRedDogHint(cards = [], spread = null, opts = {}) {
  const n = spread ?? Math.abs(rv(cards[1]?.rank) - rv(cards[0]?.rank)) - 1;
  if (n <= 0) return { action: 'Stand (push)', reason: 'Consecutive cards spread — the hand pushes with no raise.' };
  if (n === 1) return { action: 'Raise max', reason: 'A 1-card spread pays 5:1 — raise the full Ante.' };
  if (n === 2) return { action: 'Raise max', reason: 'A 2-card spread pays 4:1 — raise the full Ante.' };
  if (n === 3) return { action: 'Raise max', reason: 'A 3-card spread still pays 2:1 — the card lands inside about 47 times in 50, so raise the full Ante.' };
  return { action: 'Stand (call)', reason: `Spread of ${n} pays only 1:1 — call and keep the edge on the Ante.` };
}

export function getThreeCardHint(cards = []) {
  const nums = sortedNums(cards);
  const hi = nums[0], mid = nums[1], lo = nums[2];
  const counts = rankCounts(cards);
  const hasPair = Object.values(counts).some((n) => n >= 2);
  if (hasPair) return { action: 'Play', reason: 'Any pair plays — pairs win about a third of the time against Q-high qualification.' };
  if (hi === 12) return (mid >= 6 && lo >= 4) ? { action: 'Play', reason: 'Q-6-4 or better plays — Q-6-4 is the weakest Queen-high hand worth playing (straight and flush outs carry it).' } : { action: 'Fold', reason: 'Queen-high weaker than Q-6-4 folds — you need at least Q-6-4 to play Queen-high.' };
  if (hi >= 13) return { action: 'Play', reason: 'King-high or better always plays.' };
  return { action: 'Fold', reason: 'Weaker than Q-6-4 — fold; Queen-high needs at least Q-6-4 to be worth the Ante+Play.' };
}

export function getCaribbeanStudHint(cards = []) {
  const nums = sortedNums(cards);
  const counts = rankCounts(cards);
  const pair = Object.values(counts).some((n) => n >= 2);
  if (pair) return { action: 'Raise 2x', reason: 'Any pair raises the full 2x — you are ahead of most qualifying dealer hands.' };
  const top = Math.max(...nums);
  const aceHighCount = nums.filter((n) => n === 14).length;
  if (top === 14 && aceHighCount >= 1 && nums.filter((n) => n >= 10).length >= 4) return { action: 'Raise 2x', reason: 'Strong Ace-high with four high cards — raise 2x.' };
  if (isFlushDraw(cards, 4)) return { action: 'Raise 2x', reason: 'Four to the flush — raise 2x for the draw.' };
  if (top === 14) return { action: 'Raise 1x', reason: 'Ace-high — the weakest raising hand; raise 1x.' };
  if (top === 13 && nums.filter((n) => n >= 11).length >= 3) return { action: 'Raise 1x', reason: 'King-high with three high cards — raise 1x.' };
  return { action: 'Fold', reason: 'No pair, no Ace-high — fold.' };
}

export function getCasinoWarHint(playerCards = [], dealerCards = []) {
  const p = rv(playerCards[0]?.rank), d = rv(dealerCards[0]?.rank);
  if (p > d) return { action: 'Win', reason: 'Your card is higher — you win the round.' };
  if (p < d) return { action: 'Lose', reason: 'Dealer card is higher — no decision to make.' };
  return { action: 'War or Surrender', reason: 'Tie — go to war if you want the full payout shot, surrender to lose only half.' };
}

export function getUthHint(playerCards = [], boardCards = [], streetInput = 'preflop') {
  const street = streetInput || 'preflop';
  const all = [...playerCards, ...boardCards];
  const nums = all.map((c) => rv(c.rank));
  const counts = rankCounts(all);
  const pairNums = Object.entries(counts).filter(([, n]) => n >= 2).map(([k]) => Number(k));
  const topPair = Math.max(...pairNums, 0);
  const highCards = playerCards.filter((c) => rv(c.rank) >= 11).length;
  const hasStraightDraw = (() => {
    const uniq = [...new Set(nums)].sort((a, b) => b - a);
    const windows = [[14,5,4,3,2],[14,13,12,11,10],[13,12,11,10,9],[12,11,10,9,8],[11,10,9,8,7],[10,9,8,7,6],[9,8,7,6,5],[8,7,6,5,4],[7,6,5,4,3],[6,5,4,3,2]];
    return windows.some((w) => w.filter((n) => uniq.includes(n)).length >= 4);
  })();
  const flushDraw = isFlushDraw(all, 4);
  if (street === 'preflop') {
    const pairRank = pairNums.length ? Math.max(...playerCards.filter((c) => counts[rv(c.rank)] >= 2).map((c) => rv(c.rank))) : 0;
    if (pairRank >= 12 || (pairRank === 11 && highCards >= 1)) return { action: 'Play 4x', reason: 'Premium pair (Queens or better) — bet 4x before the flop.' };
    if (pairRank >= 6) return { action: 'Play 3x', reason: 'Mid pocket pair — bet 3x preflop.' };
    if (rv(playerCards[0]?.rank) === 14 || rv(playerCards[1]?.rank) === 14) return { action: 'Play 3x', reason: 'Any Ace — bet 3x preflop; Aces win often with overcards to come.' };
    if (highCards === 2) return { action: 'Play 3x', reason: 'Two Broadway cards (J or better) — bet 3x preflop.' };
    if (highCards === 1 && rv(playerCards[0]?.rank) + rv(playerCards[1]?.rank) >= 23) return { action: 'Play 3x', reason: 'One high card with a strong kicker — 3x preflop.' };
    if (playerCards[0]?.suit === playerCards[1]?.suit && highCards >= 1) return { action: 'Play 3x', reason: 'Suited with a high card — 3x preflop.' };
    return { action: 'Check', reason: 'Preflop options are 3x/4x or check — with no pair, no Ace and at most one Broadway card, check and see the flop for free.' };
  }
  if (street === 'flop') {
    if (topPair >= 11) return { action: 'Play 2x', reason: 'Pair of Jacks or better on the flop — bet 2x (flop only allows 2x or check).' };
    if (topPair >= 6) return { action: 'Play 2x', reason: 'Pair on the flop — bet 2x; on the flop you may only check or bet 2x.' };
    if (pairNums.length) return { action: 'Play 2x', reason: 'Any pair on the flop bets 2x — the board pair is already ahead of the dealer’s qualification more often than not.' };
    if (flushDraw || hasStraightDraw) return { action: 'Play 2x', reason: 'Strong draw (flush or straight) on the flop — bet 2x; checking only helps if the turn completes it cheaply, and 2x is the most you can bet here.' };
    if (highCards >= 2) return { action: 'Play 2x', reason: 'Two overcards on the flop — bet 2x with both overs.' };
    return { action: 'Check', reason: 'Nothing made on the flop — check (flop choices are 2x or check). Betting 2x into air wastes money; the turn is free to see.' };
  }
  if (street === 'turn') {
    if (pairNums.length) return { action: 'Play 2x', reason: 'You have a pair with one card to come — bet 2x (turn choices are 2x or check).' };
    if (flushDraw || hasStraightDraw) return { action: 'Play 2x', reason: 'Turn draw with one card to come — bet 2x while your outs are live.' };
    if (highCards >= 2) return { action: 'Play 2x', reason: 'Two high cards with a card to come — bet 2x.' };
    return { action: 'Check', reason: 'No pair and no draw on the turn — check (2x or check only). See the river free.' };
  }
  // river: 1x or fold — no check exists.
  if (pairNums.length) return { action: 'Play 1x', reason: 'Any pair plays 1x on the river — river bets are capped at 1x, and a pair beats the dealer’s pair-of-10s qualification more often than Ace-high does. Even a small pair is worth the 1x.' };
  if (highCards >= 1 && Math.max(...nums) >= 13) return { action: 'Play 1x', reason: 'Ace/King-high on the river — 1x is the only bet available and Ace-high wins when the dealer fails to qualify.' };
  return { action: 'Fold', reason: 'River is 1x or fold — no pair and no Ace/King-high means folding loses less than calling 1x into the dealer’s qualifying hand.' };
}

export function getCrazy4Hint(cards = []) {
  const nums = cards.map((c) => rv(c.rank));
  if (Object.values(rankCounts(cards)).some((n) => n >= 2)) return { action: 'Raise 2x', reason: 'Any pair in Crazy 4 Poker raises 2x — pairs are strong with four cards and the Super Bonus behind them.' };
  if (Math.max(...nums) >= 12) return { action: 'Raise 1x', reason: 'Queen-high or better — raise 1x.' };
  if (isFlushDraw(cards, 4)) return { action: 'Raise 1x', reason: 'Four to the flush — raise 1x.' };
  return { action: 'Fold', reason: 'No pair and no Queen-high — fold.' };
}

export function getDjWildHint(cards = []) {
  const nums = cards.map((c) => rv(c.rank));
  const counts = rankCounts(cards);
  const wilds = cards.filter((c) => c.rank === '2').length;
  if (wilds >= 1 || Object.values(counts).some((n) => n >= 2)) return { action: 'Raise 2x', reason: 'Wild deuces make pairs — any pair (natural or wild-assisted) raises 2x.' };
  if (Math.max(...nums) >= 13) return { action: 'Raise 1x', reason: 'Ace/King-high — raise 1x.' };
  return { action: 'Fold', reason: 'No pair and no wilds — fold.' };
}

export function getHighCardFlushHint(cards = []) {
  const nums = cards.map((c) => rv(c.rank));
  const top = Math.max(...nums);
  if (top === 14) return { action: 'Raise 3x', reason: 'Ace-high opens with a 3x raise.' };
  if (top === 13) return { action: 'Raise 2x', reason: 'King-high raises 2x.' };
  if (top === 12) return { action: 'Raise 1x', reason: 'Queen-high raises 1x.' };
  return { action: 'Fold', reason: 'Below Queen-high — fold.' };
}

export function getLetItRideHint(cards = [], pulled = 0) {
  const nums = cards.map((c) => rv(c.rank));
  if (Object.values(rankCounts(cards)).some((n) => n >= 2)) {
    const action = pulled === 0 ? 'Play — keep all three bets in' : 'Play — pull both bets back';
    return { action, reason: 'A paying pair (10s or better) stays ahead of the minimum pair the whole way — never pull bets back with a paying pair.' };
  }
  if (nums.filter((n) => n >= 10).length >= 3) return { action: 'Play', reason: 'Three high cards — three to a paying pair keeps all bets in.' };
  if (pulled === 0) return { action: 'Pull first bet back', reason: 'No paying pair yet — pull the first bet back and keep the option on the last card.' };
  return { action: 'Pull second bet back', reason: 'Still no paying pair and no strong draw — pull the second bet back.' };
}

export function getMississippiHint(cards = [], street = 1) {
  const nums = cards.map((c) => rv(c.rank));
  let pts = 0;
  const counts = rankCounts(cards);
  const pr = Object.entries(counts).find(([, n]) => n >= 2);
  if (pr) pts += Number(pr[0]) >= 6 ? 5 : 3;
  if (Math.max(...nums) >= 11) pts += 1;
  if (nums.filter((n) => n >= 10).length >= 2) pts += 1;
  if (isFlushDraw(cards, Math.min(cards.length, 4))) pts += 1;
  const cap = street === 1 ? 3 : street === 2 ? 2 : 1;
  if (pts >= 5) return { action: `Bet ${cap}x`, reason: `Strong hand (pair/high cards) — bet the street maximum ${cap}x. Later streets cap lower: 3x, then 2x, then 1x.` };
  if (pts >= 3) return { action: 'Bet 1x', reason: 'Enough high cards or a small pair to bet 1x.' };
  return { action: 'Fold', reason: `Street ${street} hand is too weak — fold. Mississippi bets shrink by street (3x/2x/1x max), so weak hands fold early.` };
}

export function getPaiGowHint(cards = []) {
  const nums = cards.map((c) => rv(c.rank));
  const counts = rankCounts(cards);
  const pairs = Object.entries(counts).filter(([, n]) => n >= 2).map(([k]) => Number(k));
  if (pairs.includes(14)) {
    const rest = cards.filter((c) => rv(c.rank) !== 14);
    const hi = Math.max(...rest.map((c) => rv(c.rank)));
    return { action: 'Split Aces', reason: 'Split the Aces and put the next-highest card with an Ace (Ace-high hand), keeping the other five as the low hand.' };
  }
  if (pairs.length === 0) {
    const sorted = [...cards].sort((a, b) => rv(b.rank) - rv(a.rank));
    return { action: 'House Way: no pair', reason: `Highest card ${sorted[0].rank} goes high with the Ace-or-highest second card — two highest cards in the high hand, rest low.` };
  }
  if (pairs.length >= 2) {
    const hiPair = Math.max(...pairs);
    if (hiPair >= 8 || hiPair === 14) return { action: 'Split pairs (House Way)', reason: 'Two high pairs — House Way splits pairs of 7s or higher.' };
    const all = [...cards].sort((a, b) => rv(b.rank) - rv(a.rank));
    return { action: 'Keep both pairs together', reason: 'Two low pairs stay together in the high hand under House Way.' };
  }
  const p = pairs[0];
  if (p === 14) return { action: 'Split Aces', reason: 'Split Aces — one Ace high, one Ace low.' };
  if (p >= 2) {
    const others = cards.filter((c) => rv(c.rank) !== p).sort((a, b) => rv(b.rank) - rv(a.rank));
    if (p >= 9) return { action: 'Keep pair high (House Way)', reason: 'A pair of 9s or better stays together as the high hand unless an Ace is present.' };
    return { action: 'Split pair (House Way)', reason: `Split the pair of ${p === 11 ? 'Jacks' : p}s — one card goes high, one low; highest remaining card joins the high side.` };
  }
  return { action: 'House Way', reason: 'No pair — two highest cards high, rest low.' };
}
