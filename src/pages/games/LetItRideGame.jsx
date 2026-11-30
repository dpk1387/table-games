import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { evaluateLetItRideHand, evaluateLirThreeCardBonus } from '@/lib/casino/poker';
import { Play, X } from 'lucide-react';

export default function LetItRideGame({ ctx }) {
  const { currentLirTier, currentMpBettor, handleAddLirChip, handleClearAllLirBets, handleClearLirBet, handleDealLir, handleLirInputBlur, handleLirInputChange, handleLirLetItRide, handleLirPullBack, handleNextLirHand, handleRebetLir, handleShowLirCards, isAdvantage, isMultiplayer, isRigged, isUnfair, lirBets, lirCardsRevealed, lirCommunityCards, lirDealing, lirError, lirInputTexts, lirLastBets, lirLastBetsByPlayer, lirPlayerCards, lirResultBanner, lirSelectedChip, lirSpot1Active, lirSpot2Active, lirStage, money, setLirSelectedChip, setMpStage } = ctx;

  return (
        /* ============================================================== */
        /* GAME VIEW 12: LET IT RIDE FELT LAYOUT                          */
        /* ============================================================== */
        (() => {
          const allCommRevealed = lirCommunityCards.length === 2 && lirCommunityCards.every((c) => !c.hidden);
          const revealedCommCount = lirCommunityCards.filter((c) => !c.hidden).length;
          const activeMainSpots = (lirSpot1Active ? 1 : 0) + (lirSpot2Active ? 1 : 0) + 1;
          const activeMainWager = (lirBets.base || 0) * activeMainSpots;
          const totalLirInAction = activeMainWager + (lirBets.bonus3 || 0);
          const liveEval =
            lirCardsRevealed && lirPlayerCards.length === 3 && allCommRevealed
              ? evaluateLetItRideHand([...lirPlayerCards, ...lirCommunityCards], isUnfair, isRigged, isAdvantage)
              : null;
          const bonusEval =
            lirCardsRevealed && lirPlayerCards.length === 3 && lirStage === 'showdown'
              ? evaluateLirThreeCardBonus(lirPlayerCards, isUnfair, isRigged)
              : null;
          const prevLastBets =
            isMultiplayer && currentMpBettor
              ? lirLastBetsByPlayer[currentMpBettor.id] || {}
              : lirLastBets;

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#28330b] via-[#1b2207] to-[#101404] border-4 sm:border-8 border-[#465914] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* ERROR BANNER */}
              {lirError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {lirError}
                </div>
              )}

              {/* TOP BAR: 2 COMMUNITY CARDS + PAYTABLE REFERENCE */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-[#141a05]/85 border border-lime-700/60 rounded-2xl p-2.5 sm:p-3 z-10">
                <div className="flex flex-col items-center md:items-start gap-1.5 w-full md:w-auto">
                  <div className="flex items-center gap-2 flex-wrap justify-center md:justify-start">
                    <span className="text-[10px] uppercase tracking-widest text-lime-300 font-black">
                      Community Cards ({revealedCommCount}/2 Revealed)
                    </span>
                    {bonusEval && bonusEval.win && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/50">
                        3 Card Bonus: {bonusEval.name} ({bonusEval.mult}:1)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 justify-center">
                    {lirCommunityCards.length > 0 ? (
                      lirCommunityCards.map((c, i) => (
                        <div key={`lir-c-${i}`} className="flex flex-col items-center gap-0.5">
                          <CardView card={c} size="small" />
                          <span className="text-[9px] font-mono text-lime-300/75">
                            {i === 0 ? 'Community #1' : 'Community #2'}
                          </span>
                        </div>
                      ))
                    ) : (
                      ['Community #1', 'Community #2'].map((lbl, i) => (
                        <div key={`lir-cb-${i}`} className="flex flex-col items-center gap-0.5">
                          <CardView card={{ hidden: true }} size="small" />
                          <span className="text-[9px] font-mono text-lime-300/60">{lbl}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-center md:items-end gap-1 text-center md:text-right">
                  <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
                    Each Active Bet Paid Equally · {isAdvantage ? 'Pair of 8+ (1:1)' : isRigged ? 'Pair of J+ (1:1)' : 'Pair of 10+ (1:1)'}
                  </div>
                  <div className="text-[10px] text-lime-100/85 font-mono flex flex-wrap justify-center md:justify-end gap-x-2.5 gap-y-0.5">
                    <span>RF {isRigged ? '300:1' : isUnfair ? '500:1' : '1,000:1'}</span>
                    <span>SF {isRigged ? '100:1' : '200:1'}</span>
                    <span>4K {isRigged ? '40:1' : '50:1'}</span>
                    <span>FH {isRigged ? '8:1' : isUnfair ? '10:1' : '11:1'}</span>
                    <span>FL {isRigged ? '6:1' : isUnfair ? '7:1' : '8:1'}</span>
                    <span>ST {isRigged ? '4:1' : '5:1'}</span>
                    <span>3K 3:1</span>
                    <span>2P 2:1</span>
                  </div>
                </div>
              </div>

              {/* SHOWDOWN RESULT BANNER */}
              {lirResultBanner && (
                <div className="p-2.5 rounded-2xl bg-gradient-to-r from-lime-950 via-[#232d08] to-lime-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-amber-300">🏆 {lirResultBanner.text}</span>
                    {lirResultBanner.handName && (
                      <span className="text-lime-100 font-mono text-[11px]">{lirResultBanner.handName}</span>
                    )}
                  </div>
                  <div className={`text-sm font-mono font-black ${lirResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {lirResultBanner.netProfit >= 0
                      ? `+${money(lirResultBanner.netProfit)}`
                      : `-${money(Math.abs(lirResultBanner.netProfit))}`}
                  </div>
                  {lirResultBanner.notes?.length > 0 && (
                    <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-lime-800/60 pt-1">
                      {lirResultBanner.notes.map((note, i) => (
                        <span key={i}><span className="text-amber-400">▪</span> {note}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MAIN TABLE WORKSPACE: LEFT BETTING SPOTS + RIGHT PLAYER CARDS & ACTIONS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

                {/* LEFT COLUMN: 3 EQUAL CIRCULAR SPOTS ($, 1, 2) + 3 CARD BONUS ABOVE 1 */}
                <div className="lg:col-span-5 bg-[#181f06]/90 p-3 rounded-2xl border-2 border-lime-700/60 shadow-2xl flex flex-col justify-between gap-3">
                  {/* TOP ROW: 3 CARD BONUS CIRCLE DIRECTLY ABOVE BET 1 */}
                  <div className="flex justify-center">
                    <div
                      onClick={() => handleAddLirChip('bonus3', lirSelectedChip)}
                      className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-md relative shrink-0 ${
                        (lirBets.bonus3 || 0) > 0
                          ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                          : 'bg-[#101404] border-lime-700/60 hover:border-amber-400'
                      }`}
                    >
                      {lirStage === 'betting' && !lirDealing && (lirBets.bonus3 || 0) > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearLirBet('bonus3');
                          }}
                          className="absolute top-1 right-2 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900"
                          title="Clear 3 Card Bonus"
                        >
                          <X size={9} />
                        </button>
                      )}
                      <span className="text-[8.5px] sm:text-[9.5px] font-black text-amber-300 tracking-wider uppercase text-center leading-tight px-1">
                        3 CARD BONUS
                      </span>
                      <input
                        type="text"
                        disabled={lirStage !== 'betting' || lirDealing}
                        value={lirInputTexts.bonus3 ?? ''}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleLirInputChange('bonus3', e.target.value)}
                        onBlur={() => handleLirInputBlur('bonus3')}
                        placeholder="0"
                        className="w-14 sm:w-16 bg-black/50 border border-amber-500/40 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                      />
                      <span className="text-[7.5px] text-amber-200/70 font-mono">
                        {isRigged ? '30:1' : isUnfair ? '40:1' : '50:1'}
                      </span>
                    </div>
                  </div>

                  {/* BOTTOM ROW: THREE CIRCLES ($ ON LEFT, 1 IN CENTER, 2 ON RIGHT) */}
                  <div className="flex items-center justify-center gap-3 sm:gap-4">
                    {/* $ SPOT (ON THE LEFT) */}
                    <div
                      onClick={() => handleAddLirChip('base', lirSelectedChip)}
                      className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow relative overflow-hidden shrink-0 ${
                        (lirBets.base || 0) > 0
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.35)]'
                          : 'bg-[#101404] border-lime-800/60 hover:border-emerald-400'
                      }`}
                    >
                      {/* Faded Big $ Watermark */}
                      <span className="absolute inset-0 flex items-center justify-center text-4xl sm:text-5xl font-black text-lime-400/20 pointer-events-none select-none font-sans">
                        $
                      </span>
                      {lirStage === 'betting' && !lirDealing && (lirBets.base || 0) > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearLirBet('base');
                          }}
                          className="absolute top-1 right-2 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900 z-10"
                          title="Clear Base Wager"
                        >
                          <X size={9} />
                        </button>
                      )}
                      <span className="text-[10px] font-black text-emerald-300 tracking-wider uppercase z-10">
                        $
                      </span>
                      <span className="text-xs sm:text-sm font-mono font-black text-amber-300 z-10">
                        {money(lirBets.base || 0)}
                      </span>
                      <span className="text-[7.5px] font-mono text-emerald-200/70 z-10">
                        Locked
                      </span>
                    </div>

                    {/* 1 SPOT (IN THE CENTER) */}
                    <div
                      onClick={() => handleAddLirChip('base', lirSelectedChip)}
                      className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow relative overflow-hidden shrink-0 ${
                        !lirSpot1Active
                          ? 'bg-slate-900/60 border-slate-700/70 opacity-60'
                          : lirStage === 'decision1'
                          ? 'bg-amber-400/25 border-amber-400 ring-2 ring-amber-400 animate-pulse'
                          : (lirBets.base || 0) > 0
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.35)]'
                          : 'bg-[#101404] border-lime-800/60 hover:border-emerald-400'
                      }`}
                    >
                      {/* Faded Big 1 Watermark */}
                      <span className="absolute inset-0 flex items-center justify-center text-4xl sm:text-5xl font-black text-lime-400/20 pointer-events-none select-none font-sans">
                        1
                      </span>
                      {lirStage === 'betting' && !lirDealing && (lirBets.base || 0) > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearLirBet('base');
                          }}
                          className="absolute top-1 right-2 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900 z-10"
                          title="Clear Base Wager"
                        >
                          <X size={9} />
                        </button>
                      )}
                      <span className="text-[10px] font-black text-lime-300 tracking-wider uppercase z-10">
                        1
                      </span>
                      <span className="text-xs sm:text-sm font-mono font-black text-amber-300 z-10">
                        {!lirSpot1Active ? 'PULLED' : money(lirBets.base || 0)}
                      </span>
                      <span className="text-[7.5px] font-mono text-lime-200/70 z-10">
                        {lirStage === 'decision1' ? 'Pull / Ride' : 'Spot 1'}
                      </span>
                    </div>

                    {/* 2 SPOT (ON THE RIGHT) */}
                    <div
                      onClick={() => handleAddLirChip('base', lirSelectedChip)}
                      className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow relative overflow-hidden shrink-0 ${
                        !lirSpot2Active
                          ? 'bg-slate-900/60 border-slate-700/70 opacity-60'
                          : lirStage === 'decision2'
                          ? 'bg-amber-400/25 border-amber-400 ring-2 ring-amber-400 animate-pulse'
                          : (lirBets.base || 0) > 0
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.35)]'
                          : 'bg-[#101404] border-lime-800/60 hover:border-emerald-400'
                      }`}
                    >
                      {/* Faded Big 2 Watermark */}
                      <span className="absolute inset-0 flex items-center justify-center text-4xl sm:text-5xl font-black text-lime-400/20 pointer-events-none select-none font-sans">
                        2
                      </span>
                      {lirStage === 'betting' && !lirDealing && (lirBets.base || 0) > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearLirBet('base');
                          }}
                          className="absolute top-1 right-2 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900 z-10"
                          title="Clear Base Wager"
                        >
                          <X size={9} />
                        </button>
                      )}
                      <span className="text-[10px] font-black text-lime-300 tracking-wider uppercase z-10">
                        2
                      </span>
                      <span className="text-xs sm:text-sm font-mono font-black text-amber-300 z-10">
                        {!lirSpot2Active ? 'PULLED' : money(lirBets.base || 0)}
                      </span>
                      <span className="text-[7.5px] font-mono text-lime-200/70 z-10">
                        {lirStage === 'decision2' ? 'Pull / Ride' : 'Spot 2'}
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] font-mono text-lime-200/80 text-center bg-[#101404] py-1.5 px-2 rounded-xl border border-lime-900/70">
                    Per spot: <strong className="text-amber-300">{money(lirBets.base || 0)}</strong> · Active: <strong className="text-emerald-300">{money(activeMainWager)}</strong> ({activeMainSpots}/3)
                  </div>
                </div>

                {/* RIGHT COLUMN: PLAYER 3 CARDS + PULL BACK / LET IT RIDE + CHIPS */}
                <div className="lg:col-span-7 bg-[#181f06]/90 p-3 rounded-2xl border border-lime-700/60 shadow-2xl flex flex-col justify-between gap-2.5">

                  {/* PLAYER 3 HOLE CARDS */}
                  <div className="flex items-center justify-between gap-3 bg-[#101404] p-2.5 rounded-xl border border-lime-800/60">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] uppercase tracking-widest text-lime-300 font-black">
                        {isMultiplayer && currentMpBettor ? `${currentMpBettor.name}'s 3 Cards` : 'Your 3 Cards'}
                      </span>
                      {liveEval ? (
                        <span className={`text-xs font-bold font-mono ${liveEval.win ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {liveEval.handName} · {liveEval.outcomeLabel}
                        </span>
                      ) : lirCardsRevealed && lirPlayerCards.length === 3 ? (
                        <span className="text-[11px] font-mono text-lime-200/85">
                          {lirStage === 'decision1'
                            ? 'After 3 Cards: Pull Back Bet #1 or Let It Ride'
                            : lirStage === 'decision2'
                            ? 'After 4 Cards: Pull Back Bet #2 or Let It Ride'
                            : ''}
                        </span>
                      ) : null}
                      {isMultiplayer && !lirCardsRevealed && (lirStage === 'decision1' || lirStage === 'decision2') && (
                        <button
                          type="button"
                          onClick={handleShowLirCards}
                          disabled={lirDealing}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow cursor-pointer transition-transform active:scale-95 w-fit"
                        >
                          Show Cards
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {lirPlayerCards.length > 0 ? (
                        lirPlayerCards.map((c, i) => <CardView key={`lir-p-${i}`} card={c} size="small" />)
                      ) : (
                        <>
                          <CardView key="lir-pb-1" card={{ hidden: true }} size="small" />
                          <CardView key="lir-pb-2" card={{ hidden: true }} size="small" />
                          <CardView key="lir-pb-3" card={{ hidden: true }} size="small" />
                        </>
                      )}
                    </div>
                  </div>

                  {/* DECISION BUTTONS */}
                  {!lirDealing && (!isMultiplayer || lirCardsRevealed) && (lirStage === 'decision1' || lirStage === 'decision2') && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleLirPullBack}
                        className="py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 border border-cyan-300/60 text-slate-950 font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Pull Back {lirStage === 'decision1' ? 'Bet #1' : 'Bet #2'} <Key>P</Key>
                      </button>
                      <button
                        type="button"
                        onClick={handleLirLetItRide}
                        className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 border border-amber-300/60 text-slate-950 font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Let It Ride <Key>L</Key>
                      </button>
                    </div>
                  )}

                  {/* BOTTOM CONTROLS: CHIPS + DEAL OR SHOWDOWN NEXT HAND */}
                  {lirStage === 'betting' ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#101404] p-2.5 rounded-xl border border-lime-800/80">
                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setLirSelectedChip('clear')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            lirSelectedChip === 'clear'
                              ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                              : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                          }`}
                        >
                          ✕ Clear
                        </button>

                        <button
                          type="button"
                          onClick={() => setLirSelectedChip('max')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            lirSelectedChip === 'max'
                              ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                              : 'bg-lime-950 text-amber-200 border border-amber-500/60 hover:bg-lime-900'
                          }`}
                        >
                          MAX
                        </button>

                        {currentLirTier.chips.map((chipVal) => (
                          <button
                            key={chipVal}
                            type="button"
                            onClick={() => setLirSelectedChip(chipVal)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                              lirSelectedChip === chipVal
                                ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                                : 'bg-[#29340b] text-lime-200 border border-lime-700 hover:bg-[#3a4910]'
                            }`}
                          >
                            {money(chipVal)}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={handleClearAllLirBets}
                          disabled={lirDealing || (lirBets.base <= 0 && lirBets.bonus3 <= 0)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          Clear All
                        </button>
                        <button
                          type="button"
                          onClick={handleRebetLir}
                          disabled={lirDealing || (prevLastBets.base || 0) <= 0}
                          className="px-2.5 py-1.5 rounded-lg bg-lime-900 hover:bg-lime-800 disabled:opacity-40 text-lime-200 text-[11px] font-bold cursor-pointer"
                        >
                          Same Bet <Key>S</Key>
                        </button>
                        <button
                          type="button"
                          onClick={handleDealLir}
                          disabled={lirDealing || lirBets.base <= 0}
                          className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                            lirDealing || lirBets.base <= 0
                              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                              : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                          }`}
                        >
                          <Play size={14} />
                          <span>{lirDealing ? 'Dealing...' : <>Deal Hand<Key>Enter</Key></>}</span>
                        </button>
                      </div>
                    </div>
                  ) : lirStage === 'showdown' ? (
                    <div className="flex items-center justify-between gap-2 bg-[#101404] p-2.5 rounded-xl border border-lime-800/80">
                      <span className="text-xs font-mono font-black text-amber-300">
                        Total In Action: {money(totalLirInAction)}
                      </span>
                      {isMultiplayer ? (
                        <button
                          type="button"
                          onClick={() => setMpStage('results')}
                          className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          View Leaderboard →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleNextLirHand}
                          className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-lime-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          Next Hand <Key>Enter</Key> →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-[#101404] px-3 py-2 rounded-xl border border-lime-800/80 text-xs font-mono text-lime-200">
                      <span>
                        {lirDealing
                          ? 'Revealing cards...'
                          : isMultiplayer && !lirCardsRevealed
                          ? `Pass device to ${currentMpBettor?.name || 'next player'} and click Show Cards`
                          : <>Choose Pull Back<Key>P</Key> or Let It Ride<Key>L</Key></>}
                      </span>
                      <span className="font-black text-amber-300">
                        In Action: {money(totalLirInAction)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()
  );
}
