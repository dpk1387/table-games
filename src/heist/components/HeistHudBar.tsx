import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import {
  COLLATERAL_RELOCK_FLOOR,
  GAME_REGISTRY,
  PEEK_BASE_COST,
  PEEK_COST_INCREMENT,
} from '../config';
import { GAME_OBJECTIVE_TARGETS } from '../evaluators/evaluatorEngine';
import { heistModeLabel } from '../types';
import { MUTATOR_META } from '../mutators';
import type {
  BaseDeckCard,
  CurseId,
  HeistRunState,
  ObjectiveType,
  PerkId,
  VaultArchetype,
  WingId,
} from '../types';
import type { WingEffectsSummary } from '../useHeistRun';

export const WING_ORDER: readonly WingId[] = ['spades', 'hearts', 'clubs', 'diamonds'];
export const OBJECTIVE_TYPES: readonly ObjectiveType[] = ['A', 'B', 'C', 'D'];

export const WING_META: Readonly<
  Record<
    WingId,
    {
      name: string;
      shortName: string;
      subtitle: string;
      symbol: string;
      accentClass: string;
    }
  >
> = {
  spades: {
    name: 'Spades Wing',
    shortName: 'Spades',
    subtitle: 'Blackjack Variants',
    symbol: '♠',
    accentClass: 'text-slate-100',
  },
  hearts: {
    name: 'Hearts Wing',
    shortName: 'Hearts',
    subtitle: 'Table & Dice',
    symbol: '♥',
    accentClass: 'text-rose-400',
  },
  clubs: {
    name: 'Clubs Wing',
    shortName: 'Clubs',
    subtitle: 'House Poker',
    symbol: '♣',
    accentClass: 'text-emerald-300',
  },
  diamonds: {
    name: 'Diamonds Wing',
    shortName: 'Diamonds',
    subtitle: 'Stud, Pai Gow & Specialty',
    symbol: '♦',
    accentClass: 'text-amber-300',
  },
};

export const PERK_META: Readonly<Record<PerkId, { name: string; description: string }>> = {
  progress_accelerator: {
    name: 'Progress Accelerator',
    description: '+1 bonus objective tick every 5 ticks earned in this Wing.',
  },
  bankroll_injection: {
    name: 'Bankroll Injection',
    description: '+500 chip injection immediately on unlock (capped at 25,000).',
  },
  side_bet_edge: {
    name: 'Side-Bet Edge',
    description: '+1 chip refund whenever a side bet loses in this Wing.',
  },
  push_protection: {
    name: 'Push Protection',
    description: 'Every 15th round in this Wing converts a main loss into a push.',
  },
  high_roller_ceiling: {
    name: 'High-Roller Ceiling',
    description: '+10 max main wager ceiling in this Wing.',
  },
  free_scout: {
    name: 'Free Scout',
    description: 'Grants +1 free card scout token on unlock.',
  },
  target_relief: {
    name: 'Target Relief',
    description: 'Reduces remaining objective targets in this Wing by 15%.',
  },
};

export const CURSE_META: Readonly<Record<CurseId, { name: string; description: string }>> = {
  min_bet_hike: {
    name: 'Min Bet Hike',
    description: '+5 minimum wager in this Wing.',
  },
  bet_ceiling_drop: {
    name: 'Bet Ceiling Drop',
    description: '-5 maximum main wager ceiling in this Wing.',
  },
  side_bet_lock: {
    name: 'Side-Bet Lock',
    description: 'Caps optional side bets at 2 in this Wing.',
  },
  house_rake: {
    name: 'House Rake',
    description: '5% rake (min 1) deducted on main wins of 10+ in this Wing.',
  },
  objective_friction: {
    name: 'Objective Friction',
    description: 'Increases remaining objective targets in this Wing by 15%.',
  },
  scout_blackout: {
    name: 'Scout Blackout',
    description: 'Doubles the scout cost for cards targeting this Wing.',
  },
  wing_quarantine: {
    name: 'Wing Quarantine',
    description: 'Locks this Wing to the hosting table for 25 rounds (clears if second card unlocks).',
  },
};

