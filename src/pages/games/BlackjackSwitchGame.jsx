import { Key } from '@/lib/shortcut';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CardView } from '@/lib/casino/cards';
import { create6DeckShoe, create8DeckShoe, calculateHandTotal, canSplitCards } from '@/lib/casino/cards';
import {
  dealerShouldHit,
  evaluatePush22,
  evaluateSuperMatch,
  isNaturalBlackjack,
  settleSwitchHand,
} from '@/lib/casino/blackjackswitch';
import { Play, RotateCcw } from 'lucide-react';

const DEALER_CARD_MS = 420;

const EMPTY_HAND = () => ({ cards: [], bet: 0, isDoubled: false, isSplit: false, isNatural: false, fromSplitAces: false });

export default function BlackjackSwitchGame({ ctx }) {
  const { bankroll, currentBjTier, isAdvantage, isUnfair, isRigged, money, recordRound } = ctx;
  const mode = isRigged ? 'Rigged' : isUnfair ? 'Unfair' : isAdvantage ? 'Advantage' : 'Fair';

  const [phase, setPhase] = useState('betting');
  const [wager, setWager] = useState(0);
  const [superBet, setSuperBet] = useState(0);
  const [push22Bet, setPush22Bet] = useState(0);
  const [wagerText, setWagerText] = useState('0');
  const [superText, setSuperText] = useState('0');
  const [push22Text, setPush22Text] = useState('0');
  const [selectedChip, setSelectedChip] = useState(currentBjTier.chips[0]);
  const [activeBox, setActiveBox] = useState('main');
  const [hands, setHands] = useState([EMPTY_HAND(), EMPTY_HAND()]);
  const [dealerCards, setDealerCards] = useState([]);
  const [activeHand, setActiveHand] = useState(0);
  const [hasSwitched, setHasSwitched] = useState(false);
  const [actedThisRound, setActedThisRound] = useState(false);
  const [superResult, setSuperResult] = useState(null);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [lastBets, setLastBets] = useState({ wager: 0, superBet: 0, push22Bet: 0 });
  const shoeRef = useRef([]);
  const dealerTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(dealerTimerRef.current), []);

  useEffect(() => {
    setSelectedChip(currentBjTier.chips[0]);
  }, [currentBjTier]);

  const draw = useCallback(() => {
    const decks = isUnfair ? 8 : 6;
    if (shoeRef.current.length < 20) {
      shoeRef.current = decks === 8 ? create8DeckShoe() : create6DeckShoe();
    }
    return shoeRef.current.pop();
  }, [isUnfair]);

  const totalStaked = hands.reduce((sum, h) => sum + (h.bet || 0), 0);
  const lowChip = currentBjTier.chips[0];

  const clampBet = (raw, max) => {
    const step = lowChip;
    const floored = Math.floor(Math.max(0, raw) / step) * step;
    return Math.min(floored, Math.max(0, Math.floor(max / step) * step));
  };

  const handleDeal = () => {
    if (phase !== 'betting') return;
    const raw = parseInt(String(wagerText).replace(/[^0-9]/g, ''), 10) || wager;
    const base = clampBet(raw, currentBjTier.maxBet);
    if (base < currentBjTier.minBet) {
      setError(`Each hand needs at least ${money(currentBjTier.minBet)}.`);
      return;
    }
    if (base * 2 > bankroll) {
      setError('Bankroll must cover both equal main wagers.');
      return;
    }
    const superRaw = parseInt(String(superText).replace(/[^0-9]/g, ''), 10) || superBet;
    const pushRaw = parseInt(String(push22Text).replace(/[^0-9]/g, ''), 10) || push22Bet;
    const sideMax = currentBjTier.minBet * 75;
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
    setDealerCards([up, hole]);
    setHands([
      { ...EMPTY_HAND(), cards: h1, bet: base, isNatural: isNaturalBlackjack(h1) },
      { ...EMPTY_HAND(), cards: h2, bet: base, isNatural: isNaturalBlackjack(h2) },
    ]);
    setSuperResult(superVal > 0 ? evaluateSuperMatch([...h1, ...h2], { isUnfair, isRigged }) : null);
    setSummary(null);
    setHasSwitched(false);
    setActedThisRound(false);
    setActiveHand(0);
    setPhase('switch');
  };

  const handleSwitch = () => {
    if (phase !== 'switch' || hasSwitched) return;
    setHasSwitched(true);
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

  const startAction = () => {
    if (phase !== 'switch') return;
    // Both hands standing pat on a natural (or a 21) move straight to the dealer.
    if (hands.every((h) => h.isNatural || calculateHandTotal(h.cards).total >= 21)) {
      playDealer(hands);
      return;
    }
    setPhase('action');
    const firstPlayable = hands.findIndex((h) => !h.isNatural && calculateHandTotal(h.cards).total < 21);
    setActiveHand(firstPlayable === -1 ? 0 : firstPlayable);
  };

  const playDealer = (finalHands) => {
    setPhase('dealer');
    const revealed = dealerCards.map((c) => ({ ...c, hidden: false }));
    const dealerHasBJ = revealed.length === 2 && calculateHandTotal(revealed).total === 21;
    let current = revealed;
    const drawOne = () => {
      if (!dealerShouldHit(current, { isAdvantage }) || current.length >= 12) {
        // Give the last card a beat on screen before the round settles.
        dealerTimerRef.current = setTimeout(() => finish(finalHands, current, dealerHasBJ), DEALER_CARD_MS);
        return;
      }
      current = [...current, draw()];
      setDealerCards(current);
      dealerTimerRef.current = setTimeout(drawOne, DEALER_CARD_MS);
    };
    dealerTimerRef.current = setTimeout(drawOne, DEALER_CARD_MS);
  };

  const finish = (finalHands, finalDealer, dealerHasBJ) => {
    const results = finalHands.map((h) =>
      settleSwitchHand({
        hand: h,
        dealerCards: finalDealer,
        dealerHasBlackjack: dealerHasBJ,
        isAdvantage,
        isUnfair,
        isRigged,
      })
    );
    const mainNet = results.reduce((sum, r) => sum + r.net, 0);
    const superNet = superResult?.win ? superBet * superResult.multiplier : superBet > 0 ? -superBet : 0;
    const push = evaluatePush22(finalDealer, push22Bet);
    const pushNet = push22Bet > 0 ? (push.win ? push22Bet * push.multiplier : -push22Bet) : 0;
    const net = mainNet + superNet + pushNet;
    recordRound(net, mainNet, superNet + pushNet);
    setSummary({
      results,
      mainNet,
      superNet,
      pushNet,
      net,
      dealerTotal: calculateHandTotal(finalDealer).total,
      pushWon: push.win,
    });
    setPhase('settled');
  };

  const advance = (nextHands) => {
    // A hand that already sits on 21 or a natural has nothing left to decide; mark
    // it stood so the turn never parks on a hand with no legal action.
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
    setActedThisRound(true);
    const copy = hands.map((h) => ({ ...h, cards: [...h.cards] }));
    const hand = copy[activeHand];

    if (type === 'hit') {
      hand.cards.push(draw());
      const info = calculateHandTotal(hand.cards);
      if (info.isBust || info.total >= 21) {
        hand.stood = true;
        setHands(copy);
        // A bust card needs a moment on the felt before the dealer takes over.
        if (info.isBust) {
          dealerTimerRef.current = setTimeout(() => advance(copy), DEALER_CARD_MS);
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
      if (isUnfair && !(handInfo.isSoft === false && [9, 10, 11].includes(handInfo.total))) return;
      if (bankroll < totalStaked + hand.bet) return;
      hand.isDoubled = true;
      hand.bet += hand.bet;
      hand.cards.push(draw());
      hand.stood = true;
      if (calculateHandTotal(hand.cards).isBust) {
        setHands(copy);
        dealerTimerRef.current = setTimeout(() => advance(copy), DEALER_CARD_MS);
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
      if (!canSplitCards(hand.cards) || hand.cards.length !== 2) return;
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
      return;
    }
  };

  const handleNext = () => {
    if (phase !== 'settled') return;
    setPhase('betting');
    setHands([EMPTY_HAND(), EMPTY_HAND()]);
    setDealerCards([]);
    setSummary(null);
    setSuperResult(null);
    setHasSwitched(false);
    setActedThisRound(false);
    setActiveHand(0);
    setWager(lastBets.wager);
    setSuperBet(lastBets.superBet);
    setPush22Bet(lastBets.push22Bet);
    setWagerText(lastBets.wager > 0 ? money(lastBets.wager) : '0');
    setSuperText(lastBets.superBet > 0 ? money(lastBets.superBet) : '0');
    setPush22Text(lastBets.push22Bet > 0 ? money(lastBets.push22Bet) : '0');
  };

  const handleRebet = () => {
    if (phase !== 'betting' || !lastBets.wager) return;
    setWagerText(money(lastBets.wager));
    setSuperText(lastBets.superBet > 0 ? money(lastBets.superBet) : '0');
    setPush22Text(lastBets.push22Bet > 0 ? money(lastBets.push22Bet) : '0');
  };

  // Safety net: a swapped hand can land on 21 without being a natural. Auto-stand it
  // instead of leaving the table on a hand that has no legal action.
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
    (!isUnfair || (!handInfo.isSoft && [9, 10, 11].includes(handInfo.total)));

  const canSplit = () =>
    canAct &&
    canSplitCards(hands[activeHand]?.cards || []) &&
    hands[activeHand]?.cards.length === 2 &&
    hands.length < 4 &&
    bankroll >= totalStaked + (hands[activeHand]?.bet || 0) &&
    !(isRigged && !isAdvantage) &&
    !(hands[activeHand]?.fromSplitAces && !isAdvantage);

  const canSurrender = () => canAct && isAdvantage && hands[activeHand]?.cards.length === 2;

  const superMax = currentBjTier.minBet * 75;
  const betTargets = {
    main: { text: wagerText, set: setWagerText, max: currentBjTier.maxBet },
    super: { text: superText, set: setSuperText, max: superMax },
    push: { text: push22Text, set: setPush22Text, max: superMax },
  };

  const addChip = (boxKey, chip) => {
    const target = betTargets[boxKey] || betTargets.main;
    const next = clampBet(num(target.text) + chip, target.max);
    target.set(next > 0 ? money(next) : '0');
  };

  const chipRow = (
    <div className="flex flex-wrap gap-1">
      {currentBjTier.chips.map((chip) => (
        <button
          key={chip}
          type="button"
          onClick={() => setSelectedChip(chip)}
          className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs border transition-transform cursor-pointer ${
            selectedChip === chip
              ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
              : 'bg-teal-950 hover:bg-teal-900 text-teal-200 border-teal-700'
          }`}
        >
          {money(chip)}
        </button>
      ))}
    </div>
  );

  const betBox = (boxKey, label, text, setText, accent) => (
    <div
      className={`rounded-xl border-2 px-2.5 py-1.5 cursor-pointer ${accent} ${
        activeBox === boxKey ? 'ring-2 ring-amber-300/70' : ''
      }`}
      onClick={() => {
        setActiveBox(boxKey);
        if (selectedChip) addChip(boxKey, selectedChip);
      }}
    >
      <div className="text-[9px] sm:text-[10px] uppercase tracking-wide font-black text-teal-200/80 truncate">{label}</div>
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => {
          setActiveBox(boxKey);
          if (text === '0') setText('');
        }}
        onBlur={() => { if (!String(text).trim()) setText('0'); }}
        className="w-full bg-black/40 border border-amber-400/30 rounded-lg px-1 py-0.5 mt-0.5 text-amber-300 font-mono font-black text-sm focus:outline-none focus:border-amber-300"
      />
    </div>
  );

  const num = (txt) => parseInt(String(txt).replace(/[^0-9]/g, ''), 10) || 0;
  const showDealer = phase !== 'betting';
  const totalWager = num(wagerText) * 2 + num(superText) + num(push22Text);

  return (
    <div className="max-w-6xl mx-auto w-full my-2 sm:my-4 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0b3b34] via-[#08302a] to-[#04201c] border-4 sm:border-8 border-[#15544a] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-6 flex flex-col justify-between relative overflow-hidden text-white font-sans">
      {/* FELT HEADER */}
      <div className="text-center pointer-events-none select-none space-y-0.5 z-0 pt-1">
        <div className="text-amber-300 font-serif font-black tracking-wider sm:tracking-[0.25em] text-xs sm:text-base uppercase drop-shadow-md">
          BLACKJACK SWITCH PAYS 1 TO 1 · PUSH ON {isRigged ? '22 & 23' : '22'}
        </div>
        <div className="text-teal-200 font-mono font-bold text-[10px] sm:text-xs tracking-wide sm:tracking-widest uppercase drop-shadow px-2">
          {isAdvantage
            ? 'DEALER STANDS ON 17 · SWITCHED 21 IS A BLACKJACK · EARLY SURRENDER · HIT & RESPLIT ACES'
            : isUnfair
            ? '8 DECKS · DOUBLE HARD 9/10/11 · NATURAL PUSHES DEALER BLACKJACK'
            : isRigged
            ? '6 DECKS · H17 · NO DAS · PLAYER BLACKJACK PUSHES ON DEALER 22'
            : '6 DECKS · H17 · DOUBLE ANY 2 CARDS · DAS · SPLIT UP TO 4 HANDS'}
        </div>
        <div className="text-[9px] sm:text-[10px] font-mono text-teal-300/70">
          Switch each hand&apos;s second card once · Super Match + Push 22 side bets
        </div>
      </div>

      {/* DEALER AREA */}
      <div className="text-center space-y-2 z-10 pt-2 sm:pt-4">
        {showDealer ? (
          <div className="space-y-1.5 animate-fade-in">
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
              {dealerCards.map((c, i) => (
                <CardView
                  key={`d-${i}`}
                  card={c}
                  hidden={c.hidden && phase !== 'dealer' && phase !== 'settled'}
                />
              ))}
            </div>
            <div className="text-xs font-mono font-black text-amber-300">
              {summary ? `Total: ${summary.dealerTotal}` : phase === 'dealer' ? 'Dealer plays…' : 'Dealer'}
            </div>
          </div>
        ) : (
          <div className="text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-teal-300/60">
            Two equal main wagers · {mode} rules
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
        <div className="my-2 z-20 text-center">
          <span
            className={`inline-block px-5 sm:px-6 py-2 rounded-2xl font-black text-sm sm:text-base shadow-2xl border ${
              summary.net > 0
                ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.6)]'
                : summary.net < 0
                ? 'bg-rose-950 text-rose-200 border-rose-500'
                : 'bg-slate-800 text-slate-200 border-slate-600'
            }`}
          >
            Round net {summary.net > 0 ? `+${money(summary.net)}` : summary.net < 0 ? `-${money(-summary.net)}` : money(0)}
          </span>
          <div className="text-[11px] font-mono font-bold text-teal-200 mt-1">
            Main {summary.mainNet >= 0 ? `+${money(summary.mainNet)}` : `-${money(-summary.mainNet)}`} · Super Match{' '}
            {summary.superNet >= 0 ? `+${money(summary.superNet)}` : `-${money(-summary.superNet)}`} · Push 22{' '}
            {summary.pushWon ? `WIN +${money(summary.pushNet)}` : summary.pushNet < 0 ? `-${money(-summary.pushNet)}` : money(0)}
          </div>
        </div>
      )}

      {/* PLAYING AREA — TWO HANDS */}
      <div className="w-full max-w-2xl mx-auto my-2 sm:my-3 z-10 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
        {hands.map((hand, i) => {
          const info = calculateHandTotal(hand.cards);
          const isActive = phase === 'action' && i === activeHand;
          const res = summary?.results?.[i];
          return (
            <div
              key={`h-${i}`}
              className={`rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 border-2 transition-all flex flex-col gap-2 relative ${
                phase === 'betting' ? 'min-h-[150px] sm:min-h-[170px]' : ''
              } ${
                isActive
                  ? 'border-amber-400 bg-[#0c3d33] ring-4 ring-amber-400/40 shadow-[0_0_30px_rgba(245,158,11,0.35)]'
                  : hand.cards.length
                  ? 'border-teal-600/80 bg-[#082e28]'
                  : 'border-teal-700/50 bg-[#06201c]/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-amber-300 pb-1.5 border-b border-teal-800/60">
                <span className="truncate">
                  Hand {i + 1}
                  {hand.isSplit ? ' (split)' : ''}
                </span>
                <span className="font-mono text-teal-300 shrink-0">
                  {hand.cards.length ? `Main Bet: ${money(hand.bet)}` : 'Main Bet: —'}
                </span>
              </div>

              <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap min-h-[74px] my-auto">
                {hand.cards.length > 0 ? (
                  hand.cards.map((c, ci) => <CardView key={`h${i}-${ci}`} card={c} size="small" />)
                ) : (
                  <span className="text-[11px] font-bold text-teal-300/40 uppercase tracking-wider">
                    {phase === 'betting' ? 'Awaiting wager' : 'No cards'}
                  </span>
                )}
              </div>

              <div className="text-center flex items-center justify-center gap-1.5 flex-wrap text-xs font-mono font-bold min-h-[22px]">
                <span className={info.isBust ? 'text-rose-400' : 'text-emerald-300'}>
                  {hand.cards.length ? (info.isBust ? `Bust (${info.total})` : `Total: ${info.total}`) : 'Total: —'}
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
            </div>
          );
        })}
      </div>

      {/* BOTTOM ACTION BAR */}
      <div className="z-20 bg-[#06201c] p-2.5 sm:p-4 rounded-2xl border border-teal-700/80 shadow-2xl">
        {phase === 'betting' && (
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3">
            <div className="flex flex-col gap-2 w-full sm:max-w-lg">
              <div className="grid grid-cols-3 gap-2">
                {betBox('main', 'Main (each hand)', wagerText, setWagerText, 'border-cyan-500/60 bg-cyan-500/10')}
                {betBox('super', 'Super Match', superText, setSuperText, 'border-fuchsia-500/50 bg-fuchsia-500/10')}
                {betBox('push', 'Push 22', push22Text, setPush22Text, 'border-indigo-500/50 bg-indigo-500/10')}
              </div>
              {chipRow}
              <div className="text-[10px] text-teal-300/70 font-bold">
                Super Match settles on all four dealt cards · Push 22 pays 11:1 if the dealer finishes on 22
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3">
              <div className="text-left sm:text-right">
                <div className="text-[10px] text-teal-300/70 font-bold">Total Wager</div>
                <div className="text-sm sm:text-base font-black font-mono text-amber-300">{money(totalWager)}</div>
              </div>
              <button
                type="button"
                onClick={handleRebet}
                className="px-3 py-2 sm:py-2.5 rounded-xl bg-teal-900 hover:bg-teal-800 text-teal-100 font-bold text-xs shadow cursor-pointer"
              >
                <RotateCcw size={13} className="inline mr-1" /> Same Bet
              </button>
              <button
                type="button"
                onClick={handleDeal}
                disabled={totalWager <= 0 || totalWager > bankroll}
                className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-xs sm:text-sm shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-1.5"
              >
                <Play size={14} /> Deal Cards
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
                Double [{money((hands[activeHand]?.bet || 0))}] <Key>D</Key>
              </button>
              <button
                type="button"
                onClick={() => act('split')}
                disabled={!canSplit()}
                className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
              >
                Split [{money((hands[activeHand]?.bet || 0))}] <Key>P</Key>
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

        {phase === 'dealer' && (
          <div className="text-center text-amber-300 font-black text-sm py-1">Dealer plays…</div>
        )}

        {phase === 'settled' && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-teal-200 font-bold">
              Round Complete
              {superResult && (
                <span className="block text-[10px] font-mono text-fuchsia-300 mt-0.5">
                  Super Match: {superResult.win ? superResult.label : `${superResult.label} — no pay`}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm sm:text-base shadow-xl cursor-pointer transition-transform active:scale-95"
            >
              Deal Next Hand <Key>Enter</Key>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
