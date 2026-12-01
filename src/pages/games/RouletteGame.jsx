import { Key } from '@/lib/shortcut';
import React from 'react';
import { AMERICAN_ROULETTE_NUMBERS, NO_ZERO_ROULETTE_NUMBERS, RED_NUMBERS, ROULETTE_NUMBERS, TRIPLE_ZERO_ROULETTE_NUMBERS, getCornerNums, getHorizSplitNums, getSixLineNums, getStraightNum, getStreetNums, getVertSplitNums, isRedNumber } from '@/lib/casino/roulette';
import { Play } from 'lucide-react';

export default function RouletteGame({ ctx }) {
  const { activeBettors, currentRouletteTier, getRouletteBetKey, getRouletteMaxBet, handleClearRouletteBets, handleDirectRouletteBetBlur, handleDirectRouletteBetChange, handlePlaceRouletteBet, handleRebetRoulette, handleSpinRoulette, isAdvantage, isMultiplayer, isRigged: isRiggedProp, isUnfair: isUnfairProp, lastRouletteBets, money, mpCurrentBetIndex, mpPendingRouletteResults, mpStage, mpWagersPerPlayer, rouletteBets, rouletteError, rouletteHistory, rouletteInputTexts, rouletteResultBanner, rouletteSelectedChip, rouletteSpinning, rouletteWheel, rouletteVariant, setRouletteWheel, challengeMode, challengeWonNumbers, setMpPendingRouletteResults, setRouletteSelectedChip, updateMpRoundSettlement, wheelAngle, winningNumber } = ctx;

  // A challenge run may switch wheels mid-session, so the felt, the paytable and the
  // wheel all follow the variant in play instead of the mode's own house rules.
  const wheelVariant = isAdvantage
    ? 'single'
    : rouletteVariant
    ? rouletteVariant
    : isRiggedProp
    ? 'triple'
    : isUnfairProp
    ? 'double'
    : 'single';
  const isRigged = isRiggedProp || wheelVariant === 'triple';
  const isUnfair = isUnfairProp || (!isRigged && wheelVariant === 'double');

  // A challenge only counts a straight-up the first time it wins, so those spots lock out.
  const lockedNumbers = new Set((challengeMode ? challengeWonNumbers || [] : []).map(String));
  const isStraightLocked = (num) => lockedNumbers.has(String(num));

  return (
        /* ============================================================== */
        /* GAME VIEW 2: EUROPEAN ROULETTE FELT                            */
        /* ============================================================== */
        <div className="max-w-6xl mx-auto w-full my-4 flex-1 rounded-3xl bg-gradient-to-b from-[#180e29] via-[#110822] to-[#080412] border-8 border-[#321752] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-4 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          {rouletteError && (
            <div className="mb-3 p-2.5 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
              ⚠️ {rouletteError}
            </div>
          )}
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 my-2 z-10">
            <div className="flex flex-col items-center gap-3 shrink-0">
              <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
                <div
                  className="w-full h-full rounded-full border-4 border-amber-400 shadow-2xl transition-all duration-[3500ms] cubic-bezier(0.15, 0.85, 0.35, 1.05)"
                  style={{ transform: `rotate(${wheelAngle}deg)` }}
                >
                  {(() => {
                    const activeWheelNumbers = isAdvantage
                      ? NO_ZERO_ROULETTE_NUMBERS
                      : wheelVariant === 'triple'
                      ? TRIPLE_ZERO_ROULETTE_NUMBERS
                      : wheelVariant === 'double'
                      ? AMERICAN_ROULETTE_NUMBERS
                      : ROULETTE_NUMBERS;
                    const pocketCount = activeWheelNumbers.length;
                    return (
                      <svg viewBox="0 0 100 100" className="w-full h-full rounded-full">
                        <circle cx="50" cy="50" r="48" fill="#080412" stroke="#f59e0b" strokeWidth="2" />
                        {activeWheelNumbers.map((num, i) => {
                          const angle = (i * 360) / pocketCount;
                          const rad = (angle * Math.PI) / 180;
                          const color = (num === 0 || num === '00' || num === '000') ? '#10b981' : isRedNumber(num) ? '#dc2626' : '#18181b';

                          return (
                            <g key={String(num)}>
                              <path
                                d={`M 50 50 L ${50 + 46 * Math.sin(((i - 0.5) * 360 / pocketCount) * Math.PI / 180)} ${50 - 46 * Math.cos(((i - 0.5) * 360 / pocketCount) * Math.PI / 180)} A 46 46 0 0 1 ${50 + 46 * Math.sin(((i + 0.5) * 360 / pocketCount) * Math.PI / 180)} ${50 - 46 * Math.cos(((i + 0.5) * 360 / pocketCount) * Math.PI / 180)} Z`}
                                fill={color}
                                stroke="#3f3f46"
                                strokeWidth="0.5"
                              />
                              <text
                                x={50 + 36 * Math.sin(rad)}
                                y={50 - 36 * Math.cos(rad)}
                                fill="#ffffff"
                                fontSize={pocketCount > 37 ? '2.8' : '3.5'}
                                fontWeight="bold"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                transform={`rotate(${angle}, ${50 + 36 * Math.sin(rad)}, ${50 - 36 * Math.cos(rad)})`}
                              >
                                {num}
                              </text>
                            </g>
                          );
                        })}
                        <circle cx="50" cy="50" r="16" fill="#180e29" stroke="#f59e0b" strokeWidth="1.5" />
                      </svg>
                    );
                  })()}
                </div>

                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-4 h-5 bg-amber-400 border border-amber-600 shadow-xl z-20 polygon-triangle clip-triangle" style={{ clipPath: 'polygon(50% 100%, 0 0, 100% 0)' }} />
              </div>

              {challengeMode && !isAdvantage && (
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#120824]/90 border border-purple-800/80">
                  {[
                    { id: 'single', label: 'Single 0' },
                    { id: 'double', label: 'Double 00' },
                    { id: 'triple', label: 'Triple 000' },
                  ].map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setRouletteWheel?.(w.id)}
                      disabled={rouletteSpinning}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wide border transition-colors cursor-pointer disabled:opacity-40 ${
                        rouletteWheel === w.id
                          ? 'bg-amber-400 text-black border-amber-300'
                          : 'bg-purple-950/70 text-purple-200 border-purple-800 hover:bg-purple-900'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleSpinRoulette}
                disabled={(mpStage === 'wager' && rouletteBets.length === 0) || rouletteSpinning}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-xs shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-1.5"
              >
                <Play size={16} />
                {rouletteSpinning ? 'Spinning...' : 'Spin Wheel 🎲'}
              </button>
            </div>

            <div className="flex-1 text-center md:text-left space-y-3">
              <div className="bg-[#120824]/90 border border-purple-800/80 rounded-2xl p-3 space-y-2 text-xs">
                <div className="text-amber-300 font-black uppercase tracking-wider text-[11px] pb-1 border-b border-purple-800 flex justify-between items-center">
                  <span>{(challengeMode && !isAdvantage ? (rouletteWheel === 'triple' ? 'Triple Zero Roulette (0, 00 & 000)' : rouletteWheel === 'double' ? 'American Roulette (0 & 00)' : 'European Roulette (0)') : isRigged ? 'Triple Zero Roulette (0, 00 & 000)' : isUnfair ? 'American Roulette (0 & 00)' : 'European Roulette (0)')} Payouts & Limits</span>
                  <span className="text-emerald-400 font-mono text-[10px]">Tier: {currentRouletteTier.name} ({money(currentRouletteTier.minBet)}-{money(currentRouletteTier.maxBet)})</span>
                </div>
                <div className="grid grid-cols-1 gap-1 text-[11px] font-mono">
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Straight ({isRigged ? '32:1' : '35:1'})</span>
                    <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('straight'))}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Split (17:1)</span>
                    <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('split'))}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Street / Trio{isRigged ? ' / Green' : ''} (11:1)</span>
                    <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('street'))}</span>
                  </div>
                  {isUnfair ? (
                    <>
                      <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                        <span>Corner (8:1)</span>
                        <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('corner'))}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                        <span className="text-amber-300 font-bold">{isRigged ? 'Basket (0-00-000-1-2-3) (6:1)' : 'Basket (0-00-1-2-3) (6:1)'}</span>
                        <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('basket'))}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                      <span>{isAdvantage ? 'Corner (8:1)' : 'Corner / First 4 (8:1)'}</span>
                      <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('corner'))}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Six Line (5:1)</span>
                    <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('sixline'))}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300 border-b border-purple-900/40 pb-0.5">
                    <span>Dozen / Column (2:1)</span>
                    <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('dozen'))}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-300">
                    <span>Even Money (1:1)</span>
                    <span className="text-amber-300 font-bold">Max: {money(getRouletteMaxBet('evenmoney'))}</span>
                  </div>
                </div>
              </div>

              {winningNumber !== null && (
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-2xl text-white shadow-2xl border-2 ${
                    winningNumber === 0 || winningNumber === '00' || winningNumber === '000' ? 'bg-emerald-600 border-emerald-400' : isRedNumber(winningNumber) ? 'bg-red-600 border-red-400' : 'bg-slate-900 border-slate-600'
                  }`}>
                    {winningNumber}
                  </div>
                  <div>
                    <div className="text-base font-black text-amber-300">
                      {winningNumber === 0 ? 'Green Zero' : winningNumber === '00' ? 'Green Double Zero' : winningNumber === '000' ? 'Green Triple Zero' : isRedNumber(winningNumber) ? 'Red' : 'Black'}
                    </div>
                    <div className="text-xs text-slate-300 font-mono">
                      {winningNumber === 0 || winningNumber === '00' || winningNumber === '000'
                        ? 'Zero'
                        : `${Number(winningNumber) % 2 === 0 ? 'Even' : 'Odd'} · ${Number(winningNumber) <= 18 ? 'Low (1-18)' : 'High (19-36)'}`}
                    </div>
                  </div>
                </div>
              )}

              {rouletteResultBanner && (
                <div className={`p-3.5 rounded-2xl border text-sm font-black shadow-xl flex flex-col items-center gap-2 ${
                  rouletteResultBanner.type === 'win'
                    ? 'bg-amber-400 text-black border-amber-300'
                    : rouletteResultBanner.type === 'loss'
                    ? 'bg-rose-950 text-rose-200 border-rose-500'
                    : 'bg-purple-950 text-purple-200 border-purple-500'
                }`}>
                  <div>{rouletteResultBanner.text}</div>
                  {isMultiplayer && mpPendingRouletteResults && (
                    <button
                      type="button"
                      onClick={() => {
                        updateMpRoundSettlement(mpPendingRouletteResults);
                        setMpPendingRouletteResults(null);
                      }}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black text-xs hover:brightness-110 cursor-pointer shadow-lg animate-pulse"
                    >
                      View Leaderboard →
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RECENT NUMBERS MARQUEE (LAST 18 HIT NUMBERS) */}
          <div className="my-2 z-10 bg-[#120921] p-3 rounded-2xl border border-purple-800/80 shadow-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-black text-purple-300 uppercase tracking-wider">Recent (Last 18):</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5">
              {rouletteHistory.length === 0 ? (
                <span className="text-[10px] text-slate-500 italic font-mono">No spins recorded yet</span>
              ) : (
                rouletteHistory.map((num, i) => {
                  const isZero = num === 0 || num === '00' || num === '000';
                  const isRed = isRedNumber(num);
                  return (
                    <div
                      key={i}
                      className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs text-white shadow shrink-0 border-2 transition-transform hover:scale-110 ${
                        isZero
                          ? 'bg-emerald-600 border-emerald-400'
                          : isRed
                          ? 'bg-red-600 border-red-400 shadow-[0_0_8px_rgba(239,68,68,0.4)]'
                          : 'bg-slate-950 border-slate-700'
                      }`}
                      title={`Spin #${rouletteHistory.length - i}: ${num} (${isZero ? 'Green' : isRed ? 'Red' : 'Black'})`}
                    >
                      {num}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ALL PLAYERS ROULETTE BETS DISPLAY IN MULTIPLAYER REVEAL STAGE */}
          {isMultiplayer && mpStage === 'reveal' && (
            <div className="my-2 z-10 bg-[#130724] p-3.5 rounded-2xl border border-purple-500/60 shadow-xl space-y-2">
              <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center border-b border-purple-900/40 pb-1">
                All Players Placed Bets — Ready to Spin Wheel!
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                {activeBettors.map((p) => {
                  const pBets = mpWagersPerPlayer[p.id] || [];
                  const playerTotal = pBets.reduce((s, b) => s + b.wager, 0);
                  const betItems = pBets.map((b) => `${b.label}: ${money(b.wager)}`);
                  return (
                    <div key={p.id} className="bg-[#1b0a33] p-2.5 rounded-xl border border-purple-800/60 flex flex-col gap-1">
                      <div className="flex justify-between font-bold text-white border-b border-purple-900/40 pb-0.5">
                        <span>{p.name}:</span>
                        <span className="text-amber-300 font-extrabold">{money(playerTotal)}</span>
                      </div>
                      <div className="text-[11px] text-purple-200/90 leading-tight">
                        {betItems.length > 0 ? betItems.join(' · ') : 'No bets'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ROULETTE GRID */}
          <div className="my-2 z-10 overflow-x-auto">
            <div className="min-w-[760px] bg-[#0d0718] p-4 rounded-3xl border-2 border-purple-500/50 shadow-2xl space-y-3">
              <div className="flex border-2 border-purple-400/80 rounded-2xl overflow-hidden font-mono text-sm font-bold relative bg-purple-950/40">
                {/* 0 / 00 / 000 COLUMN */}
                <div className={`bg-emerald-900 border-r-2 border-purple-400/80 flex-col justify-between relative p-1 ${isAdvantage ? 'hidden' : 'flex'} ${isRigged ? 'w-36' : isUnfair ? 'w-24' : 'w-20'}`}>
                  <div className="relative h-[208px] flex flex-col">
                    {isRigged ? (
                      <div className="flex-1 flex flex-row gap-1 h-full">
                        {/* LEFT SUB-COLUMN: 000 */}
                        <div className="w-1/2 h-full flex flex-col">
                          <button
                            type="button"
                            onClick={() => handlePlaceRouletteBet('straight', ['000'], 'Triple Zero (000)')}
                            disabled={isStraightLocked('000')}
                            className={`flex-1 w-full h-full bg-emerald-800/90 hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-400/50 ${isStraightLocked('000') ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                          >
                            <span className="text-sm tracking-wider">000</span>
                            {(() => {
                              const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Triple Zero (000)');
                              return b ? (
                                <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                  {b.wager}
                                </span>
                              ) : null;
                            })()}
                          </button>
                        </div>

                        {/* RIGHT SUB-COLUMN: 00 (top) & 0 (bottom) */}
                        <div className="w-1/2 h-full flex flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePlaceRouletteBet('straight', ['00'], 'Double Zero (00)')}
                            disabled={isStraightLocked('00')}
                            className={`flex-1 w-full hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-500/40 ${isStraightLocked('00') ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                          >
                            <span>00</span>
                            {(() => {
                              const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Double Zero (00)');
                              return b ? (
                                <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                  {b.wager}
                                </span>
                              ) : null;
                            })()}
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePlaceRouletteBet('straight', [0], 'Zero (0)')}
                            disabled={isStraightLocked('0')}
                            className={`flex-1 w-full hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-500/40 ${isStraightLocked('0') ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                          >
                            <span>0</span>
                            {(() => {
                              const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Zero (0)');
                              return b ? (
                                <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                  {b.wager}
                                </span>
                              ) : null;
                            })()}
                          </button>
                        </div>
                      </div>
                    ) : isUnfair ? (
                      <div className="flex-1 flex flex-col gap-2 h-full">
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('straight', ['00'], 'Double Zero (00)')}
                          disabled={isStraightLocked('00')}
                          className={`flex-1 w-full hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-500/40 ${isStraightLocked('00') ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                        >
                          <span>00</span>
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Double Zero (00)');
                            return b ? (
                              <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                {b.wager}
                              </span>
                            ) : null;
                          })()}
                        </button>

                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('straight', [0], 'Zero (0)')}
                          disabled={isStraightLocked('0')}
                          className={`flex-1 w-full hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-500/40 ${isStraightLocked('0') ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                        >
                          <span>0</span>
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Zero (0)');
                            return b ? (
                              <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                {b.wager}
                              </span>
                            ) : null;
                          })()}
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePlaceRouletteBet('straight', [0], 'Zero (0)')}
                        disabled={isStraightLocked('0')}
                        className={`flex-1 w-full h-full hover:bg-emerald-700 text-white font-black flex items-center justify-center cursor-pointer relative rounded border border-emerald-500/40 ${isStraightLocked('0') ? 'opacity-40 grayscale cursor-not-allowed' : ''}`}
                      >
                        <span>0</span>
                        {(() => {
                          const b = rouletteBets.find((bet) => bet.type === 'straight' && bet.label === 'Zero (0)');
                          return b ? (
                            <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                              {b.wager}
                            </span>
                          ) : null;
                        })()}
                      </button>
                    )}

                    {/* SPLIT & TRIO BUTTONS CENTERED ON BORDER / INTERSECTIONS */}
                    {isRigged ? (
                      <>
                        {/* Split 000/00 between left and right column (top half) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', ['000', '00'], 'Split 000-00')}
                          className="absolute top-[52px] left-[50%] -translate-x-1/2 -translate-y-1/2 w-8 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[6px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 000-00 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 000-00');
                            return b ? `${b.wager}` : '000/00';
                          })()}
                        </button>

                        {/* Split 000/0 between left and right column (bottom half) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', ['000', 0], 'Split 000-0')}
                          className="absolute top-[156px] left-[50%] -translate-x-1/2 -translate-y-1/2 w-8 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[6px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 000-0 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 000-0');
                            return b ? `${b.wager}` : '000/0';
                          })()}
                        </button>

                        {/* Split 00/3 (centered on Row 3: 32px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', ['00', 3], 'Split 00-3')}
                          className="absolute top-[32px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-7 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 00-3 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 00-3');
                            return b ? `${b.wager}` : '00/3';
                          })()}
                        </button>

                        {/* Split 00/2 (centered on Row 2: 86px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', ['00', 2], 'Split 00-2')}
                          className="absolute top-[86px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-7 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 00-2 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 00-2');
                            return b ? `${b.wager}` : '00/2';
                          })()}
                        </button>

                        {/* Split 0/2 (centered on Row 2: 122px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 2], 'Split 0-2')}
                          className="absolute top-[122px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-2 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-2');
                            return b ? `${b.wager}` : '0/2';
                          })()}
                        </button>

                        {/* Split 0/1 (centered on Row 1: 176px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 1], 'Split 0-1')}
                          className="absolute top-[176px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-1 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-1');
                            return b ? `${b.wager}` : '0/1';
                          })()}
                        </button>
                      </>
                    ) : isUnfair ? (
                      <>
                        {/* Split 00/3 (centered on Row 3: 32px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', ['00', 3], 'Split 00-3')}
                          className="absolute top-[32px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-7 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 00-3 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 00-3');
                            return b ? `${b.wager}` : '00/3';
                          })()}
                        </button>

                        {/* Trio 00-2-3 (intersection of 00, 2, 3: 68px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('trio', ['00', 2, 3], 'Trio 00-2-3')}
                          className="absolute top-[68px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-7 h-4 bg-emerald-950/95 hover:bg-amber-400 border border-amber-400 text-amber-300 hover:text-black rounded-full z-30 flex items-center justify-center text-[6px] font-black cursor-pointer shadow"
                          title="Trio 00-2-3 (11:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'trio' && bet.label === 'Trio 00-2-3');
                            return b ? `${b.wager}` : '0023';
                          })()}
                        </button>

                        {/* Split 00/2 (centered on overlap of 00 & Row 2: 86px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', ['00', 2], 'Split 00-2')}
                          className="absolute top-[86px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-7 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 00-2 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 00-2');
                            return b ? `${b.wager}` : '00/2';
                          })()}
                        </button>

                        {/* Split 0/2 (centered on overlap of 0 & Row 2: 122px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 2], 'Split 0-2')}
                          className="absolute top-[122px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-2 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-2');
                            return b ? `${b.wager}` : '0/2';
                          })()}
                        </button>

                        {/* Trio 0-1-2 (intersection of 0, 1, 2: 140px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('trio', [0, 1, 2], 'Trio 0-1-2')}
                          className="absolute top-[140px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-emerald-950/95 hover:bg-amber-400 border border-amber-400 text-amber-300 hover:text-black rounded-full z-30 flex items-center justify-center text-[6px] font-black cursor-pointer shadow"
                          title="Trio 0-1-2 (11:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'trio' && bet.label === 'Trio 0-1-2');
                            return b ? `${b.wager}` : '012';
                          })()}
                        </button>

                        {/* Split 0/1 (centered on Row 1: 176px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 1], 'Split 0-1')}
                          className="absolute top-[176px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-1 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-1');
                            return b ? `${b.wager}` : '0/1';
                          })()}
                        </button>
                      </>
                    ) : (
                      <>
                        {/* Split 0/3 (centered on Row 3: 32px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 3], 'Split 0-3')}
                          className="absolute top-[32px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-3 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-3');
                            return b ? `${b.wager}` : '0/3';
                          })()}
                        </button>

                        {/* Trio 0-2-3 (intersection corner of 0, 2, 3: 68px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('trio', [0, 2, 3], 'Trio 0-2-3')}
                          className="absolute top-[68px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-emerald-950/95 hover:bg-amber-400 border border-amber-400 text-amber-300 hover:text-black rounded-full z-30 flex items-center justify-center text-[6px] font-black cursor-pointer shadow"
                          title="Trio 0-2-3 (11:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'trio' && bet.label === 'Trio 0-2-3');
                            return b ? `${b.wager}` : '023';
                          })()}
                        </button>

                        {/* Split 0/2 (centered on Row 2: 104px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 2], 'Split 0-2')}
                          className="absolute top-[104px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-2 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-2');
                            return b ? `${b.wager}` : '0/2';
                          })()}
                        </button>

                        {/* Trio 0-1-2 (intersection corner of 0, 1, 2: 140px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('trio', [0, 1, 2], 'Trio 0-1-2')}
                          className="absolute top-[140px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-emerald-950/95 hover:bg-amber-400 border border-amber-400 text-amber-300 hover:text-black rounded-full z-30 flex items-center justify-center text-[6px] font-black cursor-pointer shadow"
                          title="Trio 0-1-2 (11:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'trio' && bet.label === 'Trio 0-1-2');
                            return b ? `${b.wager}` : '012';
                          })()}
                        </button>

                        {/* Split 0/1 (centered on Row 1: 176px) */}
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('split', [0, 1], 'Split 0-1')}
                          className="absolute top-[176px] -translate-y-1/2 -right-[5px] translate-x-1/2 w-6 h-4 bg-purple-950/95 hover:bg-amber-400 border border-amber-400/70 rounded z-30 flex items-center justify-center text-[7px] text-amber-300 hover:text-black font-black cursor-pointer shadow"
                          title="Split 0-1 (17:1)"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'split' && bet.label === 'Split 0-1');
                            return b ? `${b.wager}` : '0/1';
                          })()}
                        </button>
                      </>
                    )}
                  </div>

                  {/* BASKET / FIRST 4 ALIGNED WITH STREET ROW */}
                  <div className="pt-2 border-t border-emerald-700/40">
                    {isRigged ? (
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('basket', [0, '00', '000', 1, 2, 3], 'Basket (0-00-000-1-2-3)')}
                          className="w-full py-1.5 text-[9px] bg-emerald-950 hover:bg-amber-400 hover:text-black border border-amber-400/60 text-amber-300 font-black rounded-lg cursor-pointer shadow relative"
                          title="Basket Bet (0, 00, 000, 1, 2, 3) 6:1"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'basket' && bet.label === 'Basket (0-00-000-1-2-3)');
                            return b ? `Basket ${b.wager}` : 'Basket (6:1)';
                          })()}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlaceRouletteBet('green', [0, '00', '000'], 'Green (0-00-000)')}
                          className="w-full py-1.5 text-[9px] bg-emerald-900 hover:bg-amber-400 hover:text-black border border-emerald-400/60 text-emerald-200 font-black rounded-lg cursor-pointer shadow relative"
                          title="Green Bet: 0, 00 and 000 all win, 11:1"
                        >
                          {(() => {
                            const b = rouletteBets.find((bet) => bet.type === 'green' && bet.label === 'Green (0-00-000)');
                            return b ? `Green ${b.wager}` : 'Green (11:1)';
                          })()}
                        </button>
                      </div>
                    ) : isAdvantage ? null : isUnfair ? (
                      <button
                        type="button"
                        onClick={() => handlePlaceRouletteBet('basket', [0, '00', 1, 2, 3], 'Basket (0-00-1-2-3)')}
                        className="w-full py-1.5 text-[9px] bg-emerald-950 hover:bg-amber-400 hover:text-black border border-amber-400/60 text-amber-300 font-black rounded-lg cursor-pointer shadow relative"
                        title="Basket Bet (0, 00, 1, 2, 3) 6:1"
                      >
                        {(() => {
                          const b = rouletteBets.find((bet) => bet.type === 'basket' && bet.label === 'Basket (0-00-1-2-3)');
                          return b ? `Basket ${b.wager}` : 'Basket (6:1)';
                        })()}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePlaceRouletteBet('first4', [0, 1, 2, 3], 'First 4 (0-1-2-3)')}
                        className="w-full py-1.5 text-[9px] bg-emerald-950 hover:bg-amber-400 hover:text-black border border-amber-400/60 text-amber-300 font-black rounded-lg cursor-pointer shadow relative"
                        title="First 4 (0,1,2,3) 8:1"
                      >
                        {(() => {
                          const b = rouletteBets.find((bet) => bet.type === 'first4' && bet.label === 'First 4 (0-1-2-3)');
                          return b ? `First 4 ${b.wager}` : 'First 4 (8:1)';
                        })()}
                      </button>
                    )}
                  </div>
                </div>

                {/* 12 COLUMNS */}
                <div className="flex-1 flex flex-col justify-between bg-purple-950/30 p-1 space-y-2">
                  {[3, 2, 1].map((rIndex) => (
                    <div key={rIndex} className="grid grid-cols-12 gap-2 relative">
                      {Array.from({ length: 12 }, (_, colIdx) => {
                        const cIndex = colIdx + 1;
                        const num = getStraightNum(rIndex, cIndex);
                        const isRed = isRedNumber(num);

                        const straightBet = rouletteBets.find((b) => b.type === 'straight' && b.label === `Straight #${num}`);
                        const straightLocked = isStraightLocked(num) && !straightBet;
                        const vertNums = rIndex < 3 ? getVertSplitNums(rIndex, cIndex) : null;
                        const vertBet = vertNums ? rouletteBets.find((b) => b.type === 'split' && b.label === `Split ${vertNums.join('-')}`) : null;

                        const horizNums = cIndex < 12 ? getHorizSplitNums(rIndex, cIndex) : null;
                        const horizBet = horizNums ? rouletteBets.find((b) => b.type === 'split' && b.label === `Split ${horizNums.join('-')}`) : null;

                        const cornerNums = (rIndex < 3 && cIndex < 12) ? getCornerNums(rIndex, cIndex) : null;
                        const cornerBet = cornerNums ? rouletteBets.find((b) => b.type === 'corner' && b.label === `Corner ${cornerNums.join(',')}`) : null;

                        return (
                          <div key={num} className="relative h-16">
                            <button
                              type="button"
                              disabled={straightLocked}
                              title={straightLocked ? 'Straight-up already won in this challenge' : `Straight ${num} (${rouletteVariant === 'triple' ? 32 : 35}:1)`}
                              onClick={() => handlePlaceRouletteBet('straight', [num], `Straight #${num}`)}
                              className={`w-full h-full flex items-center justify-center transition-transform border border-purple-900/60 rounded-xl shadow relative font-black ${
                                straightLocked
                                  ? 'opacity-35 grayscale cursor-not-allowed bg-slate-900 text-white'
                                  : isRed
                                  ? 'bg-red-700 hover:bg-red-600 text-white hover:scale-105 cursor-pointer'
                                  : 'bg-slate-900 hover:bg-slate-800 text-white hover:scale-105 cursor-pointer'
                              }`}
                            >
                              <span>{num}</span>
                              {straightBet && (
                                <span className="absolute bottom-1 right-1 text-[8px] px-1 bg-amber-400 text-black font-black rounded-full shadow">
                                  {straightBet.wager}
                                </span>
                              )}
                            </button>

                            {vertNums && (
                              <button
                                type="button"
                                onClick={() => handlePlaceRouletteBet('split', vertNums, `Split ${vertNums.join('-')}`)}
                                className={`absolute -top-[4px] left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-4 rounded z-20 flex items-center justify-center text-[7px] font-black cursor-pointer shadow transition-all ${
                                  vertBet
                                    ? 'bg-amber-400 text-black ring-1 ring-amber-300'
                                    : 'bg-purple-950/85 hover:bg-amber-400 hover:text-black border border-amber-400/50 text-amber-300'
                                }`}
                                title={`Split ${vertNums.join('-')} (17:1)`}
                              >
                                {vertBet ? `${vertBet.wager}` : 'S'}
                              </button>
                            )}

                            {horizNums && (
                              <button
                                type="button"
                                onClick={() => handlePlaceRouletteBet('split', horizNums, `Split ${horizNums.join('-')}`)}
                                className={`absolute top-1/2 -right-[4px] translate-x-1/2 -translate-y-1/2 w-4 h-8 rounded z-20 flex items-center justify-center text-[7px] font-black cursor-pointer shadow transition-all ${
                                  horizBet
                                    ? 'bg-amber-400 text-black ring-1 ring-amber-300'
                                    : 'bg-purple-950/85 hover:bg-amber-400 hover:text-black border border-amber-400/50 text-amber-300'
                                }`}
                                title={`Split ${horizNums.join('-')} (17:1)`}
                              >
                                {horizBet ? `${horizBet.wager}` : 'S'}
                              </button>
                            )}

                            {cornerNums && (
                              <button
                                type="button"
                                onClick={() => handlePlaceRouletteBet('corner', cornerNums, `Corner ${cornerNums.join(',')}`)}
                                className={`absolute -top-[4px] -right-[4px] translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full z-30 flex items-center justify-center text-[7px] font-black cursor-pointer shadow transition-all ${
                                  cornerBet
                                    ? 'bg-amber-400 text-black ring-2 ring-amber-300'
                                    : 'bg-purple-950 hover:bg-amber-400 hover:text-black border border-amber-400 text-amber-300'
                                }`}
                                title={`Corner ${cornerNums.join(',')} (8:1)`}
                              >
                                {cornerBet ? `${cornerBet.wager}` : 'C'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}

                  {/* STREET & SIX LINE ROW */}
                  <div className="grid grid-cols-12 gap-2 pt-2 border-t border-purple-800/40 relative">
                    {Array.from({ length: 12 }, (_, colIdx) => {
                      const cIndex = colIdx + 1;
                      const streetNums = getStreetNums(cIndex);
                      const streetBet = rouletteBets.find((b) => b.type === 'street' && b.label === `Street ${streetNums[0]}-${streetNums[2]}`);

                      const sixLineNums = cIndex < 12 ? getSixLineNums(cIndex) : null;
                      const sixLineBet = sixLineNums ? rouletteBets.find((b) => b.type === 'sixline' && b.label === `Six Line ${sixLineNums[0]}-${sixLineNums[5]}`) : null;

                      return (
                        <div key={cIndex} className="relative text-center">
                          <button
                            type="button"
                            onClick={() => handlePlaceRouletteBet('street', streetNums, `Street ${streetNums[0]}-${streetNums[2]}`)}
                            className={`w-full py-1.5 rounded-lg text-[9px] font-black cursor-pointer border shadow transition-colors ${
                              streetBet
                                ? 'bg-amber-400 text-black border-amber-300'
                                : 'bg-[#1a0c33] hover:bg-purple-800 text-purple-200 border-purple-600/60'
                            }`}
                            title={`Street ${streetNums[0]}-${streetNums[2]} (11:1)`}
                          >
                            {streetBet ? `${streetBet.wager}` : `St ${streetNums[0]}`}
                          </button>

                          {sixLineNums && (
                            <button
                              type="button"
                              onClick={() => handlePlaceRouletteBet('sixline', sixLineNums, `Six Line ${sixLineNums[0]}-${sixLineNums[5]}`)}
                              className={`absolute -right-[4px] top-1/2 translate-x-1/2 -translate-y-1/2 w-5 h-6 rounded z-30 flex items-center justify-center text-[7px] font-black cursor-pointer shadow transition-all ${
                                sixLineBet
                                  ? 'bg-amber-400 text-black ring-1 ring-amber-300'
                                  : 'bg-purple-950 hover:bg-amber-400 hover:text-black border border-amber-400/80 text-amber-300'
                              }`}
                              title={`Six Line ${sixLineNums[0]}-${sixLineNums[5]} (5:1)`}
                            >
                              {sixLineBet ? `${sixLineBet.wager}` : '6L'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* COLUMN BETS (challenge runs are inside-bets only) */}
              {!challengeMode && (<>
                <div className="w-20 flex flex-col justify-between border-l-2 border-purple-400/80 bg-[#120824] p-1 space-y-1">
                  {[3, 2, 1].map((colRow) => {
                    const colNums = Array.from({ length: 12 }, (_, i) => i * 3 + colRow);
                    const colLabel = `Column ${colRow}`;
                    const colBet = rouletteBets.find((b) => b.type === 'column' && b.label === colLabel);
                    const colKey = getRouletteBetKey('column', colLabel);

                    return (
                      <div
                        key={colRow}
                        onClick={() => handlePlaceRouletteBet('column', colNums, colLabel)}
                        className={`flex-1 rounded-xl border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer relative transition-colors ${
                          colBet
                            ? 'border-amber-400 bg-purple-900/60 text-amber-200'
                            : 'border-purple-700/60 hover:bg-purple-800 text-purple-200'
                        }`}
                      >
                        <span className="font-bold text-[10px]">2:1</span>
                        <input
                          type="text"
                          disabled={rouletteSpinning}
                          value={rouletteInputTexts[colKey] ?? (colBet ? money(colBet.wager) : '0')}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => handleDirectRouletteBetChange('column', colNums, colLabel, e.target.value)}
                          onBlur={() => handleDirectRouletteBetBlur('column', colNums, colLabel)}
                          placeholder="0"
                          className="w-14 bg-black/50 border border-purple-500/40 rounded text-center font-mono font-black text-amber-300 text-[10px] py-0.5 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>
              </>)}
              </div>

              {/* DOZENS: outside bets are hidden in challenge runs */}
              {!challengeMode && (<>
              <div className="grid grid-cols-3 gap-2 font-bold text-xs">
                {[
                  { label: '1st 12', nums: Array.from({ length: 12 }, (_, i) => i + 1) },
                  { label: '2nd 12', nums: Array.from({ length: 12 }, (_, i) => i + 13) },
                  { label: '3rd 12', nums: Array.from({ length: 12 }, (_, i) => i + 25) },
                ].map((doz, i) => {
                  const dozBet = rouletteBets.find((b) => b.type === 'dozen' && b.label === doz.label);
                  const dozKey = getRouletteBetKey('dozen', doz.label);

                  return (
                    <div
                      key={i}
                      onClick={() => handlePlaceRouletteBet('dozen', doz.nums, doz.label)}
                      className={`py-2 px-3 rounded-xl border font-bold flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer shadow transition-colors ${
                        dozBet
                          ? 'bg-purple-900/70 border-amber-400 text-white'
                          : 'bg-[#1d0d38] hover:bg-purple-800 border-purple-500/50 text-purple-200'
                      }`}
                    >
                      <span className="text-center font-black">{doz.label}</span>
                      <input
                        type="text"
                        disabled={rouletteSpinning}
                        value={rouletteInputTexts[dozKey] ?? (dozBet ? money(dozBet.wager) : '0')}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleDirectRouletteBetChange('dozen', doz.nums, doz.label, e.target.value)}
                        onBlur={() => handleDirectRouletteBetBlur('dozen', doz.nums, doz.label)}
                        placeholder="0"
                        className="w-20 bg-black/50 border border-purple-500/40 rounded-lg text-center font-mono font-black text-amber-300 text-xs py-0.5 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  );
                })}
              </div>

              </>)}
              {/* EVEN MONEY: outside bets are hidden in challenge runs */}
              {!challengeMode && (<>
              <div className={`grid grid-cols-3 ${isRigged ? 'sm:grid-cols-7' : 'sm:grid-cols-6'} gap-2 font-bold text-xs`}>
                {[
                  { label: '1-18', type: 'evenmoney', nums: Array.from({ length: 18 }, (_, i) => i + 1) },
                  { label: 'Even', type: 'evenmoney', nums: Array.from({ length: 36 }, (_, i) => i + 1).filter((n) => n % 2 === 0) },
                  { label: 'Red', type: 'evenmoney', nums: Array.from(RED_NUMBERS) },
                  ...(isRigged ? [{ label: 'Green', type: 'trio', nums: [0, '00', '000'] }] : []),
                  { label: 'Black', type: 'evenmoney', nums: Array.from({ length: 36 }, (_, i) => i + 1).filter((n) => !RED_NUMBERS.has(n)) },
                  { label: 'Odd', type: 'evenmoney', nums: Array.from({ length: 36 }, (_, i) => i + 1).filter((n) => n % 2 !== 0) },
                  { label: '19-36', type: 'evenmoney', nums: Array.from({ length: 18 }, (_, i) => i + 19) },
                ].map((em, i) => {
                  const emBet = rouletteBets.find((b) => b.type === em.type && b.label === em.label);
                  const emKey = getRouletteBetKey(em.type, em.label);

                  return (
                    <div
                      key={i}
                      onClick={() => handlePlaceRouletteBet(em.type, em.nums, em.label)}
                      className={`py-2 px-2 rounded-xl border flex flex-col items-center justify-center gap-1 cursor-pointer font-extrabold text-xs shadow transition-colors ${
                        em.label === 'Red'
                          ? 'bg-red-800 hover:bg-red-700 border-red-500 text-white'
                          : em.label.startsWith('Green')
                          ? 'bg-emerald-800 hover:bg-emerald-700 border-emerald-500 text-white'
                          : em.label === 'Black'
                          ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-white'
                          : 'bg-[#1d0d38] hover:bg-purple-800 border-purple-500/50 text-purple-200'
                      } ${emBet ? 'ring-2 ring-amber-400' : ''}`}
                    >
                      <span className="text-center leading-tight">{em.label}</span>
                      <input
                        type="text"
                        disabled={rouletteSpinning}
                        value={rouletteInputTexts[emKey] ?? (emBet ? money(emBet.wager) : '0')}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleDirectRouletteBetChange(em.type, em.nums, em.label, e.target.value)}
                        onBlur={() => handleDirectRouletteBetBlur(em.type, em.nums, em.label)}
                        placeholder="0"
                        className="w-16 bg-black/50 border border-white/20 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  );
                })}
              </div>

              </>)}
              {/* EDITABLE PLACED BETS STRIP (SUPPORTS TYPING FOR EVERY STRAIGHT/SPLIT/STREET/CORNER/LINE BET) */}
              {rouletteBets.length > 0 && (
                <div className="bg-[#120822] border border-purple-700/60 rounded-2xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                    Active Bets (Edit Amount Directly)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {rouletteBets.map((b) => {
                      const bKey = getRouletteBetKey(b.type, b.label);
                      return (
                        <div
                          key={b.id || bKey}
                          className="flex items-center gap-1.5 bg-[#1b0b33] border border-amber-500/40 rounded-xl px-2 py-1 text-[11px]"
                        >
                          <span className="font-bold text-purple-100">{b.label}</span>
                          <input
                            type="text"
                            disabled={rouletteSpinning}
                            value={rouletteInputTexts[bKey] ?? money(b.wager || 0)}
                            onChange={(e) => handleDirectRouletteBetChange(b.type, b.numbers, b.label, e.target.value)}
                            onBlur={() => handleDirectRouletteBetBlur(b.type, b.numbers, b.label)}
                            className="w-16 bg-black/50 border border-amber-400/50 rounded text-center font-mono font-black text-amber-300 text-[11px] py-0.5 focus:outline-none focus:border-amber-300"
                          />
                          <button
                            type="button"
                            disabled={rouletteSpinning}
                            onClick={() => handleDirectRouletteBetChange(b.type, b.numbers, b.label, '0')}
                            className="text-rose-400 hover:text-rose-300 font-black text-xs px-1 cursor-pointer"
                            title={`Remove ${b.label}`}
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM ROULETTE CONTROLS */}
          <div className="z-20 bg-[#120822] p-4 rounded-2xl border border-purple-700/80 shadow-2xl flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-purple-300">Chip:</span>
              {currentRouletteTier.chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setRouletteSelectedChip(chip)}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                    rouletteSelectedChip === chip
                      ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                      : 'bg-purple-950 hover:bg-purple-900 text-purple-200 border-purple-700'
                  }`}
                >
                  {money(chip)}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setRouletteSelectedChip('max')}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  rouletteSelectedChip === 'max'
                    ? 'bg-amber-400 text-black border-amber-300 scale-105 shadow-lg'
                    : 'bg-rose-900/80 hover:bg-rose-800 text-rose-100 border-rose-500/60'
                }`}
              >
                MAX
              </button>

              <button
                type="button"
                onClick={() => setRouletteSelectedChip('clear')}
                className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform ${
                  rouletteSelectedChip === 'clear'
                    ? 'bg-rose-500 text-white border-rose-300 scale-105 shadow-lg'
                    : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-700'
                }`}
              >
                CLEAR
              </button>

              <button
                type="button"
                onClick={handleClearRouletteBets}
                disabled={rouletteBets.length === 0 || rouletteSpinning}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer ml-2"
              >
                Clear Bets
              </button>
              <button
                type="button"
                onClick={handleRebetRoulette}
                disabled={lastRouletteBets.length === 0 || rouletteSpinning}
                className="px-3 py-1.5 rounded-xl bg-purple-900 hover:bg-purple-800 text-purple-200 text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Same Bet
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-[10px] text-slate-400 font-bold">Total Wager</div>
                <div className="text-base font-black font-mono text-amber-300">
                  {money(rouletteBets.reduce((s, b) => s + b.wager, 0))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSpinRoulette}
                disabled={(mpStage === 'wager' && rouletteBets.length === 0) || rouletteSpinning}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
              >
                <Play size={18} />
                {isMultiplayer ? (
                  mpStage === 'wager' ? (
                    mpCurrentBetIndex < activeBettors.length - 1 ? (
                      <>Done (Pass to {activeBettors[mpCurrentBetIndex + 1]?.name}) →</>
                    ) : (
                      <>Show Bets →</>
                    )
                  ) : (
                    <>Spin Wheel</>
                  )
                ) : (
                  'Spin Wheel'
                )}
              </button>
            </div>
          </div>
        </div>
  );
}
