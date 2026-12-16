import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView } from '@/lib/casino/cards';
import { getWarSurrenderLoss, getWarTieMultiplier, warRankLabel } from '@/lib/casino/casinowar';
import { Play, Swords, X } from 'lucide-react';
import HelpHintBanner from '@/components/casino/HelpHintBanner';
import { getCasinoWarHint } from '@/lib/casino/helpHints';

export default function CasinoWarGame({ ctx }) {
  const {
    autoplayOn,
    bankroll,
    currentWarTier,
    handleClearAllWarBets,
    handleClearWarBet,
    handleDealWar,
    handleNextWarHand,
    handleRebetWar,
    handleWarInputBlur,
    handleWarInputChange,
    handleWarSurrender,
    handleWarGoToWar,
    isAdvantage,
    isRigged,
    isUnfair,
    money,
    setWarSelectedChip,
    warBets,
    warCounters,
    warDealerCard,
    warDealing,
    warError,
    warInputTexts,
    warLastBets,
    warPlayerCard,
    warResultBanner,
    warSelectedChip,
    warStage,
    warWarDealerCard,
    warWarPlayerCard,
  } = ctx;

  const mainBet = warBets.main || 0;
  const tieBet = warBets.tie || 0;
  const totalIn = mainBet + tieBet + (warBets.war || 0);
  const surrenderLoss = getWarSurrenderLoss(mainBet, { isUnfair, isRigged }, currentWarTier.chips[0]);
  const tieMult = getWarTieMultiplier({ isUnfair, isRigged });
  const canAffordWar = warStage === 'tie' && mainBet > 0 && bankroll >= mainBet * 2 + tieBet;

  const betBox = (betType, label, accent, hint) => {
    const value = warBets[betType] || 0;
    const active = value > 0;
    return (
      <div
        onClick={() => {
          if (warStage !== 'betting' || warDealing) return;
          const chip = warSelectedChip;
          if (chip === 'clear') return handleClearWarBet(betType);
          const step = typeof chip === 'number' ? chip : currentWarTier.maxBet;
          handleWarInputChange(betType, String(value + step));
        }}
        className={`py-2 px-2 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow relative ${
          active ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.35)]' : 'bg-[#1a1108] border-amber-800/60 hover:border-amber-400'
        }`}
      >
        {warStage === 'betting' && !warDealing && active && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClearWarBet(betType);
            }}
            className="absolute top-1.5 right-1.5 p-0.5 rounded bg-rose-950 text-rose-300 hover:bg-rose-900"
            title={`Clear ${label}`}
          >
            <X size={11} />
          </button>
        )}
        <span className={`text-[10px] font-black tracking-wider uppercase text-center leading-tight ${accent}`}>{label}</span>
        <input
          type="text"
          disabled={warStage !== 'betting' || warDealing}
          value={warInputTexts[betType]}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleWarInputChange(betType, e.target.value)}
          onBlur={() => handleWarInputBlur(betType)}
          placeholder="0"
          className="w-20 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
        />
        <span className="text-[9px] text-amber-200/70 font-mono text-center leading-tight">{hint}</span>
      </div>
    );
  };

  const cardSlot = (card, index, label) => (
    <div className="flex flex-col items-center gap-1">
      {card ? <CardView card={card} size="large" /> : <CardView card={{ hidden: true }} size="large" />}
      <span className="text-[10px] font-mono text-amber-200/80">{label}</span>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#2b1d0b] via-[#1d1408] to-[#100b04] border-4 sm:border-8 border-[#4a2f10] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">
      {warError && (
        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
          ⚠️ {warError}
        </div>
      )}

      {/* RULES (left) + SESSION STATS (right) */}
      <div className="flex flex-col lg:flex-row items-stretch justify-between gap-3 bg-[#1a1108]/85 border border-amber-800/60 rounded-2xl p-2.5 sm:p-3 z-10">
        <div className="flex flex-col items-center lg:items-start justify-center gap-1 text-center lg:text-left">
          <span className="text-[10px] uppercase tracking-widest text-amber-300 font-black">Casino War</span>
          <span className="text-[11px] text-amber-100/80 font-mono">
            {isRigged
              ? '8 decks · Surrender costs 75% · Tie pays 10:1 · War pays 1:2 on the raise'
              : isUnfair
              ? '8 decks · No surrender · Tie pays 9:1 · Second tie goes to dealer'
              : isAdvantage
              ? '6 decks · Tie pays 10:1 · Second tie pays the raise plus a bonus unit'
              : '6 decks · Tie pays 10:1 · Surrender loses half · War pays 1:1, main pushes'}
          </span>
          <div className="text-[11px] text-amber-200/90 font-mono flex flex-wrap justify-center lg:justify-start gap-x-3 gap-y-0.5">
            <span>Highest Card Wins</span>
            <span>Tie Bet {tieMult}:1</span>
            <span>Suits Never Matter</span>
            {autoplayOn && <span className="text-emerald-300 font-bold">Autoplay ON (A)</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 justify-center">
          <div className="bg-[#120c04] border border-amber-800/60 rounded-xl px-3 py-1.5 min-w-[120px] text-center shadow-inner">
            <div className="text-lg font-black font-mono leading-tight flex items-center justify-center gap-1.5">
              <span className="text-emerald-300" title="Player Wins">{warCounters?.playerWins || 0}</span>
              <span className="text-slate-400 text-sm font-bold">–</span>
              <span className="text-rose-300" title="Dealer Wins">{warCounters?.dealerWins || 0}</span>
            </div>
            <div className="text-[9px] uppercase tracking-wider text-amber-300 font-black leading-tight mt-0.5">
              Regular Wins (P–D)
            </div>
          </div>

          <div className="bg-[#120c04] border border-amber-800/60 rounded-xl px-3 py-1.5 min-w-[120px] text-center shadow-inner">
            <div className="text-lg font-black font-mono leading-tight flex items-center justify-center gap-1.5">
              <span className="text-emerald-300" title="Player War Wins">{warCounters?.playerWarWins || 0}</span>
              <span className="text-slate-400 text-sm font-bold">–</span>
              <span className="text-rose-300" title="Dealer War Wins">{warCounters?.dealerWarWins || 0}</span>
            </div>
            <div className="text-[9px] uppercase tracking-wider text-rose-300 font-black leading-tight mt-0.5">
              War Wins (P–D)
            </div>
          </div>

          <div className="bg-[#120c04] border border-amber-800/60 rounded-xl px-2.5 py-1.5 min-w-[100px] text-center shadow-inner">
            <div className="text-xs font-black font-mono leading-tight text-amber-200">
              Wars: <span className="text-amber-300">{warCounters?.wars || 0}</span> · Surr: <span className="text-slate-300">{warCounters?.surrenders || 0}</span>
            </div>
            <div className="text-[9px] uppercase tracking-wider text-amber-200/60 font-bold leading-tight mt-0.5">
              Session Stats
            </div>
          </div>
        </div>
      </div>

      {/* RESULT BANNER */}
      {warResultBanner && (
        <div className="p-2.5 rounded-2xl bg-gradient-to-r from-amber-950 via-[#2a1c08] to-amber-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-black text-amber-300">🏆 {warResultBanner.text}</span>
          <div className={`text-sm font-mono font-black ${warResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {warResultBanner.netProfit >= 0 ? `+${money(warResultBanner.netProfit)}` : `-${money(Math.abs(warResultBanner.netProfit))}`}
          </div>
          {warResultBanner.notes?.length > 0 && (
            <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-amber-800/60 pt-1">
              {warResultBanner.notes.map((note, i) => (
                <span key={i}><span className="text-amber-400">▪</span> {note}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">
        {/* LEFT: BETS + PAYTABLE */}
        <div className="lg:col-span-5 bg-[#211607] p-3 rounded-2xl border-2 border-amber-700/60 shadow-2xl flex flex-col justify-center gap-2">
          <div className="grid grid-cols-2 gap-2">
            {betBox('main', 'Main Bet', 'text-amber-300', `min ${money(currentWarTier.minBet)}`)}
            {betBox('tie', 'Tie Bet', 'text-cyan-300', `pays ${tieMult}:1`)}
          </div>

          <div className="bg-[#120c04] border border-amber-800/70 rounded-xl p-2 space-y-0.5 text-[11px] font-mono text-amber-100/90">
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-black mb-1">Payouts</div>
            <div className="flex justify-between"><span>Main Bet wins</span><span className="text-amber-300 font-bold">1:1</span></div>
            <div className="flex justify-between"><span>Exact tie (Tie Bet)</span><span className="text-cyan-300 font-bold">{tieMult}:1</span></div>
            <div className="flex justify-between">
              <span>Tie → Surrender</span>
              <span className="text-rose-300 font-bold">
                {surrenderLoss === null ? 'not offered' : isRigged ? '75% of main' : '50% of main'}
              </span>
            </div>
            <div className="flex justify-between"><span>Tie → War win</span><span className="text-emerald-300 font-bold">{isRigged ? '1:2 on raise' : '1:1 on raise'}</span></div>
            <div className="flex justify-between"><span>War tie</span><span className="text-emerald-300 font-bold">{isUnfair ? 'dealer wins' : 'raise paid, main pushes'}</span></div>
          </div>

          <div className="text-[10px] font-mono text-amber-200/70 text-center">
            A war burns three cards and deals one fresh card to each side.
          </div>
        </div>

        {/* RIGHT: CARDS + ACTIONS */}
        <div className="lg:col-span-7 bg-[#1a1108]/95 p-3 rounded-2xl border border-amber-800/60 shadow-2xl flex flex-col justify-between gap-2.5">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-[#120c04] rounded-xl border border-amber-800/60 p-2 flex flex-col items-center gap-1">
              <span className="text-[10px] uppercase tracking-widest text-amber-300 font-black">Your Card</span>
              {cardSlot(warPlayerCard, 0, warPlayerCard ? warRankLabel(warPlayerCard) : '—')}
            </div>
            <div className="bg-[#120c04] rounded-xl border border-amber-800/60 p-2 flex flex-col items-center gap-1">
              <span className="text-[10px] uppercase tracking-widest text-amber-300 font-black">Dealer Card</span>
              {cardSlot(warDealerCard, 1, warDealerCard ? warRankLabel(warDealerCard) : '—')}
            </div>
          </div>

          {(warStage === 'war' || warStage === 'showdown') && (warWarPlayerCard || warWarDealerCard) && (
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#1e1206] rounded-xl border border-rose-700/60 p-2 flex flex-col items-center gap-1">
                <span className="text-[10px] uppercase tracking-widest text-rose-300 font-black">War Card (You)</span>
                {cardSlot(warWarPlayerCard, 2, warWarPlayerCard ? warRankLabel(warWarPlayerCard) : '—')}
              </div>
              <div className="bg-[#1e1206] rounded-xl border border-rose-700/60 p-2 flex flex-col items-center gap-1">
                <span className="text-[10px] uppercase tracking-widest text-rose-300 font-black">War Card (Dealer)</span>
                {cardSlot(warWarDealerCard, 3, warWarDealerCard ? warRankLabel(warWarDealerCard) : '—')}
              </div>
            </div>
          )}

          {warStage === 'tie' && !warDealing && (
            <div className="flex flex-col gap-2 bg-[#120c04] p-2.5 rounded-xl border border-amber-700/70">
              <div className="text-center text-[11px] font-mono text-amber-200">
                Exact tie — the Tie Bet paid {tieMult}:1. Surrender half your Main Bet, or go to war for another {money(mainBet)}.
              </div>
              <div className="grid grid-cols-2 gap-2">
                {surrenderLoss !== null && (
                  <button
                    type="button"
                    onClick={handleWarSurrender}
                    className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-black text-xs shadow cursor-pointer transition-all active:scale-95"
                  >
                    Surrender <Key>S</Key> · lose {money(surrenderLoss)}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleWarGoToWar}
                  disabled={!canAffordWar}
                  className={`py-2 rounded-xl font-black text-xs shadow cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1.5 ${
                    canAffordWar
                      ? 'bg-gradient-to-r from-rose-500 via-red-500 to-orange-500 hover:brightness-110 text-white border border-rose-300/60'
                      : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                  }`}
                >
                  <Swords size={14} /> Go to War <Key>W</Key> · {money(mainBet)}
                </button>
              </div>
            </div>
          )}

          {warStage !== 'showdown' && warPlayerCard && warDealerCard && <HelpHintBanner hint={getCasinoWarHint(warPlayerCard, warDealerCard, { isUnfair, isRigged })} />}
          {warStage === 'betting' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#120c04] p-2.5 rounded-xl border border-amber-800/80">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => setWarSelectedChip('clear')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    warSelectedChip === 'clear' ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400' : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                  }`}
                >
                  ✕ Clear
                </button>
                {currentWarTier.chips.map((chipVal) => (
                  <button
                    key={chipVal}
                    type="button"
                    onClick={() => setWarSelectedChip(chipVal)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                      warSelectedChip === chipVal ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300' : 'bg-[#2a1c08] text-amber-200 border border-amber-800 hover:bg-[#3a280c]'
                    }`}
                  >
                    {money(chipVal)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={handleClearAllWarBets}
                  disabled={warDealing || totalIn <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={handleRebetWar}
                  disabled={warDealing || (warLastBets.main || 0) <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-900 hover:bg-amber-800 disabled:opacity-40 text-amber-200 text-[11px] font-bold cursor-pointer"
                >
                  Same Bet
                </button>
                <button
                  type="button"
                  onClick={handleDealWar}
                  disabled={warDealing || mainBet <= 0}
                  className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                    warDealing || mainBet <= 0
                      ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                      : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                  }`}
                >
                  <Play size={14} />
                  <span>{warDealing ? 'Dealing...' : 'Deal Cards'}</span>
                </button>
              </div>
            </div>
          ) : warStage === 'showdown' ? (
            <div className="flex items-center justify-end gap-2 bg-[#120c04] p-2.5 rounded-xl border border-amber-800/80">
              <button
                type="button"
                onClick={handleNextWarHand}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-teal-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
              >
                Start Next Hand →
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between bg-[#120c04] px-3 py-2 rounded-xl border border-amber-800/80 text-xs font-mono text-amber-200">
              <span>{warDealing ? 'Burning three cards...' : 'Choose surrender or war'}</span>
              <span className="font-black text-amber-300">Total In: {money(totalIn)}</span>
            </div>
          )}
        </div>
      </div>

      <span className="hidden">{money(bankroll)}</span>
    </div>
  );
}
