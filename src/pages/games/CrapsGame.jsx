import { Key } from '@/lib/shortcut';
import React from 'react';
import { CRAPS_BET_NAMES } from '@/lib/casino/craps';
import { Play } from 'lucide-react';

export default function CrapsGame({ ctx }) {
  const { activeBettors, crapsBonusBetLive = false, crapsBets, crapsDontPassHits, crapsHistory, crapsHitsTracker, crapsInputTexts, crapsLastBets, crapsLastDice, crapsPassHits, crapsPoint, crapsResultBanner, crapsRolling, crapsSelectedChip, crapsShooterStreak, currentCrapsTier, currentMpBettor, currentSession, handleAddCrapsBet, handleClearAllCrapsBets, handleClearSingleRollBets, handleCrapsInputBlur, handleCrapsInputChange, handleRebetCraps, handleRollCraps, handleSaveCurrentCrapsPlayerBets, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCrapsBettingMode, mpStage, mpWagersPerPlayer, setCrapsBets, setCrapsError, setCrapsSelectedChip, setMpCrapsBettingMode, setMpCrapsEditingPlayerId, setMpCurrentBetIndex, setMpStage, syncCrapsInputTextsFromBets } = ctx;

  const isCraplessCraps = isUnfair && !isRigged;

  const placeItems = isCraplessCraps
    ? [
        { num: 2, label: '2', odds: '11:2', key: 'place2' },
        { num: 3, label: '3', odds: '11:4', key: 'place3' },
        { num: 4, label: '4', odds: '9:5', key: 'place4' },
        { num: 5, label: '5', odds: '7:5', key: 'place5' },
        { num: 6, label: 'SIX', odds: '7:6', key: 'place6' },
        { num: 8, label: '8', odds: '7:6', key: 'place8' },
        { num: 9, label: 'NINE', odds: '7:5', key: 'place9' },
        { num: 10, label: '10', odds: '9:5', key: 'place10' },
        { num: 11, label: '11', odds: '11:4', key: 'place11' },
        { num: 12, label: '12', odds: '11:2', key: 'place12' },
      ]
    : [
        { num: 4, label: '4', odds: '9:5', key: 'place4' },
        { num: 5, label: '5', odds: '7:5', key: 'place5' },
        { num: 6, label: 'SIX', odds: '7:6', key: 'place6' },
        { num: 8, label: '8', odds: '7:6', key: 'place8' },
        { num: 9, label: 'NINE', odds: '7:5', key: 'place9' },
        { num: 10, label: '10', odds: '9:5', key: 'place10' },
      ];

  return (
        /* ============================================================== */
        /* GAME VIEW 4: CRAPS (DICE) FELT LAYOUT                          */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-4 flex-1 rounded-3xl bg-gradient-to-b from-[#082030] via-[#051622] to-[#020b12] border-8 border-[#0e3b56] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden text-white font-sans">
          
          {/* 3D DICE THROW ANIMATION OVERLAY WHEN ROLLING */}
          {crapsRolling && (
            <div className="absolute inset-0 z-40 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center space-y-5 animate-fade-in pointer-events-none">
              <div className="text-amber-300 font-serif font-black tracking-[0.2em] text-xl uppercase animate-pulse">
                🎲 Shooter Throwing Dice Across Felt...
              </div>
              <div className="flex items-center gap-8">
                <div className="dice-throw-1 w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 via-red-600 to-rose-950 border-4 border-white text-white font-black font-mono flex items-center justify-center text-4xl shadow-[0_0_35px_rgba(239,68,68,0.9)]">
                  {crapsLastDice[0]}
                </div>
                <div className="dice-throw-2 w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 via-red-600 to-rose-950 border-4 border-white text-white font-black font-mono flex items-center justify-center text-4xl shadow-[0_0_35px_rgba(239,68,68,0.9)]">
                  {crapsLastDice[1]}
                </div>
              </div>
              <div className="text-xs font-mono font-bold text-cyan-300 tracking-wider">
                Rolling: {crapsLastDice[0]} + {crapsLastDice[1]} = {crapsLastDice[0] + crapsLastDice[1]}
              </div>
            </div>
          )}

          {/* TABLE HEADER: SHOOTER BADGE, POINT PUCK & DICE HISTORY */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-800/60 pb-3 mb-3 z-10">
            <div className="flex items-center gap-3 flex-wrap">
              {/* SHOOTER BADGE (DEALER IS SHOOTER IN MULTIPLAYER) */}
              <div className="flex items-center gap-2 bg-[#041624] border border-cyan-500/60 px-3.5 py-1.5 rounded-2xl shadow">
                <span className="text-base">🎲</span>
                <div>
                  <div className="text-[9px] text-cyan-400 font-black uppercase tracking-wider">Shooter (Dealer)</div>
                  <div className="text-xs font-black text-amber-300">
                    {isMultiplayer ? (currentSession?.assignedDealer || 'House Dealer') : 'Shooter'}
                    {isMultiplayer && <span className="text-[9px] text-slate-400 ml-1 font-normal">(Does Not Bet)</span>}
                  </div>
                </div>
              </div>

              {/* POINT PUCK */}
              <div className={`px-4 py-2 rounded-2xl border-2 shadow-lg flex items-center gap-2 font-black ${
                crapsPoint !== null ? 'bg-amber-400 text-black border-amber-300 animate-pulse' : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}>
                <div className="text-xs uppercase tracking-wider">{crapsPoint !== null ? 'POINT ON' : 'OFF (COME OUT)'}</div>
                {crapsPoint !== null && (
                  <div className="text-xl font-mono font-black bg-black text-amber-300 px-2.5 py-0.5 rounded-xl">
                    {crapsPoint}
                  </div>
                )}
              </div>

              {/* RECENT DICE ROLL DISPLAY */}
              <div className="flex items-center gap-2 bg-[#04111c] border border-cyan-900/60 px-3 py-1.5 rounded-2xl">
                <span className="text-[10px] text-cyan-400 uppercase font-black">Last Roll:</span>
                <div className="flex items-center gap-1.5">
                  <div className="w-7 h-7 rounded-lg bg-rose-600 border border-white text-white font-black font-mono flex items-center justify-center text-sm shadow">
                    {crapsLastDice[0]}
                  </div>
                  <div className="w-7 h-7 rounded-lg bg-rose-600 border border-white text-white font-black font-mono flex items-center justify-center text-sm shadow">
                    {crapsLastDice[1]}
                  </div>
                  <span className="text-base font-black text-amber-300 font-mono ml-1">
                    ({crapsLastDice[0] + crapsLastDice[1]})
                  </span>
                </div>
              </div>

              {/* TOP ROLL DICE BUTTON */}
              <button
                type="button"
                onClick={handleRollCraps}
                disabled={
                  crapsRolling ||
                  (isMultiplayer
                    ? (mpStage === 'wager'
                        ? mpCrapsBettingMode !== 'editing_player'
                        : activeBettors.reduce((sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0), 0) <= 0)
                    : Object.values(crapsBets).reduce((s, v) => s + v, 0) <= 0)
                }
                className={`px-4 py-1.5 rounded-xl font-extrabold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                  crapsRolling ||
                  (isMultiplayer
                    ? (mpStage === 'wager'
                        ? mpCrapsBettingMode !== 'editing_player'
                        : activeBettors.reduce((sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0), 0) <= 0)
                    : Object.values(crapsBets).reduce((s, v) => s + v, 0) <= 0)
                    ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    : 'bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-slate-950 shadow-[0_0_15px_rgba(20,184,166,0.5)] active:scale-95'
                }`}
              >
                <span>🎲</span>
                <span>
                  {isMultiplayer
                    ? (mpStage === 'wager'
                        ? (mpCrapsBettingMode === 'editing_player' ? 'Done Adjusting Bets ✓' : 'Select Player Below')
                        : 'Shooter Roll Dice 🎲')
                    : 'Roll Dice 🎲'}
                </span>
              </button>
            </div>

            {/* RECENT ROLL HISTORY TRACKER */}
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-xs py-1">
              {crapsHistory.map((item, idx) => (
                <div key={idx} className="flex flex-col items-center bg-[#092233] border border-cyan-800/40 px-2 py-0.5 rounded-lg shrink-0">
                  <span className="text-xs font-black font-mono text-amber-300">{item.sum}</span>
                  <span className="text-[8px] font-mono text-cyan-400">{item.d1}+{item.d2}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ALL PLAYERS CRAPS BETS DISPLAY IN MULTIPLAYER REVEAL STAGE */}
          {isMultiplayer && mpStage === 'reveal' && (
            <div className="my-2 z-10 bg-[#061726] p-3.5 rounded-2xl border border-cyan-500/60 shadow-xl space-y-2">
              <div className="flex items-center justify-between gap-2 border-b border-cyan-900/40 pb-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMpStage('wager');
                    setMpCrapsBettingMode('select_player');
                  }}
                  disabled={crapsRolling}
                  className="px-3 py-1 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-300 text-[11px] font-bold cursor-pointer disabled:opacity-40"
                >
                  ← Change Bets
                </button>
                <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center">
                  All Players Placed Bets — Ready for Shooter Roll!
                </div>
                <div className="w-20 hidden sm:block" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {activeBettors.map((p) => {
                  const pBetsObj = mpWagersPerPlayer[p.id] || {};
                  const betEntries = Object.entries(pBetsObj).filter(([_, v]) => v > 0);
                  const playerTotal = betEntries.reduce((s, [_, v]) => s + v, 0);
                  const betItems = betEntries.map(([k, v]) => `${CRAPS_BET_NAMES[k] || k}: ${money(v)}`);
                  return (
                    <div key={p.id} className="bg-[#092235] p-2.5 rounded-xl border border-cyan-800/60 flex flex-col gap-1">
                      <div className="flex justify-between font-bold text-white border-b border-cyan-900/40 pb-0.5">
                        <span>{p.name}:</span>
                        <span className="text-amber-300 font-extrabold">{money(playerTotal)}</span>
                      </div>
                      <div className="text-[11px] text-cyan-200/90 leading-tight">
                        {betItems.length > 0 ? betItems.join(' · ') : 'No bets'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* MULTIPLAYER CRAPS PLAYER SELECTION SCREEN & ACTIVE EDITING BANNER */}
          {isMultiplayer && mpStage === 'wager' && mpCrapsBettingMode === 'select_player' ? (
            <div className="z-30 bg-[#061826]/95 backdrop-blur-md p-6 rounded-3xl border-2 border-cyan-500/80 shadow-2xl flex flex-col gap-5 my-4 animate-fade-in">
              <div className="text-center space-y-1">
                <div className="text-xs font-black text-cyan-400 uppercase tracking-widest">
                  🎲 Play With Friends — Craps Betting Phase
                </div>
                <h3 className="text-xl font-black text-amber-300 font-serif">
                  Select a Player to Change or Place Bets
                </h3>
                <p className="text-xs text-slate-300">
                  Each player can click their name below to adjust wagers on the felt, then press Done.
                </p>
              </div>

              {crapsResultBanner && (
                <div className="bg-[#092235] border border-cyan-700/80 rounded-2xl p-3 text-xs font-mono text-center space-y-1">
                  <div className="font-black text-amber-300">
                    Last Roll: {crapsResultBanner.d1} + {crapsResultBanner.d2} = {crapsResultBanner.sum} ·{' '}
                    <span className={crapsResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                      Table Net: {crapsResultBanner.netProfit >= 0 ? `+${money(crapsResultBanner.netProfit)}` : `-${money(Math.abs(crapsResultBanner.netProfit))}`}
                    </span>
                  </div>
                  {crapsResultBanner.notes?.length > 0 && (
                    <div className="text-[11px] text-cyan-200/90">{crapsResultBanner.notes.join(' · ')}</div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {activeBettors.map((p, idx) => {
                  const pBetsObj = mpWagersPerPlayer[p.id] || {};
                  const betEntries = Object.entries(pBetsObj).filter(([_, v]) => v > 0);
                  const playerTotal = betEntries.reduce((s, [_, v]) => s + v, 0);
                  const betItems = betEntries.map(([k, v]) => `${CRAPS_BET_NAMES[k] || k}: ${money(v)}`);

                  return (
                    <div
                      key={p.id}
                      className="bg-[#0a2336] p-4 rounded-2xl border border-cyan-700/80 hover:border-amber-400 transition-all flex flex-col justify-between gap-3 shadow-lg"
                    >
                      <div>
                        <div className="flex justify-between items-center border-b border-cyan-900/60 pb-2 mb-2">
                          <span className="font-extrabold text-white text-sm flex items-center gap-2">
                            <span>👤</span> {p.name}
                          </span>
                          <span className="text-xs font-mono font-bold text-cyan-300 bg-[#04111c] px-2 py-0.5 rounded-lg border border-cyan-800">
                            {p.bankroll?.toLocaleString()}
                          </span>
                        </div>
                        <div className="text-xs font-mono space-y-1">
                          <div className="text-slate-400 text-[11px]">Active Wagers:</div>
                          <div className="text-amber-300 font-bold min-h-[32px] text-[11px] leading-tight">
                            {betItems.length > 0 ? betItems.join(' · ') : 'No bets placed yet'}
                          </div>
                          <div className="text-cyan-400 font-black text-xs pt-1 border-t border-cyan-950">
                            Total Wager: {money(playerTotal)}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setCrapsError('');
                          setMpCrapsEditingPlayerId(p.id);
                          setMpCurrentBetIndex(idx);
                          const existingBets = { ...(mpWagersPerPlayer[p.id] || {}) };
                          setCrapsBets(existingBets);
                          syncCrapsInputTextsFromBets(existingBets);
                          setMpCrapsBettingMode('editing_player');
                        }}
                        className="w-full py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                      >
                        <span>🎲</span> Change / Place Bets
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    const totalAll = activeBettors.reduce(
                      (sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0),
                      0
                    );
                    if (totalAll < currentCrapsTier.minBet) {
                      setCrapsError(`At least ${money(currentCrapsTier.minBet)} in total bets must be placed before rolling.`);
                      return;
                    }
                    setCrapsError('');
                    setMpStage('reveal');
                    setMpCrapsBettingMode('ready_to_roll');
                  }}
                  className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
                >
                  <span>🎲</span> All Players Done — Return to Table &amp; Roll →
                </button>
              </div>
            </div>
          ) : isMultiplayer && mpStage === 'wager' && mpCrapsBettingMode === 'editing_player' ? (
            <div className="my-1.5 z-10 bg-gradient-to-r from-cyan-900 via-[#0a273c] to-cyan-900 p-3 rounded-2xl border-2 border-amber-400/80 text-center flex items-center justify-between gap-3 flex-wrap shadow-xl">
              <div className="text-xs font-black text-amber-300 flex items-center gap-2">
                <span className="text-base">👤</span>
                <span>Currently Editing Bets For: <strong className="text-white text-sm uppercase tracking-wide">{currentMpBettor?.name || 'Player'}</strong></span>
              </div>
              <button
                type="button"
                onClick={handleSaveCurrentCrapsPlayerBets}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95 flex items-center gap-1.5"
              >
                <span>✓</span> Done Adjusting Bets
              </button>
            </div>
          ) : null}

          {/* TRENDS PANEL: SHOOTER STREAK, GLOWING ALL TALL/SMALL GRID & PASS vs DON'T PASS RATIO */}
          <div className="my-2 z-10 bg-[#061726] p-3 rounded-2xl border border-cyan-800/80 shadow-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              
              {/* SHOOTER STREAK */}
              <div className="flex items-center gap-2 bg-[#09243b] px-3 py-1.5 rounded-xl border border-cyan-700/60 font-mono">
                <span className="text-amber-400 font-black">🔥 Shooter Streak:</span>
                <span className="text-amber-300 font-black text-sm">{crapsShooterStreak} Rolls</span>
                <span className="text-[10px] text-cyan-400/80 font-normal">Without 7</span>
              </div>

              {/* PASS vs DON'T PASS RATIO PERCENTAGE BAR */}
              {(() => {
                const totalHits = crapsPassHits + crapsDontPassHits;
                const passPct = totalHits > 0 ? Math.round((crapsPassHits / totalHits) * 100) : 50;
                const dontPct = totalHits > 0 ? 100 - passPct : 50;

                return isCraplessCraps ? (
                  <div className="flex-1 min-w-[200px] bg-[#030d17] p-2 rounded-xl border border-cyan-900/60 flex items-center justify-between text-[11px] font-mono">
                    <span className="text-amber-300 font-black uppercase">Crapless Craps (Points 2–12)</span>
                    <span className="text-emerald-400 font-black">Pass Line Hits: {crapsPassHits}</span>
                  </div>
                ) : (
                  <div className="flex-1 min-w-[200px] bg-[#030d17] p-2 rounded-xl border border-cyan-900/60 space-y-1">
                    <div className="flex justify-between text-[10px] font-black font-mono">
                      <span className="text-emerald-400">Pass Line {passPct}% ({crapsPassHits} {crapsPassHits === 1 ? 'hit' : 'hits'})</span>
                      <span className="text-rose-400">Don't Pass {dontPct}% ({crapsDontPassHits} {crapsDontPassHits === 1 ? 'hit' : 'hits'})</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden flex">
                      <div className="bg-emerald-500 h-full transition-all duration-300" style={{ width: `${passPct}%` }} />
                      <div className="bg-rose-500 h-full transition-all duration-300" style={{ width: `${dontPct}%` }} />
                    </div>
                  </div>
                );
              })()}

            </div>

            {/* GLOWING ALL SMALL / ALL TALL / MAKE 'EM ALL TRACKER GRID */}
            {crapsBonusBetLive && (
            <div className="space-y-1 pt-1 border-t border-cyan-900/60">
              <div className="flex justify-between items-center text-[10px] font-black text-cyan-300 uppercase tracking-wider">
                <span>All Small (2-6) &amp; All Tall (8-12) Live Sequence Tracker</span>
                <span className="text-amber-400 font-mono font-bold">
                  {crapsHitsTracker.size}/10 Numbers Hit
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 overflow-x-auto py-1">
                {/* SMALL NUMBERS: 2, 3, 4, 5, 6 */}
                <div className="flex items-center gap-1 bg-[#092235] p-1.5 rounded-xl border border-emerald-900/60">
                  <span className="text-[9px] font-black text-emerald-400 uppercase tracking-widest mr-1">SMALL</span>
                  {[2, 3, 4, 5, 6].map((num) => {
                    const hit = crapsHitsTracker.has(num);
                    return (
                      <div
                        key={num}
                        className={`w-8 h-8 rounded-xl font-mono flex flex-col items-center justify-center transition-all ${
                          hit
                            ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600 text-black font-black shadow-[0_0_15px_rgba(245,158,11,0.9)] border-2 border-amber-300 scale-105'
                            : 'bg-black/50 text-slate-500 font-bold border border-cyan-900/60 opacity-60'
                        }`}
                      >
                        <span className="text-[9px] leading-none font-black">{hit ? '✓' : '•'}</span>
                        <span className="text-xs font-black">{num}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="text-xs text-slate-500 font-bold px-1">7 (Reset)</div>

                {/* TALL NUMBERS: 8, 9, 10, 11, 12 */}
                <div className="flex items-center gap-1 bg-[#092235] p-1.5 rounded-xl border border-purple-900/60">
                  <span className="text-[9px] font-black text-purple-400 uppercase tracking-widest mr-1">TALL</span>
                  {[8, 9, 10, 11, 12].map((num) => {
                    const hit = crapsHitsTracker.has(num);
                    return (
                      <div
                        key={num}
                        className={`w-8 h-8 rounded-xl font-mono flex flex-col items-center justify-center transition-all ${
                          hit
                            ? 'bg-gradient-to-b from-amber-400 via-amber-500 to-amber-600 text-black font-black shadow-[0_0_15px_rgba(245,158,11,0.9)] border-2 border-amber-300 scale-105'
                            : 'bg-black/50 text-slate-500 font-bold border border-cyan-900/60 opacity-60'
                        }`}
                      >
                        <span className="text-[9px] leading-none font-black">{hit ? '✓' : '•'}</span>
                        <span className="text-xs font-black">{num}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            )}

          </div>

          {/* RESULT BANNER */}
          {crapsResultBanner && (
            <div className={`p-3 rounded-2xl border-2 mb-3 text-center shadow-xl space-y-1 z-10 ${
              crapsResultBanner.netProfit > 0
                ? 'bg-emerald-950/90 border-emerald-500 text-emerald-200'
                : crapsResultBanner.netProfit < 0
                ? 'bg-rose-950/90 border-rose-500 text-rose-200'
                : 'bg-slate-900/90 border-amber-500/60 text-amber-300'
            }`}>
              <div className="text-base font-black flex items-center justify-center gap-2">
                <span>Rolled {crapsResultBanner.d1} + {crapsResultBanner.d2} = <strong className="text-amber-300 font-mono text-lg">{crapsResultBanner.sum}</strong></span>
                <span className="text-sm font-extrabold font-mono">
                  ({crapsResultBanner.netProfit >= 0 ? `+${money(crapsResultBanner.netProfit)}` : `-${money(Math.abs(crapsResultBanner.netProfit))}`})
                </span>
              </div>
              {crapsResultBanner.notes?.length > 0 && (
                <div className="text-xs text-slate-300 flex flex-wrap justify-center gap-2 pt-1 font-mono">
                  {crapsResultBanner.notes.map((note, nIdx) => (
                    <span key={nIdx} className="bg-black/40 px-2 py-0.5 rounded border border-white/10">{note}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* MAIN CRAPS FELT BETTING GRID MATCHING CLASSIC & CRAPLESS REFERENCE LAYOUTS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 my-2 z-10 items-stretch">

            {/* LEFT MAIN FELT WING (lg:col-span-7): PLACE NUMBERS + COME + FIELD + DON'T PASS + PASS LINE / ODDS L-RAIL */}
            <div className="lg:col-span-7 bg-[#061826] border-2 border-cyan-700/80 rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between gap-2.5 shadow-2xl">
              <div className="flex items-stretch gap-2 flex-1">
                {/* Left Vertical Pass Line Rail */}
                <div
                  onClick={() => handleAddCrapsBet('passLine', crapsSelectedChip)}
                  className={`hidden sm:flex w-10 shrink-0 rounded-xl border-2 items-center justify-center cursor-pointer transition-all ${
                    (crapsBets.passLine || 0) > 0
                      ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                      : 'bg-[#061c16] border-emerald-700/70 text-emerald-300 hover:border-emerald-400'
                  }`}
                  title="Pass Line"
                >
                  <span className="text-[11px] font-black tracking-[0.25em] uppercase [writing-mode:vertical-rl] rotate-180 select-none">
                    PASS LINE
                  </span>
                </div>

                {/* Inner Table Surface: Top Place Boxes -> Come -> Field -> Don't Pass (non-crapless) */}
                <div className="flex-1 flex flex-col justify-between gap-2">
                  {/* TOP ROW: DON'T COME (classic/adv/rigged only) + PLACE NUMBERS */}
                  <div>
                    <div className="text-[10px] font-extrabold text-cyan-300 uppercase tracking-wider mb-1 flex items-center justify-between">
                      <span>{isCraplessCraps ? 'Place Numbers (Crapless 2–12)' : 'Place Numbers (Stays across rolls)'}</span>
                      <span className="text-[10px] text-cyan-400/80 font-normal">Max {money(currentCrapsTier.maxBet)}</span>
                    </div>
                    <div className={`grid gap-1.5 ${isCraplessCraps ? 'grid-cols-5 sm:grid-cols-10' : 'grid-cols-4 sm:grid-cols-7'}`}>
                      {!isCraplessCraps && (
                        <div
                          onClick={() => handleAddCrapsBet('dontCome', crapsSelectedChip)}
                          className={`p-1.5 rounded-xl border-2 flex flex-col items-center justify-between cursor-pointer transition-all shadow ${
                            (crapsBets.dontCome || 0) > 0
                              ? 'bg-rose-950 border-rose-400 text-white'
                              : 'bg-[#1c080b] border-rose-700/70 text-rose-200 hover:border-rose-400'
                          }`}
                        >
                          <span className="text-[10px] font-black uppercase text-center leading-tight text-rose-300">
                            Don't<br />Come
                          </span>
                          <span className="text-[8px] font-mono text-rose-300/80">{isAdvantage ? 'Bar 11' : 'Bar 12'}</span>
                          <input
                            type="text"
                            disabled={crapsRolling}
                            value={crapsInputTexts.dontCome ?? ((crapsBets.dontCome || 0) > 0 ? String(crapsBets.dontCome) : '0')}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => handleCrapsInputChange('dontCome', e.target.value)}
                            onBlur={() => handleCrapsInputBlur('dontCome')}
                            placeholder="0"
                            className="w-full mt-1 bg-black/50 border border-rose-500/40 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-400"
                          />
                        </div>
                      )}

                      {placeItems.map((item) => {
                        const wager = crapsBets[item.key] || 0;
                        const isPoint = crapsPoint === item.num;
                        return (
                          <div
                            key={item.key}
                            onClick={() => handleAddCrapsBet(item.key, crapsSelectedChip)}
                            className={`p-1.5 rounded-xl border-2 flex flex-col items-center justify-between cursor-pointer transition-all shadow relative ${
                              isPoint
                                ? 'bg-amber-950/80 border-amber-400 text-amber-300'
                                : wager > 0
                                ? 'bg-cyan-950 border-cyan-400 text-white'
                                : 'bg-[#081a28] border-cyan-800/70 text-cyan-200 hover:border-cyan-400'
                            }`}
                          >
                            {isPoint && (
                              <span className="absolute -top-2 bg-amber-400 text-black text-[8px] font-black px-1 rounded-full uppercase">
                                ON
                              </span>
                            )}
                            <span className="text-base sm:text-lg font-black font-mono leading-tight">{item.label}</span>
                            <span className="text-[9px] font-mono text-cyan-300 font-bold">{item.odds}</span>
                            <input
                              type="text"
                              disabled={crapsRolling}
                              value={crapsInputTexts[item.key] ?? (wager > 0 ? String(wager) : '0')}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => handleCrapsInputChange(item.key, e.target.value)}
                              onBlur={() => handleCrapsInputBlur(item.key)}
                              placeholder="0"
                              className="w-full mt-1 bg-black/50 border border-cyan-500/40 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-400"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* COME AREA */}
                  <div
                    onClick={() => handleAddCrapsBet('come', crapsSelectedChip)}
                    className={`px-3 py-2.5 rounded-xl border-2 flex items-center justify-between gap-2 cursor-pointer transition-all shadow ${
                      (crapsBets.come || 0) > 0
                        ? 'bg-rose-950/70 border-rose-400 text-white'
                        : 'bg-[#092030] border-cyan-700/70 text-cyan-100 hover:border-cyan-400'
                    }`}
                  >
                    <div>
                      <div className="font-black text-base tracking-[0.25em] uppercase text-rose-400">COME</div>
                      <div className="text-[10px] font-mono text-slate-300">
                        {isRigged
                          ? 'Wins 11 · Loses 2,3,7,12 · Otherwise sets Come point (1:1)'
                          : isCraplessCraps
                          ? 'Wins 7 · 2–6 & 8–12 set Come point (1:1)'
                          : isAdvantage
                          ? 'Wins 7/11 · Pushes 2 · Loses 3/12 (1:1)'
                          : 'Wins 7/11 · Loses 2/3/12 · Otherwise sets Come point (1:1)'}
                      </div>
                    </div>
                    <input
                      type="text"
                      disabled={crapsRolling}
                      value={crapsInputTexts.come ?? ((crapsBets.come || 0) > 0 ? String(crapsBets.come) : '0')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleCrapsInputChange('come', e.target.value)}
                      onBlur={() => handleCrapsInputBlur('come')}
                      placeholder="0"
                      className="w-24 shrink-0 bg-black/50 border border-cyan-500/40 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-1 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* FIELD BET */}
                  <div
                    onClick={() => handleAddCrapsBet('field', crapsSelectedChip)}
                    className={`px-3 py-2.5 rounded-xl border-2 flex items-center justify-between gap-2 cursor-pointer transition-all shadow ${
                      (crapsBets.field || 0) > 0
                        ? 'bg-amber-950 border-amber-400 text-white'
                        : 'bg-[#140f04] border-amber-600/60 text-amber-200 hover:border-amber-400'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-sm text-amber-300 tracking-wider uppercase">FIELD</span>
                        <span className="text-[10px] font-mono text-amber-200/80">(Single Roll)</span>
                      </div>
                      <div className="flex gap-1.5 text-[10px] font-mono font-bold flex-wrap">
                        <span className="bg-amber-500 text-black px-1.5 py-0.2 rounded-full">2 (2:1)</span>
                        <span className="bg-cyan-900 text-cyan-200 px-1.5 py-0.2 rounded">3 · 4 · 9 · 10 · 11 (1:1)</span>
                        <span className="bg-purple-600 text-white px-1.5 py-0.2 rounded-full">
                          {isUnfair ? '12 (2:1)' : '12 (3:1)'}
                        </span>
                      </div>
                    </div>
                    <input
                      type="text"
                      disabled={crapsRolling}
                      value={crapsInputTexts.field ?? ((crapsBets.field || 0) > 0 ? String(crapsBets.field) : '0')}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleCrapsInputChange('field', e.target.value)}
                      onBlur={() => handleCrapsInputBlur('field')}
                      placeholder="0"
                      className="w-24 shrink-0 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-1 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {/* DON'T PASS BAR (Hidden completely in Crapless Craps) */}
                  {!isCraplessCraps && (
                    <div
                      onClick={() => handleAddCrapsBet('dontPass', crapsSelectedChip)}
                      className={`px-3 py-2 rounded-xl border-2 flex items-center justify-between gap-2 cursor-pointer transition-all shadow ${
                        (crapsBets.dontPass || 0) > 0
                          ? 'bg-rose-950 border-rose-400 text-white'
                          : 'bg-[#1c080b] border-rose-800/70 text-rose-200 hover:border-rose-400'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-xs text-rose-300 uppercase tracking-wider">DON'T PASS BAR</span>
                          <span className="text-[10px] font-mono text-rose-400 font-bold">1:1</span>
                        </div>
                        <p className="text-[10px] text-slate-300">
                          {crapsPoint === null
                            ? isAdvantage
                              ? 'Win 2/3 · Push 11 · Lose 7/12 · Points 4-6, 8-10'
                              : 'Win 2/3 · Push 12 · Lose 7/11 · Points 4-6, 8-10'
                            : `Win on 7 · Lose on ${crapsPoint}`}
                        </p>
                      </div>
                      <input
                        type="text"
                        disabled={crapsRolling}
                        value={crapsInputTexts.dontPass ?? ((crapsBets.dontPass || 0) > 0 ? String(crapsBets.dontPass) : '0')}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleCrapsInputChange('dontPass', e.target.value)}
                        onBlur={() => handleCrapsInputBlur('dontPass')}
                        placeholder="0"
                        className="w-24 shrink-0 bg-black/50 border border-rose-500/40 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-1 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* BOTTOM RAIL: PASS LINE + FREE ODDS + LAYING ODDS (non-crapless) */}
              <div className={`grid gap-2 ${isCraplessCraps ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'}`}>
                <div
                  onClick={() => handleAddCrapsBet('passLine', crapsSelectedChip)}
                  className={`p-2.5 rounded-xl border-2 flex flex-col justify-between cursor-pointer transition-all shadow ${
                    (crapsBets.passLine || 0) > 0
                      ? 'bg-emerald-950 border-emerald-400 text-white'
                      : 'bg-[#061c16] border-emerald-700/70 text-emerald-200 hover:border-emerald-400'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-black text-xs text-emerald-300 uppercase">PASS LINE</span>
                    <span className="text-[10px] font-mono text-emerald-400 font-bold">1:1</span>
                  </div>
                  <p className="text-[9px] text-slate-300 my-1 leading-tight">
                    {crapsPoint === null
                      ? isRigged
                        ? 'Win 11 · Lose 2,3,7,12 · Points 4-6, 8-10'
                        : isCraplessCraps
                        ? 'Win 7 · Points 2-6, 8-12'
                        : isAdvantage
                        ? 'Win 7/11 · Push 2 · Lose 3/12'
                        : 'Win 7/11 · Lose 2/3/12'
                      : `Win on ${crapsPoint} · Lose on 7`}
                  </p>
                  <input
                    type="text"
                    disabled={crapsRolling}
                    value={crapsInputTexts.passLine ?? ((crapsBets.passLine || 0) > 0 ? String(crapsBets.passLine) : '0')}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleCrapsInputChange('passLine', e.target.value)}
                    onBlur={() => handleCrapsInputBlur('passLine')}
                    placeholder="0"
                    className="w-full bg-black/50 border border-emerald-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div
                  onClick={() => {
                    if (!isRigged && crapsPoint !== null) handleAddCrapsBet('takeOdds', crapsSelectedChip);
                  }}
                  className={`p-2.5 rounded-xl border-2 flex flex-col justify-between transition-all shadow ${
                    isRigged || crapsPoint === null
                      ? 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-800'
                      : (crapsBets.takeOdds || 0) > 0
                      ? 'bg-amber-950 border-amber-400 text-white cursor-pointer'
                      : 'bg-[#1a1406] border-amber-700/60 text-amber-200 hover:border-amber-400 cursor-pointer'
                  }`}
                >
                  <div className="flex justify-between items-center gap-1">
                    <span className="font-black text-xs text-amber-300 uppercase">FREE ODDS</span>
                    <span className="text-[9px] font-mono text-amber-400 font-bold">
                      {isRigged
                        ? 'Disabled'
                        : crapsPoint === 2 || crapsPoint === 12
                        ? '6:1 (2.5x)'
                        : crapsPoint === 3 || crapsPoint === 11
                        ? '3:1 (3x)'
                        : crapsPoint === 4 || crapsPoint === 10
                        ? '2:1 (3x)'
                        : crapsPoint === 5 || crapsPoint === 9
                        ? '3:2 (4x)'
                        : '6:5 (5x)'}
                    </span>
                  </div>
                  <p className="text-[9px] text-slate-400 my-1 leading-tight">
                    {isRigged ? 'Disabled in Rigged Mode' : crapsPoint === null ? 'Available once Point is ON' : 'Behind Pass Line'}
                  </p>
                  <input
                    type="text"
                    disabled={isRigged || crapsRolling || crapsPoint === null}
                    value={isRigged ? '0' : (crapsInputTexts.takeOdds ?? ((crapsBets.takeOdds || 0) > 0 ? String(crapsBets.takeOdds) : '0'))}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleCrapsInputChange('takeOdds', e.target.value)}
                    onBlur={() => handleCrapsInputBlur('takeOdds')}
                    placeholder="0"
                    className="w-full bg-black/50 border border-amber-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                  />
                </div>

                {!isCraplessCraps && (
                  <div
                    onClick={() => {
                      if (!isRigged && crapsPoint !== null) handleAddCrapsBet('layOdds', crapsSelectedChip);
                    }}
                    className={`p-2.5 rounded-xl border-2 flex flex-col justify-between transition-all shadow ${
                      isRigged || crapsPoint === null
                        ? 'opacity-40 cursor-not-allowed bg-slate-900 border-slate-800'
                        : (crapsBets.layOdds || 0) > 0
                        ? 'bg-purple-950 border-purple-400 text-white cursor-pointer'
                        : 'bg-[#180624] border-purple-700/60 text-purple-200 hover:border-purple-400 cursor-pointer'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-1">
                      <span className="font-black text-xs text-purple-300 uppercase">LAYING ODDS</span>
                      <span className="text-[9px] font-mono text-purple-400 font-bold">
                        {isRigged
                          ? 'Disabled'
                          : crapsPoint === 4 || crapsPoint === 10
                          ? '1:2'
                          : crapsPoint === 5 || crapsPoint === 9
                          ? '2:3'
                          : '5:6'}
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-400 my-1 leading-tight">
                      {isRigged ? 'Disabled in Rigged Mode' : crapsPoint === null ? 'Available once Point is ON' : "Behind Don't Pass"}
                    </p>
                    <input
                      type="text"
                      disabled={isRigged || crapsRolling || crapsPoint === null}
                      value={isRigged ? '0' : (crapsInputTexts.layOdds ?? ((crapsBets.layOdds || 0) > 0 ? String(crapsBets.layOdds) : '0'))}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleCrapsInputChange('layOdds', e.target.value)}
                      onBlur={() => handleCrapsInputBlur('layOdds')}
                      placeholder="0"
                      className="w-full bg-black/50 border border-purple-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-50"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT / CENTER COLUMN (lg:col-span-5): ALL SMALL / MAKE 'EM ALL / ALL TALL ON TOP OVER CENTER PROP BOX */}
            <div className="lg:col-span-5 bg-[#061826] border-2 border-cyan-700/80 rounded-2xl p-2.5 sm:p-3 flex flex-col justify-between gap-2.5 shadow-2xl">
              {/* TOP: ALL SMALL | MAKE 'EM ALL | ALL TALL */}
              <div>
                <div className="text-[10px] font-extrabold text-purple-300 uppercase tracking-wider mb-1 flex justify-between">
                  <span>Bonus Craps (Before 7)</span>
                  <span className="text-[10px] text-purple-300/80 font-normal">Max {money(currentCrapsTier.minBet * 5)}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'ALL SMALL', sub: '2–6', odds: '30:1', key: 'allSmall', nums: [2, 3, 4, 5, 6] },
                    { label: "MAKE 'EM ALL", sub: '2–12', odds: '150:1', key: 'makeEmAll', nums: [2, 3, 4, 5, 6, 8, 9, 10, 11, 12] },
                    { label: 'ALL TALL', sub: '8–12', odds: '30:1', key: 'allTall', nums: [8, 9, 10, 11, 12] },
                  ].map((bBet) => {
                    const wager = crapsBets[bBet.key] || 0;
                    const hitCount = bBet.nums.filter((n) => crapsHitsTracker.has(n)).length;
                    return (
                      <div
                        key={bBet.key}
                        onClick={() => handleAddCrapsBet(bBet.key, crapsSelectedChip)}
                        className={`p-2 rounded-xl border-2 flex flex-col items-center justify-between gap-1 cursor-pointer transition-all shadow ${
                          wager > 0
                            ? 'bg-purple-950 border-purple-400 text-white'
                            : 'bg-[#12081f] border-purple-800/70 text-purple-200 hover:border-purple-400'
                        }`}
                      >
                        <span className="text-[10px] font-black text-purple-200 text-center leading-tight">{bBet.label}</span>
                        <div className="flex items-center gap-1 text-[9px] font-mono">
                          <span className="text-amber-300 font-bold">{bBet.odds}</span>
                          <span className="text-slate-400">({hitCount}/{bBet.nums.length})</span>
                        </div>
                        <input
                          type="text"
                          disabled={crapsRolling}
                          value={crapsInputTexts[bBet.key] ?? (wager > 0 ? String(wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleCrapsInputChange(bBet.key, e.target.value)}
                          onBlur={() => handleCrapsInputBlur(bBet.key)}
                          placeholder="0"
                          className="w-full bg-black/50 border border-purple-500/40 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* CENTER PROP BOX STACK: ANY 7 -> 2x2 HARDWAYS -> 11/3 & 2/12 -> HORN -> ANY CRAPS */}
              <div className="bg-[#091522] border-2 border-amber-700/60 rounded-xl p-2 flex flex-col gap-1.5 flex-1 justify-between">
                <div className="flex items-center justify-between text-[10px] font-extrabold text-amber-300 uppercase tracking-wider">
                  <span>Center Propositions</span>
                  <span className="text-[9px] text-amber-300/80 font-normal">Max {money(currentCrapsTier.minBet * 10)}</span>
                </div>

                {/* ANY 7 TOP BAR */}
                <div
                  onClick={() => handleAddCrapsBet('propSeven', crapsSelectedChip)}
                  className={`px-2.5 py-1.5 rounded-lg border-2 flex items-center justify-between gap-2 cursor-pointer transition-all ${
                    (crapsBets.propSeven || 0) > 0
                      ? 'bg-rose-950 border-rose-400 text-white'
                      : 'bg-[#1a0a0d] border-rose-700/70 text-rose-200 hover:border-rose-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-black text-xs text-rose-300 uppercase">SEVEN (Any 7)</span>
                    <span className="text-[10px] font-mono font-bold text-amber-300">4:1</span>
                  </div>
                  <input
                    type="text"
                    disabled={crapsRolling}
                    value={crapsInputTexts.propSeven ?? ((crapsBets.propSeven || 0) > 0 ? String(crapsBets.propSeven) : '0')}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleCrapsInputChange('propSeven', e.target.value)}
                    onBlur={() => handleCrapsInputBlur('propSeven')}
                    placeholder="0"
                    className="w-20 bg-black/50 border border-rose-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* HARDWAYS 2x2 GRID */}
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: 'Hard 4 (2+2)', odds: '7:1', key: 'hard4' },
                    { label: 'Hard 10 (5+5)', odds: '7:1', key: 'hard10' },
                    { label: 'Hard 6 (3+3)', odds: '9:1', key: 'hard6' },
                    { label: 'Hard 8 (4+4)', odds: '9:1', key: 'hard8' },
                  ].map((hw) => {
                    const wager = crapsBets[hw.key] || 0;
                    return (
                      <div
                        key={hw.key}
                        onClick={() => handleAddCrapsBet(hw.key, crapsSelectedChip)}
                        className={`p-2 rounded-lg border-2 flex flex-col justify-between gap-1 cursor-pointer transition-all ${
                          wager > 0
                            ? 'bg-cyan-950 border-cyan-400 text-white'
                            : 'bg-[#081a28] border-cyan-800/70 text-cyan-200 hover:border-cyan-400'
                        }`}
                      >
                        <div className="flex justify-between items-center text-[11px] font-bold">
                          <span>{hw.label}</span>
                          <span className="font-mono text-amber-300">{hw.odds}</span>
                        </div>
                        <input
                          type="text"
                          disabled={crapsRolling}
                          value={crapsInputTexts[hw.key] ?? (wager > 0 ? String(wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleCrapsInputChange(hw.key, e.target.value)}
                          onBlur={() => handleCrapsInputBlur(hw.key)}
                          placeholder="0"
                          className="w-full bg-black/50 border border-cyan-500/40 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* 11 or 3 & 2 or 12 */}
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { label: '11 or 3', odds: '15:1', key: 'prop11or3' },
                    { label: '2 or 12', odds: '30:1', key: 'prop2or12' },
                  ].map((pr) => {
                    const wager = crapsBets[pr.key] || 0;
                    return (
                      <div
                        key={pr.key}
                        onClick={() => handleAddCrapsBet(pr.key, crapsSelectedChip)}
                        className={`p-2 rounded-lg border-2 flex flex-col justify-between gap-1 cursor-pointer transition-all ${
                          wager > 0
                            ? 'bg-amber-950 border-amber-400 text-white'
                            : 'bg-[#181105] border-amber-700/60 text-amber-200 hover:border-amber-400'
                        }`}
                      >
                        <div className="flex justify-between items-center text-[11px] font-bold">
                          <span>{pr.label}</span>
                          <span className="font-mono text-amber-300">{pr.odds}</span>
                        </div>
                        <input
                          type="text"
                          disabled={crapsRolling}
                          value={crapsInputTexts[pr.key] ?? (wager > 0 ? String(wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleCrapsInputChange(pr.key, e.target.value)}
                          onBlur={() => handleCrapsInputBlur(pr.key)}
                          placeholder="0"
                          className="w-full bg-black/50 border border-amber-500/40 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* HORN BET */}
                <div
                  onClick={() => handleAddCrapsBet('horn', crapsSelectedChip)}
                  className={`px-2.5 py-1.5 rounded-lg border-2 flex items-center justify-between gap-2 cursor-pointer transition-all ${
                    (crapsBets.horn || 0) > 0
                      ? 'bg-amber-950 border-amber-400 text-white'
                      : 'bg-[#1f1604] border-amber-500/70 text-amber-200 hover:border-amber-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-black text-xs text-amber-300 uppercase">HORN BET (2,3,11,12)</span>
                      <span className="text-[9px] font-mono bg-amber-500 text-black px-1 rounded font-bold">x4 Split</span>
                    </div>
                    <div className="text-[9px] text-slate-300">Auto-rounds to multiple of 4</div>
                  </div>
                  <input
                    type="text"
                    disabled={crapsRolling}
                    value={crapsInputTexts.horn ?? ((crapsBets.horn || 0) > 0 ? String(crapsBets.horn) : '0')}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleCrapsInputChange('horn', e.target.value)}
                    onBlur={() => handleCrapsInputBlur('horn')}
                    placeholder="0"
                    className="w-20 shrink-0 bg-black/50 border border-amber-500/50 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* ANY CRAPS BOTTOM BAR */}
                <div
                  onClick={() => handleAddCrapsBet('propCraps', crapsSelectedChip)}
                  className={`px-2.5 py-1.5 rounded-lg border-2 flex items-center justify-between gap-2 cursor-pointer transition-all ${
                    (crapsBets.propCraps || 0) > 0
                      ? 'bg-amber-950 border-amber-400 text-white'
                      : 'bg-[#181105] border-amber-700/70 text-amber-200 hover:border-amber-400'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-black text-xs text-amber-300 uppercase">ANY CRAPS (2, 3, 12)</span>
                    <span className="text-[10px] font-mono font-bold text-amber-300">7:1</span>
                  </div>
                  <input
                    type="text"
                    disabled={crapsRolling}
                    value={crapsInputTexts.propCraps ?? ((crapsBets.propCraps || 0) > 0 ? String(crapsBets.propCraps) : '0')}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleCrapsInputChange('propCraps', e.target.value)}
                    onBlur={() => handleCrapsInputBlur('propCraps')}
                    placeholder="0"
                    className="w-20 bg-black/50 border border-amber-500/40 rounded text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>
            </div>

          </div>

          {/* BOTTOM CONTROL BAR: CHIP SELECTOR, CLEARS & ROLL DICE BUTTON */}
          <div className="mt-4 pt-4 border-t border-cyan-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 z-10">
            
            {/* CHIP SELECTOR */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-cyan-300 uppercase">Select Chip:</span>
              {currentCrapsTier.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={crapsRolling}
                  onClick={() => setCrapsSelectedChip(chip)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow ${
                    crapsSelectedChip === chip
                      ? 'bg-amber-400 text-black border-2 border-amber-300 scale-105'
                      : 'bg-cyan-950 hover:bg-cyan-900 text-cyan-200 border border-cyan-700/60'
                  }`}
                >
                  {money(chip)}
                </button>
              ))}
              <button
                type="button"
                disabled={crapsRolling}
                onClick={() => setCrapsSelectedChip('max')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow ${
                  crapsSelectedChip === 'max'
                    ? 'bg-amber-400 text-black border-2 border-amber-300 scale-105'
                    : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border border-rose-500/60'
                }`}
              >
                MAX
              </button>
              <button
                type="button"
                disabled={crapsRolling}
                onClick={() => setCrapsSelectedChip('clear')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer shadow ${
                  crapsSelectedChip === 'clear'
                    ? 'bg-rose-500 text-white border-2 border-rose-300 scale-105'
                    : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-700/60'
                }`}
              >
                CLEAR
              </button>
            </div>

            {/* BET CONTROLS & ROLL BUTTON */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleClearSingleRollBets}
                disabled={crapsRolling}
                className="px-3 py-1.5 rounded-xl bg-purple-950 hover:bg-purple-900 border border-purple-700/60 text-purple-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Clear Single-Roll
              </button>

              <button
                type="button"
                onClick={handleRebetCraps}
                disabled={
                  crapsRolling ||
                  Object.values(crapsLastBets).reduce((s, v) => s + v, 0) === 0 ||
                  (isMultiplayer && mpStage === 'wager' && mpCrapsBettingMode !== 'editing_player')
                }
                className="px-3 py-1.5 rounded-xl bg-cyan-950 hover:bg-cyan-900 border border-cyan-700/60 text-cyan-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Same Bet <Key>S</Key>
              </button>

              <button
                type="button"
                onClick={handleClearAllCrapsBets}
                disabled={crapsRolling}
                className="px-3 py-1.5 rounded-xl bg-rose-950 hover:bg-rose-900 border border-rose-700/60 text-rose-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Clear All
              </button>

              <button
                type="button"
                onClick={handleRollCraps}
                disabled={
                  crapsRolling ||
                  (isMultiplayer
                    ? (mpStage === 'wager'
                        ? mpCrapsBettingMode !== 'editing_player'
                        : activeBettors.reduce((sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0), 0) <= 0)
                    : Object.values(crapsBets).reduce((s, v) => s + v, 0) <= 0)
                }
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
              >
                <Play size={18} />
                {crapsRolling ? (
                  'Shooter Rolling...'
                ) : isMultiplayer ? (
                  mpStage === 'wager' ? (
                    mpCrapsBettingMode === 'editing_player' ? (
                      <>Done Adjusting Bets ✓</>
                    ) : (
                      <>Select Player Above</>
                    )
                  ) : (
                    <>Shooter Roll Dice 🎲</>
                  )
                ) : (
                  'Roll Dice 🎲'
                )}
              </button>
            </div>

          </div>

        </div>
  );
}
