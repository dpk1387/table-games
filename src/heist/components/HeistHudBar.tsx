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
  MAX_PAID_SCOUTS,
  getScoutCost,
} from '../config';
import { GAME_OBJECTIVE_TARGETS } from '../evaluators/evaluatorEngine';
import type {
  BaseDeckCard,
  CurseId,
  HeistRunState,
  ObjectiveType,
  PerkId,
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
    description: '+500 chip injection immediately on unlock (capped at 12,500).',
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
  Record<ObjectiveType, { name: string; description: string }>
> = {
  A: {
    name: 'Accumulation',
    description: 'Cumulative qualifying wins across any active table.',
  },
  B: {
    name: 'Multi-Table Sweep',
    description: 'Qualifying wins across distinct casino games.',
  },
  C: {
    name: 'Rolling Hit Window',
    description: 'Qualifying wins within your last 10 rounds.',
  },
  D: {
    name: 'Clean Streak',
    description: 'Consecutive qualifying wins without a loss (pushes preserve streak).',
  },
};

export const GAME_OBJECTIVE_LABELS: Readonly<
  Record<string, Record<ObjectiveType, string>>
> = {
  blackjack: {
    A: 'Win profit on main bets',
    B: 'Natural blackjacks',
    C: 'Win side bet payouts',
    D: 'Win doubles & splits',
  },
  freebet: {
    A: 'Win profit with tokens',
    B: 'Token wins vs 19–21',
    C: 'Pot of Gold / TriLux wins',
    D: 'Win suboptimal doubles/splits',
  },
  spanish21: {
    A: 'Win DAH / Rescue / 5+ cards',
    B: '5+ card or bonus hands',
    C: 'Match the Dealer wins',
    D: 'Hit 17, soft 18, double 8',
  },
  blackjackswitch: {
    A: 'Win profit on switches',
    B: 'Sweep both with 21',
    C: 'Push 22 side bet wins',
    D: 'Switch 19/20 into 12–16',
  },
  doubledownmadness: {
    A: 'Win profit on redoubles',
    B: 'Re-double & beat 18–20',
    C: 'Featured side bet wins',
    D: 'Double 17–19 or 12–16',
  },
  powerblackjack: {
    A: 'Win on powered downs',
    B: '3x/4x wins vs non-bust dealer',
    C: 'Side bet payout wins',
    D: 'Suboptimal power down wins',
  },
  baccarat: {
    A: 'Win on 3-card hands',
    B: 'Natural 9 wins',
    C: 'Featured side bet wins',
    D: 'Tie or Pair wagers only',
  },
  roulette: {
    A: 'Win inside bet profit',
    B: 'Profit 100+ on single spin',
    C: 'Multi-inside wins per spin',
    D: '0-00 basket wins',
  },
  craps: {
    A: 'Win Pass / Come bets',
    B: 'Make 3 points before 7',
    C: 'Props, Hardways & All wins',
    D: "Don't Come / Point 7 wins",
  },
  sicbo: {
    A: 'Win Big/Small/Odd/Even',
    B: 'Exact sums 4, 5, 16, 17',
    C: 'Wins with <4 bets placed',
    D: 'Dice combos & triples',
  },
  ultimateth: {
    A: 'Win Ante/Play/Blind profit',
    B: 'Flush+ at showdown',
    C: 'Trips side bet wins',
    D: '4x wins with bottom-30%',
  },
  threecard: {
    A: 'Win main vs qualifier',
    B: 'Main wins with trips+',
    C: 'Pair Plus / 6 Card wins',
    D: 'Raise & win J-high or worse',
  },
  caribbeanstud: {
    A: 'Win vs qualifier (2 pair–)',
    B: 'Two Pair+ vs Two Pair+',
    C: 'Trips+ vs qualified dealer',
    D: '2x win with J-high or worse',
  },
  crazy4poker: {
    A: 'Win Play profit',
    B: '3x wins with flush+',
    C: 'Queens Up / DiamondZ wins',
    D: '1x wins with Q-high or worse',
  },
  casinoholdem: {
    A: 'Win Play profit',
    B: 'Flush+ wins',
    C: 'AA Bonus wins',
    D: 'Call wins with high card / no draw',
  },
  highcardflush: {
    A: 'Win Raise profit',
    B: '5+ card flush wins',
    C: 'Flush bonus wins',
    D: '8-high flush raise wins',
  },
  djwild: {
    A: 'Win with natural 8s+',
    B: 'Four of a kind+ wins',
    C: 'Trips / Bad Beat wins',
    D: '2x wins with pair of 6s-',
  },
  paigow: {
    A: 'Win hand sweeps',
    B: 'Sweeps with Full House+',
    C: 'Ace-High / Fortune wins',
    D: 'Sweeps keeping straight/flush',
  },
  mississippistud: {
    A: 'Win after 3x street raise',
    B: '3x all streets, Two Pair+',
    C: '3 Card Bonus wins',
    D: '3x on 3rd street with junk',
  },
  letitride: {
    A: 'Win main profit',
    B: 'Wins with all 3 bets riding',
    C: '3 Card Bonus wins',
    D: 'Ride Bet #1 junk wins',
  },
  videopoker: {
    A: 'Win Two Pair to Flush',
    B: 'Full House+ wins',
    C: 'Paying draw wins',
    D: 'Wins holding one low card',
  },
  keno: {
    A: 'Win 6-spot tickets',
    B: '3-for-1+ ticket wins',
    C: 'Split board ticket wins',
    D: '10-spot zero catch wins',
  },
  casinowar: {
    A: 'Win main war profit',
    B: 'Re-tied war wins (10–A)',
    C: '3 wins in a row / War 10–K',
    D: 'War 2–4 or Tie bet wins',
  },
};

export const GAME_OBJECTIVE_DETAILS: Readonly<
  Record<string, Partial<Record<ObjectiveType, string>>>
> = {
  blackjack: {
    A: 'Accumulate 2,000 in net profit on main bets (max +50 per winning round).',
    B: 'Deal and win with natural blackjacks.',
    C: 'Win optional side bet payouts.',
    D: 'Win hands that involved a double down or split.',
  },
  freebet: {
    A: 'Accumulate 2,000 in net profit using free bet tokens (max +50 per winning round).',
    B: 'Win a free bet hand against a dealer upcard or total of 19–21.',
    C: 'Win 50 side bet payouts, with at least 35 from Pot of Gold.',
    D: 'Win hands after taking free double downs or free splits on high-variance totals.',
  },
  spanish21: {
    A: 'Accumulate 1,600 in net profit on DAH, Rescue, or 5+ card hands (max +50 per winning round).',
    B: 'Win hands containing 5 or more cards or high-bonus 21 totals.',
    C: 'Win Match the Dealer side bet payouts.',
    D: 'Win hands hitting stiff 17s, soft 18s, or doubling on 8.',
  },
  blackjackswitch: {
    A: 'Accumulate 1,500 in net profit on switched hands (max +50 per winning round).',
    B: 'Successfully sweep both hands in a round with a 21.',
    C: 'Win Push 22 side bet payouts.',
    D: 'Win hands where you switched poor starting totals (19/20) into playable 12–16 totals.',
  },
  doubledownmadness: {
    A: 'Accumulate 2,200 in net profit on doubled or redoubled hands (max +100 per winning round).',
    B: 'Re-double your wager and beat dealer totals of 18–20.',
    C: 'Win featured side bet payouts (Push 22, Matchmaker, House Money, War).',
    D: 'Win hands after doubling on 17–19 or 12–16 totals.',
  },
  powerblackjack: {
    A: 'Accumulate 4,000 in net profit on powered down hands (2x, 3x, or 4x down; max +50/round).',
    B: 'Win 15 hands after a 3x or 4x power down where the dealer stands (dealer must not bust).',
    C: 'Win 40 side bet payouts across any optional spot.',
    D: 'Win 10 hands after making suboptimal 3x/4x power downs (hard 12+, soft 19+, or hard 4–8).',
  },
  baccarat: {
    A: 'Accumulate 1,600 in net profit on winning hands settled by a 3-card draw (max +50/round).',
    B: 'Win a coup with a natural 9 (two-card total of 9).',
    C: 'Win Panda 8, Heavenly 9, Dragon Bonus, or Pair side bets.',
    D: 'Win rounds wagering exclusively on Tie or Pair bets.',
  },
  roulette: {
    A: 'Accumulate 1,100 in net profit on inside bets (Straight, Split, Street, Corner, Six Line, Basket; max +50/round).',
    B: 'Secure a net profit of 100+ chips on a single spin.',
    C: 'Win at least 2 inside bets on a single spin (requires positive round profit).',
    D: 'Hit and win the 0-00 basket bet.',
  },
  craps: {
    A: 'Accumulate 1,800 in net profit on Pass Line or Come bets (max +50 per winning round).',
    B: 'Make 3 established points before a 7-out.',
    C: 'Win Center Props, Hardways, or All/Tall/Small bonus bets.',
    D: 'Win Don\'t Come bets or settle successful point-establishing rolls.',
  },
  sicbo: {
    A: 'Accumulate 1,600 in net profit on Big, Small, Odd, or Even wagers (max +50 per winning round).',
    B: 'Hit exact dice sums of 4, 5, 16, or 17.',
    C: 'Win a roll with fewer than 4 total active bets placed.',
    D: 'Win specific two-dice combinations or triple bets.',
  },
  ultimateth: {
    A: 'Accumulate 3,500 in net profit across Ante, Play, and Blind bets (max +50 per winning round).',
    B: 'Reach showdown and win with a Flush or better.',
    C: 'Win Trips side bet payouts.',
    D: 'Win a 4x Play raise holding bottom-30% starting hole cards.',
  },
  threecard: {
    A: 'Accumulate 2,000 in net profit on main bets against a qualifying dealer (Q-high or better; max +50/round).',
    B: 'Win the main bet holding a Straight, Flush, or Three of a Kind.',
    C: 'Win Pair Plus or 6-Card Bonus side bets.',
    D: 'Raise and win the hand holding J-high or worse.',
  },
  caribbeanstud: {
    A: 'Accumulate 1,100 in net profit against a qualifying dealer when holding 2 pair or worse (max +50/round).',
    B: 'Win Two Pair or better against a dealer holding Two Pair or better.',
    C: 'Win bonus side bets against a qualifying dealer.',
    D: 'Complete a 2x raise and win holding J-high or worse.',
  },
  crazy4poker: {
    A: 'Accumulate 2,000 in net profit on the Play bet (max +50 per winning round).',
    B: 'Win a 3x Play raise holding a Flush or better.',
    C: 'Win Queens Up or DiamondZ side bet payouts.',
    D: 'Win a 1x Play bet holding Q-high or worse.',
  },
  casinoholdem: {
    A: 'Accumulate 2,500 in net profit on the Play bet (max +50 per winning round).',
    B: 'Win 10 hands with a Flush or better.',
    C: 'Win the AA Bonus side bet 20 times.',
    D: 'Win 12 call bets after calling with high card and no frontdoor straight/flush draw.',
  },
  highcardflush: {
    A: 'Accumulate 2,000 in net profit on the Raise bet (max +50 per winning round).',
    B: 'Win a hand holding a flush of 5 or more cards.',
    C: 'Win Flush Bonus or Straight Flush Bonus side bets.',
    D: 'Raise and win holding an 8-high flush.',
  },
  djwild: {
    A: 'Accumulate 2,200 in net profit on main bets with a natural pair of 8s+ (natural hand beats dealer even if holding wilds; max +50/round).',
    B: 'Win holding Four of a Kind or better.',
    C: 'Win Trips or Two-Way Bad Beat side bet payouts.',
    D: 'Win a 2x bet holding a pair of 6s or lower.',
  },
  paigow: {
    A: 'Accumulate 2,200 in net profit by sweeping both the high and low hands against the dealer (max +50/round).',
    B: 'Sweep both hands while holding a Full House or better.',
    C: 'Win Ace-High or Fortune Bonus side bet payouts.',
    D: 'Sweep both hands while keeping a straight or flush.',
  },
  mississippistud: {
    A: 'Accumulate 2,000 in net profit after raising 3x on at least one street (max +50 per winning round).',
    B: 'Raise 3x across all streets and win with Two Pair or better.',
    C: 'Win 3 Card Bonus side bet payouts.',
    D: 'Raise 3x on 3rd street holding high-card junk and still win.',
  },
  letitride: {
    A: 'Accumulate 2,000 in net profit on the main betting spots (max +50 per winning round).',
    B: 'Win a hand with all 3 bets riding to the end.',
    C: 'Win 3 Card Bonus side bet payouts.',
    D: 'Let Ride Bet #1 stay out with low starting cards and still win.',
  },
  videopoker: {
    A: 'Accumulate 2,000 in net profit on hands from Two Pair up to a Flush (5 units per coin; max +50/round).',
    B: 'Draw into a Full House, Four of a Kind, or better.',
    C: 'Successfully draw to any paying video poker hand.',
    D: 'Win a hand while holding only a single low card.',
  },
  keno: {
    A: 'Accumulate 1,800 in net profit on winning 6-spot tickets (max +50 per winning round).',
    B: 'Hit tickets paying 3-for-1 or higher.',
    C: 'Win on tickets split evenly across top and bottom board zones.',
    D: 'Hit a 10-spot ticket with 0 catches.',
  },
  casinowar: {
    A: 'Accumulate 2,000 in net profit on main war hands (max +50 per winning round).',
    B: 'Win wars after going to war and re-tying (ranks 10–A).',
    C: 'Score 3 main hand wins in a row or win a war on 10–K cards.',
    D: 'Win a war starting on 2–4 or win on an optional Tie side bet (net positive round profit required).',
  },
};

export function getCardEffectDisplay(card: BaseDeckCard): { name: string; description: string } {
  if (card.kind === 'perk') {
    const meta = PERK_META[card.effectId as PerkId];
    return { name: meta?.name ?? card.effectId, description: meta?.description ?? '' };
  }
  const meta = CURSE_META[card.effectId as CurseId];
  return { name: meta?.name ?? card.effectId, description: meta?.description ?? '' };
}

export function getCardScoutCost(runState: HeistRunState, card: BaseDeckCard): number {
  if (runState.freeScoutsRemaining > 0) return 0;
  return getScoutCost(runState.paidPeeksCount);
}

export default function HeistHudBar({
  runState,
  activeGameId,
  currentPeekCost,
  onScoutCard,
}: {
  runState: HeistRunState;
  activeGameId: string;
  currentPeekCost: number;
  onScoutCard: (cardId: string) => void;
}) {
  const activeGameConfig = GAME_REGISTRY[activeGameId];
  const activeWingId = activeGameConfig?.wing ?? 'spades';
  const activeWingMeta = WING_META[activeWingId];

  const tableCards = runState.baseCards.filter((c) => c.hostedOnGameId === activeGameId);
  const objectives = runState.gameObjectives[activeGameId];

  return (
    <div className="bg-[#0e1612] border-b border-emerald-900/60 px-4 py-2.5 shadow-md">
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Left: Active Wing & Table Name */}
        <div className="flex items-center gap-2.5">
          <span className={`text-base font-bold ${activeWingMeta.accentClass}`}>
            {activeWingMeta.symbol}
          </span>
          <div>
            <div className="font-bold text-white flex items-center gap-1.5">
              <span>{activeGameConfig?.displayName ?? activeGameId}</span>
              <span className="text-[10px] text-slate-400">({activeWingMeta.name})</span>
            </div>
          </div>
        </div>

        {/* Center: Objective Trackers A, B, C, D */}
        {objectives && (
          <div className="flex items-center gap-3 font-mono tabular-nums text-[11px]">
            {OBJECTIVE_TYPES.map((t) => {
              const prog = objectives[t];
              const target =
                prog?.target > 0
                  ? prog.target
                  : (GAME_OBJECTIVE_TARGETS[activeGameId]?.[t] ?? 0);
              return (
                <div
                  key={t}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg border ${
                    prog?.completed
                      ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                      : 'bg-[#121915] border-emerald-900/50 text-slate-300'
                  }`}
                  title={`${t}: ${GAME_OBJECTIVE_LABELS[activeGameId]?.[t] ?? t}`}
                >
                  <span className="font-black text-amber-300">{t}:</span>
                  <span>
                    {prog?.current ?? 0}/{target}
                  </span>
                  {prog?.completed && <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />}
                </div>
              );
            })}
          </div>
        )}

        {/* Right: Hosted Table Cards / Scout actions */}
        <div className="flex items-center gap-2">
          {tableCards.map((card) => {
            const cardWing = WING_META[card.targetWing];
            const isVisible = card.isRevealed || card.isUnlocked;
            const effect = getCardEffectDisplay(card);
            const scoutCost = getCardScoutCost(runState, card);
            const scoutingExhausted =
              runState.freeScoutsRemaining <= 0 && runState.paidPeeksCount >= MAX_PAID_SCOUTS;
            const canAfford = runState.bankroll >= scoutCost && !scoutingExhausted;

            return (
              <div
                key={card.id}
                className="rounded-lg bg-[#141b18] border border-emerald-900/60 px-2 py-1 flex items-center gap-2"
              >
                <div className="text-[11px]">
                  {isVisible ? (
                    <span className={`font-bold ${cardWing.accentClass}`}>
                      {card.rank}
                      {cardWing.symbol} · {effect.name}
                    </span>
                  ) : (
                    <span className="text-slate-400">
                      ?? · {card.kind === 'curse' ? 'Curse' : 'Perk'}
                    </span>
                  )}
                </div>

                {card.isUnlocked ? (
                  <CheckCircle2 size={13} className="text-emerald-400" />
                ) : isVisible ? (
                  <span className="text-[10px] text-slate-400">Revealed</span>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onScoutCard(card.id)}
                    className="px-1.5 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Eye size={10} />
                    {scoutCost === 0 ? 'Free' : scoutCost}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