export const VAULT_ARCHETYPE_META: Readonly<
  Record<VaultArchetype, { name: string; description: string }>
> = {
  A: {
    name: 'Accumulation',
    description:
      'Accumulative qualifying wins across any table. Autoplay wins do not count; in dealer-qualification games the dealer must qualify.',
  },
  B: {
    name: 'Multi-Table Sweep',
    description:
      'Score the required number of qualifying wins on each of several distinct games (Q 6×30, K 10×50, A 14×80). Autoplay wins and non-qualifying dealer hands do not count.',
  },
  C: {
    name: 'Rolling Hit Window',
    description:
      'Qualifying wins inside your last 200 rounds (slides with every round; autoplay wins do not count). You must play at least 200 rounds before this card earns progress.',
  },
  D: {
    name: 'Clean Streak',
    description:
      'Consecutive main-bet wins without a main-bet loss (pushes preserve the streak; side bets do not count). In Craps the main bet is Pass or Don’t Pass.',
  },
  E: {
    name: 'Max-Max',
    description:
      'Rounds fought at full strength: table-max main bet AND at least one side bet at that spot’s defined max, with the round finishing in profit (Q 8, K 12, A 18).',
  },
  F: {
    name: 'Bounce-Back',
    description:
      'Win the round right after a main-bet loss — the round itself must finish in profit (Q 10, K 16, A 25).',
  },
  G: {
    name: 'Push Tank',
    description:
      'Rounds where the main bet pushes, a side bet wins, and the round still finishes in profit overall (Q 10, K 15, A 20).',
  },
};

export const GAME_OBJECTIVE_LABELS: Readonly<
  Record<string, Record<ObjectiveType, string>>
