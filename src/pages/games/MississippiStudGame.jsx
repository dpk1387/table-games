import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { evaluateMississippiStudHand, evaluateMsThreeCardBonus } from '@/lib/casino/poker';
import { Play, X } from 'lucide-react';

export default function MississippiStudGame({ ctx }) {
  const { bankroll, currentMpBettor, currentMsTier, handleAddMsChip, handleClearAllMsBets, handleClearMsBet, handleDealMs, handleMsFold, handleMsInputBlur, handleMsInputChange, handleMsStreetBet, handleNextMsHand, handleRebetMs, handleShowMsCards, isAdvantage, isMultiplayer, isRigged, isUnfair, money, msBets, msCardsRevealed, msCommunityCards, msDealing, msError, msInputTexts, msLastBets, msLastBetsByPlayer, msPlayerCards, msResultBanner, msSelectedChip, msStage, setMpStage, setMsSelectedChip } = ctx;

  return (
        /* ============================================================== */
        /* GAME VIEW 9: MISSISSIPPI STUD FELT LAYOUT                      */
        /* ============================================================== */
        (() => {
          const allCommRevealed = msCommunityCards.length === 3 && msCommunityCards.every((c) => !c.hidden);
          const revealedCommCount = msCommunityCards.filter((c) => !c.hidden).length;
          const totalMsInvested = (msBets.ante || 0) + (msBets.bonus3 || 0) + (msBets.street3 || 0) + (msBets.street4 || 0) + (msBets.street5 || 0);
          const street1xCost = msBets.ante || 0;
          const street2xCost = (msBets.ante || 0) * 2;
          const street3xCost = (msBets.ante || 0) * 3;
          const liveEval = msCardsRevealed && msPlayerCards.length === 2 && allCommRevealed
            ? evaluateMississippiStudHand([...msPlayerCards, ...msCommunityCards], isUnfair, isRigged, isAdvantage)
            : null;
          const bonusEval = allCommRevealed ? evaluateMsThreeCardBonus(msCommunityCards, isUnfair, isRigged) : null;

          return (
            <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#2b2809] via-[#1b1807] to-[#100f04] border-4 sm:border-8 border-[#5c5217] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

              {/* ERROR BANNER */}
              {msError && (
                <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
                  ⚠️ {msError}
                </div>
              )}

              {/* TOP BAR: 3 COMMUNITY CARDS + QUICK PAYOUT REFERENCE */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-[#141102]/85 border border-yellow-700/60 rounded-2xl p-2.5 sm:p-3 z-10">
                <div className="flex flex-col items-center md:items-start gap-1.5 w-full md:w-auto">
                  <div className="flex items-center gap-2 flex-wrap justify-center md:justify-start">
                    <span className="text-[10px] uppercase tracking-widest text-yellow-300 font-black">
                      Community Cards ({revealedCommCount}/3 Revealed)
                    </span>
                    {bonusEval && bonusEval.win && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-300 border border-yellow-400/50">
                        3 Card Bonus: {bonusEval.name} ({bonusEval.mult}:1)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 justify-center">
                    {msCommunityCards.length > 0 ? (
                      msCommunityCards.map((c, i) => (
                        <div key={`ms-c-${i}`} className="flex flex-col items-center gap-0.5">
                          <CardView card={c} size="small" />
                          <span className="text-[9px] font-mono text-yellow-300/70">
                            {i === 0 ? '3rd Street' : i === 1 ? '4th Street' : '5th Street'}
                          </span>
                        </div>
                      ))
                    ) : (
                      ['3rd Street', '4th Street', '5th Street'].map((lbl, i) => (
                        <div key={`ms-cb-${i}`} className="flex flex-col items-center gap-0.5">
                          <CardView card={{ hidden: true }} size="small" />
                          <span className="text-[9px] font-mono text-yellow-300/60">{lbl}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-center md:items-end gap-1 text-center md:text-right">
                  <div className="text-[10px] uppercase font-black tracking-widest text-yellow-300">
                    All Active Bets Pay Same Odds · {isAdvantage ? 'Pair of 10s Wins · J+ 1:1' : isRigged ? 'Q+ 1:1 · 9–J Push · 7s/8s Lose' : `J+ 1:1 · ${isUnfair ? '7–10 Push' : '6–10 Push'}`}
                  </div>
                  <div className="text-[10px] text-yellow-100/85 font-mono flex flex-wrap justify-center md:justify-end gap-x-2.5 gap-y-0.5">
                    <span>RF {isRigged ? '200:1' : isUnfair ? '300:1' : '500:1'}</span>
                    <span>SF {isRigged ? '80:1' : '100:1'}</span>
                    <span>4K {isRigged ? '35:1' : '40:1'}</span>
                    <span>FH {isRigged ? '8:1' : '10:1'}</span>
                    <span>FL {isRigged ? '5:1' : '6:1'}</span>
                    <span>ST 4:1</span>
                    <span>3K 3:1</span>
                    <span>2P {isRigged ? '3:2' : '2:1'}</span>
                  </div>
                </div>
              </div>

              {/* SHOWDOWN RESULT BANNER */}
              {msResultBanner && (
                <div className="p-2.5 rounded-2xl bg-gradient-to-r from-yellow-950 via-[#2a2606] to-yellow-950 border-2 border-yellow-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-yellow-300">🏆 {msResultBanner.text}</span>
                    {msResultBanner.handName && (
                      <span className="text-yellow-100 font-mono text-[11px]">{msResultBanner.handName}</span>
                    )}
                  </div>
                  <div className={`text-sm font-mono font-black ${msResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {msResultBanner.netProfit >= 0
                      ? `+${money(msResultBanner.netProfit)}`
                      : `-${money(Math.abs(msResultBanner.netProfit))}`}
                  </div>
                  {msResultBanner.notes?.length > 0 && (
                    <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-yellow-800/60 pt-1">
                      {msResultBanner.notes.map((note, i) => (
                        <span key={i}><span className="text-yellow-400">▪</span> {note}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MAIN TABLE WORKSPACE: LEFT BET SPOTS + RIGHT PLAYER CARDS & ACTIONS */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

                {/* LEFT COLUMN: ANTE, 3 CARD BONUS, AND 3RD/4TH/5TH STREET CIRCULAR BET SPOTS */}
                <div className="lg:col-span-5 bg-[#171402]/90 p-3 rounded-2xl border-2 border-yellow-700/60 shadow-2xl flex flex-col justify-between gap-3">
                  {/* TOP ROW: ANTE & 3 CARD BONUS CIRCLES */}
                  <div className="flex items-center justify-center gap-4 sm:gap-6">
                    {/* ANTE SPOT */}
                    <div
                      onClick={() => handleAddMsChip('ante', msSelectedChip)}
                      className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow relative shrink-0 ${
                        msBets.ante > 0
                          ? 'bg-yellow-500/20 border-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.35)]'
                          : 'bg-[#100d02] border-yellow-800/60 hover:border-yellow-400'
                      }`}
                    >
                      {msStage === 'betting' && !msDealing && msBets.ante > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearMsBet('ante');
                          }}
                          className="absolute top-1 right-2 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900"
                          title="Clear Ante"
                        >
                          <X size={9} />
                        </button>
                      )}
                      <span className="text-[10px] font-black text-yellow-300 tracking-wider uppercase">ANTE</span>
                      <input
                        type="text"
                        disabled={msStage !== 'betting' || msDealing}
                        value={msInputTexts.ante}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleMsInputChange('ante', e.target.value)}
                        onBlur={() => handleMsInputBlur('ante')}
                        placeholder="0"
                        className="w-14 sm:w-16 bg-black/50 border border-yellow-500/40 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-yellow-400 disabled:opacity-70"
                      />
                      <span className="text-[7.5px] text-yellow-200/70 font-mono">min {money(currentMsTier.minBet)}</span>
                    </div>

                    {/* 3 CARD BONUS SIDE BET */}
                    <div
                      onClick={() => handleAddMsChip('bonus3', msSelectedChip)}
                      className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow relative shrink-0 ${
                        msBets.bonus3 > 0
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.35)]'
                          : 'bg-[#100d02] border-emerald-700/60 hover:border-emerald-400'
                      }`}
                    >
                      {msStage === 'betting' && !msDealing && msBets.bonus3 > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearMsBet('bonus3');
                          }}
                          className="absolute top-1 right-2 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900"
                          title="Clear 3 Card Bonus"
                        >
                          <X size={9} />
                        </button>
                      )}
                      <span className="text-[8.5px] sm:text-[9px] font-black text-emerald-300 tracking-wider uppercase text-center leading-tight px-1">
                        3 CARD BONUS
                      </span>
                      <input
                        type="text"
                        disabled={msStage !== 'betting' || msDealing}
                        value={msInputTexts.bonus3}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleMsInputChange('bonus3', e.target.value)}
                        onBlur={() => handleMsInputBlur('bonus3')}
                        placeholder="0"
                        className="w-14 sm:w-16 bg-black/50 border border-emerald-500/40 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-emerald-400 disabled:opacity-70"
                      />
                      <span className="text-[7.5px] text-emerald-200/70 font-mono">{isRigged ? '35:1' : '50:1'}</span>
                    </div>
                  </div>

                  {/* BOTTOM ROW: 3RD / 4TH / 5TH STREET CIRCULAR BET SPOTS */}
                  <div className="flex items-center justify-center gap-3 sm:gap-4">
                    {[
                      { key: 'street3', label: '3rd St', stageKey: 'street3' },
                      { key: 'street4', label: '4th St', stageKey: 'street4' },
                      { key: 'street5', label: '5th St', stageKey: 'street5' },
                    ].map((spot) => {
                      const amt = msBets[spot.key] || 0;
                      const isCurrentStreet = msStage === spot.stageKey;
                      return (
                        <div
                          key={spot.key}
                          className={`w-18 h-18 sm:w-20 sm:h-20 rounded-full border-2 flex flex-col items-center justify-center shadow transition-all shrink-0 ${
                            amt > 0
                              ? 'bg-yellow-400/20 border-yellow-400 shadow-[0_0_12px_rgba(250,204,21,0.3)]'
                              : isCurrentStreet
                              ? 'bg-cyan-500/15 border-cyan-400 animate-pulse'
                              : 'bg-[#0d0b02] border-yellow-900/70'
                          }`}
                        >
                          <span className="text-[9px] sm:text-[10px] font-black text-yellow-200 uppercase tracking-wide">{spot.label}</span>
                          <span className="text-xs sm:text-sm font-mono font-black text-yellow-300">
                            {money(amt)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT COLUMN: PLAYER HOLE CARDS + STREET ACTIONS / CHIPS */}
                <div className="lg:col-span-7 bg-[#171402]/90 p-3 rounded-2xl border border-yellow-700/60 shadow-2xl flex flex-col justify-between gap-2.5">

                  {/* PLAYER HOLE CARDS + SHOW CARDS BUTTON */}
                  <div className="flex items-center justify-between gap-3 bg-[#0f0d02] p-2.5 rounded-xl border border-yellow-800/60">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] uppercase tracking-widest text-yellow-300 font-black">
                        {isMultiplayer && currentMpBettor ? `${currentMpBettor.name}'s Hole Cards` : 'Your Hole Cards'}
                      </span>
                      {liveEval ? (
                        <span className={`text-xs font-bold font-mono ${liveEval.win ? 'text-emerald-400' : liveEval.push ? 'text-yellow-300' : 'text-rose-400'}`}>
                          {liveEval.handName} · {liveEval.outcomeLabel}
                        </span>
                      ) : msCardsRevealed && msPlayerCards.length === 2 ? (
                        <span className="text-[11px] font-mono text-yellow-200/80">
                          {msStage === 'street3'
                            ? '3rd Street: Bet 1x, 2x, 3x or Fold'
                            : msStage === 'street4'
                            ? '4th Street: Bet 1x, 2x, 3x or Fold'
                            : msStage === 'street5'
                            ? '5th Street: Bet 1x, 2x, 3x or Fold'
                            : ''}
                        </span>
                      ) : null}
                      {isMultiplayer && !msCardsRevealed && ['street3', 'street4', 'street5'].includes(msStage) && (
                        <button
                          type="button"
                          onClick={handleShowMsCards}
                          disabled={msDealing}
                          className="px-3 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 text-black font-black text-xs shadow cursor-pointer transition-transform active:scale-95 w-fit"
                        >
                          Show Cards
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {msPlayerCards.length > 0 ? (
                        msPlayerCards.map((c, i) => <CardView key={`ms-p-${i}`} card={c} size="small" />)
                      ) : (
                        <>
                          <CardView key="ms-pb-1" card={{ hidden: true }} size="small" />
                          <CardView key="ms-pb-2" card={{ hidden: true }} size="small" />
                        </>
                      )}
                    </div>
                  </div>

                  {/* STREET DECISION BUTTONS */}
                  {!msDealing && (!isMultiplayer || msCardsRevealed) && ['street3', 'street4', 'street5'].includes(msStage) && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={handleMsFold}
                        className="py-2.5 px-2 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Fold <Key>F</Key>
                      </button>
                      {[1, 2, 3].map((mult) => {
                        const cost = mult === 1 ? street1xCost : mult === 2 ? street2xCost : street3xCost;
                        const cantAfford = totalMsInvested + cost > bankroll;
                        return (
                          <button
                            key={mult}
                            type="button"
                            onClick={() => handleMsStreetBet(mult)}
                            disabled={cantAfford}
                            className={`py-2.5 px-2 rounded-xl font-black text-xs shadow transition-all flex flex-col items-center justify-center leading-tight ${
                              cantAfford
                                ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                                : mult === 3
                                ? 'bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 hover:brightness-110 border border-yellow-300/60 text-slate-950 cursor-pointer active:scale-95'
                                : mult === 2
                                ? 'bg-gradient-to-r from-emerald-400 to-teal-400 hover:brightness-110 border border-emerald-300/60 text-slate-950 cursor-pointer active:scale-95'
                                : 'bg-gradient-to-r from-cyan-400 to-sky-400 hover:brightness-110 border border-cyan-300/60 text-slate-950 cursor-pointer active:scale-95'
                            }`}
                          >
                            <span>Bet {mult}x [{mult}]</span>
                            {msBets.ante > 0 && <span className="text-[10px] font-mono">{money(cost)}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* BOTTOM CONTROLS: CHIPS + DEAL OR SHOWDOWN NEXT HAND */}
                  {msStage === 'betting' ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f0d02] p-2.5 rounded-xl border border-yellow-800/80">
                      <div className="flex items-center gap-1 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setMsSelectedChip('clear')}
                          className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            msSelectedChip === 'clear'
                              ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                              : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                          }`}
                        >
                          ✕ Clear
                        </button>

                        <button
                          type="button"
                          onClick={() => setMsSelectedChip('max')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                            msSelectedChip === 'max'
                              ? 'bg-yellow-400 text-black shadow ring-2 ring-yellow-300'
                              : 'bg-yellow-950 text-yellow-200 border border-yellow-600/60 hover:bg-yellow-900'
                          }`}
                        >
                          MAX
                        </button>

                        {currentMsTier.chips.map((chipVal) => (
                          <button
                            key={chipVal}
                            type="button"
                            onClick={() => setMsSelectedChip(chipVal)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                              msSelectedChip === chipVal
                                ? 'bg-yellow-400 text-black shadow ring-2 ring-yellow-300'
                                : 'bg-[#2a1d07] text-yellow-200 border border-yellow-700 hover:bg-[#3c2a0a]'
                            }`}
                          >
                            {money(chipVal)}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={handleClearAllMsBets}
                          disabled={msDealing || (msBets.ante <= 0 && msBets.bonus3 <= 0)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                        >
                          Clear All
                        </button>
                        <button
                          type="button"
                          onClick={handleRebetMs}
                          disabled={
                            msDealing ||
                            ((isMultiplayer && currentMpBettor
                              ? (msLastBetsByPlayer[currentMpBettor.id]?.ante || 0)
                              : (msLastBets.ante || 0)) <= 0)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-yellow-900 hover:bg-yellow-800 disabled:opacity-40 text-yellow-200 text-[11px] font-bold cursor-pointer"
                        >
                          Same Bet <Key>S</Key>
                        </button>
                        <button
                          type="button"
                          onClick={handleDealMs}
                          disabled={msDealing || msBets.ante <= 0}
                          className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                            msDealing || msBets.ante <= 0
                              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                              : 'bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 hover:brightness-110 text-slate-950 active:scale-95'
                          }`}
                        >
                          <Play size={14} />
                          <span>{msDealing ? 'Dealing...' : <>Deal Hand<Key>Enter</Key></>}</span>
                        </button>
                      </div>
                    </div>
                  ) : msStage === 'showdown' ? (
                    <div className="flex items-center justify-between gap-2 bg-[#0f0d02] p-2.5 rounded-xl border border-yellow-800/80">
                      <span className="text-xs font-mono font-black text-yellow-300">
                        Total Wagered: {money(totalMsInvested)}
                      </span>
                      {isMultiplayer ? (
                        <button
                          type="button"
                          onClick={() => setMpStage('results')}
                          className="px-5 py-2 rounded-xl bg-gradient-to-r from-yellow-400 to-yellow-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          View Leaderboard →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleNextMsHand}
                          className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          Next Hand <Key>Enter</Key> →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-[#0f0d02] px-3 py-2 rounded-xl border border-yellow-800/80 text-xs font-mono text-yellow-200">
                      <span>
                        {msDealing
                          ? 'Revealing cards...'
                          : isMultiplayer && !msCardsRevealed
                          ? `Pass device to ${currentMpBettor?.name || 'next player'} and click Show Cards`
                          : 'Choose Bet 1x, 2x, 3x or Fold'}
                      </span>
                      <span className="font-black text-yellow-300">
                        Total In: {money(totalMsInvested)}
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
