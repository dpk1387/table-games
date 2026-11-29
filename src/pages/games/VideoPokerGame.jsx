import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { evaluateVideoPokerHand, getVpPaytableRows } from '@/lib/casino/poker';
import { Play } from 'lucide-react';

export default function VideoPokerGame({ ctx }) {
  const { activeBettors, bankroll, currentVpTier, handleAdvanceVpMp, handleClearVpHolds, handleDealVp, handleDrawVp, handleSelectVpCoins, handleToggleVpHold, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCurrentBetIndex, vpCoins, vpDealing, vpError, vpHand, vpHeld, vpResultBanner, vpStage } = ctx;

  return (
        /* ============================================================== */
        /* GAME VIEW 7: VIDEO POKER (JACKS OR BETTER) MACHINE             */
        /* ============================================================== */
        (() => {
          const paytableRows = getVpPaytableRows(isUnfair, isRigged);
          const activeCoins = Math.min(5, Math.max(1, Math.round(vpCoins)));
          const totalWager = activeCoins * currentVpTier.coinValue;
          const liveEval = vpHand.length === 5 && vpHand.every((c) => !c.hidden)
            ? evaluateVideoPokerHand(vpHand, isUnfair, isRigged)
            : null;
          const winningKey = vpStage === 'settled' && vpResultBanner ? vpResultBanner.handKey : null;
          const winningIdSet = new Set(vpStage === 'settled' && vpResultBanner ? vpResultBanner.winningCardIds : []);

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#12163b] via-[#0c0f29] to-[#07081a] border-4 sm:border-8 border-[#252b69] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-5 flex flex-col justify-between gap-3 relative overflow-hidden text-white font-sans">

              {/* ERROR BANNER */}
              {vpError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {vpError}
                </div>
              )}

              {/* PAYTABLE DISPLAY (ALL PAYOUTS FOR 1) */}
              <div className="bg-[#07091e] border-2 border-indigo-600/60 rounded-2xl p-2 sm:p-3.5 shadow-xl z-10">
                <div className="flex items-center justify-between mb-2 gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <span className="text-[11px] sm:text-sm font-black text-amber-300 uppercase tracking-wider">
                      {isAdvantage ? 'Jacks or Better + Joker' : isRigged ? 'Queens or Better (6/5)' : `Jacks or Better (${isUnfair ? '8/5' : '9/6'})`}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-mono font-bold text-indigo-300 bg-indigo-950/90 px-1.5 sm:px-2 py-0.5 rounded border border-indigo-700/60">
                      FOR 1 (Coins)
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-[11px] font-mono text-indigo-200 flex items-center gap-2 sm:gap-3 tabular-nums">
                    <span>Coin: <strong className="text-amber-300">{money(currentVpTier.coinValue)}</strong></span>
                    <span>Bet: <strong className="text-amber-300">{money(totalWager)}</strong></span>
                  </div>
                </div>

                <div className="w-full text-[10px] sm:text-xs font-mono tabular-nums">
                  <div className="grid grid-cols-[minmax(0,2.1fr)_repeat(4,minmax(0,0.75fr))_minmax(0,1.25fr)] gap-x-0.5 sm:gap-x-1.5 items-center border-b border-indigo-800/80 pb-1 text-[9px] sm:text-[11px] font-black text-indigo-300">
                    <span className="font-sans uppercase truncate">Hand</span>
                    {[1, 2, 3, 4, 5].map((col) => {
                      const isColActive = activeCoins === col;
                      return (
                        <button
                          key={`vp-col-${col}`}
                          type="button"
                          disabled={vpDealing || vpStage === 'hold' || col * currentVpTier.coinValue > bankroll}
                          onClick={() => handleSelectVpCoins(col)}
                          className={`py-0.5 px-1 sm:px-1.5 rounded text-right transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap ${
                            isColActive
                              ? 'bg-amber-400 text-black font-black shadow'
                              : 'hover:text-amber-300'
                          }`}
                        >
                          {col === 5 ? (
                            <>
                              <span className="sm:hidden">5 MAX</span>
                              <span className="hidden sm:inline">5 (MAX)</span>
                            </>
                          ) : (
                            <>
                              <span className="sm:hidden">{col}c</span>
                              <span className="hidden sm:inline">{col} Coin{col > 1 ? 's' : ''}</span>
                            </>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="divide-y divide-indigo-900/40">
                    {paytableRows.map((row) => {
                      const isRowWin = winningKey === row.key;
                      return (
                        <div
                          key={row.key}
                          className={`grid grid-cols-[minmax(0,2.1fr)_repeat(4,minmax(0,0.75fr))_minmax(0,1.25fr)] gap-x-0.5 sm:gap-x-1.5 items-center py-0.5 px-0.5 sm:px-1 rounded transition-colors ${
                            isRowWin
                              ? 'bg-amber-400/20 text-amber-300 font-black ring-1 ring-amber-400/70'
                              : 'text-slate-200'
                          }`}
                        >
                          <span className="font-sans font-bold text-[10px] sm:text-xs truncate pr-1">
                            {row.label}
                          </span>
                          {[1, 2, 3, 4, 5].map((col) => {
                            const coinsPayout = row.key === 'royalFlush' && col === 5 ? row.fiveCoin : row.perCoin * col;
                            const isCellActive = activeCoins === col;
                            return (
                              <span
                                key={`${row.key}-${col}`}
                                className={`text-right px-0.5 sm:px-1 truncate ${
                                  isRowWin && isCellActive
                                    ? 'text-amber-300 font-black underline'
                                    : isCellActive
                                    ? 'bg-indigo-800/40 text-amber-300 font-black rounded'
                                    : col === 5 && row.key === 'royalFlush'
                                    ? 'text-amber-300 font-bold'
                                    : ''
                                }`}
                              >
                                {money(coinsPayout)}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RESULT BANNER / HAND STATUS */}
              <div className="flex flex-col items-center justify-center gap-1.5 z-10 min-h-[38px]">
                {vpResultBanner ? (
                  <div
                    className={`w-full max-w-2xl px-4 py-2 rounded-2xl border-2 shadow-xl flex items-center justify-between gap-3 flex-wrap text-xs sm:text-sm ${
                      vpResultBanner.payoutCoins > 0
                        ? 'bg-gradient-to-r from-indigo-950 via-[#191d4f] to-indigo-950 border-amber-400'
                        : 'bg-[#120b24] border-rose-500/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`font-black ${vpResultBanner.payoutCoins > 0 ? 'text-amber-300' : 'text-rose-300'}`}>
                        {vpResultBanner.payoutCoins > 0 ? `🏆 ${vpResultBanner.handName}` : vpResultBanner.handName}
                      </span>
                      {vpResultBanner.payoutCoins > 0 && (
                        <span className="text-[11px] font-mono text-indigo-200">
                          Pays {money(vpResultBanner.payoutCoins)} coin{vpResultBanner.payoutCoins > 1 ? 's' : ''} ({money(vpResultBanner.totalReturn)} returned)
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-mono font-black text-sm sm:text-base ${
                        vpResultBanner.netProfit > 0
                          ? 'text-emerald-400'
                          : vpResultBanner.netProfit === 0
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {vpResultBanner.netProfit > 0
                        ? `+${money(vpResultBanner.netProfit)}`
                        : vpResultBanner.netProfit < 0
                        ? `-${money(Math.abs(vpResultBanner.netProfit))}`
                        : '0 (Push)'}
                    </span>
                  </div>
                ) : vpStage === 'hold' ? (
                  <div className="flex items-center gap-2 flex-wrap justify-center">
                    <span className="px-3 py-1 rounded-xl bg-indigo-950/90 border border-indigo-500/60 text-xs font-bold text-indigo-200">
                      <span className="sm:hidden">Tap cards to HOLD, then tap DRAW</span><span className="hidden sm:inline">Tap cards (or press 1–5) to HOLD, then press DRAW</span>
                    </span>
                    {liveEval && liveEval.perCoin > 0 && (
                      <span className="px-3 py-1 rounded-xl bg-amber-400/20 border border-amber-400 text-xs font-black text-amber-300">
                        Dealt: {liveEval.name}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs font-bold text-indigo-300/90">
                    Select 1 to 5 coins and press Deal<Key>Enter</Key>
                  </span>
                )}
              </div>

              {/* 5-CARD DISPLAY & HOLD TOGGLE AREA */}
              <div className="grid grid-cols-5 justify-items-center gap-1.5 sm:flex sm:items-center sm:justify-center sm:gap-4 my-1 z-10">
                {[0, 1, 2, 3, 4].map((idx) => {
                  const card = vpHand[idx] || { hidden: true };
                  const isHeld = vpStage === 'hold' && vpHeld[idx];
                  const isWinHighlight = winningIdSet.has(card.id);
                  const canToggle = vpStage === 'hold' && !vpDealing && !card.hidden;

                  return (
                    <button
                      key={`vp-card-slot-${idx}`}
                      type="button"
                      disabled={!canToggle}
                      onClick={() => canToggle && handleToggleVpHold(idx)}
                      className={`flex flex-col items-center gap-1 sm:gap-1.5 transition-transform focus:outline-none ${
                        canToggle ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default'
                      } ${isHeld ? '-translate-y-2' : ''}`}
                    >
                      <div className="h-5 flex items-center justify-center">
                        {isHeld ? (
                          <span className="px-2 sm:px-2.5 py-0.5 rounded-md bg-amber-400 text-black text-[9px] sm:text-[10px] font-black tracking-widest uppercase shadow">
                            HELD
                          </span>
                        ) : vpStage === 'hold' ? (
                          <span className="text-[10px] font-mono font-bold text-indigo-300/70">
                            [{idx + 1}]
                          </span>
                        ) : null}
                      </div>

                      <div
                        className={`rounded-xl transition-all ${
                          isHeld
                            ? 'ring-2 ring-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.65)]'
                            : isWinHighlight
                            ? 'ring-2 ring-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.65)]'
                            : ''
                        }`}
                      >
                        <CardView card={card} highlight={isHeld || isWinHighlight} />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* BOTTOM CONTROLS: 5 COIN BUTTONS + DEAL / DRAW */}
              <div className="bg-[#07091e] p-2.5 sm:p-3 rounded-2xl border border-indigo-700/70 flex flex-wrap items-center justify-between gap-2.5 z-10">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-black text-indigo-300 uppercase mr-1">Coins:</span>
                  {[1, 2, 3, 4, 5].map((coinNum) => {
                    const isMaxBtn = coinNum === 5;
                    const isSelected = activeCoins === coinNum;
                    const cost = coinNum * currentVpTier.coinValue;
                    const isDisabled = vpDealing || vpStage === 'hold' || cost > bankroll;
                    return (
                      <button
                        key={`vp-coin-btn-${coinNum}`}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => handleSelectVpCoins(coinNum)}
                        className={`px-3 py-1.5 rounded-xl font-black text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          isSelected
                            ? 'bg-amber-400 text-black ring-2 ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.5)]'
                            : isMaxBtn
                            ? 'bg-indigo-800 hover:bg-indigo-700 text-amber-300 border border-amber-400/60'
                            : 'bg-[#111642] hover:bg-[#19205e] text-indigo-100 border border-indigo-700'
                        }`}
                      >
                        {isMaxBtn ? '5 (MAX)' : `${coinNum}`}
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-mono text-indigo-200">
                    Total Wager: <strong className="text-amber-300">{money(totalWager)}</strong>
                  </span>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                  {vpStage === 'hold' ? (
                    <>
                      <button
                        type="button"
                        onClick={handleClearVpHolds}
                        disabled={vpDealing || vpHeld.every((h) => !h)}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        Clear Holds
                      </button>
                      <button
                        type="button"
                        onClick={handleDrawVp}
                        disabled={vpDealing}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 disabled:opacity-50 text-slate-950 font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
                      >
                        <Play size={14} />
                        <span>{vpDealing ? 'Drawing...' : <>Draw<Key>Enter</Key></>}</span>
                      </button>
                    </>
                  ) : vpStage === 'settled' && isMultiplayer ? (
                    <button
                      type="button"
                      onClick={handleAdvanceVpMp}
                      disabled={vpDealing}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs shadow-lg cursor-pointer transition-all active:scale-95"
                    >
                      {mpCurrentBetIndex + 1 < activeBettors.length
                        ? `Next Player: ${activeBettors[mpCurrentBetIndex + 1]?.name} →`
                        : 'View Leaderboard →'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDealVp}
                      disabled={vpDealing || totalWager > bankroll}
                      className={`px-5 py-2 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                        vpDealing || totalWager > bankroll
                          ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                          : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                      }`}
                    >
                      <Play size={14} />
                      <span>{vpDealing ? 'Dealing...' : vpStage === 'settled' ? <>Deal Next Hand<Key>Enter</Key></> : <>Deal<Key>Enter</Key></>}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()
  );
}