> = {
  blackjack: {
    A: 'Stand Hard 12–16 vs dealer bust',
    B: 'Natural Blackjacks (A♠+J♠ = 2)',
    C: 'Win side-bet payouts',
    D: 'Win doubles/splits (4–8, S18–20 vs 9–A, 10s/5s/4s vs 7–A)',
  },
  freebet: {
    A: 'Win with Free Bet tokens (2+ = 2)',
    B: 'Win token hand vs dealer 19–21',
    C: 'Win Pot of Gold or TriLux payouts',
    D: 'Free double 11 vs A, or hit Hard 17 / Soft 19',
  },
  spanish21: {
    A: 'Win via Double-After-Hit or Rescue',
    B: 'Win 5+ card hands or 6-7-8 / 7-7-7',
    C: 'Win Match the Dealer payouts',
    D: 'Hit Hard 17 / Soft 18, or double Hard 8 vs 7–A',
  },
  blackjackswitch: {
    A: 'Win hands after switching top cards',
    B: 'Sweep both hands with at least one 21',
    C: 'Win Push 22 payouts',
    D: 'Switch 19/20 into 12–16 and win',
  },
  doubledownmadness: {
    A: 'Winning double downs (2x=2, 3+ =3)',
    B: 'Re-double 2+ times & beat dealer 18–20',
    C: 'Win featured side-bet payouts',
    D: 'Double Hard 17–19, or 12–16 vs 10/A',
  },
  baccarat: {
    A: 'Win 3-card Player/Banker hands',
    B: 'Win Natural 9 on Player or Banker',
    C: 'Win featured side-bet payouts',
    D: 'Win Tie/Pair bet with no Player/Banker bet',
  },
  roulette: {
    A: 'Win inside bets (<=6 numbers covered)',
    B: 'Complete 3-Dozen Straight-Up cycles',
    C: 'Hit 2+ overlapping inside bets (<=6 nums)',
    D: 'Win lone double-zero Basket (0-00-1-2-3)',
  },
  craps: {
    A: 'Make Pass Line or Come points',
    B: 'Hot shooter making 3+ points before 7-out',
    C: 'Win Hardways, Horn, or All Small/Tall/All',
    D: "Don't Pass come-out (2/3) or point-phase Any 7",
  },
  sicbo: {
    A: 'Win Big or Small bets',
    B: 'Hit exact Sum bets on 4, 5, 16 or 17',
    C: 'Win 2+ bet categories in one roll',
    D: 'Big + Small + Double/Triple, or lone Sum 4/17',
  },
  ultimateth: {
    A: 'Check pre-flop & win via Flop/River raise',
    B: 'Make Flush+ at showdown (SF/RF = 2)',
    C: 'Win Trips side-bet payouts',
    D: 'Win 4x pre-flop raise with bottom-30% trash hand',
  },
  threecard: {
    A: 'Beat qualifying dealer with Q-6-4+',
    B: 'Hit Three of a Kind+ (SF/Mini Royal = 2)',
    C: 'Win Pair Plus or 6 Card Bonus payouts',
    D: 'Raise and win with Jack-high or worse',
  },
  caribbeanstud: {
    A: 'Beat qualifying dealer (A-K, Pair, Two Pair)',
    B: 'Beat dealer when both hold Two Pair+',
    C: 'Beat qualifying dealer with Three of a Kind+',
    D: '2x raise win with Jack-high or worse vs 7–10 upcard',
  },
  crazy4poker: {
    A: 'Win 1x Play raise with King-high+',
    B: 'Win 3x Play raise with Pair of Aces+',
    C: 'Win Queens Up or DiamondZ payouts',
    D: '1x Play raise win with Jack-high or worse',
  },
  highcardflush: {
    A: 'Win hands with a 3-card or 4-card Flush',
    B: 'Win hands with a 5+ card Flush or SF',
    C: 'Win Flush Bonus or Straight Flush Bonus',
    D: 'Raise & win with 8-high or lower 3-card Flush',
  },
  djwild: {
    A: 'Win natural hands (no wilds) with Pair of 8s+',
    B: 'Win Four of a Kind+ (5K / Wild Royal = 2)',
    C: 'Win Trips or Two-Way Bad Beat payouts',
    D: 'Win natural hand after 2x Play with <= Pair of 6s',
  },
  paigow: {
    A: 'Sweep both hands against the dealer',
    B: 'Sweep both hands by splitting Two Pair',
    C: 'Win Ace-High or Fortune Bonus payouts',
    D: 'Sweep both hands using a non-House-Way split',
  },
  mississippistud: {
    A: 'Hit paying hands (Jacks or Better+)',
    B: 'Raise 3x all 3 streets & finish Two Pair+',
    C: 'Win 3 Card Bonus payouts',
    D: '3x on 3rd St with <=1-pt unpaired unsuited hand',
  },
  letitride: {
    A: 'Hit paying hands (Pair of 10s+)',
    B: 'Win with all 3 bets riding to the river',
    C: 'Win 3 Card Bonus payouts',
    D: 'Let Bet #1 ride with no pair & no 3-flush and win',
  },
  videopoker: {
    A: 'Hit Two Pair, Trips, Straight, or Flush',
    B: 'Hit Full House+ (Four of a Kind = 2)',
    C: 'Convert unmade dealt hand to paying draw',
    D: 'Break dealt paying pair/Two Pair into Full House+',
  },
  doubledoublebonus: {
    A: 'Hit Two Pair, Trips, Straight, or Flush',
    B: 'Hit Full House+ (Four of a Kind = 2)',
    C: 'Convert unmade dealt hand to paying draw',
    D: 'Break dealt paying pair/Two Pair into Full House+',
  },
  tripledoublebonus: {
    A: 'Hit Two Pair, Trips, Straight, or Flush',
    B: 'Hit Full House+ (Four of a Kind = 2)',
    C: 'Convert unmade dealt hand to paying draw',
    D: 'Break dealt paying pair/Two Pair into Full House+',
  },
  deuceswild: {
    A: 'Hit Two Pair, Trips, Straight, or Flush',
    B: 'Hit Full House+ (Four of a Kind = 2)',
    C: 'Convert unmade dealt hand to paying draw',
    D: 'Break dealt paying pair/Two Pair into Full House+',
  },
  keno: {
    A: 'Hit net-winning 6+ spot tickets',
    B: 'Catch >=50% of spots paying 2-for-1+',
    C: 'Win split top/bottom 8–10 spot ticket (2+ each)',
    D: 'Hit net-winning 10+ spot ticket with 0 catches',
  },
  casinowar: {
    A: 'Win main hands (War win = 3)',
    B: 'Win Wars that tie again on 10–A',
    C: '3 main wins in a row, or War on 10–K',
    D: 'Win War on 2/3/4 (2), or surrender 10–A tie',
  },
};

