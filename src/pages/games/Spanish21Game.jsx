import BlackjackTable from '@/components/casino/BlackjackTable';

const theme = {
  felt: 'bg-gradient-to-b from-[#3d1a06] via-[#281003] to-[#140701] border-[#6e2e09]',
  arc: 'border-orange-500/30',
  subText: 'text-orange-200',
  slotActive: 'border-amber-400 bg-[#3a1804] ring-4 ring-amber-400/40 shadow-[0_0_30px_rgba(245,158,11,0.35)]',
  slotLive: 'border-orange-500/80 bg-[#281003]',
  slotIdle: 'border-orange-700/50 bg-[#160802]/80',
  divider: 'border-orange-800/60',
  accent: 'text-orange-300',
  sideSpot: 'bg-[#291004]',
  sideLabel: 'text-orange-400',
  mainSpot: 'bg-gradient-to-b from-[#3d1a04] to-[#1f0b01]',
  hint: 'text-orange-300/80',
  cell: 'bg-[#0e2c18] border-emerald-700/60',
  panel: 'bg-[#061e0e] border border-emerald-700/60',
  splitItem: 'bg-[#0b2916] rounded-lg px-2 py-1 border border-emerald-800/60',
  bar: 'bg-[#180a02] border-orange-800/80',
  chipOff: 'bg-orange-950 hover:bg-orange-900 text-orange-200 border-orange-800',
  button: 'bg-orange-950 hover:bg-orange-900 text-orange-200 border border-orange-800',
};

export default function Spanish21Game({ ctx }) {
  const { isAdvantage, isRigged, isUnfair } = ctx;

  const variant = {
    theme,
    title: isRigged ? '21 BONUSES VOID · SUPER BONUS ONLY' : 'PLAYER 21 ALWAYS WINS · 3 TO 2 BJ',
    subtitle: isAdvantage
      ? 'DEALER STANDS ON ALL 17S · DOUBLE ANY CARDS · RESCUE · 5-CARD CHARLIE'
      : isRigged
      ? 'DEALER HITS SOFT 17 · DOUBLE FIRST 2 CARDS · 21s PUSH · NO RESCUE'
      : isUnfair
      ? 'DEALER HITS SOFT 17 · DOUBLE ANY CARDS · RESCUE · NO RE-DOUBLING'
      : 'DEALER HITS SOFT 17 · DOUBLE ANY CARDS · DOUBLE DOWN RESCUE · LATE SURRENDER',
    allowSurrender: true,
    // Spanish 21 lets you double on any number of cards; rigged mode takes that back.
    doubleBlocked: (hand) => isRigged && hand.cards.length !== 2,
  };

  return <BlackjackTable ctx={ctx} variant={variant} />;
}
