import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import {
  best4CardHand,
  getCrazy4MaxPlayMultiplier,
  getCrazy4SuperBonusMultiplier,
  getCrazy4QueensUpPaytable,
  CRAZY4_HAND_ROWS,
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
  const maxMult = playerBest ? getCrazy4MaxPlayMultiplier(playerBest, { isUnfair, isRigged }) : 1;
  const superBonusTable = (hand) => getCrazy4SuperBonusMultiplier(hand, isUnfair);

  const betBox = (betType, label, accent, hint) => {
    const value = c4Bets[betType] || 0;
    const active = value > 0;
    return (
      <div
        onClick={() => handleAddC4Chip(betType, c4SelectedChip)}
        className={`py-2 px-2 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
          active ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]' : 'bg-[#180413] border-pink-700/60 hover:border-pink-400'
        }`}
      >
        {c4Stage === 'betting' && !c4Dealing && active && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClearC4Bet(betType);
            }}
            className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
            title={`Clear ${label}`}
          >
            <X size={11} />
          </button>
        )}
        <span className={`text-[10px] font-black tracking-wider uppercase ${accent}`}>{label}</span>
        <input
          type="text"
          disabled={c4Stage !== 'betting' || c4Dealing}
          value={c4InputTexts[betType]}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleC4InputChange(betType, e.target.value)}
          onBlur={() => handleC4InputBlur(betType)}
          placeholder="0"
          className="w-20 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
        />
        <span className="text-[9px] text-pink-300/70 font-mono">{hint}</span>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#2d0a20] via-[#210718] to-[#1a0410] border-4 sm:border-8 border-[#4e133c] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">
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
      <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 bg-[#24061a]/80 border border-pink-800/60 rounded-2xl p-2.5 sm:p-3 z-10">
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <span className="text-[10px] uppercase tracking-widest text-pink-300 font-black">Dealer</span>
            {dealerBest && (
              <span className="text-[11px] font-bold text-amber-300 font-mono">
                ({dealerBest.name}){c4ResultBanner?.qualifyNote?.includes('No Qualify') ? ' · No Qualify' : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {c4DealerCards.length > 0 ? (
              c4DealerCards.map((c, i) => <CardView key={`c4-d-${i}`} card={c} size="small" />)
            ) : (
              [0, 1, 2, 3, 4].map((i) => <CardView key={`c4-db-${i}`} card={{ hidden: true }} size="small" />)
            )}
          </div>
        </div>

        <div className="hidden md:block w-px h-16 bg-pink-800/60" />

        <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
          <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
            {isRigged
              ? 'Ace-High Qualifies · 2x Max with Two Pair+ · Bonus Loses on No Qualify'
              : isUnfair
              ? 'K-High Qualifies · 3x Only with Two Pair+ · Reduced Bonus Pays'
              : 'K-High Qualifies · Play 1x–3x · Aces or Better Unlocks 3x'}
          </div>
          <div className="text-[11px] text-pink-200/90 font-mono flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-0.5">
            <span>Best 4 of 5 Cards</span>
            <span>Super Bonus = Ante</span>
            <span>Queens Up optional</span>
          </div>
        </div>
      </div>

      {/* RESULT BANNER */}
      {c4ResultBanner && (
        <div className="p-2.5 rounded-2xl bg-gradient-to-r from-pink-950 via-[#2c081f] to-pink-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-black text-amber-300">🏆 {c4ResultBanner.text}</span>
            <span className="text-pink-200 font-mono text-[11px]">{c4ResultBanner.qualifyNote}</span>
          </div>
          <div className={`text-sm font-mono font-black ${c4ResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {c4ResultBanner.netProfit >= 0 ? `+${money(c4ResultBanner.netProfit)}` : `-${money(Math.abs(c4ResultBanner.netProfit))}`}
          </div>
          {c4ResultBanner.notes?.length > 0 && (
            <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-pink-800/60 pt-1">
              {c4ResultBanner.notes.map((note, i) => (
                <span key={i}><span className="text-amber-400">▪</span> {note}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">
        {/* LEFT: BETS + PAYTABLES */}
        <div className="lg:col-span-5 bg-[#24081a] p-3 rounded-2xl border-2 border-pink-600/60 shadow-2xl flex flex-col justify-center gap-2">
          <div className="grid grid-cols-3 gap-2">
            {betBox('ante', 'Ante', 'text-cyan-300', 'min ' + money(currentC4Tier.minBet))}
            {betBox('superBonus', 'Super Bonus', 'text-amber-300', '= ante')}
            {betBox('queensUp', 'Queens Up', 'text-fuchsia-300', 'Q-Q or better')}
          </div>

          <div className="bg-[#1a0410] border border-pink-800/70 rounded-xl p-2">
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-black mb-1">Super Bonus (mandatory)</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono text-pink-200">
              <div className="flex justify-between gap-2"><span>Four Aces</span><span className="text-amber-300 font-bold">{isUnfair ? '100' : '200'}:1</span></div>
              <div className="flex justify-between gap-2"><span>Four of a Kind</span><span className="text-amber-300 font-bold">{isUnfair ? '20' : '30'}:1</span></div>
              <div className="flex justify-between gap-2"><span>Straight Flush</span><span className="text-amber-300 font-bold">{isUnfair ? '10' : '15'}:1</span></div>
              <div className="flex justify-between gap-2"><span>Three of a Kind</span><span className="text-amber-300 font-bold">2:1</span></div>
              <div className="flex justify-between gap-2"><span>Flush</span><span className="text-amber-300 font-bold">3:2</span></div>
              <div className="flex justify-between gap-2"><span>Straight</span><span className="text-amber-300 font-bold">1:1</span></div>
            </div>
          </div>

          <div className="bg-[#1a0410] border border-pink-800/70 rounded-xl p-2">
            <div className="text-[10px] uppercase tracking-widest text-fuchsia-300 font-black mb-1">Queens Up</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono text-pink-200">
              {CRAZY4_HAND_ROWS.filter((row) => row.category >= 1).map((row) => (
                <div key={`qu-${row.category}`} className="flex justify-between gap-2">
                  <span>{row.category === 1 ? 'Pair of Queens+' : row.name}</span>
                  <span className="text-fuchsia-300 font-bold">{getCrazy4QueensUpPaytable(isUnfair)[row.category]}:1</span>
                </div>
              ))}
            </div>
          </div>

          <div className="text-[10px] font-mono text-pink-300/80 text-center">
            Super Bonus is paid on straights and better, and pushes when your hand beats or ties the dealer short of a straight{isRigged ? ' — rigged: it is lost when the dealer does not qualify' : ''}.
          </div>
        </div>

        {/* RIGHT: PLAYER CARDS + ACTIONS */}
        <div className="lg:col-span-7 bg-[#24061a]/90 p-3 rounded-2xl border border-pink-700/60 shadow-2xl flex flex-col justify-between gap-2.5">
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
              <div className="flex items-center justify-between gap-2 bg-[#1a0410] p-2 rounded-xl border border-pink-800/60">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-widest text-pink-300 font-black">Play wager</span>
                  <span className="text-[10px] font-mono text-pink-300/70">
                    1x = {money(ante)} · max {maxMult}x = {money(ante * maxMult)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => handleC4Play(mult)}
                      disabled={mult > maxMult || (ante + (c4Bets.superBonus || 0) + (c4Bets.queensUp || 0) + ante * mult) > bankroll}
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
                    disabled={(ante + (c4Bets.superBonus || 0) + (c4Bets.queensUp || 0) + ante) > bankroll}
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
                  disabled={c4Dealing || (ante + (c4Bets.superBonus || 0) + (c4Bets.queensUp || 0) <= 0)}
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
              <span>{c4Dealing ? 'Dealing cards...' : <>Play 1x–3x to stay in, or Fold<Key>F</Key></>}</span>
              <span className="font-black text-amber-300">
                Total In: {money((c4Bets.ante || 0) + (c4Bets.superBonus || 0) + (c4Bets.queensUp || 0) + (c4Bets.play || 0))}
              </span>
            </div>
          )}
        </div>
      </div>

      {isAdvantage && (
        <div className="text-[10px] text-pink-300/70 font-mono text-center">
          Advantage tables run standard Crazy 4 Poker rules — no dealer cards are exposed.
        </div>
      )}
      <span className="hidden">{money(bankroll)}</span>
    </div>
  );
}
