import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { evaluate7CardPokerHand } from '@/lib/casino/poker';
import { Play } from 'lucide-react';

export default function UltimateTexasHoldemGame({ ctx }) {
  const { bankroll, currentMpBettor, currentUthTier, handleAddUthChip, handleClearAllUthBets, handleDealUth, handleNextUthHand, handleRebetUth, handleShowUthCards, handleUthFlopCheck, handleUthFlopPlay, handleUthInputBlur, handleUthInputChange, handleUthPreflopCheck, handleUthPreflopPlay, handleUthRiverFold, handleUthRiverPlay, isAdvantage, isMultiplayer, money, setMpStage, setUthSelectedChip, uthBets, uthCardsRevealed, uthCommunityCards, uthDealerCards, uthDealerHandEval, uthDealerQualifies, uthDealing, uthError, uthInputTexts, uthLastBets, uthLastBetsByPlayer, uthPlayerCards, uthResultBanner, uthSelectedChip, uthStage } = ctx;

  return (
        /* ============================================================== */
        /* GAME VIEW 5: ULTIMATE TEXAS HOLD 'EM FELT LAYOUT               */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-3xl bg-gradient-to-b from-[#140b2b] via-[#0e0720] to-[#080314] border-8 border-[#3b1c66] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-3 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">

          {/* ERROR BANNER */}
          {uthError && (
            <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
              ⚠️ {uthError}
            </div>
          )}

          {/* COMPACT TOP ROW: DEALER HOLE CARDS + COMMUNITY BOARD SIDE BY SIDE */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 bg-[#120726]/70 border border-purple-800/50 rounded-2xl p-2.5 z-10">
            {/* DEALER CARDS */}
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-widest text-purple-300 font-black">Dealer</span>
                {uthDealerHandEval && (
                  <span className="text-[11px] font-bold text-amber-300 font-mono">
                    ({uthDealerHandEval.name}){!uthDealerQualifies ? ' · No Qualify' : ''}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {uthDealerCards.length > 0 ? (
                  uthDealerCards.map((c, i) => (
                    <CardView
                      key={`d-card-${i}`}
                      card={c}
                      size="small"
                      highlight={uthStage === 'showdown' && !!uthDealerHandEval?.bestCardIds?.includes(c.id)}
                    />
                  ))
                ) : (
                  <>
                    <CardView key="d-back-1" card={{ hidden: true }} size="small" />
                    <CardView key="d-back-2" card={{ hidden: true }} size="small" />
                  </>
                )}
              </div>
            </div>

            <div className="hidden md:block w-px h-16 bg-purple-800/60" />

            {/* COMMUNITY CARDS */}
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[10px] uppercase font-black tracking-widest text-amber-400">Board</span>
              <div className="flex items-center justify-center gap-2">
                {Array.from({ length: 5 }).map((_, idx) => {
                  const card = uthCommunityCards[idx];
                  return card ? (
                    <CardView
                      key={`comm-${idx}`}
                      card={card}
                      size="small"
                      highlight={uthStage === 'showdown' && !!uthDealerHandEval?.bestCardIds?.includes(card.id)}
                    />
                  ) : (
                    <div key={idx} className="w-11 h-16 rounded-xl border-2 border-dashed border-purple-800/80 bg-[#0d041c] flex items-center justify-center text-purple-500 font-black text-[9px]">
                      {idx < 3 ? 'FLOP' : idx === 3 ? 'TURN' : 'RIVER'}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* COMPACT SHOWDOWN RESULT BANNER */}
          {uthResultBanner && (
            <div className="p-2.5 rounded-2xl bg-gradient-to-r from-purple-950 via-[#1b0a33] to-purple-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-amber-300">🏆 {uthResultBanner.text}</span>
                <span className="text-purple-200 font-mono text-[11px]">{uthResultBanner.qualifyNote}</span>
              </div>
              <div className={`text-sm font-mono font-black ${uthResultBanner.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {uthResultBanner.totalNet >= 0 ? `+${money(uthResultBanner.totalNet)}` : `-${money(Math.abs(uthResultBanner.totalNet))}`}
              </div>
              {uthResultBanner.notes?.length > 0 && (
                <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-purple-800/60 pt-1">
                  {uthResultBanner.notes.map((note, i) => (
                    <span key={i}><span className="text-amber-400">▪</span> {note}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MAIN COMPACT 2-COLUMN WORKSPACE: NARROW LEFT BETTING LAYOUT + RIGHT PLAYER CARDS & ACTIONS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

            {/* LEFT COLUMN: NARROW BETTING LAYOUT (TRIPS TOP, ANTE/BLIND MID, PLAY BOTTOM) */}
            <div className="lg:col-span-5 bg-[#160933] p-3 rounded-2xl border-2 border-purple-600/60 shadow-2xl flex flex-col justify-center gap-2.5">
              {/* TRIPS (TOP) */}
              <div
                onClick={() => handleAddUthChip('trips', uthSelectedChip)}
                className={`w-48 mx-auto py-2 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow ${
                  uthBets.trips > 0
                    ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                    : 'bg-[#0f0521] border-purple-700/60 hover:border-purple-400'
                }`}
              >
                <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">TRIPS</span>
                <input
                  type="text"
                  disabled={uthStage !== 'betting' || uthDealing}
                  value={uthInputTexts.trips}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => handleUthInputChange('trips', e.target.value)}
                  onBlur={() => handleUthInputBlur('trips')}
                  placeholder="0"
                  className="w-28 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                />
              </div>

              {/* MIDDLE: ANTE (LEFT) & BLIND (RIGHT) */}
              <div className="grid grid-cols-2 gap-2.5">
                <div
                  onClick={() => handleAddUthChip('ante', uthSelectedChip)}
                  className={`py-2.5 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow ${
                    uthBets.ante > 0
                      ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]'
                      : 'bg-[#0f0521] border-purple-700/60 hover:border-purple-400'
                  }`}
                >
                  <span className="text-[11px] font-black text-cyan-300 tracking-wider uppercase">ANTE</span>
                  <input
                    type="text"
                    disabled={uthStage !== 'betting' || uthDealing}
                    value={uthInputTexts.ante}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleUthInputChange('ante', e.target.value)}
                    onBlur={() => handleUthInputBlur('ante')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-cyan-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-cyan-300 disabled:opacity-70"
                  />
                </div>

                <div
                  onClick={() => handleAddUthChip('blind', uthSelectedChip)}
                  className={`py-2.5 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow ${
                    uthBets.blind > 0
                      ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.35)]'
                      : 'bg-[#0f0521] border-purple-700/60 hover:border-purple-400'
                  }`}
                >
                  <span className="text-[11px] font-black text-emerald-300 tracking-wider uppercase">BLIND</span>
                  <input
                    type="text"
                    disabled={uthStage !== 'betting' || uthDealing}
                    value={uthInputTexts.blind}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleUthInputChange('blind', e.target.value)}
                    onBlur={() => handleUthInputBlur('blind')}
                    placeholder="0"
                    className="w-24 bg-black/50 border border-emerald-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-emerald-300 disabled:opacity-70"
                  />
                </div>
              </div>

              {/* PLAY (BOTTOM) */}
              <div
                className={`w-48 mx-auto py-2 px-3 rounded-xl border-2 flex flex-col items-center justify-center shadow ${
                  uthBets.play > 0
                    ? 'bg-amber-400/20 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                    : 'bg-[#0d041c] border-purple-900/80'
                }`}
              >
                <span className="text-[11px] font-black text-amber-300 tracking-wider uppercase">PLAY</span>
                <span className="text-base font-mono font-black text-amber-300">
                  {money((uthBets.play || 0))}
                </span>
              </div>
            </div>

            {/* RIGHT COLUMN: PLAYER HOLE CARDS + FOLD/CHECK/1X/2X/3X/4X + BETTING CHIPS */}
            <div className="lg:col-span-7 bg-[#120726]/90 p-3 rounded-2xl border border-purple-700/60 shadow-2xl flex flex-col justify-between gap-2.5">

              {/* PLAYER HOLE CARDS + SHOW CARDS BUTTON */}
              <div className="flex items-center justify-between gap-3 bg-[#0c041a] p-2.5 rounded-xl border border-purple-800/60">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-purple-300 font-black">
                    {isMultiplayer && currentMpBettor ? `${currentMpBettor.name}'s Cards` : 'Player Cards'}
                  </span>
                  {uthCardsRevealed && uthPlayerCards.length > 0 && uthCommunityCards.length >= 3 && (
                    <span className="text-xs font-bold text-emerald-400 font-mono">
                      {evaluate7CardPokerHand([...uthPlayerCards, ...uthCommunityCards]).name}
                    </span>
                  )}
                  {isMultiplayer && !uthCardsRevealed && (uthStage === 'preflop' || uthStage === 'flop' || uthStage === 'river') && (
                    <button
                      type="button"
                      onClick={handleShowUthCards}
                      disabled={uthDealing}
                      className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Show Cards
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {uthPlayerCards.length > 0 ? (
                    uthPlayerCards.map((c, i) => <CardView key={`p-card-${i}`} card={c} size="small" />)
                  ) : (
                    <>
                      <CardView key="p-back-1" card={{ hidden: true }} size="small" />
                      <CardView key="p-back-2" card={{ hidden: true }} size="small" />
                    </>
                  )}
                </div>
              </div>

              {/* STREET-SPECIFIC AVAILABLE ACTIONS ONLY */}
              {!uthDealing && (!isMultiplayer || uthCardsRevealed) && (uthStage === 'preflop' || uthStage === 'flop' || uthStage === 'river') && (
                <div className={`grid gap-2 ${uthStage === 'preflop' || (isAdvantage && uthStage === 'flop') ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {uthStage === 'preflop' && (
                    <>
                      <button
                        type="button"
                        onClick={handleUthPreflopCheck}
                        className="py-2.5 px-2 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Check <Key>C</Key>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUthPreflopPlay(3)}
                        disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 3 > bankroll}
                        className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-cyan-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                      >
                        <span>3x</span>
                        {uthBets.ante > 0 && <span className="text-[10px] font-mono">{money((uthBets.ante * 3))}</span>}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUthPreflopPlay(4)}
                        disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 4 > bankroll}
                        className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                      >
                        <span>4x <Key>B</Key></span>
                        {uthBets.ante > 0 && <span className="text-[10px] font-mono">{money((uthBets.ante * 4))}</span>}
                      </button>
                    </>
                  )}

                  {uthStage === 'flop' && (
                    <>
                      <button
                        type="button"
                        onClick={handleUthFlopCheck}
                        className="py-2.5 px-2 rounded-xl bg-slate-700 hover:bg-slate-600 border border-slate-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Check <Key>C</Key>
                      </button>
                      {isAdvantage ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUthFlopPlay(2)}
                            disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 2 > bankroll}
                            className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                          >
                            <span>2x</span>
                            {uthBets.ante > 0 && <span className="text-[10px] font-mono">{money((uthBets.ante * 2))}</span>}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUthFlopPlay(3)}
                            disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 3 > bankroll}
                            className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                          >
                            <span>3x <Key>B</Key></span>
                            {uthBets.ante > 0 && <span className="text-[10px] font-mono">{money((uthBets.ante * 3))}</span>}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUthFlopPlay(2)}
                          disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 2 > bankroll}
                          className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                        >
                          <span>2x <Key>B</Key></span>
                          {uthBets.ante > 0 && <span className="text-[10px] font-mono">{money((uthBets.ante * 2))}</span>}
                        </button>
                      )}
                    </>
                  )}

                  {uthStage === 'river' && (
                    <>
                      <button
                        type="button"
                        onClick={handleUthRiverFold}
                        className="py-2.5 px-2 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                      >
                        Fold <Key>F</Key>
                      </button>
                      <button
                        type="button"
                        onClick={handleUthRiverPlay}
                        disabled={uthBets.ante + uthBets.blind + uthBets.trips + uthBets.ante * 1 > bankroll}
                        className="py-2.5 px-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
                      >
                        <span>1x <Key>B</Key></span>
                        {uthBets.ante > 0 && <span className="text-[10px] font-mono">{money((uthBets.ante * 1))}</span>}
                      </button>
                    </>
                  )}
                </div>
              )}

              {/* BOTTOM RIGHT CONTROLS: BETTING CHIPS + DEAL HAND OR SHOWDOWN NEXT HAND */}
              {uthStage === 'betting' ? (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b0416] p-2.5 rounded-xl border border-purple-800/80">
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setUthSelectedChip('clear')}
                      className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        uthSelectedChip === 'clear'
                          ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                          : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                      }`}
                    >
                      ✕ Clear
                    </button>

                    <button
                      type="button"
                      onClick={() => setUthSelectedChip('max')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                        uthSelectedChip === 'max'
                          ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                          : 'bg-rose-900/80 text-rose-100 border border-rose-500/60 hover:bg-rose-800'
                      }`}
                    >
                      MAX
                    </button>

                    {currentUthTier.chips.map((chipVal) => (
                      <button
                        key={chipVal}
                        type="button"
                        onClick={() => setUthSelectedChip(chipVal)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                          uthSelectedChip === chipVal
                            ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                            : 'bg-[#211042] text-purple-200 border border-purple-700 hover:bg-[#2e175b]'
                        }`}
                      >
                        {money(chipVal)}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={handleClearAllUthBets}
                      disabled={uthDealing || (uthBets.ante <= 0 && uthBets.trips <= 0)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                    >
                      Clear All
                    </button>
                    <button
                      type="button"
                      onClick={handleRebetUth}
                      disabled={
                        uthDealing ||
                        ((isMultiplayer && currentMpBettor
                          ? (uthLastBetsByPlayer[currentMpBettor.id]?.ante || 0)
                          : (uthLastBets.ante || 0)) <= 0)
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-purple-900 hover:bg-purple-800 disabled:opacity-40 text-purple-200 text-[11px] font-bold cursor-pointer"
                    >
                      Same Bet <Key>S</Key>
                    </button>
                    <button
                      type="button"
                      onClick={handleDealUth}
                      disabled={uthDealing || uthBets.ante <= 0}
                      className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                        uthDealing || uthBets.ante <= 0
                          ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                          : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                      }`}
                    >
                      <Play size={14} />
                      <span>{uthDealing ? 'Dealing...' : 'Deal Hand'}</span>
                    </button>
                  </div>
                </div>
              ) : uthStage === 'showdown' ? (
                <div className="flex items-center justify-end gap-2 bg-[#0b0416] p-2.5 rounded-xl border border-purple-800/80">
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
                      onClick={handleNextUthHand}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                    >
                      Start Next Hand →
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-between bg-[#0b0416] px-3 py-2 rounded-xl border border-purple-800/80 text-xs font-mono text-purple-200">
                  <span>
                    {uthDealing
                      ? 'Dealing cards...'
                      : isMultiplayer && !uthCardsRevealed
                      ? `Pass device to ${currentMpBettor?.name || 'next player'} and click Show Cards`
                      : uthStage === 'preflop'
                      ? 'Choose Check, 3x, or 4x'
                      : uthStage === 'flop'
                      ? (isAdvantage ? 'Choose Check, 2x, or 3x' : 'Choose Check or 2x')
                      : 'Choose Fold or 1x'}
                  </span>
                  <span className="font-black text-amber-300">
                    Total In: {money(((uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0) + (uthBets.play || 0)))}
                  </span>
                </div>
              )}

            </div>
          </div>
        </div>
  );
}
