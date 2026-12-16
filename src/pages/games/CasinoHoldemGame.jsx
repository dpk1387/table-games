import { Key } from '@/lib/shortcut';
import React, { useEffect, useRef, useState } from 'react';
import { CardView, CardSlot, create1DeckShoe } from '@/lib/casino/cards';
import { parseBetInput, roundUnits } from '@/lib/casino/bets';
import {
  CH_AA_ROWS,
  CH_ANTE_ROWS,
  evaluateCasinoHoldem,
  getChCallMultiplier,
  getChQualifyRank,
} from '@/lib/casino/casinoholdem';
import { Coins, Play, X } from 'lucide-react';
import HelpHintBanner from '@/components/casino/HelpHintBanner';
import { getCasinoHoldemHint } from '@/lib/casino/helpHints';

const RANK_LABEL = { 11: 'Jacks', 8: '8s', 4: '4s' };

const modeLabel = ({ isUnfair, isRigged, isAdvantage }) =>
  isRigged ? 'Rigged' : isUnfair ? 'Unfair' : isAdvantage ? 'Advantage' : 'Fair';

const payKey = ({ isUnfair, isRigged }) => (isRigged ? 'rigged' : isUnfair ? 'unfair' : 'fair');

export default function CasinoHoldemGame({ ctx }) {
  const {
    bankroll,
    currentChTier,
    heistMaxAa = null,
    heistMaxAnte = null,
    heistSideBetRequired = false,
    initialLastBets = null,
    isAdvantage,
    isRigged,
    isUnfair,
    money,
    onLastBetsChange = null,
    onSettle,
  } = ctx;
  const opts = { isUnfair, isRigged, isAdvantage };
  const callMult = getChCallMultiplier({ isRigged });
  const qualifyRank = getChQualifyRank(opts);
  const chipOptions = isUnfair ? [1, 5, 25, 100] : currentChTier.chips;

  const computeAnteCap = (room, needAaMatch = isRigged || heistSideBetRequired) => {
    const divisor = needAaMatch ? 2 + callMult : 1 + callMult;
    const bankrollCap = Math.max(0, Math.floor(Math.max(0, room) / divisor));
    const tierCap = Math.min(
      currentChTier.maxBet,
      typeof heistMaxAnte === 'number' ? heistMaxAnte : currentChTier.maxBet,
    );
    return Math.max(0, Math.min(bankrollCap, tierCap));
  };

  const computeAaCap = (anteVal, room = bankroll) => {
    const safeAnte = Math.max(0, Math.round(anteVal || 0));
    const rem = Math.max(0, Math.floor(Math.max(0, room) - safeAnte * (1 + callMult)));
    const baseCap = Math.max(0, Math.min(safeAnte, rem));
    if (typeof heistMaxAa === 'number') {
      return Math.max(0, Math.min(baseCap, Math.floor(heistMaxAa)));
    }
    return baseCap;
  };

  const resolveRestoredBets = (source) => {
    const room = Math.max(0, Math.floor(bankroll));
    const anteCap = computeAnteCap(room);
    let ante = Math.min(Math.max(0, Math.round(source?.ante || 0)), anteCap);
    if (ante > 0 && ante < currentChTier.minBet) ante = 0;
    const aaCap = computeAaCap(ante, room);
    const aa = (isRigged || heistSideBetRequired)
      ? aaCap
      : ante > 0
        ? Math.min(Math.max(0, Math.round(source?.aa || 0)), aaCap)
        : 0;
    return { ante, aa };
  };

  const initialRestored = initialLastBets?.ante > 0 ? resolveRestoredBets(initialLastBets) : { ante: 0, aa: 0 };

  const [selectedChip, setSelectedChip] = useState(/** @type {any} */ (chipOptions[0]));
  const [bets, setBets] = useState(initialRestored);
  const [inputTexts, setInputTexts] = useState(() => ({
    ante: initialRestored.ante > 0 ? money(initialRestored.ante) : '0',
    aa: initialRestored.aa > 0 ? money(initialRestored.aa) : '0',
  }));
  const [lastBets, setLastBets] = useState(() => ({
    ante: Math.max(0, Math.round(initialLastBets?.ante || 0)),
    aa: Math.max(0, Math.round(initialLastBets?.aa || 0)),
  }));
  const [stage, setStage] = useState('betting'); // betting | decision | showdown
  const [dealing, setDealing] = useState(false);
  const [playerCards, setPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [dealerCards, setDealerCards] = useState(/** @type {any[]} */ ([]));
  const [communityCards, setCommunityCards] = useState(/** @type {any[]} */ ([]));
  const [resultBanner, setResultBanner] = useState(/** @type {any} */ (null));
  const [error, setError] = useState('');
  const timersRef = useRef(/** @type {any[]} */ ([]));
  // Live mirrors of the wagers, so a shortcut pressed right after blurring a wager
  // box (Enter commits then deals) sees the committed amount instead of stale state.
  const betsRef = useRef(initialRestored);

  useEffect(() => {
    setSelectedChip(chipOptions[0]);
  }, [currentChTier.id]);

  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout);
  }, []);

  const commitBets = (next) => {
    betsRef.current = next;
    setBets(next);
    setInputTexts({ ante: next.ante > 0 ? money(next.ante) : '0', aa: next.aa > 0 ? money(next.aa) : '0' });
  };

  useEffect(() => {
    if (isRigged && betsRef.current.ante > 0 && betsRef.current.aa !== betsRef.current.ante) {
      const aaCap = computeAaCap(betsRef.current.ante, bankroll);
      commitBets({ ante: betsRef.current.ante, aa: aaCap });
    }
  }, [isRigged, bets.ante, bankroll]);

  const callCost = roundUnits(bets.ante * callMult);
  const totalWager = roundUnits(bets.ante + bets.aa);
  const maxAnte = computeAnteCap(bankroll);
  const resolveMaxAa = (anteVal) => computeAaCap(anteVal, bankroll);
  const maxAa = resolveMaxAa(bets.ante);

  useEffect(() => {
    if (stage !== 'betting' || dealing) return;
    const curAnte = betsRef.current.ante;
    const curAa = betsRef.current.aa;
    let nextAnte = curAnte;
    if (heistSideBetRequired && nextAnte > 0 && nextAnte < currentChTier.minBet) {
      nextAnte = clampAnte(currentChTier.minBet);
    } else if (nextAnte > maxAnte) {
      nextAnte = clampAnte(nextAnte);
    }
    const aaCap = resolveMaxAa(nextAnte);
    let nextAa = curAa;
    if (heistSideBetRequired) {
      nextAa = aaCap;
    } else if (nextAa > aaCap) {
      nextAa = aaCap;
    }
    if (nextAnte !== curAnte || nextAa !== curAa) {
      commitBets({ ante: nextAnte, aa: nextAa });
    }
  }, [heistMaxAnte, heistMaxAa, heistSideBetRequired, currentChTier.minBet, currentChTier.maxBet, stage, dealing, bankroll, maxAnte]);

  const clampAnte = (raw) => {
    let next = Math.max(0, Math.round(Number(raw) || 0));
    if (next > 0) next = Math.max(currentChTier.minBet, next);
    next = Math.min(next, maxAnte);
    if (next > 0 && next < currentChTier.minBet) next = 0;
    return next;
  };

  const setAnte = (raw) => {
    if (stage !== 'betting' || dealing) return;
    const next = clampAnte(raw);
    const aaCap = resolveMaxAa(next);
    const aa = (isRigged || heistSideBetRequired) ? aaCap : Math.min(betsRef.current.aa, aaCap);
    commitBets({ ante: next, aa });
    setError('');
  };

  const setAa = (raw) => {
    if (stage !== 'betting' || isRigged || dealing) return;
    const ante = betsRef.current.ante;
    const room = resolveMaxAa(ante);
    if (heistSideBetRequired) {
      commitBets({ ante, aa: room });
      return;
    }
    let next = Math.max(0, Math.round(Number(raw) || 0));
    if (next > 0) next = Math.max(currentChTier.chips[0], next);
    commitBets({ ante, aa: Math.min(next, room) });
  };

  const handleAnteBlur = () => {
    const parsed = parseBetInput(inputTexts.ante);
    setAnte(parsed || 0);
  };

  const handleAaBlur = () => {
    const parsed = parseBetInput(inputTexts.aa);
    setAa(parsed || 0);
  };

  const clearBet = (target) => {
    if (stage !== 'betting' || dealing) return;
    if (target === 'ante') setAnte(0);
    else setAa(0);
  };

  const addChip = (target) => {
    if (stage !== 'betting' || dealing) return;
    if (selectedChip === 'clear') {
      clearBet(target);
      return;
    }
    if (selectedChip === 'max') {
      if (target === 'ante') setAnte(maxAnte);
      else setAa(maxAa);
      return;
    }
    if (target === 'ante') setAnte(betsRef.current.ante + Number(selectedChip));
    else setAa(betsRef.current.aa + Number(selectedChip));
  };

  const handleClearAll = () => {
    if (stage !== 'betting' || dealing) return;
    commitBets({ ante: 0, aa: 0 });
    setError('');
  };

  const settle = (player, dealer, board, betsUsed, isFold) => {
    const flop = board.slice(0, 3);
    const callWager = isFold ? 0 : roundUnits(betsUsed.ante * callMult);
    const res = evaluateCasinoHoldem({
      playerCards: player,
      dealerCards: dealer,
      communityCards: board,
      flopCards: flop,
      ante: betsUsed.ante,
      call: callWager,
      aaBonus: betsUsed.aa,
      isFold,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
      isAdvantageMode: isAdvantage,
      format: money,
    });
    setResultBanner(res);
    onSettle({
      netProfit: res.netProfit,
      mainNetDelta: res.mainNet,
      sideNetDelta: res.sideNet,
      res,
      playerCards: player,
      dealerCards: dealer,
      communityCards: board,
      flopCards: flop,
      bets: { ante: betsUsed.ante, aa: betsUsed.aa, call: callWager },
      isFold,
    });
    return res;
  };

  const handleDeal = () => {
    if (stage !== 'betting' || dealing) return;
    const parsedAnte = clampAnte(parseBetInput(inputTexts.ante) || betsRef.current.ante);
    const parsedAaRaw = parseBetInput(inputTexts.aa);
    const aaCap = resolveMaxAa(parsedAnte);
    const resolvedAa = (isRigged || heistSideBetRequired)
      ? aaCap
      : parsedAnte > 0
        ? Math.min(Math.max(0, Math.round(parsedAaRaw || betsRef.current.aa)), aaCap)
        : 0;
    if (parsedAnte !== betsRef.current.ante || resolvedAa !== betsRef.current.aa) {
      commitBets({ ante: parsedAnte, aa: resolvedAa });
    }
    const { ante, aa } = betsRef.current;
    if (ante <= 0) {
      setError('Place an Ante bet to deal.');
      return;
    }
    if (roundUnits(ante + aa) > bankroll) {
      setError('Not enough chips to cover the Ante and AA Bonus.');
      return;
    }
    const needForCall = roundUnits(ante * (1 + callMult) + aa);
    if (needForCall > bankroll) {
      setError(`You need ${money(needForCall)} to Ante ${money(ante)} and call ${callMult}x.`);
      return;
    }
    setError('');
    const deck = create1DeckShoe();
    const player = deck.splice(0, 2);
    const dealer = deck.splice(0, 2).map((card) => ({ ...card, hidden: true }));
    const board = deck.splice(0, 5).map((card, idx) => (idx < 3 ? card : { ...card, hidden: true }));
    setPlayerCards([]);
    setDealerCards([]);
    setCommunityCards([]);
    const remembered = { ante, aa };
    setLastBets(remembered);
    onLastBetsChange?.(remembered);
    setResultBanner(null);
    setDealing(true);
    // Deal one card at a time: player, dealer, player, dealer, then the flop.
    const steps = [
      () => setPlayerCards([player[0]]),
      () => setDealerCards([dealer[0]]),
      () => setPlayerCards([player[0], player[1]]),
      () => setDealerCards([dealer[0], dealer[1]]),
      () => setCommunityCards([board[0]]),
      () => setCommunityCards([board[0], board[1]]),
      () => setCommunityCards(board),
    ];
    steps.forEach((step, idx) => {
      timersRef.current.push(setTimeout(step, 140 * (idx + 1)));
    });
    timersRef.current.push(setTimeout(() => {
      setDealing(false);
      setStage('decision');
    }, 140 * (steps.length + 1)));
  };

  const handleCall = () => {
    if (stage !== 'decision' || dealing) return;
    const call = roundUnits(betsRef.current.ante * callMult);
    if (call > bankroll) {
      setError('Not enough bankroll to call.');
      return;
    }
    setError('');
    setDealing(true);
    const revealed = dealerCards.map((card) => ({ ...card, hidden: false }));
    setDealerCards(revealed);
    // Turn, then river, then showdown.
    timersRef.current.push(setTimeout(() => {
      setCommunityCards((prev) => prev.map((card, idx) => (idx === 3 ? { ...card, hidden: false } : card)));
    }, 170));
    timersRef.current.push(setTimeout(() => {
      setCommunityCards((prev) => prev.map((card, idx) => (idx === 4 ? { ...card, hidden: false } : card)));
    }, 340));
    timersRef.current.push(setTimeout(() => {
      const board = communityCards.map((card) => ({ ...card, hidden: false }));
      settle(playerCards, revealed, board, betsRef.current, false);
      setDealing(false);
      setStage('showdown');
    }, 520));
  };

  const handleFold = () => {
    if (stage !== 'decision' || dealing) return;
    setError('');
    setDealing(true);
    const revealed = dealerCards.map((card) => ({ ...card, hidden: false }));
    const board = communityCards.map((card) => ({ ...card, hidden: false }));
    // Turn, then river, then dealer cards one at a time with animation.
    timersRef.current.push(setTimeout(() => {
      setCommunityCards((prev) => prev.map((card, idx) => (idx === 3 ? { ...card, hidden: false } : card)));
    }, 170));
    timersRef.current.push(setTimeout(() => {
      setCommunityCards((prev) => prev.map((card, idx) => (idx === 4 ? { ...card, hidden: false } : card)));
    }, 340));
    timersRef.current.push(setTimeout(() => {
      setDealerCards((prev) => prev.map((card, idx) => (idx === 0 ? { ...card, hidden: false } : card)));
    }, 510));
    timersRef.current.push(setTimeout(() => {
      setDealerCards(revealed);
    }, 680));
    timersRef.current.push(setTimeout(() => {
      settle(playerCards, revealed, board, betsRef.current, true);
      setDealing(false);
      setStage('showdown');
    }, 860));
  };

  const handleNextHand = () => {
    const restored = resolveRestoredBets(lastBets);
    commitBets(restored);
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setDealing(false);
    setPlayerCards([]);
    setDealerCards([]);
    setCommunityCards([]);
    setResultBanner(null);
    setStage('betting');
    setError('');
  };

  const handleRebet = () => {
    const restored = resolveRestoredBets(lastBets);
    if (restored.ante <= 0) {
      setError('Not enough bankroll to repeat the previous Ante and 2x Call.');
      return;
    }
    commitBets(restored);
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setDealing(false);
    setPlayerCards([]);
    setDealerCards([]);
    setCommunityCards([]);
    setStage('betting');
    setResultBanner(null);
    setError('');
  };

  // Keep one window listener for the life of the page: re-registering it on every render
  // dropped Enter presses that arrived while a focused wager box was blurring.
  const keyHandlerRef = useRef(/** @type {(e: KeyboardEvent) => void} */ (() => {}));
  keyHandlerRef.current = (event) => {
    const target = event.target;
    const tag = target?.tagName?.toUpperCase();
    if (tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
    if (tag === 'INPUT') {
      // Enter commits the typed amount and then runs the table shortcut, so keyboard
      // play keeps working while a wager box still has focus.
      if (event.key !== 'Enter') return;
      target.blur?.();
    }
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    // Stop a focused button from re-firing its click on Enter: the table shortcut wins.
    if (tag === 'BUTTON' && event.key === 'Enter') event.preventDefault();
    const key = event.key === 'Enter' ? 'enter' : event.key?.toUpperCase();
    if (key === 'enter') {
      event.preventDefault();
      if (stage === 'betting') handleDeal();
      else if (stage === 'decision' && !dealing) handleCall();
      else if (stage === 'showdown') handleNextHand();
      return;
    }
    if (stage === 'betting' && key === 'D') handleDeal();
    else if (stage === 'decision' && !dealing && key === 'C') handleCall();
    else if (stage === 'decision' && !dealing && key === 'F') handleFold();
    else if (stage === 'showdown' && key === 'N') handleNextHand();
    else if (stage === 'showdown' && key === 'R') handleRebet();
  };

  useEffect(() => {
    const onKey = (event) => keyHandlerRef.current(event);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const playerHand = resultBanner?.pHand;
  const dealerHand = resultBanner?.dHand;
  const aaPreview = resultBanner?.aaHand;
  const collect = resultBanner?.returns || 0;
  const net = resultBanner?.netProfit ?? 0;
  const tone = net > 0 ? 'text-emerald-300' : net < 0 ? 'text-rose-300' : 'text-amber-300';

  const betCircle = (target, label, hint, accent, hoverRing) => {
    const value = bets[target] || 0;
    const locked = target === 'aa' && isRigged;
    const armed = stage === 'betting' && !dealing && !locked;
    return (
      <div
        onClick={() => armed && addChip(target)}
        className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full border-[3px] flex flex-col items-center justify-center gap-0.5 shadow-lg transition-all shrink-0 ${
          armed ? 'cursor-pointer' : 'cursor-default'
        } ${
          value > 0
            ? 'bg-orange-500/15 border-orange-400 shadow-[0_0_18px_rgba(249,115,22,0.25)]'
            : `bg-black/40 border-stone-600/80 ${armed ? hoverRing : ''}`
        }`}
      >
        {armed && value > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              clearBet(target);
            }}
            className="absolute -top-1 -right-1 p-1 rounded-full bg-stone-900 text-stone-300 border border-stone-500 hover:bg-stone-800"
            title={`Clear ${label}`}
          >
            <X size={9} />
          </button>
        )}
        <span className={`text-[10px] font-black uppercase tracking-widest ${accent}`}>{label}</span>
        <input
          type="text"
          value={inputTexts[target] ?? ''}
          disabled={!armed}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => setInputTexts((prev) => ({ ...prev, [target]: e.target.value }))}
          onBlur={target === 'ante' ? handleAnteBlur : handleAaBlur}
          placeholder="0"
          aria-label={`${label} wager`}
          className="w-14 sm:w-16 bg-black/60 border border-orange-400/40 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-orange-300 disabled:opacity-80"
        />
        <span className="text-[8px] font-mono uppercase tracking-wide text-stone-300/80 text-center px-1">{hint}</span>
      </div>
    );
  };

  const cardRow = (cards, prefix, count, size = 'small', animate = false) =>
    Array.from({ length: count }, (_, idx) => {
      if (!cards[idx]) return <CardSlot key={`${prefix}-slot-${idx}`} size={size} />;
      const card = <CardView card={cards[idx]} size={size} />;
      const flipKey = `${prefix}-${idx}-${cards[idx].hidden ? 'down' : 'up'}`;
      return animate
        ? <div key={flipKey} className="animate-fade-in">{card}</div>
        : <React.Fragment key={flipKey}>{card}</React.Fragment>;
    });

  return (
    <div className="max-w-6xl mx-auto w-full my-1 sm:my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#211d19] via-[#17130f] to-[#0d0a08] border-4 sm:border-8 border-stone-700 shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2 sm:p-3 flex flex-col gap-2 relative overflow-hidden text-white font-sans">
      {error && (
        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
          ⚠️ {error}
        </div>
      )}

      {/* COMPACT TOP ROW: DEALER + COMMUNITY BOARD SIDE BY SIDE */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-6 bg-black/25 border border-stone-700/70 rounded-2xl px-3 py-2 z-10">
        <div className="flex flex-col items-center gap-1 shrink-0">
          <div className="flex items-baseline gap-2 text-[10px] font-black uppercase tracking-widest text-stone-300">
            <span>Dealer</span>
            <span className="font-mono normal-case tracking-normal text-stone-400">
              {isAdvantage ? 'Always qualifies' : qualifyRank === 0 ? 'Any hand qualifies' : `${RANK_LABEL[qualifyRank]}+ qualifies`}
            </span>
            {dealerHand && <span className="text-orange-300 font-mono normal-case tracking-normal">{dealerHand.name}</span>}
            {resultBanner && (
              <span className={`font-mono normal-case tracking-normal ${resultBanner.dealerQualifies ? 'text-emerald-300' : 'text-rose-300'}`}>
                {resultBanner.dealerQualifies ? 'Qualifies' : 'No Qualify'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">{cardRow(dealerCards, 'ch-d', 2, 'small', true)}</div>
        </div>

        <div className="hidden md:block w-px h-12 bg-stone-700/60" />

        <div className="flex flex-col items-center gap-1">
          <div className="flex items-baseline gap-2 text-[10px] font-black uppercase tracking-widest text-stone-400">
            <span>Community</span>
            <span className="font-mono normal-case tracking-normal">Flop · Turn · River</span>
          </div>
          <div className="flex items-center gap-1.5">{cardRow(communityCards, 'ch-c', 5, 'small', true)}</div>
        </div>
      </div>

      {/* COMPACT SHOWDOWN RESULT BANNER */}
      {resultBanner && (
        <div className={`rounded-2xl border-2 bg-black/50 px-3 py-1.5 z-10 ${
          net > 0 ? 'border-emerald-500/70' : net < 0 ? 'border-rose-500/70' : 'border-amber-500/70'
        }`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`font-black text-sm tracking-wide ${tone}`}>{resultBanner.summaryText}</span>
              <span className="font-mono text-[10px] text-stone-300">
                Returns {money(collect)} · Main {resultBanner.mainNet > 0 ? '+' : ''}{money(resultBanner.mainNet)} · AA {resultBanner.sideNet > 0 ? '+' : ''}{money(resultBanner.sideNet)}
              </span>
            </div>
            <div className={`text-sm font-mono font-black ${tone}`}>
              {net > 0 ? `+${money(net)}` : net < 0 ? `-${money(Math.abs(net))}` : '±0'}
            </div>
          </div>
          {resultBanner.notes?.length > 0 && (
            <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-stone-700/60 pt-0.5 text-[10px] font-mono text-stone-300">
              {resultBanner.notes.map((note, idx) => (
                <span key={`ch-note-${idx}`}><span className="text-orange-300">▪</span> {note}</span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MAIN WORKSPACE: LIVE-TABLE FELT LEFT, CARDS & CONTROLS RIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch z-10 flex-1">
        <div className="lg:col-span-5 bg-[#171310] p-2.5 sm:p-3 rounded-2xl border-2 border-stone-600/80 shadow-2xl flex flex-col items-center justify-between gap-2">
          {/* Live-table triangle: AA Bonus sits above and between the Ante and Play spots. */}
          {betCircle('aa', 'AA Bonus', isRigged ? 'required' : 'pair of Aces+', 'text-amber-200', 'hover:border-amber-300')}
          <div className="flex items-center gap-2 sm:gap-3">
            {betCircle('ante', 'Ante', `min ${money(currentChTier.minBet)}`, 'text-orange-300', 'hover:border-orange-300')}
            <div className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full border-[3px] flex flex-col items-center justify-center gap-0.5 shadow-lg shrink-0 ${
              stage === 'decision'
                ? 'bg-emerald-500/15 border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.25)]'
                : 'bg-black/40 border-stone-600/80'
            }`}>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300">Play</span>
              <span className="font-mono font-black text-white text-xs">{stage === 'showdown' ? '—' : money(callCost)}</span>
              <span className="text-[8px] font-mono uppercase tracking-wide text-stone-300/80 text-center px-1">
                {stage === 'betting' ? `${callMult}x ante to call` : stage === 'decision' ? 'call or fold' : 'settled'}
              </span>
            </div>
          </div>
          <div className="font-mono text-[10px] text-stone-400 text-center">
            Main at risk: <strong className="text-orange-200">{money(bets.ante)}</strong>
            {bets.aa > 0 && <> · AA <strong className="text-amber-200">{money(bets.aa)}</strong></>}
            {' '}· Call <strong className="text-emerald-200">{callCost > 0 ? money(callCost) : '—'}</strong>
          </div>
        </div>

        {/* RIGHT COLUMN: PLAYER CARDS, ACTION BAR, CHIP CONTROLS, PAYTABLES */}
        <div className="lg:col-span-7 bg-black/25 p-2.5 sm:p-3 rounded-2xl border border-stone-700/70 shadow-2xl flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-3 bg-black/40 px-2.5 py-1.5 rounded-xl border border-stone-700/70">
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] uppercase tracking-widest text-stone-300 font-black">Your Hand</span>
              <span className="text-[11px] font-bold font-mono text-stone-400">
                {playerHand ? <span className="text-orange-300">{playerHand.name}</span> : 'Two hole cards + the board'}
              </span>
              {aaPreview && (
                <span className="text-[10px] font-mono text-stone-400">
                  AA Bonus: <span className={aaPreview.mult > 0 ? 'text-emerald-300' : 'text-rose-300'}>{aaPreview.name}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">{cardRow(playerCards, 'ch-p', 2, 'normal', true)}</div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 bg-black/40 px-2.5 py-2 rounded-xl border border-stone-700/80">
            {stage === 'betting' ? (
              <>
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSelectedChip('clear')}
                    className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                      selectedChip === 'clear'
                        ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                        : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                    }`}
                  >
                    ✕ Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedChip('max')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                      selectedChip === 'max'
                        ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                        : 'bg-rose-900/80 text-rose-100 border border-rose-500/60 hover:bg-rose-800'
                    }`}
                  >
                    MAX
                  </button>
                  {chipOptions.map((chip) => (
                    <button
                      key={`ch-chip-${chip}`}
                      type="button"
                      onClick={() => setSelectedChip(chip)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                        selectedChip === chip
                          ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                          : 'bg-[#2b231c] text-stone-200 border border-stone-600 hover:bg-[#3a2f25]'
                      }`}
                    >
                      {money(chip)}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    disabled={bets.ante <= 0 && bets.aa <= 0}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-200 text-[11px] font-bold cursor-pointer"
                  >
                    Clear All
                  </button>
                  <button
                    type="button"
                    onClick={handleRebet}
                    disabled={lastBets.ante <= 0}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-stone-300 border border-stone-600 text-[11px] font-bold cursor-pointer"
                  >
                    Same Bet
                  </button>
                  <button
                    type="button"
                    onClick={handleDeal}
                    disabled={(bets.ante <= 0 && parseBetInput(inputTexts.ante) <= 0) || dealing}
                    className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                      (bets.ante <= 0 && parseBetInput(inputTexts.ante) <= 0) || dealing
                        ? 'bg-stone-800 text-stone-500 border border-stone-700 cursor-not-allowed'
                        : 'bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 hover:brightness-110 text-stone-950 active:scale-95'
                    }`}
                  >
                    <Play size={14} />
                    <span>{dealing ? 'Dealing…' : 'Deal'}</span>
                  </button>
                </div>
              </>
            ) : stage === 'decision' ? (
              <>
                <span className="font-mono text-[11px] text-stone-300">
                  <HelpHintBanner hint={stage === 'decision' ? getCasinoHoldemHint(playerCards, communityCards.slice(0, 3), { isUnfair, isRigged, isAdvantage }) : null} />
                  Call <strong className="text-emerald-300">{money(callCost)}</strong> ({callMult}x Ante) or fold
                </span>
                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={handleFold}
                    disabled={dealing}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-800 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed border border-rose-500/70 text-white font-black text-xs cursor-pointer transition-all active:scale-95"
                  >
                    Fold <Key>F</Key>
                  </button>
                  <button
                    type="button"
                    onClick={handleCall}
                    disabled={dealing || callCost > bankroll}
                    className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                      dealing || callCost > bankroll
                        ? 'bg-stone-800 text-stone-500 border border-stone-700 cursor-not-allowed'
                        : 'bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-stone-950 active:scale-95'
                    }`}
                  >
                    <Play size={14} />
                    <span>{dealing ? 'Dealing…' : `Call ${money(callCost)}`}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="font-mono text-[11px] text-stone-300">
                  Hand settled · Main {resultBanner?.mainNet >= 0 ? '+' : ''}{money(resultBanner?.mainNet ?? 0)}
                </span>
                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={handleRebet}
                    disabled={lastBets.ante <= 0}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-stone-300 border border-stone-600 text-[11px] font-bold cursor-pointer"
                  >
                    Same Bet
                  </button>
                  <button
                    type="button"
                    onClick={handleNextHand}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-stone-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                  >
                    Start Next Hand →
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <div className="rounded-xl border border-stone-700/60 bg-black/25 px-2.5 py-1.5">
              <div className="text-[9px] font-black uppercase tracking-widest text-orange-300">Ante Bonus</div>
              <div className="grid grid-cols-2 gap-x-2 text-[9px] font-mono text-stone-300">
                {CH_ANTE_ROWS.map((row) => (
                  <div key={`ch-ante-${row.category}`} className="flex justify-between gap-1">
                    <span>{row.name}</span>
                    <span className="text-orange-200">{row[payKey(opts)]}:1</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-stone-700/60 bg-black/25 px-2.5 py-1.5">
              <div className="text-[9px] font-black uppercase tracking-widest text-amber-300">AA Bonus (flop only)</div>
              <div className="grid grid-cols-2 gap-x-2 text-[9px] font-mono text-stone-300">
                {CH_AA_ROWS.map((row) => (
                  <div key={`ch-aa-${row.category}`} className="flex justify-between gap-1">
                    <span>{row.name}</span>
                    <span className="text-amber-200">{row[payKey(opts)]}:1</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center text-[8.5px] font-mono text-stone-500 z-10">
        <Key>Enter</Key> Deal / Next · <Key>D</Key> Deal · <Key>C</Key> Call · <Key>F</Key> Fold · <Key>N</Key> Next · <Key>R</Key> Rebet
      </div>
    </div>
  );
}
