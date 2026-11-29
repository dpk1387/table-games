import { Key } from '@/lib/shortcut';
import React, { useState } from 'react';
import { CardView } from '@/lib/casino/cards';
import { BACCARAT_SIDE_BET_KEYS, BACCARAT_SIDE_BET_LABELS, getBaccaratSideBetMax, sumBaccaratSideBets } from '@/lib/casino/baccarat';
import { Play, X, Edit2 } from 'lucide-react';

export default function BaccaratGame({ ctx }) {
  const {
    activeBettors,
    baccaratDealing,
    baccaratDealingStageText,
    baccaratError,
    baccaratHandState,
    baccaratInputTexts,
    baccaratLastMainBets,
    baccaratLastSideBets,
    baccaratMainBets,
    baccaratResultBanner,
    baccaratRoadmap,
    baccaratSelectedChip,
    baccaratSideBets,
    baccaratSideResults,
    currentBaccaratTier,
    handleBaccaratMainInputBlur,
    handleBaccaratMainInputChange,
    handleBaccaratSideInputBlur,
    handleBaccaratSideInputChange,
    handleClearAllBaccaratBets,
    handleClearBaccaratSideSpot,
    handleClearSingleBaccaratBet,
    handleClickBaccaratMainSpot,
    handleClickBaccaratSideSpot,
    handleDealBaccarat,
    handleRebetBaccarat,
    isAdvantage,
    isMultiplayer,
    isRigged,
    isUnfair,
    money,
    mpCurrentBetIndex,
    mpStage,
    mpWagersPerPlayer,
    setBaccaratSelectedChip,
    totalBaccaratWagers,
  } = ctx;

  const [editingSpot, setEditingSpot] = useState(/** @type {{ kind: 'main' | 'side', key: string, label: string } | null} */ (null));

  const tieOdds = isRigged ? 7 : isUnfair ? 8 : 9;
  const pairOdds = isRigged ? 9 : isUnfair ? 10 : 11;
  const fortune7Odds = isRigged ? 35 : 40;
  const panda8Odds = isRigged ? 20 : 25;
  const heavenly9Label = isRigged ? '8 / 50 TO 1' : '10 / 75 TO 1';
  const blazing7sLabel = isUnfair ? '40 / 200 TO 1' : '50 / 200 TO 1';
  const coverAllLabel = isRigged ? '5 TO 1' : isUnfair ? '5 / 12 TO 1' : '6 TO 1';
  const dragon7Odds = isUnfair ? 5 : 6;

  const lastRebetTotal =
    (baccaratLastMainBets?.player || 0) +
    (baccaratLastMainBets?.banker || 0) +
    (baccaratLastMainBets?.tie || 0) +
    sumBaccaratSideBets(baccaratLastSideBets || {});

  const renderChipStack = (amount, colorClass = 'bg-amber-400 text-slate-950 border-amber-200') => {
    if (!amount || amount <= 0) return null;
    return (
      <span
        className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full border-2 border-dashed font-mono font-black text-[11px] tabular-nums shadow-[0_3px_8px_rgba(0,0,0,0.65)] ${colorClass}`}
      >
        {money(amount)}
      </span>
    );
  };

  const renderSideOutcomeBadge = (key) => {
    const res = baccaratSideResults?.[key];
    if (!res) return null;
    const isWin = res.outcome === 'win';
    const isPush = res.outcome === 'push';
    return (
      <span
        className={`inline-block px-1.5 py-0.5 rounded font-mono font-black text-[9px] tabular-nums shadow ${
          isWin
            ? 'bg-emerald-400 text-slate-950'
            : isPush
            ? 'bg-slate-200 text-slate-900'
            : 'bg-rose-950/90 text-rose-200 border border-rose-500/50'
        }`}
      >
        {isWin ? `+${money(res.profit)}` : isPush ? 'PUSH' : `-${money(Math.abs(res.profit))}`}
      </span>
    );
  };

  const renderSpotControls = (kind, key, label, amount) => {
    if (baccaratDealing) return null;
    return (
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setEditingSpot({ kind, key, label });
          }}
          className="p-1 rounded bg-black/50 hover:bg-black/80 text-amber-200/80 hover:text-amber-200 border border-amber-200/25 cursor-pointer transition-colors"
          title={`Type wager for ${label}`}
        >
          <Edit2 size={10} />
        </button>
        {amount > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (kind === 'main') handleClearSingleBaccaratBet(key);
              else handleClearBaccaratSideSpot(key);
            }}
            className="p-1 rounded bg-rose-950/90 hover:bg-rose-800 text-rose-200 border border-rose-400/40 cursor-pointer transition-colors"
            title={`Clear ${label}`}
          >
            <X size={10} />
          </button>
        )}
      </div>
    );
  };

  const dragonPayRows = [
    { label: 'Win by 9 pts', odds: '30 to 1' },
    { label: 'Win by 8 pts', odds: '10 to 1' },
    { label: 'Win by 7 pts', odds: `${dragon7Odds} to 1` },
    { label: 'Win by 6 pts', odds: '4 to 1' },
    { label: 'Win by 5 pts', odds: '2 to 1' },
    { label: 'Win by 4 pts', odds: '1 to 1' },
    { label: 'Natural winner', odds: '1 to 1' },
    ...(isAdvantage ? [{ label: 'Win by 3 pts', odds: 'Push' }] : []),
  ];

  const mainResolvedWin = (side) => baccaratHandState?.resolved && baccaratHandState.winner === side;

  return (
    <div
      className="max-w-6xl mx-auto w-full my-3 flex-1 rounded-[28px] border-[10px] border-[#3d2112] shadow-[0_24px_60px_rgba(0,0,0,0.85),inset_0_0_90px_rgba(0,0,0,0.7)] p-3 sm:p-5 flex flex-col justify-between relative overflow-hidden"
      style={{
        backgroundColor: '#0b4726',
        backgroundImage:
          'radial-gradient(ellipse at 50% 38%, rgba(22, 122, 65, 0.72) 0%, rgba(10, 70, 38, 0.92) 58%, rgba(5, 39, 21, 1) 100%), repeating-linear-gradient(45deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 4px)',
      }}
    >
      {/* INNER GOLD / CREAM TABLE RAIL LINE */}
      <div className="pointer-events-none absolute inset-2.5 rounded-[18px] border border-amber-200/25" />

      {/* TOP ROADMAP & QUICK DEAL BAR */}
      <div className="z-10 flex flex-wrap items-center justify-between gap-2.5 bg-[#062916]/90 px-3 py-2 rounded-2xl border border-amber-200/25 shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[10px] font-black text-amber-200/90 uppercase tracking-wider shrink-0">Bead Road</span>
          <div className="flex items-center gap-1 overflow-x-auto max-w-[300px] sm:max-w-[400px] py-0.5">
            {baccaratRoadmap.length === 0 ? (
              <span className="text-[11px] text-emerald-200/50 italic">No hands played</span>
            ) : (
              baccaratRoadmap.map((r, i) => (
                <div
                  key={i}
                  className={`w-5 h-5 rounded-full flex items-center justify-center font-black text-[9px] text-white shadow shrink-0 ${
                    r.winner === 'banker'
                      ? 'bg-red-600 border border-red-300'
                      : r.winner === 'player'
                      ? 'bg-blue-600 border border-blue-300'
                      : 'bg-emerald-600 border border-emerald-300'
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
          <div className="text-[11px] font-mono text-emerald-100/80 flex items-center gap-3 tabular-nums">
            <span>
              P <strong className="text-sky-300">{baccaratRoadmap.filter((r) => r.winner === 'player').length}</strong>
            </span>
            <span>
              B <strong className="text-red-400">{baccaratRoadmap.filter((r) => r.winner === 'banker').length}</strong>
            </span>
            <span>
              T <strong className="text-emerald-300">{baccaratRoadmap.filter((r) => r.winner === 'tie').length}</strong>
            </span>
          </div>

          <button
            type="button"
            onClick={handleDealBaccarat}
            disabled={(mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing}
            className={`px-4 py-1.5 rounded-xl font-extrabold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
              (mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing
                ? 'bg-emerald-950 text-emerald-500/60 border border-emerald-800/50 cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:brightness-110 text-slate-950 shadow-[0_0_14px_rgba(245,158,11,0.45)] active:scale-95'
            }`}
          >
            <Play size={12} fill="currentColor" />
            <span>
              {isMultiplayer ? (
                mpStage === 'wager' ? (
                  mpCurrentBetIndex < activeBettors.length - 1 ? 'Lock & Pass →' : 'Lock & Show Bets →'
                ) : (
                  'Deal Hand'
                )
              ) : (
                'Deal Hand'
              )}
            </span>
          </button>
        </div>
      </div>

      {/* FELT HEADER: PLAYER | BANKER + CARDS DEAL ZONE */}
      <div className="z-10 mt-2.5 mb-2 max-w-4xl mx-auto w-full">
        {/* Authentic PLAYER | BANKER Felt Split Marking */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6 mb-2 px-2">
          <div className="text-right">
            <div className="text-lg sm:text-2xl font-serif font-black tracking-[0.2em] text-sky-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
              PLAYER
            </div>
            <div className="text-[11px] font-bold tracking-[0.25em] text-sky-300/80">玩家</div>
          </div>
          <div className="w-[2px] h-10 bg-amber-100/70 shadow" />
          <div className="text-left">
            <div className="text-lg sm:text-2xl font-serif font-black tracking-[0.2em] text-red-400 drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)]">
              BANKER
            </div>
            <div className="text-[11px] font-bold tracking-[0.25em] text-red-300/80">银行家</div>
          </div>
        </div>

        {/* SUSPENSE STAGE CALLOUT */}
        {baccaratDealingStageText && (
          <div className="text-center my-1.5">
            <span className="inline-block px-4 py-1 rounded-full bg-black/55 border border-amber-300/70 text-amber-200 font-mono font-bold text-xs shadow">
              {baccaratDealingStageText}
            </span>
          </div>
        )}

        {/* PLAYER & BANKER CARD HANDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6">
          {/* Player Hand */}
          <div
            className={`px-4 py-3 rounded-2xl border-2 flex flex-col items-center justify-between min-h-[136px] transition-all ${
              mainResolvedWin('player')
                ? 'bg-[#0a3622]/85 border-sky-400 ring-2 ring-sky-400/50 shadow-[0_0_24px_rgba(56,189,248,0.35)]'
                : 'bg-[#062916]/65 border-amber-100/20'
            }`}
          >
            <div className="w-full flex items-center justify-between text-xs font-black text-sky-300 tracking-wider">
              <span>PLAYER HAND</span>
              {baccaratHandState && (
                <span className="px-2.5 py-0.5 rounded-md bg-sky-950/90 border border-sky-400/50 font-mono text-sm text-sky-200 tabular-nums">
                  {baccaratHandState.pFinal}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 min-h-[82px] my-1">
              {baccaratHandState?.playerCards?.map((c, i) => (
                <CardView key={i} card={c} sideways={i >= 2} />
              )) || (
                <div className="flex gap-2 opacity-35">
                  <div className="w-12 h-[72px] rounded-lg border border-dashed border-amber-100/60 flex items-center justify-center text-xs text-amber-100/70 font-bold">
                    P1
                  </div>
                  <div className="w-12 h-[72px] rounded-lg border border-dashed border-amber-100/60 flex items-center justify-center text-xs text-amber-100/70 font-bold">
                    P2
                  </div>
                </div>
              )}
            </div>
            <div className="text-[11px] font-mono font-bold text-sky-200 h-4">
              {baccaratHandState?.isNatural && baccaratHandState.pFinal >= 8 ? `Natural ${baccaratHandState.pFinal}` : ''}
            </div>
          </div>

          {/* Banker Hand */}
          <div
            className={`px-4 py-3 rounded-2xl border-2 flex flex-col items-center justify-between min-h-[136px] transition-all ${
              mainResolvedWin('banker')
                ? 'bg-[#0a3622]/85 border-red-400 ring-2 ring-red-400/50 shadow-[0_0_24px_rgba(248,113,113,0.35)]'
                : 'bg-[#062916]/65 border-amber-100/20'
            }`}
          >
            <div className="w-full flex items-center justify-between text-xs font-black text-red-300 tracking-wider">
              <span>BANKER HAND</span>
              {baccaratHandState && (
                <span className="px-2.5 py-0.5 rounded-md bg-red-950/90 border border-red-400/50 font-mono text-sm text-red-200 tabular-nums">
                  {baccaratHandState.bFinal}
                </span>
              )}
            </div>
            <div className="flex items-center justify-center gap-2 min-h-[82px] my-1">
              {baccaratHandState?.bankerCards?.map((c, i) => (
                <CardView key={i} card={c} sideways={i >= 2} />
              )) || (
                <div className="flex gap-2 opacity-35">
                  <div className="w-12 h-[72px] rounded-lg border border-dashed border-amber-100/60 flex items-center justify-center text-xs text-amber-100/70 font-bold">
                    B1
                  </div>
                  <div className="w-12 h-[72px] rounded-lg border border-dashed border-amber-100/60 flex items-center justify-center text-xs text-amber-100/70 font-bold">
                    B2
                  </div>
                </div>
              )}
            </div>
            <div className="text-[11px] font-mono font-bold text-red-200 h-4">
              {baccaratHandState?.isNatural && baccaratHandState.bFinal >= 8 ? `Natural ${baccaratHandState.bFinal}` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* MULTIPLAYER REVEAL SUMMARY */}
      {isMultiplayer && mpStage === 'reveal' && (
        <div className="my-2 z-10 max-w-3xl mx-auto w-full bg-[#062916]/95 p-3 rounded-2xl border border-amber-400/60 shadow-xl space-y-2">
          <div className="text-xs font-black text-amber-300 uppercase tracking-widest text-center border-b border-amber-200/20 pb-1">
            All Players Placed Wagers — Ready to Deal
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
            {activeBettors.map((p) => {
              const pWagers = mpWagersPerPlayer[p.id];
              if (!pWagers) return null;
              const betsList = [];
              if (pWagers.mainBets?.player > 0) betsList.push(`Player: ${money(pWagers.mainBets.player)}`);
              if (pWagers.mainBets?.banker > 0) betsList.push(`Banker: ${money(pWagers.mainBets.banker)}`);
              if (pWagers.mainBets?.tie > 0) betsList.push(`Tie: ${money(pWagers.mainBets.tie)}`);
              BACCARAT_SIDE_BET_KEYS.forEach((k) => {
                const amt = pWagers.sideBets?.[k] || 0;
                if (amt > 0) betsList.push(`${BACCARAT_SIDE_BET_LABELS[k]}: ${money(amt)}`);
              });
              return (
                <div key={p.id} className="bg-[#09361e] p-2.5 rounded-xl border border-emerald-500/30 flex flex-col gap-1">
                  <div className="flex justify-between font-bold text-white border-b border-emerald-500/20 pb-0.5">
                    <span>{p.name}</span>
                    <span className="text-amber-300 font-extrabold tabular-nums">{money(pWagers.totalAllBets || 0)}</span>
                  </div>
                  <div className="text-[11px] text-emerald-100/90 leading-snug">
                    {betsList.length > 0 ? betsList.join(' · ') : 'No bets'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ERROR / RESULT BANNERS */}
      {baccaratError && (
        <div className="my-1.5 z-20 text-center">
          <span className="inline-block px-4 py-1.5 rounded-xl bg-rose-950 border-2 border-rose-500 text-rose-100 font-bold text-xs shadow-xl">
            {baccaratError}
          </span>
        </div>
      )}
      {baccaratResultBanner && (
        <div className="my-1.5 z-20 text-center">
          <span
            className={`inline-block px-5 py-1.5 rounded-xl font-black text-sm sm:text-base shadow-xl border ${
              baccaratResultBanner.type === 'win'
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : baccaratResultBanner.type === 'loss'
                ? 'bg-rose-950 text-rose-100 border-rose-500'
                : 'bg-slate-800 text-slate-100 border-slate-500'
            }`}
          >
            {baccaratResultBanner.text}
          </span>
        </div>
      )}

      {/* ================================================================= */}
      {/* AUTHENTIC SINGLE-STATION GREEN FELT LAYOUT + DRAGON PAYOUT WINGS */}
      {/* ================================================================= */}
      <div className="z-10 my-1.5 grid grid-cols-1 lg:grid-cols-[190px_minmax(0,640px)_190px] items-center justify-center gap-4 w-full">
        {/* LEFT FELT WING: DRAGON BONUS PAY-OUT ODDS */}
        <div className="hidden lg:block px-3 py-2.5 text-amber-100/85 select-none pointer-events-none">
          <div className="text-[11px] font-serif font-bold text-amber-200 border-b border-amber-200/35 pb-1 mb-1.5 tracking-wide">
            Dragon Bonus Pay-out Odds
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 text-[10px] font-mono">
            <span className="text-amber-200/70 font-bold">Event</span>
            <span className="text-amber-200/70 font-bold text-right">Odds</span>
            {dragonPayRows.map((row) => (
              <React.Fragment key={row.label}>
                <span className="text-emerald-50/85">{row.label}</span>
                <span className="text-amber-200 font-bold text-right tabular-nums">{row.odds}</span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* CENTER SINGLE BETTING STATION (MATCHING PHOTO LAYOUT) */}
        <div className="w-full max-w-[640px] mx-auto bg-[#093c20]/60 rounded-[26px] border-2 border-amber-100/70 p-2.5 sm:p-3.5 shadow-[inset_0_0_40px_rgba(0,0,0,0.45)] space-y-2.5">
          {/* 1. TOP ARC: TIE BET */}
          <div
            onClick={() => handleClickBaccaratMainSpot('tie')}
            className={`relative rounded-t-2xl rounded-b-lg border-2 px-4 py-2.5 cursor-pointer transition-all flex items-center justify-between gap-2 min-h-[52px] ${
              mainResolvedWin('tie')
                ? 'bg-emerald-700/80 border-amber-300 ring-2 ring-amber-300/60 shadow-[0_0_20px_rgba(251,191,36,0.4)]'
                : baccaratMainBets.tie > 0
                ? 'bg-[#0e5730] border-amber-300 shadow-md'
                : 'bg-[#07331b]/85 border-amber-100/75 hover:border-amber-300 hover:bg-[#0b4726]'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="font-serif font-black tracking-[0.2em] text-sm sm:text-base text-amber-100">
                TIE
              </span>
              <span className="font-mono font-bold text-xs text-amber-300">{tieOdds} TO 1</span>
            </div>
            <div className="flex items-center gap-2">
              {renderChipStack(baccaratMainBets.tie, 'bg-emerald-400 text-slate-950 border-emerald-100')}
              {renderSpotControls('main', 'tie', 'Tie', baccaratMainBets.tie)}
            </div>
          </div>

          {/* 2. 5 TREASURES 2×2 CLUSTER + COVER ALL CENTER MEDALLION */}
          <div className="relative rounded-2xl border-2 border-amber-100/80 overflow-hidden shadow-lg">
            <div className="grid grid-cols-2">
              {/* Top-Left: Fortune 7 (Gold/Amber) */}
              <div
                onClick={() => handleClickBaccaratSideSpot('fortune7')}
                className={`p-2.5 sm:p-3.5 pr-10 sm:pr-14 pb-7 sm:pb-8 border-r border-b border-amber-100/70 cursor-pointer transition-all flex flex-col justify-between min-h-[86px] ${
                  baccaratSideResults?.fortune7?.outcome === 'win'
                    ? 'bg-amber-400 text-slate-950 ring-2 ring-inset ring-white'
                    : baccaratSideBets.fortune7 > 0
                    ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-500 text-slate-950'
                    : 'bg-gradient-to-br from-amber-300/90 via-amber-400/85 to-yellow-500/85 hover:brightness-105 text-slate-950'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <div>
                    <div className="font-serif font-black text-xs sm:text-sm tracking-wide leading-tight">FORTUNE 7</div>
                    <div className="font-mono font-extrabold text-[10px] sm:text-[11px] text-slate-900/90">
                      {fortune7Odds} TO 1 · Banker 3-Card 7
                    </div>
                  </div>
                  {renderSpotControls('side', 'fortune7', 'Fortune 7', baccaratSideBets.fortune7)}
                </div>
                <div className="flex items-center gap-1.5 mt-1.5 min-h-[22px]">
                  {renderChipStack(baccaratSideBets.fortune7, 'bg-slate-950 text-amber-300 border-amber-300')}
                  {renderSideOutcomeBadge('fortune7')}
                </div>
              </div>

              {/* Top-Right: Panda 8 (Emerald/Green) */}
              <div
                onClick={() => handleClickBaccaratSideSpot('panda8')}
                className={`p-2.5 sm:p-3.5 pl-10 sm:pl-14 pb-7 sm:pb-8 border-b border-amber-100/70 cursor-pointer transition-all flex flex-col justify-between text-right min-h-[86px] ${
                  baccaratSideResults?.panda8?.outcome === 'win'
                    ? 'bg-emerald-400 text-slate-950 ring-2 ring-inset ring-white'
                    : baccaratSideBets.panda8 > 0
                    ? 'bg-gradient-to-bl from-emerald-500 via-emerald-600 to-green-700 text-white'
                    : 'bg-gradient-to-bl from-emerald-500/90 via-emerald-600/85 to-green-700/85 hover:brightness-110 text-white'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  {renderSpotControls('side', 'panda8', 'Panda 8', baccaratSideBets.panda8)}
                  <div>
                    <div className="font-serif font-black text-xs sm:text-sm tracking-wide leading-tight">PANDA 8</div>
                    <div className="font-mono font-extrabold text-[10px] sm:text-[11px] text-emerald-50/95">
                      {panda8Odds} TO 1 · Player 3-Card 8
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5 mt-1.5 min-h-[22px]">
                  {renderSideOutcomeBadge('panda8')}
                  {renderChipStack(baccaratSideBets.panda8, 'bg-slate-950 text-emerald-300 border-emerald-300')}
                </div>
              </div>

              {/* Bottom-Left: Heavenly 9 (Cyan/Teal) */}
              <div
                onClick={() => handleClickBaccaratSideSpot('heavenly9')}
                className={`p-2.5 sm:p-3.5 pr-10 sm:pr-14 pt-6 sm:pt-7 border-r border-amber-100/70 cursor-pointer transition-all flex flex-col justify-between min-h-[86px] ${
                  baccaratSideResults?.heavenly9?.outcome === 'win'
                    ? 'bg-cyan-300 text-slate-950 ring-2 ring-inset ring-white'
                    : baccaratSideBets.heavenly9 > 0
                    ? 'bg-gradient-to-tr from-sky-500 via-cyan-500 to-teal-400 text-slate-950'
                    : 'bg-gradient-to-tr from-sky-500/90 via-cyan-500/85 to-teal-400/85 hover:brightness-105 text-slate-950'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  <div>
                    <div className="font-serif font-black text-xs sm:text-sm tracking-wide leading-tight">HEAVENLY 9</div>
                    <div className="font-mono font-extrabold text-[10px] sm:text-[11px] text-slate-900/90">
                      {heavenly9Label} · 3-Card 9
                    </div>
                  </div>
                  {renderSpotControls('side', 'heavenly9', 'Heavenly 9', baccaratSideBets.heavenly9)}
                </div>
                <div className="flex items-center gap-1.5 mt-1.5 min-h-[22px]">
                  {renderChipStack(baccaratSideBets.heavenly9, 'bg-slate-950 text-cyan-300 border-cyan-300')}
                  {renderSideOutcomeBadge('heavenly9')}
                </div>
              </div>

              {/* Bottom-Right: Blazing 7s (Crimson/Red) */}
              <div
                onClick={() => handleClickBaccaratSideSpot('blazing7s')}
                className={`p-2.5 sm:p-3.5 pl-10 sm:pl-14 pt-6 sm:pt-7 cursor-pointer transition-all flex flex-col justify-between text-right min-h-[86px] ${
                  baccaratSideResults?.blazing7s?.outcome === 'win'
                    ? 'bg-red-500 text-white ring-2 ring-inset ring-amber-200'
                    : baccaratSideBets.blazing7s > 0
                    ? 'bg-gradient-to-tl from-red-700 via-red-600 to-rose-500 text-white'
                    : 'bg-gradient-to-tl from-red-700/90 via-red-600/85 to-rose-500/85 hover:brightness-110 text-white'
                }`}
              >
                <div className="flex items-start justify-between gap-1">
                  {renderSpotControls('side', 'blazing7s', 'Blazing 7s', baccaratSideBets.blazing7s)}
                  <div>
                    <div className="font-serif font-black text-xs sm:text-sm tracking-wide leading-tight">BLAZING 7s</div>
                    <div className="font-mono font-extrabold text-[10px] sm:text-[11px] text-amber-100/95">
                      {blazing7sLabel} · 7-7 Tie
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-1.5 mt-1.5 min-h-[22px]">
                  {renderSideOutcomeBadge('blazing7s')}
                  {renderChipStack(baccaratSideBets.blazing7s, 'bg-slate-950 text-amber-300 border-amber-300')}
                </div>
              </div>
            </div>

            {/* CENTER MEDALLION: COVER ALL */}
            <div
              onClick={(e) => {
                e.stopPropagation();
                handleClickBaccaratSideSpot('coverAll');
              }}
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-[86px] h-[86px] sm:w-[98px] sm:h-[98px] rounded-full border-[3px] shadow-[0_6px_18px_rgba(0,0,0,0.7)] flex flex-col items-center justify-center text-center p-1 cursor-pointer transition-transform hover:scale-105 ${
                baccaratSideResults?.coverAll?.outcome === 'win'
                  ? 'bg-amber-300 border-white text-slate-950 ring-4 ring-amber-300/60'
                  : baccaratSideBets.coverAll > 0
                  ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 border-amber-100 text-slate-950'
                  : 'bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600 border-amber-50 text-slate-950'
              }`}
              title="Cover All: wins if any of the 4 treasures wins"
            >
              <div className="font-serif font-black text-[10px] sm:text-[11px] leading-none tracking-tight">
                COVER ALL
              </div>
              <div className="font-mono font-black text-[9px] sm:text-[10px] mt-0.5 text-slate-900">
                {coverAllLabel}
              </div>
              {baccaratSideBets.coverAll > 0 ? (
                <div className="mt-1 flex flex-col items-center gap-0.5">
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-950 text-amber-300 font-mono font-black text-[9px] tabular-nums">
                    {money(baccaratSideBets.coverAll)}
                  </span>
                  {renderSideOutcomeBadge('coverAll')}
                </div>
              ) : (
                <div className="text-[8px] font-bold text-slate-900/75 mt-0.5">Any Treasure</div>
              )}
              {!baccaratDealing && baccaratSideBets.coverAll > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClearBaccaratSideSpot('coverAll');
                  }}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-950 hover:bg-rose-800 text-rose-200 border border-rose-400 flex items-center justify-center cursor-pointer shadow"
                  title="Clear Cover All"
                >
                  <X size={10} />
                </button>
              )}
            </div>
          </div>

          {/* 3. MIDDLE ROW: BANKER PAIR | BANKER OVAL | BANKER DRAGON BONUS */}
          <div className="grid grid-cols-[92px_1fr_92px] sm:grid-cols-[126px_1fr_126px] items-center gap-2 sm:gap-3">
            {/* Middle-Left: Banker Pair */}
            <div
              onClick={() => handleClickBaccaratSideSpot('bankerPair')}
              className={`rounded-xl border-2 p-2 cursor-pointer transition-all flex flex-col justify-between min-h-[68px] ${
                baccaratSideResults?.bankerPair?.outcome === 'win'
                  ? 'bg-red-800/85 border-amber-300 ring-2 ring-amber-300/60'
                  : baccaratSideBets.bankerPair > 0
                  ? 'bg-[#2a0c10]/90 border-red-400 shadow'
                  : 'bg-[#07331b]/90 border-red-400/80 hover:border-red-300 hover:bg-[#143c24]'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <div>
                  <div className="font-serif font-black text-[10px] sm:text-[11px] text-red-300 leading-tight">
                    BANKER PAIR
                  </div>
                  <div className="font-mono font-bold text-[9px] sm:text-[10px] text-amber-200/90">{pairOdds} TO 1</div>
                </div>
                {renderSpotControls('side', 'bankerPair', 'Banker Pair', baccaratSideBets.bankerPair)}
              </div>
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                {renderChipStack(baccaratSideBets.bankerPair, 'bg-red-500 text-white border-red-200')}
                {renderSideOutcomeBadge('bankerPair')}
              </div>
            </div>

            {/* Center: BANKER Oval */}
            <div
              onClick={() => handleClickBaccaratMainSpot('banker')}
              className={`rounded-full border-[3px] px-4 py-2.5 cursor-pointer transition-all flex items-center justify-between gap-2 min-h-[68px] shadow-inner ${
                mainResolvedWin('banker')
                  ? 'bg-red-800/80 border-amber-300 ring-2 ring-amber-300/60 shadow-[0_0_24px_rgba(248,113,113,0.45)]'
                  : baccaratMainBets.banker > 0
                  ? 'bg-[#361015]/85 border-red-400 shadow-md'
                  : 'bg-[#08381d]/90 border-red-400/85 hover:border-red-300 hover:bg-[#0e4a28]'
              }`}
            >
              <div>
                <div className="font-serif font-black tracking-[0.18em] text-base sm:text-xl text-red-400 drop-shadow">
                  BANKER
                </div>
                <div className="font-mono font-bold text-[10px] text-amber-100/80">
                  {isAdvantage
                    ? '1:1 (No Comm · Nat 8 = 3:2)'
                    : isRigged
                    ? '0.95:1 (6=1:2 · 7=Push)'
                    : '0.95:1 (5% Comm)'}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {renderChipStack(baccaratMainBets.banker, 'bg-red-500 text-white border-red-200')}
                {renderSpotControls('main', 'banker', 'Banker', baccaratMainBets.banker)}
              </div>
            </div>

            {/* Middle-Right: Banker Dragon Bonus */}
            <div
              onClick={() => handleClickBaccaratSideSpot('bankerDragon')}
              className={`rounded-xl border-2 p-2 cursor-pointer transition-all flex flex-col justify-between min-h-[68px] ${
                baccaratSideResults?.bankerDragon?.outcome === 'win'
                  ? 'bg-red-800/85 border-amber-300 ring-2 ring-amber-300/60'
                  : baccaratSideBets.bankerDragon > 0
                  ? 'bg-[#2a0c10]/90 border-red-400 shadow'
                  : 'bg-[#07331b]/90 border-red-400/80 hover:border-red-300 hover:bg-[#143c24]'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <div>
                  <div className="font-serif font-black text-[10px] sm:text-[11px] text-red-300 leading-tight">
                    DRAGON BONUS
                  </div>
                  <div className="font-mono font-bold text-[9px] sm:text-[10px] text-amber-200/90">Banker · 30:1</div>
                </div>
                {renderSpotControls('side', 'bankerDragon', 'Banker Dragon Bonus', baccaratSideBets.bankerDragon)}
              </div>
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                {renderChipStack(baccaratSideBets.bankerDragon, 'bg-amber-400 text-slate-950 border-amber-100')}
                {renderSideOutcomeBadge('bankerDragon')}
              </div>
            </div>
          </div>

          {/* 4. LOWER ROW: PLAYER PAIR | PLAYER OVAL | PLAYER DRAGON BONUS */}
          <div className="grid grid-cols-[92px_1fr_92px] sm:grid-cols-[126px_1fr_126px] items-center gap-2 sm:gap-3">
            {/* Middle-Left: Player Pair */}
            <div
              onClick={() => handleClickBaccaratSideSpot('playerPair')}
              className={`rounded-xl border-2 p-2 cursor-pointer transition-all flex flex-col justify-between min-h-[68px] ${
                baccaratSideResults?.playerPair?.outcome === 'win'
                  ? 'bg-sky-800/85 border-amber-300 ring-2 ring-amber-300/60'
                  : baccaratSideBets.playerPair > 0
                  ? 'bg-[#0b233d]/90 border-sky-400 shadow'
                  : 'bg-[#07331b]/90 border-sky-400/80 hover:border-sky-300 hover:bg-[#143c24]'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <div>
                  <div className="font-serif font-black text-[10px] sm:text-[11px] text-sky-300 leading-tight">
                    PLAYER PAIR
                  </div>
                  <div className="font-mono font-bold text-[9px] sm:text-[10px] text-amber-200/90">{pairOdds} TO 1</div>
                </div>
                {renderSpotControls('side', 'playerPair', 'Player Pair', baccaratSideBets.playerPair)}
              </div>
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                {renderChipStack(baccaratSideBets.playerPair, 'bg-sky-400 text-slate-950 border-sky-100')}
                {renderSideOutcomeBadge('playerPair')}
              </div>
            </div>

            {/* Center: PLAYER Oval */}
            <div
              onClick={() => handleClickBaccaratMainSpot('player')}
              className={`rounded-full border-[3px] px-4 py-2.5 cursor-pointer transition-all flex items-center justify-between gap-2 min-h-[68px] shadow-inner ${
                mainResolvedWin('player')
                  ? 'bg-sky-800/80 border-amber-300 ring-2 ring-amber-300/60 shadow-[0_0_24px_rgba(56,189,248,0.45)]'
                  : baccaratMainBets.player > 0
                  ? 'bg-[#0b233d]/85 border-sky-400 shadow-md'
                  : 'bg-[#08381d]/90 border-sky-400/85 hover:border-sky-300 hover:bg-[#0e4a28]'
              }`}
            >
              <div>
                <div className="font-serif font-black tracking-[0.18em] text-base sm:text-xl text-sky-400 drop-shadow">
                  PLAYER
                </div>
                <div className="font-mono font-bold text-[10px] text-amber-100/80">
                  {isAdvantage ? '1:1 (Nat 9 = 3:2)' : '1 TO 1'}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {renderChipStack(baccaratMainBets.player, 'bg-sky-400 text-slate-950 border-sky-100')}
                {renderSpotControls('main', 'player', 'Player', baccaratMainBets.player)}
              </div>
            </div>

            {/* Middle-Right: Player Dragon Bonus */}
            <div
              onClick={() => handleClickBaccaratSideSpot('playerDragon')}
              className={`rounded-xl border-2 p-2 cursor-pointer transition-all flex flex-col justify-between min-h-[68px] ${
                baccaratSideResults?.playerDragon?.outcome === 'win'
                  ? 'bg-sky-800/85 border-amber-300 ring-2 ring-amber-300/60'
                  : baccaratSideBets.playerDragon > 0
                  ? 'bg-[#0b233d]/90 border-sky-400 shadow'
                  : 'bg-[#07331b]/90 border-sky-400/80 hover:border-sky-300 hover:bg-[#143c24]'
              }`}
            >
              <div className="flex items-start justify-between gap-1">
                <div>
                  <div className="font-serif font-black text-[10px] sm:text-[11px] text-sky-300 leading-tight">
                    DRAGON BONUS
                  </div>
                  <div className="font-mono font-bold text-[9px] sm:text-[10px] text-amber-200/90">Player · 30:1</div>
                </div>
                {renderSpotControls('side', 'playerDragon', 'Player Dragon Bonus', baccaratSideBets.playerDragon)}
              </div>
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                {renderChipStack(baccaratSideBets.playerDragon, 'bg-amber-400 text-slate-950 border-amber-100')}
                {renderSideOutcomeBadge('playerDragon')}
              </div>
            </div>
          </div>

          {/* 5. BOTTOM ROW: EITHER PAIR | VERTICAL LINE | PERFECT PAIR */}
          <div className="grid grid-cols-[1fr_2px_1fr] items-stretch gap-2 pt-0.5">
            {/* Either Pair */}
            <div
              onClick={() => handleClickBaccaratSideSpot('eitherPair')}
              className={`rounded-xl border-2 px-3 py-2 cursor-pointer transition-all flex items-center justify-between gap-2 min-h-[54px] ${
                baccaratSideResults?.eitherPair?.outcome === 'win'
                  ? 'bg-emerald-700/80 border-amber-300 ring-2 ring-amber-300/60'
                  : baccaratSideBets.eitherPair > 0
                  ? 'bg-[#0e5730] border-amber-300 shadow'
                  : 'bg-[#07331b]/90 border-amber-100/70 hover:border-amber-300 hover:bg-[#0b4726]'
              }`}
            >
              <div>
                <div className="font-serif font-black text-[11px] sm:text-xs text-amber-100 leading-tight">
                  EITHER PAIR
                </div>
                <div className="font-mono font-bold text-[9px] sm:text-[10px] text-amber-200/90">
                  5 TO 1{isAdvantage ? ' (3-Card Hand)' : ''}
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {renderSideOutcomeBadge('eitherPair')}
                {renderChipStack(baccaratSideBets.eitherPair, 'bg-amber-400 text-slate-950 border-amber-100')}
                {renderSpotControls('side', 'eitherPair', 'Either Pair', baccaratSideBets.eitherPair)}
              </div>
            </div>

            <div className="bg-amber-100/65 my-1" />

            {/* Perfect Pair */}
            <div
              onClick={() => handleClickBaccaratSideSpot('perfectPair')}
              className={`rounded-xl border-2 px-3 py-2 cursor-pointer transition-all flex items-center justify-between gap-2 min-h-[54px] ${
                baccaratSideResults?.perfectPair?.outcome === 'win'
                  ? 'bg-emerald-700/80 border-amber-300 ring-2 ring-amber-300/60'
                  : baccaratSideBets.perfectPair > 0
                  ? 'bg-[#0e5730] border-amber-300 shadow'
                  : 'bg-[#07331b]/90 border-amber-100/70 hover:border-amber-300 hover:bg-[#0b4726]'
              }`}
            >
              <div>
                <div className="font-serif font-black text-[11px] sm:text-xs text-amber-100 leading-tight">
                  PERFECT PAIR
                </div>
                <div className="font-mono font-bold text-[9px] sm:text-[10px] text-amber-200/90">
                  25 TO 1 · DOUBLE 200 TO 1
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {renderSideOutcomeBadge('perfectPair')}
                {renderChipStack(baccaratSideBets.perfectPair, 'bg-amber-400 text-slate-950 border-amber-100')}
                {renderSpotControls('side', 'perfectPair', 'Perfect Pair', baccaratSideBets.perfectPair)}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT FELT WING: 5 TREASURES QUICK SUMMARY ON FELT */}
        <div className="hidden lg:block px-3 py-2.5 text-amber-100/85 select-none pointer-events-none">
          <div className="text-[11px] font-serif font-bold text-amber-200 border-b border-amber-200/35 pb-1 mb-1.5 tracking-wide">
            5 Treasures &amp; Pairs
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 text-[10px] font-mono">
            <span className="text-amber-300">Fortune 7</span>
            <span className="text-amber-200 font-bold text-right tabular-nums">{fortune7Odds} to 1</span>
            <span className="text-emerald-300">Panda 8</span>
            <span className="text-amber-200 font-bold text-right tabular-nums">{panda8Odds} to 1</span>
            <span className="text-cyan-300">Heavenly 9</span>
            <span className="text-amber-200 font-bold text-right tabular-nums">{isRigged ? '8/50:1' : '10/75:1'}</span>
            <span className="text-rose-300">Blazing 7s</span>
            <span className="text-amber-200 font-bold text-right tabular-nums">{isUnfair ? '40/200:1' : '50/200:1'}</span>
            <span className="text-yellow-300">Cover All</span>
            <span className="text-amber-200 font-bold text-right tabular-nums">{isRigged ? '5:1' : isUnfair ? '5/12:1' : '6:1'}</span>
            <span className="text-emerald-50/85">P / B Pair</span>
            <span className="text-amber-200 font-bold text-right tabular-nums">{pairOdds} to 1</span>
            <span className="text-emerald-50/85">Perfect Pair</span>
            <span className="text-amber-200 font-bold text-right tabular-nums">25 / 200</span>
          </div>
        </div>
      </div>

      {/* OPTIONAL QUICK NUMERIC INPUT OVERLAY BAR WHEN EDITING A SPOT */}
      {editingSpot && !baccaratDealing && (
        <div className="z-20 max-w-md mx-auto w-full mb-2 bg-[#062916] border border-amber-300/70 rounded-xl px-3 py-2 flex items-center justify-between gap-2 shadow-xl">
          <div className="min-w-0">
            <div className="text-xs font-bold text-amber-200 truncate">
              Wager for {editingSpot.label}
            </div>
            <div className="text-[10px] font-mono text-emerald-200/80">
              Max {money(editingSpot.kind === 'main' ? currentBaccaratTier.maxBet : getBaccaratSideBetMax(editingSpot.key, currentBaccaratTier))}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              autoFocus
              value={baccaratInputTexts?.[editingSpot.key] ?? '0'}
              onChange={(e) =>
                editingSpot.kind === 'main'
                  ? handleBaccaratMainInputChange(editingSpot.key, e.target.value)
                  : handleBaccaratSideInputChange(editingSpot.key, e.target.value)
              }
              onBlur={() =>
                editingSpot.kind === 'main'
                  ? handleBaccaratMainInputBlur(editingSpot.key)
                  : handleBaccaratSideInputBlur(editingSpot.key)
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') {
                  e.currentTarget.blur();
                  setEditingSpot(null);
                }
              }}
              placeholder="0"
              className="w-24 bg-black/50 border border-amber-300/60 rounded-lg text-center font-mono font-bold text-white text-xs py-1 focus:outline-none focus:border-amber-300"
            />
            <button
              type="button"
              onClick={() => setEditingSpot(null)}
              className="px-2 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-xs cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM CHIP TRAY & DEAL BAR */}
      <div className="z-20 bg-[#062614]/95 p-3 sm:p-3.5 rounded-2xl border border-amber-200/30 shadow-2xl flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-amber-200/90 mr-1">Chip:</span>
          {currentBaccaratTier.chips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={baccaratDealing}
              onClick={() => setBaccaratSelectedChip(chip)}
              className={`px-3 py-1.5 rounded-xl font-black text-xs cursor-pointer border transition-transform tabular-nums ${
                baccaratSelectedChip === chip
                  ? 'bg-amber-400 text-slate-950 border-amber-200 scale-105 shadow-lg'
                  : 'bg-[#0b4223] hover:bg-[#11572f] text-amber-100 border-emerald-500/40'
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
                ? 'bg-amber-400 text-slate-950 border-amber-200 scale-105 shadow-lg'
                : 'bg-[#104d2a] hover:bg-[#156135] text-amber-200 border-amber-300/40'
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
                ? 'bg-rose-500 text-white border-rose-200 scale-105 shadow-lg'
                : 'bg-rose-950/90 hover:bg-rose-900 text-rose-200 border-rose-600/50'
            }`}
          >
            CLEAR
          </button>

          <button
            type="button"
            onClick={handleClearAllBaccaratBets}
            disabled={totalBaccaratWagers === 0 || baccaratDealing}
            className="px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold disabled:opacity-40 cursor-pointer ml-1"
          >
            Clear All Bets
          </button>
          <button
            type="button"
            onClick={handleRebetBaccarat}
            disabled={lastRebetTotal === 0 || baccaratDealing}
            className="px-3 py-1.5 rounded-xl bg-[#0b4223] hover:bg-[#11572f] text-amber-100 border border-emerald-500/40 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            Same Bet <Key>S</Key>
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[10px] text-emerald-200/75 font-bold uppercase tracking-wider">Total Wager</div>
            <div className="text-base font-black font-mono text-amber-300 tabular-nums">
              {money(totalBaccaratWagers)}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDealBaccarat}
            disabled={(mpStage === 'wager' && totalBaccaratWagers === 0) || baccaratDealing}
            className="px-7 py-2.5 rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:brightness-110 text-slate-950 font-black text-sm sm:text-base shadow-xl disabled:opacity-40 cursor-pointer transition-transform active:scale-95 flex items-center gap-2"
          >
            <Play size={17} fill="currentColor" />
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
