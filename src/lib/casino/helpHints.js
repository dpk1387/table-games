import { evaluateVideoPokerHand } from './poker.js';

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
const WINDOWS = [[14,5,4,3,2],[14,13,12,11,10],[13,12,11,10,9],[12,11,10,9,8],[11,10,9,8,7],[10,9,8,7,6],[9,8,7,6,5],[8,7,6,5,4],[7,6,5,4,3],[6,5,4,3,2]];
const lexGe = (a, b) => { for (let i = 0; i < Math.min(a.length, b.length); i++) { if (a[i] !== b[i]) return a[i] > b[i]; } return a.length >= b.length; };
const distinctInWindow = (nums, size) => { const set = new Set(nums); return WINDOWS.some((w) => w.filter((n) => set.has(n)).length >= size); };
const openEnded4 = (nums) => { const u = [...new Set(nums)].sort((a, b) => a - b); for (let i = 0; i + 3 < u.length; i++) { if (u[i + 3] - u[i] === 3 && u.slice(i, i + 4).every((v, k, arr) => k === 0 || v === arr[k - 1] + 1)) return true; } return false; };

/** Blackjack basic strategy. dealerUp is the dealer's visible card rank. */

// --- Blackjack EV (infinite-shoe estimate, labelled as such in the UI) ---
// Dealer final-total distribution by upcard via recursion on (low, aces),
// where low counts aces as 1. Draw weights infinite-shoe: 2-9 & A = 1/13, ten-values = 4/13.
const BJ_DRAW = [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [9, 1], [10, 4]]; // [value, weight] (1 = Ace)
const bjDistCache = new Map();
function bjDealerDist(up, hitSoft17) {
  const key = `${up}|${hitSoft17 ? 1 : 0}`;
  if (bjDistCache.has(key)) return bjDistCache.get(key);
  const memo = new Map();
  const totalOf = (low, aces) => (aces > 0 && low + 10 <= 21 ? low + 10 : low);
  const isSoftTotal = (low, aces) => aces > 0 && low + 10 <= 21;
  function rec(low, aces) {
    const mk = `${low},${aces}`;
    if (memo.has(mk)) return memo.get(mk);
    const t = totalOf(low, aces);
    const out = { bust: 0 };
    if (t > 21) { out.bust = 1; memo.set(mk, out); return out; }
    const mustHit = t < 17 || (t === 17 && hitSoft17 && isSoftTotal(low, aces));
    if (!mustHit) { out[t] = 1; memo.set(mk, out); return out; }
    for (const [v, w] of BJ_DRAW) {
      const p = w / 13;
      const sub = v === 1 ? rec(low + 1, aces + 1) : rec(low + v, aces);
      for (const k of Object.keys(sub)) out[k] = (out[k] || 0) + p * sub[k];
    }
    memo.set(mk, out); return out;
  }
  const start = up === 11 ? rec(1, 1) : rec(up, 0);
  bjDistCache.set(key, start);
  return start;
}
function bjStandEv(playerTotal, dist) {
  let ev = 0;
  for (const k of Object.keys(dist)) {
    const prob = dist[k];
    if (k === 'bust' || Number(k) < playerTotal) ev += prob;
    else if (Number(k) > playerTotal) ev -= prob;
  }
  return ev;
}
function bjHitOnceEv(playerCards, dist) {
  // One card, then stand. A lower bound on hitting (no second hit/double) — labelled an estimate.
  const info = handInfo(playerCards);
  let low = 0, aces = 0;
  for (const c of playerCards) { if (!c || c.hidden) continue; if (c.rank === 'A') { aces++; low += 1; } else low += rankValue(c.rank); }
  let ev = 0;
  for (const [v, w] of BJ_DRAW) {
    const p = w / 13;
    const nl = v === 1 ? low + 1 : low + v;
    const na = v === 1 ? aces + 1 : aces;
    const t = na > 0 && nl + 10 <= 21 ? nl + 10 : nl;
    ev += p * (t > 21 ? -1 : bjStandEv(t, dist));
  }
  void info;
  return ev;
}
const fmtEv = (n) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}u`;
function withBlackjackEv(hint, playerCards = [], dealerUpcard = null, opts = {}) {
  if (!hint || !dealerUpcard) return hint;
  const d = dealerUpcard ? (typeof dealerUpcard === 'string' ? (dealerUpcard === 'A' ? 11 : Math.min(10, rankValue(dealerUpcard))) : (dealerUpcard.rank === 'A' ? 11 : Math.min(10, rankValue(dealerUpcard.rank)))) : null;
  if (d === null) return hint;
  const upLabel = d === 11 ? 'Ace' : String(d);
  if (hint.action === 'Surrender') {
    return { ...hint, ev: -0.5, whyEv: `Surrender EV is exactly −0.50u — you lock in losing half instead of risking the whole bet.` };
  }
  if (hint.action === 'Split') {
    return { ...hint, ev: null, whyEv: `Splitting turns one weak hand into two shots at beating the dealer (who busts on roughly ${Math.round((bjDealerDist(d, !!opts.hitSoft17).bust || 0) * 100)}% of hands showing ${upLabel}) — EV depends on the cards that follow, so no single number is honest here.` };
  }
  const dist = bjDealerDist(d, !!opts.hitSoft17);
  const info = handInfo(playerCards);
  const standEv = bjStandEv(info.total, dist);
  const hitEv = bjHitOnceEv(playerCards, dist);
  const bustPct = Math.round((dist.bust || 0) * 100);
  const cmp = `Standing ≈ ${fmtEv(standEv)} vs hitting ≈ ${fmtEv(hitEv)} (one-card-then-stand estimate; dealer busts ~${bustPct}% showing ${upLabel}, infinite-shoe).`;
  if (hint.action === 'Stand') return { ...hint, ev: standEv, whyEv: cmp };
  if (hint.action === 'Hit') return { ...hint, ev: hitEv, whyEv: cmp };
  if (hint.action === 'Double') return { ...hint, ev: hitEv * 2, whyEv: `Doubling stakes 2u on the one-card EV ≈ ${fmtEv(hitEv)}, so ≈ ${fmtEv(hitEv * 2)} total. ${cmp}` };
  return hint;
}

function blackjackHintCore(playerCards = [], dealerUpcard = null, opts = {}) {
  const bjInfo = handInfo(playerCards);
  // Rigged tables allow doubles only on hard 9/10/11 against nothing (and never after a split);
  // Advantage tables allow doubling after a split. Mode-solve the hint, not just the chart.
  const riggedNoDouble = opts.isRigged && (bjInfo.isSoft || bjInfo.total < 9 || bjInfo.total > 11 || opts.isSplitHand);
  if (bjInfo.isSoft && (bjInfo.total === 9 || bjInfo.total === 10) && playerCards.length < 2) { /* fall through */ }
  if (opts.isAdvantage && playerCards.length === 4 && bjInfo.total <= 11 && !bjInfo.isSoft) {
    return { action: 'Hit', reason: 'Advantage: a 5th card wins the hand outright (5-card Charlie) — with four cards totaling 11 or less you cannot bust, so take the free card.' };
  }
  const d = dealerUpcard ? (typeof dealerUpcard === 'string' ? (dealerUpcard === 'A' ? 11 : Math.min(10, rankValue(dealerUpcard))) : (dealerUpcard.rank === 'A' ? 11 : Math.min(10, rankValue(dealerUpcard.rank)))) : null;
  const canDouble = opts.canDouble !== false && playerCards.length === 2 && !riggedNoDouble;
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


export function getBlackjackHint(playerCards = [], dealerUpcard = null, opts = {}) {
  return withBlackjackEv(blackjackHintCore(playerCards, dealerUpcard, opts), playerCards, dealerUpcard, opts);
}

const vpEvCache = new Map();
export function getVpHoldHint(cards = [], variant = 'jacksorbetter', opts = {}) {
  const nums = cards.map((c) => rv(c.rank));
  const counts = {};
  nums.forEach((n) => { counts[n] = (counts[n] || 0) + 1; });
  const vpExactEv = (holdIdxs) => {
    const drawN = 5 - holdIdxs.length;
    if (drawN === 0) {
      const r = evaluateVideoPokerHand(cards, !!opts.isUnfair, !!opts.isRigged, { variant, isAdvantage: !!opts.isAdvantage });
      return { ev: r.perCoin - 1, exact: true };
    }
    const seen = new Set(cards.filter(Boolean).map((c) => `${c.rank}|${c.suit}`));
    const deck = [];
    for (const suit of ['s', 'h', 'd', 'c']) for (const rank of ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2']) {
      if (!seen.has(`${rank}|${suit}`)) deck.push({ rank, suit, id: `d-${rank}-${suit}` });
    }
    // combo count guard: hold0 = C(47,5) ~1.5M too slow for a render; hold1 ~178k ok once (cached)
    const nCk = (n, k) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };
    if (nCk(deck.length, drawN) > 400000) return { ev: null, exact: false };
    const held = holdIdxs.map((i) => cards[i]);
    let total = 0, combos = 0;
    const chosen = [];
    const walk = (start) => {
      if (chosen.length === drawN) {
        const hand = [...held, ...chosen.map((i) => deck[i])];
        total += evaluateVideoPokerHand(hand, !!opts.isUnfair, !!opts.isRigged, { variant, isAdvantage: !!opts.isAdvantage }).perCoin;
        combos++;
        return;
      }
      for (let i = start; i <= deck.length - (drawN - chosen.length); i++) { chosen.push(i); walk(i + 1); chosen.pop(); }
    };
    walk(0);
    return { ev: combos ? total / combos - 1 : null, exact: true };
  };
  const holdOf = (idxs, reason) => {
    const hold = [...new Set(idxs)].sort((a, b) => a - b);
    const ck = `${variant}|${opts.isUnfair ? 1 : 0}${opts.isRigged ? 1 : 0}${opts.isAdvantage ? 1 : 0}|${cards.map((c) => `${c.rank}${c.suit}`).join(',')}|${hold.join('-')}`;
    if (!vpEvCache.has(ck)) vpEvCache.set(ck, vpExactEv(hold));
    const { ev, exact } = vpEvCache.get(ck);
    const whyEv = ev === null
      ? 'Too many possible draws to count exactly in the moment — the hold follows the standard ranking of made hands and draws.'
      : `Exact EV over every possible draw from the unseen deck: this hold returns ≈ ${fmtEv(ev)} per unit bet (gross payout minus your 1u stake${exact ? '' : ', sampled'}).`;
    return { hold, reason, ev, whyEv };
  };
  const pricey = (n) => n === 14 || n === 13;
  const dw = variant === 'deuceswild';
  const wildIdx = dw ? cards.map((c, i) => (c.rank === '2' || (opts.isAdvantage && c.rank === 'Joker') ? i : -1)).filter((i) => i >= 0) : [];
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
    if (tripsIdx.length >= 3 && !opts.isRigged) return holdOf(tripsIdx, 'Deuces Wild: Three of a Kind is the minimum payout here — hold the trips and draw for quads/full house.');
    if (wildIdx.length >= 2) return holdOf(wildIdx, `Deuces Wild: ${wildIdx.length} wild deuces — hold every 2; each one matches any card you draw.`);
    // Deuce + natural pair: the deuce IS the third of a kind, the minimum payout.
    const bestPair = pairNums.sort((a, b) => b - a)[0];
    if (wildIdx.length === 1 && bestPair && !opts.isRigged) return holdOf([...wildIdx, ...cards.map((c, i) => i).filter((i) => nums[i] === bestPair)], 'Deuces Wild: pair plus a wild deuce makes Three of a Kind — the minimum payout — so hold pair + deuce and draw for quads or a full house.');
    const fr = fourTo({ suit: cards.find((c) => counts[nums[cards.indexOf(c)]] === 1 && rv(c.rank) >= 10)?.suit });
    if (fr && fr.length === 4) return holdOf([...fr, ...wildIdx], 'Deuces Wild: four to the royal plus a wild deuce — the deuce completes any royal card, so hold all five.');
    const suitN = {}; cards.forEach((c) => { suitN[c.suit] = (suitN[c.suit] || 0) + 1; });
    const fSuit = Object.entries(suitN).find(([, n]) => n >= 4)?.[0];
    if (fSuit) return holdOf([...cards.map((c, i) => i).filter((i) => cards[i].suit === fSuit), ...wildIdx], 'Deuces Wild: four to the flush (plus any wild deuce) — the flush pays 3:1 and the deuce matches the missing suit.');
    if (wildIdx.length === 1) return holdOf(wildIdx, 'Deuces Wild: hold the wild deuce alone — it becomes whatever rank you need, including pairs and trips on the draw.');
    if (bestPair && counts[bestPair] === 2) return holdOf(cards.map((c, i) => i).filter((i) => nums[i] === bestPair), `Deuces Wild: hold the pair of ${bestPair === 14 ? 'Aces' : bestPair}s — pairs pay at least Three of a Kind territory with better draws.`);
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
  // Four to the royal (any suit with 4 cards 10-A) outranks everything below the pat hands.
  const royalSuit = (() => {
    const bySuit = {};
    cards.forEach((c, idx) => { if (rv(c.rank) >= 10) (bySuit[c.suit] = bySuit[c.suit] || []).push(idx); });
    const hit = Object.entries(bySuit).find(([, v]) => v.length >= 4);
    return hit ? hit[1] : null;
  })();
  const patStraight = [...new Set(nums)].length === 5 && WINDOWS.some((w) => w.every((n) => nums.includes(n)));
  const suitCountsAll = {};
  cards.forEach((c) => { suitCountsAll[c.suit] = (suitCountsAll[c.suit] || 0) + 1; });
  const patFlush = Object.values(suitCountsAll).some((n) => n === 5);
  if (patStraight && patFlush) return holdOf([0, 1, 2, 3, 4], 'A made straight flush — hold all five and take the payout.');
  if (trips) return holdOf(cards.map((c, i) => i).filter((i) => nums[i] === trips), 'Three of a kind — hold the trips and draw for quads or a full house.');
  if (royalSuit) return holdOf(royalSuit, 'Four to the royal flush — hold the four royal cards and draw one.');
  if (patStraight) return holdOf([0, 1, 2, 3, 4], 'A made straight — hold all five.');
  if (patFlush) return holdOf([0, 1, 2, 3, 4], 'A made flush — hold all five and take the payout.');
  const twoPairNums = pairNums.filter((n) => counts[n] === 2);
  if (twoPairNums.length >= 2) {
    const idxs = cards.map((c, i) => i).filter((i) => twoPairNums.includes(nums[i]));
    const kicker = cards.findIndex((c, i) => !idxs.includes(i) && pricey(nums[i]));
    return holdOf(kicker >= 0 ? [...idxs, kicker] : idxs, 'Two pair — hold both pairs (add a high kicker if you have one).');
  }
  const sfDrawIdx = (() => {
    const bySuit = {};
    cards.forEach((c, idx) => { (bySuit[c.suit] = bySuit[c.suit] || []).push(idx); });
    for (const idxs of Object.values(bySuit)) {
      if (idxs.length !== 4) continue;
      const ns = idxs.map((i) => rv(cards[i].rank));
      if (WINDOWS.some((w) => ns.every((n) => w.includes(n)))) return idxs;
    }
    return null;
  })();
  if (sfDrawIdx) return holdOf(sfDrawIdx, 'Four to the straight flush — hold the four suited connectors.');
  const payMin = variant === 'jacksorbetter' && opts.isRigged ? 12 : 11;
  const highPair = pairNums.filter((n) => n >= payMin).sort((a, b) => b - a)[0];
  if (highPair) return holdOf(cards.map((c, i) => i).filter((i) => nums[i] === highPair), `Hold the pair of ${highPair === 14 ? 'Aces' : highPair === 13 ? 'Kings' : 'Queens/Jacks'} — a Jacks-or-better pair pays on its own.`);
  // Advantage DDB: pairs of 9s/10s push (bet returned) — better than any draw below trips.
  if (variant === 'doubledoublebonus' && opts.isAdvantage) {
    const pushPair = pairNums.filter((n) => n >= 9).sort((a, b) => b - a)[0];
    if (pushPair) return holdOf(cards.map((c, i) => i).filter((i) => nums[i] === pushPair), `Hold the pair of ${pushPair}s — on Advantage Double Double Bonus that pair pushes (your bet comes back), which beats every draw here.`);
  }
  const flushSuit = Object.entries(suitCountsAll).find(([, n]) => n >= 4)?.[0];
  if (flushSuit) {
    const idxs = cards.map((c, i) => i).filter((i) => cards[i].suit === flushSuit);
    return holdOf(idxs, 'Four to the flush — 9 outs to the flush, better than a low pair.');
  }
  const lowPair = pairNums.sort((a, b) => b - a)[0];
  if (lowPair) return holdOf(cards.map((c, i) => i).filter((i) => nums[i] === lowPair), `Hold the low pair of ${lowPair}s and draw for trips, two pair or quads.`);
  const royal3 = (() => {
    const bySuit = {};
    cards.forEach((c, idx) => { if (rv(c.rank) >= 10) (bySuit[c.suit] = bySuit[c.suit] || []).push(idx); });
    const hit = Object.values(bySuit).find((v) => v.length === 3);
    return hit || null;
  })();
  if (royal3) return holdOf(royal3, 'Three to the royal flush — hold the three high suited cards.');
  const straightDrawIdx = (() => {
    const uniq = [...new Set(nums)];
    for (const w of WINDOWS) {
      const have = w.filter((n) => uniq.includes(n));
      if (have.length === 4) {
        const hi = Math.max(...have), lo = Math.min(...have);
        const open = w.includes(hi + 1) && w.includes(lo - 1);
        return { idxs: cards.map((c, i) => i).filter((i) => have.includes(nums[i])), open };
      }
    }
    return null;
  })();
  if (straightDrawIdx && straightDrawIdx.idxs.length === 4 && straightDrawIdx.open) return holdOf(straightDrawIdx.idxs, 'Open-ended four to the straight — 8 outs at both ends.');
  if (straightDrawIdx && straightDrawIdx.idxs.length === 4) return holdOf(straightDrawIdx.idxs, 'Four to the straight — one-ended, but still the best draw left.');
  const highCards = cards.map((c, i) => i).filter((i) => nums[i] >= 11);
  if (highCards.length >= 3) return holdOf(highCards, 'Three or more high cards (Jacks or better) unsuited — hold the high cards and draw for a Jacks-or-better pair.');
  if (highCards.length >= 1) return holdOf(highCards, 'Hold the Jacks-or-better card(s) alone — nothing else is worth keeping.');
  return holdOf([], 'Nothing worth holding — draw five new cards.');
}

export function getCasinoHoldemHint(playerCards = [], communityCards = [], opts = {}) {
  const all = [...playerCards, ...communityCards];
  const nums = all.map((c) => rv(c.rank));
  const counts = rankCounts(all);
  const pairEntry = Object.entries(counts).find(([, n]) => n >= 2);
  const pairRank = pairEntry ? Number(pairEntry[0]) : 0;
  const holeTopCH = Math.max(0, ...playerCards.map((c) => rv(c.rank)));
  if (opts.isRigged) {
    if (pairRank >= 11) return { action: 'Call', reason: 'Rigged: the dealer qualifies with Jacks+ and the call is 3x — only Jacks or better is strong enough to call.' };
    if (pairRank >= 8 && isFlushDraw(all, 4)) return { action: 'Call', reason: 'Rigged: 8s–10s call only with a four-flush draw to go with the pair.' };
    if (pairRank >= 2) return { action: 'Fold', reason: 'Rigged: a pair below Jacks folds — the dealer qualifies with Jacks+ and the 3x call is too expensive for a small pair.' };
    if ((holeTopCH >= 13 || nums.includes(14)) && isFlushDraw(all, 4)) return { action: 'Call', reason: 'Rigged: Ace/King-high calls only with a four-flush draw — bare overcards fold against a 3x call.' };
    if (holeTopCH >= 13 || nums.includes(14)) return { action: 'Fold', reason: 'Rigged: bare Ace/King-high folds — the call is 3x and the dealer qualifies with Jacks+.' };
    return { action: 'Fold', reason: 'Rigged: nothing here calls a 3x bet against Jacks+ qualification — fold the Ante.' };
  }
  if (pairEntry) return { action: 'Call', reason: opts.isAdvantage ? 'Any pair calls — the dealer always qualifies on Advantage, and a made pair still wins most of those showdowns.' : opts.isUnfair ? 'Any pair calls — the dealer needs 8s+ to qualify on Unfair, so even a small pair stays ahead often.' : 'Any pair calls — a pair wins most qualifying showdowns.' };
  const holeTop = Math.max(0, ...playerCards.map((c) => rv(c.rank)));
  if (holeTop >= 13 || nums.includes(14)) {
    if (opts.isAdvantage && !isFlushDraw(all, 4) && !openEnded4(nums)) return { action: 'Fold', reason: 'Advantage: the dealer always qualifies, so bare Ace/King-high has no push equity — fold without a flush or open-ended straight draw.' };
    return { action: 'Call', reason: 'Ace-high or King-high (your Ace/King) — call; overcards make pairs on the turn and river often enough, and Ace/King-high push often when the dealer fails to qualify.' };
  }
  if (isFlushDraw(all, 4)) return { action: 'Call', reason: 'Four to a flush — call for the flush draw (9 clean outs).' };
  if (openEnded4(nums)) return { action: 'Call', reason: 'Open-ended straight draw — call; it completes at both ends.' };
  return { action: 'Fold', reason: 'Queen-high or worse with no pair, no flush draw and no open-ended straight draw — fold the Ante.' };
}

export function getRedDogHint(cards = [], spread = null, opts = {}) {
  const n = spread ?? Math.abs(rv(cards[1]?.rank) - rv(cards[0]?.rank)) - 1;
  if (n <= 0) return { action: 'Stand (push)', reason: 'Consecutive cards spread — the hand pushes with no raise.' };
  if (n === 1) return { action: 'Raise max', reason: 'A 1-card spread pays 5:1 — raise the full Ante.' };
  if (n === 2) return { action: 'Raise max', reason: opts.isRigged ? 'A 2-card spread pays 3:1 on Rigged — still raise the full Ante.' : 'A 2-card spread pays 4:1 — raise the full Ante.' };
  if (n === 3) return { action: 'Raise max', reason: 'A 3-card spread still pays 2:1 — the card lands inside about 47 times in 50, so raise the full Ante.' };
  if (opts.isUnfair && n >= 7) return { action: 'Stand (call)', reason: 'Unfair tables do not allow raising spreads of 7–11 — play the Ante only.' };
  if (opts.isAdvantage && n >= 7) return { action: 'Raise max', reason: 'Advantage allows raising 7–11 spreads up to 2x the Ante — the raise cap is 2x here, not 1x.' };
  if (opts.isRigged && n >= 4) return { action: 'Stand (call)', reason: `Spread of ${n} pays only 1:1 on Rigged — call and protect the Ante.` };
  return { action: 'Stand (call)', reason: `Spread of ${n} pays only 1:1 — call and keep the edge on the Ante.` };
}

export function getThreeCardHint(cards = [], opts = {}) {
  const nums = sortedNums(cards);
  const hi = nums[0], mid = nums[1], lo = nums[2];
  const counts = rankCounts(cards);
  const hasPair = Object.values(counts).some((n) => n >= 2);
  if (hasPair) return { action: 'Play', reason: 'Any pair plays — pairs win about a third of the time against Q-high qualification.' };
  if (hi === 12) {
    if (opts.isRigged) return (mid >= 11 && lo >= 9) ? { action: 'Play', reason: 'Rigged: the dealer qualifies King-high, so Queen-high plays only as a near-straight like Q-J-9 or better.' } : { action: 'Fold', reason: 'Rigged: the dealer qualifies King-high — Queen-high hands short of Q-J-9 fold.' };
    return (mid >= 6 && lo >= 4) ? { action: 'Play', reason: 'Q-6-4 or better plays — Q-6-4 is the weakest Queen-high hand worth playing (straight and flush outs carry it).' } : { action: 'Fold', reason: 'Queen-high weaker than Q-6-4 folds — you need at least Q-6-4 to play Queen-high.' };
  }
  if (hi >= 13) return { action: 'Play', reason: 'King-high or better always plays.' };
  return { action: 'Fold', reason: 'Weaker than Q-6-4 — fold; Queen-high needs at least Q-6-4 to be worth the Ante+Play.' };
}

export function getCaribbeanStudHint(cards = [], dealerUpcard = null, opts = {}) {
  const nums = sortedNums(cards);
  const counts = rankCounts(cards);
  const pair = Object.values(counts).some((n) => n >= 2);
  const pairsCount = Object.values(counts).filter((n) => n >= 2).length;
  const twoPairPlus = pairsCount >= 2 || Object.values(counts).some((n) => n >= 3);
  if (opts.isRigged) {
    if (twoPairPlus) return { action: 'Raise 2x', reason: 'Rigged: the dealer needs a pair to qualify and the Ante is lost under two pair — raise 2x only with two pair or better.' };
    return { action: 'Fold', reason: 'Rigged: with no qualifier advantage worth betting, only two pair or better raises — fold.' };
  }
  if (pair) return { action: 'Raise 2x', reason: 'Any pair or better raises the full 2x — you are ahead of most qualifying dealer hands.' };
  const top = Math.max(...nums, 0);
  const dr = dealerUpcard == null ? null : (typeof dealerUpcard === 'object' ? rv(dealerUpcard.rank) : rv(String(dealerUpcard)));
  const hasAKQ = [14, 13, 12].every((n) => nums.includes(n));
  const hasAKJ = [14, 13, 11].every((n) => nums.includes(n));
  if (dr != null && top === 14) {
    if (dr === 14 || dr === 13) {
      if (hasAKQ || hasAKJ) return opts.isAdvantage ? { action: 'Raise 1x', reason: 'Advantage: any Ace qualifies the dealer, so AKQ/AKJ vs an Ace/King upcard raises only 1x — no no-qualify payout to chase.' } : { action: 'Raise 2x', reason: 'Dealer shows Ace/King — raise 2x with AKQ or AKJ high; you beat the dealer when they pair below your Ace.' };
      return { action: 'Fold', reason: 'Dealer shows Ace/King — only AKQ or AKJ high raises here; fold the rest.' };
    }
    if (dr >= 2 && dr <= 12) {
      if (nums.includes(dr)) return { action: 'Raise 1x', reason: 'You hold a card matching the dealer upcard — raise 1x; it blocks their qualifying pair and pairs you.' };
      if (hasAKQ) {
        const fourth = [...nums].sort((a, b) => b - a)[3];
        if (fourth > dr) return { action: 'Raise 1x', reason: 'AKQ high and your fourth card beats the dealer upcard — raise 1x.' };
      }
      return { action: 'Fold', reason: 'Ace-high raises only with a card matching the dealer upcard, or AKQ with a fourth card over the upcard — fold.' };
    }
  }
  if (isFlushDraw(cards, 4)) return { action: 'Raise 1x', reason: 'Four to the flush — raise 1x for the draw.' };
  if (dr == null) {
    if (top === 14 && nums.filter((n) => n >= 10).length >= 4) return { action: 'Raise 2x', reason: 'Strong Ace-high with four high cards — raise 2x.' };
    if (top === 14) return { action: 'Raise 1x', reason: 'Ace-high — raise 1x.' };
    if (top === 13 && nums.filter((n) => n >= 11).length >= 3) return { action: 'Raise 1x', reason: 'King-high with three high cards — raise 1x.' };
  }
  return { action: 'Fold', reason: 'No pair and no raising Ace-high — fold.' };
}

export function getCasinoWarHint(playerCards = [], dealerCards = [], opts = {}) {
  const p = rv(playerCards[0]?.rank), d = rv(dealerCards[0]?.rank);
  if (p > d) return { action: 'Win', reason: 'Your card is higher — you win the round.' };
  if (p < d) return { action: 'Lose', reason: 'Dealer card is higher — no decision to make.' };
  if (opts.isUnfair) return { action: 'War', reason: 'Tie on Unfair — surrender is not offered here, so go to war or lose the bet.' };
  if (opts.isRigged) return { action: 'War', reason: 'Tie on Rigged — surrender gives up 75% of your bet, so war is the cheaper gamble.' };
  return { action: 'War or Surrender', reason: 'Tie — go to war if you want the full payout shot, surrender to lose only half.' };
}

export function getUthHint(playerCards = [], boardCards = [], streetInput = 'preflop', opts = {}) {
  const street = streetInput || 'preflop';
  const all = [...playerCards, ...boardCards];
  const nums = all.map((c) => rv(c.rank));
  const counts = rankCounts(all);
  const pairNums = Object.entries(counts).filter(([, n]) => n >= 2).map(([k]) => Number(k));
  const topPair = Math.max(...pairNums, 0);
  const flushDraw = isFlushDraw(all, 4);
  const hiddenFlush10 = (() => {
    const sc = {};
    all.forEach((c) => { sc[c.suit] = (sc[c.suit] || 0) + 1; });
    const suit = Object.entries(sc).find(([, n]) => n >= 4)?.[0];
    return suit ? playerCards.some((c) => c.suit === suit && rv(c.rank) >= 10) : false;
  })();
  const twoPairPlus = pairNums.length >= 2 || Object.values(counts).some((n) => n >= 3);
  if (street === 'preflop') {
    const holeNums = playerCards.map((c) => rv(c.rank));
    const hc = rankCounts(playerCards);
    const pairRank = Math.max(0, ...Object.entries(hc).filter(([, n]) => n >= 2).map(([k]) => Number(k)));
    const suited = playerCards.length === 2 && playerCards[0].suit === playerCards[1].suit;
    const hi = Math.max(...holeNums, 0), lo = Math.min(...holeNums, 0);
    const is4x =
      pairRank >= 3 ||
      holeNums.includes(14) ||
      (suited && hi === 13) ||
      (!suited && hi === 13 && lo >= 5) ||
      (suited && hi === 12 && lo >= 6) ||
      (!suited && hi === 12 && lo >= 8) ||
      (suited && hi === 11 && lo >= 8) ||
      (hi === 11 && lo === 10);
    if (is4x) return { action: 'Play 4x', reason: '4x preflop: 33 or better, any Ace, K2 suited or better, K5 offsuit or better, Q6 suited / Q8 offsuit or better, J8 suited or better, or J-T offsuit.' };
    const is3x = pairRank === 2 || (suited && hi >= 11) || (hi >= 10 && lo >= 10) || (suited && hi - lo === 1 && lo >= 6) || (hi === 13 && lo >= 2);
    if (is3x) return { action: 'Play 3x', reason: 'Strong enough for 3x preflop (22, suited Broadway, two high cards, or suited connectors 6-7 or better) — below the 4x list but too strong to check.' };
    return { action: 'Check', reason: 'Preflop is 3x/4x or check — this hand is below the 3x/4x lists (33+, any Ace, K2s+, K5o+, Q6s+, Q8o+, J8s+, JTo), so check and see the flop free.' };
  }
  if (street === 'flop' || street === 'turn') {
    if (twoPairPlus) return (opts.isAdvantage && street === 'flop') ? { action: 'Play 3x', reason: 'Advantage allows a 3x bet on the flop — two pair or better takes the maximum 3x.' } : { action: 'Play 2x', reason: 'Two pair or better — bet 2x (flop/turn allow only 2x or check).' };
    if (topPair >= 3) return { action: 'Play 2x', reason: 'Pair of 3s or better — bet 2x; this hand is ahead of the dealer’s Ace/King qualification range often enough.' };
    if (flushDraw && hiddenFlush10) return { action: 'Play 2x', reason: 'Four to the flush with a hidden 10 or higher — bet 2x; the flush draw plus the overcard is worth the maximum bet on this street.' };
    return { action: 'Check', reason: '2x needs two pair or better, a pair of 3s or better, or four to a flush with a hidden 10+ — check and see the next card free.' };
  }
  // river: 1x or fold — no check exists.
  if (pairNums.length) return { action: 'Play 1x', reason: 'River: 1x with any pair — a pair beats Ace/King-high qualification hands, and 1x is the only bet available.' };
  const seen = new Set(all.map((c) => `${c.rank}${c.suit}`));
  const deck = [];
  for (const r of ['2','3','4','5','6','7','8','9','10','J','Q','K','A']) for (const su of ['s','h','d','c']) if (!seen.has(`${r}${su}`)) deck.push({ rank: r, suit: su });
  const boardCounts = rankCounts(boardCards);
  const qualifiesTop = (combo) => {
    const cc = { ...boardCounts };
    combo.forEach((cd) => { const v = rv(cd.rank); cc[v] = (cc[v] || 0) + 1; });
    if (Object.entries(cc).some(([k, n]) => n >= 2 && Number(k) >= 10)) return true;
    const sc = {};
    [...boardCards, ...combo].forEach((cd) => { sc[cd.suit] = (sc[cd.suit] || 0) + 1; });
    if (Object.values(sc).some((n) => n >= 5)) return true;
    const set = new Set([...boardCards, ...combo].map((cd) => rv(cd.rank)));
    return WINDOWS.some((w) => w.every((n) => set.has(n)));
  };
  let outs = 0;
  for (let i = 0; i < deck.length; i++) for (let j = i + 1; j < deck.length; j++) if (qualifiesTop([deck[i], deck[j]])) outs++;
  const riverTotal = deck.length * (deck.length - 1) / 2;
  const riverP = riverTotal ? outs / riverTotal : 0;
  const riverEv = 1 - 2 * riverP; // approx per 1x call: win vs non-beating dealer hand, lose vs qualifying winner
  const riverWhy = `Only ${outs} of ${riverTotal} dealer hands qualify and beat you (~${Math.round(riverP * 100)}%), so a 1x call is worth roughly ${fmtEv(riverEv)} per unit called.`;
  if (outs < 21) return { action: 'Play 1x', reason: `River: only ${outs} of the ${riverTotal} possible dealer hands qualify and beat you (under 21 outs) — call 1x; the dealer fails to qualify almost every time.`, ev: riverEv, whyEv: riverWhy };
  return { action: 'Fold', reason: `River is 1x or fold — no pair, and ${outs} dealer hands qualify and beat you (21+ outs), so folding loses less than calling 1x.`, ev: riverEv, whyEv: riverWhy };
}

export function getCrazy4Hint(cards = [], opts = {}) {
  const nums = cards.map((c) => rv(c.rank));
  const counts = rankCounts(cards);
  const maxMult = opts.maxMult ?? (Object.entries(counts).some(([k, n]) => n >= 2 && Number(k) >= 14) || Object.values(counts).filter((n) => n >= 2).length >= 2 ? 3 : 1);
  if (maxMult >= 3) return { action: 'Play 3x', reason: '3x is unlocked for this hand — always play the maximum 3x when eligible.' };
  if (maxMult === 2) return { action: 'Play 2x', reason: '3x is not unlocked here, but 2x is the maximum available — play 2x.' };
  const riggedC4 = opts.isRigged;
  const target = riggedC4 ? [14, 12, 11, 10] : [13, 12, 8, 4];
  let ok = false;
  if (cards.length === 4) ok = lexGe([...nums].sort((a, b) => b - a), target);
  else for (let drop = 0; drop < cards.length && !ok; drop++) {
    const sub = nums.filter((_, i) => i !== drop).sort((a, b) => b - a);
    if (sub.length === 4 && lexGe(sub, target)) ok = true;
  }
  if (ok) return { action: 'Play 1x', reason: riggedC4 ? 'A-Q-J-T or better (your best four cards) — play 1x; Rigged needs Broadway weight because the K-Q-8-4 hands no longer qualify for the cheaper raises.' : 'K-Q-8-4 or better (your best four cards) — play 1x; that spread of high cards makes enough pairs and straights to continue.' };
  return { action: 'Fold', reason: riggedC4 ? 'Below A-Q-J-T and 3x is not unlocked — fold everything else on Rigged.' : 'Below K-Q-8-4 and 3x is not unlocked — fold everything else.' };
}

export function getDjWildHint(cards = [], opts = {}) {
  const counts = rankCounts(cards);
  const wilds = cards.filter((c) => c.rank === '2' || (opts.isAdvantage && c.rank === 'Joker')).length;
  if (wilds >= 1) return { action: 'Raise 2x', reason: opts.isAdvantage ? 'A wild card (deuce or joker) pairs anything and can become a 4 or better — raise 2x.' : 'A wild deuce pairs anything and can become a 4 or better — raise 2x.' };
  if (wilds >= 3) return { action: 'Raise 2x', reason: 'Three wilds — raise 2x.' };
  const pairRanks = Object.entries(counts).filter(([, n]) => n >= 2).map(([k]) => Number(k));
  const best = Math.max(0, ...pairRanks);
  if (opts.isRigged) {
    const tripsPlus = Object.values(counts).some((n) => n >= 3);
    if (tripsPlus) return { action: 'Raise 2x', reason: 'Rigged has no joker in the deck — trips or better raises 2x.' };
    if (best >= 10) return { action: 'Raise 2x', reason: 'Rigged: the dealer qualifies with 10s or better, so only a pair of 10s+ raises.' };
    return { action: 'Fold', reason: 'Rigged: no joker and no wild help — pairs below 10s fold against the 10s+ qualifier.' };
  }
  if (best >= 5) return { action: 'Raise 2x', reason: `Pair of ${best}s or better — raise 2x.` };
  if (best === 4) {
    if (counts[3] === 1) return { action: 'Fold', reason: 'The one exception: a pair of 4s folds when exactly one unpaired side card is a single 3 — the 3 blocks trips/full-house outs. (Two 3s would be two pair — that raises.)' };
    return { action: 'Raise 2x', reason: 'Pair of 4s — raise 2x.' };
  }
  return { action: 'Fold', reason: best === 3 ? 'Pair of 3s or worse folds — only 44 or better raises.' : 'No pair and no wild deuce — fold.' };
}

export function getHighCardFlushHint(cards = [], opts = {}) {
  const flushLen = Math.max(0, ...Object.values(cards.reduce((m, c) => { m[c.suit] = (m[c.suit] || 0) + 1; return m; }, {})));
  const maxMult = opts.maxMult ?? (opts.isRigged ? 1 : opts.isAdvantage ? (flushLen >= 6 ? 4 : flushLen === 5 ? 3 : flushLen === 4 ? 2 : 1) : opts.isUnfair ? (flushLen >= 5 ? 2 : 1) : (flushLen >= 6 ? 3 : flushLen === 5 ? 2 : 1));
  const bySuit = {};
  cards.forEach((c) => { (bySuit[c.suit] = bySuit[c.suit] || []).push(rv(c.rank)); });
  const groups = Object.values(bySuit).sort((a, b) => b.length - a.length || Math.max(...b) - Math.max(...a));
  const best = groups[0] || [];
  if (best.length >= 4) return { action: `Raise ${maxMult}x`, reason: `A ${best.length}-card flush — always raise the maximum (${maxMult}x) when raising is optimal.` };
  const three = groups.find((g) => g.length === 3);
  if (three) {
    const top3 = [...three].sort((a, b) => b - a);
    const bar = opts.isRigged ? [13, 11, 9] : opts.isUnfair ? [12, 10, 8] : opts.isAdvantage ? [9, 7, 5] : [10, 8, 6];
    const barLabel = bar.map((n) => n); 
    if (lexGe(top3, bar)) return { action: `Raise ${maxMult}x`, reason: `Three-card flush of ${barLabel[0]}-${barLabel[1]}-${barLabel[2]} or better (this table's qualifier) — raise the maximum.` };
    return { action: 'Fold', reason: `Three-card flush weaker than ${barLabel[0]}-${barLabel[1]}-${barLabel[2]} — below this table's qualifier, so fold.` };
  }
  return { action: 'Fold', reason: 'No 4-card flush, and no qualifying 3-card flush — fold.' };
}

