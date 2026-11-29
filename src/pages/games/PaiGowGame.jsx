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

              {/* MAIN WORKSPACE: LEFT BETTING LAYOUT + RIGHT PLAYER HI/LO BOARD */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">

                {/* LEFT COLUMN: BETS, CHIPS & ROUND ACTIONS */}
                <div className="lg:col-span-5 bg-[#072419] p-3 rounded-2xl border-2 border-emerald-600/60 shadow-2xl flex flex-col justify-between gap-2.5">
                  <div className="space-y-2.5">
                    {/* SIDE BETS: ACE-HIGH & FORTUNE BONUS */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div
                        onClick={() => handleAddPgChip('aceHigh', pgSelectedChip)}
                        className={`py-2 px-2 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                          pgBets.aceHigh > 0
                            ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
                            : 'bg-[#041710] border-emerald-700/60 hover:border-amber-400'
                        }`}
                      >
                        {pgStage === 'betting' && !pgDealing && pgBets.aceHigh > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearPgBet('aceHigh');
                            }}
                            className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                            title="Clear Ace-High"
                          >
                            <X size={11} />
                          </button>
                        )}
                        <span className="text-[10px] font-black text-amber-300 tracking-wider uppercase">
                          ACE-HIGH
                        </span>
                        <input
                          type="text"
                          disabled={pgStage !== 'betting' || pgDealing}
                          value={pgInputTexts.aceHigh}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handlePgInputChange('aceHigh', e.target.value)}
                          onBlur={() => handlePgInputBlur('aceHigh')}
                          placeholder="0"
                          className="w-24 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                        />
                      </div>

                      <div
                        onClick={() => handleAddPgChip('fortune', pgSelectedChip)}
                        className={`py-2 px-2 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                          pgBets.fortune > 0
                            ? 'bg-purple-500/20 border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.35)]'
                            : 'bg-[#041710] border-emerald-700/60 hover:border-purple-400'
                        }`}
                      >
                        {pgStage === 'betting' && !pgDealing && pgBets.fortune > 0 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearPgBet('fortune');
                            }}
                            className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                            title="Clear Fortune Bonus"
                          >
                            <X size={11} />
                          </button>
                        )}
                        <span className="text-[10px] font-black text-purple-300 tracking-wider uppercase">
                          FORTUNE
                        </span>
                        <input
                          type="text"
                          disabled={pgStage !== 'betting' || pgDealing}
                          value={pgInputTexts.fortune}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handlePgInputChange('fortune', e.target.value)}
                          onBlur={() => handlePgInputBlur('fortune')}
                          placeholder="0"
                          className="w-24 bg-black/50 border border-purple-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-purple-400 disabled:opacity-70"
                        />
                      </div>
                    </div>

                    {/* MAIN BET */}
                    <div
                      onClick={() => handleAddPgChip('main', pgSelectedChip)}
                      className={`py-2.5 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                        pgBets.main > 0
                          ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.35)]'
                          : 'bg-[#041710] border-emerald-700/60 hover:border-emerald-400'
                      }`}
                    >
                      {pgStage === 'betting' && !pgDealing && pgBets.main > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClearPgBet('main');
                          }}
                          className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                          title="Clear Main Bet"
                        >
                          <X size={11} />
                        </button>
                      )}
                      <span className="text-[11px] font-black text-emerald-300 tracking-wider uppercase">
                        MAIN BET
                      </span>
                      <input
                        type="text"
                        disabled={pgStage !== 'betting' || pgDealing}
                        value={pgInputTexts.main}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handlePgInputChange('main', e.target.value)}
                        onBlur={() => handlePgInputBlur('main')}
                        placeholder="0"
                        className="w-28 bg-black/50 border border-emerald-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-emerald-400 disabled:opacity-70"
                      />
                    </div>

                  </div>

                  {/* CHIPS / DEAL CONTROLS */}
                  {pgStage === 'betting' ? (
                    <div className="space-y-2.5 bg-[#04150e] p-2.5 rounded-xl border border-emerald-800/70">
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

                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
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
                        </div>

                        <button
                          type="button"
                          onClick={handleDealPaiGow}
                          disabled={pgDealing || (pgBets.main || 0) <= 0}
                          className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ml-auto ${
                            pgDealing || (pgBets.main || 0) <= 0
                              ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                              : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                          }`}
                        >
                          <Play size={14} />
                          <span>{pgDealing ? 'Dealing...' : <>Deal<Key>Enter</Key></>}</span>
                        </button>
                      </div>
                    </div>
                  ) : pgStage === 'showdown' ? (
                    <div className="flex items-center justify-between gap-2 bg-[#04150e] p-2.5 rounded-xl border border-emerald-800/80">
                      <span className="text-xs font-mono font-black text-amber-300">
                        Total Wagered: {money(totalPgBet)}
                      </span>
                      {isMultiplayer ? (
                        <button
                          type="button"
                          onClick={() => setMpStage('results')}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          View Leaderboard →
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleNextPgHand}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
                        >
                          Start Next Hand <Key>Enter</Key> →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between bg-[#04150e] px-3 py-2 rounded-xl border border-emerald-800/80 text-xs font-mono text-emerald-200">
                      <span>
                        {pgDealing
                          ? 'Dealing...'
                          : isMultiplayer && !pgCardsRevealed
                          ? `Pass to ${currentMpBettor?.name || 'player'} & Show Cards`
                          : pgDealerAutoPush
                          ? `${pgDealerCards.length === 7 && evaluatePaiGow7CardBest5(pgDealerCards).tie[0] === 12 ? 'Dealer Queen-High' : pgDealerCards.length === 7 && evaluatePaiGow7CardBest5(pgDealerCards).tie[0] === 13 ? 'Dealer King-High' : 'Dealer Ace-High'} · Auto Push`
                          : 'Tap 2 cards (or 1–7) to move to Lo'}
                      </span>
                      <span className="font-black text-amber-300">
                        In: {money(totalPgBet)}
                      </span>
                    </div>
                  )}
                </div>

                {/* RIGHT COLUMN: PLAYER LO (FRONT 2) & PLAYER HI (BACK 5 IN BLACK BACKDROP) */}
                <div className="lg:col-span-7 bg-[#061f16]/90 p-3 rounded-2xl border-2 border-emerald-600/60 shadow-2xl flex flex-col justify-between gap-3">
                  {pgPlayerCards.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-8 text-center gap-3">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {Array.from({ length: 7 }).map((_, i) => (
                          <CardView key={`pg-pb-${i}`} card={{ hidden: true }} size="small" />
                        ))}
                      </div>
                      <p className="text-xs text-emerald-300/80 font-mono">
                        Place your Main Bet (and optional Ace-High / Fortune Bonus) to deal 7 cards.
                      </p>
                    </div>
                  ) : isMultiplayer && !pgCardsRevealed && pgStage === 'setting' ? (
                    <div className="flex-1 flex flex-col items-center justify-center py-8 text-center gap-3">
                      <div className="text-xs font-black uppercase tracking-widest text-amber-300">
                        {currentMpBettor?.name}'s Hand (Hidden)
                      </div>
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {Array.from({ length: 7 }).map((_, i) => (
                          <CardView key={`pg-mp-h-${i}`} card={{ hidden: true }} size="small" />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleShowPgCards}
                        className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow-lg cursor-pointer transition-transform active:scale-95"
                      >
                        Show {currentMpBettor?.name}'s Cards
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* TOP: PLAYER LO HAND (FRONT · 2 CARDS) */}
                      <div className="bg-[#082b1e] border border-emerald-600/60 rounded-2xl p-2.5 sm:p-3 flex flex-col items-center gap-2">
                        <div className="w-full flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] uppercase tracking-wider font-black text-emerald-300">
                            Lo Hand (Front · 2 Cards)
                          </span>
                          <span className="text-[11px] font-mono font-bold text-amber-300">
                            {playerLoEval ? playerLoEval.name : `${playerLoItems.length} / 2 Selected`}
                          </span>
                        </div>

                        <div className="flex items-center justify-center gap-2 sm:gap-3 min-h-[76px] sm:min-h-[92px]">
                          {playerLoItems.map(({ card, idx }) => (
                            <button
                              key={card.id || `pg-lo-${idx}`}
                              type="button"
                              disabled={pgStage !== 'setting' || pgDealing || pgDealerAutoPush}
                              onClick={() => handleTogglePgCard(idx)}
                              className="relative group cursor-pointer disabled:cursor-default transition-transform hover:-translate-y-0.5 active:scale-95"
                              title={pgStage === 'setting' ? 'Move back to Hi' : undefined}
                            >
                              <CardView card={card} highlight={pgStage === 'setting'} />
                              {pgStage === 'setting' && !pgDealerAutoPush && (
                                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-black font-black text-[9px] flex items-center justify-center shadow">
                                  {idx + 1}
                                </span>
                              )}
                            </button>
                          ))}
                          {Array.from({ length: Math.max(0, 2 - playerLoItems.length) }).map((_, slotIdx) => (
                            <div
                              key={`pg-lo-empty-${slotIdx}`}
                              className="w-12 sm:w-16 h-[70px] sm:h-22 rounded-xl border-2 border-dashed border-emerald-500/40 bg-black/25 flex items-center justify-center text-[10px] font-mono text-emerald-400/60"
                            >
                              LO
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* FOUL WARNING */}
                      {pgStage === 'setting' && isSplitFoul && (
                        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-black shadow">
                          ⚠️ FOUL: Your Lo hand beats your Hi hand! Main bet will lose unless fixed.
                        </div>
                      )}

                      {/* BOTTOM: PLAYER HI HAND (BACK · 5 CARDS ON BLACK BACKDROP) */}
                      <div className="bg-black/85 border-2 border-amber-500/55 rounded-2xl p-2.5 sm:p-3.5 flex flex-col items-center gap-2 shadow-inner">
                        <div className="w-full flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] uppercase tracking-wider font-black text-amber-300">
                            Hi Hand (Back · 5 Cards)
                          </span>
                          <span className="text-[11px] font-mono font-bold text-emerald-300">
                            {playerHiEval ? playerHiEval.name : `${playerHiItems.length} / 5 Cards (Pick ${Math.max(0, 2 - playerLoItems.length)} for Lo)`}
                          </span>
                        </div>

                        <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap min-h-[76px] sm:min-h-[92px]">
                          {playerHiItems.map(({ card, idx }) => {
                            const loFull = playerLoItems.length >= 2;
                            const canClick = pgStage === 'setting' && !pgDealing && !pgDealerAutoPush && !loFull;
                            return (
                              <button
                                key={card.id || `pg-hi-${idx}`}
                                type="button"
                                disabled={!canClick}
                                onClick={() => handleTogglePgCard(idx)}
                                className={`relative transition-transform ${
                                  canClick
                                    ? 'cursor-pointer hover:-translate-y-1 active:scale-95'
                                    : 'cursor-default opacity-95'
                                }`}
                                title={canClick ? 'Move to Lo hand' : undefined}
                              >
                                <CardView card={card} />
                                {pgStage === 'setting' && !pgDealerAutoPush && (
                                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-slate-800 border border-amber-400/70 text-amber-300 font-black text-[9px] flex items-center justify-center shadow">
                                    {idx + 1}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* PLAYER SETTING ACTIONS */}
                      {pgStage === 'setting' && (
                        <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                          {!pgDealerAutoPush ? (
                            <>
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
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={handleSubmitPgHand}
                              disabled={pgDealing}
                              className="px-6 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs shadow-lg cursor-pointer ml-auto active:scale-95"
                            >
                              Continue (Auto Push) <Key>Enter</Key> →
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })()
  );
}
