import { Key } from '@/lib/shortcut';
import React from 'react';
import { SICBO_TOTAL_ODDS, SICBO_TWO_DICE_COMBOS, SicBoDie, evaluateSicBoBetOutcome } from '@/lib/casino/sicbo';
import { Play } from 'lucide-react';

export default function SicBoGame({ ctx }) {
  const { activeBettors, currentSicboTier, getSicboBetKey, handleClearSicboBets, handleDirectSicboBetBlur, handleDirectSicboBetChange, handlePlaceSicboBet, handleRebetSicbo, handleRollSicbo, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCurrentBetIndex, mpPendingSicboResults, mpStage, mpWagersPerPlayer, setMpPendingSicboResults, setSicboSelectedChip, sicboBets, sicboDice, sicboError, sicboHistory, sicboInputTexts, sicboLastBets, sicboResultBanner, sicboRolling, sicboSelectedChip, sicboSettledDice, updateMpRoundSettlement } = ctx;

  return (
        /* ============================================================== */
        /* GAME VIEW 10: SIC BO (3-DICE TABLE GAME) FELT LAYOUT           */
        /* ============================================================== */
        (() => {
          const totalSicboWager = sicboBets.reduce((s, b) => s + b.wager, 0);
          const displayDice = sicboSettledDice || sicboDice;
          const displaySum = displayDice[0] + displayDice[1] + displayDice[2];
          const displayIsTriple = displayDice[0] === displayDice[1] && displayDice[1] === displayDice[2];
          const getBetAmt = (type, nums) => {
            const k = getSicboBetKey(type, nums);
            return sicboBets.find((b) => b.key === k)?.wager || 0;
          };
          const isWinnerSpot = (type, nums) => {
            if (!sicboSettledDice || sicboRolling) return false;
            return evaluateSicBoBetOutcome({ type, nums, wager: 1 }, sicboSettledDice, isUnfair, isRigged, isAdvantage).win;
          };

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#2b0912] via-[#19050b] to-[#0d0205] border-4 sm:border-8 border-[#5c1627] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* ANIMATED DICE SHAKER OVERLAY */}
              {sicboRolling && (
                <div className="absolute inset-0 z-40 bg-black/70 backdrop-blur-sm flex flex-col items-center justify-center gap-4 pointer-events-none animate-fade-in">
                  <div className="text-amber-300 font-serif font-black tracking-[0.2em] text-base sm:text-xl uppercase animate-pulse">
                    Shaking Sic Bo Dome...
                  </div>
                  <div className="p-5 sm:p-6 rounded-full bg-gradient-to-b from-amber-500/20 to-rose-950/60 border-4 border-amber-400/80 shadow-[0_0_50px_rgba(251,191,36,0.45)] flex items-center gap-4 sm:gap-6">
                    <SicBoDie value={sicboDice[0]} size="lg" />
                    <SicBoDie value={sicboDice[1]} size="lg" />
                    <SicBoDie value={sicboDice[2]} size="lg" />
                  </div>
                  <div className="text-xs font-mono font-bold text-amber-200 tracking-wider">
                    Rolling: {sicboDice[0]} + {sicboDice[1]} + {sicboDice[2]} = {sicboDice[0] + sicboDice[1] + sicboDice[2]}
                  </div>
                </div>
              )}

              {/* ERROR BANNER */}
              {sicboError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {sicboError}
                </div>
              )}

              {/* TOP BAR: LIVE DICE SHAKER DISPLAY + RESULT BANNER + HISTORY */}
              <div className="flex flex-col lg:flex-row items-center justify-between gap-3 bg-[#140409]/90 border border-rose-800/70 rounded-2xl p-3 z-10">
                <div className="flex items-center gap-3 flex-wrap justify-center">
                  <div className="flex items-center gap-2 bg-[#230910] border border-amber-500/40 rounded-2xl px-3 py-2 shadow-inner">
                    <SicBoDie value={displayDice[0]} size="md" />
                    <SicBoDie value={displayDice[1]} size="md" />
                    <SicBoDie value={displayDice[2]} size="md" />
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="text-[10px] uppercase tracking-widest font-black text-rose-300/80">
                      {sicboSettledDice ? 'Settled Roll' : 'Sic Bo Shaker'}
                    </div>
                    <div className="text-lg font-black font-mono text-amber-300 leading-tight">
                      Total: {displaySum}
                    </div>
                    <div className="text-[11px] font-bold text-rose-200">
                      {displayIsTriple
                        ? `Triple ${displayDice[0]}s · Big/Small/Odd/Even Lose`
                        : `${displaySum <= 10 ? 'Small (4–10)' : 'Big (11–17)'} · ${displaySum % 2 === 0 ? 'Even' : 'Odd'}`}
                    </div>
                  </div>
                </div>

                {/* RESULT BANNER */}
                {sicboResultBanner && (
                  <div className={`px-3.5 py-2 rounded-xl border text-center space-y-1 flex-1 max-w-md ${
                    sicboResultBanner.type === 'win'
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                      : sicboResultBanner.type === 'push'
                      ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                      : 'bg-rose-950/90 border-rose-500 text-rose-200'
                  }`}>
                    <div className="text-xs font-black">{sicboResultBanner.text}</div>
                    {sicboResultBanner.notes && sicboResultBanner.notes.length > 0 && (
                      <div className="text-[10px] font-mono text-amber-300">
                        {sicboResultBanner.notes.join(' · ')}
                      </div>
                    )}
                    {isMultiplayer && mpPendingSicboResults && (
                      <button
                        type="button"
                        onClick={() => {
                          updateMpRoundSettlement(mpPendingSicboResults);
                          setMpPendingSicboResults(null);
                        }}
                        className="mt-1 px-5 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black text-xs hover:brightness-110 cursor-pointer shadow animate-pulse"
                      >
                        View Leaderboard →
                      </button>
                    )}
                  </div>
                )}

                {/* RECENT HISTORY */}
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-full lg:max-w-xs py-0.5">
                  {sicboHistory.length === 0 ? (
                    <span className="text-[10px] text-rose-300/60 font-mono">No shakes yet</span>
                  ) : (
                    sicboHistory.map((h, i) => (
                      <div
                        key={i}
                        className={`flex flex-col items-center px-2 py-1 rounded-lg border shrink-0 font-mono ${
                          h.isTriple
                            ? 'bg-amber-950/80 border-amber-400 text-amber-300'
                            : h.sum <= 10
                            ? 'bg-sky-950/80 border-sky-700 text-sky-200'
                            : 'bg-rose-950/80 border-rose-700 text-rose-200'
                        }`}
                        title={`Roll #${sicboHistory.length - i}: ${h.dice.join('-')} (${h.sum})`}
                      >
                        <span className="text-xs font-black leading-none">{h.sum}</span>
                        <span className="text-[9px] opacity-80 leading-tight">{h.dice.join('-')}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* MULTIPLAYER ALL PLAYERS BETS IN REVEAL STAGE */}
              {isMultiplayer && mpStage === 'reveal' && (
                <div className="bg-[#18060b] p-3 rounded-2xl border border-rose-500/60 shadow-xl space-y-2 z-10">
                  <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center border-b border-rose-900/50 pb-1">
                    All Players Placed Bets — Ready to Shake Dice!
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                    {activeBettors.map((p) => {
                      const pBets = mpWagersPerPlayer[p.id] || [];
                      const playerTotal = pBets.reduce((s, b) => s + b.wager, 0);
                      return (
                        <div key={p.id} className="bg-[#260912] p-2 rounded-xl border border-rose-800/60 flex flex-col gap-1">
                          <div className="flex justify-between font-bold text-white border-b border-rose-900/40 pb-0.5">
                            <span>{p.name}:</span>
                            <span className="text-amber-300 font-black">{money(playerTotal)}</span>
                          </div>
                          <div className="text-[11px] text-rose-200/90 leading-tight">
                            {pBets.length > 0 ? pBets.map((b) => `${b.label}: ${money(b.wager)}`).join(' · ') : 'No bets'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SIC BO BETTING FELT */}
              <div className="space-y-2.5 z-10">
                {/* SECTION 1: SMALL / ODD / SPECIFIC DOUBLES / TRIPLES / EVEN / BIG */}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-12 gap-2">
                  {/* SMALL */}
                  {(() => {
                    const amt = getBetAmt('small', []);
                    const won = isWinnerSpot('small', []);
                    return (
                      <button
                        type="button"
                        disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handlePlaceSicboBet('small', [], 'Small (4–10)')}
                        className={`lg:col-span-2 p-2.5 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative ${
                          won
                            ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                            : amt > 0
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-[#1f070e] border-rose-700/70 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-base sm:text-lg font-black text-amber-300 tracking-wide">SMALL</span>
                        <span className="text-[10px] font-mono text-rose-200">Total 4–10 · 1:1</span>
                        <span className="text-[9px] text-rose-300/75">{isAdvantage ? 'Triples Win' : isRigged ? 'Lose on Dbl/Triple' : 'Lose on Triple'}</span>
                        {amt > 0 && (
                          <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-400 text-black font-mono font-black text-[10px]">
                            {money(amt)}
                          </span>
                        )}
                      </button>
                    );
                  })()}

                  {/* ODD */}
                  {(() => {
                    const amt = getBetAmt('odd', []);
                    const won = isWinnerSpot('odd', []);
                    return (
                      <button
                        type="button"
                        disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handlePlaceSicboBet('odd', [], 'Odd')}
                        className={`lg:col-span-1 p-2.5 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative ${
                          won
                            ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                            : amt > 0
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-[#1f070e] border-rose-700/70 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-sm sm:text-base font-black text-white">ODD</span>
                        <span className="text-[10px] font-mono text-rose-200">1:1</span>
                        <span className="text-[8px] text-rose-300/75">{isAdvantage ? 'Triples Win' : isRigged ? 'No Dbl/Triple' : 'No Triple'}</span>
                        {amt > 0 && (
                          <span className="mt-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-black font-mono font-black text-[10px]">
                            {money(amt)}
                          </span>
                        )}
                      </button>
                    );
                  })()}

                  {/* CENTER BLOCK: SPECIFIC DOUBLES + ANY TRIPLE + SPECIFIC TRIPLES */}
                  <div className="col-span-2 sm:col-span-4 lg:col-span-6 bg-[#150409] border border-rose-800/80 rounded-xl p-2 space-y-1.5">
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                      {[1, 2, 3, 4, 5, 6].map((n) => {
                        const amt = getBetAmt('double', [n]);
                        const won = isWinnerSpot('double', [n]);
                        return (
                          <button
                            key={`dbl-${n}`}
                            type="button"
                            disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                            onClick={() => handlePlaceSicboBet('double', [n], `Double ${n}-${n}`)}
                            className={`p-1.5 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                              won
                                ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                                : amt > 0
                                ? 'bg-amber-500/20 border-amber-400'
                                : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                            }`}
                            title={`Specific Double ${n}-${n} (${isUnfair ? '8:1' : '11:1'})`}
                          >
                            <div className="flex items-center gap-0.5">
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                            </div>
                            <span className="text-[9px] font-mono font-bold text-amber-300 mt-0.5">
                              {isUnfair ? '8:1' : '11:1'}
                            </span>
                            {amt > 0 && (
                              <span className="mt-0.5 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                                {money(amt)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-7 gap-1 items-stretch">
                      {[1, 2, 3].map((n) => {
                        const amt = getBetAmt('triple', [n]);
                        const won = isWinnerSpot('triple', [n]);
                        return (
                          <button
                            key={`trp-${n}`}
                            type="button"
                            disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                            onClick={() => handlePlaceSicboBet('triple', [n], `Triple ${n}-${n}-${n}`)}
                            className={`p-1 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                              won
                                ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                                : amt > 0
                                ? 'bg-amber-500/20 border-amber-400'
                                : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                            }`}
                            title={`Specific Triple ${n}-${n}-${n} (${isUnfair ? '150:1' : '180:1'})`}
                          >
                            <div className="flex items-center gap-0.5">
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                            </div>
                            <span className="text-[9px] font-mono font-bold text-amber-300 mt-0.5">
                              {isUnfair ? '150:1' : '180:1'}
                            </span>
                            {amt > 0 && (
                              <span className="mt-0.5 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                                {money(amt)}
                              </span>
                            )}
                          </button>
                        );
                      })}

                      {/* ANY TRIPLE */}
                      {(() => {
                        const amt = getBetAmt('anytriple', []);
                        const won = isWinnerSpot('anytriple', []);
                        return (
                          <button
                            type="button"
                            disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                            onClick={() => handlePlaceSicboBet('anytriple', [], 'Any Triple')}
                            className={`p-1 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer transition-all ${
                              won
                                ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                                : amt > 0
                                ? 'bg-amber-500/20 border-amber-400'
                                : 'bg-amber-950/40 border-amber-500/60 hover:border-amber-300'
                            }`}
                            title={`Any Triple (${isUnfair ? '24:1' : '30:1'})`}
                          >
                            <span className="text-[9px] font-black text-amber-300 uppercase leading-tight text-center">
                              Any Triple
                            </span>
                            <span className="text-[10px] font-mono font-black text-white">
                              {isUnfair ? '24:1' : '30:1'}
                            </span>
                            {amt > 0 && (
                              <span className="mt-0.5 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                                {money(amt)}
                              </span>
                            )}
                          </button>
                        );
                      })()}

                      {[4, 5, 6].map((n) => {
                        const amt = getBetAmt('triple', [n]);
                        const won = isWinnerSpot('triple', [n]);
                        return (
                          <button
                            key={`trp-${n}`}
                            type="button"
                            disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                            onClick={() => handlePlaceSicboBet('triple', [n], `Triple ${n}-${n}-${n}`)}
                            className={`p-1 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                              won
                                ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                                : amt > 0
                                ? 'bg-amber-500/20 border-amber-400'
                                : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                            }`}
                            title={`Specific Triple ${n}-${n}-${n} (${isUnfair ? '150:1' : '180:1'})`}
                          >
                            <div className="flex items-center gap-0.5">
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                              <SicBoDie value={n} size="xs" />
                            </div>
                            <span className="text-[9px] font-mono font-bold text-amber-300 mt-0.5">
                              {isUnfair ? '150:1' : '180:1'}
                            </span>
                            {amt > 0 && (
                              <span className="mt-0.5 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                                {money(amt)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* EVEN */}
                  {(() => {
                    const amt = getBetAmt('even', []);
                    const won = isWinnerSpot('even', []);
                    return (
                      <button
                        type="button"
                        disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handlePlaceSicboBet('even', [], 'Even')}
                        className={`lg:col-span-1 p-2.5 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative ${
                          won
                            ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                            : amt > 0
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-[#1f070e] border-rose-700/70 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-sm sm:text-base font-black text-white">EVEN</span>
                        <span className="text-[10px] font-mono text-rose-200">1:1</span>
                        <span className="text-[8px] text-rose-300/75">{isAdvantage ? 'Triples Win' : isRigged ? 'No Dbl/Triple' : 'No Triple'}</span>
                        {amt > 0 && (
                          <span className="mt-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-black font-mono font-black text-[10px]">
                            {money(amt)}
                          </span>
                        )}
                      </button>
                    );
                  })()}

                  {/* BIG */}
                  {(() => {
                    const amt = getBetAmt('big', []);
                    const won = isWinnerSpot('big', []);
                    return (
                      <button
                        type="button"
                        disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                        onClick={() => handlePlaceSicboBet('big', [], 'Big (11–17)')}
                        className={`lg:col-span-2 p-2.5 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative ${
                          won
                            ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                            : amt > 0
                            ? 'bg-amber-500/20 border-amber-400'
                            : 'bg-[#1f070e] border-rose-700/70 hover:border-amber-400'
                        }`}
                      >
                        <span className="text-base sm:text-lg font-black text-amber-300 tracking-wide">BIG</span>
                        <span className="text-[10px] font-mono text-rose-200">Total 11–17 · 1:1</span>
                        <span className="text-[9px] text-rose-300/75">{isAdvantage ? 'Triples Win' : isRigged ? 'Lose on Dbl/Triple' : 'Lose on Triple'}</span>
                        {amt > 0 && (
                          <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-400 text-black font-mono font-black text-[10px]">
                            {money(amt)}
                          </span>
                        )}
                      </button>
                    );
                  })()}
                </div>

                {/* SECTION 2: TOTAL SUM (4 TO 17) */}
                <div className="bg-[#150409] border border-rose-800/80 rounded-xl p-2 space-y-1.5">
                  <div className="text-[10px] uppercase tracking-widest font-black text-amber-300/90">
                    Total Sum Bets (4–17)
                  </div>
                  <div className="grid grid-cols-7 lg:grid-cols-14 gap-1">
                    {[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((tot) => {
                      const amt = getBetAmt('total', [tot]);
                      const won = isWinnerSpot('total', [tot]);
                      const oddsSpec = SICBO_TOTAL_ODDS[tot];
                      const oddsVal = isUnfair ? oddsSpec.unfair : oddsSpec.fair;
                      return (
                        <button
                          key={`tot-${tot}`}
                          type="button"
                          disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handlePlaceSicboBet('total', [tot], `Total ${tot}`)}
                          className={`py-1.5 px-1 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                            won
                              ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                              : amt > 0
                              ? 'bg-amber-500/20 border-amber-400'
                              : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                          }`}
                        >
                          <span className="text-sm font-black font-mono text-white leading-none">{tot}</span>
                          <span className="text-[9px] font-mono text-amber-300 font-bold mt-0.5">{oddsVal}:1</span>
                          {amt > 0 && (
                            <span className="mt-0.5 px-1 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                              {money(amt)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION 3: TWO-DICE COMBOS (15 PAIRS) */}
                <div className="bg-[#150409] border border-rose-800/80 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-widest font-black text-amber-300/90">
                      Two-Dice Combos ({isRigged ? '4:1' : isUnfair ? '5:1' : '6:1'})
                    </span>
                    <span className="text-[10px] font-mono text-rose-300/75">Both selected numbers appear on dice</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-15 gap-1">
                    {SICBO_TWO_DICE_COMBOS.map(([a, b]) => {
                      const amt = getBetAmt('combo', [a, b]);
                      const won = isWinnerSpot('combo', [a, b]);
                      return (
                        <button
                          key={`cmb-${a}-${b}`}
                          type="button"
                          disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handlePlaceSicboBet('combo', [a, b], `Combo ${a}&${b}`)}
                          className={`p-1.5 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-all ${
                            won
                              ? 'bg-emerald-500/30 border-emerald-400 ring-1 ring-emerald-400'
                              : amt > 0
                              ? 'bg-amber-500/20 border-amber-400'
                              : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                          }`}
                        >
                          <div className="flex items-center gap-0.5">
                            <SicBoDie value={a} size="xs" />
                            <SicBoDie value={b} size="xs" />
                          </div>
                          {amt > 0 && (
                            <span className="mt-1 px-1.5 rounded-full bg-amber-400 text-black font-mono font-black text-[9px]">
                              {money(amt)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* SECTION 4: SINGLE NUMBERS (1 TO 6) */}
                <div className="bg-[#150409] border border-rose-800/80 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="text-[10px] uppercase tracking-widest font-black text-amber-300/90">
                      Single Number Bets (1–6)
                    </span>
                    <span className="text-[10px] font-mono text-rose-300/75">1:1 (1 die) · 2:1 (2 dice) · {isRigged ? '2:1 (3 dice)' : '3:1 (3 dice)'}</span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map((n) => {
                      const amt = getBetAmt('single', [n]);
                      const won = isWinnerSpot('single', [n]);
                      return (
                        <button
                          key={`sgl-${n}`}
                          type="button"
                          disabled={sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                          onClick={() => handlePlaceSicboBet('single', [n], `Single ${n}`)}
                          className={`p-2 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                            won
                              ? 'bg-emerald-500/25 border-emerald-400 ring-2 ring-emerald-400'
                              : amt > 0
                              ? 'bg-amber-500/20 border-amber-400'
                              : 'bg-[#250911] border-rose-800/70 hover:border-amber-400'
                          }`}
                        >
                          <SicBoDie value={n} size="sm" />
                          <div className="text-left">
                            <div className="text-xs font-black text-white">No. {n}</div>
                            {amt > 0 ? (
                              <div className="text-[10px] font-mono font-black text-amber-300">{money(amt)}</div>
                            ) : (
                              <div className="text-[9px] font-mono text-rose-300/80">{isRigged ? '1x–2x' : '1x–3x'}</div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* ACTIVE PLACED BETS QUICK EDIT STRIP */}
                {sicboBets.length > 0 && (
                  <div className="bg-[#120408] p-2.5 rounded-xl border border-rose-800/70 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-black text-amber-300 uppercase tracking-wider">
                      <span>Active Bets ({sicboBets.length})</span>
                      <span className="text-rose-300/75 font-normal">Edit amounts directly or click × to remove</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sicboBets.map((b) => (
                        <div key={b.key} className="flex items-center gap-1.5 bg-[#250811] border border-rose-700/60 px-2 py-1 rounded-lg text-xs">
                          <span className="font-bold text-rose-100 text-[11px]">{b.label}</span>
                          <input
                            type="text"
                            disabled={sicboRolling}
                            value={sicboInputTexts[b.key] ?? String(b.wager || 0)}
                            onChange={(e) => handleDirectSicboBetChange(b, e.target.value)}
                            onBlur={() => handleDirectSicboBetBlur(b)}
                            className="w-16 bg-black/50 border border-amber-400/50 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-300"
                          />
                          <button
                            type="button"
                            disabled={sicboRolling}
                            onClick={() => handleDirectSicboBetChange(b, '0')}
                            className="text-rose-400 hover:text-rose-300 font-black text-xs px-1 cursor-pointer"
                            title={`Remove ${b.label}`}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* BOTTOM CONTROLS: CHIPS + SHAKE DICE */}
              <div className="z-20 bg-[#120408] p-3 rounded-2xl border border-rose-800/80 shadow-2xl flex items-center justify-between gap-2.5 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-bold text-rose-300 mr-1">Chip:</span>
                  {currentSicboTier.chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={sicboRolling}
                      onClick={() => setSicboSelectedChip(chip)}
                      className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                        sicboSelectedChip === chip
                          ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                          : 'bg-rose-950 hover:bg-rose-900 text-rose-200 border-rose-700'
                      }`}
                    >
                      {money(chip)}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={sicboRolling}
                    onClick={() => setSicboSelectedChip('max')}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                      sicboSelectedChip === 'max'
                        ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                        : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60'
                    }`}
                  >
                    MAX
                  </button>

                  <button
                    type="button"
                    disabled={sicboRolling}
                    onClick={() => setSicboSelectedChip('clear')}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                      sicboSelectedChip === 'clear'
                        ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg'
                        : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-700'
                    }`}
                  >
                    CLEAR
                  </button>

                  <button
                    type="button"
                    onClick={handleClearSicboBets}
                    disabled={sicboBets.length === 0 || sicboRolling}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer ml-1"
                  >
                    Clear Bets
                  </button>
                  <button
                    type="button"
                    onClick={handleRebetSicbo}
                    disabled={sicboLastBets.length === 0 || sicboRolling || (isMultiplayer && mpStage !== 'wager')}
                    className="px-3 py-1.5 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-200 border border-rose-800 text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Same Bet <Key>S</Key>
                  </button>
                </div>

                <div className="flex items-center gap-4 ml-auto">
                  <div className="text-right">
                    <div className="text-[10px] text-rose-300/80 font-bold">Total Wager</div>
                    <div className="text-base font-black font-mono text-amber-300">
                      {money(totalSicboWager)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleRollSicbo}
                    disabled={(mpStage === 'wager' && sicboBets.length === 0) || sicboRolling}
                    className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                  >
                    <Play size={16} />
                    {sicboRolling ? (
                      'Shaking...'
                    ) : isMultiplayer ? (
                      mpStage === 'wager' ? (
                        mpCurrentBetIndex < activeBettors.length - 1 ? (
                          <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                        ) : (
                          <>Show Bets →</>
                        )
                      ) : (
                        <>Shake Dice <Key>Enter</Key></>
                      )
                    ) : (
                      <>Shake Dice<Key>Enter</Key></>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })()
  );
}
