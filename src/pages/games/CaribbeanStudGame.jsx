import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { evaluate7CardPokerHand } from '@/lib/casino/poker';
import { getCaribbeanPaytable, formatCaribbeanPay, CARIBBEAN_RAISE_ROWS } from '@/lib/casino/caribbeanstud';
import { Play, X } from 'lucide-react';

export default function CaribbeanStudGame({ ctx }) {
  const {
    bankroll,
    cspBets,
    cspDealerCards,
    cspDealing,
    cspError,
    cspInputTexts,
    cspLastBets,
    cspPlayerCards,
    cspResultBanner,
    cspSelectedChip,
    cspStage,
    currentCspTier,
    handleAddCspChip,
    handleClearAllCspBets,
    handleClearCspBet,
    handleCspFold,
    handleCspInputBlur,
    handleCspInputChange,
    handleCspRaise,
    handleDealCsp,
    handleNextCspHand,
    handleRebetCsp,
    isAdvantage,
    isMultiplayer,
    isRigged,
    isUnfair,
    money,
    setCspSelectedChip,
  } = ctx;

  const paytable = getCaribbeanPaytable(isUnfair, isRigged);
  const dealerEval = cspStage === 'showdown' && cspDealerCards.length === 5 ? evaluate7CardPokerHand(cspDealerCards) : null;
  const playerEval = cspStage !== 'betting' && cspPlayerCards.length === 5 ? evaluate7CardPokerHand(cspPlayerCards) : null;
  const raiseAmount = (cspBets.ante || 0) * 2;
  const activeRaise = cspBets.raise || 0;

  return (
    <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#2d0a28] via-[#21071e] to-[#140411] border-4 sm:border-8 border-[#4e1346] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">
      {cspError && (
        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
          ⚠️ {cspError}
        </div>
      )}

      {isMultiplayer && (
        <div className="p-2 rounded-xl bg-amber-950/80 border border-amber-500/60 text-amber-200 text-xs text-center font-semibold z-20">
          Caribbean Stud is heads-up only — play it in a solo session.
        </div>
      )}

      {/* DEALER + RULES STRIP */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 bg-[#1c0619]/80 border border-fuchsia-800/60 rounded-2xl p-2.5 sm:p-3 z-10">
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <span className="text-[10px] uppercase tracking-widest text-fuchsia-300 font-black">Dealer</span>
            {dealerEval && (
              <span className="text-[11px] font-bold text-amber-300 font-mono">
                ({dealerEval.name}){cspResultBanner?.qualifyNote?.includes('No Qualify') ? ' · No Qualify' : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {cspDealerCards.length > 0 ? (
              cspDealerCards.map((c, i) => <CardView key={`csp-d-${i}`} card={c} size="small" />)
            ) : (
              [0, 1, 2, 3, 4].map((i) => <CardView key={`csp-db-${i}`} card={{ hidden: true }} size="small" />)
            )}
          </div>
        </div>

        <div className="hidden md:block w-px h-16 bg-fuchsia-800/60" />

        <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
          <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
            {isAdvantage
              ? 'Two Dealer Cards Exposed · Any Ace-High Qualifies'
              : isRigged
              ? 'Dealer Needs a Pair · Ante Loses Under Two Pair Without a Qualify'
              : isUnfair
              ? 'A-K Qualifies · Reduced Raise Paytable'
              : 'A-K Qualifies · Raise 2x to Stay In'}
          </div>
          <div className="text-[11px] text-fuchsia-200/90 font-mono flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-0.5">
            <span>Raise: 2x Ante</span>
            <span>Ante Pays 1:1</span>
            <span>No-Qualify Raise Pushes</span>
          </div>
        </div>
      </div>

      {/* RESULT BANNER */}
      {cspResultBanner && (
        <div className="p-2.5 rounded-2xl bg-gradient-to-r from-fuchsia-950 via-[#2c0827] to-fuchsia-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-black text-amber-300">🏆 {cspResultBanner.text}</span>
            <span className="text-fuchsia-200 font-mono text-[11px]">{cspResultBanner.qualifyNote}</span>
          </div>
          <div className={`text-sm font-mono font-black ${cspResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {cspResultBanner.netProfit >= 0 ? `+${money(cspResultBanner.netProfit)}` : `-${money(Math.abs(cspResultBanner.netProfit))}`}
          </div>
          {cspResultBanner.notes?.length > 0 && (
            <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-fuchsia-800/60 pt-1">
              {cspResultBanner.notes.map((note, i) => (
                <span key={i}><span className="text-amber-400">▪</span> {note}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">
        {/* LEFT FELT: LEFT HALF ANTE -> RAISE (2X) | RIGHT HALF RAISE PAYTABLE */}
        <div className="lg:col-span-6 bg-[#240821] p-3.5 rounded-2xl border-2 border-fuchsia-600/60 shadow-2xl grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
          {/* Left Half: Ante stacked over Raise (2X) */}
          <div className="flex flex-col items-center justify-center gap-3">
            <div
              onClick={() => handleAddCspChip('ante', cspSelectedChip)}
              className={`w-full max-w-[190px] py-3 px-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
                (cspBets.ante || 0) > 0
                  ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]'
                  : 'bg-[#180416] border-fuchsia-700/60 hover:border-fuchsia-400'
              }`}
            >
              {cspStage === 'betting' && !cspDealing && (cspBets.ante || 0) > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClearCspBet('ante');
                  }}
                  className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
                  title="Clear Ante"
                >
                  <X size={11} />
                </button>
              )}
              <span className="text-xs font-black tracking-widest uppercase text-cyan-300">Ante</span>
              <input
                type="text"
                disabled={cspStage !== 'betting' || cspDealing}
                value={cspInputTexts.ante}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => handleCspInputChange('ante', e.target.value)}
                onBlur={() => handleCspInputBlur('ante')}
                placeholder="0"
                className="w-24 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-sm py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
              />
              <span className="text-[9px] text-fuchsia-300/70 font-mono">min {money(currentCspTier.minBet)}</span>
            </div>

            <div className="text-[10px] font-mono text-fuchsia-300/60 uppercase tracking-widest">▼ 2x Raise ▼</div>

            <div
              className={`w-full max-w-[190px] py-3 px-3 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 shadow ${
                activeRaise > 0
                  ? 'bg-amber-400/20 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                  : 'bg-[#130311] border-fuchsia-900/80'
              }`}
            >
              <span className="text-xs font-black text-amber-300 tracking-widest uppercase">Raise (2x)</span>
              <span className="text-base font-mono font-black text-amber-300">{money(activeRaise || raiseAmount)}</span>
              <span className="text-[9px] font-mono text-fuchsia-300/70">
                {activeRaise > 0 ? 'Locked In' : cspStage === 'decision' ? 'Click Raise or [R]' : 'Equal to 2x Ante'}
              </span>
            </div>
          </div>

          {/* Right Half: Raise Paytable */}
          <div className="bg-[#140411] border border-fuchsia-800/70 rounded-xl p-3 flex flex-col justify-between h-full">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-amber-300 font-black mb-1.5 border-b border-fuchsia-800/60 pb-1 text-center">
                Raise Paytable ({isRigged ? 'Rigged' : isUnfair ? 'Unfair' : 'Fair'})
              </div>
              <div className="space-y-1 text-[11px] font-mono text-fuchsia-200">
                {CARIBBEAN_RAISE_ROWS.map((row) => (
                  <div key={row.category} className="flex items-center justify-between gap-2">
                    <span className="truncate">{row.name}</span>
                    <span className="text-amber-300 font-bold shrink-0">{formatCaribbeanPay(paytable[row.category] || 0)}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-fuchsia-900/60 text-fuchsia-300/80">
                  <span>High Card Win</span>
                  <span className="text-amber-300 font-bold">1:1</span>
                </div>
              </div>
            </div>
            <div className="text-[9px] font-mono text-fuchsia-300/75 text-center mt-2 pt-1.5 border-t border-fuchsia-900/60">
              {isRigged
                ? 'Qualifies w/ Pair+ · Under Two Pair loses Ante on no qualify'
                : isAdvantage
                ? '2 dealer cards exposed · Any Ace qualifies'
                : 'Dealer qualifies with Ace-King or better'}
            </div>
          </div>
        </div>

        {/* RIGHT: PLAYER CARDS + ACTIONS */}
        <div className="lg:col-span-6 bg-[#1c0619]/90 p-3 rounded-2xl border border-fuchsia-700/60 shadow-2xl flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-3 bg-[#140411] p-2.5 rounded-xl border border-fuchsia-800/60">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest text-fuchsia-300 font-black">Player Cards</span>
              {playerEval && <span className="text-xs font-bold text-emerald-400 font-mono">{playerEval.name}</span>}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              {cspPlayerCards.length > 0 ? (
                cspPlayerCards.map((c, i) => <CardView key={`csp-p-${i}`} card={c} size="small" />)
              ) : (
                [0, 1, 2, 3, 4].map((i) => <CardView key={`csp-pb-${i}`} card={{ hidden: true }} size="small" />)
              )}
            </div>
          </div>

          {!cspDealing && cspStage === 'decision' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCspFold}
                className="py-2.5 px-3 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
              >
                Fold (Forfeit Ante) <Key>F</Key>
              </button>
              <button
                type="button"
                onClick={handleCspRaise}
                disabled={(cspBets.ante || 0) + raiseAmount > bankroll}
                className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 border border-amber-300/60 disabled:border-slate-800 text-slate-950 font-black text-xs shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95 flex flex-col items-center justify-center leading-tight"
              >
                <span>Raise <Key>R</Key></span>
                <span className="text-[10px] font-mono">{money(raiseAmount)}</span>
              </button>
            </div>
          )}

          {cspStage === 'betting' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#140411] p-2.5 rounded-xl border border-fuchsia-800/80">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => setCspSelectedChip('clear')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    cspSelectedChip === 'clear'
                      ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400'
                      : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                  }`}
                >
                  ✕ Clear
                </button>
                <button
                  type="button"
                  onClick={() => setCspSelectedChip('max')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    cspSelectedChip === 'max'
                      ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                      : 'bg-rose-900/80 text-rose-100 border border-rose-500/60 hover:bg-rose-800'
                  }`}
                >
                  MAX
                </button>
                {currentCspTier.chips.map((chipVal) => (
                  <button
                    key={chipVal}
                    type="button"
                    onClick={() => setCspSelectedChip(chipVal)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                      cspSelectedChip === chipVal
                        ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300'
                        : 'bg-[#350d2d] text-fuchsia-200 border border-fuchsia-700 hover:bg-[#47143f]'
                    }`}
                  >
                    {money(chipVal)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={handleClearAllCspBets}
                  disabled={cspDealing || (cspBets.ante || 0) <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={handleRebetCsp}
                  disabled={cspDealing || (cspLastBets.ante || 0) <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-fuchsia-900 hover:bg-fuchsia-800 disabled:opacity-40 text-fuchsia-200 text-[11px] font-bold cursor-pointer"
                >
                  Same Bet <Key>S</Key>
                </button>
                <button
                  type="button"
                  onClick={handleDealCsp}
                  disabled={cspDealing || (cspBets.ante || 0) <= 0}
                  className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                    cspDealing || (cspBets.ante || 0) <= 0
                      ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                      : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                  }`}
                >
                  <Play size={14} />
                  <span>{cspDealing ? 'Dealing...' : 'Deal Hand'}</span>
                </button>
              </div>
            </div>
          ) : cspStage === 'showdown' ? (
            <div className="flex items-center justify-end gap-2 bg-[#140411] p-2.5 rounded-xl border border-fuchsia-800/80">
              <button
                type="button"
                onClick={handleNextCspHand}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-fuchsia-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
              >
                Start Next Hand →
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between bg-[#140411] px-3 py-2 rounded-xl border border-fuchsia-800/80 text-xs font-mono text-fuchsia-200">
              <span>{cspDealing ? 'Dealing cards...' : <>Raise<Key>R</Key> to stay in, or Fold<Key>F</Key> to forfeit the Ante</>}</span>
              <span className="font-black text-amber-300">
                Total In: {money((cspBets.ante || 0) + (cspBets.raise || 0))}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