export function getLetItRideHint(cards = [], pulled = 0, opts = {}) {
  const nums = cards.map((c) => rv(c.rank));
  const counts = rankCounts(cards);
  const pairRank = Math.max(0, ...Object.entries(counts).filter(([, n]) => n >= 2).map(([k]) => Number(k)));
  const highCount = nums.filter((n) => n >= 10).length;
  const bySuit = {};
  cards.forEach((c) => { (bySuit[c.suit] = bySuit[c.suit] || []).push(rv(c.rank)); });
  const flushGroup = Object.values(bySuit).sort((a, b) => b.length - a.length)[0] || [];
  const flushDraw = flushGroup.length >= (pulled === 0 ? 3 : 4);
  const sfDraw = flushGroup.length === cards.length && cards.length >= 3 && distinctInWindow(flushGroup, Math.min(3, cards.length));
  const payMin = opts.isRigged ? 11 : opts.isAdvantage ? 8 : 10;
  if (pairRank >= payMin) return { action: pulled === 0 ? 'Play — keep all three bets in' : 'Play — keep all bets in', reason: opts.isRigged ? 'A paying pair (Jacks or better on Rigged) — never pull bets back; it stays in to the end.' : opts.isAdvantage ? 'A paying pair (8s or better on Advantage) — never pull bets back; it stays in to the end.' : 'A paying pair (10s or better) — never pull bets back; a paying pair stays in to the end.' };
  if (pulled === 0) {
    if (pairRank >= 2) return { action: 'Pull both bets back', reason: `A small pair (below ${payMin === 11 ? 'Jacks' : payMin === 8 ? '8s' : '10s'}) pays only when it improves — pull both optional bets back and play only for the pair.` };
    if (sfDraw) return { action: 'Pull one bet back', reason: 'Three to a straight flush — pull one bet back and keep one optional bet riding on the draw.' };
    if (highCount >= 3) return { action: 'Pull one bet back', reason: 'Three high cards (10s or better) — three shots at a paying pair, so pull one bet back and keep one in.' };
    return { action: 'Take all bets back', reason: 'No pair, no three to a straight flush and fewer than three high cards — take every bet back.' };
  }
  if (pairRank >= 2) return { action: 'Pull one bet back', reason: 'A small pair with one community card seen — pull one bet back; the pair alone does not justify both optional bets.' };
  if (flushDraw) return { action: 'Pull one bet back', reason: 'Four to the flush — pull one bet back and keep one optional bet on the flush draw.' };
  if (distinctInWindow(nums, 4) && nums.some((n) => n >= 10)) return { action: 'Pull one bet back', reason: 'Four to a straight with at least one high card — pull one bet back and keep one on the draw.' };
  if (highCount >= 3) return { action: 'Pull one bet back', reason: 'Three high cards — pull one bet back; three cards at a paying pair is enough to keep one optional bet in.' };
  return { action: 'Take all bets back', reason: 'Still no pair, no flush/straight draw and under three high cards — take every bet back.' };
}

