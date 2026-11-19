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
import { Play, RotateCcw, X } from 'lucide-react';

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
    let superVal = clampBet(superRaw, currentBjTier.maxBet);
    let pushVal = clampBet(pushRaw, currentBjTier.maxBet);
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
    setDealerCards(revealed);
    const dealerHasBJ = revealed.length === 2 && calculateHandTotal(revealed).total === 21;
    let current = revealed;
    let guard = 0;
    while (dealerShouldHit(current, { isAdvantage }) && guard < 12) {
      current = [...current, draw()];
      guard += 1;
    }
    setTimeout(() => {
      setDealerCards(current);
      finish(finalHands, current, dealerHasBJ);
    }, 450);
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
    const next = nextHands.findIndex((h, i) => i > activeHand && !h.isNatural && !h.stood && !h.isBust && !h.isSurrendered);
    if (next === -1) {
      playDealer(nextHands);
    } else {
      setHands(nextHands);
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
        advance(copy);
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
      advance(copy);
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

  const chipRow = (setText, current) => (
    <div className="flex flex-wrap gap-1.5">
      {currentBjTier.chips.map((chip) => (
        <button
          key={chip}
          type="button"
          onClick={() => {
            const next = clampBet(current + chip, currentBjTier.maxBet);
            setText(next > 0 ? money(next) : '0');
          }}
          className={`w-11 h-11 rounded-full text-[10px] font-black border-2 transition-all ${
            selectedChip === chip
              ? 'bg-amber-400 text-black border-amber-200'
              : 'bg-[#0b2a20] text-amber-200 border-amber-600/60 hover:border-amber-300'
          }`}
        >
          {money(chip)}
        </button>
      ))}
      <button
        type="button"
        onClick={() => setText('0')}
        className="w-11 h-11 rounded-full text-[10px] font-black border-2 bg-rose-900/50 text-rose-200 border-rose-500/60"
      >
        Clear
      </button>
    </div>
  );

  const betBox = (label, text, setText, accent) => (
    <div className={`rounded-xl border-2 px-3 py-2 ${accent}`}>
      <div className="text-[10px] uppercase tracking-wide font-black text-teal-200/80">{label}</div>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={() => { if (text === '0') setText(''); }}
        onBlur={() => { if (!String(text).trim()) setText('0'); }}
        className="w-full bg-transparent text-amber-200 font-black text-lg outline-none"
      />
    </div>
  );

  const num = (txt) => parseInt(String(txt).replace(/[^0-9]/g, ''), 10) || 0;
  const showDealer = phase !== 'betting';

  return (
    <div className="w-full max-w-4xl mx-auto px-3 pb-6">
      <div className="flex items-center justify-between mb-3 text-xs font-bold text-teal-200/80">
        <span className="uppercase tracking-wide">Blackjack Switch · {mode}</span>
        <span>Bankroll {money(bankroll)}</span>
      </div>

      {showDealer && (
        <div className="rounded-2xl border border-teal-700/60 bg-[#062018] p-3 mb-3">
          <div className="text-[10px] uppercase font-black text-teal-300 mb-2">Dealer</div>
          <div className="flex gap-1.5 min-h-[70px] items-center">
            {dealerCards.map((c, i) => (
              <CardView key={`d-${i}`} card={c} hidden={c.hidden && phase !== 'dealer' && phase !== 'settled'} />
            ))}
            {summary && (
              <span className="ml-2 text-amber-300 font-black text-sm">{summary.dealerTotal}</span>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {hands.map((hand, i) => {
          const info = calculateHandTotal(hand.cards);
          const isActive = phase === 'action' && i === activeHand;
          const res = summary?.results?.[i];
          return (
            <div
              key={`h-${i}`}
              className={`rounded-2xl border-2 p-3 transition-all ${
                isActive ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_18px_rgba(245,158,11,0.35)]' : 'border-teal-700/60 bg-[#041819]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-black uppercase text-teal-300 mb-2">
                <span>Hand {i + 1}{hand.isSplit ? ' (split)' : ''}</span>
                <span className="text-amber-200">
                  {hand.cards.length ? info.total : '—'}
                  {hand.isDoubled ? ' · Doubled' : ''}
                </span>
              </div>
              <div className="flex gap-1.5 min-h-[70px] items-center flex-wrap">
                {hand.cards.map((c, ci) => (
                  <CardView key={`h${i}-${ci}`} card={c} />
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs font-bold">
                <span className="text-teal-200">Bet {money(hand.bet)}</span>
                {hand.isNatural && <span className="text-amber-300">Blackjack</span>}
                {res && (
                  <span className={res.net > 0 ? 'text-emerald-400' : res.net < 0 ? 'text-rose-400' : 'text-teal-200'}>
                    {res.outcome} {res.net > 0 ? `+${money(res.net)}` : res.net < 0 ? `-${money(-res.net)}` : ''}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {phase === 'betting' && (
        <div className="mt-3 rounded-2xl border border-teal-700/60 bg-[#041819] p-3 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {betBox('Main (each hand)', wagerText, setWagerText, 'border-cyan-500/60 bg-cyan-500/10')}
            {betBox('Super Match', superText, setSuperText, 'border-fuchsia-500/50 bg-fuchsia-500/10')}
            {betBox('Push 22', push22Text, setPush22Text, 'border-indigo-500/50 bg-indigo-500/10')}
          </div>
          <div className="text-[11px] text-teal-300/80 font-bold">
            Super Match pays on all four dealt cards · Push 22 pays 11:1 if the dealer finishes on 22
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {chipRow(setWagerText, num(wagerText))}
            <button
              type="button"
              onClick={handleRebet}
              className="ml-auto px-3 py-2 rounded-xl text-xs font-black bg-teal-800/70 text-teal-100 border border-teal-500/60"
            >
              <RotateCcw size={13} className="inline mr-1" /> Rebet
            </button>
            <button
              type="button"
              onClick={handleDeal}
              className="px-4 py-2 rounded-xl text-sm font-black bg-amber-400 text-black"
            >
              <Play size={14} className="inline mr-1" /> Deal [Enter]
            </button>
          </div>
          {error && <div className="text-rose-300 text-xs font-bold">{error}</div>}
        </div>
      )}

      {phase === 'switch' && (
        <div className="mt-3 rounded-2xl border border-teal-700/60 bg-[#041819] p-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-teal-200">
            {hasSwitched ? 'Cards switched.' : 'You may switch the top cards once.'}
          </span>
          <button
            type="button"
            onClick={handleSwitch}
            disabled={hasSwitched}
            className="px-3 py-2 rounded-xl text-xs font-black bg-teal-600 text-white disabled:opacity-40"
          >
            Switch [W]
          </button>
          <button
            type="button"
            onClick={startAction}
            className="ml-auto px-4 py-2 rounded-xl text-sm font-black bg-amber-400 text-black"
          >
            Play [Enter]
          </button>
        </div>
      )}

      {phase === 'action' && (
        <div className="mt-3 rounded-2xl border border-teal-700/60 bg-[#041819] p-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => act('hit')} disabled={!canAct} className="px-4 py-2 rounded-xl text-sm font-black bg-emerald-600 text-white disabled:opacity-40">
            Hit [H]
          </button>
          <button type="button" onClick={() => act('stand')} disabled={!canAct} className="px-4 py-2 rounded-xl text-sm font-black bg-teal-600 text-white disabled:opacity-40">
            Stand [S]
          </button>
          <button type="button" onClick={() => act('double')} disabled={!canDouble()} className="px-4 py-2 rounded-xl text-sm font-black bg-amber-500 text-black disabled:opacity-40">
            Double [D]
          </button>
          <button type="button" onClick={() => act('split')} disabled={!canSplit()} className="px-4 py-2 rounded-xl text-sm font-black bg-sky-600 text-white disabled:opacity-40">
            Split [P]
          </button>
          {isAdvantage && (
            <button type="button" onClick={() => act('surrender')} disabled={!canSurrender()} className="px-4 py-2 rounded-xl text-sm font-black bg-rose-700 text-white disabled:opacity-40">
              Surrender [R]
            </button>
          )}
        </div>
      )}

      {phase === 'dealer' && (
        <div className="mt-3 text-center text-amber-300 font-black text-sm py-2">Dealer plays…</div>
      )}

      {summary && (
        <div className="mt-3 rounded-2xl border border-teal-700/60 bg-[#041819] p-3 space-y-1">
          <div className="text-sm font-black text-amber-200">
            Round net {summary.net > 0 ? `+${money(summary.net)}` : summary.net < 0 ? `-${money(-summary.net)}` : money(0)}
          </div>
          <div className="text-xs font-bold text-teal-200">
            Main {summary.mainNet >= 0 ? `+${money(summary.mainNet)}` : `-${money(-summary.mainNet)}`} · Super Match {summary.superNet >= 0 ? `+${money(summary.superNet)}` : `-${money(-summary.superNet)}`} · Push 22 {summary.pushWon ? `WIN +${money(summary.pushNet)}` : summary.pushNet < 0 ? `-${money(-summary.pushNet)}` : money(0)}
          </div>
          <button
            type="button"
            onClick={handleNext}
            className="mt-2 px-4 py-2 rounded-xl text-sm font-black bg-amber-400 text-black"
          >
            Next Hand [Enter]
          </button>
        </div>
      )}

      {superResult && (
        <div className="mt-2 text-[11px] font-bold text-fuchsia-300">
          Super Match: {superResult.win ? superResult.label : `${superResult.label} — no pay`}
        </div>
      )}
    </div>
  );
}
