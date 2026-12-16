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
  PERK_VALUES,
  getScoutCost,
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
    accentClass: 'text-sky-400',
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
    description: 'Every 10th round in this Wing converts a main loss into a push.',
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
    A: 'Win 2,400 on the main bet',
    B: 'Natural blackjacks',
    C: 'Win side bet payouts',
    D: 'Win qualifying doubles & splits',
  },
  freebet: {
    A: 'Win 2,400 with free tokens',
    B: 'Token win vs 19–21',
    C: 'Win side bet payouts, 35 from Pot of Gold',
    D: 'Win qualifying doubles and splits',
  },
  spanish21: {
    A: 'Win 2,000 on DAH / Rescue / 5+ cards',
    B: '5+ card or bonus hands',
    C: 'Win Match the Dealer',
    D: 'Hit 17+ / soft 18+, double 4-8',
  },
  blackjackswitch: {
    A: 'Win 1,500 profit on switched hands',
    B: 'Sweep both with a 21',
    C: 'Win Push 22',
    D: 'Switch 19/20 into 12–16',
  },
  doubledownmadness: {
    A: 'Win 2,200 on doubled / redoubled hands',
    B: 'Re-double & beat 18–20',
    C: 'Win featured side bets',
    D: 'Double soft 17+ / hard 12+',
  },
  powerblackjack: {
    A: 'Win 4,000 on powered down hands',
    B: '3x/4x win beating non-bust dealer',
    C: 'Win side bet payouts',
    D: 'Win suboptimal 3x/4x power downs',
  },
  baccarat: {
    A: 'Win 1,600 on 3-card wins',
    B: 'Win with natural 9',
    C: 'Win featured side bets',
    D: 'Win tie/pair without any other bet',
  },
  roulette: {
    A: 'Win 1,100 profit on inside bets',
    B: 'Profit 100+ on one spin',
    C: 'Win 2 inside bets in one spin',
    D: 'Win lone basket bet',
  },
  craps: {
    A: 'Win 1,800 on Pass Line or Come',
    B: 'Make 3 points before 7-out',
    C: 'Win Hardways, Horn, ATS bets',
    D: "Don't Come or Any 7 (point)",
  },
  sicbo: {
    A: 'Win on Big, Small, Odd or Even',
    B: 'Exact sum 4, 5, 16, 17',
    C: 'Win 2 bets with under 4 bets placed',
    D: 'Win 2 dice combos / triples',
  },
  ultimateth: {
    A: 'Win profit on Ante, Play & Blind',
    B: 'Flush+ at showdown',
    C: 'Win Trips',
    D: 'Win 4x with bottom-30%',
  },
  threecard: {
    A: 'Win profit on main vs qualifying dealer',
    B: 'Win main with trips+',
    C: 'Win Pair Plus / 6 Card',
    D: 'Raise & win J-high or worse',
  },
  caribbeanstud: {
    A: 'Win vs qualifying dealer with 2 Pair or worse',
    B: 'Two Pair+ vs Two Pair+',
    C: 'Trips+ vs qualifying dealer',
    D: '2x win with J-high or worse',
  },
  crazy4poker: {
    A: 'Win profit on Play bet',
    B: 'Win 3x with flush+',
    C: 'Win Queens Up / DiamondZ',
    D: 'Win 1x with Q-high or worse',
  },
  casinoholdem: {
    A: 'Win profit on Play bet',
    B: 'Win hands with a Flush+',
    C: 'Win AA Bonus',
    D: 'Win calls with high card & no draw',
  },
  highcardflush: {
    A: 'Win profit on the Raise bet',
    B: 'Win with 5+ card flush or 3+ card straight flush',
    C: 'Win flush and straight flush bonuses',
    D: 'Raise with 8-high 3 card flush or worse',
  },
  djwild: {
    A: 'Win 2,200 with natural pair of 8s+',
    B: 'Four of a kind+',
    C: 'Win Trips / Bad Beat',
    D: '2x win, pair of 6s or less',
  },
  paigow: {
    A: 'Win profit by sweeping both hands',
    B: 'Sweep, keep a full house+ in high',
    C: 'Win Ace-High / Fortune',
    D: 'Sweep, keep a straight/flush in high',
  },
  mississippistud: {
    A: 'Win profit after any 3x raise',
    B: '3x all streets, Two Pair+',
    C: 'Win 3 Card Bonus',
    D: '3x on 3rd with junk',
  },
  letitride: {
    A: 'Win profit on main bets',
    B: 'Win with all 3 bets riding',
    C: 'Win 3 Card Bonus',
    D: 'Ride Bet #1 with junk & win',
  },
  videopoker: {
    A: 'Win 2,000 on Two Pair to Flush',
    B: 'Hit Full House+',
    C: 'Draw to a paying hand',
    D: 'Win holding one low card',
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
    A: 'Win profit on 6+ spot tickets',
    B: 'Win 5-for-1+ tickets',
    C: 'Win split top/bottom tickets',
    D: 'Win 10-spot with 0 catches',
  },
  reddog: {
    A: 'Win profit on Ante and Raise',
    B: 'Win 3 of a Kind',
    C: '4 raised wins in a row ×3',
    D: 'Raise and win a 1–2 card spread',
  },
  casinowar: {
    A: 'Win profit on the main hand',
    B: 'Win re-tied wars on a 10-A',
    C: '3 wins in a row / War 10–K',
    D: 'War win on 2–4 or Tie bet (round profit)',
  },
};