export function getMississippiHint(cards = [], street = 1, opts = {}) {
  const nums = cards.map((c) => rv(c.rank));
  const counts = rankCounts(cards);
  const pairRank = Math.max(0, ...Object.entries(counts).filter(([, n]) => n >= 2).map(([k]) => Number(k)));
  let pts = 0;
  nums.forEach((n) => { pts += n >= 11 ? 2 : n >= 6 ? 1 : 0; });
  const winPairMin = opts.isRigged ? 12 : opts.isAdvantage ? 10 : 11;
  const pushPairMin = opts.isRigged ? 9 : opts.isUnfair ? 7 : 6;
  if (pairRank >= winPairMin) pts = Math.max(pts, 5);
  else if (pairRank >= pushPairMin) pts = Math.max(pts, 3);
  else if (pairRank >= 2) pts = Math.max(pts, 2);
  const hasHigh = nums.some((n) => n >= 11);
  const flush4 = isFlushDraw(cards, 4);
  const open4 = distinctInWindow(nums, 4);
  if (street === 1) {
    if (pairRank >= pushPairMin || pts >= 5) return { action: 'Bet 3x', reason: `Third street: ${pairRank >= pushPairMin ? `a pair of ${pairRank}s+ wins/pushes on this table` : `${pts} points`} (J–A = 2, 6–10 = 1, 2–5 = 0) — bet the maximum 3x.` };
    if (pts >= 3 || (pts === 2 && hasHigh)) return { action: 'Bet 1x', reason: 'Third street: 3+ points (or 2 points with a J-or-better card) — bet 1x; two points or less folds.' };
    return { action: 'Fold', reason: `Third street: under 3 points (J–A = 2, 6–10 = 1, 2–5 = 0; pairs of ${pushPairMin}s+ are 3 points${opts.isRigged ? ', and only Qs+ win outright on Rigged' : ''}) — fold.` };
  }
  if (street === 2) {
    if (pairRank >= pushPairMin || pts >= 6) return { action: 'Bet 3x', reason: `Fourth street: a pair of ${pushPairMin}s+ or 6+ points — the made-hand strength justifies the maximum 3x.` };
    if (pts >= 3 || pairRank >= 2 || flush4 || open4) return { action: 'Bet 1x', reason: 'Fourth street: 3+ points, any pair, four to a flush or four to a straight — bet 1x (no 2x option on this street).' };
    return { action: 'Fold', reason: 'Fourth street: under 3 points with no pair and no four-card draw — fold.' };
  }
  if (pairRank >= 2 || pts >= 3 || flush4 || open4) return { action: 'Bet 1x', reason: 'Fifth street: any pair, 3+ points, four to a flush or four to a straight — bet the final 1x (the fifth-street bet is 1x or fold).' };
  return { action: 'Fold', reason: 'Fifth street: no pair, under 3 points and no four-card draw — fold; the last bet is only 1x.' };
}

export function getPaiGowHint(cards = [], opts = {}) {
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
    if (opts.isAdvantage) return { action: 'Split pairs', reason: 'Advantage: copied hands push, so splitting two pairs one high / one low plays both pairs instead of burying one.' };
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
