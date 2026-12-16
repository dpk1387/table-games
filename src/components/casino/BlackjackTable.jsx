import { Key } from '@/lib/shortcut';
import HelpHintBanner from './HelpHintBanner';
import { getBlackjackHint } from '@/lib/casino/helpHints';
import React from 'react';
import { BJ_SIDE_BET_DEFINITIONS } from '@/lib/casino/blackjack';
import { CardView, SUIT_SYMBOL, calculateHandTotal, canSplitCards } from '@/lib/casino/cards';
import { useAppSettings, suitTextClass } from '@/lib/appSettings';
import { Trash2 } from 'lucide-react';

export default function BlackjackTable({ ctx, variant, gameMode = 'blackjack' }) {
  const theme = variant.theme;
  const { activeHand, activeHandIdx, activeHandInfo, activeSideBetTypes, activeSlot, activeSlotIdx, bankroll, bjDecksRemaining = 0, bjRunningCount = 0, bjSelectedChip, bjSideInputTexts, bjTrueCount = 0, currentBjTier, dealError, dealerCards, gamePhase, handleBjMainBlur, handleBjSideBlur, handleClearAllWagers, handleClearSlot, handleClickBjMainSpot, handleClickBjSideSpot, handleDeal, handleDouble, handleDoubleWagers, handleEvenMoneyDecision, handleHit, handleInsuranceDecision, handlePowerDown, powerDownAllowed, handleRebet, handleResetForNextRound, handleSideWagerChange, handleSplit, handleStand, handleSurrender, handleDoubleRescue, handleRescueContinue, rescuePrompt, handleWagerInputChange, isActionPending, isAdvantage, isRigged, isUnfair, lastWagers, money, resultBanner, setActiveHandIdx, setBjSelectedChip, sideWagers, slots, totalBjWagerPlaced, visibleBjSlots, wagerInputTexts, wagers } = ctx;
  const isPower = gameMode === 'powerblackjack';
  const { deckColors, colorblindDeck } = useAppSettings();

  const freeDoubleAvailable = !!variant.isFreeDouble?.(activeHand, activeHandInfo);
  const freeSplitAvailable = !!variant.isFreeSplit?.(activeHand);
  // Power Blackjack hides Split and the Power Down buttons the moment the rules
  // forbid them, rather than leaving a disabled button that explains itself.
  const powerSplitAllowed =
    Boolean(activeHand) &&
    activeHand.cards.length === 2 &&
    canSplitCards(activeHand.cards[0], activeHand.cards[1]) &&
    !activeHand.isSplit &&
    !activeHand.isDoubled &&
    !activeHand.isFinished &&
    !(activeSlot && activeSlot.hands.length >= 2) &&
    (freeSplitAvailable || activeHand.bet <= bankroll);

  return (
        <div className={`max-w-6xl mx-auto w-full my-2 sm:my-4 flex-1 rounded-2xl sm:rounded-3xl shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-6 flex flex-col justify-between relative overflow-hidden border-4 sm:border-8 ${theme.felt}`}>
          <div className="text-center pointer-events-none select-none space-y-0.5 z-0 pt-1">
            <div className="text-amber-300 font-serif font-black tracking-wider sm:tracking-[0.25em] text-xs sm:text-base uppercase drop-shadow-md">
              {variant.title}
            </div>
            <div className={`font-mono font-bold text-[10px] sm:text-xs tracking-wide sm:tracking-widest uppercase drop-shadow px-2 ${
              theme.subText
            }`}>
              {variant.subtitle}
            </div>
          </div>

          <div className={`hidden sm:block absolute inset-x-8 top-16 h-72 border-t-2 border-dashed rounded-t-full pointer-events-none ${
            theme.arc
          }`} />

          {isAdvantage && (
            <div className="absolute right-2.5 sm:right-5 top-2.5 z-20 rounded-xl bg-black/70 border border-sky-400/60 px-2.5 py-1.5 text-center shadow-lg">
              <div className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-sky-300">True Count</div>
              <div className="font-mono font-black text-sm sm:text-base text-white">
                {bjTrueCount > 0 ? '+' : ''}{bjTrueCount.toFixed(1)}
              </div>
              <div className="text-[9px] font-mono text-slate-400">
                Running {bjRunningCount > 0 ? '+' : ''}{bjRunningCount}
              </div>
              <div className="text-[9px] font-mono text-slate-500">
                {bjDecksRemaining.toFixed(2)} decks left
              </div>
            </div>
          )}

          {/* DEALER AREA */}
          <div className="text-center space-y-2 z-10 pt-3 sm:pt-6">
            {dealerCards.length > 0 && (
              <div className="space-y-1.5 animate-fade-in">
                <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
                  {dealerCards.map((c, i) => (
                    <CardView key={i} card={c} />
                  ))}
                </div>
                <div className="text-xs font-mono font-black text-amber-300">
                  Total: {calculateHandTotal(dealerCards).total}
                </div>
              </div>
            )}
          </div>

          {/* ERROR ALERT */}
          {dealError && (
            <div className="my-2 z-20 text-center animate-shake">
              <span className="inline-block px-5 py-2 rounded-xl bg-rose-900 border-2 border-rose-500 text-rose-100 font-bold text-xs shadow-2xl">
                ⚠️ {dealError}
              </span>
            </div>
          )}

          {/* PAYOUT RESULT BANNER */}
          {resultBanner && (
            <div className="my-2 z-20 text-center animate-bounce">
              <span className={`inline-block px-6 py-2 rounded-2xl font-black text-base shadow-2xl border ${
                resultBanner.type === 'win'
                  ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.6)]'
                  : resultBanner.type === 'loss'
                  ? 'bg-rose-950 text-rose-200 border-rose-500'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}>
                {resultBanner.text}
              </span>
            </div>
          )}

          {/* INSURANCE / EVEN MONEY BANNER (CENTERED SINGLE HAND) */}
          {gamePhase === 'insurance' && (() => {
            const insSlot = slots[0];
            const firstHand = insSlot?.hands?.[0];
            const hasPlayerBJ = Boolean(firstHand && calculateHandTotal(firstHand.cards, false).isBlackjack);
            const insCost = insSlot ? Math.round(insSlot.originalBet / 2) : 0;
            const playerLabel = 'Your Hand';

            return (
              <div className="my-2 bg-[#120e06] p-4 rounded-2xl border-2 border-amber-500 text-center space-y-3 z-20 animate-fade-in max-w-md mx-auto w-full shadow-2xl">
                {hasPlayerBJ ? (
                  <>
                    <div className="text-amber-300 font-black text-sm uppercase">
                      Dealer Ace vs Your Blackjack!
                    </div>
                    <div className="text-xs text-slate-200">
                      {playerLabel}: Take guaranteed <span className="text-emerald-300 font-bold">Even Money (1:1)</span> or decline and check dealer card?
                    </div>
                    <div className="flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleEvenMoneyDecision(true)}
                        className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow"
                      >
                        Even Money (1:1) <Key>I</Key>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEvenMoneyDecision(false)}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs cursor-pointer shadow"
                      >
                        Decline <Key>N</Key>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-amber-300 font-black text-sm uppercase">
                      Dealer Upcard is Ace! Take Insurance? (Pays 2:1)
                    </div>
                    {insSlot?.active && insSlot.originalBet > 0 && (
                      <div className="bg-[#1e170a] p-3 rounded-xl border border-amber-500/40 text-xs flex items-center justify-between gap-3">
                        <span className="font-bold text-white">
                          {playerLabel} ({money(insSlot.originalBet)})
                        </span>
                        <span className="text-amber-400 font-mono font-bold">
                          Cost: {money(insCost)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleInsuranceDecision(true, 0)}
                        disabled={!insSlot?.active || insCost <= 0 || insCost > bankroll || insSlot.insuranceBet > 0}
                        className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black font-black text-xs cursor-pointer shadow"
                      >
                        {insCost > bankroll ? 'Insufficient Bankroll' : <>Take Insurance ({money(insCost)})<Key>I</Key></>}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInsuranceDecision(false, 0)}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-black text-xs cursor-pointer shadow"
                      >
                        No Insurance <Key>N</Key>
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* SINGLE HAND FELT PLAYING AREA */}
          <div className="w-full max-w-xl mx-auto my-3 z-10">
            {visibleBjSlots.map((slot) => {
              const slotIdx = slot.slotIndex;
              const isCurrentSlot = gamePhase === 'player_turn' && activeSlotIdx === slotIdx;
              const showClearSlotBtn = gamePhase === 'betting' && (wagers[slotIdx] > 0 || Object.values(sideWagers[slotIdx]).some((v) => v > 0));
              const hasActiveCards = slot.active && slot.hands.length > 0;
              const focalHandIdx = hasActiveCards
                ? Math.min(Math.max(0, activeHandIdx), slot.hands.length - 1)
                : 0;
              const focalHand = hasActiveCards ? slot.hands[focalHandIdx] : null;
              const otherSplits = hasActiveCards && slot.hands.length > 1
                ? slot.hands.map((h, idx) => ({ h, idx })).filter(({ idx }) => idx !== focalHandIdx)
                : [];

              return (
                <div
                  key={slotIdx}
                  className={`rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 border-2 transition-all flex flex-col gap-2.5 sm:gap-3 relative ${
                    gamePhase === 'betting' ? 'min-h-[220px] sm:min-h-[260px] justify-between' : ''
                  } ${
                    isCurrentSlot ? theme.slotActive : slot.active ? theme.slotLive : theme.slotIdle
                  }`}
                >
                  {showClearSlotBtn && (
                    <button
                      type="button"
                      onClick={() => handleClearSlot(slotIdx)}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/50 text-rose-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors shadow z-20"
                      title="Clear this hand's bets"
                    >
                      <Trash2 size={12} /> Clear
                    </button>
                  )}

                  <div className={`flex items-center justify-between gap-2 text-xs font-extrabold text-amber-300 pb-1.5 border-b ${
                    theme.divider
                  } ${showClearSlotBtn ? 'pr-16' : ''}`}>
                    <span className="truncate">
                      {`Hand ${slotIdx + 1}`}
                    </span>
                    {slot.active && (
                      <span className={`font-mono shrink-0 ${theme.accent}`}>
                        Main Bet: {money(slot.originalBet)}
                      </span>
                    )}
                  </div>

                  {/* BETTING PHASE */}
                  {gamePhase === 'betting' && (
                    <div className="my-auto space-y-3 sm:space-y-4 text-center pt-1 sm:pt-2">
                      <div className="flex items-center justify-center gap-1.5 sm:gap-3 flex-wrap">
                        {activeSideBetTypes.map((sideId) => {
                          const sideDef = BJ_SIDE_BET_DEFINITIONS.find((d) => d.id === sideId);
                          if (!sideDef) return null;

                          return (
                            <div key={sideId} className="flex flex-col items-center">
                              <div
                                onClick={() => handleClickBjSideSpot(slotIdx, sideId)}
                                className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 flex flex-col items-center justify-center shadow-lg cursor-pointer transition-all hover:scale-105 ${
                                  theme.sideSpot
                                } ${
                                  (sideWagers[slotIdx]?.[sideId] || 0) > 0
                                    ? 'border-amber-400 ring-2 ring-amber-400/30'
                                    : 'border-amber-400/60 hover:border-amber-300'
                                }`}
                                title={`Click to apply ${bjSelectedChip === 'clear' ? 'Clear' : bjSelectedChip === 'max' ? 'MAX' : money(bjSelectedChip)} to ${sideDef.name}`}
                              >
                                <span className="text-[7px] sm:text-[8px] font-black text-amber-300 uppercase leading-[1.05] px-1 text-center break-words">{sideDef.name}</span>
                                <span className={`text-[8px] font-bold ${theme.sideLabel}`}>{sideDef.label}</span>
                                <input
                                  type="text"
                                  value={bjSideInputTexts[slotIdx]?.[sideId] ?? ''}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={(e) => handleSideWagerChange(slotIdx, sideId, e.target.value)}
                                  onBlur={() => handleBjSideBlur(slotIdx, sideId)}
                                  placeholder="0"
                                  className="w-10 sm:w-12 bg-black/40 rounded text-center font-mono font-bold text-amber-300 text-[11px] sm:text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-col items-center">
                        <div
                          onClick={() => handleClickBjMainSpot(slotIdx)}
                          className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 shadow-2xl flex flex-col items-center justify-center space-y-1 relative group cursor-pointer transition-all hover:scale-105 ${theme.mainSpot} ${
                            wagers[slotIdx] > 0
                              ? 'border-amber-400 ring-4 ring-amber-400/30'
                              : 'border-amber-400/70 hover:border-amber-300'
                          }`}
                          title={`Click to apply ${bjSelectedChip === 'clear' ? 'Clear' : bjSelectedChip === 'max' ? 'MAX' : money(bjSelectedChip)} to Main Bet`}
                        >
                          <span className="text-[9px] font-black text-amber-300 uppercase tracking-widest">Main Bet</span>
                          <input
                            type="text"
                            value={wagerInputTexts[slotIdx]}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => handleWagerInputChange(slotIdx, e.target.value)}
                            onBlur={() => handleBjMainBlur(slotIdx)}
                            placeholder="0"
                            className="w-18 sm:w-20 bg-black/40 border border-amber-400/40 rounded-lg py-0.5 text-center font-mono font-black text-amber-300 text-sm sm:text-base focus:outline-none focus:border-amber-300"
                          />
                          <span className={`text-[8px] font-bold ${theme.hint}`}>
                            {bjSelectedChip === 'clear' ? 'Tap to Clear' : bjSelectedChip === 'max' ? 'Tap for MAX' : `+${money(bjSelectedChip)}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ACTIVE HAND DISPLAY (ONE FOCAL HAND + OTHER SPLITS COMPACT ON SIDE) */}
                  {hasActiveCards && focalHand && (() => {
                    const hInfo = calculateHandTotal(focalHand.cards, focalHand.isSplit);
                    // Free bet tokens are never at risk, so profit excludes them.
                    const handProfit = focalHand.payout - (focalHand.bet - (focalHand.freeStake || 0));
                    const isFocalActive = isCurrentSlot && activeHandIdx === focalHandIdx;

                    return (
                      <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-stretch justify-between">
                        <div className="flex-1 min-w-0">
                          <div
                            className={`p-2.5 sm:p-3 rounded-2xl border transition-all ${
                              isFocalActive
                                ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400'
                                : theme.cell
                            }`}
                          >
                            {slot.hands.length > 1 && (
                              <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 text-center mb-1.5">
                                Hand {focalHandIdx + 1} of {slot.hands.length}
                              </div>
                            )}
                            <div className="relative flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap">
                              {variant.renderTokens?.(focalHand)}
                              {focalHand.cards.map((c, ci) => (
                                <CardView key={ci} card={c} size="small" />
                              ))}
                            </div>

                            <div className="text-center mt-2 flex items-center justify-center gap-1.5 flex-wrap text-xs font-mono font-bold">
                              <span className={hInfo.isBust ? 'text-rose-400' : 'text-emerald-300'}>
                                {hInfo.isBust ? `Bust (${hInfo.total})` : `Total: ${hInfo.total}`}
                              </span>
                              {focalHand.isDoubled && (
                                <span className="text-amber-300 text-[10px] px-1.5 rounded bg-amber-950 border border-amber-500/40">
                                  {focalHand.powerMultiplier ? `${focalHand.powerMultiplier}x` : '2x'}
                                </span>
                              )}
                              {variant.renderStake?.(focalHand)}

                              {focalHand.outcome === 'win' && <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300 font-extrabold">Win (+{money(handProfit)})</span>}
                              {focalHand.outcome === 'bj' && <span className="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-400/60 text-amber-300 font-black">Blackjack (+{money(handProfit)})</span>}
                              {focalHand.outcome === 'charlie' && <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-400/60 text-emerald-300 font-black">5-Card Charlie (+{money(handProfit)})</span>}
                              {focalHand.outcome === 'bonus' && <span className="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-400/60 text-amber-300 font-black" title={focalHand.bonusLabel}>{focalHand.bonusLabel || '21 Bonus'} (+{money(handProfit)})</span>}
                              {focalHand.outcome === 'superbonus' && <span className="px-1.5 py-0.5 rounded bg-fuchsia-950 border border-fuchsia-400/60 text-fuchsia-300 font-black" title={focalHand.bonusLabel}>Super Bonus (+{money(handProfit)})</span>}
                              {focalHand.outcome === 'rescue' && <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-rose-500/40 text-rose-300 font-bold">Rescued (-{money(Math.abs(handProfit))})</span>}
                              {focalHand.outcome === 'push' && <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-200 font-bold">Push (0)</span>}
                              {focalHand.outcome === 'surrender' && <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 font-bold">Surrender (-{money(Math.abs(handProfit))})</span>}
                              {focalHand.outcome === 'bust' && <span className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-500/40 text-rose-300 font-bold">Bust (-{money(focalHand.bet - (focalHand.freeStake || 0))})</span>}
                              {focalHand.outcome === 'loss' && <span className="px-1.5 py-0.5 rounded bg-rose-950 border border-rose-500/40 text-rose-300 font-bold">Loss (-{money(focalHand.bet - (focalHand.freeStake || 0))})</span>}
                            </div>
                          </div>
                        </div>

                        {(otherSplits.length > 0 || Object.values(slot.sideWagers).some((v) => v > 0)) && (
                          <div className="w-full sm:w-40 flex flex-col gap-2 shrink-0">
                            {otherSplits.length > 0 && (
                              <div className={`${theme.panel} rounded-2xl p-2 space-y-1.5`}>
                                <div className={`font-extrabold text-amber-300 uppercase tracking-wider text-[9px] pb-1 border-b ${theme.divider}`}>
                                  Other Splits
                                </div>
                                {otherSplits.map(({ h: sh, idx: sIdx }) => {
                                  const sProfit = sh.payout - (sh.bet - (sh.freeStake || 0));
                                  return (
                                    <button
                                      key={sIdx}
                                      type="button"
                                      onClick={() => {
                                        if (gamePhase === 'settled') setActiveHandIdx(sIdx);
                                      }}
                                      className={`w-full text-left ${theme.splitItem} flex flex-col gap-1 ${
                                        gamePhase === 'settled' ? 'cursor-pointer hover:border-amber-400/60' : 'cursor-default'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between text-[10px]">
                                        <span className="font-bold text-slate-300 flex items-center gap-1">
                                          Hand {sIdx + 1}
                                          {variant.renderSplitToken?.(sh)}
                                        </span>
                                        {sh.outcome && (
                                          <span className={`font-mono font-bold ${
                                            sProfit > 0 ? 'text-emerald-400' : sProfit < 0 ? 'text-rose-400' : 'text-slate-300'
                                          }`}>
                                            {sProfit > 0 ? `+${money(sProfit)}` : sProfit < 0 ? `-${money(Math.abs(sProfit))}` : '0'}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        {sh.cards.map((c, ci) => (
                                            <span
                                              key={ci}
                                              className={`px-1 py-0.2 rounded bg-white text-[10px] font-mono font-black leading-tight ${suitTextClass(c.suit, deckColors, colorblindDeck)}`}
                                            >
                                              {c.rank}{SUIT_SYMBOL[c.suit]}
                                            </span>
                                        ))}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {Object.values(slot.sideWagers).some((v) => v > 0) && (
                              <div className="bg-[#061e0e] border border-amber-500/30 rounded-2xl p-2.5 text-[11px] space-y-1.5">
                                <div className="font-extrabold text-amber-300 uppercase tracking-wider text-[10px] pb-1 border-b border-amber-500/20">
                                  Side Bets
                                </div>

                                {Object.entries(slot.sideWagers).map(([sideId, wVal]) => {
                                  if (wVal <= 0) return null;
                                  const res = slot.sideResults?.[sideId];
                                  const sideDef = BJ_SIDE_BET_DEFINITIONS.find((d) => d.id === sideId);

                                  return (
                                    <div key={sideId} className="flex justify-between items-center text-slate-300">
                                      <span>{sideDef?.name || sideId}:</span>
                                      <span className={res?.win ? 'text-amber-400 font-black' : 'text-rose-400 font-bold'}>
                                        {res?.win ? `+${money(Math.round(wVal * res.multiplier))}` : `-${money(wVal)}`}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>

          {/* BOTTOM ACTION BAR */}
          <div className={`z-20 p-2.5 sm:p-4 rounded-2xl border shadow-2xl ${theme.bar}`}>
            {gamePhase === 'betting' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`text-xs font-bold mr-0.5 ${theme.accent}`}>Chip:</span>
                  {currentBjTier.chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setBjSelectedChip(chip)}
                      className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                        bjSelectedChip === chip
                          ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                          : theme.chipOff
                      }`}
                    >
                      {money(chip)}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setBjSelectedChip('max')}
                    className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60"
                  >
                    MAX
                  </button>
                  <button
                    type="button"
                    onClick={() => setBjSelectedChip('clear')}
                    className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-700"
                  >
                    CLEAR
                  </button>

                  <button
                    type="button"
                    onClick={handleClearAllWagers}
                    disabled={totalBjWagerPlaced === 0}
                    className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Clear Wagers
                  </button>
                  <button
                    type="button"
                    onClick={handleRebet}
                    disabled={lastWagers.reduce((s, w) => s + w, 0) === 0}
                    className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer ${theme.button}`}
                  >
                    Same Bet
                  </button>
                  <button
                    type="button"
                    onClick={handleDoubleWagers}
                    disabled={totalBjWagerPlaced === 0}
                    className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer ${theme.button}`}
                  >
                    2x Bets
                  </button>
                </div>

                <div className={`flex items-center justify-between sm:justify-end gap-3 pt-1 sm:pt-0 border-t sm:border-t-0 ${theme.divider}`}>
                  <div className="text-left sm:text-right">
                    <div className="text-[10px] text-slate-400 font-bold">Total Wager</div>
                    <div className="text-sm sm:text-base font-black font-mono text-amber-300">
                      {money(totalBjWagerPlaced)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDeal}
                    disabled={totalBjWagerPlaced <= 0 || totalBjWagerPlaced > bankroll}
                    className="px-5 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm sm:text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    Deal Cards
                  </button>
                </div>
              </div>
            ) : gamePhase === 'player_turn' && rescuePrompt ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="text-xs font-bold text-amber-300">
                  Doubled to {activeHandInfo?.total}. Rescue refunds your doubled stake and forfeits the original bet.
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleDoubleRescue}
                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                  >
                    Double Down Rescue <Key>R</Key>
                  </button>
                  <button
                    type="button"
                    onClick={handleRescueContinue}
                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                  >
                    Keep Hand
                  </button>
                </div>
              </div>
            ) : gamePhase === 'player_turn' && activeHand ? (
              <div className="flex flex-col sm:flex-row flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="w-full order-first">
                  <HelpHintBanner hint={!activeHand.isFinished && dealerCards?.some((c) => !c.hidden) ? (() => { const h = getBlackjackHint(activeHand.cards, dealerCards.find((c) => !c.hidden), { canDouble: activeHand.cards.length === 2 && !activeHand.isDoubled, canSplit: activeHand.cards.length === 2, canSurrender: Boolean(variant.allowSurrender) && activeHand.cards.length === 2 && !activeHand.isSplit, isRigged, isAdvantage, isSplitHand: activeHand.isSplit, hitSoft17: !isAdvantage }); return h ? { ...h, evBet: activeHand.bet } : h; })() : null} />
                </div>
                <div className="text-xs font-bold text-amber-300">
                  {`Hand ${activeSlot?.hands?.length > 1 ? activeHandIdx + 1 : 1} · Playing (Total: ${activeHandInfo?.total})`}
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleHit}
                    disabled={isActionPending || activeHand.isFinished}
                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                  >
                    Hit <Key>H</Key>
                  </button>

                  <button
                    type="button"
                    onClick={handleStand}
                    disabled={isActionPending || activeHand.isFinished}
                    className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                  >
                    Stand <Key>S</Key>
                  </button>

                  {isPower ? (
                    <>
                      {[2, 3, 4].map((mult) => (
                        powerDownAllowed?.(activeHand, mult) && (
                          <button
                            key={mult}
                            type="button"
                            onClick={() => handlePowerDown?.(mult)}
                            disabled={isActionPending || activeHand.isFinished}
                            className="px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold text-xs shadow cursor-pointer transition-transform active:scale-95"
                          >
                            {`${mult}x Down`} <Key>{mult === 2 ? 'D/2' : mult === 3 ? 'T/3' : 'Q/4'}</Key>
                          </button>
                        )
                      ))}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={handleDouble}
                      disabled={isActionPending || activeHand.isFinished || !!variant.doubleBlocked?.(activeHand, activeHandInfo) || (freeDoubleAvailable ? false : activeHand.bet > bankroll)}
                      className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                    >
                      {freeDoubleAvailable ? 'Free Double' : `Double (${money(activeHand.bet)})`} <Key>D</Key>
                    </button>
                  )}

                  {(isPower
                    ? powerSplitAllowed
                    : activeHand.cards.length === 2 && canSplitCards(activeHand.cards[0], activeHand.cards[1])) && (
                    <button
                      type="button"
                      onClick={handleSplit}
                      disabled={isActionPending || activeHand.isFinished || (freeSplitAvailable ? false : activeHand.bet > bankroll) || (activeSlot && activeSlot.hands.length >= (isPower ? 2 : 4)) || (isUnfair && activeHand.isSplit && activeHand.cards[0]?.rank === 'A')}
                      className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white font-extrabold text-xs sm:text-sm shadow cursor-pointer transition-transform active:scale-95"
                    >
                      {freeSplitAvailable ? 'Free Split' : `Split (${money(activeHand.bet)})`} <Key>P</Key>
                    </button>
                  )}

                  {activeHand.cards.length === 2 && !activeHand.isSplit && variant.allowSurrender && (
                    <button
                      type="button"
                      onClick={handleSurrender}
                      disabled={isActionPending || activeHand.isFinished}
                      className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-slate-800 hover:bg-rose-950 disabled:opacity-40 text-rose-300 border border-rose-500/40 font-bold text-xs cursor-pointer transition-colors"
                    >
                      Surrender <Key>R</Key>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="text-xs text-slate-300 font-bold">
                  Round Complete
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleResetForNextRound}
                    className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm sm:text-base shadow-xl cursor-pointer transition-transform active:scale-95"
                  >
                    Deal Next Hand
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
  );
}
