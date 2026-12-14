import { Key } from '@/lib/shortcut';
import React, { useEffect, useRef, useState } from 'react';
import { CardView, CardSlot, create1DeckShoe } from '@/lib/casino/cards';
import { parseBetInput, roundUnits } from '@/lib/casino/bets';
import {
  evaluateReddog,
  getReddogMultiplier,
  getReddogRaiseCap,
  getReddogSpread,
  isReddogConsecutive,
  isReddogPair,
  reddogRankValue,
} from '@/lib/casino/reddog';
import { Coins, Play, X } from 'lucide-react';

const modeLabel = ({ isUnfair, isRigged, isAdvantage }) =>
  isRigged ? 'Rigged' : isUnfair ? 'Unfair' : isAdvantage ? 'Advantage' : 'Fair';

const SPREAD_COLUMNS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const payLabel = (spread, isRigged) => {
  if (spread === 1) return '5:1';
  if (spread === 2) return isRigged ? '3:1' : '4:1';
  if (spread === 3) return '2:1';
  return 'EVEN';
};

const SIDE_BETS = [
  { id: 'colorMatch', label: 'Red / Black', hint: '3:1 · same suit 7:1', accent: 'text-rose-200' },
  { id: 'pairTrips', label: 'Pair / Trips', hint: '5:1 · trips 30:1', accent: 'text-amber-200' },
  { id: 'narrowSpread', label: 'Narrow Spread', hint: '4:1 · 1-3 gap', accent: 'text-orange-200' },
];