// Exact definitions for the terse on-table labels above; shown in Rules & Limits.
export const GAME_OBJECTIVE_DETAILS: Readonly<
  Record<string, Partial<Record<ObjectiveType, string>>>
> = {
  blackjack: {
    A: 'Win 2,400 chips of profit on the main bet. Every winning non-surrendered split hand counts, and the round must net a profit.',
    B: 'A natural is an ace plus any ten-value card on the first two cards; A♠ + J♠ counts as 2.',
    C: 'Win a payout on any active Blackjack side bet 50 times (Pairs, 21+3, 777, Buster, or Lucky Lucky).',
    D: 'Win 20 qualifying doubles or splits. Doubles: hard 4–8, hard 12+, or soft 18+ vs 9/10/A. Splits: 10s vs any, 5s vs any, 4s vs 7–A. A round counts at most 2 qualifying splits, however many times a hand is split.',
  },
  freebet: {
    A: 'Win 2,400 chips of profit on the main bet on hands with at least one Free Bet token. Every split hand counts, and the round must net a profit.',
    B: 'Win a hand played with a Free Bet token against a dealer total of 19–21.',
    C: 'Win 50 side-bet payouts: at least 35 of the 50 wins must come from Pot of Gold; TriLux wins count for at most 15.',
    D: 'Win after doubling a hard 4–8 or hard 12+, or after splitting a pair of 10s.',
  },
  spanish21: {
    A: 'Win 2,000 chips of profit on the main bet using Double After Hit, Double Down Rescue, or a 5+ card hand. Every split hand counts, and the round must net a profit.',
    B: '5+ card hands (5-card = 1, 6-card = 2, 7+ = 3) and the 6-7-8 and 7-7-7 bonus hands (3 each).',
    D: 'Qualifying plays: hit hard 17+, hit soft 18+, or double hard 4–8 against a dealer 7 through ace (and win the hand).',
  },
  blackjackswitch: {
    A: 'Win 1,500 chips of profit on the main bet on switched hands. Every split hand counts, and the round must net a profit.',
    D: 'Switch a strong 19 or 20 into a weak 12–16 hand and win that hand.',
  },
  doubledownmadness: {
    A: 'Win 2,200 chips of profit on the main bet on doubled or redoubled hands, and the round must net a profit.',
    B: 'Re-double at least twice in the hand, then beat a dealer total of 18–20.',
    D: 'Win after doubling a soft 17 or higher, or a hard 12 or higher.',
  },
  powerblackjack: {
    A: 'Win 4,000 chips of profit on hands where you powered down (2x, 3x, or 4x). Every qualifying split hand counts, and the round must net a profit.',
    B: 'Win 15 hands after a 3x or 4x power down and beat the dealer directly (if the dealer busts, it does not count).',
    C: 'Win a payout on any active Power Blackjack side bet 40 times (Any Pair, 21+3, Hot 3, or Bust It).',
    D: 'Win 10 hands after making a suboptimal 3x or 4x power down on a hard 12+, a soft 19+, or a hard 4–8.',
  },
  baccarat: {
    A: 'Win 1,600 chips of profit on Player or Banker 3-card wins. The round must net a profit.',
    B: 'Win 8 hands on Player or Banker with a 2-card natural 9.',
    D: 'You can bet on Tie, Player Pair, or Banker Pair, and win it—but it only counts if that single bet is the only bet placed in the round (no Player, Banker, or extra side bets).',
  },
  sicbo: {
    A: 'Win 1,600 chips of profit on Big, Small, Odd, or Even bets. The roll must net a profit.',
    C: 'Place fewer than 4 total bets and win at least 2 bets (3 wins or Any Triple with 2+ other wins earns 2). Small, Big, Odd, and Even do NOT count toward the 2 bets won, but DO count toward the fewer-than-4 bets placed limit.',
    D: 'Win a hand holding at least two winning two-dice Combo bets, an Any Triple, or a Specific Triple (a Specific Triple counts as 2). A roll of three different dice wins the three possible Combos at once.',
  },
  roulette: {
    A: 'Win 1,100 chips of profit on inside bets (straights, splits, streets, trios, corners, first-four, baskets, six-lines, green). The spin must net a profit.',
    B: 'Bank a profit of at least 100 chips on a single spin. Only spins that finish 100 or more chips ahead count; a spin that merely returns your stake does not.',
    C: 'Win 2 or more distinct inside bets on the winning number in a single spin (for example a straight-up plus a split, or two splits). The spin must net a profit in the round; winning on 0, 00, or 000 counts as 2.',
    D: 'Win the lone double-zero basket bet covering 0, 00, 1, 2 and 3 with no other bets on the board.',
  },
  craps: {
    A: 'Win 1,800 chips of profit on Pass Line or Come bets. The roll must net a profit.',
    B: 'Make three points before the 7-out; five or more points in the streak counts as 2.',
    C: 'Win Hardways, individual Horn component bets (2/12 counts 2, 11/3 counts 1), or All Small / All Tall / Make \'Em All (Make \'Em All counts 2). Winning on the combined Horn bet does NOT count.',
    D: "Win a Don't Come bet, or win Any 7 during the point phase.",
  },
  ultimateth: {
    A: 'Win 3,500 chips of profit on Ante, Play, and Blind bets combined (excluding Trips). The round must net a profit.',
    D: 'Bottom-30% hole cards: suited 83s 82s 73s 72s 63s 62s 52s 43s 42s 32s; offsuit J3o J2o T5o T4o T3o T2o 95o 94o 93o 92o 86o 85o 84o 83o 76o 75o 74o 73o 72o 65o 64o 63o 62o 54o 53o 52o 43o 42o 32o.',
  },
  threecard: {
    A: 'Win 2,000 chips of profit on the main Ante/Play bet against a qualifying dealer (queen-high or better). Wins where the dealer does not qualify do not add progress. The round must net a profit.',
    B: 'Win the ante/play bet with three of a kind or better; a straight flush counts as 2 and a mini royal counts as 2.',
  },
  caribbeanstud: {
    A: 'Win 1,100 chips of profit on the main Ante/Raise bet against a qualifying dealer (ace-king or better) while holding two pair or worse. The round must net a profit.',
    D: 'Win after raising 2x with jack-high or worse.',
  },
  crazy4poker: {
    A: 'Win 2,000 chips of profit on the Play bet alone (excluding Ante/Queens Up bonuses). The round must net a profit.',
  },
  casinoholdem: {
    A: 'Win 2,500 chips of profit on the Play (Call) bet against a qualifying dealer. The round must net a profit.',
    C: 'Win 20 AA Bonus payouts (settled on hole cards + flop even if you fold).',
    D: 'Win 12 hands after calling when your two hole cards plus the three flop cards make only High Card, with no pair, no 4-card flush draw, and no 4-card straight draw.',
  },
  highcardflush: {
    A: 'Win 2,000 chips of profit on the Raise bet alone (against a qualifying dealer). The round must net a profit.',
    B: 'Win with a 5+ card Flush or a 3+ card Straight Flush (6+ card Flush or 4+ card Straight Flush counts as 2).',
    C: 'Win 20 Flush Bonus or Straight Flush Bonus payouts.',
    D: 'Win after raising with a 3-card Flush of 8-high or lower.',
  },
  djwild: {
    A: 'Win 2,200 chips of profit on the main bet with a natural Pair of 8s or better. Even if you hold a wild card, it still counts as long as your best natural 5-card hand is at least a Pair of 8s and still beats the dealer. The round must net a profit.',
    B: 'Four of a kind or better; five of a kind and a wild royal count as 2.',
  },
  paigow: {
    A: 'Win 2,200 chips of profit on the main bet by sweeping both hands against the dealer. The round must net a profit.',
    B: 'Sweep both hands without splitting a Full House or better out of your high hand.',
    D: 'Sweep both hands keeping a Straight or Flush in your high hand (or playing Two Pair the House Way).',
  },
  reddog: {
    A: 'Win 3,000 chips of profit across Ante and Raise bets combined. The round must net a profit.',
    B: 'Win 6 hands by hitting Three of a Kind (first two cards form a pair and the third card matches that rank).',
    C: 'Win four consecutive raised hands. Completing this three times finishes the objective; the streak does not reset between completions.',
    D: 'Win 10 raised hands where the first two cards have a 1- or 2-card spread.',
  },
  casinowar: {
    A: 'Win 1,800 chips of profit on the main hand (including War wins). The round must net a profit.',
    B: 'First tie on the initial deal to go to War, then tie again on a rank from 10 through Ace.',
    C: 'Three main wins in a row, or a War triggered on a 10 through king.',
    D: 'Win a War on a 2, 3, or 4 (counts as 2), or win on a Tie bet (for the Tie bet to count, you must net a profit in the round).',
  },
  mississippistud: {
    A: 'Win 2,000 chips of profit on the main bet after raising 3x on at least one street. The round must net a profit.',
    D: 'Win 8 hands after raising 3x on 3rd Street with an unpaired, unsuited hand worth 0 or 1 point.',
  },
  letitride: {
    A: 'Win 2,000 chips of profit on the main bet. The round must net a profit.',
    D: 'Let Bet #1 ride with no pair and no three-flush, then win the hand.',
  },
  videopoker: {
    A: 'Win 2,000 chips of profit on Two Pair, Three of a Kind, Straight, or Flush hands. The round must net a profit.',
    B: 'A full house or four of a kind counts as 1; a straight flush or royal flush counts as 2.',
    D: 'Win holding exactly one dealt card of rank 10 or lower.',
  },
  keno: {
    A: 'Win 1,800 chips of profit on net-winning 6+ spot tickets. The round must net a profit.',
    B: 'Win 10 tickets paying at least 5-for-1.',
    C: 'Play an 8–10 spot ticket with numbers picked in both the top half (1–40) and bottom half (41–80). Both halves must catch at least 2 numbers, and the ticket must finish net positive.',
    D: 'Win a net-positive 10-spot ticket that caught none of its numbers.',
  },
};

