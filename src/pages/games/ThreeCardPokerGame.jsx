import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { evaluate3CardPokerHand, isDealerQualifies3CP } from '@/lib/casino/poker';
import { Play, X } from 'lucide-react';

export default function ThreeCardPokerGame({ ctx }) {
  const { activeBettors, bankroll, currentMpBettor, currentTcpTier, handleAddTcpChip, handleClearAllTcpBets, handleClearTcpBet, handleDealTcp, handleNextTcpHand, handleRebetTcp, handleShowTcpCards, handleTcpFold, handleTcpInputBlur, handleTcpInputChange, handleTcpPassNext, handleTcpPlay, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCurrentBetIndex, setMpStage, setTcpSelectedChip, tcpBets, tcpCardsRevealed, tcpDealerCards, tcpDealing, tcpError, tcpInputTexts, tcpLastBets, tcpLastBetsByPlayer, tcpPlayerCards, tcpResultBanner, tcpSelectedChip, tcpStage } = ctx;

  return (
        /* ============================================================== */
        /* GAME VIEW 6: 3 CARD POKER FELT LAYOUT                          */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0a2d2d] via-[#072122] to-[#041415] border-4 sm:border-8 border-[#134e4e] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

          {/* ERROR BANNER */}
          {tcpError && (
            <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
              ⚠️ {tcpError}
            </div>
          )}

          {/* TOP ROW: DEALER HAND & QUICK RULE STRIP */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 bg-[#061c1d]/80 border border-teal-800/60 rounded-2xl p-2.5 sm:p-3 z-10">
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                <span className="text-[10px] uppercase tracking-widest text-teal-300 font-black">Dealer</span>
                {tcpStage === 'showdown' && tcpDealerCards.length === 3 && !tcpDealerCards[0]?.hidden && (() => {
                  const dEval = evaluate3CardPokerHand(tcpDealerCards);
                  const qualifies = isDealerQualifies3CP(dEval, isRigged);
                  return (
                    <span className="text-[11px] font-bold text-amber-300 font-mono">
                      ({dEval.name}){!qualifies ? ' · No Qualify' : ''}
                    </span>
                  );
                })()}
              </div>
              <div className="flex items-center gap-2">
                {tcpDealerCards.length > 0 ? (
                  tcpDealerCards.map((c, i) => (
                    <CardView key={`tcp-d-${i}`} card={c} size="small" />
                  ))
                ) : (
                  <>
                    <CardView key="tcp-db-1" card={{ hidden: true }} size="small" />
                    <CardView key="tcp-db-2" card={{ hidden: true }} size="small" />
                    <CardView key="tcp-db-3" card={{ hidden: true }} size="small" />
                  </>
                )}
              </div>
            </div>

            <div className="hidden md:block w-px h-16 bg-teal-800/60" />

            <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
              <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
                {isAdvantage ? 'Queen-High Qualifies · One Dealer Card Exposed' : isRigged ? 'King-High Qualifies' : 'Queen-High Qualifies'} · Ante Bonus Always Live With Play
              </div>
              <div className="text-[11px] text-teal-200/90 font-mono flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-0.5">
                <span>Ante Bonus: SF 5:1 · Trips 4:1 · Str 1:1</span>
                <span>Pair Plus: up to {isRigged ? '30:1' : isUnfair ? '40:1' : '50:1'}</span>
                <span>6-Card: up to {isRigged ? '500:1' : '1,000:1'}</span>
              </div>
            </div>
          </div>

          {/* SHOWDOWN RESULT BANNER */}
          {tcpResultBanner && (
            <div className="p-2.5 rounded-2xl bg-gradient-to-r from-teal-950 via-[#082c2c] to-teal-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-amber-300">🏆 {tcpResultBanner.text}</span>
                <span className="text-teal-200 font-mono text-[11px]">{tcpResultBanner.qualifyNote}</span>
              </div>
              <div className={`text-sm font-mono font-black ${tcpResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {tcpResultBanner.netProfit >= 0 ? `+${money(tcpResultBanner.netProfit)}` : `-${money(Math.abs(tcpResultBanner.netProfit))}`}
              </div>
              {tcpResultBanner.notes?.length > 0 && (
                <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-teal-800/60 pt-1">
                  {tcpResultBanner.notes.map((note, i) => (
                    <span key={i}><span className="text-amber-400">▪</span> {note}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MAIN WORKSPACE: LEFT BETTING LAYOUT + RIGHT PLAYER CARDS & ACTIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

            {/* LEFT COLUMN: PAIR PLUS, 6-CARD BONUS, ANTE, PLAY */}
            <div className="lg:col-span-5 bg-[#082425] p-3 rounded-2xl border-2 border-teal-600/60 shadow-2xl flex flex-col justify-center gap-2.5">
              {/* TOP ROW: SIDE BETS (PAIR PLUS + 6-CARD BONUS) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  onClick={() => handleAddTcpChip('pairPlus', tcpSelectedChip)}
                  className={`py-2 px-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                    tcpBets.pairPlus > 0
                      ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                      : 'bg-[#041819] border-teal-700/60 hover:border-teal-400'
                  }`}
                >
                  {tcpStage === 'betting' && !tcpDealing && tcpBets.pairPlus > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearTcpBet('pairPlus');
                      }}
                      className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                      title="Clear Pair Plus"
                    >
                      <X size={11} />
                    </button>
                  )}
                  <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">PAIR PLUS</span>
                  <input
                    type="text"
                    disabled={tcpStage !== 'betting' || tcpDealing}
                    value={tcpInputTexts.pairPlus}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleTcpInputChange('pairPlus', e.target.value)}
                    onBlur={() => handleTcpInputBlur('pairPlus')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                  />
                </div>

                <div
                  onClick={() => handleAddTcpChip('sixCard', tcpSelectedChip)}
                  className={`py-2 px-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                    tcpBets.sixCard > 0
                      ? 'bg-purple-500/20 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                      : 'bg-[#041819] border-teal-700/60 hover:border-teal-400'
                  }`}
                >
                  {tcpStage === 'betting' && !tcpDealing && tcpBets.sixCard > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearTcpBet('sixCard');
                      }}
                      className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                      title="Clear 6-Card Bonus"
                    >
                      <X size={11} />
                    </button>
                  )}
                  <span className="text-[11px] font-black text-purple-300 tracking-wider uppercase">6-CARD BONUS</span>
                  <input
                    type="text"
                    disabled={tcpStage !== 'betting' || tcpDealing}
                    value={tcpInputTexts.sixCard}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleTcpInputChange('sixCard', e.target.value)}
                    onBlur={() => handleTcpInputBlur('sixCard')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-purple-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-purple-400 disabled:opacity-70"
                  />
                </div>
              </div>

              {/* BOTTOM ROW: ANTE & PLAY */}
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  onClick={() => handleAddTcpChip('ante', tcpSelectedChip)}
                  className={`py-2.5 px-2.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                    tcpBets.ante > 0
                      ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]'
                      : 'bg-[#041819] border-teal-700/60 hover:border-teal-400'
                  }`}
                >
                  {tcpStage === 'betting' && !tcpDealing && tcpBets.ante > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearTcpBet('ante');
                      }}
                      className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                      title="Clear Ante"
                    >
                      <X size={11} />
                    </button>
                  )}
                  <span className="text-[11px] font-black text-cyan-300 tracking-wider uppercase">ANTE</span>
                  <input
                    type="text"
                    disabled={tcpStage !== 'betting' || tcpDealing}
                    value={tcpInputTexts.ante}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleTcpInputChange('ante', e.target.value)}
                    onBlur={() => handleTcpInputBlur('ante')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-cyan-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-cyan-300 disabled:opacity-70"
                  />
                </div>

                <div
                  className={`py-2.5 px-2.5 rounded-xl border-2 flex flex-col items-center justify-center shadow ${
                    tcpBets.play > 0
                      ? 'bg-amber-400/20 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                      : 'bg-[#031314] border-teal-900/80'
                  }`}
                >
                  <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">PLAY</span>
                  <span className="text-base font-mono font-black text-amber-300">
                    {money((tcpBets.play || 0))}
                  </span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: PLAYER 3 CARDS + PLAY/FOLD + CHIP CONTROLS */}
            <div className="lg:col-span-7 bg-[#061c1d]/90 p-3 rounded-2xl border border-teal-700/60 shadow-2xl flex flex-col justify-between gap-2.5">

              {/* PLAYER CARDS + SHOW CARDS */}
              <div className="flex items-center justify-between gap-3 bg-[#041415] p-2.5 rounded-xl border border-teal-800/60">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-teal-300 font-black">
                    {isMultiplayer && currentMpBettor ? `${currentMpBettor.name}'s Cards` : 'Player Cards'}
                  </span>
                  {tcpCardsRevealed && tcpPlayerCards.length === 3 && !tcpPlayerCards[0]?.hidden && (
                    <span className="text-xs font-bold text-emerald-400 font-mono">
                      {evaluate3CardPokerHand(tcpPlayerCards).name}
                    </span>
                  )}
                  {isMultiplayer && !tcpCardsRevealed && tcpStage === 'decision' && (
                    <button
                      type="button"
                      onClick={handleShowTcpCards}
                      disabled={tcpDealing}
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Show Cards
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  {tcpPlayerCards.length > 0 ? (
                    tcpPlayerCards.map((c, i) => <CardView key={`tcp-p-${i}`} card={c} size="small" />)
                  ) : (
                    <>
                      <CardView key="tcp-pb-1" card={{ hidden: true }} size="small" />
                      <CardView key="tcp-pb-2" card={{ hidden: true }} size="small" />
                      <CardView key="tcp-pb-3" card={{ hidden: true }} size="small" />
                    </>
                  )}
                </div>
              </div>

              {/* DECISION BUTTONS */}
              {!tcpDealing && tcpStage === 'decision' && (!isMultiplayer || tcpCardsRevealed) && (
                tcpBets.ante > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleTcpFold}
                      className="py-2.5 px-3 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                    >
                      Fold (Forfeit Ante) <Key>F</Key>
                    </button>
                    <button
                      type="button"
                      onClick={handleTcpPlay}
                      disabled={(tcpBets.ante || 0) * 2 + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) > bankroll}
                      className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                    >
                      <span>Play <Key>P</Key></span>
                      <span className="text-[10px] font-mono">{money(tcpBets.ante)}</span>
                    </button>
                  </div>
                ) : isMultiplayer ? (
                  <button
                    type="button"
                    onClick={handleTcpPassNext}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-teal-400 to-emerald-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                  >
                    {mpCurrentBetIndex < activeBettors.length - 1
                      ? `Side Bets Locked · Pass to ${activeBettors[mpCurrentBetIndex + 1]?.name} →`
                      : 'Reveal Dealer Hand →'}
                  </button>
                ) : null
              )}

              {/* BOTTOM CONTROLS */}
              {tcpStage === 'betting' ? (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#041415] p-2.5 rounded-xl border border-teal-800/80">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setTcpSelectedChip('clear')}
                      className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        tcpSelectedChip === 'clear'
                          ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                          : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                      }`}
                    >
                      ✕ Clear
                    </button>

                    <button
                      type="button"
                      onClick={() => setTcpSelectedChip('max')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        tcpSelectedChip === 'max'
                          ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                          : 'bg-rose-900/80 text-rose-100 border border-rose-500/60 hover:bg-rose-800'
                      }`}
                    >
                      MAX
                    </button>

                    {currentTcpTier.chips.map((chipVal) => (
                      <button
                        key={chipVal}
                        type="button"
                        onClick={() => setTcpSelectedChip(chipVal)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                          tcpSelectedChip === chipVal
                            ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                            : 'bg-[#0d3335] text-teal-200 border border-teal-700 hover:bg-[#14474a]'
                        }`}
                      >
                        {money(chipVal)}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={handleClearAllTcpBets}
                      disabled={tcpDealing || ((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) <= 0)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                    >
                      Clear All
                    </button>
                    <button
                      type="button"
                      onClick={handleRebetTcp}
                      disabled={
                        tcpDealing ||
                        ((() => {
                          const prevB = isMultiplayer && currentMpBettor
                            ? (tcpLastBetsByPlayer[currentMpBettor.id] || {})
                            : tcpLastBets;
                          return (prevB.ante || 0) + (prevB.pairPlus || 0) + (prevB.sixCard || 0) <= 0;
                        })())
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-teal-900 hover:bg-teal-800 disabled:opacity-40 text-teal-200 text-[11px] font-bold cursor-pointer"
                    >
                      Same Bet <Key>S</Key>
                    </button>
                    <button
                      type="button"
                      onClick={handleDealTcp}
                      disabled={tcpDealing || ((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) <= 0)}
                      className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                        tcpDealing || ((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) <= 0)
                          ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                          : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                      }`}
                    >
                      <Play size={14} />
                      <span>{tcpDealing ? 'Dealing...' : 'Deal Hand'}</span>
                    </button>
                  </div>
                </div>
              ) : tcpStage === 'showdown' ? (
                <div className="flex items-center justify-end gap-2 bg-[#041415] p-2.5 rounded-xl border border-teal-800/80">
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
                      onClick={handleNextTcpHand}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Start Next Hand →
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between bg-[#041415] px-3 py-2 rounded-xl border border-teal-800/80 text-xs font-mono text-teal-200">
                  <span>
                    {tcpDealing
                      ? 'Dealing cards...'
                      : isMultiplayer && !tcpCardsRevealed
                      ? `Pass device to ${currentMpBettor?.name || 'next player'} and click Show Cards`
                      : tcpBets.ante > 0
                      ? <>Choose Play<Key>P</Key> or Fold<Key>F</Key></>
                      : 'Side bets active · Advance when ready'}
                  </span>
                  <span className="font-black text-amber-300">
                    Total In: {money(((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) + (tcpBets.play || 0)))}
                  </span>
                </div>
              )}

            </div>
          </div>
        </div>
  );
}