export default function RedDogGame({ ctx }) {
  const { bankroll, currentReddogTier, isAdvantage, isRigged, isUnfair, money, onSettle } = ctx;
  const opts = { isUnfair, isRigged, isAdvantage };
  const chipOptions = isUnfair ? [1, 5, 25, 100] : currentReddogTier.chips;

  const [selectedChip, setSelectedChip] = useState(/** @type {any} */ (chipOptions[0]));
  const [bets, setBets] = useState({ ante: 0, colorMatch: 0, pairTrips: 0, narrowSpread: 0 });
  const [inputTexts, setInputTexts] = useState({ ante: '0', colorMatch: '0', pairTrips: '0', narrowSpread: '0' });
  const [lastBets, setLastBets] = useState(/** @type {any} */ (null));
  const [stage, setStage] = useState('betting'); // betting | decision | settled
  const [dealing, setDealing] = useState(false);
  const [cards, setCards] = useState(/** @type {any[]} */ ([]));
  const [thirdCard, setThirdCard] = useState(/** @type {any} */ (null));
  const [raiseAmount, setRaiseAmount] = useState(0);
  const [result, setResult] = useState(/** @type {any} */ (null));
  const [error, setError] = useState('');
  const timersRef = useRef(/** @type {any[]} */ ([]));
  const betsRef = useRef({ ante: 0, colorMatch: 0, pairTrips: 0, narrowSpread: 0 });
  const cardsRef = useRef(/** @type {any[]} */ ([]));
  const deckRef = useRef(/** @type {any[]} */ ([]));
  const settledRef = useRef(false);

  useEffect(() => {
    setSelectedChip(chipOptions[0]);
  }, [currentReddogTier.id]);

  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout);
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };
  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const commitBets = (next) => {
    betsRef.current = next;
    setBets(next);
    setInputTexts({
      ante: next.ante > 0 ? money(next.ante) : '0',
      colorMatch: next.colorMatch > 0 ? money(next.colorMatch) : '0',
      pairTrips: next.pairTrips > 0 ? money(next.pairTrips) : '0',
      narrowSpread: next.narrowSpread > 0 ? money(next.narrowSpread) : '0',
    });
  };

  const sideTotal = (b = betsRef.current) =>
    (b.colorMatch || 0) + (b.pairTrips || 0) + (b.narrowSpread || 0);
  const totalWager = bets.ante + sideTotal(bets);
  const spread = cards.length === 2 ? getReddogSpread(cards[0], cards[1]) : null;
  const pair = cards.length === 2 && isReddogPair(cards[0], cards[1]);
  const consecutive = cards.length === 2 && isReddogConsecutive(cards[0], cards[1]);
  const raiseCap = stage === 'decision' ? getReddogRaiseCap(bets.ante, spread, opts) : 0;
  const canRaise = stage === 'decision' && !!spread && !(isUnfair && spread >= 7);
  const canRaiseDouble = canRaise && isAdvantage && spread >= 7;
  const minBet = currentReddogTier.minBet;
  const maxBet = Math.min(currentReddogTier.maxBet, Math.max(0, bankroll));

  const addToBet = (key, amount) => {
    if (key === 'raise') {
      if (!canRaise) return;
      const next = Math.min(raiseCap, Math.max(bets.ante, raiseAmount + amount));
      setRaiseAmount(roundUnits(next));
      return;
    }
    if (stage !== 'betting' || dealing) return;
    const current = betsRef.current[key] || 0;
    const room = Math.max(0, roundUnits(bankroll - (totalWager - current)));
    const next = roundUnits(Math.min(room, maxBet, current + amount));
    if (next === current) return;
    commitBets({ ...betsRef.current, [key]: next });
    setError('');
  };

  const setBet = (key, raw) => {
    if (key === 'raise') {
      if (!canRaise) return;
      const parsed = Math.max(0, parseBetInput(raw));
      const floor = isAdvantage && spread >= 7 ? bets.ante : 0;
      const clamped = Math.min(raiseCap, Math.max(floor, roundUnits(parsed)));
      setRaiseAmount(clamped);
      return;
    }
    if (stage !== 'betting' || dealing) return;
    const parsed = Math.max(0, roundUnits(parseBetInput(raw)));
    const room = Math.max(0, roundUnits(bankroll - (totalWager - (betsRef.current[key] || 0))));
    const clamped = Math.min(room, maxBet, parsed);
    commitBets({ ...betsRef.current, [key]: clamped });
  };

  const clearBet = (key) => {
    if (stage !== 'betting' || dealing) return;
    commitBets({ ...betsRef.current, [key]: 0 });
  };

  const clearAll = () => {
    if (stage !== 'betting' || dealing || stage === 'settled') return;
    commitBets({ ante: 0, colorMatch: 0, pairTrips: 0, narrowSpread: 0 });
    setError('');
  };

  const settleRound = (first, second, third, raised) => {
    if (settledRef.current) return;
    settledRef.current = true;
    const side = betsRef.current;
    const res = evaluateReddog({
      ante: side.ante,
      raise: raised,
      firstCard: first,
      secondCard: second,
      thirdCard: third,
      sideBets: { colorMatch: side.colorMatch, pairTrips: side.pairTrips, narrowSpread: side.narrowSpread },
      ...opts,
    });
    setThirdCard(third);
    setResult(res);
    setStage('settled');
    setDealing(false);
    setLastBets({ ...side });
    if (roundUnits(res.totalProfit) !== 0 || res.mainWager || res.sideStake) {
      onSettle({ netProfit: res.totalProfit, mainNetDelta: res.mainProfit, sideNetDelta: res.sideProfit, spread: res.spread, tripsWin: Boolean(res.pair && res.outcome === 'win') });
    }
  };

  const drawThirdAndSettle = (raised) => {
    if (dealing || settledRef.current) return;
    clearTimers();
    setDealing(true);
    setRaiseAmount(raised);
    setStage('decision');
    const [first, second] = cardsRef.current;
    // Keep drawing from the same deck so the third card cannot duplicate one
    // already on the felt.
    const deck = deckRef.current.length ? deckRef.current : create1DeckShoe();
    later(() => {
      const third = deck.pop();
      setThirdCard(third);
      later(() => settleRound(first, second, third, raised), 320);
    }, 420);
  };

  const handleDeal = () => {
    if (stage !== 'betting' || dealing) return;
    const ante = betsRef.current.ante;
    if (ante < minBet) {
      setError(`Minimum Ante is ${money(minBet)}.`);
      return;
    }
    if (roundUnits(ante + sideTotal()) > bankroll) {
      setError('Wagers exceed your bankroll.');
      return;
    }
    setError('');
    clearTimers();
    settledRef.current = false;
    setResult(null);
    setThirdCard(null);
    setRaiseAmount(0);
    setDealing(true);
    const deck = create1DeckShoe();
    deckRef.current = deck;
    const first = deck.pop();
    const second = deck.pop();
    cardsRef.current = [first, second];
    setCards([first, second]);
    setStage('dealing');

    later(() => {
      setDealing(false);
      if (isReddogPair(first, second)) {
        later(() => {
          const third = deck.pop();
          setThirdCard(third);
          later(() => settleRound(first, second, third, 0), 340);
        }, 420);
      } else if (isReddogConsecutive(first, second)) {
        later(() => settleRound(first, second, null, 0), 520);
      } else {
        setStage('decision');
      }
    }, 480);
  };

  const handleCall = () => {
    if (stage !== 'decision' || dealing) return;
    drawThirdAndSettle(0);
  };

  const handleRaise = (multiplier = 1) => {
    if (stage !== 'decision' || dealing || !canRaise) return;
    if (multiplier === 2 && !canRaiseDouble) return;
    const target = multiplier === 2 ? bets.ante * 2 : bets.ante;
    const raised = roundUnits(Math.min(raiseCap, Math.max(bets.ante, target)));
    if (roundUnits(bets.ante + sideTotal() + raised) > bankroll) {
      setError('Not enough bankroll to raise.');
      return;
    }
    setError('');
    drawThirdAndSettle(raised);
  };

  const handleNextHand = () => {
    if (stage !== 'settled') return;
    clearTimers();
    settledRef.current = false;
    setStage('betting');
    setCards([]);
    setThirdCard(null);
    setResult(null);
    setRaiseAmount(0);
    setDealing(false);
    setError('');
    cardsRef.current = [];
  };

  const handleRebet = () => {
    if (stage !== 'betting' || !lastBets) return;
    const next = { ...lastBets };
    const room = bankroll;
    if (roundUnits(next.ante + sideTotal(next)) > room) {
      setError('Not enough bankroll to repeat that bet.');
      return;
    }
    commitBets(next);
    setError('');
  };

  // One stable listener: the handler reads current state through a ref so
  // shortcuts never miss the first key after a render.
  const keyHandlerRef = useRef(/** @type {any} */ (null));
  keyHandlerRef.current = (event) => {
    const target = event.target;
    const tag = target?.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
    if (tag === 'INPUT' && event.key !== 'Enter') return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    const raw = event.key;
    const key = raw === 'Enter' ? 'enter' : String(raw).toLowerCase();

    if (key === 'enter') {
      if (tag === 'INPUT') target.blur?.();
      event.preventDefault();
      if (stage === 'betting') handleDeal();
      else if (stage === 'decision') handleCall();
      else if (stage === 'settled') handleNextHand();
      return;
    }
    if (stage === 'decision' && key === 'c') {
      event.preventDefault();
      handleCall();
    } else if (stage === 'decision' && key === 'r') {
      event.preventDefault();
      handleRaise(1);
    } else if (stage === 'decision' && key === '2' && canRaiseDouble) {
      event.preventDefault();
      handleRaise(2);
    } else if (stage === 'settled' && key === 'n') {
      event.preventDefault();
      handleNextHand();
    }
  };

  useEffect(() => {
    const onKey = (event) => keyHandlerRef.current?.(event);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const betSpot = ({ id, label, hint, value, accent, disabled, onAdd, onSet, onClear, shape = 'rounded-xl' }) => (
    <div
      onClick={() => !disabled && onAdd()}
      className={`relative flex flex-col items-center justify-center gap-0.5 border-2 ${shape} px-2 py-1.5 transition-all ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${
        value > 0
          ? 'bg-amber-400/15 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.28)]'
          : 'bg-black/35 border-rose-300/35 hover:border-amber-300/80'
      }`}
    >
      {value > 0 && !disabled && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClear();
          }}
          className="absolute top-1 right-1 p-0.5 rounded bg-rose-950/90 text-rose-200 hover:bg-rose-900"
          title={`Clear ${label}`}
        >
          <X size={10} />
        </button>
      )}
      <span className={`text-[9px] font-black uppercase tracking-widest ${accent}`}>{label}</span>
      <input
        type="text"
        value={value > 0 ? money(value) : '0'}
        disabled={disabled}
        onClick={(event) => event.stopPropagation()}
        onChange={(event) => onSet(event.target.value)}
        className="w-20 bg-transparent text-center text-sm font-black font-mono text-amber-100 outline-none"
      />
      <span className="text-[8px] uppercase tracking-wide text-rose-200/50 leading-none">{hint}</span>
    </div>
  );

  const activeSpread = stage === 'decision' || stage === 'settled' ? spread : null;
  const trips = result?.outcome === 'win' && pair && thirdCard;

  return (
    <div className="w-full max-w-6xl mx-auto flex-1 flex flex-col rounded-3xl sm:rounded-[2rem] my-1 sm:my-2 border-[6px] sm:border-[8px] border-[#4d0a12] bg-gradient-to-b from-[#931827] via-[#6d1019] to-[#3a060d] shadow-[inset_0_0_140px_rgba(0,0,0,0.7),0_18px_50px_rgba(0,0,0,0.55)] p-2 sm:p-4 text-rose-50 relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 opacity-[0.08] bg-[radial-gradient(circle_at_20%_20%,#ffd6a5_0,transparent_45%),radial-gradient(circle_at_80%_70%,#ff9d9d_0,transparent_40%)]" />

      <div className="relative z-10 flex items-center justify-between gap-3 px-1 pb-2">
        <div className="flex items-baseline gap-3">
          <span className="font-serif font-black tracking-[0.24em] text-xl sm:text-3xl text-amber-200 drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]">RED DOG</span>
          <span className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-rose-200/60">{modeLabel(opts)} · 52-card deck</span>
        </div>
        <div className="text-[10px] sm:text-xs font-mono text-amber-200/80">
          Limits {money(minBet)} – {money(currentReddogTier.maxBet)}
        </div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch">
        <div className="lg:col-span-8 flex flex-col gap-2.5">
          <div className="rounded-2xl border-2 border-rose-300/25 bg-black/25 p-2.5 sm:p-3 shadow-inner flex flex-col gap-2">
            <div className="flex items-center justify-center gap-3 sm:gap-6 min-h-[92px] sm:min-h-[112px]">
              {cards[0] ? <div className="animate-reddog-deal"><CardView card={cards[0]} /></div> : <CardSlot />}
              <div className="w-20 sm:w-24 flex flex-col items-center justify-center gap-1">
                {thirdCard ? (
                  <div className="animate-reddog-deal -mt-4 sm:-mt-6">
                    <CardView card={thirdCard} highlight={trips} />
                  </div>
                ) : cards.length === 2 ? (
                  <>
                    <span className="text-[9px] uppercase tracking-widest text-rose-200/60">
                      {pair ? 'PAIR' : consecutive ? 'CONS' : 'GAP'}
                    </span>
                    <span className="text-2xl sm:text-3xl font-black font-mono text-amber-200">
                      {pair ? '—' : consecutive ? '0' : spread}
                    </span>
                  </>
                ) : (
                  <CardSlot />
                )}
              </div>
              {cards[1] ? <div className="animate-reddog-deal"><CardView card={cards[1]} /></div> : <CardSlot />}
            </div>

            <div className="rounded-2xl border-2 border-amber-300/50 bg-[#1b0407]/95 shadow-[0_10px_30px_rgba(0,0,0,0.45)] overflow-hidden">
              <div className="flex items-stretch">
                <div className="flex-1 grid grid-cols-11 gap-px bg-black/50 p-px">
                  {SPREAD_COLUMNS.map((n) => {
                    const hot = activeSpread === n && !pair && !consecutive;
                    return (
                      <div
                        key={n}
                        className={`flex flex-col items-center justify-center py-1 ${
                          hot ? 'bg-amber-300 text-[#3a060d] shadow-[0_0_20px_rgba(252,211,77,0.6)]' : 'bg-[#2a060b] text-rose-100/85'
                        }`}
                      >
                        <span className={`text-[8px] font-black uppercase tracking-widest ${hot ? 'text-[#5b1018]' : 'text-amber-200/60'}`}>SPREAD</span>
                        <span className="text-sm sm:text-base font-black font-mono leading-tight">{n}</span>
                        <span className={`text-[8px] sm:text-[9px] font-bold font-mono leading-tight ${hot ? 'text-[#3a060d]' : 'text-amber-200/80'}`}>
                          {payLabel(n, isRigged)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="w-[86px] sm:w-[112px] grid grid-rows-3 gap-px bg-black/50 p-px shrink-0">
                  <div className={`flex flex-col items-center justify-center ${consecutive ? 'bg-amber-300 text-[#3a060d]' : 'bg-[#2a060b] text-rose-100/80'}`}>
                    <span className="text-[7px] sm:text-[8px] font-black tracking-widest">CONS</span>
                    <span className="text-[7px] sm:text-[8px] font-bold">TIE</span>
                  </div>
                  <div className={`flex flex-col items-center justify-center ${pair && !trips ? 'bg-amber-300 text-[#3a060d]' : 'bg-[#2a060b] text-rose-100/80'}`}>
                    <span className="text-[7px] sm:text-[8px] font-black tracking-widest">NO RAISE</span>
                    <span className="text-[7px] sm:text-[8px] font-bold">PAIR · TIE</span>
                  </div>
                  <div className={`flex flex-col items-center justify-center ${trips ? 'bg-amber-300 text-[#3a060d]' : 'bg-[#2a060b] text-rose-100/80'}`}>
                    <span className="text-[7px] sm:text-[8px] font-black tracking-widest">3 OF A KIND</span>
                    <span className="text-[7px] sm:text-[8px] font-bold">11:1</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between px-2 py-0.5 text-[8px] sm:text-[9px] uppercase tracking-widest text-amber-200/55 bg-black/60">
                <span>Spread pays on the Ante &amp; Raise</span>
                <span>{isRigged ? 'Rigged: 2-card pays 3:1 · CONS loses' : isAdvantage ? 'Advantage: raise up to 2x on 7-11' : isUnfair ? 'Unfair: no raise on 7-11' : 'Consecutive ranks tie'}</span>
              </div>
            </div>

            {result && (
              <div className={`rounded-xl border-2 px-3 py-2 flex items-center justify-between gap-3 animate-fade-in ${
                result.outcome === 'win' ? 'border-emerald-300/80 bg-emerald-900/50' : result.outcome === 'push' ? 'border-amber-300/70 bg-amber-900/40' : 'border-rose-400/70 bg-rose-950/60'
              }`}>
                <div>
                  <div className="text-sm sm:text-base font-black tracking-wide">{result.headline}</div>
                  <div className="text-[10px] sm:text-xs text-rose-100/80">{result.detail}</div>
                </div>
                <div className={`text-lg sm:text-2xl font-black font-mono ${result.totalProfit > 0 ? 'text-emerald-300' : result.totalProfit < 0 ? 'text-rose-300' : 'text-amber-200'}`}>
                  {result.totalProfit > 0 ? '+' : ''}{money(result.totalProfit)}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-rose-300/20 bg-black/20 p-2 flex flex-col gap-1.5">
              <div className="text-[9px] uppercase tracking-widest text-rose-200/55 px-1">Your wagers</div>
              <div className="relative flex flex-col items-center gap-1.5">
                <div className="w-full max-w-[190px]">
                  {betSpot({
                    id: 'raise',
                    label: 'RAISE',
                    hint: canRaiseDouble ? 'up to 2x' : canRaise ? 'up to 1x' : 'after the deal',
                    value: stage === 'betting' ? 0 : raiseAmount,
                    accent: 'text-orange-200',
                    disabled: !canRaise || dealing,
                    onAdd: () => addToBet('raise', selectedChip),
                    onSet: (raw) => setBet('raise', raw),
                    onClear: () => setRaiseAmount(0),
                    shape: 'rounded-t-[999px]',
                  })}
                </div>
                <div className="w-full max-w-[190px]">
                  {betSpot({
                    id: 'ante',
                    label: 'BET',
                    hint: `min ${money(minBet)}`,
                    value: bets.ante,
                    accent: 'text-amber-200',
                    disabled: stage !== 'betting' || dealing,
                    onAdd: () => addToBet('ante', selectedChip),
                    onSet: (raw) => setBet('ante', raw),
                    onClear: () => clearBet('ante'),
                    shape: 'rounded-b-[999px]',
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono px-1">
                <span className="text-rose-200/60">In play</span>
                <span className="text-amber-200">{money(stage === 'settled' ? result?.mainWager || 0 : bets.ante + raiseAmount + sideTotal())}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-rose-300/20 bg-black/20 p-2 flex flex-col gap-1.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[9px] uppercase tracking-widest text-rose-200/55">Side bets</span>
                <span className="text-[9px] font-mono text-amber-200/70">{money(sideTotal())}</span>
              </div>
              {SIDE_BETS.map((side) => (
                <div key={side.id} className="relative">
                  {betSpot({
                    id: side.id,
                    label: side.label,
                    hint: side.hint,
                    value: bets[side.id] || 0,
                    accent: side.accent,
                    disabled: stage !== 'betting' || dealing,
                    onAdd: () => addToBet(side.id, selectedChip),
                    onSet: (raw) => setBet(side.id, raw),
                    onClear: () => clearBet(side.id),
                  })}
                  {stage === 'settled' && result?.sideReturns?.[side.id] > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 rounded-full bg-emerald-400 text-emerald-950 text-[9px] font-black px-1.5 py-0.5 shadow">
                      +{money(result.sideReturns[side.id] - (bets[side.id] || 0))}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-2.5">
          <div className="rounded-2xl border border-amber-300/25 bg-black/25 p-3 flex flex-col gap-2">
            <div className="text-[10px] uppercase tracking-widest text-amber-200/70">How the hand stands</div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-black/30 border border-rose-300/15 px-2 py-1.5">
                <div className="text-[8px] uppercase tracking-widest text-rose-200/50">Spread</div>
                <div className="font-mono font-black text-amber-200 text-base">{pair ? 'PAIR' : consecutive ? 'CONS' : spread ?? '—'}</div>
              </div>
              <div className="rounded-lg bg-black/30 border border-rose-300/15 px-2 py-1.5">
                <div className="text-[8px] uppercase tracking-widest text-rose-200/50">Pays</div>
                <div className="font-mono font-black text-amber-200 text-base">
                  {pair ? '11:1' : consecutive ? 'TIE' : spread ? payLabel(spread, isRigged) : '—'}
                </div>
              </div>
            </div>
            <div className="text-[10px] leading-relaxed text-rose-100/65">
              Aces are high. The third card must land strictly between the first two ranks. A pair pays 11:1 only when the third card matches; consecutive ranks tie.
            </div>
          </div>

          <div className="rounded-2xl border border-rose-300/25 bg-black/25 p-3 flex flex-col gap-2 mt-auto">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-widest text-rose-200/60">Chip</span>
              <span className="text-[10px] font-mono text-amber-200/80">{money(selectedChip)}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {chipOptions.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSelectedChip(chip)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all ${
                    selectedChip === chip ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300' : 'bg-[#2a060b] text-amber-200 border border-amber-800/70 hover:bg-[#3a0a10]'
                  }`}
                >
                  {money(chip)}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={clearAll} disabled={stage !== 'betting' || dealing} className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wide bg-[#2a060b] text-rose-200 border border-rose-800/70 hover:bg-[#3a0a10] disabled:opacity-40">
                Clear All
              </button>
              <button type="button" onClick={handleRebet} disabled={stage !== 'betting' || !lastBets} className="px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wide bg-[#2a060b] text-amber-200 border border-amber-800/70 hover:bg-[#3a0a10] disabled:opacity-40">
                Same Bet
              </button>
              {stage === 'betting' ? (
                <button type="button" onClick={handleDeal} disabled={dealing} className="flex-1 min-w-[96px] px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 text-[#3a060d] shadow hover:brightness-110 disabled:opacity-50 flex items-center justify-center gap-1">
                  <Play size={12} /> Deal
                </button>
              ) : stage === 'dealing' ? (
                <button type="button" disabled className="flex-1 min-w-[96px] px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide bg-[#2a060b] text-rose-200/60 border border-rose-800/70 opacity-70">
                  Dealing…
                </button>
              ) : stage === 'decision' ? (
                <>
                  <button type="button" onClick={handleCall} disabled={dealing} className="flex-1 min-w-[80px] px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide bg-gradient-to-r from-emerald-400 to-teal-500 text-emerald-950 shadow hover:brightness-110 disabled:opacity-50">
                    Call
                  </button>
                  <button type="button" onClick={() => handleRaise(1)} disabled={!canRaise || dealing} className="flex-1 min-w-[80px] px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide bg-gradient-to-r from-orange-400 to-rose-500 text-white shadow hover:brightness-110 disabled:opacity-40">
                    Raise {money(bets.ante)}
                  </button>
                  {canRaiseDouble && (
                    <button type="button" onClick={() => handleRaise(2)} disabled={dealing} className="flex-1 min-w-[80px] px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide bg-gradient-to-r from-fuchsia-500 to-rose-600 text-white shadow hover:brightness-110 disabled:opacity-40">
                      Raise 2x
                    </button>
                  )}
                </>
              ) : (
                <button type="button" onClick={handleNextHand} className="flex-1 min-w-[96px] px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wide bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 text-[#3a060d] shadow hover:brightness-110">
                  Next Hand
                </button>
              )}
            </div>
            {error && <div className="text-[10px] text-rose-200 bg-rose-950/60 border border-rose-500/50 rounded px-2 py-1">{error}</div>}
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-rose-200/55">
        <span><Key>Enter</Key> Deal / Call / Next</span>
        <span><Key>C</Key> Call</span>
        <span><Key>R</Key> Raise</span>
        {isAdvantage && <span><Key>2</Key> Raise 2x</span>}
      </div>
    </div>
  );
}