export function getCardScoutCost(state: HeistRunState, card: BaseDeckCard): number {
  if (state.freeScoutsRemaining > 0) {
    return 0;
  }
  const basePeekCost = PEEK_BASE_COST + PEEK_COST_INCREMENT * state.paidPeeksCount;
  const hasBlackout = state.baseCards.some(
    (c) =>
      c.isUnlocked &&
      c.targetWing === card.targetWing &&
      c.kind === 'curse' &&
      c.effectId === 'scout_blackout',
  );
  return hasBlackout ? basePeekCost * 2 : basePeekCost;
}

export function getCardEffectDisplay(card: BaseDeckCard): { name: string; description: string } {
  if (card.kind === 'perk') {
    const meta = PERK_META[card.effectId as PerkId];
    return meta ?? { name: String(card.effectId), description: 'Wing perk effect.' };
  }
  const meta = CURSE_META[card.effectId as CurseId];
  return meta ?? { name: String(card.effectId), description: 'Wing curse effect.' };
}

export interface HeistHudBarProps {
  runState: HeistRunState;
  activeGameId: string;
  unlockedBaseCount: number;
  totalUnlockedCount: number;
  currentPeekCost: number;
  activeWingEffects: Record<WingId, WingEffectsSummary>;
  onScoutCard: (cardId: string) => void;
}

