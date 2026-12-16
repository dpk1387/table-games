import { Key } from '@/lib/shortcut';
import HelpHintBanner from '@/components/casino/HelpHintBanner';
import { getBlackjackHint } from '@/lib/casino/helpHints';
import { parseBetInput, sideBetCap } from '@/lib/casino/bets';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CardView } from '@/lib/casino/cards';
import SideBetResultsModal from '@/components/casino/SideBetResultsModal';
import { create6DeckShoe, create8DeckShoe, calculateHandTotal, canSplitCards } from '@/lib/casino/cards';
import {
  dealerShouldHit,
  evaluatePush22,
  evaluateSuperMatch,
  isNaturalBlackjack,
  settleSwitchHand,
} from '@/lib/casino/blackjackswitch';

const DEALER_CARD_MS = 500;

const EMPTY_HAND = () => ({ cards: [], bet: 0, isDoubled: false, isSplit: false, isNatural: false, fromSplitAces: false });

export default function BlackjackSwitchGame({ ctx }) {
  const { bankroll, currentBjTier, heistMaxSideBet = null, heistQuarantined = false, isAdvantage, isUnfair, isRigged, money, recordRound, onPhaseChange, trackChallenge } = ctx;

  const [phase, setPhase] = useState('betting');
  const [wager, setWager] = useState(0);
  const [superBet, setSuperBet] = useState(0);
  const [push22Bet, setPush22Bet] = useState(0);
  const [wagerText, setWagerText] = useState('0');
  const [superText, setSuperText] = useState('0');
  const [push22Text, setPush22Text] = useState('0');
  const [selectedChip, setSelectedChip] = useState(/** @type {number | 'max' | 'clear'} */ (currentBjTier.chips[0]));
  const [hands, setHands] = useState([EMPTY_HAND(), EMPTY_HAND()]);
  const [dealerCards, setDealerCards] = useState([]);
  const [activeHand, setActiveHand] = useState(0);
  const [hasSwitched, setHasSwitched] = useState(false);
  const switchedRef = useRef(false);
  const preSwitchHandsRef = useRef(null);
  const postSwitchHandsRef = useRef(null);
  const [superResult, setSuperResult] = useState(null);
  const [summary, setSummary] = useState(null);
  const [sideRows, setSideRows] = useState([]);
  const [sideModalOpen, setSideModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [lastBets, setLastBets] = useState({ wager: 0, superBet: 0, push22Bet: 0 });
  const shoeRef = useRef([]);
  const dealerTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(dealerTimerRef.current), []);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);

  useEffect(() => {
    setSelectedChip(currentBjTier.chips[0]);
    setWager(0);
    setSuperBet(0);
    setPush22Bet(0);
    setWagerText('0');
    setSuperText('0');
    setPush22Text('0');
    setLastBets({ wager: 0, superBet: 0, push22Bet: 0 });
    setError('');
  }, [currentBjTier]);

  const draw = useCallback(() => {
    const decks = isUnfair && !isAdvantage ? 8 : 6;
    if (shoeRef.current.length < 20) {
      shoeRef.current = decks === 8 ? create8DeckShoe() : create6DeckShoe();
    }
    return shoeRef.current.pop();
  }, [isUnfair, isAdvantage]);

  const totalStaked = hands.reduce((sum, h) => sum + (h.bet || 0), 0);
  const lowChip = currentBjTier.chips[0];
  const baseSideMax = sideBetCap(currentBjTier, 75);
  const sideMax = typeof heistMaxSideBet === 'number' ? Math.max(0, Math.min(baseSideMax, heistMaxSideBet)) : baseSideMax;

  const parseAmount = parseBetInput;

  const clampBet = (raw, max) => {
    const step = lowChip;
    const floored = Math.floor(Math.max(0, raw) / step) * step;
    return Math.min(floored, Math.max(0, Math.floor(max / step) * step));
  };

  const applyMainWager = (nextVal) => {
    const clamped = clampBet(nextVal, Math.min(currentBjTier.maxBet, Math.floor(Math.max(0, bankroll - superBet - push22Bet) / 2)));
    setWager(clamped);
    setWagerText(clamped > 0 ? money(clamped) : '0');
    setError('');
  };

  const applySideWager = (sideKey, nextVal) => {
    const otherSide = sideKey === 'super' ? push22Bet : superBet;
    const avail = Math.max(0, bankroll - wager * 2 - otherSide);
    const clamped = clampBet(nextVal, Math.min(sideMax, avail));
    if (sideKey === 'super') {
      setSuperBet(clamped);
      setSuperText(clamped > 0 ? money(clamped) : '0');
    } else {
      setPush22Bet(clamped);
      setPush22Text(clamped > 0 ? money(clamped) : '0');
    }
    setError('');
  };

  const handleClickMainSpot = () => {
    if (phase !== 'betting') return;
    if (selectedChip === 'clear') {
      applyMainWager(0);
      return;
    }
    if (selectedChip === 'max') {
      applyMainWager(currentBjTier.maxBet);
      return;
    }
    const base = wager === 0 && selectedChip < currentBjTier.minBet ? currentBjTier.minBet : wager + selectedChip;
    applyMainWager(base);
  };

  const handleClickSideSpot = (sideKey) => {
    if (phase !== 'betting') return;
    const cur = sideKey === 'super' ? superBet : push22Bet;
    if (selectedChip === 'clear') {
      applySideWager(sideKey, 0);
      return;
    }
    if (selectedChip === 'max') {
      applySideWager(sideKey, sideMax);
      return;
    }
    applySideWager(sideKey, cur + selectedChip);
  };

  const handleMainInputChange = (val) => {
    if (phase !== 'betting') return;
    setWagerText(val);
    setWager(parseAmount(val));
    setError('');
  };

  const handleMainBlur = () => {
    const raw = parseAmount(wagerText);
    if (raw <= 0) {
      applyMainWager(0);
      return;
    }
    const withMin = Math.max(currentBjTier.minBet, raw);
    applyMainWager(withMin);
  };

  const handleSideInputChange = (sideKey, val) => {
    if (phase !== 'betting') return;
    const numVal = parseAmount(val);
    if (sideKey === 'super') {
      setSuperText(val);
      setSuperBet(numVal);
    } else {
      setPush22Text(val);
      setPush22Bet(numVal);
    }
    setError('');
  };

  const handleSideBlur = (sideKey) => {
    const raw = parseAmount(sideKey === 'super' ? superText : push22Text);
    if (raw <= 0) {
      applySideWager(sideKey, 0);
      return;
    }
    applySideWager(sideKey, Math.max(lowChip, raw));
  };

  const handleClearAllWagers = () => {
    if (phase !== 'betting') return;
    setWager(0);
    setSuperBet(0);
    setPush22Bet(0);
    setWagerText('0');
    setSuperText('0');
    setPush22Text('0');
    setError('');
  };

  const handleDoubleWagers = () => {
    if (phase !== 'betting') return;
    const nextMain = clampBet(wager * 2, currentBjTier.maxBet);
    const nextSuper = clampBet(superBet * 2, sideMax);
    const nextPush = clampBet(push22Bet * 2, sideMax);
    if (nextMain * 2 + nextSuper + nextPush > bankroll) {
      setError('Insufficient bankroll to double all wagers.');
      return;
    }
    setWager(nextMain);
    setSuperBet(nextSuper);
    setPush22Bet(nextPush);
    setWagerText(nextMain > 0 ? money(nextMain) : '0');
    setSuperText(nextSuper > 0 ? money(nextSuper) : '0');
    setPush22Text(nextPush > 0 ? money(nextPush) : '0');
    setError('');
  };

  const handleRebet = () => {
    if (phase !== 'betting' || !lastBets.wager) return;
    const totalNeeded = lastBets.wager * 2 + lastBets.superBet + lastBets.push22Bet;
    if (totalNeeded > bankroll) {
      setError('Not enough bankroll to repeat the last bet.');
      return;
    }
    setWager(lastBets.wager);
    setSuperBet(lastBets.superBet);
    setPush22Bet(lastBets.push22Bet);
    setWagerText(money(lastBets.wager));
    setSuperText(lastBets.superBet > 0 ? money(lastBets.superBet) : '0');
    setPush22Text(lastBets.push22Bet > 0 ? money(lastBets.push22Bet) : '0');
    setError('');
  };

  const handleDeal = () => {
    if (phase !== 'betting') return;
    const raw = parseAmount(wagerText) || wager;
    const base = clampBet(raw, currentBjTier.maxBet);
    if (base < currentBjTier.minBet) {
      setError(`Each hand needs at least ${money(currentBjTier.minBet)}.`);
      return;
    }
    if (base * 2 > bankroll) {
      setError('Bankroll must cover both equal main wagers.');
      return;
    }
    const superRaw = parseAmount(superText) || superBet;
    const pushRaw = parseAmount(push22Text) || push22Bet;
    let superVal = clampBet(superRaw, sideMax);
    let pushVal = clampBet(pushRaw, sideMax);
    const sideCap = Math.max(0, bankroll - base * 2);
    if (superVal + pushVal > sideCap) {
      pushVal = Math.min(pushVal, Math.max(0, sideCap - superVal));
      superVal = Math.min(superVal, sideCap);
    }
    if (superVal + pushVal + base * 2 > bankroll) {
      setError('Bankroll does not cover the main wagers and side bets.');
      return;
    }

    if (heistQuarantined) {
      if (superVal < sideMax || pushVal < sideMax) {
        setError(`Quarantine active: Maximum bet of ${money(sideMax)} is required on both Super Match and Push 22 side bets.`);
        return;
      }
    }

    setError('');
    setWager(base);
    setSuperBet(superVal);
    setPush22Bet(pushVal);
    setWagerText(money(base));
    setSuperText(superVal > 0 ? money(superVal) : '0');
    setPush22Text(pushVal > 0 ? money(pushVal) : '0');
    setLastBets({ wager: base, superBet: superVal, push22Bet: pushVal });

    const h1 = [draw(), draw()];
    const h2 = [draw(), draw()];
    const up = draw();
    const hole = { ...draw(), hidden: true };
    const superRes = superVal > 0 ? evaluateSuperMatch([...h1, ...h2], { isUnfair, isRigged }) : null;
    const dealtHands = [
      { ...EMPTY_HAND(), cards: h1, bet: base, isNatural: isNaturalBlackjack(h1) },
      { ...EMPTY_HAND(), cards: h2, bet: base, isNatural: isNaturalBlackjack(h2) },
    ];
    setDealerCards([up, hole]);
    setHands(dealtHands);
    setSuperResult(superRes);
    setSummary(null);
    setSideModalOpen(false);
    setHasSwitched(false);
    switchedRef.current = false;
    preSwitchHandsRef.current = null;
    postSwitchHandsRef.current = null;
    setActiveHand(0);
    // Dealer blackjack ends the round at once: no switch, no actions.
    const dealerHasNatural = calculateHandTotal([up, { ...hole, hidden: false }]).total === 21;
    if (dealerHasNatural) {
      const revealed = [up, { ...hole, hidden: false }];
      setDealerCards(revealed);
      finish(dealtHands, revealed, true, superRes);
      return;
    }
    setPhase('switch');
  };

  const handleSwitch = () => {
    if (phase !== 'switch' || hasSwitched) return;
    setHasSwitched(true);
    switchedRef.current = true;
    const [curA, curB] = hands;
    if (curA?.cards?.length >= 2 && curB?.cards?.length >= 2) {
      preSwitchHandsRef.current = [
        { cards: [...curA.cards], total: calculateHandTotal(curA.cards).total },
        { cards: [...curB.cards], total: calculateHandTotal(curB.cards).total },
      ];
      const nextACards = [curA.cards[0], curB.cards[1]];
      const nextBCards = [curB.cards[0], curA.cards[1]];
      postSwitchHandsRef.current = [
        { cards: nextACards, total: calculateHandTotal(nextACards).total },
        { cards: nextBCards, total: calculateHandTotal(nextBCards).total },
      ];
    }
    setHands((prev) => {
      const [a, b] = prev;
      if (a.cards.length < 2 || b.cards.length < 2) return prev;
      const aCards = [a.cards[0], b.cards[1]];
      const bCards = [b.cards[0], a.cards[1]];
      return [
        { ...a, cards: aCards, isNatural: isAdvantage && isNaturalBlackjack(aCards) },
        { ...b, cards: bCards, isNatural: isAdvantage && isNaturalBlackjack(bCards) },
      ];
    });
  };

  const finish = (finalHands, finalDealer, dealerHasBJ, superResOverride = null) => {
    const superRes = superResOverride ?? superResult;
    const results = finalHands.map((h) =>
      settleSwitchHand({
        hand: h,
        dealerCards: finalDealer,
        dealerHasBlackjack: dealerHasBJ,
        isAdvantage,
        isUnfair,
        isRigged,
        format: money,
      })
    );
    const mainNet = results.reduce((sum, r) => sum + r.net, 0);
    const superNet = superRes?.win ? superBet * superRes.multiplier : superBet > 0 ? -superBet : 0;
    const push = evaluatePush22(finalDealer, push22Bet);
    const pushNet = push22Bet > 0 ? (push.win ? push22Bet * push.multiplier : -push22Bet) : 0;
    const net = mainNet + superNet + pushNet;
    const enrichedHands = finalHands.map((h, i) => {
      const info = calculateHandTotal(h.cards);
      const outcome = results[i]?.outcome;
      const pre = preSwitchHandsRef.current?.[i];
      const post = postSwitchHandsRef.current?.[i];
      return {
        ...h,
        total: info.total,
        isSoft: info.isSoft,
        outcome,
        won: outcome === 'WIN' || outcome === 'BLACKJACK',
        push: outcome === 'PUSH',
        net: results[i]?.net ?? 0,
        doubled: Boolean(h.isDoubled),
        preSwitchCards: pre?.cards,
        preSwitchTotal: pre?.total,
        postSwitchCards: post?.cards,
        postSwitchTotal: post?.total,
      };
    });
    recordRound(net, mainNet, superNet + pushNet, {
      hands: enrichedHands,
      dealerCards: finalDealer,
      dealerTotal: calculateHandTotal(finalDealer).total,
      hasSwitched: switchedRef.current,
      preSwitchHands: preSwitchHandsRef.current,
      postSwitchHands: postSwitchHandsRef.current,
      wager: lastBets.wager,
      superBet,
      push22Bet,
      superResult: superRes,
      superNet,
      pushNet,
      pushWon: push.win,
      push22Win: push.win,
      mainNet,
      sideNet: superNet + pushNet,
    });
    trackChallenge?.({
      hands: finalHands.map((h, i) => {
        const info = calculateHandTotal(h.cards);
        const outcome = results[i]?.outcome;
        return {
          total: info.total,
          isSoft: info.isSoft,
          won: outcome === 'WIN' || outcome === 'BLACKJACK',
          push: outcome === 'PUSH',
          doubled: Boolean(h.isDoubled),
        };
      }),
      dealerTotal: calculateHandTotal(finalDealer).total,
      hasSwitched: switchedRef.current,
    });
    setSummary({
      results,
      mainNet,
      superNet,
      pushNet,
      net,
      dealerTotal: calculateHandTotal(finalDealer).total,
      pushWon: push.win,
    });
    const sideRows = [
      superBet > 0
        ? { key: 'super', label: 'Super Match', bet: superBet, net: superNet, note: superRes?.label ?? (superRes?.win ? `${superRes.multiplier}:1` : 'No match') }
        : null,
      push22Bet > 0
        ? { key: 'push22', label: 'Push 22', bet: push22Bet, net: pushNet, note: push.win ? `${push.multiplier}:1` : `Dealer ${push.total}` }
        : null,
    ].filter(Boolean);
    setSideRows(sideRows);
    setSideModalOpen(sideRows.length > 0);
    setPhase('settled');
  };

  const playDealer = (finalHands) => {
    setPhase('dealer');
    const revealed = dealerCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(revealed);
    const dealerHasBJ = revealed.length === 2 && calculateHandTotal(revealed).total === 21;

    const hasLivePlayerHand = finalHands.some((h) => {
      const info = calculateHandTotal(h.cards);
      return !h.isSurrendered && !info.isBust;
    });

    if (!hasLivePlayerHand && push22Bet <= 0) {
      finish(finalHands, revealed, dealerHasBJ);
      return;
    }

    let current = revealed;
    const drawOne = () => {
      if (!dealerShouldHit(current, { isAdvantage }) || current.length >= 12) {
        finish(finalHands, current, dealerHasBJ);
        return;
      }
      current = [...current, draw()];
      setDealerCards(current);
      dealerTimerRef.current = setTimeout(drawOne, DEALER_CARD_MS);
    };
    dealerTimerRef.current = setTimeout(drawOne, DEALER_CARD_MS);
  };

  const startAction = () => {
    if (phase !== 'switch') return;
    if (hands.every((h) => h.isNatural || calculateHandTotal(h.cards).total >= 21)) {
      playDealer(hands);
      return;
    }
    setPhase('action');
    const firstPlayable = hands.findIndex((h) => !h.isNatural && calculateHandTotal(h.cards).total < 21);
    setActiveHand(firstPlayable === -1 ? 0 : firstPlayable);
  };

  const advance = (nextHands) => {
    const closed = nextHands.map((h) =>
      h.stood || h.isNatural || h.isBust || h.isSurrendered || calculateHandTotal(h.cards).total >= 21
        ? { ...h, stood: true }
        : h
    );
    const next = closed.findIndex((h, i) => i > activeHand && !h.stood);
    setHands(closed);
    if (next === -1) {
      playDealer(closed);
    } else {
      setActiveHand(next);
    }
  };

  const handInfo = hands[activeHand] ? calculateHandTotal(hands[activeHand].cards) : { total: 0 };
  const canAct = phase === 'action' && hands[activeHand] && !hands[activeHand].isNatural && handInfo.total < 21;

  const act = (type) => {
    if (!canAct) return;
    const copy = hands.map((h) => ({ ...h, cards: [...h.cards] }));
    const hand = copy[activeHand];

    if (type === 'hit') {
      hand.cards.push(draw());
      const info = calculateHandTotal(hand.cards);
      if (info.isBust || info.total >= 21) {
        hand.stood = true;
        setHands(copy);
        if (info.isBust) {
          dealerTimerRef.current = setTimeout(() => advance(copy), 350);
        } else {
          advance(copy);
        }
      } else {
        setHands(copy);
      }
      return;
    }
    if (type === 'stand') {
      hand.stood = true;
      advance(copy);
      return;
    }
    if (type === 'double') {
      if (hand.cards.length !== 2) return;
      if (isUnfair && !isAdvantage && !(handInfo.isSoft === false && [9, 10, 11].includes(handInfo.total))) return;
      if (bankroll < totalStaked + hand.bet) return;
      hand.isDoubled = true;
      hand.bet += hand.bet;
      hand.cards.push(draw());
      hand.stood = true;
      if (calculateHandTotal(hand.cards).isBust) {
        setHands(copy);
        dealerTimerRef.current = setTimeout(() => advance(copy), 350);
      } else {
        advance(copy);
      }
      return;
    }
    if (type === 'surrender') {
      if (!isAdvantage || hand.cards.length !== 2) return;
      hand.isSurrendered = true;
      advance(copy);
      return;
    }
    if (type === 'split') {
      if (!canSplitCards(hand.cards[0], hand.cards[1]) || hand.cards.length !== 2) return;
      const splitsInPlay = copy.length;
      if (splitsInPlay >= 4) return;
      if (hand.isSplit && hand.fromSplitAces && !isAdvantage) return;
      const isAces = hand.cards[0].rank === 'A';
      if (isAces && !isAdvantage && hand.isSplit) return;
      if (!isAdvantage && isRigged) return;
      if (bankroll < totalStaked + hand.bet) return;
      const [c1, c2] = hand.cards;
      const newA = { ...EMPTY_HAND(), cards: [c1, draw()], bet: hand.bet, isSplit: true, fromSplitAces: isAces };
      const newB = { ...EMPTY_HAND(), cards: [c2, draw()], bet: hand.bet, isSplit: true, fromSplitAces: isAces };
      const rest = copy.slice(activeHand + 1);
      const before = copy.slice(0, activeHand);
      const nextHands = [...before, newA, newB, ...rest];
      if (isAces && !isAdvantage) {
        newA.stood = true;
        newB.stood = true;
      }
      setHands(nextHands);
      if (!(isAces && !isAdvantage)) setActiveHand(activeHand);
      else advance(nextHands);
    }
  };

  const handleNext = () => {
    if (phase !== 'settled') return;
    setPhase('betting');
    setHands([EMPTY_HAND(), EMPTY_HAND()]);
    setDealerCards([]);
    setSummary(null);
    setSuperResult(null);
    setSideModalOpen(false);
    setHasSwitched(false);
    setActiveHand(0);
    setWager(lastBets.wager);
    setSuperBet(lastBets.superBet);
    setPush22Bet(lastBets.push22Bet);
    setWagerText(lastBets.wager > 0 ? money(lastBets.wager) : '0');
    setSuperText(lastBets.superBet > 0 ? money(lastBets.superBet) : '0');
    setPush22Text(lastBets.push22Bet > 0 ? money(lastBets.push22Bet) : '0');
  };

  useEffect(() => {
    if (phase !== 'action') return;
    const current = hands[activeHand];
    if (!current || !current.cards.length) return;
    const info = calculateHandTotal(current.cards);
    if (!(current.isNatural || current.stood || current.isBust || info.total >= 21)) return;
    const copy = hands.map((h) => ({ ...h, cards: [...h.cards] }));
    copy[activeHand] = { ...copy[activeHand], stood: true };
    advance(copy);
  }, [phase, hands, activeHand]);

  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.contentEditable === 'true')) {
        if (e.key !== 'Enter') return;
        el.blur?.();
      }
      const key = e.key.toLowerCase();
      if (key === 'enter') {
        if (phase === 'betting') handleDeal();
        else if (phase === 'settled') handleNext();
        else if (phase === 'switch') startAction();
        e.preventDefault();
        return;
      }
      if (phase === 'betting' && key === 's') {
        e.preventDefault();
        handleRebet();
        return;
      }
      if (phase === 'switch' && key === 'w') handleSwitch();
      if (phase !== 'action') return;
      if (key === 'h') act('hit');
      if (key === 's') act('stand');
      if (key === 'd') act('double');
      if (key === 'p') act('split');
      if (key === 'r') act('surrender');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const canDouble = () =>
    canAct &&
    hands[activeHand]?.cards.length === 2 &&
    bankroll >= totalStaked + (hands[activeHand]?.bet || 0) &&
    (!(isUnfair && !isAdvantage) || (!handInfo.isSoft && [9, 10, 11].includes(handInfo.total)));

  const canSplit = () =>
    canAct &&
    canSplitCards(hands[activeHand]?.cards?.[0], hands[activeHand]?.cards?.[1]) &&
    hands[activeHand]?.cards.length === 2 &&
    hands.length < 4 &&
    bankroll >= totalStaked + (hands[activeHand]?.bet || 0) &&
    !(isRigged && !isAdvantage) &&
    !(hands[activeHand]?.fromSplitAces && !isAdvantage);

  const canSurrender = () => canAct && isAdvantage && hands[activeHand]?.cards.length === 2;

  const totalWager = wager * 2 + superBet + push22Bet;

  const renderChipHint = () =>
    selectedChip === 'clear' ? 'Tap to Clear' : selectedChip === 'max' ? 'Tap for MAX' : `+${money(selectedChip)}`;

  return (
    <div className="max-w-6xl mx-auto w-full my-2 sm:my-4 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0b3b34] via-[#08302a] to-[#04201c] border-4 sm:border-8 border-[#15544a] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-6 flex flex-col justify-between relative overflow-hidden text-white font-sans">
      {/* FELT HEADER */}
      <div className="text-center pointer-events-none select-none space-y-0.5 z-0 pt-1">
        <div className="text-amber-300 font-serif font-black tracking-wider sm:tracking-[0.25em] text-xs sm:text-base uppercase drop-shadow-md">
          BLACKJACK SWITCH PAYS {isAdvantage ? '3 TO 2' : '1 TO 1'} · PUSH ON {isRigged ? '22 & 23' : '22'}
        </div>
        <div className="text-teal-200 font-mono font-bold text-[10px] sm:text-xs tracking-wide sm:tracking-widest uppercase drop-shadow px-2">
          {isAdvantage ? 'DEALER DRAWS TO 16 AND STANDS ON ALL 17S' : 'DEALER DRAWS TO 16 AND HITS SOFT 17'}
        </div>
      </div>

      <div className="hidden sm:block absolute inset-x-8 top-16 h-72 border-t-2 border-dashed border-amber-400/30 rounded-t-full pointer-events-none" />

      {/* DEALER AREA */}
      <div className="text-center space-y-2 z-10 pt-3 sm:pt-6">
        {dealerCards.length > 0 && (
          <div className="space-y-1.5 animate-fade-in">
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
              {dealerCards.map((c, i) => (
                <CardView key={i} card={c} />
              ))}
            </div>
            <div className="text-xs font-mono font-black text-amber-300">
              Total: {calculateHandTotal(dealerCards).total}
            </div>
          </div>
        )}
      </div>

      {/* ERROR ALERT */}
      {error && (
        <div className="my-2 z-20 text-center animate-shake">
          <span className="inline-block px-5 py-2 rounded-xl bg-rose-900 border-2 border-rose-500 text-rose-100 font-bold text-xs shadow-2xl">
            ⚠️ {error}
          </span>
        </div>
      )}

      {/* RESULT BANNER */}
      {summary && (
        <div className="my-2 z-20 text-center animate-bounce">
          <span
            className={`inline-block px-6 py-2 rounded-2xl font-black text-base shadow-2xl border ${
              summary.net > 0
                ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.6)]'
                : summary.net < 0
                ? 'bg-rose-950 text-rose-200 border-rose-500'
                : 'bg-slate-800 text-slate-200 border-slate-600'
            }`}
          >
            {summary.net > 0 ? `Win +${money(summary.net)}` : summary.net < 0 ? `Lose -${money(Math.abs(summary.net))}` : 'Push'}
          </span>
        </div>
      )}

      {/* PLAYING AREA — TWO HANDS */}
      <div className={`w-full max-w-4xl mx-auto my-2 sm:my-3 z-10 grid grid-cols-1 ${hands.length >= 2 ? 'sm:grid-cols-2' : ''} gap-2.5 sm:gap-4`}>
        {hands.map((hand, i) => {
          const info = calculateHandTotal(hand.cards);
          const isActive = phase === 'action' && i === activeHand;
          const res = summary?.results?.[i];
          const sideBetConfig = i === 0
            ? { key: 'super', label: 'Super Match', payout: isRigged ? '25:1' : '40:1', val: superBet, text: superText }
            : i === 1
            ? { key: 'push', label: 'Push 22', payout: '11:1', val: push22Bet, text: push22Text }
            : null;

          return (
            <div
              key={`h-${i}`}
              className={`rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 border-2 transition-all flex flex-col justify-between relative ${
                phase === 'betting' ? 'min-h-[220px] sm:min-h-[260px]' : ''
              } ${
                isActive
                  ? 'border-amber-400 bg-[#0c3d33] ring-4 ring-amber-400/40 shadow-[0_0_30px_rgba(245,158,11,0.35)]'
                  : hand.cards.length
                  ? 'border-teal-600/80 bg-[#082e28]'
                  : wager > 0
                  ? 'border-amber-400/70 bg-[#082e28]/90 shadow-lg'
                  : 'border-teal-700/50 bg-[#06201c]/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-amber-300 pb-1.5 border-b border-teal-800/60">
                <span className="truncate">
                  Hand {i + 1}
                  {hand.isSplit ? ' (split)' : ''}
                </span>
                {(hand.cards.length > 0 || wager > 0) && (
                  <span className="font-mono text-teal-300 shrink-0">
                    Main Bet: {money(hand.cards.length ? hand.bet : wager)}
                  </span>
                )}
              </div>

              {phase === 'betting' ? (
                <div className="my-auto space-y-3 sm:space-y-4 text-center pt-2">
                  {sideBetConfig && (
                    <div className="flex items-center justify-center">
                      <div
                        onClick={() => handleClickSideSpot(sideBetConfig.key)}
                        className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 bg-[#072621] flex flex-col items-center justify-center shadow-lg cursor-pointer transition-all hover:scale-105 ${
                          sideBetConfig.val > 0
                            ? 'border-amber-400 ring-2 ring-amber-400/30'
                            : 'border-amber-400/60 hover:border-amber-300'
                        }`}
                        title={`Click to apply ${selectedChip === 'clear' ? 'Clear' : selectedChip === 'max' ? 'MAX' : money(selectedChip)} to ${sideBetConfig.label}`}
                      >
                        <span className="text-[7px] sm:text-[8px] font-black text-amber-300 uppercase leading-[1.05] px-1 text-center">
                          {sideBetConfig.label}
                        </span>
                        <span className="text-[8px] text-teal-300 font-bold">{sideBetConfig.payout}</span>
                        <input
                          type="text"
                          value={sideBetConfig.text}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleSideInputChange(sideBetConfig.key, e.target.value)}
                          onBlur={() => handleSideBlur(sideBetConfig.key)}
                          placeholder="0"
                          className="w-11 sm:w-12 bg-black/40 rounded text-center font-mono font-bold text-amber-300 text-[11px] sm:text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col items-center">
                    <div
                      onClick={handleClickMainSpot}
                      className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 bg-gradient-to-b from-[#0d4239] to-[#06241f] shadow-2xl flex flex-col items-center justify-center space-y-1 relative cursor-pointer transition-all hover:scale-105 ${
                        wager > 0
                          ? 'border-amber-400 ring-4 ring-amber-400/30'
                          : 'border-amber-400/70 hover:border-amber-300'
                      }`}
                      title={`Click to apply ${selectedChip === 'clear' ? 'Clear' : selectedChip === 'max' ? 'MAX' : money(selectedChip)} to Main Bet`}
                    >
                      <span className="text-[9px] font-black text-amber-300 uppercase tracking-widest">Main Bet</span>
                      <input
                        type="text"
                        value={wagerText}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleMainInputChange(e.target.value)}
                        onBlur={handleMainBlur}
                        placeholder="0"
                        className="w-18 sm:w-20 bg-black/40 border border-amber-400/40 rounded-lg py-0.5 text-center font-mono font-black text-amber-300 text-sm sm:text-base focus:outline-none focus:border-amber-300"
                      />
                      <span className="text-[8px] text-teal-200/80 font-bold">
                        {renderChipHint()}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap min-h-[74px] my-3">
                    {hand.cards.map((c, ci) => (
                      <CardView key={`h${i}-${ci}`} card={c} size="small" />
                    ))}
                  </div>

                  <div className="text-center flex items-center justify-center gap-1.5 flex-wrap text-xs font-mono font-bold min-h-[22px]">
                    <span className={info.isBust ? 'text-rose-400' : 'text-emerald-300'}>
                      {info.isBust ? `Bust (${info.total})` : `Total: ${info.total}`}
                    </span>
                    {hand.isDoubled && (
                      <span className="text-amber-300 text-[10px] px-1.5 rounded bg-amber-950 border border-amber-500/40">2x</span>
                    )}
                    {hand.isNatural && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-400/60 text-amber-300 font-black">
                        Blackjack
                      </span>
                    )}
                    {res && (
                      <span
                        className={`px-1.5 py-0.5 rounded font-extrabold ${
                          res.net > 0
                            ? 'bg-emerald-950 border border-emerald-500/40 text-emerald-300'
                            : res.net < 0
                            ? 'bg-rose-950 border border-rose-500/40 text-rose-300'
                            : 'bg-slate-800 border border-slate-600 text-slate-200'
                        }`}
                      >
                        {res.outcome} {res.net > 0 ? `+${money(res.net)}` : res.net < 0 ? `-${money(-res.net)}` : ''}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* BOTTOM ACTION BAR */}
      <div className="z-20 bg-[#06201c] p-2.5 sm:p-4 rounded-2xl border border-teal-700/80 shadow-2xl">
        {phase === 'betting' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-teal-300 mr-0.5">Chip:</span>
              {currentBjTier.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSelectedChip(chip)}
                  className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                    selectedChip === chip
                      ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                      : 'bg-teal-950 hover:bg-teal-900 text-teal-200 border-teal-700'
                  }`}
                >
                  {money(chip)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSelectedChip('max')}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  selectedChip === 'max'
                    ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                    : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60'
                }`}
              >
                MAX
              </button>
              <button
                type="button"
                onClick={() => setSelectedChip('clear')}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  selectedChip === 'clear'
                    ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg'
                    : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-700'
                }`}
              >
                CLEAR
              </button>

              <button
                type="button"
                onClick={handleClearAllWagers}
                disabled={totalWager === 0}
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Clear Wagers
              </button>
              <button
                type="button"
                onClick={handleRebet}
                disabled={lastBets.wager === 0}
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-teal-900 hover:bg-teal-800 text-teal-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Same Bet
              </button>
              <button
                type="button"
                onClick={handleDoubleWagers}
                disabled={totalWager === 0}
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-teal-900 hover:bg-teal-800 text-teal-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                2x Bets
              </button>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0 border-t sm:border-t-0 border-teal-800/50">
              <div className="text-left sm:text-right">
                <div className="text-[10px] text-slate-400 font-bold">Total Wager</div>
                <div className="text-sm sm:text-base font-black font-mono text-amber-300">{money(totalWager)}</div>
              </div>

              <button
                type="button"
                onClick={handleDeal}
                disabled={totalWager <= 0 || totalWager > bankroll}
                className="px-5 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm sm:text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
              >
                Deal Cards
              </button>
            </div>
          </div>
        )}

        {phase === 'switch' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="text-xs font-bold text-amber-300">
              {hasSwitched ? 'Cards switched — play the hands.' : "You may swap each hand's second card once."}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleSwitch}
                disabled={hasSwitched}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs sm:text-sm shadow disabled:opacity-40 cursor-pointer transition-transform active:scale-95"
              >
                Switch <Key>W</Key>
              </button>
              <button
                type="button"
                onClick={startAction}
                className="px-5 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95"
              >
                Play Hands <Key>Enter</Key>
              </button>
            </div>
          </div>
        )}

        {phase === 'action' && hands[activeHand] && <HelpHintBanner hint={getBlackjackHint(hands[activeHand].cards, dealerCards.find((c) => !c.hidden), { canDouble: hands[activeHand].cards.length === 2, canSurrender: isAdvantage && hands[activeHand].cards.length === 2, isRigged, isAdvantage, isSplitHand: hands[activeHand].isSplit })} />}
        {phase === 'action' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="text-xs font-bold text-amber-300">
              Hand {activeHand + 1} of {hands.length} · Playing (Total: {handInfo.total})
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => act('hit')}
                disabled={!canAct}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
              >
                Hit <Key>H</Key>
              </button>
              <button
                type="button"
                onClick={() => act('stand')}
                disabled={!canAct}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
              >
                Stand <Key>S</Key>
              </button>
              <button
                type="button"
                onClick={() => act('double')}
                disabled={!canDouble()}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
              >
                Double ({money(hands[activeHand]?.bet || 0)}) <Key>D</Key>
              </button>
              <button
                type="button"
                onClick={() => act('split')}
                disabled={!canSplit()}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
              >
                Split ({money(hands[activeHand]?.bet || 0)}) <Key>P</Key>
              </button>
              {isAdvantage && (
                <button
                  type="button"
                  onClick={() => act('surrender')}
                  disabled={!canSurrender()}
                  className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950 disabled:opacity-40 text-rose-300 border border-rose-500/40 font-bold text-xs cursor-pointer transition-colors"
                >
                  Surrender <Key>R</Key>
                </button>
              )}
            </div>
          </div>
        )}

        {(phase === 'dealer' || phase === 'settled') && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-slate-300 font-bold">
              {phase === 'dealer' ? 'Dealer Turn…' : 'Round Complete'}
              {phase === 'settled' && superResult && (
                <span className="block text-[10px] font-mono text-fuchsia-300 mt-0.5">
                  Super Match: {superResult.win ? superResult.label : `${superResult.label} — no pay`}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleNext}
              disabled={phase !== 'settled'}
              className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:opacity-40 text-black font-black text-sm sm:text-base shadow-xl cursor-pointer transition-transform active:scale-95"
            >
              Deal Next Hand
            </button>
          </div>
        )}
      </div>
      {sideModalOpen && phase === 'settled' && (
        <SideBetResultsModal
          rows={sideRows}
          net={sideRows.reduce((sum, r) => sum + (r.net || 0), 0)}
          money={money}
          onClose={() => setSideModalOpen(false)}
        />
      )}
    </div>
  );
}
