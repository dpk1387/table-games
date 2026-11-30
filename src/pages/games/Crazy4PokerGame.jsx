import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import {
  best4CardHand,
  getCrazy4MaxPlayMultiplier,
  getCrazy4SuperBonusMultiplier,
  getCrazy4QueensUpPaytable,
  getCrazy4DiamondzPaytable,
  CRAZY4_HAND_ROWS,
  CRAZY4_DIAMONDZ_ROWS,
} from '@/lib/casino/crazy4poker';
import { Play, X } from 'lucide-react';

export default function Crazy4PokerGame({ ctx }) {
  const {
    bankroll,
    c4Bets,
    c4DealerCards,
    c4Dealing,
    c4Error,
    c4InputTexts,
    c4LastBets,
    c4PlayerCards,
    c4ResultBanner,
    c4SelectedChip,
    c4Stage,
    currentC4Tier,
    handleAddC4Chip,
    handleClearAllC4Bets,
    handleClearC4Bet,
    handleC4Fold,
    handleC4InputBlur,
    handleC4InputChange,
    handleC4Play,
    handleC4PlayInputBlur,
    handleC4PlayInputChange,
    handleDealC4,
    handleNextC4Hand,
    handleRebetC4,
    isAdvantage,
    isMultiplayer,
    isRigged,
    isUnfair,
    money,
    setC4SelectedChip,
  } = ctx;

  const playerBest = c4PlayerCards.length === 5 ? best4CardHand(c4PlayerCards) : null;
  const dealerBest = c4Stage === 'showdown' && c4DealerCards.length === 5 ? best4CardHand(c4DealerCards) : null;
  const ante = c4Bets.ante || 0;
  const sideSum = (c4Bets.superBonus || 0) + (c4Bets.queensUp || 0) + (c4Bets.diamondz || 0);
  const maxMult = playerBest ? getCrazy4MaxPlayMultiplier(playerBest, { isUnfair, isRigged }) : 1;
  const superBonusTable = (hand) => getCrazy4SuperBonusMultiplier(hand, isUnfair);
  const diamondzPaytable = getCrazy4DiamondzPaytable({ isUnfair, isRigged });
  const queensUpPaytable = getCrazy4QueensUpPaytable(isUnfair);

  const betCircle = (betType, label, accent, ringClass, hint) => {
    const value = c4Bets[betType] || 0;
    const active = value > 0;
    return (
      <div
        onClick={() => handleAddC4Chip(betType, c4SelectedChip)}
        className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 shadow-md relative shrink-0 ${
          active
            ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_12px_rgba(6,182,212,0.4)]'
            : `bg-[#180413] ${ringClass} hover:border-pink-300`
        }`}
      >
        {c4Stage === 'betting' && !c4Dealing && active && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClearC4Bet(betType);
            }}
            className="absolute top-1 right-2 p-0.5 rounded-full bg-rose-950 text-rose-300 hover:bg-rose-900"
            title={`Clear ${label}`}
          >
            <X size={9} />
          </button>
        )}
        <span className={`text-[9px] sm:text-[10px] font-black tracking-wider uppercase text-center leading-tight px-1 ${accent}`}>{label}</span>
        <input
          type="text"
          disabled={c4Stage !== 'betting' || c4Dealing}
          value={c4InputTexts[betType] ?? ''}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleC4InputChange(betType, e.target.value)}
          onBlur={() => handleC4InputBlur(betType)}
          placeholder="0"
          className="w-14 sm:w-16 bg-black/50 border border-amber-500/40 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
        />
        <span className="text-[7.5px] text-pink-300/75 font-mono text-center leading-tight px-1 truncate max-w-[76px]">{hint}</span>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto w-full my-1 sm:my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#2d0a20] via-[#210718] to-[#1a0410] border-4 sm:border-8 border-[#4e133c] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2 sm:p-3 flex flex-col justify-between gap-2 relative overflow-hidden text-white font-sans">
      {c4Error && (
        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
          ⚠️ {c4Error}
        </div>
      )}

      {isMultiplayer && (
        <div className="p-2 rounded-xl bg-amber-950/80 border border-amber-500/60 text-amber-200 text-xs text-center font-semibold z-20">
          Crazy 4 Poker is heads-up only — play it in a solo session.
        </div>
      )}

      {/* DEALER + RULES STRIP */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-3 md:gap-6 bg-[#24061a]/80 border border-pink-800/60 rounded-2xl p-2 sm:p-2.5 z-10">
        <div className="flex flex-col items-center gap-1 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <span className="text-[10px] uppercase tracking-widest text-pink-300 font-black">Dealer</span>
            {dealerBest && (
              <span className="text-[11px] font-bold text-amber-300 font-mono">
                ({dealerBest.name}){c4ResultBanner?.qualifyNote?.includes('No Qualify') ? ' · No Qualify' : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {c4DealerCards.length > 0 ? (
              c4DealerCards.map((c, i) => <CardView key={`c4-d-${i}`} card={c} size="small" />)
            ) : (
              [0, 1, 2, 3, 4].map((i) => <CardView key={`c4-db-${i}`} card={{ hidden: true }} size="small" />)
            )}
          </div>
        </div>

        <div className="hidden md:block w-px h-12 bg-pink-800/60" />

        <div className="flex flex-col items-center md:items-start gap-0.5 text-center md:text-left">
          <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
            {isRigged
              ? 'Ace-High Qualifies · 2x Max with Two Pair+ · Bonus Loses on No Qualify · DiamondZ FOR 1'
              : isUnfair
              ? 'K-High Qualifies · 3x Only with Two Pair+ · Reduced Side Bet Pays'
              : isAdvantage
              ? 'K-High Qualifies · Play 1x–3x · DiamondZ 3♦ w/ A♦ or K♦ Pushes'
              : 'K-High Qualifies · Play 1x–3x · Pair of Aces+ Unlocks 3x'}
          </div>
          <div className="text-[10px] text-pink-200/90 font-mono flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-0.5">
            <span>Best 4 of 5 Cards</span>
            <span>Super Bonus = Ante</span>
            <span>Queens Up &amp; DiamondZ optional</span>
          </div>
        </div>
      </div>

      {/* RESULT BANNER */}
      {c4ResultBanner && (
        <div className="p-2 rounded-2xl bg-gradient-to-r from-pink-950 via-[#2c081f] to-pink-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-black text-amber-300">🏆 {c4ResultBanner.text}</span>
            <span className="text-pink-200 font-mono text-[11px]">{c4ResultBanner.qualifyNote}</span>
            {c4Bets.diamondz > 0 && c4ResultBanner.diamondCount !== undefined && (
              <span className="text-[11px] font-mono text-cyan-300">
                (10-Card Pool: {c4ResultBanner.diamondCount}♦)
              </span>
            )}
          </div>
          <div className={`text-sm font-mono font-black ${c4ResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {c4ResultBanner.netProfit >= 0 ? `+${money(c4ResultBanner.netProfit)}` : `-${money(Math.abs(c4ResultBanner.netProfit))}`}
          </div>
          {c4ResultBanner.notes?.length > 0 && (
            <div className="w-full text-[10px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-pink-800/60 pt-0.5">
              {c4ResultBanner.notes.map((note, i) => (
                <span key={i}><span className="text-amber-400">▪</span> {note}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-stretch z-10 flex-1">
        {/* LEFT FELT: IMAGE LAYOUT (COL 1: QUEENS UP -> ANTE -> PLAY · COL 2: DIAMONDZ -> SUPER BONUS -> DIAMONDZ PAYS) */}
        <div className="lg:col-span-6 bg-[#24081a] p-2.5 sm:p-3 rounded-2xl border-2 border-pink-600/60 shadow-2xl flex flex-col justify-between gap-2">
          <div className="text-[9px] sm:text-[10px] font-mono uppercase tracking-widest text-pink-200/80 text-center">
            Dealer qualifies with {isRigged ? 'Ace-High' : 'King-High'} or better
          </div>

          {/* 2-COLUMN ALIGNED CIRCLE GRID */}
          <div className="relative grid grid-cols-2 gap-x-6 sm:gap-x-10 gap-y-2 sm:gap-y-2.5 w-full max-w-sm sm:max-w-md mx-auto place-items-center">
            {/* Row 1: Queens Up (left) | DiamondZ (right) */}
            <div className="w-full flex justify-center">
              {betCircle('queensUp', 'Queens Up', 'text-fuchsia-300', 'border-fuchsia-500/70', 'Q-Q or better')}
            </div>
            <div className="w-full flex justify-center">
              {betCircle('diamondz', 'DiamondZ', 'text-cyan-300', 'border-cyan-500/70', '10-card ♦ pool')}
            </div>

            {/* Row 2: Ante (left) = Super Bonus (right) */}
            <div className="relative w-full flex justify-center">
              {betCircle('ante', 'Ante', 'text-amber-300', 'border-amber-400/70', 'min ' + money(currentC4Tier.minBet))}
              <span className="absolute -right-4 sm:-right-6 top-1/2 -translate-y-1/2 text-xl font-black text-amber-300/90 select-none z-10">
                =
              </span>
            </div>
            <div className="w-full flex justify-center">
              {betCircle('superBonus', 'Super Bonus', 'text-amber-300', 'border-amber-500/70', '= Ante')}
            </div>

            {/* Row 3: Play Circle (left) | DiamondZ Paytable (right) */}
            <div className="w-full flex justify-center">
              <div
                className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border-2 flex flex-col items-center justify-center gap-0.5 shadow-md ${
                  (c4Bets.play || 0) > 0
                    ? 'bg-amber-400/20 border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.4)]'
                    : 'bg-[#140410] border-pink-700/70'
                }`}
              >
                <span className="text-[9px] sm:text-[10px] font-black tracking-wider uppercase text-amber-300">Play</span>
                <span className="text-xs sm:text-sm font-mono font-black text-white">
                  {(c4Bets.play || 0) > 0 ? money(c4Bets.play) : ante > 0 ? `1x–${maxMult}x` : '0'}
                </span>
                <span className="text-[7.5px] font-mono text-pink-300/80 text-center px-1 leading-tight">
                  {isRigged ? '2x w/ 2P+' : isUnfair ? '3x w/ 2P+' : '3x w/ A-A+'}
                </span>
              </div>
            </div>

            <div className="w-full max-w-[170px] bg-[#1a0410] border border-cyan-700/60 rounded-xl p-1.5 text-[8.5px] sm:text-[9px] font-mono shadow">
              <div className="text-[9px] uppercase tracking-widest text-cyan-300 font-black mb-0.5 flex justify-between">
                <span>DiamondZ Pays</span>
                <span className="text-[7.5px] font-mono text-amber-300">{isRigged ? 'FOR 1' : 'TO 1'}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[8.5px] sm:text-[9px] font-mono text-pink-100">
                {CRAZY4_DIAMONDZ_ROWS.map((cnt) => (
                  <div key={`dz-${cnt}`} className="flex justify-between gap-1">
                    <span>{cnt}♦</span>
                    <span className="text-cyan-300 font-bold">{diamondzPaytable[cnt]?.toLocaleString()}:1</span>
                  </div>
                ))}
              </div>
              {isAdvantage && (
                <div className="text-[8px] text-emerald-300 pt-0.5 mt-0.5 border-t border-pink-900/60 leading-tight">
                  3♦ w/ A♦/K♦: Push
                </div>
              )}
            </div>
          </div>

          {/* BOTTOM SIDE-BY-SIDE PAYTABLES: SUPER BONUS & QUEENS UP */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
            <div className="bg-[#1a0410] border border-pink-800/70 rounded-xl p-1.5 text-[9px] font-mono">
              <div className="text-[9px] font-black tracking-widest text-amber-300 uppercase mb-0.5">Super Bonus (= Ante)</div>
              <div className="space-y-0.5 text-pink-200">
                <div className="flex justify-between"><span>Four Aces</span><span className="text-amber-300 font-bold">{isUnfair ? '100' : '200'}:1</span></div>
                <div className="flex justify-between"><span>Four of a Kind</span><span className="text-amber-300 font-bold">{isUnfair ? '20' : '30'}:1</span></div>
                <div className="flex justify-between"><span>Straight Flush</span><span className="text-amber-300 font-bold">{isUnfair ? '10' : '15'}:1</span></div>
                <div className="flex justify-between"><span>Three of a Kind</span><span className="text-amber-300 font-bold">2:1</span></div>
                <div className="flex justify-between"><span>Flush</span><span className="text-amber-300 font-bold">3:2</span></div>
                <div className="flex justify-between"><span>Straight</span><span className="text-amber-300 font-bold">1:1</span></div>
              </div>
            </div>

            <div className="bg-[#1a0410] border border-pink-800/70 rounded-xl p-1.5 text-[9px] font-mono">
              <div className="text-[9px] font-black tracking-widest text-fuchsia-300 uppercase mb-0.5">Queens Up</div>
              <div className="space-y-0.5 text-pink-200">
                {CRAZY4_HAND_ROWS.filter((row) => row.category >= 1).map((row) => (
                  <div key={`qu-${row.category}`} className="flex justify-between gap-1">
                    <span className="truncate">{row.category === 1 ? 'Pair of Queens+' : row.name}</span>
                    <span className="text-fuchsia-300 font-bold">{queensUpPaytable[row.category]}:1</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: PLAYER CARDS + ACTIONS */}
        <div className="lg:col-span-6 bg-[#24061a]/90 p-3 rounded-2xl border border-pink-700/60 shadow-2xl flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-3 bg-[#1a0410] p-2.5 rounded-xl border border-pink-800/60">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest text-pink-300 font-black">Player Cards (best 4 of 5)</span>
              {playerBest && (
                <span className="text-xs font-bold text-emerald-400 font-mono">
                  {playerBest.name}
                  {playerBest.isFourAces ? ' · Four Aces' : ''}
                  {superBonusTable(playerBest) > 0 ? ` · SB ${superBonusTable(playerBest)}:1` : ''}
                </span>
              )}
              {playerBest && maxMult > 1 && (
                <span className="text-[10px] font-mono text-amber-300">Play up to {maxMult}x available</span>
              )}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              {c4PlayerCards.length > 0 ? (
                c4PlayerCards.map((c, i) => <CardView key={`c4-p-${i}`} card={c} size="small" />)
              ) : (
                [0, 1, 2, 3, 4].map((i) => <CardView key={`c4-pb-${i}`} card={{ hidden: true }} size="small" />)
              )}
            </div>
          </div>

          {!c4Dealing && c4Stage === 'decision' && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1a0410] p-2.5 rounded-xl border border-pink-800/60">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-widest text-pink-300 font-black">Play wager</span>
                  <span className="text-[10px] font-mono text-pink-300/70">
                    1x = {money(ante)} · max {maxMult}x = {money(ante * maxMult)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[1, 2, 3].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => handleC4Play(mult)}
                      disabled={mult > maxMult || (ante + sideSum + ante * mult) > bankroll}
                      className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 disabled:border-slate-800 border border-amber-300/60 text-slate-950 font-black text-[11px] shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95"
                    >
                      Play {mult}x
                    </button>
                  ))}
                  <input
                    type="text"
                    value={c4InputTexts.play}
                    onChange={(e) => handleC4PlayInputChange(e.target.value)}
                    onBlur={handleC4PlayInputBlur}
                    className="w-20 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-xs py-1 focus:outline-none focus:border-amber-400"
                    placeholder={money(ante)}
                  />
                  <button
                    type="button"
                    onClick={() => handleC4Play(null)}
                    disabled={(ante + sideSum + ante) > bankroll}
                    className="px-3 py-1.5 rounded-lg bg-pink-700 hover:bg-pink-600 disabled:opacity-40 text-white font-black text-[11px] shadow cursor-pointer transition-all active:scale-95"
                  >
                    Play
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={handleC4Fold}
                className="py-2 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
              >
                Fold (Forfeit Ante &amp; Super Bonus) <Key>F</Key>
              </button>
            </div>
          )}

          {c4Stage === 'betting' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1a0410] p-2.5 rounded-xl border border-pink-800/80">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => setC4SelectedChip('clear')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    c4SelectedChip === 'clear' ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400' : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                  }`}
                >
                  ✕ Clear
                </button>
                <button
                  type="button"
                  onClick={() => setC4SelectedChip('max')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    c4SelectedChip === 'max' ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300' : 'bg-rose-900/80 text-rose-100 border border-rose-500/60 hover:bg-rose-800'
                  }`}
                >
                  MAX
                </button>
                {currentC4Tier.chips.map((chipVal) => (
                  <button
                    key={chipVal}
                    type="button"
                    onClick={() => setC4SelectedChip(chipVal)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                      c4SelectedChip === chipVal ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300' : 'bg-[#350d26] text-pink-200 border border-pink-700 hover:bg-[#4a1432]'
                    }`}
                  >
                    {money(chipVal)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={handleClearAllC4Bets}
                  disabled={c4Dealing || (ante + sideSum <= 0)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={handleRebetC4}
                  disabled={c4Dealing || (c4LastBets.ante || 0) <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-900 hover:bg-pink-800 disabled:opacity-40 text-pink-200 text-[11px] font-bold cursor-pointer"
                >
                  Same Bet <Key>S</Key>
                </button>
                <button
                  type="button"
                  onClick={handleDealC4}
                  disabled={c4Dealing || ante <= 0}
                  className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                    c4Dealing || ante <= 0
                      ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                      : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                  }`}
                >
                  <Play size={14} />
                  <span>{c4Dealing ? 'Dealing...' : 'Deal Hand'}</span>
                </button>
              </div>
            </div>
          ) : c4Stage === 'showdown' ? (
            <div className="flex items-center justify-end gap-2 bg-[#1a0410] p-2.5 rounded-xl border border-pink-800/80">
              <button
                type="button"
                onClick={handleNextC4Hand}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-pink-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
              >
                Start Next Hand →
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between bg-[#1a0410] px-3 py-2 rounded-xl border border-pink-800/80 text-xs font-mono text-pink-200">
              <span>{c4Dealing ? 'Dealing cards...' : <>Play 1x–{maxMult}x to stay in, or Fold<Key>F</Key></>}</span>
              <span className="font-black text-amber-300">
                Total In: {money(ante + sideSum + (c4Bets.play || 0))}
              </span>
            </div>
          )}

          <div className="text-[10px] font-mono text-pink-300/75 text-center bg-[#140410]/70 rounded-xl p-2 border border-pink-900/50">
            Super Bonus pushes if you stay in &amp; beat or tie the dealer short of a Straight{isRigged ? ' (Rigged: loses when dealer fails to qualify)' : ''}. DiamondZ counts all ♦ across your 5 cards + dealer's 5 cards.
          </div>
        </div>
      </div>

      <span className="hidden">{money(bankroll)}</span>
    </div>
  );
}
