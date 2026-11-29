import { Key } from '@/lib/shortcut';
import React, { useState } from 'react';
import { KENO_PAYOUTS_FAIR, KENO_PAYOUTS_UNFAIR } from '@/lib/casino/keno';
import { Play } from 'lucide-react';

export default function KenoGame({ ctx }) {
  const [showKenoResultsTable, setShowKenoResultsTable] = useState(false);
  const { activeBettors, currentKenoTier, getValidatedKenoN, handleAddKenoChip, handleClearKenoSpots, handleKenoRandomCountBlur, handleKenoRandomCountChange, handleKenoWagerInputBlur, handleKenoWagerInputChange, handleQuickPickKeno, handleRebetKeno, handleSkipKenoAutoplay, handleStartFixedKenoAutoplay, handleStartKenoDraw, handleToggleContinuousKenoAutoplay, handleToggleKenoSpot, isMultiplayer, isRigged, isUnfair, kenoAutoplayMode, kenoAutoplayNRef, kenoAutoplayRemaining, kenoAutoplayStatsRef, kenoAutoplaySummary, kenoAutoplayTotal, kenoDrawHistory, kenoDrawing, kenoDrawnNumbers, kenoOutcomeTally = {}, kenoError, kenoLastTicket, kenoLockedWagerRef, kenoMaxNumber, kenoRandomCountInput, kenoResultBanner, kenoRevealedCount, kenoSelectedSpots, kenoWager, kenoWagerInput, money, mpCurrentBetIndex, mpPendingKenoResults, mpStage, setKenoAutoplaySummary, setMpPendingKenoResults, updateMpRoundSettlement } = ctx;

  // Recent draws list only shows rounds that actually returned something.
  const kenoWinningDraws = (kenoDrawHistory || []).filter((h) => (h.mult || 0) > 0);
  const resultsPaytable = isUnfair ? KENO_PAYOUTS_UNFAIR : KENO_PAYOUTS_FAIR;

  return (
        /* ============================================================== */
        /* GAME VIEW 11: KENO (1–80 CASINO DRAW & AUTOPLAY)               */
        /* ============================================================== */
        (() => {
          const revealedDrawn = kenoDrawnNumbers.slice(0, kenoRevealedCount);
          const revealedSet = new Set(revealedDrawn);
          const selectedSet = new Set(kenoSelectedSpots);
          const liveCatches = kenoSelectedSpots.filter((n) => revealedSet.has(n)).length;
          const activeSpotCount = kenoSelectedSpots.length;
          const paytableMap = (isUnfair ? KENO_PAYOUTS_UNFAIR : KENO_PAYOUTS_FAIR)[activeSpotCount] || {};
          const payRows = Object.entries(paytableMap)
            .map(([c, m]) => ({ catches: Number(c), mult: Number(m) }))
            .sort((a, b) => b.catches - a.catches);
          const isControlsLocked = kenoDrawing || kenoAutoplayMode !== 'none';
          const fixedCurrentRound = kenoAutoplayMode === 'fixed'
            ? Math.min(kenoAutoplayTotal, kenoAutoplayTotal - kenoAutoplayRemaining + 1)
            : 0;

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#200c36] via-[#130624] to-[#080212] border-4 sm:border-8 border-[#43196e] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* TOP STATUS / AUTOPLAY BAR / BANNERS */}
              <div className="space-y-2 z-10">
                {kenoError && (
                  <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg">
                    ⚠️ {kenoError}
                  </div>
                )}

                {kenoAutoplayMode !== 'none' && (
                  <div className="p-2.5 rounded-xl bg-[#1a0a2e] border-2 border-amber-400/80 flex items-center justify-between gap-3 flex-wrap shadow-xl">
                    <div className="flex items-center gap-2.5 flex-wrap text-xs">
                      <span className="px-2 py-0.5 rounded bg-amber-400 text-black font-black uppercase text-[10px] animate-pulse">
                        {kenoAutoplayMode === 'fixed'
                          ? `Autoplay ${fixedCurrentRound}/${kenoAutoplayTotal}`
                          : `Autoplay ON (${kenoAutoplayStatsRef.current.rounds + (kenoDrawing ? 1 : 0)})`}
                      </span>
                      <span className="font-mono text-violet-200">
                        N={kenoAutoplayNRef.current} · Wager: <strong className="text-amber-300">{money(kenoLockedWagerRef.current)}</strong>
                      </span>
                      <span className="font-mono text-xs">
                        Session Net:{' '}
                        <strong className={kenoAutoplayStatsRef.current.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                          {kenoAutoplayStatsRef.current.netProfit >= 0
                            ? `+${money(kenoAutoplayStatsRef.current.netProfit)}`
                            : `-${money(Math.abs(kenoAutoplayStatsRef.current.netProfit))}`}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      {kenoAutoplayMode === 'fixed' && (
                        <button
                          type="button"
                          onClick={handleSkipKenoAutoplay}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer shadow transition-transform active:scale-95"
                        >
                          Skip Remaining ({kenoAutoplayRemaining}) ⏭
                        </button>
                      )}
                      {kenoAutoplayMode === 'endless' && (
                        <button
                          type="button"
                          onClick={handleToggleContinuousKenoAutoplay}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer shadow"
                        >
                          Stop Autoplay
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {kenoAutoplaySummary && (
                  <div className="p-3 rounded-xl bg-[#160829] border border-emerald-500/70 flex items-center justify-between gap-3 flex-wrap shadow-lg text-xs">
                    <div className="space-y-0.5">
                      <div className="font-black text-amber-300 flex items-center gap-2 flex-wrap">
                        <span>Autoplay Summary ({kenoAutoplaySummary.rounds} Rounds)</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-violet-950 border border-violet-600/60 text-violet-200">
                          {kenoAutoplaySummary.stoppedReason}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-200 flex items-center gap-3 flex-wrap">
                        <span>Wagered: <strong className="text-white">{money(kenoAutoplaySummary.wagered)}</strong></span>
                        <span>Returned: <strong className="text-amber-300">{money(kenoAutoplaySummary.returned)}</strong></span>
                        <span>
                          Net P/L:{' '}
                          <strong className={kenoAutoplaySummary.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {kenoAutoplaySummary.netProfit >= 0
                              ? `+${money(kenoAutoplaySummary.netProfit)}`
                              : `-${money(Math.abs(kenoAutoplaySummary.netProfit))}`}
                          </strong>
                        </span>
                        <span>Best Catch: <strong className="text-cyan-300">{kenoAutoplaySummary.bestCatch}</strong></span>
                        <span>Best Payout: <strong className="text-emerald-300">{money(kenoAutoplaySummary.bestPayout)}</strong></span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setKenoAutoplaySummary(null)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {/* RESULT / MULTIPLAYER REVEAL BANNER */}
                {kenoResultBanner && (
                  <div className="flex flex-col items-center gap-2">
                    <div
                      className={`px-4 py-1.5 rounded-xl border text-center font-black text-xs sm:text-sm shadow-lg ${
                        kenoResultBanner.type === 'win'
                          ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                          : kenoResultBanner.type === 'push'
                          ? 'bg-amber-950/90 border-amber-400 text-amber-300'
                          : 'bg-rose-950/90 border-rose-500 text-rose-200'
                      }`}
                    >
                      {kenoResultBanner.text}
                    </div>

                    {isMultiplayer && mpPendingKenoResults && (
                      <button
                        type="button"
                        onClick={() => {
                          updateMpRoundSettlement(mpPendingKenoResults);
                          setMpPendingKenoResults(null);
                        }}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-xs shadow-xl cursor-pointer transition-transform active:scale-95"
                      >
                        View Round Results &amp; Next →
                      </button>
                    )}
                  </div>
                )}

                {/* 20-BALL DRAW TICKER */}
                <div className="bg-[#0e041b] border border-violet-800/70 rounded-xl p-2 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black uppercase tracking-wider text-violet-300 mr-1">
                      Drawn ({kenoRevealedCount}/{isRigged ? 18 : 20}):
                    </span>
                    {revealedDrawn.length === 0 ? (
                      <span className="text-[11px] text-slate-400 italic">
                        Pick 1–10 spots or Quick Pick, then click Draw
                      </span>
                    ) : (
                      revealedDrawn.map((num, idx) => {
                        const isCatch = selectedSet.has(num);
                        return (
                          <span
                            key={`kball-${num}-${idx}`}
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono font-black border ${
                              isCatch
                                ? 'bg-amber-400 text-black border-amber-200 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                                : 'bg-violet-900/80 text-violet-100 border-violet-500/60'
                            }`}
                          >
                            {num}
                          </span>
                        );
                      })
                    )}
                  </div>

                  {activeSpotCount > 0 && kenoRevealedCount > 0 && (
                    <div className="text-xs font-mono font-black text-amber-300 shrink-0 ml-auto">
                      Catches: {liveCatches}/{activeSpotCount}
                    </div>
                  )}
                </div>
              </div>

              {/* MAIN CONTENT: 1–80 KENO BOARD + PAYTABLE / AUTOPLAY SIDEBAR */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start z-10">

                {/* LEFT: 1–80 BOARD */}
                <div className="lg:col-span-8 bg-[#0e041b] border-2 border-violet-700/70 rounded-2xl p-2 sm:p-3 space-y-2 shadow-inner">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-violet-300 px-0.5">
                    <span>Top (1–40)</span>
                    <div className="flex items-center gap-3 text-[10px] font-semibold normal-case">
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 border border-indigo-300 inline-block" /> Spot
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600/70 border border-emerald-400 inline-block" /> Drawn
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 border border-amber-200 inline-block" /> Catch
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
                    {Array.from({ length: 40 }, (_, i) => i + 1).map((num) => {
                      const isSelected = selectedSet.has(num);
                      const isDrawn = revealedSet.has(num);
                      const isCatch = isSelected && isDrawn;
                      return (
                        <button
                          key={`knum-${num}`}
                          type="button"
                          disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handleToggleKenoSpot(num)}
                          className={`h-8 sm:h-10 rounded-lg font-mono font-black text-xs sm:text-sm border transition-all flex items-center justify-center relative cursor-pointer disabled:cursor-default ${
                            isCatch
                              ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-black border-amber-100 scale-[1.03] shadow-[0_0_12px_rgba(251,191,36,0.75)] ring-1 ring-emerald-300'
                              : isSelected
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-300 shadow-md'
                              : isDrawn
                              ? 'bg-emerald-900/75 text-emerald-200 border-emerald-400/80'
                              : 'bg-[#1a0a2e] hover:bg-[#271045] text-violet-200 border-violet-800/70'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-violet-700/60 pt-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-violet-300 px-0.5">
                    <span>Bottom (41–{kenoMaxNumber})</span>
                    <span className="font-mono text-amber-300">
                      Selected: {activeSpotCount}/10 Spots
                    </span>
                  </div>

                  <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
                    {Array.from({ length: kenoMaxNumber - 40 }, (_, i) => i + 41).map((num) => {
                      const isSelected = selectedSet.has(num);
                      const isDrawn = revealedSet.has(num);
                      const isCatch = isSelected && isDrawn;
                      return (
                        <button
                          key={`knum-${num}`}
                          type="button"
                          disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handleToggleKenoSpot(num)}
                          className={`h-8 sm:h-10 rounded-lg font-mono font-black text-xs sm:text-sm border transition-all flex items-center justify-center relative cursor-pointer disabled:cursor-default ${
                            isCatch
                              ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-black border-amber-100 scale-[1.03] shadow-[0_0_12px_rgba(251,191,36,0.75)] ring-1 ring-emerald-300'
                              : isSelected
                              ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-300 shadow-md'
                              : isDrawn
                              ? 'bg-emerald-900/75 text-emerald-200 border-emerald-400/80'
                              : 'bg-[#1a0a2e] hover:bg-[#271045] text-violet-200 border-violet-800/70'
                          }`}
                        >
                          {num}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT: QUICK PICK, AUTOPLAY & LIVE PAYTABLE */}
                <div className="lg:col-span-4 space-y-2.5">
                  {/* QUICK PICK & SPOT CONTROLS */}
                  <div className="bg-[#0e041b] border border-violet-700/70 rounded-2xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                        Ticket Tools
                      </span>
                      <span className="text-[10px] font-mono text-violet-300">
                        {isRigged ? 'Rigged · 18 Balls' : isUnfair ? 'Unfair Odds' : 'Fair Odds'} · FOR 1
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handleQuickPickKeno(5)}
                        className="py-1.5 px-2 rounded-xl bg-violet-900 hover:bg-violet-800 border border-violet-500/70 text-white font-black text-xs cursor-pointer disabled:opacity-40"
                      >
                        Quick Pick 5
                      </button>
                      <button
                        type="button"
                        disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handleQuickPickKeno(10)}
                        className="py-1.5 px-2 rounded-xl bg-indigo-900 hover:bg-indigo-800 border border-indigo-500/70 text-white font-black text-xs cursor-pointer disabled:opacity-40"
                      >
                        Quick Pick 10 <Key>Q</Key>
                      </button>
                      <button
                        type="button"
                        disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                        onClick={handleClearKenoSpots}
                        className="py-1.5 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-200 font-bold text-xs cursor-pointer disabled:opacity-40"
                      >
                        Clear Board
                      </button>
                    </div>

                    {/* AUTOPLAY CONTROLS (SOLO) */}
                    {!isMultiplayer && (
                      <div className="pt-2 border-t border-violet-800/70 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] font-bold text-violet-200">
                            Random Spots (N):
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              inputMode="numeric"
                              disabled={isControlsLocked}
                              value={kenoRandomCountInput}
                              onChange={(e) => handleKenoRandomCountChange(e.target.value)}
                              onBlur={handleKenoRandomCountBlur}
                              className="w-12 bg-black/50 border border-amber-400/60 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-1 focus:outline-none focus:border-amber-300 disabled:opacity-50"
                            />
                            <span className="text-[10px] text-violet-300/80">(1–10)</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            disabled={isControlsLocked}
                            onClick={() => handleStartFixedKenoAutoplay(10)}
                            className="py-1.5 px-2 rounded-xl bg-amber-950/90 hover:bg-amber-900 border border-amber-500/70 text-amber-200 font-black text-xs cursor-pointer disabled:opacity-40"
                          >
                            Autoplay 10
                          </button>
                          <button
                            type="button"
                            disabled={isControlsLocked}
                            onClick={() => handleStartFixedKenoAutoplay(25)}
                            className="py-1.5 px-2 rounded-xl bg-amber-950/90 hover:bg-amber-900 border border-amber-500/70 text-amber-200 font-black text-xs cursor-pointer disabled:opacity-40"
                          >
                            Autoplay 25
                          </button>
                          <button
                            type="button"
                            disabled={kenoAutoplayMode === 'fixed' || (kenoDrawing && kenoAutoplayMode !== 'endless')}
                            onClick={handleToggleContinuousKenoAutoplay}
                            className={`py-1.5 px-2 rounded-xl border font-black text-xs cursor-pointer disabled:opacity-40 ${
                              kenoAutoplayMode === 'endless'
                                ? 'bg-emerald-500 text-black border-emerald-300 shadow-lg'
                                : 'bg-violet-950 hover:bg-violet-900 border-violet-600/70 text-violet-200'
                            }`}
                          >
                            Auto <Key>A</Key>: {kenoAutoplayMode === 'endless' ? 'ON' : 'OFF'}
                          </button>
                        </div>

                        <p className="text-[10px] text-violet-300/90">
                          Autoplay draws {getValidatedKenoN(kenoRandomCountInput)} random spots every round.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* LIVE PAYTABLE FOR CURRENT SPOT COUNT */}
                  <div className="bg-[#0e041b] border border-violet-700/70 rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                        {activeSpotCount > 0 ? `${activeSpotCount}-Spot Paytable` : 'Select 1–10 Spots'}
                      </span>
                      <span className="text-[10px] font-mono text-violet-300">
                        {activeSpotCount > 0 ? 'Hits · For 1 · Payout' : ''}
                      </span>
                    </div>

                    {activeSpotCount === 0 ? (
                      <div className="text-[11px] text-slate-400 py-2 text-center">
                        Click numbers on the 1–{kenoMaxNumber} board or use Quick Pick 5 / 10 to view live payouts.
                      </div>
                    ) : (
                      <div className="space-y-1 text-xs font-mono">
                        {payRows.map((row) => {
                          const isHitNow = kenoRevealedCount === (isRigged ? 18 : 20) && liveCatches === row.catches;
                          const estReturn = Math.round(kenoWager * row.mult);
                          return (
                            <div
                              key={`kpt-${row.catches}`}
                              className={`flex items-center justify-between px-2 py-1 rounded-lg border ${
                                isHitNow
                                  ? 'bg-amber-400 text-black border-amber-200 font-black shadow'
                                  : 'bg-[#17092b] text-slate-200 border-violet-900/60'
                              }`}
                            >
                              <span>{row.catches} {row.catches === 1 ? 'Hit' : 'Hits'}</span>
                              <span>{money(row.mult)} for 1</span>
                              <span className={isHitNow ? 'text-black font-black' : 'text-amber-300 font-bold'}>
                                {money(estReturn)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* RECENT WINS HISTORY */}
                  {(
                    <div className="bg-[#0e041b] border border-violet-700/70 rounded-2xl p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-violet-300 block">
                          Recent Wins
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowKenoResultsTable(true)}
                          className="px-2 py-0.5 rounded-lg bg-violet-900/70 hover:bg-violet-800 border border-violet-600/60 text-[10px] font-black text-amber-300 cursor-pointer"
                        >
                          Results Table
                        </button>
                      </div>
                      <div className="space-y-1 max-h-28 overflow-y-auto pr-1 text-[11px] font-mono">
                        {kenoWinningDraws.length === 0 && (
                          <div className="text-violet-400/80 italic px-2 py-0.5">No winning draws yet.</div>
                        )}
                        {kenoWinningDraws.slice(0, 6).map((h, idx) => (
                          <div key={`kh-${idx}`} className="flex items-center justify-between px-2 py-0.5 rounded bg-[#160829]">
                            <span className="text-violet-200">
                              {h.catches}/{h.spots.length} hits {h.mult > 0 ? `(${h.mult}x)` : ''}
                            </span>
                            <span className={h.netProfit > 0 ? 'text-emerald-400 font-bold' : h.netProfit === 0 ? 'text-amber-300 font-bold' : 'text-rose-400'}>
                              {h.netProfit > 0 ? `+${money(h.netProfit)}` : h.netProfit === 0 ? '0' : `-${money(Math.abs(h.netProfit))}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* KENO RESULTS TABLE MODAL */}
              {showKenoResultsTable && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                  <div className="bg-[#0e041b] border-2 border-violet-600/80 rounded-3xl w-full max-w-2xl p-5 shadow-2xl space-y-3 relative max-h-[90vh] overflow-y-auto">
                    <button
                      type="button"
                      onClick={() => setShowKenoResultsTable(false)}
                      className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-violet-900 hover:bg-violet-800 text-violet-100 text-xs font-black cursor-pointer"
                    >
                      ✕
                    </button>
                    <div className="text-amber-300 font-black text-base border-b border-violet-800 pb-2">
                      Keno Results Table
                    </div>
                    <div className="text-[11px] text-violet-300">
                      How many times this session landed on each number of hits for each number of spots.
                      <span className="ml-2 inline-flex items-center gap-1">
                        <span className="inline-block w-3 h-3 rounded bg-emerald-600/70 border border-emerald-400/70" />
                        <span className="text-emerald-300">pays out</span>
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] font-mono border-collapse">
                        <thead>
                          <tr className="text-violet-300">
                            <th className="py-1 pr-2 text-left font-sans">Catches</th>
                            {Array.from({ length: 10 }, (_, i) => i + 1).map((sp) => (
                              <th key={`krt-h-${sp}`} className="py-1 px-1 text-center">{sp}S</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-violet-900/50">
                          {Array.from({ length: 11 }, (_, r) => 10 - r).map((catches) => (
                            <tr key={`krt-r-${catches}`}>
                              <td className="py-1 pr-2 text-left font-bold text-slate-300">{catches}</td>
                              {Array.from({ length: 10 }, (_, i) => i + 1).map((sp) => {
                                const count = kenoOutcomeTally[`${sp}-${catches}`] || 0;
                                const mult = resultsPaytable[sp]?.[catches];
                                const pays = (mult || 0) > 0;
                                return (
                                  <td
                                    key={`krt-c-${sp}-${catches}`}
                                    title={pays ? `${sp} spots, ${catches} catches pays ${mult}:1` : undefined}
                                    className={`py-1 px-1 text-center ${pays ? 'bg-emerald-900/50 border border-emerald-600/50' : ''} ${count > 0 ? 'text-amber-300 font-bold' : pays ? 'text-emerald-500/60' : 'text-violet-900'}`}
                                  >
                                    {count > 0 ? count : ''}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* BOTTOM WAGER & DRAW CONTROLS */}
              <div className="z-20 bg-[#0e041b] p-3 rounded-2xl border border-violet-800/80 shadow-2xl flex items-center justify-between gap-2.5 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-violet-300 mr-1">Wager:</span>
                  {currentKenoTier.chips.map((chip) => (
                    <button
                      key={`kchip-${chip}`}
                      type="button"
                      disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                      onClick={() => handleAddKenoChip(chip)}
                      className="px-2.5 py-1.5 rounded-xl font-black text-xs cursor-pointer border bg-violet-950 hover:bg-violet-900 text-violet-100 border-violet-700 disabled:opacity-40"
                    >
                      +{money(chip)}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                    onClick={() => handleAddKenoChip('max')}
                    className="px-2.5 py-1.5 rounded-xl font-black text-xs cursor-pointer border bg-violet-900/80 hover:bg-violet-800 text-amber-300 border-violet-500/70 disabled:opacity-40"
                  >
                    MAX
                  </button>

                  <button
                    type="button"
                    disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                    onClick={() => handleAddKenoChip('clear')}
                    className="px-2.5 py-1.5 rounded-xl font-black text-xs cursor-pointer border bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600 disabled:opacity-40"
                  >
                    CLEAR
                  </button>

                  <input
                    type="text"
                    disabled={isControlsLocked || (isMultiplayer && mpStage !== 'wager')}
                    value={kenoWagerInput}
                    onChange={(e) => handleKenoWagerInputChange(e.target.value)}
                    onBlur={handleKenoWagerInputBlur}
                    className="w-24 bg-black/50 border border-amber-400/60 rounded-xl text-center font-mono font-black text-amber-300 text-xs py-1.5 focus:outline-none focus:border-amber-300 disabled:opacity-50"
                  />

                  {!isMultiplayer && (
                    <button
                      type="button"
                      disabled={!kenoLastTicket || isControlsLocked}
                      onClick={handleRebetKeno}
                      className="px-3 py-1.5 rounded-xl bg-violet-950 hover:bg-violet-900 text-violet-200 border border-violet-800 text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Same Bet <Key>S</Key>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4 ml-auto">
                  <div className="text-right">
                    <div className="text-[10px] text-violet-300/80 font-bold">Ticket Wager</div>
                    <div className="text-base font-black font-mono text-amber-300">
                      {money(kenoWager)}
                    </div>
                  </div>

                  {kenoAutoplayMode === 'fixed' ? (
                    <button
                      type="button"
                      onClick={handleSkipKenoAutoplay}
                      className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                    >
                      Skip Remaining ({kenoAutoplayRemaining}) ⏭
                    </button>
                  ) : kenoAutoplayMode === 'endless' ? (
                    <button
                      type="button"
                      onClick={handleToggleContinuousKenoAutoplay}
                      className="px-6 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                    >
                      Stop Autoplay
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={kenoDrawing || ((isMultiplayer ? mpStage === 'wager' : true) && (kenoSelectedSpots.length < 1 || kenoWager <= 0))}
                      onClick={handleStartKenoDraw}
                      className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                    >
                      <Play size={16} />
                      {kenoDrawing ? (
                        `Drawing ${isRigged ? 18 : 20} Balls...`
                      ) : isMultiplayer ? (
                        mpStage === 'wager' ? (
                          mpCurrentBetIndex < activeBettors.length - 1 ? (
                            <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                          ) : (
                            <>Lock Tickets →</>
                          )
                        ) : (
                          <>Draw {isRigged ? 18 : 20} Balls <Key>Enter</Key></>
                        )
                      ) : (
                        <>Draw<Key>Enter</Key></>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()
  );
}
