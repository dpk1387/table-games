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

const RANK_LABEL = { 11: 'Jacks', 8: '8s', 4: '4s' };

const modeLabel = ({ isUnfair, isRigged, isAdvantage }) =>
  isRigged ? 'Rigged' : isUnfair ? 'Unfair' : isAdvantage ? 'Advantage' : 'Fair';

const payKey = ({ isUnfair, isRigged }) => (isRigged ? 'rigged' : isUnfair ? 'unfair' : 'fair');

export default function CasinoHoldemGame({ ctx }) {
  const { bankroll, currentChTier, isAdvantage, isRigged, isUnfair, money, onSettle } = ctx;
  const opts = { isUnfair, isRigged, isAdvantage };
  const callMult = getChCallMultiplier({ isRigged });
  const qualifyRank = getChQualifyRank(opts);
  const chipOptions = isUnfair ? [1, 5, 25, 100] : currentChTier.chips;

  const [selectedChip, setSelectedChip] = useState(/** @type {number} */ (chipOptions[0]));
  const [bets, setBets] = useState({ ante: 0, aa: 0 });
  const [inputTexts, setInputTexts] = useState({ ante: '0', aa: '0' });
  const [lastBets, setLastBets] = useState({ ante: 0, aa: 0 });
  const [stage, setStage] = useState('betting'); // betting | decision | showdown
  const [playerCards, setPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [dealerCards, setDealerCards] = useState(/** @type {any[]} */ ([]));
  const [communityCards, setCommunityCards] = useState(/** @type {any[]} */ ([]));
  const [resultBanner, setResultBanner] = useState(/** @type {any} */ (null));
  const [error, setError] = useState('');
  const timersRef = useRef(/** @type {any[]} */ ([]));

  useEffect(() => {
    setSelectedChip(chipOptions[0]);
  }, [currentChTier.id]);

  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (isRigged && bets.ante > 0 && bets.aa !== bets.ante) {
      setBets((prev) => ({ ...prev, aa: prev.ante }));
      setInputTexts((prev) => ({ ...prev, aa: money(bets.ante) }));
    }
  }, [isRigged, bets.ante]);

  const callCost = roundUnits(bets.ante * callMult);
  const totalWager = roundUnits(bets.ante + bets.aa);
  const remaining = roundUnits(bankroll - totalWager);
  // The AA Bonus may equal the Ante, so leave room for Ante + AA + call.
  const maxAnte = Math.max(0, Math.floor((bankroll / (2 + callMult)) * 4) / 4);
  const maxAa = Math.max(0, Math.min(bets.ante, roundUnits(bankroll - bets.ante - callCost)));

  const clampAnte = (raw) => {
    let next = roundUnits(Math.max(0, raw));
    if (next > 0) next = Math.max(currentChTier.minBet, next);
    next = Math.min(next, maxAnte);
    return next;
  };

  const setAnte = (raw) => {
    if (stage !== 'betting') return;
    const next = clampAnte(raw);
    const nextRoom = Math.max(0, roundUnits(bankroll - next - roundUnits(next * callMult)));
    setBets({ ante: next, aa: isRigged ? next : Math.min(bets.aa, next, nextRoom) });
    setInputTexts((prev) => ({
      ante: next > 0 ? money(next) : '0',
      aa: (isRigged ? next : Math.min(bets.aa, next, nextRoom)) > 0
        ? money(isRigged ? next : Math.min(bets.aa, next, nextRoom))
        : '0',
    }));
    setError('');
  };

  const setAa = (raw) => {
    if (stage !== 'betting' || isRigged) return;
    let next = roundUnits(Math.max(0, raw));
    if (next > 0) next = Math.max(currentChTier.chips[0], next);
    next = Math.min(next, maxAa);
    setBets((prev) => ({ ...prev, aa: next }));
    setInputTexts((prev) => ({ ...prev, aa: next > 0 ? money(next) : '0' }));
  };

  const handleAnteBlur = () => {
    const parsed = parseBetInput(inputTexts.ante, currentChTier.minBet, Math.max(currentChTier.minBet, maxAnte));
    setAnte(parsed || 0);
  };

  const handleAaBlur = () => {
    const parsed = parseBetInput(inputTexts.aa, 0, maxAa);
    setAa(parsed || 0);
  };

  const addChip = (target) => {
    if (stage !== 'betting') return;
    if (target === 'ante') setAnte(bets.ante + selectedChip);
    else setAa(bets.aa + selectedChip);
  };

  const clearBet = (target) => {
    if (stage !== 'betting') return;
    if (target === 'ante') setAnte(0);
    else setAa(0);
  };

  const settle = (player, dealer, board, betsUsed, isFold) => {
    const res = evaluateCasinoHoldem({
      playerCards: player,
      dealerCards: dealer,
      communityCards: board,
      flopCards: board.slice(0, 3),
      ante: betsUsed.ante,
      call: isFold ? 0 : roundUnits(betsUsed.ante * callMult),
      aaBonus: betsUsed.aa,
      isFold,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
      isAdvantageMode: isAdvantage,
      format: money,
    });
    setResultBanner(res);
    onSettle({ netProfit: res.netProfit, mainNetDelta: res.mainNet, sideNetDelta: res.sideNet });
    return res;
  };

  const handleDeal = () => {
    if (stage !== 'betting') return;
    if (bets.ante <= 0) {
      setError('Place an Ante bet to deal.');
      return;
    }
    if (totalWager > bankroll) {
      setError('Not enough chips to cover the Ante and AA Bonus.');
      return;
    }
    const needForCall = roundUnits(bets.ante * (1 + callMult) + bets.aa);
    if (needForCall > bankroll) {
      setError(`You need ${money(needForCall)} to Ante ${money(bets.ante)} and call ${callMult}x.`);
      return;
    }
    setError('');
    const deck = create1DeckShoe();
    const player = deck.splice(0, 2);
    const dealer = deck.splice(0, 2).map((card) => ({ ...card, hidden: true }));
    const board = deck.splice(0, 5).map((card, idx) => (idx < 3 ? card : { ...card, hidden: true }));
    setPlayerCards(player);
    setDealerCards(dealer);
    setCommunityCards(board);
    setLastBets({ ...bets });
    setResultBanner(null);
    setStage('decision');
  };

  const handleCall = () => {
    if (stage !== 'decision') return;
    const call = roundUnits(bets.ante * callMult);
    if (call > bankroll) {
      setError('Not enough bankroll to call.');
      return;
    }
    setError('');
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
      settle(playerCards, revealed, board, bets, false);
      setStage('showdown');
    }, 520));
  };

  const handleFold = () => {
    if (stage !== 'decision') return;
    const revealed = dealerCards.map((card) => ({ ...card, hidden: false }));
    const board = communityCards.map((card) => ({ ...card, hidden: false }));
    setDealerCards(revealed);
    setCommunityCards(board);
    settle(playerCards, revealed, board, bets, true);
    setStage('showdown');
  };

  const handleNextHand = () => {
    const room = Math.max(0, roundUnits(bankroll));
    let ante = Math.min(lastBets.ante, Math.floor((room / (1 + callMult)) * 4) / 4);
    if (ante > 0 && ante < currentChTier.minBet) ante = 0;
    let aa = isRigged ? ante : Math.min(lastBets.aa, ante);
    if (ante > 0 && roundUnits(ante * (1 + callMult) + aa) > room) {
      ante = 0;
      aa = 0;
    }
    setBets({ ante, aa });
    setInputTexts({ ante: ante > 0 ? money(ante) : '0', aa: aa > 0 ? money(aa) : '0' });
    setPlayerCards([]);
    setDealerCards([]);
    setCommunityCards([]);
    setResultBanner(null);
    setStage('betting');
    setError('');
  };

  const handleRebet = () => {
    const room = Math.max(0, roundUnits(bankroll));
    const ante = Math.min(lastBets.ante, Math.floor((room / (1 + callMult)) * 4) / 4);
    const aa = isRigged ? ante : Math.min(lastBets.aa, ante);
    if (ante <= 0) return;
    setBets({ ante, aa });
    setInputTexts({ ante: money(ante), aa: aa > 0 ? money(aa) : '0' });
    setStage('betting');
    setResultBanner(null);
    setError('');
  };

  useEffect(() => {
    const onKey = (event) => {
      if (event.target instanceof HTMLInputElement) return;
      const key = event.key?.toUpperCase();
      if (stage === 'betting' && key === 'D') handleDeal();
      else if (stage === 'decision' && key === 'C') handleCall();
      else if (stage === 'decision' && key === 'F') handleFold();
      else if (stage === 'showdown' && key === 'N') handleNextHand();
      else if (stage === 'showdown' && key === 'R') handleRebet();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const playerHand = resultBanner?.pHand;
  const dealerHand = resultBanner?.dHand;
  const aaPreview = resultBanner?.aaHand;
  const collect = resultBanner?.returns || 0;
  const net = resultBanner?.netProfit ?? 0;
  const tone = net > 0 ? 'text-emerald-300' : net < 0 ? 'text-rose-300' : 'text-amber-300';

  const betCircle = (target, label, hint, accent) => {
    const value = bets[target] || 0;
    const locked = target === 'aa' && isRigged;
    return (
      <div className="flex flex-col items-center gap-1">
        <div className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 flex flex-col items-center justify-center gap-1 shadow-lg transition-all ${
          value > 0
            ? 'bg-orange-500/15 border-orange-400 shadow-[0_0_18px_rgba(249,115,22,0.25)]'
            : 'bg-black/40 border-stone-600/80'
        }`}>
          {stage === 'betting' && value > 0 && !locked && (
            <button
              type="button"
              onClick={() => clearBet(target)}
              className="absolute top-1.5 right-2 p-0.5 rounded-full bg-stone-900 text-stone-300 hover:bg-stone-800"
              title={`Clear ${label}`}
            >
              <X size={10} />
            </button>
          )}
          <button
            type="button"
            onClick={() => addChip(target)}
            disabled={stage !== 'betting' || locked}
            className={`text-[10px] font-black uppercase tracking-widest ${accent} disabled:opacity-80`}
          >
            {label}
          </button>
          <input
            type="text"
            value={inputTexts[target] ?? ''}
            disabled={stage !== 'betting' || locked}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setInputTexts((prev) => ({ ...prev, [target]: e.target.value }))}
            onBlur={target === 'ante' ? handleAnteBlur : handleAaBlur}
            placeholder="0"
            className="w-16 sm:w-20 bg-black/60 border border-orange-400/40 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-orange-300 disabled:opacity-80"
          />
          <span className="text-[8px] font-mono uppercase tracking-wide text-stone-300/80 text-center px-1">{hint}</span>
        </div>
      </div>
    );
  };

  const cardRow = (cards, prefix, count, size = 'small') =>
    Array.from({ length: count }, (_, idx) => (
      cards[idx]
        ? <CardView key={`${prefix}-${idx}`} card={cards[idx]} size={size} />
        : <CardSlot key={`${prefix}-slot-${idx}`} size={size} />
    ));

  return (
    <div className="max-w-6xl mx-auto w-full my-1 sm:my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#211d19] via-[#17130f] to-[#0d0a08] border-4 sm:border-8 border-stone-700 shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2 sm:p-3 flex flex-col justify-between gap-2 relative overflow-hidden text-white font-sans">
      {error && (
        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
          ⚠️ {error}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 rounded-2xl bg-black/30 border border-stone-700/80 px-3 py-1.5 z-10">
        <div className="flex items-center gap-2">
          <Coins size={15} className="text-orange-300" />
          <span className="font-black text-sm sm:text-base tracking-wide text-orange-100">Casino Hold&apos;em</span>
          <span className="rounded-full border border-orange-500/50 bg-orange-950/40 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-orange-300">
            {modeLabel(opts)}
          </span>
        </div>
        <div className="text-right font-mono text-[10px] text-stone-300">
          <div>Dealer qualifies: <span className="text-orange-300 font-bold">{isAdvantage ? 'Always' : qualifyRank === 0 ? 'Any' : `${RANK_LABEL[qualifyRank]}+`}</span></div>
          <div>Call: <span className="text-orange-300 font-bold">{callMult}x Ante</span> · AA {isRigged ? 'required' : 'optional'}</div>
        </div>
      </div>

      {/* Dealer */}
      <div className="flex flex-col items-center gap-1 rounded-2xl border border-stone-700/70 bg-black/25 px-3 py-2 z-10">
        <div className="flex items-baseline gap-2 text-[10px] font-black uppercase tracking-widest text-stone-300">
          <span>Dealer</span>
          {dealerHand && <span className="text-orange-300 font-mono normal-case tracking-normal">{dealerHand.name}</span>}
          {resultBanner && (
            <span className={`font-mono normal-case tracking-normal ${resultBanner.dealerQualifies ? 'text-emerald-300' : 'text-rose-300'}`}>
              {resultBanner.dealerQualifies ? 'Qualifies' : 'No Qualify'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">{cardRow(dealerCards, 'ch-d', 2)}</div>
      </div>

      {/* Board */}
      <div className="flex flex-col items-center gap-1 z-10">
        <span className="text-[9px] font-black uppercase tracking-[0.25em] text-stone-400">Community</span>
        <div className="flex items-center gap-1.5">{cardRow(communityCards, 'ch-c', 5)}</div>
      </div>

      {/* Player */}
      <div className="flex flex-col items-center gap-1 rounded-2xl border border-stone-700/70 bg-black/25 px-3 py-2 z-10">
        <div className="flex items-baseline gap-2 text-[10px] font-black uppercase tracking-widest text-stone-300">
          <span>You</span>
          {playerHand && <span className="text-orange-300 font-mono normal-case tracking-normal">{playerHand.name}</span>}
          {aaPreview && (
            <span className="font-mono normal-case tracking-normal text-stone-400">
              AA: <span className={aaPreview.mult > 0 ? 'text-emerald-300' : 'text-rose-300'}>{aaPreview.name}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">{cardRow(playerCards, 'ch-p', 2, 'normal')}</div>
      </div>

      {/* Result */}
      {resultBanner && (
        <div className={`rounded-2xl border-2 bg-black/50 px-3 py-2 text-center z-10 ${
          net > 0 ? 'border-emerald-500/70' : net < 0 ? 'border-rose-500/70' : 'border-amber-500/70'
        }`}>
          <div className={`font-black text-lg tracking-wide ${tone}`}>
            {resultBanner.summaryText} {net !== 0 ? `${net > 0 ? '+' : ''}${money(net)}` : '±0'}
          </div>
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[10px] font-mono text-stone-300">
            <span>Returns: <strong className="text-orange-200">{money(collect)}</strong></span>
            <span>Main: <strong className={resultBanner.mainNet >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{resultBanner.mainNet > 0 ? '+' : ''}{money(resultBanner.mainNet)}</strong></span>
            <span>AA: <strong className={resultBanner.sideNet >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{resultBanner.sideNet > 0 ? '+' : ''}{money(resultBanner.sideNet)}</strong></span>
          </div>
          <div className="mt-0.5 flex flex-wrap justify-center gap-x-3 gap-y-0.5 text-[10px] text-stone-400 font-mono">
            {resultBanner.notes.map((note, idx) => <span key={`ch-note-${idx}`}>{note}</span>)}
          </div>
        </div>
      )}

      {/* Betting layout */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-8 bg-black/35 border border-stone-700/70 rounded-2xl px-3 py-2 z-10">
        <div className="flex flex-col items-center gap-2">
          {/* Live-table triangle: AA Bonus sits above and between the Ante and Play spots. */}
          {betCircle('aa', 'AA Bonus', isRigged ? 'required' : 'pair of Aces+', 'text-amber-200')}
          <div className="flex items-center gap-3 sm:gap-5">
            {betCircle('ante', 'Ante', `min ${money(currentChTier.minBet)}`, 'text-orange-300')}
            <div className="flex flex-col items-center gap-1">
              <div className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full border-2 flex flex-col items-center justify-center gap-1 shadow-lg ${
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
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-1.5">
            {chipOptions.map((chip) => (
              <button
                key={`ch-chip-${chip}`}
                type="button"
                disabled={stage !== 'betting'}
                onClick={() => setSelectedChip(chip)}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full border-2 font-mono font-black text-[9px] sm:text-[10px] transition-all disabled:opacity-50 ${
                  Number(selectedChip) === Number(chip)
                    ? 'border-orange-300 bg-orange-500/25 text-orange-100 shadow-[0_0_10px_rgba(249,115,22,0.35)]'
                    : 'border-stone-600 bg-stone-900 text-stone-300 hover:border-orange-400'
                }`}
              >
                {money(chip)}
              </button>
            ))}
          </div>
          <div className="font-mono text-[10px] text-stone-400">
            Main at risk: <strong className="text-orange-200">{money(bets.ante)}</strong>
            {bets.aa > 0 && <> · AA <strong className="text-amber-200">{money(bets.aa)}</strong></>}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {stage === 'betting' && (
            <button
              type="button"
              onClick={handleDeal}
              disabled={bets.ante <= 0}
              className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:bg-stone-800 disabled:text-stone-500 border border-orange-400/70 text-white font-black text-xs uppercase tracking-wide flex items-center gap-1 cursor-pointer"
            >
              <Play size={12} /> Deal
            </button>
          )}
          {stage === 'decision' && (
            <>
              <button
                type="button"
                onClick={handleFold}
                className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-500 text-stone-200 font-black text-xs uppercase tracking-wide cursor-pointer"
              >
                Fold
              </button>
              <button
                type="button"
                onClick={handleCall}
                disabled={callCost > bankroll}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 border border-emerald-400/70 text-white font-black text-xs uppercase tracking-wide cursor-pointer"
              >
                Call {money(callCost)}
              </button>
            </>
          )}
          {stage === 'showdown' && (
            <>
              <button
                type="button"
                onClick={handleRebet}
                disabled={lastBets.ante <= 0}
                className="px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-50 border border-stone-500 text-stone-200 font-black text-xs uppercase tracking-wide cursor-pointer"
              >
                Rebet
              </button>
              <button
                type="button"
                onClick={handleNextHand}
                className="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 border border-orange-400/70 text-white font-black text-xs uppercase tracking-wide cursor-pointer"
              >
                Next Hand
              </button>
            </>
          )}
        </div>
      </div>

      {/* Paytables */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 z-10">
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

      <div className="text-center text-[8.5px] font-mono text-stone-500 z-10">
        <Key>D</Key> Deal · <Key>C</Key> Call · <Key>F</Key> Fold · <Key>N</Key> Next · <Key>R</Key> Rebet
      </div>
    </div>
  );
}
