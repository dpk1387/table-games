import BlackjackTable from '@/components/casino/BlackjackTable';

const theme = {
  felt: 'bg-gradient-to-b from-[#0e4422] via-[#0b381b] to-[#06200f] border-[#15532b]',
  arc: 'border-amber-400/30',
  subText: 'text-emerald-200',
  slotActive: 'border-amber-400 bg-[#0c361c] ring-4 ring-amber-400/40 shadow-[0_0_30px_rgba(245,158,11,0.35)]',
  slotLive: 'border-emerald-600/80 bg-[#092b16]',
  slotIdle: 'border-emerald-700/50 bg-[#061d0e]/80',
  divider: 'border-emerald-800/60',
  accent: 'text-emerald-300',
  sideSpot: 'bg-[#0b2413]',
  sideLabel: 'text-emerald-400',
  mainSpot: 'bg-gradient-to-b from-[#0d3b1f] to-[#072412]',
  hint: 'text-emerald-300/80',
  cell: 'bg-[#0e2c18] border-emerald-700/60',
  panel: 'bg-[#061e0e] border border-emerald-700/60',
  splitItem: 'bg-[#0b2916] rounded-lg px-2 py-1 border border-emerald-800/60',
  bar: 'bg-[#091a0e] border-emerald-700/80',
  chipOff: 'bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border-emerald-700',
  button: 'bg-emerald-900 hover:bg-emerald-800 text-emerald-200',
};

const powerTheme = {
  ...theme,
  felt: 'bg-gradient-to-b from-[#3b165e] via-[#281040] to-[#12061f] border-[#6d3aa3]',
  arc: 'border-violet-400/30',
  subText: 'text-violet-200',
  slotActive: 'border-violet-400 bg-[#2a1045] ring-4 ring-violet-400/40 shadow-[0_0_30px_rgba(167,139,250,0.35)]',
  slotLive: 'border-violet-600/80 bg-[#201035]',
  slotIdle: 'border-violet-800/50 bg-[#150a23]/80',
  divider: 'border-violet-800/60',
  accent: 'text-violet-300',
  sideSpot: 'bg-[#1c0d30]',
  sideLabel: 'text-violet-400',
  mainSpot: 'bg-gradient-to-b from-[#341552] to-[#1a0a2b]',
  hint: 'text-violet-300/80',
  cell: 'bg-[#220f38] border-violet-700/60',
  panel: 'bg-[#150923] border border-violet-700/60',
  splitItem: 'bg-[#22103a] rounded-lg px-2 py-1 border border-violet-800/60',
  bar: 'bg-[#160a26] border-violet-700/80',
  chipOff: 'bg-[#241038] hover:bg-[#30154a] text-violet-200 border-violet-700',
  button: 'bg-violet-900 hover:bg-violet-800 text-violet-200',
};

export default function BlackjackGame({ ctx, gameMode = 'blackjack' }) {
  const { isRigged, isUnfair, powerDealerHitsSoft17 } = ctx;
  const isPower = gameMode === 'powerblackjack';

  const variant = isPower
    ? {
        theme: powerTheme,
        title: isRigged ? 'BLACKJACK PAYS 1 TO 1' : isUnfair ? 'BLACKJACK PAYS 6 TO 5' : 'BLACKJACK PAYS 3 TO 2',
        subtitle: isRigged
          ? '7s–10s REMOVED · 2x/3x ON HARD 9–11 · PUSH ON NO BUST IT'
          : isUnfair
          ? '8s–10s REMOVED · DEALER HITS SOFT 17 · NO 4x · NO SPLIT MULTIPLIERS'
          : '9s & 10s REMOVED · 2x/3x/4x DOWN ON ANY TWO CARDS · ONE SPLIT',
        allowSurrender: false,
        doubleBlocked: () => true,
        powerDownOnly: true,
      }
    : {
        theme,
        title: isUnfair ? 'BLACKJACK PAYS 6 TO 5' : 'BLACKJACK PAYS 3 TO 2',
        subtitle: isRigged
          ? 'DEALER HITS SOFT 17 · PUSHES ON 22 · NO DAS · DOUBLE 10/11 ONLY · INSURANCE 2:1'
          : isUnfair
          ? 'DEALER DRAWS TO 16 AND HITS SOFT 17 · INSURANCE PAYS 2 TO 1'
          : 'DEALER DRAWS TO 16 AND STANDS ON ALL 17S · INSURANCE PAYS 2 TO 1',
        allowSurrender: true,
        doubleBlocked: (hand, info) =>
          hand.cards.length !== 2 || (isRigged && (hand.isSplit || (info?.total !== 10 && info?.total !== 11))),
      };

  if (isPower && powerDealerHitsSoft17) variant.subtitle = '8s–10s REMOVED · DEALER HITS SOFT 17 · NO 4x · NO SPLIT MULTIPLIERS';

  return <BlackjackTable ctx={ctx} variant={variant} gameMode={gameMode} />;
}
