import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { evaluatePaiGow2CardHand, evaluatePaiGow5CardHand, evaluatePaiGow7CardBest5, isValidPaiGowSplit } from '@/lib/casino/paigow';
import { Play, X } from 'lucide-react';

export default function PaiGowGame({ ctx }) {
  const { currentMpBettor, currentPgTier, handleAddPgChip, handleApplyPgHouseWay, handleClearAllPgBets, handleClearPgBet, handleDealPaiGow, handleNextPgHand, handlePgInputBlur, handlePgInputChange, handleRebetPg, handleShowPgCards, handleSubmitPgHand, handleTogglePgCard, isAdvantage, isMultiplayer, isRigged, isUnfair, money, pgBets, pgCardLocations, pgCardsRevealed, pgDealerAutoPush, pgDealerCards, pgDealerHigh, pgDealerLow, pgDealerSplitShown, pgDealing, pgError, pgInputTexts, pgLastBets, pgLastBetsByPlayer, pgPlayerCards, pgResultBanner, pgSelectedChip, pgStage, setMpStage, setPgSelectedChip } = ctx;

  return (
        /* ============================================================== */
        /* GAME VIEW 8: FACE UP PAI GOW POKER FELT LAYOUT                 */
        /* ============================================================== */
        (() => {
          const indexedPlayerCards = pgPlayerCards.map((card, idx) => ({
            card,
            idx,
            loc: pgCardLocations[idx] || 'hi',
          }));
          const playerHiItems = indexedPlayerCards.filter((item) => item.loc === 'hi');
          const playerLoItems = indexedPlayerCards.filter((item) => item.loc === 'lo');
          const playerHiCards = playerHiItems.map((item) => item.card);
          const playerLoCards = playerLoItems.map((item) => item.card);
          const isSplitComplete = playerHiCards.length === 5 && playerLoCards.length === 2;
          const playerHiEval = playerHiCards.length === 5 ? evaluatePaiGow5CardHand(playerHiCards) : null;
          const playerLoEval = playerLoCards.length === 2 ? evaluatePaiGow2CardHand(playerLoCards) : null;
          const isSplitFoul = isSplitComplete && !isValidPaiGowSplit(playerHiCards, playerLoCards);
          const dealerHiEval = pgDealerHigh.length === 5 ? evaluatePaiGow5CardHand(pgDealerHigh) : null;
          const dealerLoEval = pgDealerLow.length === 2 ? evaluatePaiGow2CardHand(pgDealerLow) : null;
          const totalPgBet = (pgBets.main || 0) + (pgBets.aceHigh || 0) + (pgBets.fortune || 0);

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0b3324] via-[#07241a] to-[#04140e] border-4 sm:border-8 border-[#14533c] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* ERROR BANNER */}
              {pgError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {pgError}
                </div>
              )}

              {/* DEALER AREA (7 FACE-UP CARDS -> ANIMATES INTO 5 HI BLACK BACKDROP + 2 LO) */}
              <div className="bg-[#051a12]/85 border border-emerald-700/60 rounded-2xl p-2.5 sm:p-3 z-10 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] uppercase tracking-widest text-emerald-300 font-black">
                      Dealer (Face Up)
                    </span>
                    {pgDealerAutoPush && (pgStage === 'setting' || pgStage === 'showdown') && (
                      <span className="text-[10px] sm:text-xs font-black px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/60">
                        DEALER {pgDealerCards.length === 7 && evaluatePaiGow7CardBest5(pgDealerCards).tie[0] === 12 ? 'QUEEN-HIGH' : pgDealerCards.length === 7 && evaluatePaiGow7CardBest5(pgDealerCards).tie[0] === 13 ? 'KING-HIGH' : 'ACE-HIGH'} · AUTOMATIC PUSH ON MAIN BET
                      </span>
                    )}
                    {!pgDealerAutoPush && pgDealerSplitShown && dealerHiEval && dealerLoEval && (
                      <span className="text-[11px] font-mono text-amber-300 font-bold">
                        Hi: {dealerHiEval.name} · Lo: {dealerLoEval.name}
                      </span>
                    )}
                    {!pgDealerAutoPush && pgDealing && pgDealerCards.length === 7 && !pgDealerSplitShown && (
                      <span className="text-[11px] font-mono text-emerald-300 animate-pulse">
                        Setting House Way...
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-emerald-300/80">
                    53-Card Deck · {isAdvantage ? 'Copy = Player Wins' : 'Copy = Dealer'} · No 5% Commission
                  </span>
                </div>

                {pgDealerSplitShown && !pgDealerAutoPush ? (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-5">
                    {/* Dealer 5-Card Hi Hand (Black Backdrop) */}
                    <div className="bg-black/80 border-2 border-amber-500/50 rounded-2xl px-3 py-2 flex flex-col items-center gap-1.5 shadow-inner">
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-black text-amber-300">
                        <span>Dealer Hi (Back · 5)</span>
                        {dealerHiEval && (
                          <span className="font-mono text-emerald-300">({dealerHiEval.name})</span>
                        )}
                      </div>
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {pgDealerHigh.map((c, i) => (
                          <CardView key={c.id || `pg-dh-${i}`} card={c} size="small" />
                        ))}
                      </div>
                    </div>

                    {/* Dealer 2-Card Lo Hand */}
                    <div className="bg-[#08261b] border border-emerald-600/60 rounded-2xl px-3 py-2 flex flex-col items-center gap-1.5 shadow">
                      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider font-black text-emerald-300">
                        <span>Dealer Lo (Front · 2)</span>
                        {dealerLoEval && (
                          <span className="font-mono text-amber-300">({dealerLoEval.name})</span>
                        )}
                      </div>
                      <div className="flex items-center justify-center gap-1.5">
                        {pgDealerLow.map((c, i) => (
                          <CardView key={c.id || `pg-dl-${i}`} card={c} size="small" />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-1.5 flex-wrap">
                    {pgDealerCards.length > 0 ? (
                      pgDealerCards.map((c, i) => (
                        <CardView key={c.id || `pg-d-${i}`} card={c} size="small" />
                      ))
                    ) : (
                      Array.from({ length: 7 }).map((_, i) => (
                        <CardView key={`pg-db-${i}`} card={{ hidden: true }} size="small" />
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* SHOWDOWN RESULT BANNER */}
              {pgResultBanner && (
                <div className="p-2.5 rounded-2xl bg-gradient-to-r from-emerald-950 via-[#082c1e] to-emerald-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-amber-300">🏆 {pgResultBanner.text}</span>
                  </div>
                  <div className={`text-sm font-mono font-black ${pgResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {pgResultBanner.netProfit >= 0
                      ? `+${money(pgResultBanner.netProfit)}`
                      : `-${money(Math.abs(pgResultBanner.netProfit))}`}
                  </div>
                  {pgResultBanner.notes?.length > 0 && (
                    <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-emerald-800/60 pt-1">
                      {pgResultBanner.notes.map((note, i) => (
                        <span key={i}><span className="text-amber-400">▪</span> {note}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ARCH TEXT ACROSS FELT */}
              <div className="text-center space-y-0.5 select-none pointer-events-none py-0.5 z-10">
                <div className="text-amber-300 font-serif font-black tracking-[0.2em] text-xs sm:text-sm uppercase drop-shadow">
                  NO COMMISSION
                </div>
                <div className="text-emerald-200/90 font-mono font-bold text-[10px] sm:text-xs tracking-wider uppercase drop-shadow">
                  {isAdvantage
                    ? "ALL HANDS PUSH ON DEALER'S ACE HIGH PAI GOW · COPIES WIN"
                    : isRigged
                    ? "ALL HANDS PUSH ON DEALER'S QUEEN, KING OR ACE HIGH PAI GOW"
                    : "ALL HANDS PUSH ON DEALER'S ACE HIGH PAI GOW"}
                </div>
              </div>

              {/* AUTHENTIC 3-PANEL FELT: LEFT (FORTUNE PAYTABLE) · CENTER (AUTHENTIC FELT STATION) · RIGHT (ACE HIGH PAYTABLE) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch z-10 flex-1">
                {/* LEFT: FORTUNE BONUS PAYTABLE ON FELT */}
                <div className="hidden lg:flex lg:col-span-3 bg-[#051c13]/70 border border-emerald-800/60 rounded-2xl p-2.5 flex-col justify-between text-[9px] font-mono text-emerald-100/90 shadow">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-purple-300 font-black mb-1 pb-0.5 border-b border-emerald-800/50 text-center">
                      Fortune Bonus
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex justify-between"><span>7-Card Straight Flush</span><span className="text-purple-300 font-bold">{isUnfair ? '3,000:1' : '5,000:1'}</span></div>
                      <div className="flex justify-between"><span>Royal Flush + Royal Match</span><span className="text-purple-300 font-bold">{isUnfair ? '1,000:1' : '2,000:1'}</span></div>
                      <div className="flex justify-between"><span>7-Card Str Flush w/ Joker</span><span className="text-purple-300 font-bold">{isUnfair ? '750:1' : '1,000:1'}</span></div>
                      <div className="flex justify-between"><span>5 Aces</span><span className="text-purple-300 font-bold">{isUnfair ? '250:1' : '400:1'}</span></div>
                      <div className="flex justify-between"><span>Royal Flush</span><span className="text-purple-300 font-bold">150:1</span></div>
                      <div className="flex justify-between"><span>Straight Flush</span><span className="text-purple-300 font-bold">50:1</span></div>
                      <div className="flex justify-between"><span>Four of a Kind</span><span className="text-purple-300 font-bold">25:1</span></div>
                      <div className="flex justify-between"><span>Full House</span><span className="text-purple-300 font-bold">5:1</span></div>
                      <div className="flex justify-between"><span>Flush</span><span className="text-purple-300 font-bold">4:1</span></div>
                      <div className="flex justify-between"><span>Three of a Kind</span><span className="text-purple-300 font-bold">3:1</span></div>
                      <div className="flex justify-between"><span>Straight</span><span className="text-purple-300 font-bold">2:1</span></div>
                    </div>
                  </div>
                  <div className="text-[8px] text-emerald-300/70 pt-1 border-t border-emerald-800/50 leading-tight">
                    Envy Bonus paid on 4-of-a-kind or better (where applicable).
                  </div>
                </div>

                {/* CENTER: AUTHENTIC FELT STATION (ACE HIGH ABOVE FORTUNE, MAIN BET ABOVE L, L BOX, H BOX) */}
                <div className="lg:col-span-6 bg-[#062016]/90 p-2.5 sm:p-3 rounded-2xl border-2 border-emerald-600/70 shadow-2xl flex flex-col justify-between gap-2">
                  {/* FOUL WARNING */}
                  {pgStage === 'setting' && isSplitFoul && (
                    <div className="p-1.5 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-black shadow">
                      ⚠️ FOUL: Lo hand beats Hi hand! Main bet will lose unless fixed.
                    </div>
                  )}

                  {/* BETTING CIRCLES: CIRCLE ABOVE L = MAIN BET · RIGHT OF MAIN BET = FORTUNE · ABOVE FORTUNE = ACE HIGH */}
                  <div className="flex items-end justify-center gap-4 sm:gap-8 pt-1">
                    {/* LEFT COLUMN: MAIN BET CIRCLE (SITS DIRECTLY ABOVE L BOX) */}
                    <div className="flex flex-col items-center">
                      <div className="h-16 sm:h-20" /> {/* Spacer aligning Main Bet with Fortune row */}
                      {(() => {
                        const active = (pgBets.main || 0) > 0;
                        return (
                          <div
                            onClick={() => handleAddPgChip('main', pgSelectedChip)}
                            className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-md relative shrink-0 ${
                              active
                                ? 'bg-emerald-500/25 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                                : 'bg-[#041710] border-emerald-500/70 hover:border-emerald-300'
                            }`}
                          >
                            {pgStage === 'betting' && !pgDealing && active && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleClearPgBet('main');
                                }}
                                className="absolute top-1 right-2 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900"
                                title="Clear Main Bet"
                              >
                                <X size={9} />
                              </button>
                            )}
                            <span className="text-[9px] sm:text-[10px] font-black tracking-wider uppercase text-emerald-300 text-center">
                              MAIN BET
                            </span>
                            <input
                              type="text"
                              disabled={pgStage !== 'betting' || pgDealing}
                              value={pgInputTexts.main ?? ''}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => handlePgInputChange('main', e.target.value)}
                              onBlur={() => handlePgInputBlur('main')}
                              placeholder="0"
                              className="w-14 sm:w-16 bg-black/50 border border-emerald-500/40 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-emerald-400 disabled:opacity-70"
                            />
                            <span className="text-[7.5px] text-emerald-200/70 font-mono text-center">
                              min {money(currentPgTier.minBet)}
                            </span>
                          </div>
                        );
                      })()}
                    </div>

                    {/* RIGHT COLUMN: ACE HIGH CIRCLE ON TOP, FORTUNE CIRCLE BELOW IT */}
                    <div className="flex flex-col items-center gap-1.5 sm:gap-2">
                      {/* ACE HIGH SPOT (ABOVE FORTUNE) */}
                      {(() => {
                        const active = (pgBets.aceHigh || 0) > 0;
                        return (
                          <div
                            onClick={() => handleAddPgChip('aceHigh', pgSelectedChip)}
                            className={`w-18 h-18 sm:w-20 sm:h-20 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-md relative shrink-0 ${
                              active
                                ? 'bg-amber-500/25 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                                : 'bg-[#041710] border-amber-500/70 hover:border-amber-300'
                            }`}
                          >
                            {pgStage === 'betting' && !pgDealing && active && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleClearPgBet('aceHigh');
                                }}
                                className="absolute top-0.5 right-1.5 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900"
                                title="Clear Ace-High"
                              >
                                <X size={9} />
                              </button>
                            )}
                            <span className="text-[8.5px] sm:text-[9.5px] font-black tracking-wider uppercase text-amber-300 text-center">
                              ACE HIGH
                            </span>
                            <input
                              type="text"
                              disabled={pgStage !== 'betting' || pgDealing}
                              value={pgInputTexts.aceHigh ?? ''}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => handlePgInputChange('aceHigh', e.target.value)}
                              onBlur={() => handlePgInputBlur('aceHigh')}
                              placeholder="0"
                              className="w-13 sm:w-14 bg-black/50 border border-amber-500/40 rounded text-center font-mono font-black text-white text-[11px] py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                            />
                            <span className="text-[7px] text-amber-200/70 font-mono text-center">
                              dealer A-hi
                            </span>
                          </div>
                        );
                      })()}

                      {/* FORTUNE BONUS SPOT (RIGHT OF MAIN BET) */}
                      {(() => {
                        const active = (pgBets.fortune || 0) > 0;
                        return (
                          <div
                            onClick={() => handleAddPgChip('fortune', pgSelectedChip)}
                            className={`w-18 h-18 sm:w-20 sm:h-20 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-md relative shrink-0 ${
                              active
                                ? 'bg-purple-500/25 border-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.4)]'
                                : 'bg-[#041710] border-purple-500/70 hover:border-purple-300'
                            }`}
                          >
                            {pgStage === 'betting' && !pgDealing && active && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleClearPgBet('fortune');
                                }}
                                className="absolute top-0.5 right-1.5 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900"
                                title="Clear Fortune Bonus"
                              >
                                <X size={9} />
                              </button>
                            )}
                            <span className="text-[8.5px] sm:text-[9.5px] font-black tracking-wider uppercase text-purple-300 text-center">
                              FORTUNE
                            </span>
                            <input
                              type="text"
                              disabled={pgStage !== 'betting' || pgDealing}
                              value={pgInputTexts.fortune ?? ''}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => handlePgInputChange('fortune', e.target.value)}
                              onBlur={() => handlePgInputBlur('fortune')}
                              placeholder="0"
                              className="w-13 sm:w-14 bg-black/50 border border-purple-500/40 rounded text-center font-mono font-black text-white text-[11px] py-0.5 focus:outline-none focus:border-purple-400 disabled:opacity-70"
                            />
                            <span className="text-[7px] text-purple-200/70 font-mono text-center">
                              straight+
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* L BOX: RECTANGLE WITH RED 'L' (LOW HAND · 2 CARDS) */}
                  <div className="w-full bg-[#082b1e]/90 border-2 border-emerald-500/70 rounded-xl p-2 relative flex flex-col items-center shadow-lg min-h-[82px] sm:min-h-[96px] justify-between">
                    {/* Prominent Red L Background Watermark */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
                      <span className="text-5xl sm:text-6xl font-black text-rose-600/30 font-sans">L</span>
                    </div>

                    <div className="w-full flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-emerald-300 z-10 mb-1">
                      <span className="flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded bg-rose-600/90 text-white font-black text-xs flex items-center justify-center shadow">L</span>
                        Low Hand (Front · 2 Cards)
                      </span>
                      <span className="text-amber-300 font-mono">
                        {playerLoEval ? playerLoEval.name : `${playerLoItems.length} / 2`}
                      </span>
                    </div>

                    <div className="flex items-center justify-center gap-2 sm:gap-3 z-10 min-h-[58px]">
                      {playerLoItems.length > 0 ? (
                        playerLoItems.map(({ card, idx }) => (
                          <button
                            key={card.id || `pg-lo-${idx}`}
                            type="button"
                            disabled={pgStage !== 'setting' || pgDealing || pgDealerAutoPush}
                            onClick={() => handleTogglePgCard(idx)}
                            className="relative group cursor-pointer disabled:cursor-default transition-transform hover:-translate-y-0.5 active:scale-95"
                            title={pgStage === 'setting' ? 'Move back to Hi (H)' : undefined}
                          >
                            <CardView card={card} size="small" highlight={pgStage === 'setting'} />
                            {pgStage === 'setting' && !pgDealerAutoPush && (
                              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-black font-black text-[9px] flex items-center justify-center shadow">
                                {idx + 1}
                              </span>
                            )}
                          </button>
                        ))
                      ) : (
                        Array.from({ length: 2 }).map((_, slotIdx) => (
                          <div
                            key={`pg-lo-ph-${slotIdx}`}
                            className="w-11 sm:w-12 h-15 sm:h-16 rounded-lg border-2 border-dashed border-emerald-500/40 bg-black/20 flex items-center justify-center text-[9px] font-mono text-emerald-400/60"
                          >
                            L
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* H BOX: LARGE RECTANGLE WITH BIG RED 'H' (HIGH HAND · 5 CARDS) */}
                  <div className="w-full bg-black/85 border-2 border-amber-500/60 rounded-2xl p-2.5 relative flex flex-col items-center shadow-inner min-h-[100px] sm:min-h-[114px] justify-between">
                    {/* Big Red H Background Watermark */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
                      <span className="text-7xl sm:text-8xl font-black text-rose-600/30 font-sans">H</span>
                    </div>

                    <div className="w-full flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-amber-300 z-10 mb-1">
                      <span className="flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded bg-rose-600 text-white font-black text-sm flex items-center justify-center shadow">H</span>
                        High Hand (Back · 5 Cards)
                      </span>
                      <span className="text-emerald-300 font-mono">
                        {playerHiEval ? playerHiEval.name : `${playerHiItems.length} / 5`}
                      </span>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap z-10 min-h-[58px]">
                      {playerHiItems.length > 0 ? (
                        playerHiItems.map(({ card, idx }) => {
                          const loFull = playerLoItems.length >= 2;
                          const canClick = pgStage === 'setting' && !pgDealing && !pgDealerAutoPush && !loFull;
                          return (
                            <button
                              key={card.id || `pg-hi-${idx}`}
                              type="button"
                              disabled={!canClick}
                              onClick={() => handleTogglePgCard(idx)}
                              className={`relative transition-transform ${
                                canClick ? 'cursor-pointer hover:-translate-y-1 active:scale-95' : 'cursor-default opacity-95'
                              }`}
                              title={canClick ? 'Move to Lo (L) hand' : undefined}
                            >
                              <CardView card={card} size="small" />
                              {pgStage === 'setting' && !pgDealerAutoPush && (
                                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-slate-800 border border-amber-400/70 text-amber-300 font-black text-[9px] flex items-center justify-center shadow">
                                  {idx + 1}
                                </span>
                              )}
                            </button>
                          );
                        })
                      ) : (
                        Array.from({ length: 5 }).map((_, slotIdx) => (
                          <div
                            key={`pg-hi-ph-${slotIdx}`}
                            className="w-11 sm:w-12 h-15 sm:h-16 rounded-lg border-2 border-dashed border-emerald-500/40 bg-black/20 flex items-center justify-center text-[9px] font-mono text-emerald-400/60"
                          >
                            H
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* SETTING ACTIONS IN CENTER */}
                  {pgStage === 'setting' && !pgDealerAutoPush && (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={handleApplyPgHouseWay}
                        disabled={pgDealing}
                        className="px-4 py-2 rounded-xl bg-[#0e3828] hover:bg-[#15523b] border border-emerald-500/60 text-emerald-200 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                      >
                        House Way <Key>H</Key>
                      </button>
                      <button
                        type="button"
                        onClick={handleSubmitPgHand}
                        disabled={pgDealing || !isSplitComplete}
                        className={`px-6 py-2 rounded-xl font-black text-xs shadow-lg transition-all ml-auto ${
                          pgDealing || !isSplitComplete
                            ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                            : isSplitFoul
                            ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer active:scale-95'
                            : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 cursor-pointer active:scale-95'
                        }`}
                      >
                        {isSplitFoul ? <>Submit Foul<Key>Enter</Key></> : <>Done<Key>Enter</Key></>}
                      </button>
                    </div>
                  )}

                  {pgStage === 'setting' && pgDealerAutoPush && (
                    <div className="flex items-center justify-end pt-0.5">
                      <button
                        type="button"
                        onClick={handleSubmitPgHand}
                        disabled={pgDealing}
                        className="px-6 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs shadow-lg cursor-pointer active:scale-95"
                      >
                        Continue (Auto Push) <Key>Enter</Key> →
                      </button>
                    </div>
                  )}
                </div>

                {/* RIGHT: ACE HIGH PAYTABLE & RULES ON FELT */}
                <div className="hidden lg:flex lg:col-span-3 bg-[#051c13]/70 border border-emerald-800/60 rounded-2xl p-2.5 flex-col justify-between text-[9px] font-mono text-emerald-100/90 shadow">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-amber-300 font-black mb-1 pb-0.5 border-b border-emerald-800/50 text-center">
                      Ace High Side Bet
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span>Dealer &amp; Player Ace-High</span>
                        <span className="text-amber-300 font-bold">{isUnfair ? '25:1' : '40:1'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Dealer Ace-High w/ Joker</span>
                        <span className="text-amber-300 font-bold">{isUnfair ? '10:1' : '15:1'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Dealer Ace-High No Joker</span>
                        <span className="text-amber-300 font-bold">{isUnfair ? '4:1' : '5:1'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1 pt-2 border-t border-emerald-800/50 text-[8.5px] text-emerald-200/80 leading-relaxed">
                    <div className="font-bold text-amber-300 uppercase">Face Up Rules</div>
                    <div>• Dealer sets hand face up before you act.</div>
                    <div>• If dealer holds Ace-High Pai Gow, main bet automatically pushes!</div>
                    <div>• No 5% commission on winning hands.</div>
                  </div>
                </div>
              </div>

              {/* BOTTOM CONTROLS: CHIPS + DEAL OR SHOWDOWN NEXT HAND */}
              <div className="z-20 bg-[#04150e] p-2.5 sm:p-3 rounded-2xl border border-emerald-800/80 shadow-2xl flex items-center justify-between gap-2 flex-wrap">
                {pgStage === 'betting' ? (
                  <>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setPgSelectedChip('clear')}
                        className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                          pgSelectedChip === 'clear'
                            ? 'bg-rose-500 text-white shadow ring-2 ring-rose-300'
                            : 'bg-rose-950 text-rose-300 border border-rose-700 hover:bg-rose-900'
                        }`}
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setPgSelectedChip('max')}
                        className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                          pgSelectedChip === 'max'
                            ? 'bg-amber-400 text-black shadow ring-2 ring-amber-200'
                            : 'bg-amber-950 text-amber-300 border border-amber-700 hover:bg-amber-900'
                        }`}
                      >
                        MAX
                      </button>
                      {currentPgTier.chips.map((chipVal) => (
                        <button
                          key={chipVal}
                          type="button"
                          onClick={() => setPgSelectedChip(chipVal)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                            pgSelectedChip === chipVal
                              ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                              : 'bg-[#0c3525] text-emerald-200 border border-emerald-700 hover:bg-[#134a35]'
                          }`}
                        >
                          {money(chipVal)}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={handleClearAllPgBets}
                        disabled={pgDealing || totalPgBet <= 0}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                      >
                        Clear All
                      </button>
                      <button
                        type="button"
                        onClick={handleRebetPg}
                        disabled={
                          pgDealing ||
                          ((() => {
                            const prevB = isMultiplayer && currentMpBettor
                              ? (pgLastBetsByPlayer[currentMpBettor.id] || {})
                              : pgLastBets;
                            return (prevB.main || 0) + (prevB.aceHigh || 0) + (prevB.fortune || 0) <= 0;
                          })())
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 disabled:opacity-40 text-emerald-200 text-[11px] font-bold cursor-pointer"
                      >
                        Same Bet <Key>S</Key>
                      </button>
                      <button
                        type="button"
                        onClick={handleDealPaiGow}
                        disabled={pgDealing || (pgBets.main || 0) <= 0}
                        className={`px-5 py-2 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                          pgDealing || (pgBets.main || 0) <= 0
                            ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                            : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                        }`}
                      >
                        <Play size={14} />
                        <span>{pgDealing ? 'Dealing...' : <>Deal<Key>Enter</Key></>}</span>
                      </button>
                    </div>
                  </>
                ) : pgStage === 'showdown' ? (
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-mono font-black text-amber-300">
                      Total Wagered: {money(totalPgBet)}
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
                        onClick={handleNextPgHand}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                      >
                        Start Next Hand <Key>Enter</Key> →
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between w-full text-xs font-mono text-emerald-200">
                    <span>
                      {pgDealing
                        ? 'Dealing cards...'
                        : isMultiplayer && !pgCardsRevealed
                        ? `Pass to ${currentMpBettor?.name || 'player'} & Show Cards`
                        : pgDealerAutoPush
                        ? 'Dealer Ace-High · Automatic Push on Main Bet'
                        : 'Tap 2 cards to move to Low Hand (L), or click House Way'}
                    </span>
                    <span className="font-black text-amber-300">
                      In: {money(totalPgBet)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })()
  );
}
