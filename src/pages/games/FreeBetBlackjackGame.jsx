import React from 'react';
import BlackjackTable from '@/components/casino/BlackjackTable';

const theme = {
  felt: 'bg-gradient-to-b from-[#112244] via-[#09152e] to-[#040814] border-[#1d3b75]',
  arc: 'border-blue-500/30',
  subText: 'text-blue-200',
  slotActive: 'border-amber-400 bg-[#0e2248] ring-4 ring-amber-400/40 shadow-[0_0_30px_rgba(245,158,11,0.35)]',
  slotLive: 'border-blue-500/80 bg-[#091730]',
  slotIdle: 'border-blue-700/50 bg-[#050f22]/80',
  divider: 'border-blue-800/60',
  accent: 'text-blue-300',
  sideSpot: 'bg-[#13284f]',
  sideLabel: 'text-blue-400',
  mainSpot: 'bg-gradient-to-b from-[#162d5a] to-[#0a152d]',
  hint: 'text-blue-300/80',
  cell: 'bg-[#0e2c18] border-emerald-700/60',
  panel: 'bg-[#061e0e] border border-emerald-700/60',
  splitItem: 'bg-[#0b2916] rounded-lg px-2 py-1 border border-emerald-800/60',
  bar: 'bg-[#0a162e] border-blue-800/80',
  chipOff: 'bg-blue-950 hover:bg-blue-900 text-blue-200 border-blue-800',
  button: 'bg-blue-950 hover:bg-blue-900 text-blue-200 border border-blue-800',
};

export default function FreeBetBlackjackGame({ ctx }) {
  const { isRigged, isUnfair, money } = ctx;

  const variant = {
    theme,
    title: isUnfair ? 'BLACKJACK PAYS 6 TO 5' : 'BLACKJACK PAYS 3 TO 2',
    subtitle: isRigged
      ? 'DEALER HITS SOFT 17 · PUSHES ON 22 · NO DAS · DOUBLE 10/11 ONLY · INSURANCE 2:1'
      : isUnfair
      ? 'DEALER DRAWS TO 16 AND HITS SOFT 17 · INSURANCE PAYS 2 TO 1'
      : 'DEALER DRAWS TO 16 AND STANDS ON ALL 17S · INSURANCE PAYS 2 TO 1',
    allowSurrender: false,
    doubleBlocked: (hand) => hand.cards.length !== 2,

    // Free doubles on hard 9/10/11 (unfair mode removes the 9), free splits on any
    // pair except tens (rigged mode also drops Aces and 9s).
    isFreeDouble: (hand, info) =>
      !!hand &&
      hand.cards.length === 2 &&
      !info?.isSoft &&
      [9, 10, 11].includes(info?.total) &&
      !(isUnfair && info?.total === 9),
    isFreeSplit: (hand) => {
      if (!hand || hand.cards.length !== 2) return false;
      const rank = hand.cards[0]?.rank;
      if (rank !== hand.cards[1]?.rank) return false;
      if (['10', 'J', 'Q', 'K'].includes(rank)) return false;
      return !(isRigged && (rank === 'A' || rank === '9'));
    },

    renderTokens: (hand) =>
      (hand.freeTokens || 0) > 0 && (
        <div
          className="absolute -top-2.5 -left-1 flex gap-0.5 pointer-events-none"
          title={`House free bet token${hand.freeTokens > 1 ? 's' : ''} (${money(hand.freeStake)})`}
        >
          {Array.from({ length: Math.min(hand.freeTokens, 4) }).map((_, ti) => (
            <span
              key={ti}
              className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-100 text-[7px] font-black text-amber-950 flex items-center justify-center shadow-lg ring-1 ring-amber-300/70"
            >
              FB
            </span>
          ))}
        </div>
      ),
    renderStake: (hand) =>
      (hand.freeStake || 0) > 0 && (
        <span className="text-amber-200 text-[10px] px-1.5 rounded bg-amber-900/60 border border-amber-400/50 font-black">
          FREE {money(hand.freeStake)}
        </span>
      ),
    renderSplitToken: (hand) =>
      (hand.freeTokens || 0) > 0 && (
        <span
          className="w-4 h-4 rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 border border-amber-100 text-[6px] font-black text-amber-950 flex items-center justify-center"
          title={`${hand.freeTokens} house free bet token${hand.freeTokens > 1 ? 's' : ''}`}
        >
          FB
        </span>
      ),
  };

  return <BlackjackTable ctx={ctx} variant={variant} />;
}