export default function HeistHudBar({
  runState,
  activeGameId,
  unlockedBaseCount,
  totalUnlockedCount,
  currentPeekCost,
  activeWingEffects,
  onScoutCard,
}: HeistHudBarProps) {
  const lockdownActive =
    runState.vault.lockdownActive ||
    totalUnlockedCount === 51 ||
    WING_ORDER.some((w) => activeWingEffects[w]?.lockdownActive);

  const collateralWarning =
    runState.vault.isOpen && runState.bankroll < COLLATERAL_RELOCK_FLOOR;

  const roundsPlayed = WING_ORDER.reduce(
    (sum, w) => sum + (runState.wings[w]?.pushSaveCounter ?? 0),
    0,
  );

  const progressText = runState.vault.isOpen
    ? `Vault Wave ${runState.vault.activeWave ?? 'Q'}: ${totalUnlockedCount}/52`
    : `Base ${unlockedBaseCount}/40`;

  const hostedCards = runState.baseCards.filter(
    (c) => c.hostedOnGameId === activeGameId,
  );
  const gameObjectives = runState.gameObjectives[activeGameId];
  const gameDisplayName = GAME_REGISTRY[activeGameId]?.displayName ?? activeGameId;

  const activeTableWing =
    WING_ORDER.find((w) => runState.wings[w]?.activeGameIds.includes(activeGameId)) ??
    GAME_REGISTRY[activeGameId]?.wing ??
    'spades';

  const activeQuarantines = WING_ORDER.map((w) => ({
    wingId: w,
    gameId: activeWingEffects[w]?.quarantineGameId ?? null,
    roundsLeft: activeWingEffects[w]?.quarantineRoundsLeft ?? 0,
  })).filter((q) => q.gameId !== null && q.roundsLeft > 0);

  return (
    <section
      aria-label="House Deck Heist HUD"
      className="max-w-6xl mx-auto w-full mb-3 rounded-2xl bg-[#0b1b11] border border-amber-500/45 p-3 sm:p-3.5 shadow-xl space-y-3 z-10"
    >
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-emerald-800/60">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] font-semibold text-emerald-300/80">
              Heist Bankroll
            </span>
            <span
              className={`text-base font-bold font-mono tabular-nums ${
                collateralWarning ? 'text-rose-300' : 'text-amber-300'
              }`}
            >
              {runState.bankroll.toLocaleString('en-US')}
            </span>
          </div>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <span
            className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-200"
            title="House rules locked in at run creation"
          >
            {heistModeLabel(runState.houseRulesMode)} Rules
          </span>

          <div className="flex items-baseline gap-1.5 text-xs font-mono tabular-nums">
            <span className="text-[11px] font-sans font-semibold text-emerald-300/80">
              Rounds
            </span>
            <span className="font-bold text-white">{roundsPlayed.toLocaleString('en-US')}</span>
          </div>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <div className="text-xs font-semibold text-white font-mono tabular-nums">
            {progressText}
          </div>

          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>

          <div className="text-xs text-slate-300 whitespace-nowrap">
            <span className={WING_META[activeTableWing].accentClass}>
              {WING_META[activeTableWing].symbol}
            </span>{' '}
            {WING_META[activeTableWing].shortName} · {gameDisplayName}
          </div>

          {runState.freeScoutsRemaining > 0 ? (
            <span className="px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-[11px] font-semibold whitespace-nowrap">
              Free Scout ×{runState.freeScoutsRemaining}
            </span>
          ) : (
            <span className="text-[11px] text-slate-300 font-mono tabular-nums whitespace-nowrap">
              Next Scout: {currentPeekCost}
            </span>
          )}

          {collateralWarning && (
            <span className="px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
              <AlertTriangle size={12} /> Collateral Risk (&lt; 2,500)
            </span>
          )}

          {lockdownActive && (
            <span className="px-2 py-0.5 rounded bg-rose-600 border border-rose-400 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
              <Lock size={12} /> LOCKDOWN
            </span>
          )}

          {activeQuarantines.map((q) => (
            <span
              key={q.wingId}
              className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-500/50 text-amber-200 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap font-mono tabular-nums"
            >
              <ShieldAlert size={12} />
              Quarantine ({WING_META[q.wingId].symbol}):{' '}
              {GAME_REGISTRY[q.gameId!]?.displayName ?? q.gameId} · {q.roundsLeft} rounds
            </span>
          ))}
        </div>
      </div>

      {/* Hosted Cards + Table Objectives */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* 2 Hosted Cards on Current Table */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {hostedCards.length === 0 ? (
            <div className="sm:col-span-2 rounded-xl bg-[#07130c] border border-emerald-800/50 p-3 text-xs text-slate-300">
              {gameDisplayName} is not one of the 20 sampled tables in this run. Open Deck &amp; Vault from the top bar to pick an active table.
            </div>
          ) : (
            hostedCards.map((card) => {
              const targetMeta = WING_META[card.targetWing];
              const isForeign = card.targetWing !== activeTableWing;
              const isVisible = card.isRevealed || card.isUnlocked;
              const effect = getCardEffectDisplay(card);
              const scoutCost = getCardScoutCost(runState, card);
              const canAffordScout = runState.bankroll >= scoutCost;

              return (
                <div
                  key={card.id}
                  className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                    card.isUnlocked
                      ? 'bg-[#0c2416] border-emerald-500/60'
                      : card.isRevealed
                        ? card.kind === 'perk'
                          ? 'bg-[#0e1f18] border-emerald-500/40'
                          : 'bg-[#221114] border-rose-500/40'
                        : 'bg-[#12161b] border-[#2a2f37]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {isVisible ? (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`text-sm font-bold ${targetMeta.accentClass}`}>
                          {card.rank}
                          {targetMeta.symbol}
                        </span>
                        <span className="text-[11px] text-slate-300 truncate">
                          Targets {targetMeta.shortName}
                          {isForeign ? ' (Foreign)' : ' (Native)'}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-bold text-slate-400">??</span>
                        <span className="text-[11px] text-slate-400 truncate">
                          Hidden Card
                        </span>
                      </div>
                    )}

                    {card.isUnlocked ? (
                      <span className="text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                        <CheckCircle2 size={12} /> Unlocked
                      </span>
                    ) : card.isRevealed ? (
                      <span
                        className={`text-[11px] font-bold whitespace-nowrap shrink-0 ${
                          card.kind === 'perk' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {card.kind === 'perk' ? 'Perk' : 'Curse'}
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                        Face-Down
                      </span>
                    )}
                  </div>

                  {isVisible ? (
                    <div className="space-y-0.5">
                      <div
                        className={`text-xs font-bold ${
                          card.kind === 'perk' ? 'text-emerald-200' : 'text-rose-200'
                        }`}
                      >
                        {effect.name}
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">
                        {effect.description}
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-slate-400">Hidden card</span>
                      <button
                        type="button"
                        disabled={!canAffordScout}
                        onClick={() => onScoutCard(card.id)}
                        title={
                          canAffordScout
                            ? `Reveal card details (${scoutCost === 0 ? 'Free Scout' : `${scoutCost} chips`})`
                            : `Requires ${scoutCost} chips to scout`
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                          scoutCost === 0
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        }`}
                      >
                        <Eye size={12} />
                        {scoutCost === 0 ? 'Free Scout' : `Scout · ${scoutCost}`}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Active Game A/B/C/D Objectives */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {gameObjectives ? (
            OBJECTIVE_TYPES.map((objType) => {
              const prog = gameObjectives[objType];
              const target =
                prog?.target > 0
                  ? prog.target
                  : (GAME_OBJECTIVE_TARGETS[activeGameId]?.[objType] ?? 0);
              const current = prog?.current ?? 0;
              const pct =
                target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
              const desc =
                GAME_OBJECTIVE_LABELS[activeGameId]?.[objType] ?? `Objective ${objType}`;
              const gameMutator = runState.gameMutators?.[activeGameId];
              const mutatorMeta =
                gameMutator?.objective === objType
                  ? MUTATOR_META[gameMutator.mutatorId]
                  : undefined;

              return (
                <div
                  key={objType}
                  className={`rounded-xl border px-2.5 py-2 space-y-1 ${
                    prog?.completed
                      ? 'bg-[#0c2416] border-emerald-500/60'
                      : 'bg-[#07130c] border-emerald-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-amber-300 truncate">
                      {objType}. {desc}
                    </span>
                    <span
                      className={`font-mono tabular-nums font-bold shrink-0 ${
                        prog?.completed ? 'text-emerald-300' : 'text-white'
                      }`}
                    >
                      {prog?.completed ? `Done (${current}/${target})` : `${current}/${target}`}
                    </span>
                  </div>
                  {mutatorMeta && (
                    <div
                      className="inline-flex items-center gap-1 rounded-md border border-fuchsia-500/60 bg-fuchsia-950/60 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-200"
                      title={mutatorMeta.description}
                    >
                      {mutatorMeta.short}
                    </div>
                  )}
                  <div className="h-1.5 w-full rounded-full bg-black/50 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        prog?.completed ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="sm:col-span-2 rounded-xl bg-[#07130c] border border-emerald-800/50 p-3 text-xs text-slate-400">
              No objectives assigned to {gameDisplayName} in this run.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
