import { Key } from '@/lib/shortcut';
import { parseBetInput } from '@/lib/casino/bets';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CardView, create4DeckShoe, create6DeckShoe, create8DeckShoe, calculateHandTotal, getHiLoCountValue } from '@/lib/casino/cards';
import {
  DDM_SIDE_BETS,
  ddmDealerShouldHit,
  ddmRules,
  ddmSideBetMax,
  evaluateDdmPush22,
  evaluateDdmSideBet,
  pickDdmSideBets,
  settleDdmHand,
} from '@/lib/casino/doubledownmadness';
import SideBetResultsModal from '@/components/casino/SideBetResultsModal';

const DEALER_CARD_MS = 520;

const SIDE_LABELS = {
  push22: 'Push 22',
  matchmaker: 'Matchmaker',
  war: 'War is Madness',
  housemoney: 'House Money',
};

export default function DoubleDownMadnessGame({ ctx }) {
  const { bankroll, currentBjTier, heistSideBetSpots = null, heistMaxSideBet = null, heistQuarantined = false, isAdvantage, isUnfair, isRigged, money, recordRound, onPhaseChange, trackChallenge, activeChallengeId } = ctx;

  const opts = { isUnfair, isRigged, isAdvantage };
  const rules = ddmRules(opts);
  const isDdmSidesChallenge = activeChallengeId === 'ddm-sides';

  const [phase, setPhase] = useState('betting');
  const [wager, setWager] = useState(0);
  const [wagerText, setWagerText] = useState('0');
  const [sideBets, setSideBets] = useState({ push22: 0, matchmaker: 0, war: 0, housemoney: 0 });
  const [sideTexts, setSideTexts] = useState({ push22: '0', matchmaker: '0', war: '0', housemoney: '0' });
  const [offeredSides, setOfferedSides] = useState(() => (isDdmSidesChallenge ? ['housemoney', 'push22'] : pickDdmSideBets()));
  const [selectedChip, setSelectedChip] = useState(/** @type {number | 'max' | 'clear'} */ (currentBjTier.chips[0]));
  const [playerCards, setPlayerCards] = useState([]);
  const [dealerCards, setDealerCards] = useState([]);
  const [stake, setStake] = useState(0);
  const [doublesUsed, setDoublesUsed] = useState(0);
  const ddAfterHitRef = useRef(false);
  const ddInRangeRef = useRef(false);
  const doubleHistoryRef = useRef([]);
  const [startAce, setStartAce] = useState(false);
  const [sideResults, setSideResults] = useState([]);
  const [houseMoney, setHouseMoney] = useState(/** @type {any} */ (null));
  const [pressed, setPressed] = useState(0);
  const [insuranceBet, setInsuranceBet] = useState(0);
  const [insuranceTaken, setInsuranceTaken] = useState(/** @type {boolean | null} */ (null));
  const [summary, setSummary] = useState(/** @type {any} */ (null));
  const [sideRows, setSideRows] = useState([]);
  const [sideModalOpen, setSideModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [lastBets, setLastBets] = useState({ wager: 0, sides: { push22: 0, matchmaker: 0, war: 0, housemoney: 0 } });
  const shoeRef = useRef([]);
  const countRef = useRef(0);
  const [runningCount, setRunningCount] = useState(0);
  const dealerTimerRef = useRef(null);
  const dealingRef = useRef(false);
  const stateRef = useRef({ playerCards, dealerCards, stake, sideResults, insuranceBet, pressed, houseMoney });

  useEffect(() => {
    stateRef.current = { playerCards, dealerCards, stake, sideResults, insuranceBet, pressed, houseMoney };
  }, [playerCards, dealerCards, stake, sideResults, insuranceBet, pressed, houseMoney]);

  useEffect(() => () => clearTimeout(dealerTimerRef.current), []);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);

  useEffect(() => {
    setSelectedChip(currentBjTier.chips[0]);
    setWager(0);
    setSideBets({ push22: 0, matchmaker: 0, war: 0, housemoney: 0 });
    setSideTexts({ push22: '0', matchmaker: '0', war: '0', housemoney: '0' });
    setOfferedSides(isDdmSidesChallenge ? ['housemoney', 'push22'] : pickDdmSideBets());
    setLastBets({ wager: 0, sides: { push22: 0, matchmaker: 0, war: 0, housemoney: 0 } });
    setError('');
  }, [currentBjTier, isDdmSidesChallenge]);

  useEffect(() => {
    if (isDdmSidesChallenge) {
      setOfferedSides(['housemoney', 'push22']);
    }
  }, [isDdmSidesChallenge]);

  const draw = useCallback(() => {
    if (shoeRef.current.length < 30) {
      shoeRef.current = rules.decks === 8 ? create8DeckShoe() : rules.decks === 4 ? create4DeckShoe() : create6DeckShoe();
      countRef.current = 0;
      setRunningCount(0);
    }
    const card = shoeRef.current.pop();
    countRef.current += getHiLoCountValue(card);
    setRunningCount(countRef.current);
    return card;
  }, [rules.decks]);

  const lowChip = currentBjTier.chips[0];
  const sideCap = (key) => {
    const base = ddmSideBetMax(key, currentBjTier);
    const spotCap = heistSideBetSpots?.[key];
    const hCap = typeof spotCap === 'number' ? spotCap : heistMaxSideBet;
    return typeof hCap === 'number' ? Math.max(0, Math.min(base, hCap)) : base;
  };
  const parseAmount = parseBetInput;

  const clampBet = (raw, max) => {
    const step = lowChip;
    const floored = Math.floor(Math.max(0, raw) / step) * step;
    return Math.min(floored, Math.max(0, Math.floor(max / step) * step));
  };

  const sidesTotal = offeredSides.reduce((sum, key) => sum + (sideBets[key] || 0), 0);
  const totalWager = wager + sidesTotal;

  const applyMainWager = (nextVal) => {
    const avail = Math.max(0, bankroll - sidesTotal);
    const clamped = clampBet(nextVal, Math.min(currentBjTier.maxBet, avail));
    setWager(clamped);
    setWagerText(clamped > 0 ? money(clamped) : '0');
    setError('');
  };

  const applySideWager = (key, nextVal) => {
    const otherSides = sidesTotal - (sideBets[key] || 0);
    const avail = Math.max(0, bankroll - wager - otherSides);
    const clamped = clampBet(nextVal, Math.min(sideCap(key), avail));
    setSideBets((prev) => ({ ...prev, [key]: clamped }));
    setSideTexts((prev) => ({ ...prev, [key]: clamped > 0 ? money(clamped) : '0' }));
    setError('');
  };

  const handleClickMainSpot = () => {
    if (phase !== 'betting') return;
    if (selectedChip === 'clear') return applyMainWager(0);
    if (selectedChip === 'max') return applyMainWager(currentBjTier.maxBet);
    const base = wager === 0 && selectedChip < currentBjTier.minBet ? currentBjTier.minBet : wager + selectedChip;
    applyMainWager(base);
  };

  const handleClickSideSpot = (key) => {
    if (phase !== 'betting') return;
    const cur = sideBets[key] || 0;
    if (selectedChip === 'clear') return applySideWager(key, 0);
    if (selectedChip === 'max') return applySideWager(key, sideCap(key));
    applySideWager(key, cur + selectedChip);
  };

  const handleClearAllWagers = () => {
    if (phase !== 'betting') return;
    setWager(0);
    setSideBets({ push22: 0, matchmaker: 0, war: 0, housemoney: 0 });
    setWagerText('0');
    setSideTexts({ push22: '0', matchmaker: '0', war: '0', housemoney: '0' });
    setError('');
  };

  const handleRebet = () => {
    if (phase !== 'betting' || !lastBets.wager) return;
    const sides = lastBets.sides || {};
    const needed = lastBets.wager + Object.values(sides).reduce((a, b) => a + (b || 0), 0);
    if (needed > bankroll) {
      setError('Not enough bankroll to repeat the last bet.');
      return;
    }
    setWager(lastBets.wager);
    setSideBets(Object.fromEntries(offeredSides.map((key) => [key, sides[key] || 0])));
    setWagerText(money(lastBets.wager));
    setSideTexts({
      push22: sides.push22 > 0 ? money(sides.push22) : '0',
      matchmaker: sides.matchmaker > 0 ? money(sides.matchmaker) : '0',
      war: sides.war > 0 ? money(sides.war) : '0',
      housemoney: sides.housemoney > 0 ? money(sides.housemoney) : '0',
    });
    setError('');
  };

  const finishRound = (finalDealerCards, handCards, finalStake, sides, insBet) => {
    const dealerNatural = finalDealerCards.length === 2 && calculateHandTotal(finalDealerCards).total === 21;
    const main = settleDdmHand({
      cards: handCards,
      stake: finalStake,
      dealerCards: finalDealerCards,
      opts,
    });
    const mainNet = main.net;

    const insuranceNet = insBet > 0 ? (dealerNatural ? insBet * 2 : -insBet) : 0;

    const push22Entry = Array.isArray(sides)
      ? sides.find((r) => r.key === 'push22')
      : sides?.push22;
    let push22Net = 0;
    let push22Label = null;
    let push22Win = false;
    if (push22Entry && push22Entry.bet > 0) {
      const p = evaluateDdmPush22(finalDealerCards, opts);
      push22Win = Boolean(p.win);
      push22Net = p.win ? Math.round(push22Entry.bet * p.multiplier) : -push22Entry.bet;
      push22Label = p.win ? `Push 22 (${p.multiplier}:1)` : `Push 22 — dealer ${p.total}`;
    }

    const oneshotSideNet = stateRef.current.sideResults.reduce((sum, r) => sum + r.net, 0);
    const sideNet = oneshotSideNet + push22Net + insuranceNet;
    const net = mainNet + sideNet;

    recordRound(net, mainNet, sideNet, {
      main,
      playerCards: handCards,
      dealerCards: finalDealerCards,
      dealerTotal: calculateHandTotal(finalDealerCards).total,
      stake: finalStake,
      finalStake,
      doublesUsed,
      doubledStates: [...doubleHistoryRef.current],
      doubledAfterHit: ddAfterHitRef.current,
      sideBets: lastBets.sides,
      sideResults: stateRef.current.sideResults,
      offeredSides,
      featuredSideBets: offeredSides,
      insuranceBet: insBet,
      push22Net,
      push22Win,
      mainNet,
      sideNet,
    });
    {
      const dInfo = calculateHandTotal(finalDealerCards);
      const pInfo = calculateHandTotal(handCards);
      const hmWon = stateRef.current.sideResults.some((r) => r.key === 'housemoney' && r.win);

      trackChallenge?.({
        won: mainNet > 0,
        doublesUsed,
        doubledAfterHit: ddAfterHitRef.current,
        doubledInRange: ddInRangeRef.current,
        houseMoneyWin: Boolean(hmWon),
        push22Win: Boolean(push22Win),
        player21OrBj: Boolean(pInfo.total === 21 || main.natural),
        dealerBustWin: Boolean(mainNet > 0 && dInfo.isBust),
      });
    }
    setSummary({
      main,
      dealerTotal: calculateHandTotal(finalDealerCards).total,
      dealerNatural,
      mainNet,
      sideNet,
      net,
      insuranceNet,
      push22Net,
      push22Label,
      sideResults: stateRef.current.sideResults,
      dealerPushes: ddmDealerPushesSafe(finalDealerCards, opts),
    });
    const modalRows = stateRef.current.sideResults
      .filter((r) => r.key !== 'push22')
      .map((r) => ({
        key: r.key,
        label: r.label || SIDE_LABELS[r.key] || r.key,
        bet: r.bet,
        net: r.net || 0,
        note: r.pending ? 'open' : r.win ? `${r.multiplier}:1` : '',
      }));
    if (push22Entry && push22Entry.bet > 0) {
      modalRows.push({
        key: 'push22',
        label: 'Push 22',
        bet: push22Entry.bet,
        net: push22Net,
        note: push22Win ? 'Dealer 22' : `Dealer ${calculateHandTotal(finalDealerCards).total}`,
      });
    }
    if (insBet > 0) {
      modalRows.push({ key: 'insurance', label: 'Insurance', bet: insBet, net: insuranceNet, note: dealerNatural ? 'Dealer blackjack' : '' });
    }
    setSideRows(modalRows);
    setSideModalOpen(modalRows.some((r) => r.bet > 0));
    setPhase('settled');
    dealingRef.current = false;
  };

  const revealAndFinish = (finalCards = null) => {
    const dealerNow = finalCards || stateRef.current.dealerCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(dealerNow);
    finishRound(dealerNow, stateRef.current.playerCards, stateRef.current.stake, stateRef.current.sideResults, stateRef.current.insuranceBet);
  };

  const playDealer = () => {
    setPhase('dealer');
    let current = stateRef.current.dealerCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(current);
    const step = () => {
      if (!ddmDealerShouldHit(current, opts) || current.length >= 12) {
        finishRound(current, stateRef.current.playerCards, stateRef.current.stake, stateRef.current.sideResults, stateRef.current.insuranceBet);
        return;
      }
      current = [...current, draw()];
      setDealerCards(current);
      dealerTimerRef.current = setTimeout(step, DEALER_CARD_MS);
    };
    dealerTimerRef.current = setTimeout(step, DEALER_CARD_MS);
  };

  const closeHand = (cards = null) => {
    if (cards) {
      setPlayerCards(cards);
      stateRef.current.playerCards = cards;
    }
    playDealer();
  };

  const settleSideBetsAtDeal = (playerCard, dealerUp, sides) => {
    const results = [];
    offeredSides.forEach((key) => {
      const bet = sides[key] || 0;
      if (!bet) return;
      if (key === 'push22') {
        results.push({ key, bet, win: false, multiplier: 0, label: 'Push 22', net: 0, deferred: true });
        return;
      }
      const res = evaluateDdmSideBet(key, playerCard, dealerUp, opts);
      if (key === 'housemoney' && res.win) {
        results.push({ key, bet, win: true, multiplier: res.multiplier, label: res.label, net: 0, pending: true, winAmount: Math.round(bet * res.multiplier) });
        return;
      }
      results.push({ key, bet, win: res.win, multiplier: res.multiplier, label: res.label, net: res.win ? Math.round(bet * res.multiplier) : -bet });
    });
    return results;
  };

  const handleDeal = () => {
    if (phase !== 'betting' || dealingRef.current) return;
    const raw = parseAmount(wagerText) || wager;
    const base = clampBet(raw, currentBjTier.maxBet);
    if (base < currentBjTier.minBet) {
      setError(`Main wager needs at least ${money(currentBjTier.minBet)}.`);
      return;
    }
    const sides = {};
    let sidesSum = 0;
    offeredSides.forEach((key) => {
      const rawSide = parseAmount(sideTexts[key]) || sideBets[key] || 0;
      const val = clampBet(rawSide, sideCap(key));
      sides[key] = val;
      sidesSum += val;
    });
    if (base + sidesSum > bankroll) {
      setError('Bankroll does not cover the main wager and side bets.');
      return;
    }

    if (heistQuarantined) {
      for (const key of offeredSides) {
        const cap = sideCap(key);
        if ((sides[key] || 0) < cap) {
          setError(`Quarantine active: Maximum bet of ${money(cap)} is required on every side bet (${SIDE_LABELS[key] || key}).`);
          return;
        }
      }
    }

    setError('');
    dealingRef.current = true;
    setWager(base);
    setSideBets(sides);
    setLastBets({ wager: base, sides: { ...sides } });
    setStake(base);
    setDoublesUsed(0);
    ddAfterHitRef.current = false;
    ddInRangeRef.current = false;
    doubleHistoryRef.current = [];
    setPressed(0);
    setSummary(null);
    setInsuranceTaken(null);
    setInsuranceBet(0);
    setWagerText(money(base));
    const texts = { push22: '0', matchmaker: '0', war: '0', housemoney: '0' };
    offeredSides.forEach((key) => {
      texts[key] = sides[key] > 0 ? money(sides[key]) : '0';
    });
    setSideTexts(texts);

    const p1 = draw();
    const up = draw();
    const hole = { ...draw(), hidden: true };
    const startIsAce = p1.rank === 'A';
    const results = settleSideBetsAtDeal(p1, up, sides);
    const hmPending = results.find((r) => r.pending) || null;

    setPlayerCards([p1]);
    setDealerCards([up, hole]);
    setStartAce(startIsAce);
    setSideResults(results);
    setHouseMoney(hmPending);
    stateRef.current = {
      playerCards: [p1],
      dealerCards: [up, hole],
      stake: base,
      sideResults: results,
      insuranceBet: 0,
      pressed: 0,
      houseMoney: hmPending,
    };

    const dealerNatural = calculateHandTotal([up, { ...hole, hidden: false }]).total === 21;

    if (hmPending) {
      setPhase('housemoney');
      return;
    }
    if (up.rank === 'A' && Math.floor(base / 2) > 0 && bankroll - base - sidesSum >= Math.floor(base / 2)) {
      setPhase('insurance');
      return;
    }
    if (dealerNatural) {
      revealAndFinish([{ ...up, hidden: false }, { ...hole, hidden: false }]);
      return;
    }
    setPhase('action');
  };

  const resolveHouseMoney = (choice) => {
    if (phase !== 'housemoney' || !houseMoney) return;
    if (choice === 'press') {
      const amount = houseMoney.winAmount;
      setPressed((prev) => prev + amount);
      setStake((prev) => {
        stateRef.current.stake = prev + amount;
        return prev + amount;
      });
      setSideResults((prev) => prev.map((r) => (r.pending ? { ...r, pending: false, pressed: true, net: 0, label: `${r.label} → pressed` } : r)));
      stateRef.current.sideResults = stateRef.current.sideResults.map((r) =>
        r.pending ? { ...r, pending: false, pressed: true, net: 0, label: `${r.label} → pressed` } : r
      );
    } else {
      setSideResults((prev) => prev.map((r) => (r.pending ? { ...r, pending: false, net: r.winAmount, label: r.label } : r)));
      stateRef.current.sideResults = stateRef.current.sideResults.map((r) =>
        r.pending ? { ...r, pending: false, net: r.winAmount, label: r.label } : r
      );
    }
    setHouseMoney(null);
    stateRef.current.houseMoney = null;
    const up = stateRef.current.dealerCards[0];
    const hole = stateRef.current.dealerCards[1];
    const dealerNatural = calculateHandTotal([up, { ...hole, hidden: false }]).total === 21;
    if (up.rank === 'A' && bankroll - stateRef.current.stake - sidesTotal >= Math.floor(stateRef.current.stake / 2)) {
      setPhase('insurance');
      return;
    }
    if (dealerNatural) {
      revealAndFinish();
      return;
    }
    setPhase('action');
  };

  const resolveInsurance = (take) => {
    if (phase !== 'insurance') return;
    const amount = take ? Math.max(lowChip, Math.floor(stateRef.current.stake / 2)) : 0;
    setInsuranceTaken(take);
    setInsuranceBet(amount);
    stateRef.current.insuranceBet = amount;
    const up = stateRef.current.dealerCards[0];
    const hole = stateRef.current.dealerCards[1];
    const dealerNatural = calculateHandTotal([up, { ...hole, hidden: false }]).total === 21;
    if (dealerNatural) {
      revealAndFinish();
      return;
    }
    setPhase('action');
  };

  const canActNow = phase === 'action' && playerCards.length > 0;
  const cardsLocked = startAce && playerCards.length >= 2;
  const info = calculateHandTotal(playerCards);

  const act = (type) => {
    if (!canActNow) return;
    if (type === 'stand') {
      closeHand();
      return;
    }
    if (type === 'hit') {
      if (cardsLocked) return;
      const next = [...playerCards, draw()];
      setPlayerCards(next);
      stateRef.current.playerCards = next;
      const nextInfo = calculateHandTotal(next);
      if (nextInfo.isBust || nextInfo.total >= 21 || (rules.charlie && next.length >= 5) || (startAce && next.length >= 2)) {
        closeHand(next);
      }
      return;
    }
    if (type === 'double') {
      if (cardsLocked) return;
      if (doublesUsed >= rules.maxDoubles) return;
      if (rules.noDoubleHard9 && !info.isSoft && info.total === 9) return;
      if (bankroll < stake) return;
      const nextStake = stake * 2;
      const next = [...playerCards, draw()];
      setStake(nextStake);
      stateRef.current.stake = nextStake;
      setDoublesUsed(doublesUsed + 1);
      doubleHistoryRef.current.push({ total: info.total, isSoft: info.isSoft });
      if (playerCards.length > 1) ddAfterHitRef.current = true;
      // "Sweet Spot" counts a double taken on hard 9-11 or soft 12-18.
      if ((!info.isSoft && info.total >= 9 && info.total <= 11) || (info.isSoft && info.total >= 12 && info.total <= 18)) {
        ddInRangeRef.current = true;
      }
      setPlayerCards(next);
      stateRef.current.playerCards = next;
      const nextInfo = calculateHandTotal(next);
      if (nextInfo.isBust || nextInfo.total >= 21 || (rules.charlie && next.length >= 5) || (startAce && next.length >= 2)) {
        closeHand(next);
      }
    }
  };

  const canDouble = () =>
    canActNow &&
    !cardsLocked &&
    doublesUsed < rules.maxDoubles &&
    !(rules.noDoubleHard9 && !info.isSoft && info.total === 9) &&
    bankroll >= stake;

  const handleNext = () => {
    if (phase !== 'settled') return;
    setPhase('betting');
    setPlayerCards([]);
    setDealerCards([]);
    setSummary(null);
    setSideModalOpen(false);
    setSideResults([]);
    setHouseMoney(null);
    setPressed(0);
    setInsuranceBet(0);
    setInsuranceTaken(null);
    setStake(0);
    setDoublesUsed(0);
    setStartAce(false);
    setWager(lastBets.wager);
    setSideBets({ push22: 0, matchmaker: 0, war: 0, housemoney: 0 });
    setWagerText(lastBets.wager > 0 ? money(lastBets.wager) : '0');
    setSideTexts({
      push22: lastBets.sides.push22 > 0 ? money(lastBets.sides.push22) : '0',
      matchmaker: lastBets.sides.matchmaker > 0 ? money(lastBets.sides.matchmaker) : '0',
      war: lastBets.sides.war > 0 ? money(lastBets.sides.war) : '0',
      housemoney: lastBets.sides.housemoney > 0 ? money(lastBets.sides.housemoney) : '0',
    });
    setSideBets({ ...lastBets.sides });
    dealingRef.current = false;
  };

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
        e.preventDefault();
        return;
      }
      if (phase === 'insurance') {
        if (key === 'i' || key === 'y') resolveInsurance(true);
        if (key === 'n') resolveInsurance(false);
        return;
      }
      if (phase === 'housemoney') {
        if (key === 'c') resolveHouseMoney('collect');
        if (key === 'p') resolveHouseMoney('press');
        return;
      }
      if (phase === 'action') {
        if (key === 'h') act('hit');
        if (key === 's') act('stand');
        if (key === 'd') act('double');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const renderChipHint = () =>
    selectedChip === 'clear' ? 'Tap to Clear' : selectedChip === 'max' ? 'Tap for MAX' : `+${money(selectedChip)}`;

  const sidePayoutLabel = (key) => {
    if (key === 'push22') return `${rules.push22Pay}:1`;
    if (key === 'matchmaker') return `${isRigged && !isAdvantage ? 30 : isUnfair && !isAdvantage ? 40 : 50}:1`;
    if (key === 'war') return isAdvantage ? '1:1 · Tie 1:2' : '1:1';
    return `${isUnfair && !isRigged && !isAdvantage ? 8 : 9}:1`;
  };

  const dealerInfo = calculateHandTotal(dealerCards);
  const dealerShownTotal = dealerCards.length > 1 ? dealerInfo.total : 0;

  return (
    <div className="max-w-6xl mx-auto w-full my-2 sm:my-4 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0e4422] via-[#0b381b] to-[#06200f] border-4 sm:border-8 border-[#15532b] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-6 flex flex-col justify-between relative overflow-hidden text-white font-sans">
      {/* FELT HEADER */}
      <div className="text-center pointer-events-none select-none space-y-0.5 z-0 pt-1">
        <div className="text-amber-300 font-serif font-black tracking-wider sm:tracking-[0.2em] text-xs sm:text-base uppercase drop-shadow-md">
          Double Down Madness Pays {rules.bjSuited === 1.5 ? '3 to 2' : '2 to 1'} Suited · {rules.bjUnsuited === 1.5 ? '3 to 2' : '6 to 5'} Unsuited · Dealer {rules.pushTotals.join(' & ')} Pushes
        </div>
        <div className="text-slate-200 font-mono font-bold text-[10px] sm:text-xs tracking-wide sm:tracking-widest uppercase drop-shadow px-2">
          {rules.decks} Decks · One Card To Start · Hit &amp; Double As Often As You Like · No Splits
        </div>
        {isAdvantage && (
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 pt-1 font-mono text-[10px] sm:text-xs font-bold">
            <span className="text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-lg border border-emerald-600/50">RC {runningCount}</span>
            <span className="text-sky-300 bg-sky-950/80 px-2 py-0.5 rounded-lg border border-sky-600/50">
              TC {(runningCount / Math.max(1, shoeRef.current.length / 52)).toFixed(1)}
            </span>
            <span className="text-amber-300 bg-amber-950/80 px-2 py-0.5 rounded-lg border border-amber-600/50">{shoeRef.current.length} cards</span>
          </div>
        )}
      </div>

      <div className="hidden sm:block absolute inset-x-8 top-16 h-72 border-t-2 border-dashed border-amber-400/30 rounded-t-full pointer-events-none" />

      {/* DEALER AREA */}
      <div className="text-center space-y-2 z-10 pt-3 sm:pt-6">
        <div className="space-y-1.5 animate-fade-in">
          <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap min-h-[80px]">
            {dealerCards.map((c, i) => (
              <CardView key={`d-${i}`} card={c} />
            ))}
          </div>
          {dealerShownTotal > 0 && (
            <div className="text-xs font-mono font-black text-amber-300">
              Total: {dealerShownTotal}
              {summary?.dealerPushes && <span className="ml-2 text-slate-400">· 22 push</span>}
            </div>
          )}
        </div>
      </div>

      {/* ERROR ALERT */}
      {error && (
        <div className="my-2 z-20 text-center">
          <span className="inline-block px-5 py-2 rounded-xl bg-rose-900 border-2 border-rose-500 text-rose-100 font-bold text-xs shadow-2xl">
            {error}
          </span>
        </div>
      )}

      {/* RESULT BANNER */}
      {summary && (
        <div className="my-2 z-20 text-center">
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
          <div className="text-[10px] sm:text-xs font-mono text-slate-300 mt-1 space-x-2">
            <span>{summary.main.outcome}</span>
            {summary.insuranceNet !== 0 && (
              <span>Insurance {summary.insuranceNet > 0 ? `+${money(summary.insuranceNet)}` : `-${money(-summary.insuranceNet)}`}</span>
            )}
            {summary.push22Label && <span>{summary.push22Label}</span>}
            {summary.sideResults
              .filter((r) => r.net !== 0)
              .map((r) => (
                <span key={r.key}>
                  {r.label} {r.net > 0 ? `+${money(r.net)}` : `-${money(-r.net)}`}
                </span>
              ))}
          </div>
        </div>
      )}

      {/* HOUSE MONEY DECISION */}
      {phase === 'housemoney' && houseMoney && (
        <div className="my-2 z-20 text-center space-y-2">
          <div className="inline-block px-4 py-2 rounded-xl bg-emerald-950 border-2 border-emerald-500/60 text-emerald-200 font-bold text-xs">
            House Money: {houseMoney.label} — win {money(houseMoney.winAmount)}
          </div>
          <div className="flex items-center justify-center gap-2">
            <button type="button" onClick={() => resolveHouseMoney('collect')} className="px-4 py-2 rounded-xl bg-amber-400 text-black font-black text-xs cursor-pointer hover:brightness-110">
              Collect {money(houseMoney.winAmount)} <Key>C</Key>
            </button>
            <button type="button" onClick={() => resolveHouseMoney('press')} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs cursor-pointer hover:bg-emerald-500">
              Press Onto Main Bet <Key>P</Key>
            </button>
          </div>
        </div>
      )}

      {/* INSURANCE DECISION */}
      {phase === 'insurance' && (
        <div className="my-2 z-20 text-center space-y-2">
          <div className="inline-block px-4 py-2 rounded-xl bg-slate-900 border-2 border-slate-500/60 text-slate-200 font-bold text-xs">
            Dealer shows an Ace — insurance for {money(Math.max(lowChip, Math.floor(stake / 2)))}? Pays 2:1
          </div>
          <div className="flex items-center justify-center gap-2">
            <button type="button" onClick={() => resolveInsurance(true)} className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs cursor-pointer hover:bg-emerald-500">
              Take <Key>I</Key>
            </button>
            <button type="button" onClick={() => resolveInsurance(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 font-black text-xs cursor-pointer hover:bg-slate-700">
              Decline <Key>N</Key>
            </button>
          </div>
        </div>
      )}

      {/* PLAYER AREA */}
      <div className="z-10 mt-2">
        <div className={`rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 border-2 transition-all flex flex-col gap-2.5 sm:gap-3 ${
            phase === 'betting' ? 'min-h-[220px] sm:min-h-[260px] justify-between' : ''
          } ${
            canActNow
              ? 'border-amber-400 bg-[#0c361c] ring-4 ring-amber-400/40 shadow-[0_0_30px_rgba(245,158,11,0.35)]'
              : phase === 'betting'
              ? 'border-emerald-700/50 bg-[#061d0e]/80'
              : 'border-emerald-600/80 bg-[#092b16]'
          }`}>
          <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-amber-300 pb-1.5 border-b border-emerald-800/60">
            <span className="truncate">Hand 1{startAce ? ' (Ace Start — one card only)' : ''}</span>
            {stake > 0 && (
              <span className="font-mono text-emerald-300 shrink-0">
                Main Bet: {money(stake)}
                {doublesUsed > 0 ? ` · ${doublesUsed} double${doublesUsed > 1 ? 's' : ''}` : ''}
              </span>
            )}
          </div>

          {phase === 'betting' ? (
            <div className="my-auto space-y-3 sm:space-y-4 text-center pt-2">
              <div className="flex items-center justify-center gap-3 sm:gap-4 flex-wrap">
                {offeredSides.map((key) => (
                  <div key={key} className="flex items-center justify-center">
                    <div
                      onClick={() => handleClickSideSpot(key)}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 bg-[#0b2413] flex flex-col items-center justify-center shadow-lg cursor-pointer transition-all hover:scale-105 ${
                        sideBets[key] > 0 ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-amber-400/60 hover:border-amber-300'
                      }`}
                      title={`Click to apply ${selectedChip === 'clear' ? 'Clear' : selectedChip === 'max' ? 'MAX' : money(selectedChip)} to ${SIDE_LABELS[key]}`}
                    >
                      <span className="text-[7px] sm:text-[8px] font-black text-amber-300 uppercase leading-[1.05] px-1 text-center break-words">
                        {SIDE_LABELS[key]}
                      </span>
                      <span className="text-[8px] font-bold text-emerald-400">{sidePayoutLabel(key)}</span>
                      <input
                        type="text"
                        value={sideTexts[key]}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setSideTexts((prev) => ({ ...prev, [key]: e.target.value }))}
                        onBlur={() => applySideWager(key, parseAmount(sideTexts[key]))}
                        placeholder="0"
                        className="w-10 sm:w-12 bg-black/40 rounded text-center font-mono font-bold text-amber-300 text-[11px] sm:text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col items-center">
                <div
                  onClick={handleClickMainSpot}
                  className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 bg-gradient-to-b from-[#0d3b1f] to-[#072412] shadow-2xl flex flex-col items-center justify-center space-y-1 relative cursor-pointer transition-all hover:scale-105 ${
                    wager > 0 ? 'border-amber-400 ring-4 ring-amber-400/30' : 'border-amber-400/70 hover:border-amber-300'
                  }`}
                  title={`Click to apply ${selectedChip === 'clear' ? 'Clear' : selectedChip === 'max' ? 'MAX' : money(selectedChip)} to Main Bet`}
                >
                  <span className="text-[9px] font-black text-amber-300 uppercase tracking-widest">Main Bet</span>
                  <input
                    type="text"
                    value={wagerText}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setWagerText(e.target.value)}
                    onBlur={() => applyMainWager(parseAmount(wagerText))}
                    placeholder="0"
                    className="w-18 sm:w-20 bg-black/40 border border-amber-400/40 rounded-lg py-0.5 text-center font-mono font-black text-amber-300 text-sm sm:text-base focus:outline-none focus:border-amber-300"
                  />
                  <span className="text-[8px] font-bold text-emerald-300/80">{renderChipHint()}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch justify-between">
              <div className="flex-1 min-w-0">
                <div className="p-2.5 sm:p-3 rounded-2xl border bg-[#0e2c18] border-emerald-700/60">
                  <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap min-h-[74px]">
                    {playerCards.map((c, i) => (
                      <CardView key={`p-${i}`} card={c} />
                    ))}
                  </div>
                  <div className="text-center mt-2 flex items-center justify-center gap-1.5 flex-wrap text-xs font-mono font-bold min-h-[22px]">
                    <span className={info.isBust ? 'text-rose-400' : 'text-emerald-300'}>
                      {info.isBust ? `Bust (${info.total})` : `Total: ${info.total}`}
                    </span>
                    {doublesUsed > 0 && (
                      <span className="text-amber-300 text-[10px] px-1.5 rounded bg-amber-950 border border-amber-500/40">
                        {doublesUsed} double{doublesUsed > 1 ? 's' : ''}
                      </span>
                    )}
                    {insuranceBet > 0 && (
                      <span className="text-slate-300 text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-500/40">
                        Insurance {money(insuranceBet)}
                      </span>
                    )}
                    {pressed > 0 && (
                      <span className="text-emerald-300 text-[10px] px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40">
                        Pressed {money(pressed)}
                      </span>
                    )}
                    {summary?.main?.outcome && (
                      <span
                        className={`px-1.5 py-0.5 rounded font-extrabold ${
                          summary.main.outcome === 'Win' || summary.main.outcome === 'Blackjack'
                            ? 'bg-emerald-950 border border-emerald-500/40 text-emerald-300'
                            : summary.main.outcome === 'Push'
                            ? 'bg-slate-800 border border-slate-600 text-slate-200'
                            : 'bg-rose-950 border border-rose-500/40 text-rose-300'
                        }`}
                      >
                        {summary.main.outcome}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {offeredSides.some((k) => (sideBets[k] || 0) > 0) && (
                <div className="w-full sm:w-40 shrink-0 bg-[#061e0e] border border-amber-500/30 rounded-2xl p-2.5 text-[11px] space-y-1.5">
                  <div className="font-extrabold text-amber-300 uppercase tracking-wider text-[10px] pb-1 border-b border-amber-500/20">
                    Side Bets
                  </div>
                  {offeredSides.map((key) => {
                    const bet = sideBets[key] || 0;
                    if (bet <= 0) return null;
                    const res = sideResults.find((r) => r.key === key);
                    return (
                      <div key={key} className="flex justify-between items-center gap-2 text-slate-300">
                        <span className="truncate">{SIDE_LABELS[key]}:</span>
                        {!res ? (
                          <span className="font-mono">{money(bet)}</span>
                        ) : res.pending ? (
                          <span className="text-emerald-300 font-black">+{money(res.winAmount)}</span>
                        ) : res.deferred ? (
                          <span className="text-slate-400 font-mono">open</span>
                        ) : res.win ? (
                          <span className="text-amber-300 font-black">+{money(Math.round(bet * res.multiplier))}</span>
                        ) : (
                          <span className="text-rose-400 font-bold">-{money(bet)}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ACTION BAR */}
      <div className="z-20 mt-2 bg-[#091a0e] p-2.5 sm:p-4 rounded-2xl border border-emerald-700/80 shadow-2xl">
        {phase === 'betting' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-emerald-300 mr-0.5">Chip:</span>
              {currentBjTier.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSelectedChip(chip)}
                  className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                    selectedChip === chip
                      ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                      : 'bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border-emerald-700'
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
                  selectedChip === 'clear' ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg' : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-700'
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
                className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-emerald-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Same Bet
              </button>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0 border-t sm:border-t-0 border-emerald-800/60">
              <div className="text-left sm:text-right">
                <div className="text-[10px] text-slate-400 font-bold">Total Wager</div>
                <div className="text-sm sm:text-base font-black font-mono text-amber-300">{money(totalWager)}</div>
              </div>
              <button
                type="button"
                onClick={handleDeal}
                disabled={totalWager <= 0 || totalWager > bankroll}
                className="px-5 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm sm:text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95"
              >
                Deal Cards <Key>Enter</Key>
              </button>
            </div>
          </div>
        )}

        {phase === 'action' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="text-xs font-bold text-amber-300">
              Total: {info.total} · Stake {money(stake)}
              {rules.maxDoubles !== Infinity && (
                <span className="text-emerald-300/80">
                  {' '}· {Math.max(0, rules.maxDoubles - doublesUsed)} double{Math.max(0, rules.maxDoubles - doublesUsed) === 1 ? '' : 's'} left
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => act('hit')}
                disabled={cardsLocked}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
              >
                Hit <Key>H</Key>
              </button>
              <button
                type="button"
                onClick={() => act('stand')}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
              >
                Stand <Key>S</Key>
              </button>
              <button
                type="button"
                onClick={() => act('double')}
                disabled={!canDouble()}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
              >
                Double ({money(stake)}) <Key>D</Key>
              </button>
            </div>
          </div>
        )}

        {(phase === 'dealer' || phase === 'settled') && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-amber-300 font-bold">{phase === 'dealer' ? 'Dealer Turn…' : 'Round Complete'}</div>
            <button
              type="button"
              onClick={handleNext}
              disabled={phase !== 'settled'}
              className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:opacity-40 text-black font-black text-sm sm:text-base shadow-xl cursor-pointer transition-transform active:scale-95"
            >
              Deal Next Hand <Key>Enter</Key>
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


// Kept outside the component so state updates never race the dealer peek.
function ddmDealerPushesSafe(dealerCards, opts) {
  const total = calculateHandTotal(dealerCards).total;
  const rules = ddmRules(opts);
  if (!rules.pushTotals.includes(total)) return false;
  if (rules.push22OnlySuited && total === 22) return dealerCards.every((c) => c.suit === dealerCards[0].suit);
  return true;
}
