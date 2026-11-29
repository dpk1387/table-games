import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { Play, Trash2 } from 'lucide-react';

export default function BaccaratGame({ ctx }) {
  const { activeBettors, baccaratBigSmallSide, baccaratDealing, baccaratDealingStageText, baccaratDragonSide, baccaratError, baccaratHandState, baccaratInputTexts, baccaratLastMainBets, baccaratMainBets, baccaratOfferedSides, baccaratPairSide, baccaratResultBanner, baccaratRoadmap, baccaratSelectedChip, baccaratSideResults, currentBaccaratTier, handleBaccaratMainInputBlur, handleBaccaratMainInputChange, handleBaccaratSideInputBlur, handleBaccaratSideInputChange, handleClearAllBaccaratBets, handleClearBigSmallSide, handleClearDragonSide, handleClearPairSide, handleClearSingleBaccaratBet, handleClickBaccaratMainSpot, handleClickBaccaratSideSpot, handleDealBaccarat, handleRebetBaccarat, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCurrentBetIndex, mpStage, mpWagersPerPlayer, setBaccaratSelectedChip, totalBaccaratWagers } = ctx;

  return (
        /* ============================================================== */
        /* GAME VIEW 3: BACCARAT (PUNTO BANCO) FELT                       */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-4 flex-1 rounded-3xl bg-gradient-to-b from-[#2e0b10] via-[#1a060a] to-[#0c0305] border-8 border-[#4d141b] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          {/* HIGH-VISIBILITY FELT RULES */}
          <div className="absolute inset-x-0 top-3 text-center pointer-events-none select-none space-y-1 z-0">
            <div className="text-amber-300 font-serif font-black tracking-[0.25em] text-sm sm:text-base uppercase drop-shadow-md">
              BACCARAT · PUNTO BANCO
            </div>
            <div className="text-red-300 font-mono font-bold text-xs tracking-widest uppercase drop-shadow">
              {isAdvantage ? 'NO COMMISSION · PLAYER NATURAL 9 PAYS 3 TO 2 · BANKER PAYS 1 TO 1 · TIE PAYS 9 TO 1' : isRigged ? 'BANKER PAYS 0.95 TO 1 (6=1:2 · 7=PUSH) · PLAYER PAYS 1 TO 1 · TIE PAYS 7 TO 1' : isUnfair ? 'BANKER PAYS 0.95 TO 1 · PLAYER PAYS 1 TO 1 · TIE PAYS 8 TO 1' : 'BANKER PAYS 0.95 TO 1 · PLAYER PAYS 1 TO 1 · TIE PAYS 9 TO 1'}
            </div>
          </div>

          {/* ROADMAP BEAD PLATE DISPLAY & TOP DEAL BUTTON */}
          <div className="my-2 z-10 flex flex-wrap items-center justify-between gap-3 bg-[#130406] p-2.5 rounded-2xl border border-red-800/50">
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[10px] font-black text-red-300 uppercase tracking-wider">Roadmap:</span>
              <div className="flex items-center gap-1 overflow-x-auto max-w-[340px] py-1">
                {baccaratRoadmap.length === 0 ? (
                  <span className="text-[10px] text-slate-500 italic">No hands played yet</span>
                ) : (
                  baccaratRoadmap.map((r, i) => (
                    <div
                      key={i}
                      className={`w-5 h-5 rounded-full flex items-center justify-center font-black text-[9px] text-white shadow shrink-0 ${
                        r.winner === 'banker'
                          ? 'bg-red-600 border border-red-400'
                          : r.winner === 'player'
                          ? 'bg-blue-600 border border-blue-400'
                          : 'bg-emerald-600 border border-emerald-400'
                      }`}
                      title={`${r.winner.toUpperCase()} (${r.pFinal} vs ${r.bFinal})`}
                    >
                      {r.winner === 'banker' ? 'B' : r.winner === 'player' ? 'P' : 'T'}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="text-[10px] font-mono text-red-300/80 flex items-center gap-3">
                <span>Player: <strong className="text-blue-400">{baccaratRoadmap.filter((r) => r.winner === 'player').length}</strong></span>
                <span>Banker: <strong className="text-red-400">{baccaratRoadmap.filter((r) => r.winner === 'banker').length}</strong></span>
                <span>Tie: <strong className="text-emerald-400">{baccaratRoadmap.filter((r) => r.winner === 'tie').length}</strong></span>
              </div>

              {/* TOP DEAL HAND BUTTON */}
              <button
                type="button"
                onClick={handleDealBaccarat}
                disabled={(mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing}
                className={`px-4 py-1.5 rounded-xl font-extrabold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                  (mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 shadow-[0_0_15px_rgba(245,158,11,0.5)] active:scale-95'
                }`}
              >
                <span>🎴</span>
                <span>
                  {isMultiplayer ? (
                    mpStage === 'wager' ? (
                      mpCurrentBetIndex < activeBettors.length - 1 ? (
                        <>Lock Wager & Pass →</>
                      ) : (
                        <>Lock Wager & Show Bets →</>
                      )
                    ) : (
                      <>Deal Hand</>
                    )
                  ) : (
                    'Deal Hand'
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* SUSPENSE STAGE BANNER */}
          {baccaratDealingStageText && (
            <div className="z-20 text-center animate-pulse my-1">
              <span className="inline-block px-4 py-1.5 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 font-mono font-bold text-xs shadow-lg">
                ⏳ {baccaratDealingStageText}
              </span>
            </div>
          )}

          {/* BACCARAT HAND CARDS AREA */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8 my-2 z-10 max-w-3xl mx-auto w-full">
            {/* Player Hand Box */}
            <div className={`p-4 rounded-3xl border-2 flex flex-col items-center justify-between min-h-[170px] transition-all shadow-xl ${
              baccaratHandState?.winner === 'player'
                ? 'bg-[#0f1f3a] border-blue-400 ring-4 ring-blue-400/40 shadow-[0_0_25px_rgba(59,130,246,0.4)]'
                : 'bg-[#18080c] border-red-900/60'
            }`}>
              <div className="text-xs font-black text-blue-300 uppercase tracking-widest mb-2 flex items-center gap-2">
                <span>PLAYER</span>
                {baccaratHandState && (
                  <span className="px-2 py-0.5 rounded-lg bg-blue-950 border border-blue-500/40 font-mono text-sm text-blue-300">
                    {baccaratHandState.pFinal}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-center gap-2 min-h-[88px]">
                {baccaratHandState?.playerCards?.map((c, i) => (
                  <CardView key={i} card={c} sideways={i >= 2} />
                )) || (
                  <div className="flex gap-2 opacity-40">
                    <div className="w-14 h-20 rounded-xl border border-dashed border-red-900 flex items-center justify-center text-xs text-red-900 font-bold">1</div>
                    <div className="w-14 h-20 rounded-xl border border-dashed border-red-900 flex items-center justify-center text-xs text-red-900 font-bold">2</div>
                  </div>
                )}
              </div>
              <div className="text-xs font-mono font-bold text-blue-200 mt-2">
                {baccaratHandState?.isNatural && baccaratHandState.pFinal >= 8 ? 'Natural 8/9' : ''}
              </div>
            </div>

            {/* Banker Hand Box */}
            <div className={`p-4 rounded-3xl border-2 flex flex-col items-center justify-between min-h-[170px] transition-all shadow-xl ${
              baccaratHandState?.winner === 'banker'
                ? 'bg-[#330f14] border-red-400 ring-4 ring-red-400/40 shadow-[0_0_25px_rgba(239,68,68,0.4)]'
                : 'bg-[#18080c] border-red-900/60'
            }`}>
              <div className="text-xs font-black text-red-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                <span>BANKER</span>
                {baccaratHandState && (
                  <span className="px-2 py-0.5 rounded-lg bg-red-950 border border-red-500/40 font-mono text-sm text-red-300">
                    {baccaratHandState.bFinal}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-center gap-2 min-h-[88px]">
                {baccaratHandState?.bankerCards?.map((c, i) => (
                  <CardView key={i} card={c} sideways={i >= 2} />
                )) || (
                  <div className="flex gap-2 opacity-40">
                    <div className="w-14 h-20 rounded-xl border border-dashed border-red-900 flex items-center justify-center text-xs text-red-900 font-bold">1</div>
                    <div className="w-14 h-20 rounded-xl border border-dashed border-red-900 flex items-center justify-center text-xs text-red-900 font-bold">2</div>
                  </div>
                )}
              </div>
              <div className="text-xs font-mono font-bold text-red-300 mt-2">
                {baccaratHandState?.isNatural && baccaratHandState.bFinal >= 8 ? 'Natural 8/9' : ''}
              </div>
            </div>
          </div>

          {/* ALL PLAYERS WAGERS DISPLAY IN MULTIPLAYER REVEAL STAGE */}
          {isMultiplayer && mpStage === 'reveal' && (
            <div className="my-2 z-10 max-w-3xl mx-auto w-full bg-[#120508] p-3.5 rounded-2xl border border-amber-500/60 shadow-xl space-y-2">
              <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center border-b border-amber-900/40 pb-1">
                All Players Placed Wagers — Ready to Deal Cards!
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {activeBettors.map((p) => {
                  const pWagers = mpWagersPerPlayer[p.id];
                  if (!pWagers) return null;
                  const betsList = [];
                  if (pWagers.mainBets?.player > 0) betsList.push(`Player: ${money(pWagers.mainBets.player)}`);
                  if (pWagers.mainBets?.banker > 0) betsList.push(`Banker: ${money(pWagers.mainBets.banker)}`);
                  if (pWagers.mainBets?.tie > 0) betsList.push(`Tie: ${money(pWagers.mainBets.tie)}`);

                  if (pWagers.pairSide?.wager > 0) {
                    const pChoice = pWagers.pairSide.choice === 'playerPair' ? 'Player Pair' : pWagers.pairSide.choice === 'bankerPair' ? 'Banker Pair' : 'Either Pair';
                    betsList.push(`${pChoice}: ${money(pWagers.pairSide.wager)}`);
                  }
                  if (pWagers.dragonSide?.wager > 0) {
                    const dChoice = pWagers.dragonSide.choice === 'playerDragon' ? 'Player Dragon' : 'Banker Dragon';
                    betsList.push(`${dChoice}: ${money(pWagers.dragonSide.wager)}`);
                  }
                  if (pWagers.bigSmallSide?.wager > 0) {
                    const bsChoice = pWagers.bigSmallSide.choice === 'big' ? 'Big' : 'Small';
                    betsList.push(`${bsChoice}: ${money(pWagers.bigSmallSide.wager)}`);
                  }

                  const playerTotal = (pWagers.mainBets?.player || 0) + (pWagers.mainBets?.banker || 0) + (pWagers.mainBets?.tie || 0) + (pWagers.pairSide?.wager || 0) + (pWagers.dragonSide?.wager || 0) + (pWagers.bigSmallSide?.wager || 0);

                  return (
                    <div key={p.id} className="bg-[#1c080b] p-2.5 rounded-xl border border-red-900/60 flex flex-col gap-1">
                      <div className="flex justify-between font-bold text-white border-b border-red-900/40 pb-0.5">
                        <span>{p.name}:</span>
                        <span className="text-amber-300 font-extrabold">{money(playerTotal)}</span>
                      </div>
                      <div className="text-[11px] text-rose-200/90 leading-tight">
                        {betsList.length > 0 ? betsList.join(' · ') : 'No bets'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ERROR ALERT */}
          {baccaratError && (
            <div className="my-1.5 z-20 text-center animate-shake">
              <span className="inline-block px-5 py-1.5 rounded-xl bg-rose-900 border-2 border-rose-500 text-rose-100 font-bold text-xs shadow-2xl">
                ⚠️ {baccaratError}
              </span>
            </div>
          )}

          {/* RESULT BANNER */}
          {baccaratResultBanner && (
            <div className="my-1.5 z-20 text-center animate-bounce">
              <span className={`inline-block px-6 py-2 rounded-2xl font-black text-base shadow-2xl border ${
                baccaratResultBanner.type === 'win'
                  ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.6)]'
                  : baccaratResultBanner.type === 'loss'
                  ? 'bg-rose-950 text-rose-200 border-rose-500'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}>
                {baccaratResultBanner.text}
              </span>
            </div>
          )}

          {/* BACCARAT FELT BETTING AREAS: SELECT CHIP FIRST OR TYPE DIRECTLY */}
          <div className="my-2 z-10 max-w-4xl mx-auto w-full space-y-3">
            {/* MAIN 3 BETTING CIRCLES */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* PLAYER BET CIRCLE */}
              <div
                onClick={() => handleClickBaccaratMainSpot('player')}
                className={`bg-[#120508] p-4 rounded-3xl border-2 flex flex-col justify-between text-center relative group shadow-xl cursor-pointer transition-all hover:scale-[1.01] ${
                  baccaratMainBets.player > 0
                    ? 'border-blue-400 ring-2 ring-blue-400/40'
                    : 'border-blue-500/70 hover:border-blue-400'
                }`}
              >
                {baccaratMainBets.player > 0 && !baccaratDealing && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearSingleBaccaratBet('player');
                    }}
                    className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-600/50 text-rose-300 text-[10px] font-bold cursor-pointer"
                    title="Clear Player Bet"
                  >
                    <Trash2 size={12} />
                  </button>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-black text-blue-400 uppercase tracking-widest block">PLAYER (1:1)</span>

                  <div className="flex items-center justify-center gap-0.5 my-1">
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.player}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratMainInputChange('player', e.target.value)}
                      onBlur={() => handleBaccaratMainInputBlur('player')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-blue-500/50 rounded-lg text-center font-mono font-black text-white text-base py-1 focus:outline-none focus:border-blue-400"
                    />
                  </div>
                  <div className="text-[10px] text-blue-300/70 font-semibold">
                    {baccaratSelectedChip === 'clear' ? 'Tap card to Clear' : baccaratSelectedChip === 'max' ? 'Tap card for MAX' : `Tap to add ${money(baccaratSelectedChip)}`}
                  </div>
                </div>
              </div>

              {/* TIE BET CIRCLE */}
              <div
                onClick={() => handleClickBaccaratMainSpot('tie')}
                className={`bg-[#120508] p-4 rounded-3xl border-2 flex flex-col justify-between text-center relative group shadow-xl cursor-pointer transition-all hover:scale-[1.01] ${
                  baccaratMainBets.tie > 0
                    ? 'border-emerald-400 ring-2 ring-emerald-400/40'
                    : 'border-emerald-500/70 hover:border-emerald-400'
                }`}
              >
                {baccaratMainBets.tie > 0 && !baccaratDealing && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearSingleBaccaratBet('tie');
                    }}
                    className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-600/50 text-rose-300 text-[10px] font-bold cursor-pointer"
                    title="Clear Tie Bet"
                  >
                    <Trash2 size={12} />
                  </button>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-black text-emerald-400 uppercase tracking-widest block">{isRigged ? 'TIE (7:1)' : isUnfair ? 'TIE (8:1)' : 'TIE (9:1)'}</span>

                  <div className="flex items-center justify-center gap-0.5 my-1">
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.tie}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratMainInputChange('tie', e.target.value)}
                      onBlur={() => handleBaccaratMainInputBlur('tie')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-emerald-500/50 rounded-lg text-center font-mono font-black text-white text-base py-1 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div className="text-[10px] text-emerald-300/70 font-semibold">
                    {baccaratSelectedChip === 'clear' ? 'Tap card to Clear' : baccaratSelectedChip === 'max' ? 'Tap card for MAX' : `Tap to add ${money(baccaratSelectedChip)}`}
                  </div>
                </div>
              </div>

              {/* BANKER BET CIRCLE */}
              <div
                onClick={() => handleClickBaccaratMainSpot('banker')}
                className={`bg-[#120508] p-4 rounded-3xl border-2 flex flex-col justify-between text-center relative group shadow-xl cursor-pointer transition-all hover:scale-[1.01] ${
                  baccaratMainBets.banker > 0
                    ? 'border-red-400 ring-2 ring-red-400/40'
                    : 'border-red-500/70 hover:border-red-400'
                }`}
              >
                {baccaratMainBets.banker > 0 && !baccaratDealing && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClearSingleBaccaratBet('banker');
                    }}
                    className="absolute top-2.5 right-2.5 p-1 rounded-lg bg-rose-950/90 hover:bg-rose-900 border border-rose-600/50 text-rose-300 text-[10px] font-bold cursor-pointer"
                    title="Clear Banker Bet"
                  >
                    <Trash2 size={12} />
                  </button>
                )}

                <div className="space-y-1.5">
                  <span className="text-xs font-black text-red-400 uppercase tracking-widest block">{isAdvantage ? 'BANKER (1:1)' : 'BANKER (0.95:1)'}</span>

                  <div className="flex items-center justify-center gap-0.5 my-1">
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.banker}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratMainInputChange('banker', e.target.value)}
                      onBlur={() => handleBaccaratMainInputBlur('banker')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-red-500/50 rounded-lg text-center font-mono font-black text-white text-base py-1 focus:outline-none focus:border-red-400"
                    />
                  </div>
                  <div className="text-[10px] text-red-300/70 font-semibold">
                    {baccaratSelectedChip === 'clear' ? 'Tap card to Clear' : baccaratSelectedChip === 'max' ? 'Tap card for MAX' : `Tap to add ${money(baccaratSelectedChip)}`}
                  </div>
                </div>
              </div>
            </div>

            {/* SIDE BETS WITH INDIVIDUAL PROFIT/LOSS & DIRECT TYPING / CLICK TO APPLY SELECTED CHIP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* PAIRS SIDE BET */}
              {baccaratOfferedSides.includes('pairs') && (
                <div className="bg-[#120508] p-3 rounded-2xl border border-amber-500/40 flex flex-col justify-between text-xs space-y-2 relative">
                  <div className="flex justify-between items-center text-amber-300 font-bold gap-2">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      Pairs Side Bet
                      {baccaratSideResults?.pairs && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-black ${
                          baccaratSideResults.pairs.profit > 0 ? 'bg-emerald-500 text-black' : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}>
                          {baccaratSideResults.pairs.profit > 0 ? `+${money(baccaratSideResults.pairs.profit)}` : `-${money(Math.abs(baccaratSideResults.pairs.profit))}`} {baccaratSideResults.pairs.desc}
                        </span>
                      )}
                    </span>
                    {baccaratPairSide.wager > 0 && !baccaratDealing && (
                      <button
                        type="button"
                        onClick={handleClearPairSide}
                        className="p-1 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-[10px] cursor-pointer"
                        title="Clear Pairs Bet"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'playerPair', name: 'Player Pair', label: isRigged ? '9:1' : isUnfair ? '10:1' : '11:1' },
                      { id: 'bankerPair', name: 'Banker Pair', label: isRigged ? '9:1' : isUnfair ? '10:1' : '11:1' },
                      { id: 'eitherPair', name: 'Either Pair', label: '5:1' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={baccaratDealing}
                        onClick={() => handleClickBaccaratSideSpot('pair', opt.id)}
                        className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                          baccaratPairSide.choice === opt.id
                            ? 'bg-amber-400 text-black border-amber-300 font-black shadow-md'
                            : 'bg-black/30 border-red-900/60 text-slate-300 hover:bg-black/50'
                        }`}
                      >
                        <div className="text-[10px] leading-tight">{opt.name}</div>
                        <div className="text-[9px] font-mono font-bold mt-0.5">{opt.label}</div>
                        {baccaratPairSide.choice === opt.id && (
                          <div className="text-[10px] font-mono font-black mt-1">{money(baccaratPairSide.wager)}</div>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-900/40">
                    <span className="text-[10px] text-amber-300/80 font-semibold">Wager:</span>
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.pair}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratSideInputChange('pair', e.target.value)}
                      onBlur={() => handleBaccaratSideInputBlur('pair')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-amber-500/50 rounded text-center font-mono font-bold text-white text-xs py-0.5 focus:outline-none focus:border-amber-400"
                      title="Type wager (e.g. 25, 5k, 1m)"
                    />
                  </div>
                </div>
              )}

              {/* DRAGON BONUS SIDE BET */}
              {baccaratOfferedSides.includes('dragonBonus') && (
                <div className="bg-[#120508] p-3 rounded-2xl border border-amber-500/40 flex flex-col justify-between text-xs space-y-2 relative">
                  <div className="flex justify-between items-center text-amber-300 font-bold gap-2">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      Dragon Bonus (30:1)
                      {baccaratSideResults?.dragon && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-black ${
                          baccaratSideResults.dragon.profit > 0
                            ? 'bg-emerald-500 text-black'
                            : baccaratSideResults.dragon.profit === 0
                            ? 'bg-slate-800 text-slate-200'
                            : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}>
                          {baccaratSideResults.dragon.profit > 0
                            ? `+${money(baccaratSideResults.dragon.profit)}`
                            : baccaratSideResults.dragon.profit === 0
                            ? '0'
                            : `-${money(Math.abs(baccaratSideResults.dragon.profit))}`} {baccaratSideResults.dragon.desc}
                        </span>
                      )}
                    </span>
                    {baccaratDragonSide.wager > 0 && !baccaratDealing && (
                      <button
                        type="button"
                        onClick={handleClearDragonSide}
                        className="p-1 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-[10px] cursor-pointer"
                        title="Clear Dragon Bet"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'playerDragon', name: 'Player Dragon', desc: 'Win 4-9 / Natural' },
                      { id: 'bankerDragon', name: 'Banker Dragon', desc: 'Win 4-9 / Natural' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={baccaratDealing}
                        onClick={() => handleClickBaccaratSideSpot('dragon', opt.id)}
                        className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                          baccaratDragonSide.choice === opt.id
                            ? 'bg-amber-400 text-black border-amber-300 font-black shadow-md'
                            : 'bg-black/30 border-red-900/60 text-slate-300 hover:bg-black/50'
                        }`}
                      >
                        <div className="text-[11px] leading-tight font-bold">{opt.name}</div>
                        <div className="text-[9px] text-slate-400 mt-0.5">{opt.desc}</div>
                        {baccaratDragonSide.choice === opt.id && (
                          <div className="text-[10px] font-mono font-black mt-1">{money(baccaratDragonSide.wager)}</div>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-900/40">
                    <span className="text-[10px] text-amber-300/80 font-semibold">Wager:</span>
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.dragon}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratSideInputChange('dragon', e.target.value)}
                      onBlur={() => handleBaccaratSideInputBlur('dragon')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-amber-500/50 rounded text-center font-mono font-bold text-white text-xs py-0.5 focus:outline-none focus:border-amber-400"
                      title="Type wager (e.g. 25, 5k, 1m)"
                    />
                  </div>
                </div>
              )}

              {/* BIG & SMALL SIDE BET */}
              {baccaratOfferedSides.includes('bigSmall') && (
                <div className="bg-[#120508] p-3 rounded-2xl border border-amber-500/40 flex flex-col justify-between text-xs space-y-2 relative">
                  <div className="flex justify-between items-center text-amber-300 font-bold gap-2">
                    <span className="flex items-center gap-1.5 flex-wrap">
                      Big & Small
                      {baccaratSideResults?.bigSmall && (
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-black ${
                          baccaratSideResults.bigSmall.profit > 0 ? 'bg-emerald-500 text-black' : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}>
                          {baccaratSideResults.bigSmall.profit > 0 ? `+${money(baccaratSideResults.bigSmall.profit)}` : `-${money(Math.abs(baccaratSideResults.bigSmall.profit))}`} {baccaratSideResults.bigSmall.desc}
                        </span>
                      )}
                    </span>
                    {baccaratBigSmallSide.wager > 0 && !baccaratDealing && (
                      <button
                        type="button"
                        onClick={handleClearBigSmallSide}
                        className="p-1 rounded bg-rose-950 hover:bg-rose-900 border border-rose-500/40 text-rose-300 text-[10px] cursor-pointer"
                        title="Clear Big/Small Bet"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'small', name: 'Small (1.5:1)', desc: '4 cards total' },
                      { id: 'big', name: 'Big (0.54:1)', desc: '5-6 cards total' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={baccaratDealing}
                        onClick={() => handleClickBaccaratSideSpot('bigSmall', opt.id)}
                        className={`p-2 rounded-xl text-center border transition-all cursor-pointer ${
                          baccaratBigSmallSide.choice === opt.id
                            ? 'bg-amber-400 text-black border-amber-300 font-black shadow-md'
                            : 'bg-black/30 border-red-900/60 text-slate-300 hover:bg-black/50'
                        }`}
                      >
                        <div className="text-[11px] leading-tight font-bold">{opt.name}</div>
                        <div className="text-[9px] text-slate-400 mt-0.5">{opt.desc}</div>
                        {baccaratBigSmallSide.choice === opt.id && (
                          <div className="text-[10px] font-mono font-black mt-1">{money(baccaratBigSmallSide.wager)}</div>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-900/40">
                    <span className="text-[10px] text-amber-300/80 font-semibold">Wager:</span>
                    <input
                      type="text"
                      disabled={baccaratDealing}
                      value={baccaratInputTexts.bigSmall}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleBaccaratSideInputChange('bigSmall', e.target.value)}
                      onBlur={() => handleBaccaratSideInputBlur('bigSmall')}
                      placeholder="0"
                      className="w-24 bg-black/40 border border-amber-500/50 rounded text-center font-mono font-bold text-white text-xs py-0.5 focus:outline-none focus:border-amber-400"
                      title="Type wager (e.g. 25, 5k, 1m)"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM BACCARAT BAR */}
          <div className="z-20 bg-[#160608] p-3.5 sm:p-4 rounded-2xl border border-red-700/80 shadow-2xl flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-red-300 mr-1">Chip:</span>
              {currentBaccaratTier.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={baccaratDealing}
                  onClick={() => setBaccaratSelectedChip(chip)}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                    baccaratSelectedChip === chip
                      ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                      : 'bg-red-950 hover:bg-red-900 text-red-200 border-red-700'
                  }`}
                >
                  {money(chip)}
                </button>
              ))}
              <button
                type="button"
                disabled={baccaratDealing}
                onClick={() => setBaccaratSelectedChip('max')}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  baccaratSelectedChip === 'max'
                    ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                    : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60'
                }`}
              >
                MAX
              </button>
              <button
                type="button"
                disabled={baccaratDealing}
                onClick={() => setBaccaratSelectedChip('clear')}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  baccaratSelectedChip === 'clear'
                    ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg'
                    : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-700'
                }`}
              >
                CLEAR
              </button>

              <button
                type="button"
                onClick={handleClearAllBaccaratBets}
                disabled={totalBaccaratWagers === 0 || baccaratDealing}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer ml-1"
              >
                Clear All Bets
              </button>
              <button
                type="button"
                onClick={handleRebetBaccarat}
                disabled={(baccaratLastMainBets.player + baccaratLastMainBets.banker + baccaratLastMainBets.tie) === 0 || baccaratDealing}
                className="px-3 py-1.5 rounded-xl bg-red-950 hover:bg-red-900 text-red-200 border border-red-800 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Same Bet <Key>S</Key>
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[10px] text-slate-400 font-bold">Total Wager</div>
                <div className="text-base font-black font-mono text-amber-300">
                  {money(totalBaccaratWagers)}
                </div>
              </div>

              <button
                type="button"
                onClick={handleDealBaccarat}
                disabled={(mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-red-600 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
              >
                <Play size={18} />
                {baccaratDealing ? (
                  'Dealing...'
                ) : isMultiplayer ? (
                  mpStage === 'wager' ? (
                    mpCurrentBetIndex < activeBettors.length - 1 ? (
                      <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                    ) : (
                      <>Show Bets →</>
                    )
                  ) : (
                    <>Deal Cards</>
                  )
                ) : (
                  'Deal Hand'
                )}
              </button>
            </div>
          </div>
        </div>
  );
}