export function getCardScoutCost(state: HeistRunState, card: BaseDeckCard): number {
  if (state.freeScoutsRemaining > 0) {
    return 0;
  }
  const basePeekCost = getScoutCost(state.paidPeeksCount);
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

  const pushInterval = PERK_VALUES.push_protection_interval;
  const activeWingHasPushProtection =
    activeWingEffects[activeTableWing]?.perks.includes('push_protection') ?? false;
  const pushLossesIntoCycle =
    (runState.wings[activeTableWing]?.lossCounter ?? 0) % pushInterval;
  const pushLossesUntilSave = pushInterval - pushLossesIntoCycle;

  // Vault display logic: while chasing the Vault, pinned (equipped) Vault card
  // objectives take over this panel. Until BOTH cards hosted on this table are
  // complete, the still-remaining table objectives stay visible underneath.
  const equippedVaultCards = runState.vault.cards.filter(
    (c) => runState.vault.equippedCardIds.includes(c.id) || c.isEquipped,
  );
  const bothHostedCardsComplete =
    hostedCards.length > 0 && hostedCards.every((c) => c.isUnlocked);
  const showVaultObjectives = runState.vault.isOpen && equippedVaultCards.length > 0;
  const visibleObjectiveTypes = showVaultObjectives
    ? bothHostedCardsComplete
      ? []
      : OBJECTIVE_TYPES.filter((t) => !gameObjectives?.[t]?.completed)
    : OBJECTIVE_TYPES;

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
              {runState.paidPeeksCount >= MAX_PAID_SCOUTS
                ? `Scouting exhausted (${MAX_PAID_SCOUTS}/${MAX_PAID_SCOUTS})`
                : `Next Scout: ${currentPeekCost}`}
            </span>
          )}

          {collateralWarning && (
            <span className="px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
              <AlertTriangle size={12} /> Collateral Risk (&lt; {COLLATERAL_RELOCK_FLOOR.toLocaleString()})
            </span>
          )}

          {lockdownActive && (
            <span className="px-2 py-0.5 rounded bg-rose-600 border border-rose-400 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
              <Lock size={12} /> LOCKDOWN
            </span>
          )}

          {activeWingHasPushProtection && (
            <span
              className="px-2 py-0.5 rounded bg-sky-950/90 border border-sky-500/50 text-sky-200 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
              title={`Push Protection (${WING_META[activeTableWing].shortName}): every ${pushInterval}th main-bet loss in this Wing becomes a push.`}
            >
              <ShieldAlert size={12} />
              Push Protection: {pushLossesIntoCycle}/{pushInterval} losses — next save in {pushLossesUntilSave}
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
              const scoutingExhausted =
                runState.freeScoutsRemaining <= 0 && runState.paidPeeksCount >= MAX_PAID_SCOUTS;
              const canAffordScout = runState.bankroll >= scoutCost && !scoutingExhausted;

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
                      <span className="text-[11px] text-slate-400">
                        Hidden card
                        {card.isPolarityRevealed && (
                          <span
                            className={`ml-1.5 font-black ${
                              card.kind === 'curse' ? 'text-rose-300' : 'text-emerald-300'
                            }`}
                          >
                            · {card.kind === 'curse' ? 'Curse' : 'Perk'}
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={!canAffordScout}
                        onClick={() => onScoutCard(card.id)}
                        title={
                          scoutingExhausted
                            ? `Scouting is capped at ${MAX_PAID_SCOUTS} cards per run`
                            : canAffordScout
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
        <div className="lg:col-span-7 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-[11px]">
            <span className="font-bold uppercase tracking-wider text-emerald-300/85">
              {showVaultObjectives ? 'Vault Objectives (Pinned)' : 'Table Objectives'}
            </span>
            <span className="text-amber-200/85">
              {showVaultObjectives && !bothHostedCardsComplete
                ? 'Vault objectives lead; remaining table objectives below until both hosted cards on this table complete.'
                : 'All objectives imply you won the hand or round unless stated otherwise.'}
            </span>
          </div>
          {showVaultObjectives && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {equippedVaultCards.map((vc) => {
                const archMeta = VAULT_ARCHETYPE_META[vc.archetype];
                const pctV = vc.target > 0 ? Math.min(100, Math.round((vc.progress / vc.target) * 100)) : 0;
                const done = vc.completed || vc.isUnlocked;
                return (
                  <div key={vc.id} className={`rounded-xl border px-2.5 py-2 space-y-1 ${done ? 'bg-[#0c2416] border-emerald-500/60' : 'bg-[#141109] border-amber-500/60'}`}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-amber-300 truncate">Vault {vc.rank} · {vc.archetype}. {archMeta.name}</span>
                      <span className={`font-mono tabular-nums font-bold shrink-0 ${done ? 'text-emerald-300' : 'text-white'}`}>{done ? `Done (${vc.progress}/${vc.target})` : `${vc.progress}/${vc.target}`}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">{archMeta.description}</div>
                    <div className="h-1.5 w-full rounded-full bg-black/50 overflow-hidden">
                      <div className={`h-full transition-all duration-200 ${done ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ width: `${pctV}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {gameObjectives ? (
              visibleObjectiveTypes.map((objType) => {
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
      </div>
    </section>
  );
}
