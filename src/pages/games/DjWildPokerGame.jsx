import React from 'react';
import { CardView } from '@/lib/casino/cards';
import {
  DJ_HAND_ROWS,
  evaluateDjWildHand,
  getDjWildBlindPaytable,
  getDjWildTripsPay,
  getDjWildBadBeatPay,
} from '@/lib/casino/djwild';
import { Play, X } from 'lucide-react';

const payLabel = (mult) => (mult === undefined ? 'Push' : `${mult.toLocaleString('en-US')}:1`);

export default function DjWildPokerGame({ ctx }) {
  const {
    currentDjTier,
    djBets,
    djDealerCards,
    djDealing,
    djError,
    djInputTexts,
    djLastBets,
    djPlayerCards,
    djResultBanner,
    djSelectedChip,
    djStage,
    handleAddDjChip,
    handleClearAllDjBets,
    handleClearDjBet,
    handleDealDj,
    handleDjFold,
    handleDjInputBlur,
    handleDjInputChange,
    handleDjPlay,
    handleNextDjHand,
    handleRebetDj,
    isAdvantage,
    isMultiplayer,
    isRigged,
    isUnfair,
    money,
    setDjSelectedChip,
  } = ctx;

  const ante = djBets.ante || 0;
  const blindTable = getDjWildBlindPaytable(isUnfair, isRigged);
  const playerHand = djPlayerCards.length === 5 ? evaluateDjWildHand(djPlayerCards) : null;
  const dealerHand = djStage === 'showdown' && djDealerCards.length === 5 ? evaluateDjWildHand(djDealerCards) : null;
  const tripsPay = playerHand ? getDjWildTripsPay(playerHand.category) : null;
  const tripsMultiplier = playerHand && tripsPay ? (playerHand.isNatural && tripsPay.natural > 0 ? tripsPay.natural : tripsPay.base) : 0;

  const betBox = (betType, label, accent, hint, locked) => {
    const value = djBets[betType] || 0;
    const active = value > 0;
    return (
      <div
        onClick={() => !locked && handleAddDjChip(betType, djSelectedChip)}
        className={`py-2 px-2 rounded-xl border-2 transition-all flex flex-col items-center justify-center gap-1 shadow relative ${
          locked ? 'cursor-default' : 'cursor-pointer'
        } ${
          active
            ? betType === 'ante' || betType === 'blind'
              ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]'
              : 'bg-sky-500/15 border-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.3)]'
            : 'bg-[#0b1330] border-blue-800/60 hover:border-blue-400'
        }`}
      >
        {djStage === 'betting' && !djDealing && active && !locked && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClearDjBet(betType);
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
          disabled={djStage !== 'betting' || djDealing || locked}
          readOnly={!!locked}
          value={locked ? (djBets[betType] ? String(djBets[betType]) : '0') : djInputTexts[betType] ?? '0'}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => handleDjInputChange(betType, e.target.value)}
          onBlur={() => handleDjInputBlur(betType)}
          placeholder="0"
          className="w-20 bg-black/50 border border-blue-500/40 rounded-lg text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-blue-400 disabled:opacity-70"
        />
        <span className="text-[9px] text-blue-200/70 font-mono">{hint}</span>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#12204f] via-[#0a1233] to-[#050a1c] border-4 sm:border-8 border-[#27407f] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">
      {djError && (
        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
          ⚠️ {djError}
        </div>
      )}

      {isMultiplayer && (
        <div className="p-2 rounded-xl bg-amber-950/80 border border-amber-500/60 text-amber-200 text-xs text-center font-semibold z-20">
          DJ Wild Poker is heads-up only — play it in a solo session.
        </div>
      )}

      {/* DEALER + RULES STRIP */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 bg-[#0d1738]/80 border border-blue-800/60 rounded-2xl p-2.5 sm:p-3 z-10">
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <span className="text-[10px] uppercase tracking-widest text-blue-300 font-black">Dealer</span>
            {dealerHand && (
              <span className="text-[11px] font-bold text-amber-300 font-mono">
                ({dealerHand.name}){dealerHand.isNatural ? ' · Natural' : ''}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {djDealerCards.length > 0 ? (
              djDealerCards.map((c, i) => <CardView key={`dj-d-${i}`} card={c} size="small" />)
            ) : (
              [0, 1, 2, 3, 4].map((i) => <CardView key={`dj-db-${i}`} card={{ hidden: true }} size="small" />)
            )}
          </div>
        </div>

        <div className="hidden md:block w-px h-16 bg-blue-800/60" />

        <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
          <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
            {isAdvantage
              ? 'Two Jokers · One Dealer Card Exposed · Dealer Always Qualifies'
              : isRigged
              ? 'No Joker · Dealer Wins Ties · Blind Pushes on Full House or Lower'
              : isUnfair
              ? 'Dealer Always Qualifies · Reduced Blind Paytable'
              : 'Dealer Always Qualifies · Twos & Joker Wild'}
          </div>
          <div className="text-[11px] text-blue-200/90 font-mono flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-0.5">
            <span>Ante = Blind</span>
            <span>Play = 2x Ante</span>
            <span>Trips &amp; Bad Beat optional</span>
          </div>
        </div>
      </div>

      {/* RESULT BANNER */}
      {djResultBanner && (
        <div className="p-2.5 rounded-2xl bg-gradient-to-r from-blue-950 via-[#0d1738] to-blue-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-black text-amber-300">🏆 {djResultBanner.text}</span>
            <span className="text-blue-200 font-mono text-[11px]">{djResultBanner.handNote}</span>
          </div>
          <div className={`text-sm font-mono font-black ${djResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {djResultBanner.netProfit >= 0 ? `+${money(djResultBanner.netProfit)}` : `-${money(Math.abs(djResultBanner.netProfit))}`}
          </div>
          {djResultBanner.notes?.length > 0 && (
            <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-blue-800/60 pt-1">
              {djResultBanner.notes.map((note, i) => (
                <span key={i}><span className="text-amber-400">▪</span> {note}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">
        {/* LEFT: BETS + PAYTABLES */}
        <div className="lg:col-span-5 bg-[#0a1230] p-3 rounded-2xl border-2 border-blue-700/60 shadow-2xl flex flex-col justify-center gap-2">
          <div className="grid grid-cols-2 gap-2">
            {betBox('ante', 'Ante', 'text-cyan-300', 'min ' + money(currentDjTier.minBet))}
            {betBox('blind', 'Blind', 'text-cyan-200', '= ante', true)}
            {betBox('trips', 'Trips', 'text-sky-300', '3 of a kind+')}
            {betBox('badBeat', 'Two-Way Bad Beat', 'text-sky-200', 'both flush+')}
          </div>

          <div className="bg-[#050a1c] border border-blue-800/70 rounded-xl p-2">
            <div className="text-[10px] uppercase tracking-widest text-cyan-300 font-black mb-1">Blind (when you win)</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono text-blue-200">
              {DJ_HAND_ROWS.filter((row) => row.category >= 3).map((row) => (
                <div key={`dj-b-${row.category}`} className="flex justify-between gap-2">
                  <span>{row.name}</span>
                  <span className="text-cyan-300 font-bold">{payLabel(blindTable[row.category])}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#050a1c] border border-blue-800/70 rounded-xl p-2">
            <div className="text-[10px] uppercase tracking-widest text-sky-300 font-black mb-1">Trips (natural pays more)</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono text-blue-200">
              {DJ_HAND_ROWS.filter((row) => getDjWildTripsPay(row.category)).map((row) => {
                const pay = getDjWildTripsPay(row.category);
                return (
                  <div key={`dj-t-${row.category}`} className="flex justify-between gap-2">
                    <span>{row.name}</span>
                    <span className="text-sky-300 font-bold">
                      {pay.base.toLocaleString('en-US')}:1{pay.natural > 0 ? <span className="text-emerald-400"> / {pay.natural.toLocaleString('en-US')}:1</span> : null}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="text-[10px] font-mono text-blue-300/70 mt-1">Natural = no twos or jokers in the hand.</div>
          </div>

          <div className="bg-[#050a1c] border border-blue-800/70 rounded-xl p-2">
            <div className="text-[10px] uppercase tracking-widest text-sky-200 font-black mb-1">Two-Way Bad Beat</div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] font-mono text-blue-200">
              {DJ_HAND_ROWS.filter((row) => getDjWildBadBeatPay(row.category)).map((row) => (
                <div key={`dj-bb-${row.category}`} className="flex justify-between gap-2">
                  <span>{row.category === 11 ? 'Royal / Five of a Kind' : row.name}</span>
                  <span className="text-sky-200 font-bold">{getDjWildBadBeatPay(row.category).toLocaleString('en-US')}:1</span>
                </div>
              ))}
            </div>
            <div className="text-[10px] font-mono text-blue-300/70 mt-1">Wins only when both hands are trips or better; the loser's hand sets the pay; ties lose.</div>
          </div>
        </div>

        {/* RIGHT: PLAYER CARDS + ACTIONS */}
        <div className="lg:col-span-7 bg-[#0b1330]/90 p-3 rounded-2xl border border-blue-700/60 shadow-2xl flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-3 bg-[#050a1c] p-2.5 rounded-xl border border-blue-800/60">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest text-blue-300 font-black">Player Cards</span>
              {playerHand && (
                <span className="text-xs font-bold text-emerald-400 font-mono">
                  {playerHand.name}
                  {playerHand.isNatural ? ' · Natural' : playerHand.hasWild ? ' · Wild' : ''}
                  {tripsMultiplier > 0 ? ` · Trips ${tripsMultiplier}:1` : ''}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              {djPlayerCards.length > 0 ? (
                djPlayerCards.map((c, i) => <CardView key={`dj-p-${i}`} card={c} size="small" />)
              ) : (
                [0, 1, 2, 3, 4].map((i) => <CardView key={`dj-pb-${i}`} card={{ hidden: true }} size="small" />)
              )}
            </div>
          </div>

          {!djDealing && djStage === 'decision' && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 bg-[#050a1c] p-2 rounded-xl border border-blue-800/60">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-widest text-blue-300 font-black">Play wager (2x ante)</span>
                  <span className="text-[10px] font-mono text-blue-300/70">Play {money(ante * 2)} to stay in</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDjPlay()}
                    disabled={ante + (djBets.blind || 0) + (djBets.trips || 0) + (djBets.badBeat || 0) + ante * 2 > (ctx.bankroll || 0)}
                    className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 disabled:border-slate-800 border border-amber-300/60 text-slate-950 font-black text-[11px] shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95"
                  >
                    Play 2x [P]
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDjFold}
                className="py-2 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
              >
                Fold (Forfeit Ante &amp; Blind) [F]
              </button>
            </div>
          )}

          {djStage === 'betting' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#050a1c] p-2.5 rounded-xl border border-blue-800/80">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => setDjSelectedChip('clear')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    djSelectedChip === 'clear' ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400' : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                  }`}
                >
                  ✕ Clear
                </button>
                <button
                  type="button"
                  onClick={() => setDjSelectedChip('max')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    djSelectedChip === 'max' ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300' : 'bg-blue-900/80 text-blue-100 border border-blue-600/60 hover:bg-blue-800'
                  }`}
                >
                  MAX
                </button>
                {currentDjTier.chips.map((chipVal) => (
                  <button
                    key={chipVal}
                    type="button"
                    onClick={() => setDjSelectedChip(chipVal)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                      djSelectedChip === chipVal ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300' : 'bg-[#16234d] text-blue-200 border border-blue-700 hover:bg-[#1e2f61]'
                    }`}
                  >
                    {money(chipVal)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={handleClearAllDjBets}
                  disabled={djDealing || ante + (djBets.trips || 0) + (djBets.badBeat || 0) <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={handleRebetDj}
                  disabled={djDealing || (djLastBets.ante || 0) <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 disabled:opacity-40 text-blue-200 text-[11px] font-bold cursor-pointer"
                >
                  Same Bet [S]
                </button>
                <button
                  type="button"
                  onClick={handleDealDj}
                  disabled={djDealing || ante <= 0}
                  className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                    djDealing || ante <= 0
                      ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                      : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                  }`}
                >
                  <Play size={14} />
                  <span>{djDealing ? 'Dealing...' : 'Deal Hand [Enter]'}</span>
                </button>
              </div>
            </div>
          ) : djStage === 'showdown' ? (
            <div className="flex items-center justify-end gap-2 bg-[#050a1c] p-2.5 rounded-xl border border-blue-800/80">
              <button
                type="button"
                onClick={handleNextDjHand}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-sky-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
              >
                Start Next Hand →
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between bg-[#050a1c] px-3 py-2 rounded-xl border border-blue-800/80 text-xs font-mono text-blue-200">
              <span>{djDealing ? 'Dealing cards...' : 'Play 2x to stay in, or Fold [F]'}</span>
              <span className="font-black text-amber-300">
                Total In: {money(ante + (djBets.blind || 0) + (djBets.trips || 0) + (djBets.badBeat || 0) + (djBets.play || 0))}
              </span>
            </div>
          )}
        </div>
      </div>

      {isAdvantage && (
        <div className="text-[10px] text-blue-300/70 font-mono text-center">
          Advantage tables use two jokers and expose one dealer card.
        </div>
      )}
    </div>
  );
}
