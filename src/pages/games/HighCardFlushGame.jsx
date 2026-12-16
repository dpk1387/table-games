import { Key } from '@/lib/shortcut';
import React from 'react';
import { CardView, CardSlot } from '@/lib/casino/cards';
import {
  evaluateFlushHand,
  getLongestStraightFlush,
  getHcfMaxRaise,
  getHcfQualifyLabel,
  HCF_FLUSH_BONUS_ROWS,
  HCF_STRAIGHT_FLUSH_ROWS,
} from '@/lib/casino/highcardflush';
import { Play, X } from 'lucide-react';
import HelpHintBanner from '@/components/casino/HelpHintBanner';
import { getHighCardFlushHint } from '@/lib/casino/helpHints';

export default function HighCardFlushGame({ ctx }) {
  const {
    bankroll,
    currentHcfTier,
    handleClearAllHcfBets,
    handleClearHcfBet,
    handleDealHcf,
    handleHcfFold,
    handleHcfInputBlur,
    handleHcfInputChange,
    handleHcfRaise,
    handleHcfRaiseInputBlur,
    handleHcfRaiseInputChange,
    handleNextHcfHand,
    handleRebetHcf,
    hcfBets,
    hcfDealerCards,
    hcfDealing,
    hcfError,
    hcfInputTexts,
    hcfLastBets,
    hcfPlayerCards,
    hcfResultBanner,
    hcfSelectedChip,
    hcfStage,
    isAdvantage,
    isRigged,
    isUnfair,
    money,
    setHcfSelectedChip,
  } = ctx;

  const playerHand = hcfPlayerCards.length === 7 ? evaluateFlushHand(hcfPlayerCards) : null;
  const dealerHand = hcfStage === 'showdown' && hcfDealerCards.length === 7 ? evaluateFlushHand(hcfDealerCards) : null;
  const ante = hcfBets.ante || 0;
  const maxMult = playerHand ? getHcfMaxRaise(playerHand, { isAdvantage, isUnfair, isRigged }) : 1;
  const flushSuit = playerHand?.suit;
  const straightFlush = hcfPlayerCards.length === 7 ? getLongestStraightFlush(hcfPlayerCards) : { length: 0 };
  const raiseCeilings = isRigged ? [1] : isAdvantage ? [1, 2, 3, 4] : isUnfair ? [1, 2] : [1, 2, 3];

  const handleSpotClick = (betType) => {
    if (hcfStage !== 'betting' || hcfDealing) return;
    const value = hcfBets[betType] || 0;
    const chip = hcfSelectedChip;
    if (chip === 'clear') return handleClearHcfBet(betType);
    const ante = hcfBets.ante || 0;
    const cap = betType === 'ante'
      ? Math.min(currentHcfTier.maxBet, bankroll)
      : Math.max(0, Math.min(currentHcfTier.maxBet, bankroll - ante));
    if (chip === 'max') {
      handleHcfInputChange(betType, String(cap));
      return;
    }
    // A typed wager can sit below the table minimum; the first chip click lifts it.
    const min = betType === 'ante' ? currentHcfTier.minBet : currentHcfTier.chips[0];
    const next = Math.min(Math.max(value + chip, min), cap);
    handleHcfInputChange(betType, String(next));
  };

  const raiseRuleRows = isRigged
    ? [{ mult: '1x', label: 'Any Flush (Rigged Cap)' }]
    : isUnfair
    ? [
        { mult: '1x', label: '2, 3 or 4 Card Flush' },
        { mult: '2x', label: '5, 6 or 7 Card Flush' },
      ]
    : isAdvantage
    ? [
        { mult: '1x', label: '2 or 3 Card Flush' },
        { mult: '2x', label: '4 Card Flush' },
        { mult: '3x', label: '5 Card Flush' },
        { mult: '4x', label: '6 or 7 Card Flush' },
      ]
    : [
        { mult: '1x', label: '2, 3 or 4 Card Flush' },
        { mult: '2x', label: '5 Card Flush' },
        { mult: '3x', label: '6 or 7 Card Flush' },
      ];

  return (
    <div className="max-w-6xl mx-auto w-full my-2 flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#0a2338] via-[#071a2a] to-[#04101a] border-4 sm:border-8 border-[#133c60] shadow-[inset_0_0_80px_rgba(0,0,0,0.85)] p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 relative overflow-hidden text-white font-sans">
      {hcfError && (
        <div className="p-2 rounded-xl bg-rose-950/90 border border-rose-500 text-rose-200 text-xs text-center font-semibold shadow-lg z-20">
          ⚠️ {hcfError}
        </div>
      )}

      {/* DEALER + RULES STRIP */}
      <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 bg-[#061624]/80 border border-sky-800/60 rounded-2xl p-2.5 sm:p-3 z-10">
        <div className="flex flex-col items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            <span className="text-[10px] uppercase tracking-widest text-sky-300 font-black">Dealer</span>
            {dealerHand && (
              <span className="text-[11px] font-bold text-amber-300 font-mono">
                ({dealerHand.name}){hcfResultBanner?.qualifyNote?.includes('No Qualify') ? ' · No Qualify' : ''}
              </span>
            )}
          </div>
          <div className="flex items-center justify-center gap-1 sm:gap-1.5">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const c = hcfDealerCards[i];
              if (!c) return <CardSlot key={`hcf-db-${i}`} size="small" />;
              return (
                <div
                  key={`hcf-d-${i}`}
                  className={`rounded-lg ${dealerHand && c.suit === dealerHand.suit ? 'ring-2 ring-teal-400/80 bg-teal-400/10' : ''}`}
                >
                  <CardView card={c} size="small" />
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden md:block w-px h-16 bg-sky-800/60" />

        <div className="flex flex-col items-center md:items-start gap-1 text-center md:text-left">
          <div className="text-[10px] uppercase font-black tracking-widest text-amber-300">
            {isRigged
              ? 'Dealer Qualifies on King-High Flush · All Raises 1x · Ties Go to Dealer'
              : isUnfair
              ? 'Dealer Qualifies on Jack-High Flush · 6/7-Card Max 2x · Ties Go to Dealer'
              : isAdvantage
              ? 'Dealer Qualifies on 7-High Flush · Raise up to 4x on 6/7-Card Flush'
              : 'Dealer Qualifies on 3-Card 9-High Flush · 5-Card 2x · 6/7-Card 3x'}
          </div>
          <div className="text-[11px] text-sky-200/90 font-mono flex flex-wrap justify-center md:justify-start gap-x-3 gap-y-0.5">
            <span>Longest Flush Wins</span>
            <span>Qualify: {getHcfQualifyLabel({ isAdvantage, isUnfair, isRigged })}</span>
            <span>Pairs &amp; Straights Do Not Count</span>
          </div>
        </div>
      </div>

      {/* RESULT BANNER */}
      {hcfResultBanner && (
        <div className="p-2.5 rounded-2xl bg-gradient-to-r from-sky-950 via-[#082237] to-sky-950 border-2 border-amber-400 shadow-xl z-20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-black text-amber-300">🏆 {hcfResultBanner.text}</span>
            <span className="text-sky-200 font-mono text-[11px]">{hcfResultBanner.qualifyNote}</span>
          </div>
          <div className={`text-sm font-mono font-black ${hcfResultBanner.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {hcfResultBanner.netProfit >= 0 ? `+${money(hcfResultBanner.netProfit)}` : `-${money(Math.abs(hcfResultBanner.netProfit))}`}
          </div>
          {hcfResultBanner.notes?.length > 0 && (
            <div className="w-full text-[11px] font-mono text-slate-200 flex flex-wrap gap-x-3 gap-y-0.5 border-t border-sky-800/60 pt-1">
              {hcfResultBanner.notes.map((note, i) => (
                <span key={i}><span className="text-amber-400">▪</span> {note}</span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch z-10 flex-1">
        {/* LEFT: AUTHENTIC HIGH CARD FLUSH FELT LAYOUT */}
        <div className="lg:col-span-6 bg-[#081c2d] p-3 sm:p-4 rounded-2xl border-2 border-sky-600/60 shadow-2xl grid grid-cols-1 sm:grid-cols-[auto_1fr] items-center gap-4">
          {/* LEFT SPOTS STACK: FLUSH + STRAIGHT FLUSH CIRCLES -> ANTE DIAMOND -> FRAMED RAISE DIAMOND */}
          <div className="flex flex-col items-center justify-center gap-2.5">
            {/* TOP: FLUSH & STRAIGHT FLUSH SIDE-BY-SIDE CIRCLES */}
            <div className="flex items-center justify-center gap-3">
              {[
                { key: 'flushBonus', label: 'Flush', accent: 'text-amber-300', border: 'border-amber-300/80' },
                { key: 'straightFlushBonus', label: 'Straight\nFlush', accent: 'text-fuchsia-300', border: 'border-fuchsia-300/80' },
              ].map((spot) => {
                const val = hcfBets[spot.key] || 0;
                return (
                  <div
                    key={spot.key}
                    onClick={() => handleSpotClick(spot.key)}
                    className={`relative w-22 h-22 sm:w-24 sm:h-24 rounded-full border-[3px] transition-all cursor-pointer flex flex-col items-center justify-center gap-1 shadow ${
                      val > 0
                        ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]'
                        : `bg-[#04131f] ${spot.border} hover:border-cyan-300`
                    }`}
                  >
                    {hcfStage === 'betting' && !hcfDealing && val > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleClearHcfBet(spot.key);
                        }}
                        className="absolute -top-1 -right-1 p-1 rounded-full bg-rose-950 text-rose-200 hover:bg-rose-800 border border-rose-400/50"
                        title={`Clear ${spot.label}`}
                      >
                        <X size={10} />
                      </button>
                    )}
                    <span className={`text-[9px] font-black uppercase text-center leading-tight whitespace-pre-line ${spot.accent}`}>
                      {spot.label}
                    </span>
                    <input
                      type="text"
                      disabled={hcfStage !== 'betting' || hcfDealing}
                      value={hcfInputTexts[spot.key]}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => handleHcfInputChange(spot.key, e.target.value)}
                      onBlur={() => handleHcfInputBlur(spot.key)}
                      placeholder="0"
                      aria-label={`${spot.label} wager`}
                      className="w-14 bg-black/55 border border-amber-500/45 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-amber-400 disabled:opacity-70"
                    />
                  </div>
                );
              })}
            </div>

            {/* MIDDLE: ANTE DIAMOND */}
            <div
              onClick={() => handleSpotClick('ante')}
              className="relative w-24 h-24 flex items-center justify-center cursor-pointer group"
            >
              <div
                className={`absolute inset-2 rotate-45 rounded-lg border-[3px] transition-all shadow ${
                  (hcfBets.ante || 0) > 0
                    ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.35)]'
                    : 'bg-[#04131f] border-amber-300/80 group-hover:border-cyan-300'
                }`}
              />
              {hcfStage === 'betting' && !hcfDealing && (hcfBets.ante || 0) > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClearHcfBet('ante');
                  }}
                  className="absolute -top-1 -right-1 z-20 p-1 rounded-full bg-rose-950 text-rose-200 hover:bg-rose-800 border border-rose-400/50"
                  title="Clear Ante"
                >
                  <X size={10} />
                </button>
              )}
              <div className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                <span className="text-[10px] font-black text-cyan-300 tracking-wider uppercase">Ante</span>
                <input
                  type="text"
                  disabled={hcfStage !== 'betting' || hcfDealing}
                  value={hcfInputTexts.ante}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => handleHcfInputChange('ante', e.target.value)}
                  onBlur={() => handleHcfInputBlur('ante')}
                  placeholder="0"
                  aria-label="Ante wager"
                  className="w-14 bg-black/60 border border-cyan-500/45 rounded text-center font-mono font-black text-white text-xs py-0.5 focus:outline-none focus:border-cyan-300 disabled:opacity-70"
                />
              </div>
            </div>

            {/* BOTTOM: FRAMED RAISE DIAMOND + RAISE RULES */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="p-2 rounded-xl border-2 border-sky-200/75 bg-[#04101a]/70 flex items-center justify-center">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <div
                    className={`absolute inset-2 rotate-45 rounded-lg border-[3px] shadow ${
                      (hcfBets.raise || 0) > 0
                        ? 'bg-amber-400/20 border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.35)]'
                        : 'bg-[#030d16] border-amber-300/70'
                    }`}
                  />
                  <div className="relative z-10 flex flex-col items-center justify-center text-center">
                    <div className="text-[8px] font-mono text-amber-200/80 leading-none">
                      {raiseCeilings.map((m) => `${m}x`).join(' · ')}
                    </div>
                    <span className="text-[10px] font-black text-amber-300 tracking-wider uppercase mt-0.5">Raise</span>
                    <span className="text-xs font-mono font-black text-amber-200 tabular-nums">
                      {money(hcfBets.raise || 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-[9px] font-mono text-sky-200/85 space-y-0.5 text-center">
                {raiseRuleRows.map((r) => (
                  <div key={r.mult}>
                    <span className="text-amber-300 font-bold">{r.mult}:</span> {r.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT PAYTABLES STACK: STRAIGHT FLUSH ON TOP, FLUSH BELOW */}
          <div className="flex flex-col justify-center gap-3">
            <div className="bg-[#04101a] border border-sky-800/70 rounded-xl p-2.5">
              <div className="text-[10px] uppercase tracking-widest text-fuchsia-300 font-black mb-1.5 text-center border-b border-sky-800/60 pb-1">
                Straight Flush
              </div>
              <div className="space-y-1 text-[11px] font-mono text-sky-200">
                {HCF_STRAIGHT_FLUSH_ROWS.map((row) => (
                  <div key={`sf-${row.length}`} className="flex justify-between gap-2">
                    <span>{row.length} Card</span>
                    <span className="text-fuchsia-300 font-bold tabular-nums">{row.mult.toLocaleString()} to 1</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#04101a] border border-sky-800/70 rounded-xl p-2.5">
              <div className="text-[10px] uppercase tracking-widest text-amber-300 font-black mb-1.5 text-center border-b border-sky-800/60 pb-1">
                Flush
              </div>
              <div className="space-y-1 text-[11px] font-mono text-sky-200">
                {HCF_FLUSH_BONUS_ROWS.map((row) => (
                  <div key={`fb-${row.length}`} className="flex justify-between gap-2">
                    <span>{row.length} Card</span>
                    <span className="text-amber-300 font-bold tabular-nums">{row.mult} to 1</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-[9px] font-mono text-sky-300/75 text-center leading-snug">
              Side bets settle on your 7 cards and are forfeited on a fold.
            </div>
          </div>
        </div>

        {/* RIGHT: PLAYER CARDS + ACTIONS */}
        <div className="lg:col-span-6 bg-[#061624]/90 p-3 rounded-2xl border border-sky-700/60 shadow-2xl flex flex-col justify-between gap-2.5">
          <div className="flex flex-col gap-2 bg-[#04101a] p-2.5 rounded-xl border border-sky-800/60">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest text-sky-300 font-black">Your Seven Cards</span>
              {playerHand && (
                <span className="text-xs font-bold text-emerald-400 font-mono">{playerHand.name}</span>
              )}
              {playerHand && maxMult > 1 && (
                <span className="text-[10px] font-mono text-amber-300">Raise up to {maxMult}x available</span>
              )}
              {straightFlush.length >= 3 && (
                <span className="text-[10px] font-mono text-fuchsia-300">{straightFlush.length}-card straight flush</span>
              )}
            </div>
            {/* Fixed 7-slot row: cards fill their own placeholders so dealing never re-centers. */}
            <div className="flex flex-nowrap items-center justify-center gap-0.5 sm:gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => {
                const c = hcfPlayerCards[i];
                if (!c) return <CardSlot key={`hcf-pb-${i}`} size="small" />;
                return (
                  <span
                    key={`hcf-p-${i}`}
                    className={`rounded-lg ${flushSuit && c.suit === flushSuit ? 'ring-2 ring-amber-400/80 bg-amber-400/10' : ''}`}
                  >
                    <CardView card={c} size="small" />
                  </span>
                );
              })}
            </div>
          </div>

          {!hcfDealing && hcfStage === 'decision' && <HelpHintBanner hint={getHighCardFlushHint(hcfPlayerCards, { isRigged, isUnfair, isAdvantage })} />}
          {!hcfDealing && hcfStage === 'decision' && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-2 bg-[#04101a] p-2 rounded-xl border border-sky-800/60">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-widest text-sky-300 font-black">Raise wager</span>
                    <span className="text-[10px] font-mono text-sky-300/70">
                      1x = {money(ante)} · max {maxMult}x = {money(ante * maxMult)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {raiseCeilings.map((mult) => (
                      <button
                        key={mult}
                        type="button"
                        onClick={() => handleHcfRaise(mult)}
                        disabled={mult > maxMult || (ante + (hcfBets.flushBonus || 0) + (hcfBets.straightFlushBonus || 0) + ante * mult) > bankroll}
                        className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 disabled:from-slate-900 disabled:to-slate-900 disabled:text-slate-600 disabled:border-slate-800 border border-amber-300/60 text-slate-950 font-black text-[11px] shadow cursor-pointer disabled:cursor-not-allowed transition-all active:scale-95"
                      >
                        {mult}x
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={hcfInputTexts.raise}
                    onChange={(e) => handleHcfRaiseInputChange(e.target.value)}
                    onBlur={handleHcfRaiseInputBlur}
                    className="flex-1 bg-black/50 border border-amber-500/40 rounded-lg text-center font-mono font-black text-white text-xs py-1 focus:outline-none focus:border-amber-400"
                    placeholder={money(ante)}
                  />
                  <button
                    type="button"
                    onClick={() => handleHcfRaise(null)}
                    disabled={(ante + (hcfBets.flushBonus || 0) + (hcfBets.straightFlushBonus || 0) + ante) > bankroll}
                    className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 disabled:opacity-40 text-white font-black text-[11px] shadow cursor-pointer transition-all active:scale-95"
                  >
                    Raise <Key>R</Key>
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={handleHcfFold}
                className="py-2 rounded-xl bg-rose-700 hover:bg-rose-600 border border-rose-500/60 text-white font-black text-xs shadow cursor-pointer transition-all active:scale-95"
              >
                Fold (Forfeit Ante &amp; Side Bets) <Key>F</Key>
              </button>
            </div>
          )}

          {hcfStage === 'betting' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#04101a] p-2.5 rounded-xl border border-sky-800/80">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => setHcfSelectedChip('clear')}
                  className={`px-2 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                    hcfSelectedChip === 'clear' ? 'bg-rose-600 text-white shadow ring-2 ring-rose-400' : 'bg-rose-950 text-rose-300 border border-rose-800 hover:bg-rose-900'
                  }`}
                >
                  ✕ Clear
                </button>
                {currentHcfTier.chips.map((chipVal) => (
                  <button
                    key={chipVal}
                    type="button"
                    onClick={() => setHcfSelectedChip(chipVal)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black font-mono transition-all cursor-pointer ${
                      hcfSelectedChip === chipVal ? 'bg-amber-400 text-black shadow ring-2 ring-amber-300' : 'bg-[#0d2840] text-sky-200 border border-sky-700 hover:bg-[#143658]'
                    }`}
                  >
                    {money(chipVal)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={handleClearAllHcfBets}
                  disabled={hcfDealing || ante + (hcfBets.flushBonus || 0) + (hcfBets.straightFlushBonus || 0) <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-[11px] font-bold cursor-pointer"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={handleRebetHcf}
                  disabled={hcfDealing || (hcfLastBets.ante || 0) <= 0}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-900 hover:bg-sky-800 disabled:opacity-40 text-sky-200 text-[11px] font-bold cursor-pointer"
                >
                  Same Bet
                </button>
                <button
                  type="button"
                  onClick={handleDealHcf}
                  disabled={hcfDealing || ante <= 0}
                  className={`px-4 py-1.5 rounded-xl font-black text-xs shadow-lg flex items-center gap-1.5 cursor-pointer transition-all ${
                    hcfDealing || ante <= 0
                      ? 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                      : 'bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 active:scale-95'
                  }`}
                >
                  <Play size={14} />
                  <span>{hcfDealing ? 'Dealing...' : 'Deal Hand'}</span>
                </button>
              </div>
            </div>
          ) : hcfStage === 'showdown' ? (
            <div className="flex items-center justify-end gap-2 bg-[#04101a] p-2.5 rounded-xl border border-sky-800/80">
              <button
                type="button"
                onClick={handleNextHcfHand}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-400 via-emerald-500 to-sky-500 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
              >
                Start Next Hand →
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between bg-[#04101a] px-3 py-2 rounded-xl border border-sky-800/80 text-xs font-mono text-sky-200">
              <span>{hcfDealing ? 'Dealing cards...' : 'Raise or Fold to settle the hand'}</span>
              <span className="font-black text-amber-300">
                Total In: {money((hcfBets.ante || 0) + (hcfBets.flushBonus || 0) + (hcfBets.straightFlushBonus || 0) + (hcfBets.raise || 0))}
              </span>
            </div>
          )}
        </div>
      </div>

      <span className="hidden">{money(bankroll)}</span>
    </div>
  );
}
